import * as THREE from 'three';
import type { VehicleCategory } from './vehicleRigMath';
import type { DetectedWheelSpec } from './glbSurgery';

export type WheelAlloyStyle =
  | 'formula'
  | 'sport'
  | 'suv'
  | 'commercial'
  | 'sedan'
  | 'auto'
  | 'bike';

export function pickAlloyStyle(category: VehicleCategory, fileName: string): WheelAlloyStyle {
  const n = fileName.toLowerCase();
  if (/formula|f1/.test(n)) return 'formula';
  if (category === 'race' || category === 'coupe' || /muscle|hypercar|cyberpunk/.test(n)) return 'sport';
  if (category === 'suv' || /pickup|wagon/.test(n)) return 'suv';
  if (category === 'bus' || category === 'truck') return 'commercial';
  if (category === 'auto') return 'auto';
  if (category === 'bike') return 'bike';
  return 'sedan';
}

interface SharedWheelMats {
  rubber: THREE.MeshStandardMaterial;
  alloySilver: THREE.MeshStandardMaterial;
  alloyGunmetal: THREE.MeshStandardMaterial;
  steelCommercial: THREE.MeshStandardMaterial;
  autoRim: THREE.MeshStandardMaterial;
  rotor: THREE.MeshStandardMaterial;
  caliperRed: THREE.MeshStandardMaterial;
  caliperDark: THREE.MeshStandardMaterial;
  aeroCarbon: THREE.MeshStandardMaterial;
  lockRed: THREE.MeshStandardMaterial;
  lockBlue: THREE.MeshStandardMaterial;
  stripeGold: THREE.MeshStandardMaterial;
  lugChrome: THREE.MeshStandardMaterial;
}

let cachedMats: SharedWheelMats | null = null;

function getMats(): SharedWheelMats {
  if (cachedMats) return cachedMats;
  cachedMats = {
    rubber: new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.88, metalness: 0.04 }),
    alloySilver: new THREE.MeshStandardMaterial({ color: 0xd0d6dd, roughness: 0.24, metalness: 0.84 }),
    alloyGunmetal: new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.28, metalness: 0.82 }),
    steelCommercial: new THREE.MeshStandardMaterial({ color: 0xaab2ba, roughness: 0.36, metalness: 0.72 }),
    autoRim: new THREE.MeshStandardMaterial({ color: 0xd7dce0, roughness: 0.38, metalness: 0.6 }),
    rotor: new THREE.MeshStandardMaterial({ color: 0x737980, roughness: 0.42, metalness: 0.85 }),
    caliperRed: new THREE.MeshStandardMaterial({ color: 0xc92525, roughness: 0.35, metalness: 0.45 }),
    caliperDark: new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.5, metalness: 0.5 }),
    aeroCarbon: new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.34, metalness: 0.55 }),
    lockRed: new THREE.MeshStandardMaterial({ color: 0xd62b2b, roughness: 0.3, metalness: 0.75 }),
    lockBlue: new THREE.MeshStandardMaterial({ color: 0x1e66c8, roughness: 0.3, metalness: 0.75 }),
    stripeGold: new THREE.MeshStandardMaterial({ color: 0xe3b84b, roughness: 0.45, metalness: 0.2 }),
    lugChrome: new THREE.MeshStandardMaterial({ color: 0xe8edf2, roughness: 0.18, metalness: 0.92 }),
  };
  return cachedMats;
}

/**
 * Builds a true full-width sculpted 3D rubber tire + recessed brake rotor + caliper +
 * class-accurate multi-spoke alloy wheel to REPLACE a removed baked tire cleanly.
 */
export function buildProperAlloyWheel(
  spec: DetectedWheelSpec,
  style: WheelAlloyStyle,
  disposableGeos: THREE.BufferGeometry[]
): { steerPivot: THREE.Group; spinPivot: THREE.Group } {
  const m = getMats();
  const r = spec.radiusM;
  const w = spec.widthM;
  const hw = w * 0.5;
  const outerSign = spec.side === 'left' ? -1 : 1; // +X for right side, -X for left side

  const steerPivot = new THREE.Group();
  steerPivot.position.set(spec.centerX, spec.centerY, spec.centerZ);

  const spinPivot = new THREE.Group();
  steerPivot.add(spinPivot);

  const rimR =
    style === 'formula'
      ? r * 0.58
      : style === 'sport'
        ? r * 0.72
        : style === 'suv'
          ? r * 0.62
          : style === 'commercial'
            ? r * 0.58
            : style === 'auto'
              ? r * 0.54
              : style === 'bike'
                ? r * 0.72
                : r * 0.66;

  // Sculpted LatheGeometry tire profile (rounded sidewall, curved tread shoulders, bead lip)
  const sh = r * (style === 'formula' ? 0.08 : 0.13);
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(rimR * 0.98, -hw * 0.92),
    new THREE.Vector2(rimR + (r - rimR) * 0.55, -hw),
    new THREE.Vector2(r - sh * 0.4, -hw * 0.95),
    new THREE.Vector2(r, -hw * 0.74),
    new THREE.Vector2(r, hw * 0.74),
    new THREE.Vector2(r - sh * 0.4, hw * 0.95),
    new THREE.Vector2(rimR + (r - rimR) * 0.55, hw),
    new THREE.Vector2(rimR * 0.98, hw * 0.92),
  ];
  const tireGeo = new THREE.LatheGeometry(profile, 24);
  tireGeo.rotateZ(Math.PI / 2); // Align rotational axis with X
  disposableGeos.push(tireGeo);
  const tireMesh = new THREE.Mesh(tireGeo, m.rubber);
  tireMesh.castShadow = true;
  tireMesh.receiveShadow = true;
  spinPivot.add(tireMesh);

  // Subtle alloy rim barrel lip facing outward
  const rimMat =
    style === 'sport'
      ? m.alloyGunmetal
      : style === 'commercial'
        ? m.steelCommercial
        : style === 'auto'
          ? m.autoRim
          : style === 'formula'
            ? m.aeroCarbon
            : m.alloySilver;

  const lipGeo = new THREE.TorusGeometry(rimR * 0.99, Math.max(0.012, r * 0.042), 8, 24);
  lipGeo.rotateY(Math.PI / 2);
  disposableGeos.push(lipGeo);
  const lipOut = new THREE.Mesh(lipGeo, style === 'formula' ? m.stripeGold : m.alloySilver);
  lipOut.position.x = outerSign * (hw * 0.88);
  spinPivot.add(lipOut);

  if (spec.isCenter) {
    const lipIn = new THREE.Mesh(lipGeo, m.alloySilver);
    lipIn.position.x = -outerSign * (hw * 0.88);
    spinPivot.add(lipIn);
  }

  // Solid recessed inner wheel drum (blocks seeing daylight through the empty carved arch!)
  const drumGeo = new THREE.CylinderGeometry(rimR * 0.97, rimR * 0.97, w * 0.72, 20);
  drumGeo.rotateZ(Math.PI / 2);
  disposableGeos.push(drumGeo);
  const drum = new THREE.Mesh(drumGeo, m.rubber);
  spinPivot.add(drum);

  // Recessed steel brake rotor disc (stays non-rotating with steerPivot for realism? Actually fine inside spinPivot with subtle grooves)
  if (style !== 'auto') {
    const rotorGeo = new THREE.CylinderGeometry(rimR * 0.74, rimR * 0.74, 0.025, 18);
    rotorGeo.rotateZ(Math.PI / 2);
    disposableGeos.push(rotorGeo);
    const rotor = new THREE.Mesh(rotorGeo, m.rotor);
    rotor.position.x = outerSign * (hw * 0.34);
    spinPivot.add(rotor);

    // Fixed brake caliper attached to steerPivot (doesn't spin!)
    const calGeo = new THREE.BoxGeometry(0.06, rimR * 0.38, rimR * 0.24);
    disposableGeos.push(calGeo);
    const calMat = style === 'sport' || style === 'formula' ? m.caliperRed : m.caliperDark;
    const cal = new THREE.Mesh(calGeo, calMat);
    cal.position.set(outerSign * (hw * 0.38), rimR * 0.14, rimR * 0.44 * (spec.isFront ? 1 : -1));
    steerPivot.add(cal);
  }

  // Center wheel hub cap + class-specific spoke design
  const hubX = outerSign * (hw * 0.72);
  const buildSpokes = (
    count: number,
    spokeW: number,
    spokeThick: number,
    radialLen: number,
    mat: THREE.Material,
    pairOffset = 0
  ) => {
    const sGeo = new THREE.BoxGeometry(spokeThick, radialLen, spokeW);
    disposableGeos.push(sGeo);
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const offsets = pairOffset > 0 ? [-pairOffset, pairOffset] : [0];
      for (const off of offsets) {
        const mesh = new THREE.Mesh(sGeo, mat);
        const a = ang + off;
        const rr = rimR * 0.5;
        mesh.position.set(hubX, Math.sin(a) * rr, Math.cos(a) * rr);
        mesh.rotation.x = -(a - Math.PI * 0.5);
        spinPivot.add(mesh);
      }
    }
  };

  if (style === 'formula') {
    const coverGeo = new THREE.CylinderGeometry(rimR * 0.94, rimR * 0.94, 0.03, 20);
    coverGeo.rotateZ(Math.PI / 2);
    const nutGeo = new THREE.CylinderGeometry(rimR * 0.18, rimR * 0.22, 0.06, 6);
    nutGeo.rotateZ(Math.PI / 2);
    disposableGeos.push(coverGeo, nutGeo);
    const cover = new THREE.Mesh(coverGeo, m.aeroCarbon);
    cover.position.x = hubX;
    spinPivot.add(cover);
    const nut = new THREE.Mesh(nutGeo, spec.side === 'left' ? m.lockRed : m.lockBlue);
    nut.position.x = outerSign * (hw * 0.85);
    spinPivot.add(nut);
  } else if (style === 'sport') {
    // 5 twin-spoke gunmetal performance alloys
    buildSpokes(5, Math.max(0.02, rimR * 0.1), 0.032, rimR * 0.88, rimMat, 0.14);
  } else if (style === 'suv') {
    // 6 chunky brushed-silver off-road spokes
    buildSpokes(6, Math.max(0.032, rimR * 0.16), 0.036, rimR * 0.86, rimMat);
  } else if (style === 'commercial') {
    // Heavy steel deep-dish commercial face with 8 cooling slots & 10-lug hub
    const dishGeo = new THREE.CylinderGeometry(rimR * 0.92, rimR * 0.72, w * 0.3, 18);
    dishGeo.rotateZ(Math.PI / 2);
    disposableGeos.push(dishGeo);
    const dish = new THREE.Mesh(dishGeo, m.steelCommercial);
    dish.position.x = outerSign * (hw * 0.45);
    if (spec.side === 'left') dish.rotation.z = Math.PI;
    spinPivot.add(dish);
    const lugGeo = new THREE.CylinderGeometry(r * 0.03, r * 0.03, 0.05, 6);
    lugGeo.rotateZ(Math.PI / 2);
    disposableGeos.push(lugGeo);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const lug = new THREE.Mesh(lugGeo, m.lugChrome);
      lug.position.set(outerSign * (hw * 0.66), Math.sin(a) * rimR * 0.44, Math.cos(a) * rimR * 0.44);
      spinPivot.add(lug);
    }
  } else if (style === 'auto') {
    // Classic compact auto-rickshaw pressed steel dish with 4 vents
    const dishGeo = new THREE.CylinderGeometry(rimR * 0.92, rimR * 0.92, 0.035, 16);
    dishGeo.rotateZ(Math.PI / 2);
    disposableGeos.push(dishGeo);
    const dish = new THREE.Mesh(dishGeo, m.autoRim);
    dish.position.x = hubX;
    spinPivot.add(dish);
    if (spec.isCenter) {
      const dishOther = new THREE.Mesh(dishGeo, m.autoRim);
      dishOther.position.x = -hubX;
      spinPivot.add(dishOther);
    }
    buildSpokes(4, Math.max(0.025, rimR * 0.16), 0.042, rimR * 0.8, m.alloyGunmetal);
  } else if (style === 'bike') {
    // Dual-sided crisp wire spokes
    buildSpokes(8, Math.max(0.01, rimR * 0.045), 0.016, rimR * 1.82, m.alloySilver);
  } else {
    // Crisp 5-double-spoke machined silver sedan/hatch/van/EV alloy
    buildSpokes(5, Math.max(0.022, rimR * 0.12), 0.03, rimR * 0.88, rimMat, 0.09);
  }

  // Center axle cap + chrome lug ring
  const capGeo = new THREE.CylinderGeometry(rimR * 0.22, rimR * 0.24, 0.052, 12);
  capGeo.rotateZ(Math.PI / 2);
  disposableGeos.push(capGeo);
  const cap = new THREE.Mesh(capGeo, style === 'formula' ? m.aeroCarbon : m.lugChrome);
  cap.position.x = outerSign * (hw * 0.78);
  spinPivot.add(cap);

  return { steerPivot, spinPivot };
}
