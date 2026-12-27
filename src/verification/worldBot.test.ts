import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { KERALA_DISTRICTS } from '../data/districts';
import { KERALA_PLACES } from '../data/gazetteer';
import {
  KERALA_BORDER_POLYGON,
  countPolygonSelfIntersections,
  isPointInsideKeralaBorder,
  isPointInsidePolygon,
  nearestInwardBorderNormal,
} from '../data/keralaBoundary';
import { migrateSave } from '../systems/saveSystem';
import { KERALA_HOUSES_100, matchHouseBlueprint } from '../data/keralaHouses100';
import { pickFictionalShopName, sanitizeRoadBoardName } from '../data/fictionalShopNames';
import {
  TrafficAgentState,
  computeTrafficDecision,
  enforceTrafficSeparation,
  safeLeftLaneOffset,
  speedLimitForRoadClass,
} from '../systems/trafficAI';

test('World Bot: Kerala outer border polygon has 0 self-intersections and contains all 14 districts', () => {
  assert.equal(countPolygonSelfIntersections(KERALA_BORDER_POLYGON), 0);

  for (const file of ['public/tiles/kerala_state.geojson', 'data/boundaries/kerala_state.geojson']) {
    const abs = path.resolve(process.cwd(), file);
    if (!fs.existsSync(abs)) continue;
    const raw = JSON.parse(fs.readFileSync(abs, 'utf8'));
    const coords = raw?.features?.[0]?.geometry?.coordinates?.[0] as [number, number][] | undefined;
    assert.ok(coords && coords.length > 50, `${file} missing outer ring`);
    const latLonRing: [number, number][] = coords.map(([lon, lat]) => [lat, lon]);
    assert.equal(countPolygonSelfIntersections(latLonRing), 0, `${file} has self-intersections!`);
  }

  assert.equal(KERALA_DISTRICTS.length, 14);
  for (const d of KERALA_DISTRICTS) {
    assert.equal(
      isPointInsideKeralaBorder(d.lat, d.lon, 0.015),
      true,
      `District ${d.name} (${d.lat}, ${d.lon}) should lie inside cleaned Kerala border`
    );
  }
  // Points clearly outside Kerala (Arabian Sea / Tamil Nadu interior) must be rejected
  assert.equal(isPointInsideKeralaBorder(9.9, 75.5, 0.015), false);
  assert.equal(isPointInsideKeralaBorder(10.8, 78.2, 0.015), false);
});

test('World Bot: 100 original Kerala house blueprints cover 4 eras, 1-3 floors, and fit plots', () => {
  assert.equal(KERALA_HOUSES_100.length, 100);
  const ids = new Set(KERALA_HOUSES_100.map((h) => h.id));
  assert.equal(ids.size, 100, 'Every house blueprint must have a unique ID');

  const eraCounts = { modern: 0, traditional: 0, heritage: 0, luxury: 0 };
  const floorSet = new Set<number>();
  for (const h of KERALA_HOUSES_100) {
    eraCounts[h.era]++;
    floorSet.add(h.floors);
    assert.ok(h.approxAreaSqM >= 30 && h.approxAreaSqM <= 650, `Invalid area on ${h.id}: ${h.approxAreaSqM}`);
    assert.ok(h.minWidthM <= h.maxWidthM && h.minDepthM <= h.maxDepthM);
  }
  assert.deepEqual(eraCounts, { modern: 25, traditional: 25, heritage: 25, luxury: 25 });
  assert.equal(floorSet.has(1) && floorSet.has(2) && floorSet.has(3), true);

  for (const floors of [1, 2, 3]) {
    const bp = matchHouseBlueprint(9.5, 8.2, floors, floors * 17, 'coastal_urban');
    assert.equal(bp.floors, floors);
  }
});

test('World Bot: fictional shop names & road boards are pure ASCII (zero broken Malayalam glyphs)', () => {
  const asciiRe = /^[\x20-\x7E]+$/;
  const families = ['commercial', 'hotel', 'office', 'hospital', 'school', 'fuel', 'worship'];
  for (const fam of families) {
    for (let id = 1; id <= 12; id++) {
      const { title, subtitle } = pickFictionalShopName(fam, id, 'കട പേര് മലബാർ');
      assert.match(title, asciiRe, `Non-ASCII title for ${fam}#${id}: ${title}`);
      assert.match(subtitle, asciiRe, `Non-ASCII subtitle for ${fam}#${id}: ${subtitle}`);
    }
  }
  assert.match(sanitizeRoadBoardName('എം ജി റോഡ്', 0), asciiRe);
  assert.match(sanitizeRoadBoardName('NH 66 Coastal Highway', 1), asciiRe);
});

test('World Bot: 300-tick strict Kerala traffic AI simulation has 0 overlaps and obeys lane/speed caps', () => {
  const dt = 0.05;
  const edgeLen = 220;

  const makeAgent = (
    id: number,
    edgeId: number,
    distM: number,
    cruise: number,
    radius: number,
    wx: number,
    wz: number,
    fx: number,
    fz: number,
    lane: number
  ): TrafficAgentState => ({
    id,
    edgeId,
    distM,
    cruiseSpeedMs: cruise,
    curSpeedMs: cruise * 0.7,
    radiusM: radius,
    laneOffsetM: lane,
    targetLaneOffsetM: lane,
    wx,
    wz,
    fx,
    fz,
    isEmergency: false,
    isOvertaking: false,
    isStoppedAtSignal: false,
  });

  // Scenario A: Fast car chasing a slow lorry on a narrow 5.8m residential lane with oncoming traffic
  const narrowLane = safeLeftLaneOffset(5.8, false);
  assert.ok(narrowLane <= 1.5 && narrowLane > 0.5, `Unsafe narrow lane offset: ${narrowLane}`);
  const narrowLimit = speedLimitForRoadClass('residential');

  const agents: TrafficAgentState[] = [
    makeAgent(1, 0, 42, 6.0, 2.3, narrowLane, -42, 0, -1, narrowLane), // slow lorry ahead
    makeAgent(2, 0, 20, 14.0, 1.8, narrowLane, -20, 0, -1, narrowLane), // fast car behind
    makeAgent(3, 1, 90, 6.2, 1.7, -narrowLane, -90, 0, 1, narrowLane), // oncoming vehicle
    // Scenario B: Cross-traffic approaching junction near z=-110
    makeAgent(4, 2, 10, 7.0, 1.8, 12, -110, -1, 0, narrowLane),
  ];

  let minPairGap = Infinity;
  let wrongLaneViolations = 0;

  for (let tick = 0; tick < 300; tick++) {
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      const decision = computeTrafficDecision(a, {
        dt,
        edgeLengthM: edgeLen,
        signalAheadState: 'none',
        distToSignalM: edgeLen - a.distM,
        roadWidthM: 5.8,
        isOneWay: false,
        isNearJunction: Math.abs(a.wz + 110) < 12,
        speedLimitMs: narrowLimit,
        others: agents,
      });

      // On narrow 5.8m residential roads, NO vehicle may overtake into the oncoming lane!
      if (decision.shouldOvertake || decision.targetLaneOffsetM < 0) {
        wrongLaneViolations++;
      }

      a.targetLaneOffsetM = decision.targetLaneOffsetM;
      a.laneOffsetM += (a.targetLaneOffsetM - a.laneOffsetM) * Math.min(1, 3.6 * dt);
      a.curSpeedMs += (decision.targetSpeedMs - a.curSpeedMs) * Math.min(1, 5.5 * dt);
      a.curSpeedMs = Math.max(0, Math.min(narrowLimit, a.curSpeedMs));
      a.distM += a.curSpeedMs * dt;
      a.wx += a.fx * a.curSpeedMs * dt;
      a.wz += a.fz * a.curSpeedMs * dt;
    }

    enforceTrafficSeparation(agents, 2.4, 0.45);

    for (let i = 0; i < agents.length; i++) {
      for (let j = i + 1; j < agents.length; j++) {
        const a = agents[i];
        const b = agents[j];
        const dist = Math.hypot(b.wx - a.wx, b.wz - a.wz);
        const clearance = dist - (a.radiusM + b.radiusM);
        if (clearance < minPairGap) minPairGap = clearance;
      }
    }
  }

  assert.equal(wrongLaneViolations, 0, 'Vehicles must NEVER overtake into oncoming lane on narrow roads');
  assert.ok(minPairGap >= 0, `Vehicle overlap detected! min clearance = ${minPairGap.toFixed(2)}m`);
});

test('World Bot: coastal border buffer covers every Kerala place, inward normals point back inside, and save migrates borderMode', () => {
  // Default 0.045 deg (~5 km) coastal buffer must include every place in Kerala gazetteer
  for (const p of KERALA_PLACES) {
    assert.equal(
      isPointInsideKeralaBorder(p.lat, p.lon),
      true,
      `Place ${p.name_en} (${p.lat}, ${p.lon}) must lie inside widened Kerala driving border`
    );
  }

  // Known coastal spots must remain drivable even ~1 km (0.009 deg) toward the coast
  const coastalNames = ['Fort Kochi', 'Thangassery Lighthouse', 'Varkala Cliff', 'Marari Beach', 'Ambalappuzha'];
  for (const needle of coastalNames) {
    const spot = KERALA_PLACES.find((p) => p.name_en.includes(needle));
    if (!spot) continue;
    assert.equal(isPointInsideKeralaBorder(spot.lat, spot.lon - 0.009), true, `${spot.name_en} west coast should stay drivable`);
  }

  // Generic polygon helper
  const square: [number, number][] = [[0, 0], [0, 1], [1, 1], [1, 0]];
  assert.equal(isPointInsidePolygon(0.5, 0.5, square, 0), true);
  assert.equal(isPointInsidePolygon(2.0, 2.0, square, 0.02), false);

  // Inward normal from Arabian Sea (west) must point East (+normalX)
  const westNormal = nearestInwardBorderNormal(9.95, 75.8);
  assert.ok(Math.hypot(westNormal.normalX, westNormal.normalZ) > 0.99);
  assert.ok(westNormal.normalX > 0.5, `Expected eastward inward normal from sea, got ${westNormal.normalX}`);

  // Inward normal from Tamil Nadu interior (east) must point West (-normalX)
  const eastNormal = nearestInwardBorderNormal(10.8, 77.6);
  assert.ok(Math.hypot(eastNormal.normalX, eastNormal.normalZ) > 0.99);
  assert.ok(eastNormal.normalX < -0.5, `Expected westward inward normal from east, got ${eastNormal.normalX}`);

  // Save migration defaults & preserves borderMode
  assert.equal(migrateSave({}).borderMode, 'kerala');
  assert.equal(migrateSave({ borderMode: 'none' }).borderMode, 'none');
  assert.equal(migrateSave({ borderMode: 'district' }).borderMode, 'district');
  assert.equal(migrateSave({ borderMode: 'invalid' as never }).borderMode, 'kerala');
});

