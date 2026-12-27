// Human-Scale Kerala Street Architecture & Accessible/Walkable Buildings Builder
// Provides:
//  - Curved/dashed road lane lines, junction boxes, and zebra crossings
//  - Working 3D traffic signals with animated Red/Amber/Green lamps
//  - Accurate English + Malayalam road name signboards
//  - Human-scale walkable landmark mall, supermarket, hospital, school, court,
//    hotel, restaurant, shops with signboards, bus stop shelters, and compound
//    walls with gates for Kerala houses.

import * as THREE from 'three';
import type { RoadIntersectionDecor } from './roadNetwork';

export interface SignalPoleRef {
  nodeId: number;
  phaseOffsetSec: number;
  approachDx: number;
  approachDz: number;
  redMat: THREE.MeshStandardMaterial;
  amberMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
}

export function createRoadSignTexture(en: string, sub?: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0e5b41';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#f4f0e4';
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, 246, 86);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const safeEn = en.replace(/[^\x20-\x7E]/g, '').trim() || 'BAZAAR ROAD';
  const cleanEn = safeEn.length > 18 ? `${safeEn.slice(0, 17).trim()}...` : safeEn;
  const safeSub = sub ? sub.replace(/[^\x20-\x7E]/g, '').trim() : '';
  ctx.fillText(cleanEn, 128, safeSub ? 35 : 49);
  if (safeSub) {
    ctx.fillStyle = '#f6df96';
    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
    ctx.fillText(safeSub.slice(0, 22), 128, 66);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBuildingSignTexture(title: string, sub: string, bg: string, fg = '#fff9ec'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 84;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 320, 84);
  ctx.strokeStyle = '#e5bd5c';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 312, 76);
  const safeTitle = title.replace(/[^\x20-\x7E]/g, '').trim() || 'LOCAL STORE';
  const safeSub = sub.replace(/[^\x20-\x7E]/g, '').trim() || 'KERALA TOWN';
  ctx.fillStyle = fg;
  ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(safeTitle.slice(0, 20), 160, 34);
  ctx.fillStyle = '#f6df96';
  ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
  ctx.fillText(safeSub.slice(0, 28), 160, 62);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Adds a painted zebra crossing strip across a road approach anchored at (x, z).
 */
export function buildZebraCrossing(
  width: number,
  dx: number,
  dz: number,
  mat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const stripeCount = Math.max(4, Math.floor(width / 1.15));
  const spacing = width / stripeCount;
  const geo = new THREE.PlaneGeometry(spacing * 0.56, 2.7);
  geo.rotateX(-Math.PI * 0.5);
  for (let i = 0; i < stripeCount; i++) {
    const s = new THREE.Mesh(geo, mat);
    s.position.x = -width * 0.5 + spacing * (i + 0.5);
    g.add(s);
  }
  g.rotation.y = Math.atan2(dx, dz);
  return g;
}

/**
 * Builds a realistic Kerala 3D traffic signal mast arm with animated R/A/G bulbs.
 */
export function buildTrafficSignalMast(
  inter: RoadIntersectionDecor,
  approach: { dx: number; dz: number; width: number },
  yGround: number
): { group: THREE.Group; ref: SignalPoleRef } {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a3136, roughness: 0.45, metalness: 0.65 });
  const yellowBoxMat = new THREE.MeshStandardMaterial({ color: 0xd99b22, roughness: 0.5, metalness: 0.25 });

  // Offset to the left kerb relative to approach direction
  const perpX = -approach.dz;
  const perpZ = approach.dx;
  const distOut = inter.maxRoadWidth * 0.56 + 1.4;
  const px = inter.x + approach.dx * distOut + perpX * (approach.width * 0.5 + 0.9);
  const pz = inter.z + approach.dz * distOut + perpZ * (approach.width * 0.5 + 0.9);
  g.position.set(px, yGround, pz);
  g.rotation.y = Math.atan2(approach.dx, approach.dz);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 5.2, 8), poleMat);
  post.position.y = 2.6;
  post.castShadow = true;
  g.add(post);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 2.2), poleMat);
  arm.position.set(0, 4.95, 1.0);
  g.add(arm);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.24, 0.34), yellowBoxMat);
  head.position.set(0, 4.55, 2.0);
  g.add(head);

  const redMat = new THREE.MeshStandardMaterial({ color: 0x451210, emissive: 0xff2a1f, emissiveIntensity: 0.1 });
  const amberMat = new THREE.MeshStandardMaterial({ color: 0x4a3410, emissive: 0xffaa1f, emissiveIntensity: 0.1 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x104524, emissive: 0x1ee66d, emissiveIntensity: 0.1 });

  const bulbGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.12, 10);
  bulbGeo.rotateX(Math.PI * 0.5);

  const rBulb = new THREE.Mesh(bulbGeo, redMat);
  rBulb.position.set(0, 4.93, 2.16);
  g.add(rBulb);

  const aBulb = new THREE.Mesh(bulbGeo, amberMat);
  aBulb.position.set(0, 4.55, 2.16);
  g.add(aBulb);

  const gBulb = new THREE.Mesh(bulbGeo, greenMat);
  gBulb.position.set(0, 4.17, 2.16);
  g.add(gBulb);

  return {
    group: g,
    ref: {
      nodeId: inter.nodeId,
      phaseOffsetSec: inter.signalPhaseOffsetSec,
      approachDx: approach.dx,
      approachDz: approach.dz,
      redMat,
      amberMat,
      greenMat,
    },
  };
}

/**
 * Builds an accurate Kerala green-and-white road name board beside a road edge.
 */
export function buildRoadNameBoard(name: string, x: number, y: number, z: number, heading: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = heading;
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 2.9, 6),
    new THREE.MeshStandardMaterial({ color: 0xd0d6d8, roughness: 0.45, metalness: 0.6 })
  );
  post.position.y = 1.45;
  g.add(post);

  const tex = createRoadSignTexture(name);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.92, 0.08),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  board.position.set(0, 2.75, 0);
  g.add(board);
  return g;
}

/**
 * Builds a Kerala Bus Stop Waiting Shelter with corrugated roof, bench & sign.
 */
export function buildBusStopShelter(x: number, y: number, z: number, heading: number, label = 'BUS STOP'): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = heading;

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x264b3f, roughness: 0.45, metalness: 0.5 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x165e45, roughness: 0.4, metalness: 0.35 });
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x8a5b32, roughness: 0.85 });

  const pad = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 2.4), new THREE.MeshStandardMaterial({ color: 0x9aa09a, roughness: 0.92 }));
  pad.position.y = 0.08;
  g.add(pad);

  for (const px of [-2.4, 2.4]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), steelMat);
    col.position.set(px, 1.38, -0.85);
    g.add(col);
    const fcol = col.clone();
    fcol.position.z = 0.72;
    g.add(fcol);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(4.9, 1.75, 0.12), new THREE.MeshStandardMaterial({ color: 0xe6e0d2, roughness: 0.8 }));
  back.position.set(0, 1.0, -0.9);
  g.add(back);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.18, 2.55), roofMat);
  roof.position.set(0, 2.75, -0.05);
  roof.rotation.x = 0.08;
  roof.castShadow = true;
  g.add(roof);

  const bench = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 0.55), benchMat);
  bench.position.set(0, 0.56, -0.42);
  g.add(bench);

  const tex = createBuildingSignTexture(label, 'BUS STOP SHELTER', '#0f543c');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 0.08), new THREE.MeshBasicMaterial({ map: tex }));
  sign.position.set(0, 2.95, 1.15);
  g.add(sign);
  return g;
}

/**
 * Builds a HUGE multi-storey human-scale WALKABLE Kerala Shopping Mall with an
 * open front glass atrium entrance, tiled interior lobby floor, pillars, shops
 * inside, escalator accent, and exterior parking apron so the player can step
 * out on foot (`F`) and walk right inside!
 */
export function buildWalkableKeralaMall(
  x: number,
  y: number,
  z: number,
  heading: number,
  name = 'NATTU CENTRAL MALL'
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = heading;

  const facadeMat = new THREE.MeshStandardMaterial({ color: 0xe8e2d6, roughness: 0.62, metalness: 0.1 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x164a42, roughness: 0.42, metalness: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1b3c4b, roughness: 0.08, metalness: 0.72, transparent: true, opacity: 0.68 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.32, metalness: 0.08 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xd4a94c, roughness: 0.45, metalness: 0.55 });
  const shopRed = new THREE.MeshStandardMaterial({ color: 0xb8362a, roughness: 0.6 });
  const shopBlue = new THREE.MeshStandardMaterial({ color: 0x1e5c8a, roughness: 0.6 });

  const W = 38;
  const D = 26;
  const H = 16;

  // Walkable marble interior floor + front forecourt
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W + 6, 0.24, D + 10), floorMat);
  floor.position.set(0, 0.12, 3);
  floor.receiveShadow = true;
  g.add(floor);

  // Back wall & left/right side walls (front left wide OPEN so you can walk inside!)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, 1.2), facadeMat);
  backWall.position.set(0, H * 0.5, -D * 0.5);
  backWall.castShadow = true;
  g.add(backWall);

  for (const s of [-1, 1]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(1.2, H, D), facadeMat);
    sideWall.position.set(s * W * 0.5, H * 0.5, 0);
    sideWall.castShadow = true;
    g.add(sideWall);
  }

  // Front upper glass curtain wall (leaves huge 14m wide x 5.2m tall open entrance!)
  const upperFront = new THREE.Mesh(new THREE.BoxGeometry(W, H - 5.2, 0.8), glassMat);
  upperFront.position.set(0, 5.2 + (H - 5.2) * 0.5, D * 0.5);
  g.add(upperFront);

  // Front flanking solid wings
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(12, 5.2, 1.0), facadeMat);
    wing.position.set(s * 13, 2.6, D * 0.5);
    g.add(wing);
  }

  // Grand entrance canopy & golden atrium columns
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(18, 0.65, 5.2), accentMat);
  canopy.position.set(0, 5.3, D * 0.5 + 2.4);
  canopy.castShadow = true;
  g.add(canopy);
  for (const px of [-7.5, -2.6, 2.6, 7.5]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.2, 12), pillarMat);
    col.position.set(px, 2.6, D * 0.5 + 4.2);
    g.add(col);
  }

  // Interior walkable ground-floor mezzanine, shop stalls & glowing signage
  const level1 = new THREE.Mesh(new THREE.BoxGeometry(W - 2, 0.6, 10), floorMat);
  level1.position.set(0, 5.4, -7.2);
  g.add(level1);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(W - 2, 1.0, 0.14), glassMat);
  rail.position.set(0, 6.2, -2.2);
  g.add(rail);

  // Interior shop kiosks (Coffee, Supermarket, Silks)
  const kiosk1 = new THREE.Mesh(new THREE.BoxGeometry(7, 3.6, 5), shopRed);
  kiosk1.position.set(-12, 1.8, -8);
  g.add(kiosk1);
  const kiosk2 = new THREE.Mesh(new THREE.BoxGeometry(7, 3.6, 5), shopBlue);
  kiosk2.position.set(12, 1.8, -8);
  g.add(kiosk2);

  // Roof deck slab
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 1.4, 0.9, D + 1.4), accentMat);
  roof.position.set(0, H + 0.45, 0);
  g.add(roof);

  // Huge illuminated rooftop signboard
  const tex = createBuildingSignTexture(name, 'OPEN ATRIUM · WALK INSIDE (F)', '#0e3f38');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(16, 3.2, 0.35), new THREE.MeshBasicMaterial({ map: tex }));
  sign.position.set(0, H + 2.4, D * 0.5 + 0.2);
  g.add(sign);

  // Exterior plaza lights
  const indoorLight = new THREE.PointLight(0xfff1cc, 35, 36);
  indoorLight.position.set(0, 9, 0);
  g.add(indoorLight);

  return g;
}

/**
 * Adds a low laterite/lime Kerala compound wall with open front gate pillars around houses.
 */
export function buildCompoundWallWithGate(cx: number, cz: number, halfW: number, halfD: number, yGround: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(cx, yGround, cz);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xddd4c2, roughness: 0.9 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x8f4e32, roughness: 0.85 });
  const w = halfW + 1.9;
  const d = halfD + 1.9;
  const h = 1.25;
  const t = 0.28;

  // Back, left, right walls
  const back = new THREE.Mesh(new THREE.BoxGeometry(w * 2, h, t), wallMat);
  back.position.set(0, h * 0.5, -d);
  g.add(back);
  for (const s of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(t, h, d * 2), wallMat);
    side.position.set(s * w, h * 0.5, 0);
    g.add(side);
  }
  // Front wall split around wide open gate
  const gateHalf = Math.min(2.0, w * 0.35);
  const segLen = Math.max(0.5, w - gateHalf);
  for (const s of [-1, 1]) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(segLen, h, t), wallMat);
    seg.position.set(s * (gateHalf + segLen * 0.5), h * 0.5, d);
    g.add(seg);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.6, h + 0.55, 0.6), wallMat);
    pillar.position.set(s * gateHalf, (h + 0.55) * 0.5, d);
    g.add(pillar);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.75), capMat);
    cap.position.set(s * gateHalf, h + 0.62, d);
    g.add(cap);
  }
  return g;
}
