// Rich Procedural 3D Vehicle Factory for NATTUVERSE: Kerala
// Builds distinct, multi-part, bottom-center grounded Three.js meshes for all
// 40+ original fictional vehicles in VEHICLE_ECOSYSTEM — zero external 404s,
// LOD-aware ('lite' | 'balanced' | 'high'), spinning wheels, steerable fronts,
// flashing emergency strobes, rotating cement mixer drum, realistic Kerala
// lorries/buses/2-wheelers/autos/tractors/construction rigs.

import * as THREE from 'three';
import {
  EcosystemVehicleSpec,
  QualityTier,
  getBrandById,
} from '../data/vehicleEcosystem';

const geoCache = new Map<string, THREE.BufferGeometry>();

function boxGeo(w: number, h: number, d: number): THREE.BufferGeometry {
  const k = `b:${w.toFixed(2)}:${h.toFixed(2)}:${d.toFixed(2)}`;
  let g = geoCache.get(k);
  if (!g) {
    g = new THREE.BoxGeometry(w, h, d);
    geoCache.set(k, g);
  }
  return g;
}

function cylGeo(rt: number, rb: number, h: number, segs: number): THREE.BufferGeometry {
  const k = `c:${rt.toFixed(2)}:${rb.toFixed(2)}:${h.toFixed(2)}:${segs}`;
  let g = geoCache.get(k);
  if (!g) {
    g = new THREE.CylinderGeometry(rt, rb, h, segs);
    geoCache.set(k, g);
  }
  return g;
}

function makeLiveryTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = fg;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.slice(0, 14), 128, 33);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addWheel(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  radius: number,
  width: number,
  rimMat: THREE.Material,
  tyreMat: THREE.Material,
  segs: number,
  wheelsOut: THREE.Object3D[],
  frontPivotsOut?: THREE.Object3D[],
  isFront?: boolean
): void {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, z);

  const spin = new THREE.Group();
  const tyre = new THREE.Mesh(cylGeo(radius, radius, width, segs), tyreMat);
  tyre.rotation.z = Math.PI * 0.5;
  tyre.castShadow = segs >= 10;
  spin.add(tyre);

  const rim = new THREE.Mesh(cylGeo(radius * 0.62, radius * 0.62, width + 0.025, Math.max(8, Math.floor(segs * 0.75))), rimMat);
  rim.rotation.z = Math.PI * 0.5;
  spin.add(rim);

  const hub = new THREE.Mesh(boxGeo(width + 0.04, radius * 0.24, radius * 0.9), rimMat);
  spin.add(hub);

  pivot.add(spin);
  parent.add(pivot);
  wheelsOut.push(spin);
  if (isFront && frontPivotsOut) frontPivotsOut.push(pivot);
}

function addLights(
  parent: THREE.Group,
  halfW: number,
  yFront: number,
  zFront: number,
  yRear: number,
  zRear: number,
  headMat: THREE.Material,
  tailMat: THREE.Material,
  barWidth = 0.34,
  barH = 0.14
): void {
  const hlGeo = boxGeo(barWidth, barH, 0.06);
  const tlGeo = boxGeo(barWidth * 1.15, barH * 1.05, 0.06);
  for (const s of [-1, 1]) {
    const hl = new THREE.Mesh(hlGeo, headMat);
    hl.position.set(s * (halfW - barWidth * 0.7), yFront, zFront);
    parent.add(hl);

    const tl = new THREE.Mesh(tlGeo, tailMat);
    tl.position.set(s * (halfW - barWidth * 0.7), yRear, zRear);
    parent.add(tl);
  }
}

function addBeaconBar(
  parent: THREE.Group,
  y: number,
  z: number,
  w: number,
  variant: 'police' | 'ambulance' | 'fire' | 'amber'
): void {
  const bar = new THREE.Group();
  bar.name = 'emergencyBar';
  bar.position.set(0, y, z);

  const base = new THREE.Mesh(
    boxGeo(w, 0.08, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.45, metalness: 0.5 })
  );
  bar.add(base);

  const leftColor = variant === 'amber' ? 0xf5a623 : 0xe62b22;
  const rightColor = variant === 'police' ? 0x1f6bff : variant === 'amber' ? 0xf5a623 : 0xf4f4f6;

  const leftMat = new THREE.MeshStandardMaterial({
    color: leftColor,
    emissive: leftColor,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });
  const rightMat = new THREE.MeshStandardMaterial({
    color: rightColor,
    emissive: rightColor,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });

  const lMesh = new THREE.Mesh(boxGeo(w * 0.36, 0.13, 0.2), leftMat);
  lMesh.name = 'beaconRed';
  lMesh.position.set(-w * 0.24, 0.09, 0);
  bar.add(lMesh);

  const rMesh = new THREE.Mesh(boxGeo(w * 0.36, 0.13, 0.2), rightMat);
  rMesh.name = 'beaconBlue';
  rMesh.position.set(w * 0.24, 0.09, 0);
  bar.add(rMesh);

  parent.add(bar);
}

/**
 * Builds a complete bottom-center grounded vehicle Group (-Z forward).
 * Stores spinning wheels in userData.wheels, front steer pivots in userData.frontPivots,
 * rotating mixer drums in userData.mixerDrum, and emergency flag in userData.hasEmergencyLights.
 */
export function buildEcosystemVehicleMesh(
  spec: EcosystemVehicleSpec,
  quality: QualityTier = 'balanced',
  paintOverride?: string
): THREE.Group {
  const root = new THREE.Group();
  root.name = `veh_${spec.id}`;
  const wheels: THREE.Object3D[] = [];
  const frontPivots: THREE.Object3D[] = [];

  const segs = quality === 'lite' ? 10 : quality === 'balanced' ? 14 : 20;
  const paintColor = new THREE.Color(paintOverride ?? spec.defaultPaint);
  const accentColor = new THREE.Color(spec.accentPaint);
  const brand = getBrandById(spec.brandId);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: paintColor,
    roughness: spec.category === 'truck_lorry' || spec.category === 'construction' ? 0.56 : 0.3,
    metalness: spec.category === 'truck_lorry' || spec.category === 'agricultural' ? 0.25 : 0.42,
  });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.46, metalness: 0.28 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.72, metalness: 0.2 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd9dfe5, roughness: 0.18, metalness: 0.92 });
  const tyreMat = new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.92, metalness: 0.04 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x132630, roughness: 0.08, metalness: 0.65 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8d5c32, roughness: 0.86, metalness: 0.02 });
  const tarpMat = new THREE.MeshStandardMaterial({ color: 0x1e4e6e, roughness: 0.88, metalness: 0.02 });
  const steelBedMat = new THREE.MeshStandardMaterial({ color: 0x565e66, roughness: 0.58, metalness: 0.62 });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff6d2 });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xd62b22 });
  const plateMat = new THREE.MeshStandardMaterial({ color: spec.category === 'ev_hybrid' ? 0x1e7d47 : 0xf4ece0, roughness: 0.55 });
  const brandMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(brand.accentColor), roughness: 0.3, metalness: 0.75 });

  const arch = spec.archetype;
  const W = spec.widthM;
  const L = spec.lengthM;
  const H = spec.heightM;
  const R = spec.wheelRadiusM;

  // === 1. MOTORCYCLES & SCOOTERS (2-WHEELERS) ===
  if (arch.startsWith('moto_') || arch === 'scooter' || arch === 'e_scooter') {
    const isScoot = arch === 'scooter' || arch === 'e_scooter';
    const isSport = arch === 'moto_sport';
    const isAdv = arch === 'moto_tourer';
    const isCruiser = arch === 'moto_cruiser';

    // Front & rear wheels
    addWheel(root, 0, R, -L * 0.34, R, isScoot ? 0.12 : 0.13, chromeMat, tyreMat, segs, wheels, frontPivots, true);
    addWheel(root, 0, R, L * 0.33, R, isScoot ? 0.13 : 0.15, chromeMat, tyreMat, segs, wheels);

    if (isScoot) {
      // Step-through scooter apron + floorboard + rear cowl + seat
      const floor = new THREE.Mesh(boxGeo(0.46, 0.1, 0.85), darkTrimMat);
      floor.position.set(0, 0.28, 0.04);
      root.add(floor);
      const apron = new THREE.Mesh(boxGeo(0.48, 0.66, 0.28), bodyMat);
      apron.position.set(0, 0.62, -0.44);
      apron.rotation.x = 0.2;
      apron.castShadow = true;
      root.add(apron);
      const rearBody = new THREE.Mesh(boxGeo(0.5, 0.42, 0.78), bodyMat);
      rearBody.position.set(0, 0.56, 0.38);
      rearBody.castShadow = true;
      root.add(rearBody);
      const seat = new THREE.Mesh(boxGeo(0.36, 0.12, 0.68), darkTrimMat);
      seat.position.set(0, 0.82, 0.32);
      root.add(seat);
      const headUnit = new THREE.Mesh(boxGeo(0.32, 0.14, 0.2), arch === 'e_scooter' ? new THREE.MeshBasicMaterial({ color: 0x7ef2e6 }) : headMat);
      headUnit.position.set(0, 0.98, -0.52);
      root.add(headUnit);
    } else {
      // Motorcycle frame, tank, fairing, seat, exhaust, forks
      const engine = new THREE.Mesh(boxGeo(0.28, 0.34, 0.52), chromeMat);
      engine.position.set(0, 0.44, 0.02);
      root.add(engine);
      const tank = new THREE.Mesh(boxGeo(isCruiser ? 0.34 : 0.32, 0.28, 0.56), bodyMat);
      tank.position.set(0, 0.78, -0.14);
      tank.rotation.x = isSport ? -0.12 : 0;
      tank.castShadow = true;
      root.add(tank);
      const seat = new THREE.Mesh(boxGeo(0.26, 0.12, 0.68), darkTrimMat);
      seat.position.set(0, isAdv ? 0.84 : 0.72, 0.38);
      root.add(seat);
      const tail = new THREE.Mesh(boxGeo(0.22, 0.16, 0.38), accentMat);
      tail.position.set(0, isSport ? 0.86 : 0.74, 0.78);
      root.add(tail);
      if (isSport || isAdv) {
        const fairing = new THREE.Mesh(boxGeo(0.36, isAdv ? 0.46 : 0.38, 0.38), bodyMat);
        fairing.position.set(0, isAdv ? 0.96 : 0.82, -0.52);
        fairing.rotation.x = isSport ? 0.38 : 0.18;
        root.add(fairing);
        const screen = new THREE.Mesh(boxGeo(0.28, 0.26, 0.04), glassMat);
        screen.position.set(0, isAdv ? 1.24 : 1.04, -0.62);
        screen.rotation.x = 0.42;
        root.add(screen);
      }
      if (isAdv) {
        // Side panniers for Wayanad tourer
        for (const s of [-1, 1]) {
          const box = new THREE.Mesh(boxGeo(0.18, 0.28, 0.38), darkTrimMat);
          box.position.set(s * 0.28, 0.68, 0.62);
          root.add(box);
        }
      }
      const exhaust = new THREE.Mesh(cylGeo(0.045, 0.055, 0.76, 8), chromeMat);
      exhaust.rotation.x = Math.PI * 0.5 - 0.12;
      exhaust.position.set(0.2, 0.38, 0.46);
      root.add(exhaust);
      const hl = new THREE.Mesh(cylGeo(0.09, 0.09, 0.08, 10), headMat);
      hl.rotation.x = Math.PI * 0.5;
      hl.position.set(0, 0.88, -0.68);
      root.add(hl);
    }

    // Forks & handlebars
    const bar = new THREE.Mesh(cylGeo(0.022, 0.022, 0.72, 8), darkTrimMat);
    bar.rotation.z = Math.PI * 0.5;
    bar.position.set(0, isScoot ? 1.0 : 0.98, isScoot ? -0.44 : -0.48);
    root.add(bar);
    for (const s of [-1, 1]) {
      const fork = new THREE.Mesh(cylGeo(0.024, 0.024, 0.68, 8), chromeMat);
      fork.position.set(s * 0.11, 0.6, -L * 0.29);
      fork.rotation.x = 0.25;
      root.add(fork);
    }

    // Stylized rider with helmet so traffic bikes look alive!
    const jacketMat = new THREE.MeshStandardMaterial({ color: spec.id.includes('apex') ? 0xc83226 : 0x2c4257, roughness: 0.72 });
    const torso = new THREE.Mesh(boxGeo(0.32, 0.52, 0.22), jacketMat);
    torso.position.set(0, 1.12, 0.18);
    torso.rotation.x = isSport ? 0.38 : 0.08;
    torso.castShadow = true;
    root.add(torso);
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 10, 8),
      new THREE.MeshStandardMaterial({ color: isScoot ? 0xf2efe6 : 0x1d2329, roughness: 0.25, metalness: 0.35 })
    );
    helmet.position.set(0, isSport ? 1.44 : 1.5, isSport ? 0.02 : 0.14);
    root.add(helmet);
    const tl = new THREE.Mesh(boxGeo(0.16, 0.06, 0.05), tailMat);
    tl.position.set(0, 0.74, L * 0.44);
    root.add(tl);
  }

  // === 2. AUTORICKSHAWS (PASSENGER / EV / CARGO 3-WHEELER) ===
  else if (arch.startsWith('auto_')) {
    const isEv = arch === 'auto_ev';
    const isCargo = arch === 'auto_cargo';
    addWheel(root, 0, R, -L * 0.37, R, 0.14, chromeMat, tyreMat, segs, wheels, frontPivots, true);
    addWheel(root, -W * 0.41, R, L * 0.29, R, 0.15, chromeMat, tyreMat, segs, wheels);
    addWheel(root, W * 0.41, R, L * 0.29, R, 0.15, chromeMat, tyreMat, segs, wheels);

    const chassis = new THREE.Mesh(boxGeo(W * 0.88, 0.22, L * 0.92), darkTrimMat);
    chassis.position.set(0, 0.32, 0.04);
    root.add(chassis);

    // Lower front cowl & mudguard (classic rounded Kerala black/teal auto nose)
    const cowl = new THREE.Mesh(boxGeo(W * 0.86, 0.72, 0.92), bodyMat);
    cowl.position.set(0, 0.74, -L * 0.24);
    cowl.castShadow = true;
    root.add(cowl);
    const mudguard = new THREE.Mesh(boxGeo(0.32, 0.24, 0.52), accentMat);
    mudguard.position.set(0, 0.44, -L * 0.37);
    root.add(mudguard);

    // Windshield frame & glass
    const glass = new THREE.Mesh(boxGeo(W * 0.8, 0.58, 0.08), glassMat);
    glass.position.set(0, 1.32, -L * 0.25);
    glass.rotation.x = -0.14;
    root.add(glass);

    // Canopy roof (saffron yellow on Kerala CNG auto, cream on e-auto, steel on cargo)
    const roof = new THREE.Mesh(boxGeo(W * 0.92, 0.14, isCargo ? 1.15 : L * 0.82), accentMat);
    roof.position.set(0, 1.72, isCargo ? -L * 0.14 : 0.08);
    roof.castShadow = true;
    root.add(roof);

    // Twin front headlights & iconic brass emblem badge
    for (const s of [-1, 1]) {
      const hl = new THREE.Mesh(cylGeo(0.085, 0.085, 0.08, 10), headMat);
      hl.rotation.x = Math.PI * 0.5;
      hl.position.set(s * 0.44, 0.72, -L * 0.41);
      root.add(hl);
    }
    const badge = new THREE.Mesh(boxGeo(0.24, 0.11, 0.05), brandMat);
    badge.position.set(0, 0.86, -L * 0.42);
    root.add(badge);

    if (isCargo) {
      // Rear open steel goods tray with stacked gas cylinders / crates
      const bed = new THREE.Mesh(boxGeo(W * 0.96, 0.62, L * 0.52), woodMat);
      bed.position.set(0, 0.74, L * 0.23);
      bed.castShadow = true;
      root.add(bed);
      const crate1 = new THREE.Mesh(boxGeo(0.62, 0.5, 0.62), new THREE.MeshStandardMaterial({ color: 0xb83828, roughness: 0.7 }));
      crate1.position.set(-0.32, 1.24, L * 0.2);
      root.add(crate1);
      const crate2 = new THREE.Mesh(boxGeo(0.58, 0.44, 0.58), tarpMat);
      crate2.position.set(0.32, 1.2, L * 0.26);
      root.add(crate2);
    } else {
      // Rear passenger cabin sides + raised rear spare wheel
      const rearBody = new THREE.Mesh(boxGeo(W * 0.92, 0.68, L * 0.46), bodyMat);
      rearBody.position.set(0, 0.72, L * 0.26);
      rearBody.castShadow = true;
      root.add(rearBody);
      const seat = new THREE.Mesh(boxGeo(W * 0.76, 0.26, 0.46), new THREE.MeshStandardMaterial({ color: 0x3b2820, roughness: 0.85 }));
      seat.position.set(0, 0.82, L * 0.2);
      root.add(seat);
      const band = new THREE.Mesh(boxGeo(W * 0.94, 0.14, L * 0.48), accentMat);
      band.position.set(0, 1.02, L * 0.26);
      root.add(band);
      for (const s of [-1, 1]) {
        const pillar = new THREE.Mesh(cylGeo(0.028, 0.028, 0.72, 6), chromeMat);
        pillar.position.set(s * (W * 0.42), 1.38, -L * 0.2);
        root.add(pillar);
        const rPillar = new THREE.Mesh(cylGeo(0.032, 0.032, 0.72, 6), darkTrimMat);
        rPillar.position.set(s * (W * 0.43), 1.38, L * 0.44);
        root.add(rPillar);
      }
      // Raised spare wheel clearing bumper crash bar
      const spare = new THREE.Mesh(cylGeo(0.24, 0.24, 0.13, 10), tyreMat);
      spare.rotation.x = Math.PI * 0.5;
      spare.position.set(0, 0.76, L * 0.5);
      root.add(spare);
    }
    if (isEv) {
      const evStrip = new THREE.Mesh(boxGeo(W * 0.7, 0.07, 0.05), new THREE.MeshBasicMaterial({ color: 0x59f0dc }));
      evStrip.position.set(0, 0.56, -L * 0.42);
      root.add(evStrip);
    }
    addLights(root, W * 0.45, 0.72, -L * 0.42, 0.62, L * 0.49, headMat, tailMat, 0.18, 0.11);
  }

  // === 3. HEAVY TRUCKS / LORRIES (REALISTIC KERALA FREIGHT SILHOUETTES!) ===
  else if (arch.startsWith('truck_') || arch === 'fire_engine' || arch === 'waste_truck' || arch === 'pickup') {
    const isPickup = arch === 'pickup';
    const isContainer = arch === 'truck_container';
    const isTanker = arch === 'truck_tanker';
    const isTipper = arch === 'truck_tipper';
    const isFlatbed = arch === 'truck_flatbed';
    const isMixer = arch === 'truck_mixer';
    const isBox = arch === 'truck_box' || arch === 'waste_truck';
    const isFish = arch === 'truck_fish_veg';
    const isFire = arch === 'fire_engine';
    const isOpen = arch === 'truck_open';

    const cabLen = isPickup ? 1.85 : 2.15;
    const cabZ = -L * 0.5 + cabLen * 0.5 + 0.12;
    const axleCount = spec.wheels >= 10 ? 4 : spec.wheels >= 8 ? 3 : 2;

    // Wheels
    addWheel(root, -W * 0.46, R, cabZ + 0.08, R, 0.28, chromeMat, tyreMat, segs, wheels, frontPivots, true);
    addWheel(root, W * 0.46, R, cabZ + 0.08, R, 0.28, chromeMat, tyreMat, segs, wheels, frontPivots, true);
    if (axleCount === 2) {
      addWheel(root, -W * 0.46, R, L * 0.28, R, 0.34, chromeMat, tyreMat, segs, wheels);
      addWheel(root, W * 0.46, R, L * 0.28, R, 0.34, chromeMat, tyreMat, segs, wheels);
    } else if (axleCount === 3) {
      for (const rz of [L * 0.12, L * 0.34]) {
        addWheel(root, -W * 0.46, R, rz, R, 0.34, chromeMat, tyreMat, segs, wheels);
        addWheel(root, W * 0.46, R, rz, R, 0.34, chromeMat, tyreMat, segs, wheels);
      }
    } else {
      for (const rz of [L * 0.02, L * 0.2, L * 0.38]) {
        addWheel(root, -W * 0.46, R, rz, R, 0.34, chromeMat, tyreMat, segs, wheels);
        addWheel(root, W * 0.46, R, rz, R, 0.34, chromeMat, tyreMat, segs, wheels);
      }
    }

    // Chassis rails
    const chassis = new THREE.Mesh(boxGeo(W * 0.72, 0.28, L * 0.94), darkTrimMat);
    chassis.position.set(0, R + 0.18, 0);
    root.add(chassis);

    // Painted Kerala Truck Cab
    const cabH = isPickup ? 1.32 : 2.18;
    const cab = new THREE.Mesh(boxGeo(W * 0.94, cabH, cabLen), bodyMat);
    cab.position.set(0, R + 0.34 + cabH * 0.5, cabZ);
    cab.castShadow = true;
    root.add(cab);

    // Decorative front stripe + bumper + grille + cab windshield + sun visor
    const stripe = new THREE.Mesh(boxGeo(W * 0.96, 0.26, cabLen + 0.03), accentMat);
    stripe.position.set(0, R + 0.75, cabZ);
    root.add(stripe);
    const wind = new THREE.Mesh(boxGeo(W * 0.84, cabH * 0.38, 0.08), glassMat);
    wind.position.set(0, R + 0.34 + cabH * 0.7, cabZ - cabLen * 0.5 + 0.01);
    root.add(wind);
    const grille = new THREE.Mesh(boxGeo(W * 0.62, 0.52, 0.08), darkTrimMat);
    grille.position.set(0, R + 0.72, cabZ - cabLen * 0.5 - 0.01);
    root.add(grille);
    const bumper = new THREE.Mesh(boxGeo(W * 0.98, 0.26, 0.2), chromeMat);
    bumper.position.set(0, R + 0.34, -L * 0.5 + 0.08);
    root.add(bumper);

    if (!isPickup) {
      // Iconic Kerala truck overhead carrier board / painted crown!
      const crown = new THREE.Mesh(boxGeo(W * 0.92, 0.38, 0.8), accentMat);
      crown.position.set(0, R + 0.34 + cabH + 0.19, cabZ - 0.3);
      root.add(crown);
      if (spec.liveryLabel && quality !== 'lite') {
        const tex = makeLiveryTexture(spec.liveryLabel, spec.accentPaint, '#182026');
        const label = new THREE.Mesh(boxGeo(W * 0.84, 0.28, 0.04), new THREE.MeshBasicMaterial({ map: tex }));
        label.position.set(0, R + 0.34 + cabH + 0.19, cabZ - 0.71);
        root.add(label);
      }
      // Side mirrors
      for (const s of [-1, 1]) {
        const m = new THREE.Mesh(boxGeo(0.1, 0.42, 0.18), darkTrimMat);
        m.position.set(s * (W * 0.54), R + 1.55, cabZ - 0.65);
        root.add(m);
      }
    }

    // Cargo body zone
    const cargoLen = L - cabLen - 0.34;
    const cargoZ = cabZ + cabLen * 0.5 + 0.14 + cargoLen * 0.5;
    const deckY = R + 0.42;

    if (isContainer) {
      const box = new THREE.Mesh(boxGeo(W * 0.98, H - deckY, cargoLen), accentMat);
      box.position.set(0, deckY + (H - deckY) * 0.5, cargoZ);
      box.castShadow = true;
      root.add(box);
      // Corrugation ribs
      if (quality !== 'lite') {
        for (let i = -3; i <= 3; i++) {
          const rib = new THREE.Mesh(boxGeo(W * 1.0, H - deckY - 0.12, 0.12), darkTrimMat);
          rib.position.set(0, deckY + (H - deckY) * 0.5, cargoZ + i * (cargoLen / 7.5));
          root.add(rib);
        }
      }
    } else if (isTanker) {
      const tankR = Math.min(W * 0.46, 1.05);
      const tank = new THREE.Mesh(cylGeo(tankR, tankR, cargoLen * 0.96, quality === 'lite' ? 12 : 18), accentMat);
      tank.rotation.x = Math.PI * 0.5;
      tank.position.set(0, deckY + tankR + 0.08, cargoZ);
      tank.castShadow = true;
      root.add(tank);
      const catwalk = new THREE.Mesh(boxGeo(0.56, 0.08, cargoLen * 0.85), chromeMat);
      catwalk.position.set(0, deckY + tankR * 2 + 0.12, cargoZ);
      root.add(catwalk);
      const band = new THREE.Mesh(cylGeo(tankR + 0.03, tankR + 0.03, 0.24, 14), bodyMat);
      band.rotation.x = Math.PI * 0.5;
      band.position.set(0, deckY + tankR + 0.08, cargoZ);
      root.add(band);
    } else if (isTipper) {
      const bedH = H - deckY - 0.12;
      const bed = new THREE.Mesh(boxGeo(W * 0.98, bedH, cargoLen), steelBedMat);
      bed.position.set(0, deckY + bedH * 0.5, cargoZ);
      bed.castShadow = true;
      root.add(bed);
      const rock = new THREE.Mesh(
        boxGeo(W * 0.88, 0.45, cargoLen * 0.86),
        new THREE.MeshStandardMaterial({ color: 0x8f3e24, roughness: 0.95 })
      );
      rock.position.set(0, deckY + bedH + 0.12, cargoZ);
      root.add(rock);
    } else if (isMixer) {
      // Iconic angled spinning concrete mixer drum!
      const drumGroup = new THREE.Group();
      drumGroup.position.set(0, deckY + 1.25, cargoZ);
      drumGroup.rotation.x = 0.24;
      const drum = new THREE.Mesh(cylGeo(0.75, 1.05, cargoLen * 0.88, quality === 'lite' ? 10 : 16), accentMat);
      drum.rotation.x = Math.PI * 0.5;
      drum.castShadow = true;
      drumGroup.add(drum);
      const helix = new THREE.Mesh(boxGeo(2.05, 0.18, 0.28), bodyMat);
      helix.position.set(0, 0, -0.3);
      drumGroup.add(helix);
      root.add(drumGroup);
      root.userData.mixerDrum = drum;
    } else if (isFlatbed) {
      const floor = new THREE.Mesh(boxGeo(W * 0.98, 0.22, cargoLen), steelBedMat);
      floor.position.set(0, deckY + 0.11, cargoZ);
      root.add(floor);
      // Stacked Kerala timber logs strapped down!
      for (let row = 0; row < 2; row++) {
        for (let col = -2; col <= 2; col++) {
          const log = new THREE.Mesh(cylGeo(0.18, 0.2, cargoLen * 0.92, 8), woodMat);
          log.rotation.x = Math.PI * 0.5;
          log.position.set(col * 0.42, deckY + 0.4 + row * 0.34, cargoZ);
          log.castShadow = true;
          root.add(log);
        }
      }
    } else if (isBox) {
      const bh = H - deckY;
      const box = new THREE.Mesh(boxGeo(W * 0.98, bh, cargoLen), bodyMat);
      box.position.set(0, deckY + bh * 0.5, cargoZ);
      box.castShadow = true;
      root.add(box);
      const stripeB = new THREE.Mesh(boxGeo(W * 1.0, 0.34, cargoLen + 0.02), accentMat);
      stripeB.position.set(0, deckY + bh * 0.42, cargoZ);
      root.add(stripeB);
    } else if (isFire) {
      const bh = H - deckY - 0.35;
      const body = new THREE.Mesh(boxGeo(W * 0.98, bh, cargoLen), bodyMat);
      body.position.set(0, deckY + bh * 0.5, cargoZ);
      body.castShadow = true;
      root.add(body);
      // Side equipment shutter panels
      for (const s of [-1, 1]) {
        const shutter = new THREE.Mesh(boxGeo(0.06, bh * 0.68, cargoLen * 0.72), chromeMat);
        shutter.position.set(s * (W * 0.49), deckY + bh * 0.48, cargoZ);
        root.add(shutter);
      }
      // Roof rescue ladder
      const ladder = new THREE.Mesh(boxGeo(0.75, 0.16, cargoLen * 1.08), chromeMat);
      ladder.position.set(0, deckY + bh + 0.16, cargoZ - 0.3);
      root.add(ladder);
      addBeaconBar(root, R + 0.34 + cabH + 0.12, cabZ - 0.25, W * 0.72, 'fire');
    } else if (isOpen || isFish || isPickup) {
      const wallH = isPickup ? 0.68 : isFish ? 1.55 : 1.78;
      const tray = new THREE.Mesh(boxGeo(W * 0.96, wallH, cargoLen), isFish ? accentMat : woodMat);
      tray.position.set(0, deckY + wallH * 0.5, cargoZ);
      tray.castShadow = true;
      root.add(tray);
      // Rear horizontal Kerala painted slats + frame border for wood/cargo lorries
      if (!isPickup && !isFish) {
        const rearZ = cargoZ + cargoLen * 0.5 + 0.015;
        const slatColors = [accentMat, new THREE.MeshStandardMaterial({ color: 0xe6b85c, roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.7 })];
        for (let i = 0; i < 3; i++) {
          const slat = new THREE.Mesh(boxGeo(W * 0.92, 0.14, 0.04), slatColors[i % slatColors.length]);
          slat.position.set(0, deckY + 0.36 + i * 0.48, rearZ);
          root.add(slat);
        }
        // Vertical corner posts
        for (const s of [-1, 1]) {
          const post = new THREE.Mesh(boxGeo(0.11, wallH + 0.08, 0.07), darkTrimMat);
          post.position.set(s * (W * 0.47), deckY + wallH * 0.5, rearZ);
          root.add(post);
        }
      }
      // Tarpaulin mound or crates
      const mound = new THREE.Mesh(
        boxGeo(W * 0.88, isPickup ? 0.42 : 0.72, cargoLen * 0.9),
        isFish ? new THREE.MeshStandardMaterial({ color: 0xe6eff5, roughness: 0.45 }) : tarpMat
      );
      mound.position.set(0, deckY + wallH + (isPickup ? 0.18 : 0.25), cargoZ);
      root.add(mound);
    }

    // Rear underride safety bumper with amber/white Kerala chevron stripe + rear plate
    const rearBumper = new THREE.Mesh(boxGeo(W * 0.96, 0.2, 0.12), new THREE.MeshStandardMaterial({ color: 0xf0c14b, roughness: 0.5 }));
    rearBumper.position.set(0, deckY - 0.04, L * 0.5 - 0.02);
    root.add(rearBumper);
    const rearPlate = new THREE.Mesh(boxGeo(0.68, 0.18, 0.05), plateMat);
    rearPlate.position.set(0, deckY + 0.16, L * 0.5 + 0.02);
    root.add(rearPlate);

    const plate = new THREE.Mesh(boxGeo(0.68, 0.18, 0.05), plateMat);
    plate.position.set(0, R + 0.35, -L * 0.5);
    root.add(plate);
    addLights(root, W * 0.46, R + 0.68, -L * 0.5 + 0.05, deckY + 0.18, L * 0.5 - 0.04, headMat, tailMat, 0.32, 0.18);
  }

  // === 4. BUSES (ORIGINAL KERALA STATE, PRIVATE, AC, SLEEPER, SCHOOL, EV) ===
  else if (arch.startsWith('bus_')) {
    const isEv = arch === 'bus_ev_city';
    const isSchool = arch === 'bus_school';
    const isSleeper = arch === 'bus_sleeper';
    const isTourist = arch === 'bus_tourist';
    const isMini = arch === 'bus_mini';

    // Wheels (rear twin-axle on sleeper)
    addWheel(root, -W * 0.47, R, -L * 0.31, R, 0.3, chromeMat, tyreMat, segs, wheels, frontPivots, true);
    addWheel(root, W * 0.47, R, -L * 0.31, R, 0.3, chromeMat, tyreMat, segs, wheels, frontPivots, true);
    addWheel(root, -W * 0.47, R, L * 0.25, R, 0.36, chromeMat, tyreMat, segs, wheels);
    addWheel(root, W * 0.47, R, L * 0.25, R, 0.36, chromeMat, tyreMat, segs, wheels);
    if (isSleeper) {
      addWheel(root, -W * 0.47, R, L * 0.38, R, 0.32, chromeMat, tyreMat, segs, wheels);
      addWheel(root, W * 0.47, R, L * 0.38, R, 0.32, chromeMat, tyreMat, segs, wheels);
    }

    const bodyH = H - R * 0.72;
    const body = new THREE.Mesh(boxGeo(W, bodyH, L), bodyMat);
    body.position.set(0, R * 0.72 + bodyH * 0.5, 0);
    body.castShadow = true;
    root.add(body);

    // Bold livery waist band
    const band = new THREE.Mesh(boxGeo(W + 0.03, isSchool ? 0.26 : 0.62, L + 0.02), accentMat);
    band.position.set(0, R * 0.72 + bodyH * 0.46, 0);
    root.add(band);

    // Panoramic dark tinted window strip all around
    const winH = isSleeper ? 0.72 : 0.94;
    const win = new THREE.Mesh(boxGeo(W + 0.04, winH, L * 0.92), glassMat);
    win.position.set(0, R * 0.72 + bodyH * 0.68, -0.05);
    root.add(win);
    if (isSleeper) {
      const upperWin = new THREE.Mesh(boxGeo(W + 0.04, 0.56, L * 0.9), glassMat);
      upperWin.position.set(0, R * 0.72 + bodyH * 0.86, 0.05);
      root.add(upperWin);
    }

    // Large front destination board + windshield
    const frontGlass = new THREE.Mesh(boxGeo(W * 0.9, bodyH * 0.48, 0.08), glassMat);
    frontGlass.position.set(0, R * 0.72 + bodyH * 0.66, -L * 0.5 - 0.01);
    root.add(frontGlass);

    if (spec.liveryLabel && quality !== 'lite') {
      const destTex = makeLiveryTexture(spec.liveryLabel, '#11181c', '#f5c749');
      const board = new THREE.Mesh(boxGeo(W * 0.76, 0.34, 0.06), new THREE.MeshBasicMaterial({ map: destTex }));
      board.position.set(0, H - 0.26, -L * 0.5 - 0.02);
      root.add(board);
    }

    // Roof pods (AC / EV battery / tourist luggage carrier)
    if (isEv || arch === 'bus_ac' || isSleeper) {
      const pod = new THREE.Mesh(boxGeo(W * 0.68, 0.28, L * 0.48), accentMat);
      pod.position.set(0, H + 0.14, isEv ? -0.4 : 0.4);
      root.add(pod);
    } else if (isTourist || !isMini) {
      const rack = new THREE.Mesh(boxGeo(W * 0.82, 0.18, L * 0.62), chromeMat);
      rack.position.set(0, H + 0.09, 0.5);
      root.add(rack);
    }

    addLights(root, W * 0.46, 0.9, -L * 0.5 - 0.02, 1.0, L * 0.5 + 0.02, headMat, tailMat, 0.42, 0.2);
  }

  // === 5. TRACTORS & CONSTRUCTION MACHINERY ===
  else if (arch === 'tractor' || arch === 'tractor_trailer' || arch === 'backhoe' || arch === 'excavator' || arch === 'roller') {
    if (arch === 'excavator') {
      // Heavy tracked undercarriage + turret + hydraulic boom/bucket
      for (const s of [-1, 1]) {
        const track = new THREE.Mesh(boxGeo(0.55, 0.72, 4.1), tyreMat);
        track.position.set(s * (W * 0.38), 0.36, 0);
        track.castShadow = true;
        root.add(track);
      }
      const turret = new THREE.Mesh(boxGeo(W * 0.82, 1.1, 3.1), bodyMat);
      turret.position.set(0, 1.28, 0.35);
      turret.castShadow = true;
      root.add(turret);
      const cab = new THREE.Mesh(boxGeo(1.05, 1.55, 1.6), glassMat);
      cab.position.set(-0.52, 1.98, -0.35);
      root.add(cab);
      const boom = new THREE.Mesh(boxGeo(0.38, 0.45, 3.3), bodyMat);
      boom.position.set(0.3, 2.38, -1.6);
      boom.rotation.x = 0.52;
      root.add(boom);
      const stick = new THREE.Mesh(boxGeo(0.3, 2.2, 0.32), bodyMat);
      stick.position.set(0.3, 2.15, -2.95);
      stick.rotation.x = -0.35;
      root.add(stick);
      const bucket = new THREE.Mesh(boxGeo(0.82, 0.65, 0.72), darkTrimMat);
      bucket.position.set(0.3, 1.05, -3.15);
      root.add(bucket);
      addBeaconBar(root, 2.82, -0.35, 0.7, 'amber');
    } else if (arch === 'roller') {
      // Giant steel drum front + heavy rear tyres + open canopy
      const drum = new THREE.Mesh(cylGeo(0.68, 0.68, W * 0.94, 16), steelBedMat);
      drum.rotation.z = Math.PI * 0.5;
      drum.position.set(0, 0.68, -L * 0.3);
      drum.castShadow = true;
      root.add(drum);
      wheels.push(drum);
      addWheel(root, -W * 0.42, 0.6, L * 0.28, 0.6, 0.42, accentMat, tyreMat, segs, wheels);
      addWheel(root, W * 0.42, 0.6, L * 0.28, 0.6, 0.42, accentMat, tyreMat, segs, wheels);
      const body = new THREE.Mesh(boxGeo(W * 0.72, 1.05, L * 0.58), bodyMat);
      body.position.set(0, 1.15, L * 0.14);
      root.add(body);
      const canopy = new THREE.Mesh(boxGeo(W * 0.72, 0.12, 1.6), darkTrimMat);
      canopy.position.set(0, H - 0.1, L * 0.1);
      root.add(canopy);
      addBeaconBar(root, H + 0.05, L * 0.1, 0.6, 'amber');
    } else {
      // Tractor / Backhoe / Tractor-Trailer
      const isTrailer = arch === 'tractor_trailer';
      const isBackhoe = arch === 'backhoe';
      const tractorZ = isTrailer ? -1.75 : 0;
      addWheel(root, -W * 0.44, 0.42, tractorZ - 1.05, 0.42, 0.24, accentMat, tyreMat, segs, wheels, frontPivots, true);
      addWheel(root, W * 0.44, 0.42, tractorZ - 1.05, 0.42, 0.24, accentMat, tyreMat, segs, wheels, frontPivots, true);
      addWheel(root, -W * 0.46, 0.68, tractorZ + 0.72, 0.68, 0.36, accentMat, tyreMat, segs, wheels);
      addWheel(root, W * 0.46, 0.68, tractorZ + 0.72, 0.68, 0.36, accentMat, tyreMat, segs, wheels);

      const hood = new THREE.Mesh(boxGeo(0.92, 0.86, 1.9), bodyMat);
      hood.position.set(0, 1.05, tractorZ - 0.55);
      hood.castShadow = true;
      root.add(hood);
      const cab = new THREE.Mesh(boxGeo(1.18, 1.15, 1.25), isBackhoe ? glassMat : bodyMat);
      cab.position.set(0, 1.68, tractorZ + 0.65);
      root.add(cab);
      const roof = new THREE.Mesh(boxGeo(1.32, 0.12, 1.45), accentMat);
      roof.position.set(0, 2.32, tractorZ + 0.65);
      root.add(roof);
      if (isBackhoe) {
        const loader = new THREE.Mesh(boxGeo(2.2, 0.68, 0.72), darkTrimMat);
        loader.position.set(0, 0.82, -2.5);
        root.add(loader);
        const arm = new THREE.Mesh(boxGeo(0.28, 1.95, 0.32), bodyMat);
        arm.position.set(0, 1.95, 2.2);
        arm.rotation.x = 0.42;
        root.add(arm);
        addBeaconBar(root, 2.46, 0.65, 0.65, 'amber');
      }
      if (isTrailer) {
        addWheel(root, -W * 0.44, 0.45, 2.2, 0.45, 0.28, chromeMat, tyreMat, segs, wheels);
        addWheel(root, W * 0.44, 0.45, 2.2, 0.45, 0.28, chromeMat, tyreMat, segs, wheels);
        const hitch = new THREE.Mesh(boxGeo(0.22, 0.14, 1.4), darkTrimMat);
        hitch.position.set(0, 0.58, 0.2);
        root.add(hitch);
        const trailer = new THREE.Mesh(boxGeo(W * 0.96, 1.05, 3.3), woodMat);
        trailer.position.set(0, 1.15, 2.05);
        trailer.castShadow = true;
        root.add(trailer);
      }
    }
  }

  // === 6. CARS, SUVs, MPVs, MODIFIED, EVs, AMBULANCE, POLICE ===
  else {
    const isSuv = arch === 'suv' || arch === 'mod_suv' || arch === 'police';
    const isMpv = arch === 'mpv' || arch === 'lcv_van' || arch === 'ambulance';
    const isCoupe = arch === 'coupe';
    const isMod = arch.startsWith('mod_');
    const isEv = arch === 'ev_car';
    const isAmbulance = arch === 'ambulance';
    const isPolice = arch === 'police';

    const axZ = L * 0.31;
    addWheel(root, -W * 0.46, R, -axZ, R, 0.24, isMod ? brandMat : chromeMat, tyreMat, segs, wheels, frontPivots, true);
    addWheel(root, W * 0.46, R, -axZ, R, 0.24, isMod ? brandMat : chromeMat, tyreMat, segs, wheels, frontPivots, true);
    addWheel(root, -W * 0.46, R, axZ, R, 0.25, isMod ? brandMat : chromeMat, tyreMat, segs, wheels);
    addWheel(root, W * 0.46, R, axZ, R, 0.25, isMod ? brandMat : chromeMat, tyreMat, segs, wheels);

    const lowH = isSuv ? 0.8 : isMpv ? 1.08 : isCoupe ? 0.5 : 0.6;
    const baseY = R * 0.72 + (isMod && !isSuv ? -0.05 : 0.02);
    const lower = new THREE.Mesh(boxGeo(W, lowH, L), bodyMat);
    lower.position.set(0, baseY + lowH * 0.5, 0);
    lower.castShadow = true;
    root.add(lower);

    // Sculpted upper cabin greenhouse
    const cabH = isMpv ? H - baseY - lowH + 0.05 : isSuv ? 0.68 : isCoupe ? 0.44 : 0.56;
    const cabLen = isMpv ? L * 0.86 : isSuv ? L * 0.68 : isCoupe ? L * 0.48 : L * 0.56;
    const cabZ = isMpv ? 0.14 : isSuv ? 0.24 : 0.12;
    const cab = new THREE.Mesh(boxGeo(W * 0.88, cabH, cabLen), isMod && !isSuv ? darkTrimMat : bodyMat);
    cab.position.set(0, baseY + lowH + cabH * 0.46, cabZ);
    cab.castShadow = true;
    root.add(cab);

    const glass = new THREE.Mesh(boxGeo(W * 0.9, cabH * 0.72, cabLen * 0.88), glassMat);
    glass.position.set(0, baseY + lowH + cabH * 0.46, cabZ);
    root.add(glass);

    if (isMod) {
      // Enthusiast spoilers, front splitter, LED rack for overland SUV
      if (arch === 'mod_suv') {
        const rack = new THREE.Mesh(boxGeo(W * 0.8, 0.16, cabLen * 0.82), darkTrimMat);
        rack.position.set(0, H + 0.08, cabZ);
        root.add(rack);
        const bullbar = new THREE.Mesh(boxGeo(W * 0.78, 0.44, 0.22), darkTrimMat);
        bullbar.position.set(0, baseY + 0.35, -L * 0.5 - 0.08);
        root.add(bullbar);
      } else {
        const wing = new THREE.Mesh(boxGeo(W * 0.92, 0.07, 0.26), darkTrimMat);
        wing.position.set(0, baseY + lowH + 0.28, L * 0.46);
        root.add(wing);
        const splitter = new THREE.Mesh(boxGeo(W * 1.02, 0.08, 0.24), darkTrimMat);
        splitter.position.set(0, baseY + 0.06, -L * 0.5 - 0.04);
        root.add(splitter);
      }
    }

    if (isEv) {
      const drl = new THREE.Mesh(boxGeo(W * 0.82, 0.07, 0.06), new THREE.MeshBasicMaterial({ color: 0x7ef2e6 }));
      drl.position.set(0, baseY + lowH * 0.68, -L * 0.5 - 0.01);
      root.add(drl);
    }

    if (isAmbulance) {
      const stripe = new THREE.Mesh(boxGeo(W + 0.04, 0.22, L + 0.02), accentMat);
      stripe.position.set(0, baseY + lowH * 0.56, 0);
      root.add(stripe);
      const crossV = new THREE.Mesh(boxGeo(0.06, 0.52, 0.16), accentMat);
      const crossH = new THREE.Mesh(boxGeo(0.06, 0.16, 0.52), accentMat);
      for (const s of [-1, 1]) {
        const cv = crossV.clone();
        cv.position.set(s * (W * 0.51), baseY + lowH * 0.88, 0.25);
        root.add(cv);
        const ch = crossH.clone();
        ch.position.set(s * (W * 0.51), baseY + lowH * 0.88, 0.25);
        root.add(ch);
      }
      addBeaconBar(root, H + 0.08, -0.9, W * 0.68, 'ambulance');
    }

    if (isPolice) {
      const stripe = new THREE.Mesh(boxGeo(W + 0.04, 0.22, L + 0.02), accentMat);
      stripe.position.set(0, baseY + lowH * 0.52, 0);
      root.add(stripe);
      addBeaconBar(root, H + 0.08, 0.05, W * 0.68, 'police');
    }

    const emblem = new THREE.Mesh(boxGeo(0.24, 0.08, 0.05), brandMat);
    emblem.position.set(0, baseY + lowH * 0.56, -L * 0.5 - 0.01);
    root.add(emblem);
    const plate = new THREE.Mesh(boxGeo(0.56, 0.14, 0.05), plateMat);
    plate.position.set(0, baseY + 0.22, -L * 0.5 - 0.01);
    root.add(plate);
    addLights(root, W * 0.46, baseY + lowH * 0.58, -L * 0.5 - 0.01, baseY + lowH * 0.62, L * 0.5 + 0.01, headMat, tailMat);
  }

  root.userData.wheels = wheels;
  root.userData.frontPivots = frontPivots;
  root.userData.wheelRadius = R;
  root.userData.hasEmergencyLights = Boolean(spec.hasEmergencyLights);
  root.userData.specId = spec.id;
  return root;
}
