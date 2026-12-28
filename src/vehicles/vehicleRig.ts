import * as THREE from 'three';
import { VehicleSpec, VehicleTune, RIM_FINISHES } from '../data/vehicles';
import { VehicleState } from '../physics/vehiclePhysics';
import { computeTurnSignalActive, TurnSignalMode } from './vehicleRigMath';

export interface VehicleLightingInput {
  reversing: boolean;
  turnSignal: TurnSignalMode;
  elapsedSec: number;
  characterId?: string;
}

export interface VehicleRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  paintMaterials: THREE.MeshPhysicalMaterial[];
  rimMaterials: THREE.MeshStandardMaterial[];
  brakeLightMat: THREE.MeshStandardMaterial;
  headLightMat: THREE.MeshStandardMaterial;
  lipSpoiler: THREE.Mesh;
  gtWing: THREE.Group;
  wheelPivots: THREE.Group[]; // FL, FR, RL, RR
  wheelSpinners: THREE.Group[];
  headlightGlow: THREE.Mesh;
  applyTune: (tune: VehicleTune) => void;
  updateFromState: (
    state: VehicleState,
    braking: boolean,
    headlightsOn: boolean,
    lighting?: VehicleLightingInput
  ) => void;
}

function createSculptedProfileGeometry(
  profile: [number, number][],
  width: number,
  bevelSize = 0.08
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(profile[0][0], profile[0][1]);
  for (let i = 1; i < profile.length; i++) {
    shape.lineTo(profile[i][0], profile[i][1]);
  }
  shape.closePath();

  const innerW = Math.max(0.2, width - bevelSize * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize: bevelSize * 0.85,
    bevelSegments: 3,
    curveSegments: 6,
  });
  geo.translate(0, 0, -innerW * 0.5);
  // Rotate +PI/2 around Y so +X shape front maps cleanly to -Z vehicle forward!
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

interface DetailedAutoParts {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  paintMat: THREE.MeshPhysicalMaterial;
  canopyMat: THREE.MeshStandardMaterial;
  rimMat: THREE.MeshStandardMaterial;
  headLightMat: THREE.MeshStandardMaterial;
  brakeLightMat: THREE.MeshStandardMaterial;
  leftTurnMat: THREE.MeshStandardMaterial;
  rightTurnMat: THREE.MeshStandardMaterial;
  reverseMat: THREE.MeshStandardMaterial;
  frontSteerPivot: THREE.Group;
  handlebarPivot: THREE.Group;
  wheelSpinners: THREE.Group[]; // [front, rearL, rearR]
  lipSpoiler: THREE.Mesh;
  gtWing: THREE.Group;
}

function buildDetailedKeralaAutoMesh(
  bodyColor: number | string,
  rimHex: number | string,
  rimMetalness: number,
  plateTex?: THREE.CanvasTexture,
  isEmeraldCanopy = false
): DetailedAutoParts {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(bodyColor),
    roughness: 0.24,
    metalness: 0.36,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  // Iconic Kerala saffron-gold canopy & upper beltline stripe!
  const saffronMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4be1e,
    roughness: 0.28,
    metalness: 0.14,
    clearcoat: 0.65,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: isEmeraldCanopy ? 0xf5c828 : 0xf7ca2a,
    emissive: 0x3a2a04,
    emissiveIntensity: 0.14,
    roughness: 0.66,
    metalness: 0.04,
  });
  const canvasFoldMat = new THREE.MeshStandardMaterial({
    color: 0xd9a010,
    roughness: 0.82,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x181c20, roughness: 0.58, metalness: 0.25 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.92, metalness: 0.02 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6ebf0, metalness: 0.95, roughness: 0.12 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(rimHex),
    metalness: rimMetalness,
    roughness: 0.22,
  });
  const seatLeatherMat = new THREE.MeshStandardMaterial({ color: 0x4a2c1d, roughness: 0.72 });
  const seatPipingMat = new THREE.MeshStandardMaterial({ color: 0xd9a343, roughness: 0.52 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x427084,
    roughness: 0.06,
    metalness: 0.22,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const headLightMat = new THREE.MeshStandardMaterial({
    color: 0xfffdf2,
    emissive: 0xffefc2,
    emissiveIntensity: 0.9,
    roughness: 0.12,
  });
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0x9a1914,
    emissive: 0xff261a,
    emissiveIntensity: 0.45,
    roughness: 0.22,
  });
  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xff9500,
    emissiveIntensity: 0.75,
    roughness: 0.22,
  });
  const leftTurnMat = new THREE.MeshStandardMaterial({
    color: 0xb06d08,
    emissive: 0xff9500,
    emissiveIntensity: 0.0,
    roughness: 0.22,
  });
  const rightTurnMat = new THREE.MeshStandardMaterial({
    color: 0xb06d08,
    emissive: 0xff9500,
    emissiveIntensity: 0.0,
    roughness: 0.22,
  });
  const reverseMat = new THREE.MeshStandardMaterial({
    color: 0xe8edf2,
    emissive: 0xffffff,
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });

  // 1. Ribbed Rubber Floor Pan & Rounded Step-in Sills
  const floorPan = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.09, 2.08), darkTrimMat);
  floorPan.position.set(0, 0.34, 0.02);
  floorPan.receiveShadow = true;
  bodyGroup.add(floorPan);

  const floorMat = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.03, 1.32), rubberMat);
  floorMat.position.set(0, 0.395, 0.05);
  bodyGroup.add(floorMat);
  for (let rz = -0.45; rz <= 0.55; rz += 0.2) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.015, 0.045), darkTrimMat);
    rib.position.set(0, 0.415, rz);
    bodyGroup.add(rib);
  }

  // Curved side step-in entry sill trim on both open passenger sides
  for (const sx of [-1, 1]) {
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.92), chromeMat);
    sill.position.set(sx * 0.67, 0.38, -0.02);
    bodyGroup.add(sill);
    const guardTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.88, 8), darkTrimMat);
    guardTube.rotation.x = Math.PI / 2;
    guardTube.position.set(sx * 0.73, 0.33, 0.02);
    bodyGroup.add(guardTube);
  }

  // 2. Sculpted Curved Front Nose Apron (ExtrudeGeometry!) + Saffron Upper Collar + Chrome Beading
  const noseProfile: [number, number][] = [
    [-0.22, 0.34],
    [0.34, 0.34],
    [0.44, 0.58],
    [0.38, 0.92],
    [0.22, 1.1],
    [-0.1, 1.08],
    [-0.24, 0.88],
  ];
  const noseHull = new THREE.Mesh(createSculptedProfileGeometry(noseProfile, 1.24, 0.06), paintMat);
  noseHull.position.set(0, 0.02, -0.84);
  noseHull.castShadow = true;
  noseHull.receiveShadow = true;
  bodyGroup.add(noseHull);

  // Iconic saffron-yellow upper shoulder belt band wrapping front cowl & nose
  const frontBand = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.18, 0.66), saffronMat);
  frontBand.position.set(0, 0.96, -0.9);
  bodyGroup.add(frontBand);
  const frontChromeTrim = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.032, 0.7), chromeMat);
  frontChromeTrim.position.set(0, 0.86, -0.9);
  bodyGroup.add(frontChromeTrim);
  // Signature brass/gold Kerala badge crest & roof canopy number strip
  const noseBadge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.025, 12),
    new THREE.MeshStandardMaterial({ color: 0xf4c430, metalness: 0.78, roughness: 0.24 })
  );
  noseBadge.rotation.x = Math.PI / 2;
  noseBadge.position.set(0, 0.98, -1.24);
  bodyGroup.add(noseBadge);
  const autoNamePlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.11, 0.045),
    new THREE.MeshStandardMaterial({ color: 0x0e3b28, emissive: 0x0f2e1f, emissiveIntensity: 0.35, roughness: 0.35 })
  );
  autoNamePlate.position.set(0, 1.72, -0.94);
  bodyGroup.add(autoNamePlate);

  // Sculpted Rear Passenger Tub + Engine Bay Housing (swept wing side panels!)
  const rearTubProfile: [number, number][] = [
    [-0.76, 0.34],
    [0.54, 0.34],
    [0.56, 0.82],
    [0.42, 0.96],
    [-0.48, 0.96],
    [-0.72, 0.82],
  ];
  const rearTub = new THREE.Mesh(createSculptedProfileGeometry(rearTubProfile, 1.44, 0.055), paintMat);
  rearTub.position.set(0, 0.02, 0.52);
  rearTub.castShadow = true;
  rearTub.receiveShadow = true;
  bodyGroup.add(rearTub);

  // Signature Kerala yellow lower waist stripe across both sides and rear deck
  const rearYellowStripe = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.17, 1.26), saffronMat);
  rearYellowStripe.position.set(0, 0.88, 0.58);
  bodyGroup.add(rearYellowStripe);
  const rearChromeTrim = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 1.3), chromeMat);
  rearChromeTrim.position.set(0, 0.79, 0.58);
  bodyGroup.add(rearChromeTrim);

  // Rear curved wheel arch flares
  for (const sx of [-1, 1]) {
    const rArch = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 16, Math.PI), darkTrimMat);
    rArch.rotation.y = Math.PI / 2;
    rArch.position.set(sx * 0.73, 0.25, 0.82);
    bodyGroup.add(rArch);
    // Rubber rear mudflap
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.03), rubberMat);
    flap.position.set(sx * 0.62, 0.22, 1.15);
    bodyGroup.add(flap);
  }

  // Rear Engine Louver Grille + Exposed Muffler Silencer + Chrome Exhaust Tailpipe
  const louverPlate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.26, 0.04), darkTrimMat);
  louverPlate.position.set(0, 0.52, 1.31);
  bodyGroup.add(louverPlate);
  for (let ly = 0.43; ly <= 0.61; ly += 0.045) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.018, 0.055), chromeMat);
    slat.position.set(0, ly, 1.315);
    bodyGroup.add(slat);
  }
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.48, 10), darkTrimMat);
  muffler.rotation.z = Math.PI / 2;
  muffler.position.set(-0.22, 0.24, 1.06);
  bodyGroup.add(muffler);
  const exhaustTip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.24, 8), chromeMat);
  exhaustTip.rotation.x = Math.PI / 2 + 0.15;
  exhaustTip.position.set(-0.4, 0.22, 1.24);
  bodyGroup.add(exhaustTip);

  // Rear Side-Mounted Spare Wheel in Chrome Carrier Ring!
  const spareGroup = new THREE.Group();
  spareGroup.position.set(0.32, 0.72, 1.36);
  const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 16), rubberMat);
  spareTire.rotation.x = Math.PI / 2;
  spareGroup.add(spareTire);
  const spareRim = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.13, 12), rimMat);
  spareRim.rotation.x = Math.PI / 2;
  spareGroup.add(spareRim);
  const spareHub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.145, 8), chromeMat);
  spareHub.rotation.x = Math.PI / 2;
  spareGroup.add(spareHub);
  bodyGroup.add(spareGroup);

  // 3. Tubular Chrome Wraparound Front & Rear Crash Guards
  const makeCrashBar = (y: number, z: number, halfW: number) => {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, halfW * 2, 10), chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, y, z);
    bodyGroup.add(bar);
    for (const sx of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), chromeMat);
      cap.position.set(sx * halfW, y, z);
      bodyGroup.add(cap);
    }
  };
  makeCrashBar(0.45, -1.32, 0.66);
  makeCrashBar(0.56, -1.3, 0.6);
  for (const sx of [-0.58, 0.58]) {
    const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.2, 8), chromeMat);
    upright.position.set(sx, 0.5, -1.31);
    bodyGroup.add(upright);
  }
  makeCrashBar(0.42, 1.38, 0.72);
  makeCrashBar(0.54, 1.36, 0.68);

  // 4. Recessed Round Chrome Headlight + Fluted Lens + Twin Bullet Amber Blinkers
  const hlHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.135, 0.16, 16), chromeMat);
  hlHousing.rotation.x = Math.PI / 2;
  hlHousing.position.set(0, 0.76, -1.24);
  bodyGroup.add(hlHousing);
  const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.06, 16), headLightMat);
  hlLens.rotation.x = Math.PI / 2;
  hlLens.position.set(0, 0.76, -1.3);
  bodyGroup.add(hlLens);
  const hlVisorShape = new THREE.Shape();
  const vOuter = 0.156;
  const vInner = 0.138;
  for (let i = 0; i <= 12; i++) {
    const a = 0.12 * Math.PI + (i / 12) * 0.76 * Math.PI;
    const x = Math.cos(a) * vOuter;
    const y = Math.sin(a) * vOuter;
    if (i === 0) hlVisorShape.moveTo(x, y);
    else hlVisorShape.lineTo(x, y);
  }
  for (let i = 12; i >= 0; i--) {
    const a = 0.12 * Math.PI + (i / 12) * 0.76 * Math.PI;
    hlVisorShape.lineTo(Math.cos(a) * vInner, Math.sin(a) * vInner);
  }
  hlVisorShape.closePath();
  const hlVisorGeo = new THREE.ExtrudeGeometry(hlVisorShape, { depth: 0.075, bevelEnabled: false });
  const hlVisor = new THREE.Mesh(hlVisorGeo, chromeMat);
  hlVisor.position.set(0, 0.76, -1.36);
  bodyGroup.add(hlVisor);

  for (const sx of [-1, 1]) {
    const blinkStalk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 6), chromeMat);
    blinkStalk.rotation.z = Math.PI / 2;
    blinkStalk.position.set(sx * 0.54, 0.84, -1.24);
    bodyGroup.add(blinkStalk);
    const blinkBody = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.09, 10), darkTrimMat);
    blinkBody.rotation.x = Math.PI / 2;
    blinkBody.position.set(sx * 0.6, 0.84, -1.24);
    bodyGroup.add(blinkBody);
    const blinkLens = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), sx < 0 ? leftTurnMat : rightTurnMat);
    blinkLens.position.set(sx * 0.6, 0.84, -1.28);
    bodyGroup.add(blinkLens);
  }

  // Twin Recessed Circular Rear Taillight Clusters (Brake + Amber Turn + White Reverse)
  for (const sx of [-0.52, 0.52]) {
    const clusterBezel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.07), darkTrimMat);
    clusterBezel.position.set(sx, 0.68, 1.3);
    bodyGroup.add(clusterBezel);
    const brakeBulb = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.05, 12), brakeLightMat);
    brakeBulb.rotation.x = Math.PI / 2;
    brakeBulb.position.set(sx + (sx > 0 ? 0.05 : -0.05), 0.69, 1.33);
    bodyGroup.add(brakeBulb);
    const turnBulb = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.045), sx < 0 ? leftTurnMat : rightTurnMat);
    turnBulb.position.set(sx + (sx > 0 ? -0.05 : 0.05), 0.71, 1.33);
    bodyGroup.add(turnBulb);
    const revBulb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.036, 0.045), reverseMat);
    revBulb.position.set(sx + (sx > 0 ? -0.05 : 0.05), 0.64, 1.33);
    bodyGroup.add(revBulb);
  }

  // Authentic KL-07 Yellow Commercial Auto License Plates (Front & Rear)
  const plateMat = plateTex
    ? new THREE.MeshStandardMaterial({ map: plateTex, color: 0xf7d046, roughness: 0.36 })
    : new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.38 });
  const fPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.028), plateMat);
  fPlate.position.set(0, 0.54, -1.29);
  bodyGroup.add(fPlate);
  const rPlate = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.13, 0.028), plateMat);
  rPlate.position.set(-0.26, 0.84, 1.32);
  bodyGroup.add(rPlate);

  // 5. Detailed Open Interior: Driver Saddle, Ribbed Passenger Bench, Armrests, Grab Rail, Dashboard & Digital Fare Meter!
  // Driver saddle seat + pedestal
  const driverPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.32, 8), darkTrimMat);
  driverPost.position.set(0, 0.52, -0.34);
  bodyGroup.add(driverPost);
  const driverSeat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.38), seatLeatherMat);
  driverSeat.position.set(0, 0.7, -0.34);
  bodyGroup.add(driverSeat);
  const driverBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.08), seatLeatherMat);
  driverBack.position.set(0, 0.86, -0.15);
  bodyGroup.add(driverBack);

  // Passenger rear dual-tone ribbed bench seat with golden piping & armrests
  const paxSeat = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.15, 0.46), seatLeatherMat);
  paxSeat.position.set(0, 0.72, 0.68);
  bodyGroup.add(paxSeat);
  for (let px = -0.45; px <= 0.45; px += 0.225) {
    const cushionRib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.42), seatPipingMat);
    cushionRib.position.set(px, 0.805, 0.68);
    bodyGroup.add(cushionRib);
  }
  const paxBack = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.46, 0.12), seatLeatherMat);
  paxBack.position.set(0, 1.0, 0.92);
  paxBack.rotation.x = -0.12;
  bodyGroup.add(paxBack);
  for (const sx of [-0.56, 0.56]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.42), seatLeatherMat);
    arm.position.set(sx, 0.88, 0.68);
    bodyGroup.add(arm);
  }
  // Chrome passenger grab bar behind driver seat
  const grabBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.92, 8), chromeMat);
  grabBar.rotation.z = Math.PI / 2;
  grabBar.position.set(0, 1.02, -0.05);
  bodyGroup.add(grabBar);

  // Dashboard cowl + speedometer pod + classic hanging Kerala Digital Fare Meter!
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.18, 0.26), darkTrimMat);
  dash.position.set(0, 1.04, -0.78);
  bodyGroup.add(dash);
  const meterBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.09), darkTrimMat);
  meterBox.position.set(0.32, 1.02, -0.82);
  bodyGroup.add(meterBox);
  const meterDisplay = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.055, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x1a0808, emissive: 0xff3b2f, emissiveIntensity: 1.6 })
  );
  meterDisplay.position.set(0.32, 1.02, -0.77);
  bodyGroup.add(meterDisplay);
  const speedo = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.06, 12), chromeMat);
  speedo.rotation.x = Math.PI / 3;
  speedo.position.set(0, 1.15, -0.76);
  bodyGroup.add(speedo);

  // Handlebar Steering Pivot (rotates live with steering!)
  const handlebarPivot = new THREE.Group();
  handlebarPivot.position.set(0, 1.0, -0.66);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.28, 8), chromeMat);
  stem.position.set(0, -0.05, 0);
  handlebarPivot.add(stem);
  const hBar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.66, 8), chromeMat);
  hBar.rotation.z = Math.PI / 2;
  hBar.position.set(0, 0.1, 0.04);
  handlebarPivot.add(hBar);
  for (const sx of [-0.31, 0.31]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.14, 8), rubberMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(sx, 0.1, 0.05);
    handlebarPivot.add(grip);
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.014, 0.022), chromeMat);
    lever.position.set(sx * 0.72, 0.095, -0.02);
    handlebarPivot.add(lever);
  }
  bodyGroup.add(handlebarPivot);

  // 6. Tubular Cabin Pillars, Framed Windshield, Single Wiper & Classic Side Mirrors
  for (const sx of [-0.62, 0.62]) {
    const aPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.74, 8), darkTrimMat);
    aPillar.position.set(sx, 1.38, -0.84);
    aPillar.rotation.x = 0.22;
    bodyGroup.add(aPillar);
    const bPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.76, 8), darkTrimMat);
    bPillar.position.set(sx, 1.34, 0.28);
    bodyGroup.add(bPillar);
    const cPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.74, 8), darkTrimMat);
    cPillar.position.set(sx, 1.36, 1.06);
    cPillar.rotation.x = -0.14;
    bodyGroup.add(cPillar);
    // Side canvas trim bar along roof edge
    const roofSide = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 2.02), darkTrimMat);
    roofSide.position.set(sx, 1.7, 0.12);
    bodyGroup.add(roofSide);
    // Round stalk side mirror
    const mStalk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), chromeMat);
    mStalk.rotation.z = Math.PI / 2;
    mStalk.position.set(sx + (sx > 0 ? 0.08 : -0.08), 1.24, -0.86);
    bodyGroup.add(mStalk);
    const mCap = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.032, 12), darkTrimMat);
    mCap.rotation.x = Math.PI / 2;
    mCap.position.set(sx + (sx > 0 ? 0.16 : -0.16), 1.24, -0.86);
    bodyGroup.add(mCap);
  }

  // Framed Tinted Safety Glass Windshield (open perimeter bars so interior shines through!)
  const wsGroup = new THREE.Group();
  wsGroup.position.set(0, 1.38, -0.84);
  wsGroup.rotation.x = 0.22;
  const wsTop = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.048, 0.056), darkTrimMat);
  wsTop.position.set(0, 0.295, 0);
  wsGroup.add(wsTop);
  const wsBot = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.052, 0.056), darkTrimMat);
  wsBot.position.set(0, -0.295, 0);
  wsGroup.add(wsBot);
  for (const sx of [-0.616, 0.616]) {
    const wsRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.056), darkTrimMat);
    wsRail.position.set(sx, 0, 0);
    wsGroup.add(wsRail);
  }
  const wsGlass = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.54, 0.016), glassMat);
  wsGroup.add(wsGlass);
  const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.42, 0.022), darkTrimMat);
  wiper.position.set(-0.08, -0.02, -0.026);
  wiper.rotation.z = 0.42;
  wsGroup.add(wiper);
  bodyGroup.add(wsGroup);

  // 7. Iconic Low-Arched Folding Canvas Canopy (ExtrudeGeometry along Z, exact width & length!)
  const canopyHalfW = 0.685;
  const canopyArchH = 0.21;
  const canopyShellT = 0.052;
  const canopyBaseY = 1.69;
  const canopyStartZ = -0.92;
  const canopyLength = 2.08;
  const archYAt = (normX: number) => Math.sqrt(Math.max(0, 1 - normX * normX)) * canopyArchH;

  const makeArchStripGeo = (halfW: number, archH: number, thickness: number, depth: number, segs = 20) => {
    const shape = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const a = Math.PI * (1 - t); // PI -> 0 (left to right)
      const x = Math.cos(a) * halfW;
      const y = Math.sin(a) * archH + thickness;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    for (let i = segs; i >= 0; i--) {
      const t = i / segs;
      const a = Math.PI * (1 - t);
      const x = Math.cos(a) * (halfW - 0.018);
      const y = Math.sin(a) * Math.max(0.01, archH - 0.015);
      shape.lineTo(x, y);
    }
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
  };

  const canopyRoof = new THREE.Mesh(
    makeArchStripGeo(canopyHalfW, canopyArchH, canopyShellT, canopyLength, 22),
    canopyMat
  );
  canopyRoof.position.set(0, canopyBaseY, canopyStartZ);
  canopyRoof.castShadow = true;
  canopyRoof.receiveShadow = true;
  bodyGroup.add(canopyRoof);

  // Subtle dark rubber drip trim framing front rain-visor overhang & rear edge
  const frontBrowTrim = new THREE.Mesh(
    makeArchStripGeo(canopyHalfW + 0.01, canopyArchH + 0.006, 0.025, 0.06, 18),
    darkTrimMat
  );
  frontBrowTrim.position.set(0, canopyBaseY - 0.012, canopyStartZ - 0.025);
  bodyGroup.add(frontBrowTrim);

  // 5 transverse tension bow ribs sculpting the folding fabric silhouette
  const bowGeo = makeArchStripGeo(canopyHalfW + 0.014, canopyArchH + 0.01, 0.022, 0.048, 18);
  for (let rz = -0.78; rz <= 1.02; rz += 0.45) {
    const bow = new THREE.Mesh(bowGeo, canvasFoldMat);
    bow.position.set(0, canopyBaseY + 0.036, rz);
    bodyGroup.add(bow);
  }

  // Rear canvas curtain panel framed around a genuine clear rear window + rolled flap tie!
  const rcTop = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.16, 0.085), canopyMat);
  rcTop.position.set(0, 1.62, 1.12);
  bodyGroup.add(rcTop);
  const rcBot = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.24, 0.085), canopyMat);
  rcBot.position.set(0, 1.09, 1.12);
  bodyGroup.add(rcBot);
  for (const sx of [-0.52, 0.52]) {
    const rcSide = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.085), canopyMat);
    rcSide.position.set(sx, 1.38, 1.12);
    bodyGroup.add(rcSide);
  }
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.34, 0.02), glassMat);
  rearWin.position.set(0, 1.38, 1.12);
  bodyGroup.add(rearWin);
  const rearRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.8, 12), canvasFoldMat);
  rearRoll.rotation.z = Math.PI / 2;
  rearRoll.position.set(0, 1.56, 1.175);
  bodyGroup.add(rearRoll);

  // Overhead Chrome Luggage Carrier Rail (feet cleanly anchored right into the arch!)
  const carrierRailX = 0.42;
  const carrierRoofY = canopyBaseY + canopyShellT + archYAt(carrierRailX / canopyHalfW);
  const carrierTopY = canopyBaseY + canopyShellT + canopyArchH + 0.065;
  for (const rx of [-carrierRailX, carrierRailX]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.24, 8), chromeMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(rx, carrierTopY, 0.28);
    bodyGroup.add(rail);
    const footH = carrierTopY - carrierRoofY + 0.03;
    for (const rz of [-0.26, 0.8]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, footH, 8), chromeMat);
      foot.position.set(rx, carrierTopY - footH * 0.5, rz);
      bodyGroup.add(foot);
    }
  }
  for (const rz of [-0.28, 0.28, 0.84]) {
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, carrierRailX * 2 + 0.02, 8), chromeMat);
    cross.rotation.z = Math.PI / 2;
    cross.position.set(0, carrierTopY, rz);
    bodyGroup.add(cross);
  }

  // Optional Hero Tune Aero Stubs (kept subtle & clean for Auto)
  const lipSpoiler = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.045, 0.16), darkTrimMat);
  lipSpoiler.position.set(0, 1.98, 1.04);
  lipSpoiler.visible = false;
  bodyGroup.add(lipSpoiler);

  const gtWing = new THREE.Group();
  const autoWing = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 0.2), darkTrimMat);
  autoWing.position.set(0, 2.08, 1.02);
  autoWing.rotation.x = 0.12;
  gtWing.add(autoWing);
  for (const wx of [-0.44, 0.44]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.08), chromeMat);
    st.position.set(wx, 1.98, 1.02);
    gtWing.add(st);
  }
  gtWing.visible = false;
  bodyGroup.add(gtWing);

  // 8. Articulated Wheels: Steering Split-Mudguard Front Fork + Coil Spring + Brake Drums + Alloy Spokes!
  const buildAutoWheelSpinner = (): THREE.Group => {
    const sp = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 20), rubberMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    sp.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.168, 14), rimMat);
    rim.rotation.z = Math.PI / 2;
    sp.add(rim);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.175, 12), chromeMat);
    drum.rotation.z = Math.PI / 2;
    sp.add(drum);
    for (let b = 0; b < 4; b++) {
      const a = (b / 4) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.182, 0.22, 0.03), rimMat);
      spoke.rotation.x = -a;
      sp.add(spoke);
    }
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.195, 8), darkTrimMat);
    nut.rotation.z = Math.PI / 2;
    sp.add(nut);
    return sp;
  };

  // Front Steering Fork Pivot
  const frontSteerPivot = new THREE.Group();
  frontSteerPivot.position.set(0, 0.24, -1.0);
  // Split wrap-around painted front mudguard hugging TOP of front tire cleanly
  const buildFenderArc = (rIn: number, rOut: number, width: number, aStart: number, aEnd: number) => {
    const shape = new THREE.Shape();
    const segs = 14;
    for (let i = 0; i <= segs; i++) {
      const a = aStart + (i / segs) * (aEnd - aStart);
      const px = Math.cos(a) * rOut;
      const py = Math.sin(a) * rOut;
      if (i === 0) shape.moveTo(px, py);
      else shape.lineTo(px, py);
    }
    for (let i = segs; i >= 0; i--) {
      const a = aStart + (i / segs) * (aEnd - aStart);
      shape.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
    geo.translate(0, 0, -width * 0.5);
    geo.rotateY(Math.PI / 2); // arc wraps over +Y spanning Z!
    return geo;
  };
  const fGuard = new THREE.Mesh(buildFenderArc(0.268, 0.296, 0.2, 0.1 * Math.PI, 0.95 * Math.PI), paintMat);
  fGuard.castShadow = true;
  frontSteerPivot.add(fGuard);
  const fGuardStripe = new THREE.Mesh(buildFenderArc(0.294, 0.304, 0.072, 0.22 * Math.PI, 0.85 * Math.PI), saffronMat);
  frontSteerPivot.add(fGuardStripe);
  // Twin telescopic fork tube + helical coil shock spring
  const forkTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.52, 8), chromeMat);
  forkTube.position.set(0.09, 0.26, 0.04);
  forkTube.rotation.x = -0.22;
  frontSteerPivot.add(forkTube);
  const coilSpring = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.22, 8), amberMat);
  coilSpring.position.set(0.11, 0.18, 0.04);
  coilSpring.rotation.x = -0.22;
  frontSteerPivot.add(coilSpring);

  const frontWheelSpinner = buildAutoWheelSpinner();
  frontSteerPivot.add(frontWheelSpinner);
  root.add(frontSteerPivot);

  // Rear Left & Right Wheels
  const rearSpinners: THREE.Group[] = [];
  for (const sx of [-0.62, 0.62]) {
    const rw = buildAutoWheelSpinner();
    rw.position.set(sx, 0.24, 0.82);
    root.add(rw);
    rearSpinners.push(rw);
  }

  return {
    root,
    bodyGroup,
    paintMat,
    canopyMat,
    rimMat,
    headLightMat,
    brakeLightMat,
    leftTurnMat,
    rightTurnMat,
    reverseMat,
    frontSteerPivot,
    handlebarPivot,
    wheelSpinners: [frontWheelSpinner, rearSpinners[0], rearSpinners[1]],
    lipSpoiler,
    gtWing,
  };
}

export function buildPlayerVehicleRig(
  spec: VehicleSpec,
  tune: VehicleTune,
  shadowTex: THREE.CanvasTexture,
  plateTex?: THREE.CanvasTexture
): VehicleRig {
  if (spec.vehicleClass === 'auto') {
    const rimInfo = RIM_FINISHES.find((r) => r.id === tune.rimFinish) ?? RIM_FINISHES[0];
    const auto = buildDetailedKeralaAutoMesh(tune.paintHex, rimInfo.hex, rimInfo.metalness, plateTex, false);

    // Contact shadow grounded under 3-wheel stance
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.widthM * 1.55, spec.lengthM * 1.32),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.74 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, 0.032, 0.02);
    auto.root.add(shadow);

    // Night headlight glow beam pool
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 128;
    glowCanvas.height = 128;
    const gctx = glowCanvas.getContext('2d')!;
    const gg = gctx.createRadialGradient(64, 118, 4, 64, 58, 58);
    gg.addColorStop(0, 'rgba(255, 244, 200, 0.62)');
    gg.addColorStop(0.55, 'rgba(255, 228, 160, 0.2)');
    gg.addColorStop(1, 'rgba(255, 228, 160, 0.0)');
    gctx.fillStyle = gg;
    gctx.fillRect(0, 0, 128, 128);
    const glowTex = new THREE.CanvasTexture(glowCanvas);
    const headlightGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 9.8),
      new THREE.MeshBasicMaterial({
        map: glowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.72,
      })
    );
    headlightGlow.rotation.x = -Math.PI / 2;
    headlightGlow.position.set(0, 0.07, -6.2);
    headlightGlow.visible = false;
    auto.root.add(headlightGlow);

    const applyTune = (t: VehicleTune) => {
      auto.paintMat.color.set(t.paintHex);
      const ri = RIM_FINISHES.find((r) => r.id === t.rimFinish) ?? RIM_FINISHES[0];
      auto.rimMat.color.set(ri.hex);
      auto.rimMat.metalness = ri.metalness;
      auto.lipSpoiler.visible = t.aero === 'lip_spoiler';
      auto.gtWing.visible = t.aero === 'gt_wing';
      const lift = t.suspension === 'high_clearance' ? 0.1 : t.suspension === 'sport' ? -0.04 : 0;
      auto.bodyGroup.userData.lift = lift;
    };
    applyTune(tune);

    return {
      root: auto.root,
      bodyGroup: auto.bodyGroup,
      paintMaterials: [auto.paintMat],
      rimMaterials: [auto.rimMat],
      brakeLightMat: auto.brakeLightMat,
      headLightMat: auto.headLightMat,
      lipSpoiler: auto.lipSpoiler,
      gtWing: auto.gtWing,
      wheelPivots: [auto.frontSteerPivot],
      wheelSpinners: auto.wheelSpinners,
      headlightGlow,
      applyTune,
      updateFromState: (
        state: VehicleState,
        braking: boolean,
        headlightsOn: boolean,
        lighting?: VehicleLightingInput
      ) => {
        auto.root.position.set(state.x, state.y, state.z);
        auto.root.rotation.set(0, state.heading, 0);
        const lift = (auto.bodyGroup.userData.lift as number) ?? 0;
        auto.bodyGroup.position.y = lift;
        auto.bodyGroup.rotation.set(state.pitch * 0.85, 0, -state.roll * 1.15);

        const reversing = lighting?.reversing ?? state.gear < 0;
        const turn = computeTurnSignalActive(
          lighting?.turnSignal ?? 'off',
          lighting?.elapsedSec ?? performance.now() * 0.001
        );

        auto.brakeLightMat.emissiveIntensity = braking ? 3.5 : headlightsOn ? 1.1 : 0.35;
        auto.headLightMat.emissiveIntensity = headlightsOn ? 3.2 : 0.65;
        auto.reverseMat.emissiveIntensity = reversing ? 3.0 : 0.0;
        auto.leftTurnMat.emissiveIntensity = turn.left ? 3.4 : 0.0;
        auto.rightTurnMat.emissiveIntensity = turn.right ? 3.4 : 0.0;
        headlightGlow.visible = headlightsOn;

        const steer = state.wheels[0]?.steerAngle ?? 0;
        auto.frontSteerPivot.rotation.y = steer;
        auto.handlebarPivot.rotation.y = steer * 0.9;
        const spin = -(state.wheels[0]?.spinAngle ?? 0);
        for (let i = 0; i < auto.wheelSpinners.length; i++) {
          auto.wheelSpinners[i].rotation.x = spin;
        }
      },
    };
  }

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const w = spec.widthM;
  const l = spec.lengthM;
  const isSuv = spec.vehicleClass === 'suv';
  const isHatch = spec.vehicleClass === 'hatch';
  const isCoupe = spec.vehicleClass === 'coupe';
  const isEv = spec.vehicleClass === 'ev';

  // Soft radial contact shadow grounded beneath chassis
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 1.5, l * 1.32),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.72 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.035;
  root.add(shadow);

  // Realistic clearcoated automotive paint + metallic trim + smoked glass
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(tune.paintHex),
    metalness: 0.52,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const rimInfo = RIM_FINISHES.find((r) => r.id === tune.rimFinish) ?? RIM_FINISHES[0];
  const rimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(rimInfo.hex),
    metalness: rimInfo.metalness,
    roughness: 0.2,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: 0.9, metalness: 0.04 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: 0xd93626, metalness: 0.4, roughness: 0.35 });
  const rotorMat = new THREE.MeshStandardMaterial({ color: 0x8f969e, metalness: 0.85, roughness: 0.35 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1d2126, roughness: 0.55, metalness: 0.28 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe3e8ed, metalness: 0.94, roughness: 0.14 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x13202b,
    roughness: 0.06,
    metalness: 0.45,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  });
  const headLightMat = new THREE.MeshStandardMaterial({
    color: 0xf9faf5,
    emissive: 0xfff1c9,
    emissiveIntensity: 0.55,
    roughness: 0.14,
  });
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0x991915,
    emissive: 0xff281c,
    emissiveIntensity: 0.35,
    roughness: 0.22,
  });
  const drlMat = new THREE.MeshStandardMaterial({
    color: 0xf2f8ff,
    emissive: 0xdceeff,
    emissiveIntensity: 1.1,
    roughness: 0.15,
  });

  // 1. Sculpted Aerodynamic Lower Body (beltline down) + Separate Tinted Glass Greenhouse + Painted Roof Cap
  const halfL = l * 0.5;
  const floorY = spec.wheelRadiusM * 0.72 + (isSuv ? 0.18 : 0.1);
  let bodyProfile: [number, number][];
  let glassProfile: [number, number][];
  let roofZCenter: number;
  let roofLen: number;
  let roofY: number;

  if (isSuv) {
    // Rugged Kerala off-road 4x4 lower hull + upright greenhouse
    bodyProfile = [
      [-halfL, floorY + 0.12],
      [halfL - 0.14, floorY + 0.12],
      [halfL, floorY + 0.44],
      [halfL - 0.08, floorY + 0.8],
      [halfL * 0.34, floorY + 0.86],
      [-halfL * 0.96, floorY + 0.88],
      [-halfL, floorY + 0.4],
    ];
    glassProfile = [
      [-halfL * 0.88, floorY + 0.84],
      [halfL * 0.3, floorY + 0.84],
      [halfL * 0.12, floorY + 1.46],
      [-halfL * 0.84, floorY + 1.46],
    ];
    roofY = floorY + 1.49;
    roofLen = l * 0.5;
    roofZCenter = l * 0.18;
  } else if (isCoupe) {
    // Low sweeping sport GT coupe fastback
    bodyProfile = [
      [-halfL, floorY + 0.12],
      [halfL - 0.18, floorY + 0.08],
      [halfL, floorY + 0.28],
      [halfL - 0.14, floorY + 0.54],
      [halfL * 0.36, floorY + 0.66],
      [-halfL * 0.94, floorY + 0.68],
      [-halfL, floorY + 0.42],
    ];
    glassProfile = [
      [-halfL * 0.72, floorY + 0.64],
      [halfL * 0.28, floorY + 0.64],
      [-halfL * 0.04, floorY + 1.04],
      [-halfL * 0.52, floorY + 0.98],
    ];
    roofY = floorY + 1.05;
    roofLen = l * 0.27;
    roofZCenter = l * 0.13;
  } else if (isHatch) {
    // Zippy compact hatchback silhouette
    bodyProfile = [
      [-halfL, floorY + 0.12],
      [halfL - 0.14, floorY + 0.08],
      [halfL, floorY + 0.3],
      [halfL - 0.1, floorY + 0.6],
      [halfL * 0.38, floorY + 0.7],
      [-halfL * 0.94, floorY + 0.72],
      [-halfL, floorY + 0.38],
    ];
    glassProfile = [
      [-halfL * 0.82, floorY + 0.68],
      [halfL * 0.34, floorY + 0.68],
      [halfL * 0.08, floorY + 1.18],
      [-halfL * 0.72, floorY + 1.18],
    ];
    roofY = floorY + 1.21;
    roofLen = l * 0.42;
    roofZCenter = l * 0.16;
  } else {
    // Sleek modern sport sedan / EV fastback silhouette
    bodyProfile = [
      [-halfL, floorY + 0.12],
      [halfL - 0.18, floorY + 0.08],
      [halfL, floorY + 0.3],
      [halfL - 0.14, floorY + 0.56],
      [halfL * 0.38, floorY + 0.68],
      [-halfL * 0.88, floorY + 0.74],
      [-halfL * 0.98, floorY + 0.64],
      [-halfL, floorY + 0.38],
    ];
    glassProfile = [
      [-halfL * 0.78, floorY + 0.66],
      [halfL * 0.32, floorY + 0.64],
      [halfL * 0.04, floorY + 1.12],
      [-halfL * 0.48, floorY + 1.12],
    ];
    roofY = floorY + 1.15;
    roofLen = l * 0.3;
    roofZCenter = l * 0.1;
  }

  const hullMesh = new THREE.Mesh(createSculptedProfileGeometry(bodyProfile, w, 0.055), paintMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  bodyGroup.add(hullMesh);

  // Gleaming dark tinted cabin glass greenhouse clearly visible above the beltline!
  const glassMesh = new THREE.Mesh(createSculptedProfileGeometry(glassProfile, w * 0.88, 0.035), glassMat);
  glassMesh.castShadow = true;
  bodyGroup.add(glassMesh);

  // Painted Roof Cap & Sleek B-Pillars + Shark-Fin Antenna so greenhouse looks authentically framed
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.065, roofLen), paintMat);
  roofCap.position.set(0, roofY, roofZCenter);
  bodyGroup.add(roofCap);

  // Sculpted hood power bulge / crease lines
  const hoodCrease = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 0.045, l * 0.24), paintMat);
  hoodCrease.position.set(0, floorY + (isSuv ? 0.86 : 0.69), -halfL * 0.56);
  hoodCrease.rotation.x = isSuv ? 0.04 : 0.1;
  bodyGroup.add(hoodCrease);

  // Shark-fin roof antenna
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.13, 0.22), trimMat);
  fin.position.set(0, roofY + 0.08, roofZCenter + roofLen * 0.3);
  fin.rotation.x = -0.35;
  bodyGroup.add(fin);

  // Twin windshield wiper blades
  for (const wx of [-w * 0.16, w * 0.14]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.024, 0.03), trimMat);
    wiper.position.set(wx, floorY + (isSuv ? 0.88 : 0.72), -halfL * 0.31);
    wiper.rotation.z = 0.08;
    bodyGroup.add(wiper);
  }

  for (const sx of [-1, 1]) {
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.06, isSuv ? 0.56 : 0.42, 0.12), trimMat);
    bPillar.position.set(sx * (w * 0.44), roofY - (isSuv ? 0.3 : 0.23), roofZCenter - roofLen * 0.08);
    bodyGroup.add(bPillar);
    const roofRail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.05, roofLen * 0.96), trimMat);
    roofRail.position.set(sx * (w * 0.43), roofY + 0.015, roofZCenter);
    bodyGroup.add(roofRail);
  }

  // Side skirts & subtle sport splitter lip
  const skirtY = floorY + 0.11;
  for (const sx of [-1, 1]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, spec.wheelbaseM * 0.78), trimMat);
    skirt.position.set(sx * (w * 0.5 - 0.04), skirtY, 0);
    bodyGroup.add(skirt);

    // Flush chrome door handles
    for (const hz of [-0.28, 0.58]) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.038, 0.16), chromeMat);
      handle.position.set(sx * (w * 0.5 - 0.015), floorY + 0.56, hz);
      bodyGroup.add(handle);
    }

    // Sculpted side mirror on stalk
    const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.13), paintMat);
    mirrorCap.position.set(sx * (w * 0.5 + 0.08), floorY + 0.72, -l * 0.14);
    bodyGroup.add(mirrorCap);
    const mirrorLens = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.075, 0.02), chromeMat);
    mirrorLens.position.set(sx * (w * 0.5 + 0.08), floorY + 0.72, -l * 0.075);
    bodyGroup.add(mirrorLens);
  }

  // Front sculpted lower air intake splitter & radiator grille
  const frontIntake = new THREE.Mesh(new THREE.BoxGeometry(w * 0.74, 0.18, 0.12), trimMat);
  frontIntake.position.set(0, floorY + 0.22, -halfL - 0.015);
  bodyGroup.add(frontIntake);

  if (!isEv) {
    const grille = new THREE.Mesh(new THREE.BoxGeometry(w * 0.48, isSuv ? 0.34 : 0.2, 0.09), trimMat);
    grille.position.set(0, floorY + (isSuv ? 0.56 : 0.44), -halfL - 0.015);
    bodyGroup.add(grille);
    const chromeBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.46, 0.035, 0.11), chromeMat);
    chromeBar.position.set(0, floorY + (isSuv ? 0.56 : 0.46), -halfL - 0.015);
    bodyGroup.add(chromeBar);
    const hoodEmblem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 12), chromeMat);
    hoodEmblem.rotation.x = Math.PI / 2;
    hoodEmblem.position.set(0, floorY + (isSuv ? 0.62 : 0.5), -halfL - 0.05);
    bodyGroup.add(hoodEmblem);
  } else {
    // Sleek full-width EV LED lightbar
    const evBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 0.055, 0.08), drlMat);
    evBar.position.set(0, floorY + 0.48, -halfL - 0.015);
    bodyGroup.add(evBar);
  }
  // Sculpted front splitter winglets / aero canards
  for (const sx of [-1, 1]) {
    const canard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.22), trimMat);
    canard.position.set(sx * (w * 0.43), floorY + 0.18, -halfL + 0.04);
    canard.rotation.z = sx * -0.18;
    bodyGroup.add(canard);
  }

  // Rear diffuser + vertical aero fins + twin chrome exhaust tips (non-EV)
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.18, 0.14), trimMat);
  diffuser.position.set(0, floorY + 0.18, halfL + 0.01);
  bodyGroup.add(diffuser);
  for (const fx of [-w * 0.16, -w * 0.055, w * 0.055, w * 0.16]) {
    const dfin = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.16, 0.18), trimMat);
    dfin.position.set(fx, floorY + 0.16, halfL + 0.035);
    bodyGroup.add(dfin);
  }
  if (!isEv) {
    for (const ex of [-w * 0.28, w * 0.28]) {
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.22, 12), chromeMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(ex, floorY + 0.17, halfL + 0.055);
      bodyGroup.add(tip);
    }
  }

  // Dual Projector LED Headlights, Fog Lamps, Amber Indicators, Reverse Lamps & Sculpted LED Taillight Strip
  const leftTurnMat = new THREE.MeshStandardMaterial({
    color: 0xb06d08,
    emissive: 0xff9400,
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  const rightTurnMat = new THREE.MeshStandardMaterial({
    color: 0xb06d08,
    emissive: 0xff9400,
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  const reverseLightMat = new THREE.MeshStandardMaterial({
    color: 0xdce4ea,
    emissive: 0xffffff,
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  for (const sx of [-1, 1]) {
    const tMat = sx < 0 ? leftTurnMat : rightTurnMat;
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.09), headLightMat);
    hl.position.set(sx * (w * 0.33), floorY + (isSuv ? 0.62 : 0.48), -halfL - 0.015);
    bodyGroup.add(hl);
    const drl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.035, 0.1), drlMat);
    drl.position.set(sx * (w * 0.33), floorY + (isSuv ? 0.56 : 0.42), -halfL - 0.012);
    bodyGroup.add(drl);
    // Front bumper corner amber indicator
    const fTurn = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.095), tMat);
    fTurn.position.set(sx * (w * 0.44), floorY + (isSuv ? 0.62 : 0.48), -halfL - 0.01);
    bodyGroup.add(fTurn);
    // Front fog-lamp pod recessed in bumper
    const fogPod = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.09), trimMat);
    fogPod.position.set(sx * (w * 0.36), floorY + 0.25, -halfL - 0.02);
    bodyGroup.add(fogPod);
    const fogLens = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 10), drlMat);
    fogLens.rotation.x = Math.PI / 2;
    fogLens.position.set(sx * (w * 0.36), floorY + 0.25, -halfL - 0.05);
    bodyGroup.add(fogLens);
    // Side mirror amber turn indicator
    const blink = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.024, 0.04), tMat);
    blink.position.set(sx * (w * 0.5 + 0.09), floorY + 0.68, -l * 0.18);
    bodyGroup.add(blink);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.09), brakeLightMat);
    tl.position.set(sx * (w * 0.3), floorY + (isSuv ? 0.66 : 0.54), halfL + 0.025);
    bodyGroup.add(tl);
    const rTurn = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.048, 0.08), tMat);
    rTurn.position.set(sx * (w * 0.38), floorY + (isSuv ? 0.58 : 0.46), halfL + 0.03);
    bodyGroup.add(rTurn);
    const revLamp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.042, 0.08), reverseLightMat);
    revLamp.position.set(sx * (w * 0.22), floorY + (isSuv ? 0.58 : 0.46), halfL + 0.03);
    bodyGroup.add(revLamp);
  }
  // Connected rear LED signature light strip for sedan/coupe/EV
  if (!isSuv && !isHatch) {
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.04, 0.08), brakeLightMat);
    tailBar.position.set(0, floorY + 0.54, halfL + 0.022);
    bodyGroup.add(tailBar);
  }
  // High-mount third brake light bar at top of rear glass
  const chmsl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.038, 0.06), brakeLightMat);
  chmsl.position.set(0, roofY - 0.02, roofZCenter + roofLen * 0.48);
  bodyGroup.add(chmsl);
  // License plate bezel surround
  const bezelF = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.17, 0.025), trimMat);
  bezelF.position.set(0, floorY + 0.28, -halfL - 0.038);
  bodyGroup.add(bezelF);
  const bezelR = bezelF.clone();
  bezelR.position.set(0, floorY + 0.37, halfL + 0.046);
  bodyGroup.add(bezelR);

  // Authentic Kerala IND license plates front & rear (clear of ExtrudeGeometry bevels!)
  if (plateTex) {
    const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.35 });
    const fPlate = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.13, 0.03), plateMat);
    fPlate.position.set(0, floorY + 0.28, -halfL - 0.048);
    bodyGroup.add(fPlate);
    const rPlate = fPlate.clone();
    rPlate.position.set(0, floorY + 0.37, halfL + 0.056);
    bodyGroup.add(rPlate);
  }

  // SUV authentic Kerala 4x4 kit: Snorkel, Roof Rack, LED Light Bar & Rear Spare Wheel
  if (isSuv) {
    const snorkel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.85, 8), trimMat);
    snorkel.position.set(w * 0.48, floorY + 1.12, -l * 0.12);
    snorkel.rotation.x = 0.25;
    bodyGroup.add(snorkel);
    const ledBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.08, 0.1), drlMat);
    ledBar.position.set(0, floorY + 1.54, -l * 0.06);
    bodyGroup.add(ledBar);
    const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 16), tireMat);
    spare.rotation.x = Math.PI / 2;
    spare.position.set(0, floorY + 0.68, halfL + 0.08);
    bodyGroup.add(spare);
    const spareCap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.24, 12), rimMat);
    spareCap.rotation.x = Math.PI / 2;
    spareCap.position.set(0, floorY + 0.68, halfL + 0.08);
    bodyGroup.add(spareCap);
  }

  // Soft headlight ground light cone pool for night / monsoon drives
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const gctx = glowCanvas.getContext('2d')!;
  const gg = gctx.createRadialGradient(64, 118, 4, 64, 58, 60);
  gg.addColorStop(0, 'rgba(255, 244, 204, 0.58)');
  gg.addColorStop(0.55, 'rgba(255, 232, 175, 0.18)');
  gg.addColorStop(1, 'rgba(255, 232, 175, 0.0)');
  gctx.fillStyle = gg;
  gctx.fillRect(0, 0, 128, 128);
  const glowTex = new THREE.CanvasTexture(glowCanvas);
  const headlightGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 2.8, 11.5),
    new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 })
  );
  headlightGlow.rotation.x = -Math.PI / 2;
  headlightGlow.position.set(0, 0.07, -halfL - 5.2);
  headlightGlow.visible = false;
  root.add(headlightGlow);

  // Optional Aero Upgrades (Lip spoiler & sculpted Touring GT Wing)
  const lipSpoiler = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.07, 0.24), trimMat);
  lipSpoiler.position.set(0, floorY + 0.74, halfL - 0.18);
  bodyGroup.add(lipSpoiler);

  const gtWing = new THREE.Group();
  const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.06, 0.3), trimMat);
  wingBlade.position.set(0, floorY + 1.05, halfL - 0.22);
  wingBlade.rotation.x = 0.14;
  gtWing.add(wingBlade);
  for (const wx of [-w * 0.3, w * 0.3]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.12), trimMat);
    strut.position.set(wx, floorY + 0.88, halfL - 0.22);
    gtWing.add(strut);
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.34), paintMat);
    endplate.position.set(Math.sign(wx) * w * 0.48, floorY + 1.04, halfL - 0.22);
    gtWing.add(endplate);
  }
  bodyGroup.add(gtWing);

  // 4. Articulated Wheels with Multi-Spoke Alloy Rims, Brake Rotors & Red Calipers!
  const wheelPivots: THREE.Group[] = [];
  const wheelSpinners: THREE.Group[] = [];
  const halfWb = spec.wheelbaseM * 0.5;
  const halfTrack = w * 0.47;
  const wheelPositions: [number, number][] = [
    [-halfTrack, -halfWb],
    [halfTrack, -halfWb],
    [-halfTrack, halfWb],
    [halfTrack, halfWb],
  ];

  // Wheel arch trim flares for crisp contact depth
  for (const [wx, wz] of wheelPositions) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(spec.wheelRadiusM + 0.06, 0.055, 6, 14, Math.PI), trimMat);
    arch.rotation.y = Math.PI / 2;
    arch.position.set(wx > 0 ? w * 0.49 : -w * 0.49, spec.wheelRadiusM + 0.02, wz);
    bodyGroup.add(arch);

    const pivot = new THREE.Group();
    pivot.position.set(wx, spec.wheelRadiusM, wz);
    const spinner = new THREE.Group();

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(spec.wheelRadiusM, spec.wheelRadiusM, 0.25, 20), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    spinner.add(tire);

    // Outer metallic barrel + recessed dark dish + disc rotor
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.wheelRadiusM * 0.68, spec.wheelRadiusM * 0.68, 0.255, 16),
      rimMat
    );
    barrel.rotation.z = Math.PI / 2;
    spinner.add(barrel);

    const innerDish = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.wheelRadiusM * 0.56, spec.wheelRadiusM * 0.56, 0.26, 16),
      trimMat
    );
    innerDish.rotation.z = Math.PI / 2;
    spinner.add(innerDish);

    const rotor = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.wheelRadiusM * 0.42, spec.wheelRadiusM * 0.42, 0.265, 14),
      rotorMat
    );
    rotor.rotation.z = Math.PI / 2;
    spinner.add(rotor);

    // 5 sport alloy spokes
    for (let s = 0; s < 5; s++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.275, spec.wheelRadiusM * 0.62, 0.048), rimMat);
      const a = (s / 5) * Math.PI * 2;
      sp.position.set(0, Math.sin(a) * spec.wheelRadiusM * 0.28, Math.cos(a) * spec.wheelRadiusM * 0.28);
      sp.rotation.x = -a + Math.PI / 2;
      spinner.add(sp);
    }

    // Center hub cap
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.285, 10), chromeMat);
    hub.rotation.z = Math.PI / 2;
    spinner.add(hub);

    // Fixed red brake caliper (doesn't spin with wheel!)
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.11), caliperMat);
    caliper.position.set(wx > 0 ? 0.08 : -0.08, spec.wheelRadiusM * 0.2, -spec.wheelRadiusM * 0.28);
    pivot.add(caliper);

    pivot.add(spinner);
    root.add(pivot);
    wheelPivots.push(pivot);
    wheelSpinners.push(spinner);
  }

  const applyTune = (t: VehicleTune) => {
    paintMat.color.set(t.paintHex);
    const ri = RIM_FINISHES.find((r) => r.id === t.rimFinish) ?? RIM_FINISHES[0];
    rimMat.color.set(ri.hex);
    rimMat.metalness = ri.metalness;
    lipSpoiler.visible = t.aero === 'lip_spoiler';
    gtWing.visible = t.aero === 'gt_wing';
    const lift = t.suspension === 'high_clearance' ? 0.14 : t.suspension === 'sport' ? -0.05 : 0;
    bodyGroup.userData.lift = lift;
  };
  applyTune(tune);

  return {
    root,
    bodyGroup,
    paintMaterials: [paintMat],
    rimMaterials: [rimMat],
    brakeLightMat,
    headLightMat,
    lipSpoiler,
    gtWing,
    wheelPivots,
    wheelSpinners,
    headlightGlow,
    applyTune,
    updateFromState: (
      state: VehicleState,
      braking: boolean,
      headlightsOn: boolean,
      lighting?: VehicleLightingInput
    ) => {
      root.position.set(state.x, state.y, state.z);
      root.rotation.set(0, state.heading, 0);
      const lift = (bodyGroup.userData.lift as number) ?? 0;
      bodyGroup.position.y = lift;
      bodyGroup.rotation.set(state.pitch, 0, -state.roll);

      const reversing = lighting?.reversing ?? state.gear < 0;
      const turn = computeTurnSignalActive(
        lighting?.turnSignal ?? 'off',
        lighting?.elapsedSec ?? performance.now() * 0.001
      );

      brakeLightMat.emissiveIntensity = braking ? 3.5 : headlightsOn ? 1.05 : 0.28;
      headLightMat.emissiveIntensity = headlightsOn ? 3.2 : 0.55;
      reverseLightMat.emissiveIntensity = reversing ? 3.0 : 0.0;
      leftTurnMat.emissiveIntensity = turn.left ? 3.5 : 0.0;
      rightTurnMat.emissiveIntensity = turn.right ? 3.5 : 0.0;
      headlightGlow.visible = headlightsOn;

      for (let i = 0; i < 4; i++) {
        wheelPivots[i].rotation.y = state.wheels[i].steerAngle;
        wheelSpinners[i].rotation.x = -state.wheels[i].spinAngle;
      }
    },
  };
}

// Upgraded Authentic Kerala AI Traffic Vehicles (Express Bus, Auto-Rickshaw, Cargo Truck, SUV, Sedan, Hatch, Van, MVD Patrol)
export type TrafficVehicleType = 'bus' | 'auto' | 'truck' | 'hatch' | 'van' | 'police' | 'suv' | 'sedan';

export function buildTrafficMesh(
  type: TrafficVehicleType,
  colorHex: number
): THREE.Group {
  const g = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x191b1e, roughness: 0.9, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xbac2c8, metalness: 0.82, roughness: 0.25 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x14222c, roughness: 0.07, metalness: 0.5, clearcoat: 1.0 });
  const warmGlassMat = new THREE.MeshStandardMaterial({
    color: 0x1b2c38,
    emissive: 0xffd28c,
    emissiveIntensity: 0.38,
    roughness: 0.14,
    metalness: 0.45,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1d2126, roughness: 0.58, metalness: 0.25 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe3e8ed, metalness: 0.94, roughness: 0.14 });
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0xffe4a0, emissiveIntensity: 1.1 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0xaa1a14, emissive: 0xff281c, emissiveIntensity: 0.9 });
  const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xff9d00, emissiveIntensity: 0.7, roughness: 0.28 });

  const wheelSpinners: THREE.Object3D[] = [];
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xf6cf45, roughness: 0.4 });
  const drlMat = new THREE.MeshStandardMaterial({ color: 0xeaf6ff, emissive: 0xd8ecff, emissiveIntensity: 1.25 });

  const addWheel = (wx: number, wy: number, wz: number, r: number, tw: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wy, wz);
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, tw, 16), tireMat);
    wh.rotation.z = Math.PI / 2;
    pivot.add(wh);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, tw + 0.02, 12), rimMat);
    hub.rotation.z = Math.PI / 2;
    pivot.add(hub);
    // Alloy cross-spokes so traffic wheels visibly spin in motion!
    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.035, r * 0.96, r * 0.14), trimMat);
      spoke.rotation.x = (s / 3) * Math.PI;
      pivot.add(spoke);
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.24, r * 0.24, tw + 0.048, 8), chromeMat);
    cap.rotation.z = Math.PI / 2;
    pivot.add(cap);
    g.add(pivot);
    wheelSpinners.push(pivot);
  };

  const addPlates = (frontY: number, frontZ: number, rearY: number, rearZ: number, w = 0.48, h = 0.12) => {
    const fp = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), plateMat);
    fp.position.set(0, frontY, frontZ);
    g.add(fp);
    const rp = fp.clone();
    rp.position.set(0, rearY, rearZ);
    g.add(rp);
  };

  const addSideMirrors = (xOff: number, y: number, z: number, stalkLen = 0.22, capW = 0.14, capH = 0.1) => {
    for (const sx of [-1, 1]) {
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(stalkLen, 0.032, 0.032), trimMat);
      stalk.position.set(sx * (xOff + stalkLen * 0.45), y, z);
      g.add(stalk);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(capW, capH, 0.08), trimMat);
      cap.position.set(sx * (xOff + stalkLen), y + 0.02, z + 0.02);
      g.add(cap);
    }
  };

  const addArch = (wx: number, wy: number, wz: number, r: number) => {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(r + 0.05, 0.048, 6, 12, Math.PI), trimMat);
    arch.rotation.y = Math.PI / 2;
    arch.position.set(wx, wy, wz);
    g.add(arch);
  };

  if (type === 'bus') {
    // Classic KSRTC Fast Passenger / Private Kerala Express Bus with detailed mullions, AC pods, luggage bays & chrome bumpers
    const busProfile: [number, number][] = [
      [-5.1, 0.54],
      [4.9, 0.54],
      [5.12, 0.85],
      [5.02, 2.2],
      [4.88, 3.22],
      [4.45, 3.46],
      [-4.9, 3.46],
      [-5.14, 3.08],
    ];
    const body = new THREE.Mesh(
      createSculptedProfileGeometry(busProfile, 2.52, 0.08),
      new THREE.MeshPhysicalMaterial({ color: colorHex, roughness: 0.3, metalness: 0.28, clearcoat: 0.82 })
    );
    body.castShadow = true;
    g.add(body);

    const yellowStripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.56, 0.24, 9.9),
      new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.36 })
    );
    yellowStripe.position.set(0, 1.54, -0.04);
    g.add(yellowStripe);

    const creamBand = new THREE.Mesh(
      new THREE.BoxGeometry(2.54, 1.05, 9.85),
      new THREE.MeshStandardMaterial({ color: 0xf5eedb, roughness: 0.42 })
    );
    creamBand.position.set(0, 2.52, -0.04);
    g.add(creamBand);

    // Warm lit cabin window strip + vertical window mullions/pillars
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.78, 9.1), warmGlassMat);
    winBand.position.set(0, 2.56, -0.05);
    g.add(winBand);
    for (let mz = -4.2; mz <= 4.2; mz += 1.4) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.84, 0.14), trimMat);
      mullion.position.set(0, 2.56, mz);
      g.add(mullion);
    }

    // Sloped dual front windshield + center pillar + twin wipers
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(2.28, 1.18, 0.14), glassMat);
    frontGlass.position.set(0, 2.4, -5.06);
    frontGlass.rotation.x = 0.08;
    g.add(frontGlass);
    const centerBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2, 0.18), trimMat);
    centerBar.position.set(0, 2.4, -5.08);
    centerBar.rotation.x = 0.08;
    g.add(centerBar);
    for (const wx of [-0.55, 0.55]) {
      const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.04), trimMat);
      wiper.position.set(wx, 1.92, -5.16);
      wiper.rotation.z = 0.16;
      g.add(wiper);
    }

    // Protruding amber LED destination board
    const destHousing = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.34, 0.16), trimMat);
    destHousing.position.set(0, 3.16, -4.96);
    g.add(destHousing);
    const destBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.22, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x111518, emissive: 0xffaa33, emissiveIntensity: 1.3 })
    );
    destBoard.position.set(0, 3.16, -5.03);
    g.add(destBoard);

    // Lower luggage bay seam lines
    for (let lz = -1.6; lz <= 1.6; lz += 1.6) {
      const bayDoor = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.58, 1.4), trimMat);
      bayDoor.position.set(0, 1.0, lz);
      bayDoor.scale.set(1, 1, 0.03);
      g.add(bayDoor);
    }

    // Rooftop dual AC pods & chrome luggage rack rails
    for (const az of [-2.0, 1.2]) {
      const acPod = new THREE.Mesh(
        new THREE.BoxGeometry(1.58, 0.34, 1.85),
        new THREE.MeshStandardMaterial({ color: 0xe6ebee, roughness: 0.38 })
      );
      acPod.position.set(0, 3.63, az);
      g.add(acPod);
      const acVent = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 1.4), trimMat);
      acVent.position.set(0, 3.77, az);
      g.add(acVent);
    }
    for (const rx of [-1.05, 1.05]) {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 7.6), chromeMat);
      rack.position.set(rx, 3.56, 0.1);
      g.add(rack);
    }

    // Chrome front & rear bumpers, fog lamps, mudflaps & long tubular bus mirrors
    const fBumper = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.24, 0.2), chromeMat);
    fBumper.position.set(0, 0.68, -5.18);
    g.add(fBumper);
    const rBumper = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.24, 0.22), chromeMat);
    rBumper.position.set(0, 0.68, 5.16);
    g.add(rBumper);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.36, 0.1), trimMat);
    grille.position.set(0, 1.15, -5.18);
    g.add(grille);

    // Rich Kerala Express bus rear fascia (yellow/cream bands, rear glass, high-mount brake strip, plate)
    const rYellow = new THREE.Mesh(
      new THREE.BoxGeometry(2.56, 0.24, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.36 })
    );
    rYellow.position.set(0, 1.54, 5.12);
    g.add(rYellow);
    const rCream = new THREE.Mesh(
      new THREE.BoxGeometry(2.54, 1.05, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xf5eedb, roughness: 0.42 })
    );
    rCream.position.set(0, 2.52, 5.08);
    g.add(rCream);
    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.78, 0.14), warmGlassMat);
    rearGlass.position.set(0, 2.56, 5.12);
    g.add(rearGlass);
    const rHighBrake = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.1), tlMat);
    rHighBrake.position.set(0, 3.2, 5.04);
    g.add(rHighBrake);
    const rPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.18, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xf7c948, roughness: 0.4 })
    );
    rPlate.position.set(0, 1.04, 5.18);
    g.add(rPlate);

    for (const sx of [-1, 1]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.12), hlMat);
      hl.position.set(sx * 0.9, 1.02, -5.18);
      g.add(hl);
      const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.1, 10), amberMat);
      fog.rotation.x = Math.PI / 2;
      fog.position.set(sx * 0.94, 0.68, -5.26);
      g.add(fog);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.14), tlMat);
      tl.position.set(sx * 0.94, 1.2, 5.16);
      g.add(tl);
      const rInd = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.14), amberMat);
      rInd.position.set(sx * 0.94, 0.88, 5.16);
      g.add(rInd);
      const rMarker = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.1), tlMat);
      rMarker.position.set(sx * 1.02, 3.2, 5.04);
      g.add(rMarker);
      const mudflap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.06), tireMat);
      mudflap.position.set(sx * 1.18, 0.36, 3.5);
      g.add(mudflap);
      // Long tubular side mirror arm
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.045, 0.045), trimMat);
      arm.position.set(sx * 1.4, 2.35, -4.85);
      g.add(arm);
      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.14), trimMat);
      mir.position.set(sx * 1.56, 2.22, -4.85);
      g.add(mir);
    }
    addWheel(-1.2, 0.52, -3.2, 0.52, 0.34);
    addWheel(1.2, 0.52, -3.2, 0.52, 0.34);
    addWheel(-1.2, 0.52, 2.95, 0.52, 0.36);
    addWheel(1.2, 0.52, 2.95, 0.52, 0.36);
  } else if (type === 'truck') {
    // Authentic 6-Wheel Kerala / Indian Cargo Lorry (vibrant painted cab, golden crown crest, timber slats & tarpaulin load)
    const cabMat = new THREE.MeshPhysicalMaterial({ color: colorHex, roughness: 0.28, metalness: 0.35, clearcoat: 0.85 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6e4324, roughness: 0.82 });
    const tarpMat = new THREE.MeshStandardMaterial({ color: 0x265973, roughness: 0.88 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b422, metalness: 0.65, roughness: 0.3 });

    // Steel ladder chassis frame
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.34, 7.6), trimMat);
    chassis.position.set(0, 0.72, 0.1);
    g.add(chassis);
    // Side fuel tank
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.3, 12), chromeMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(1.02, 0.68, -0.5);
    g.add(tank);

    // Sculpted Cab-Over-Engine Cab
    const cabProfile: [number, number][] = [
      [-1.05, 0.75],
      [1.05, 0.75],
      [1.18, 1.1],
      [1.1, 2.55],
      [0.75, 2.92],
      [-1.05, 2.92],
    ];
    const cab = new THREE.Mesh(createSculptedProfileGeometry(cabProfile, 2.26, 0.08), cabMat);
    cab.position.set(0, 0, -2.55);
    cab.castShadow = true;
    g.add(cab);

    // Ornamental golden crown crest & sun visor above windshield
    const crown = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.26, 0.42), goldMat);
    crown.position.set(0, 3.04, -3.15);
    g.add(crown);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.14, 0.38), trimMat);
    visor.position.set(0, 2.66, -3.72);
    visor.rotation.x = 0.25;
    g.add(visor);

    // Wide windshield + side cab windows + wipers
    const fGlass = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.86, 0.1), glassMat);
    fGlass.position.set(0, 2.16, -3.66);
    g.add(fGlass);
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.72, 1.15), glassMat);
    sideWin.position.set(0, 2.14, -2.6);
    g.add(sideWin);
    for (const wx of [-0.5, 0.5]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.035, 0.04), trimMat);
      w.position.set(wx, 1.76, -3.73);
      w.rotation.z = 0.18;
      g.add(w);
    }

    // Heavy chrome radiator grille & bumper + twin round headlamps
    const fBumper = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.36, 0.24), chromeMat);
    fBumper.position.set(0, 0.86, -3.74);
    g.add(fBumper);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.52, 0.1), chromeMat);
    grille.position.set(0, 1.38, -3.72);
    g.add(grille);
    for (let gy = 1.24; gy <= 1.54; gy += 0.1) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.04, 0.12), trimMat);
      slat.position.set(0, gy, -3.73);
      g.add(slat);
    }
    for (const sx of [-0.88, 0.88]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 12), hlMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(sx, 1.22, -3.73);
      g.add(hl);
      const fog = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.08), amberMat);
      fog.position.set(sx, 0.86, -3.86);
      g.add(fog);
    }
    addSideMirrors(1.16, 2.1, -3.35, 0.28, 0.14, 0.42);

    // Tall Ribbed Wooden Cargo Bed + Golden Pinstripe + Arched Tarpaulin Load
    const cargoFloor = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.55, 5.2), woodMat);
    cargoFloor.position.set(0, 1.66, 1.35);
    cargoFloor.castShadow = true;
    g.add(cargoFloor);
    const cargoBand = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.2, 5.24), goldMat);
    cargoBand.position.set(0, 1.32, 1.35);
    g.add(cargoBand);
    for (let rz = -0.9; rz <= 3.6; rz += 0.9) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(2.44, 1.6, 0.12), colorHex ? cabMat : woodMat);
      rib.position.set(0, 1.68, rz);
      g.add(rib);
    }
    const tarp = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 5.05, 10, 1, false, 0, Math.PI), tarpMat);
    tarp.rotation.z = Math.PI / 2;
    tarp.rotation.y = Math.PI / 2;
    tarp.scale.set(1, 0.72, 1);
    tarp.position.set(0, 2.42, 1.35);
    g.add(tarp);

    // Rear underride bar with safety marker lamps
    const rBar = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.24, 0.16), chromeMat);
    rBar.position.set(0, 0.66, 3.98);
    g.add(rBar);
    for (const sx of [-0.9, 0.9]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), tlMat);
      tl.position.set(sx, 1.0, 3.98);
      g.add(tl);
      const mk = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.08), amberMat);
      mk.position.set(sx, 0.66, 4.06);
      g.add(mk);
    }

    // 6-Wheel dual rear axle stance!
    addWheel(-1.08, 0.5, -2.55, 0.5, 0.3);
    addWheel(1.08, 0.5, -2.55, 0.5, 0.3);
    addWheel(-1.08, 0.5, 1.75, 0.5, 0.34);
    addWheel(1.08, 0.5, 1.75, 0.5, 0.34);
    addWheel(-1.08, 0.5, 2.95, 0.5, 0.34);
    addWheel(1.08, 0.5, 2.95, 0.5, 0.34);
  } else if (type === 'auto') {
    // Shared ultra-detailed Kerala Autorickshaw builder with live spinning wheel refs!
    const detailed = buildDetailedKeralaAutoMesh(colorHex, 0xc4ccd4, 0.86, undefined, colorHex === 0x1b7a4f);
    detailed.root.userData.wheels = detailed.wheelSpinners;
    return detailed.root;
  } else if (type === 'suv') {
    // Modern Kerala Family / Adventure Clearcoated SUV with Roof Rails, Arches, Wipers, Mirrors & LED Strip
    const suvProfile: [number, number][] = [
      [-2.24, 0.42],
      [2.16, 0.42],
      [2.28, 0.8],
      [2.16, 1.06],
      [0.88, 1.12],
      [0.45, 1.72],
      [-1.92, 1.72],
      [-2.2, 1.08],
    ];
    const body = new THREE.Mesh(
      createSculptedProfileGeometry(suvProfile, 1.92, 0.08),
      new THREE.MeshPhysicalMaterial({ color: colorHex, roughness: 0.22, metalness: 0.54, clearcoat: 1.0, clearcoatRoughness: 0.08 })
    );
    body.castShadow = true;
    g.add(body);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.54, 2.48), glassMat);
    glass.position.set(0, 1.38, 0.28);
    g.add(glass);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.2), trimMat);
    fin.position.set(0, 1.82, 1.1);
    g.add(fin);
    for (const sx of [-0.72, 0.72]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 2.15), trimMat);
      rail.position.set(sx, 1.78, 0.36);
      g.add(rail);
      const skid = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 2.0), trimMat);
      skid.position.set(sx > 0 ? 0.96 : -0.96, 0.48, 0);
      g.add(skid);
    }
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.08), trimMat);
    grille.position.set(0, 0.82, -2.28);
    g.add(grille);
    const chromeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.1), chromeMat);
    chromeStrip.position.set(0, 0.88, -2.28);
    g.add(chromeStrip);
    for (const sx of [-0.66, 0.66]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.08), hlMat);
      hl.position.set(sx, 0.9, -2.27);
      g.add(hl);
      const drl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.038, 0.09), drlMat);
      drl.position.set(sx, 0.83, -2.28);
      g.add(drl);
      const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 8), hlMat);
      fog.rotation.x = Math.PI / 2;
      fog.position.set(sx, 0.58, -2.28);
      g.add(fog);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.08), tlMat);
      tl.position.set(sx, 0.98, 2.24);
      g.add(tl);
    }
    addPlates(0.62, -2.3, 0.72, 2.25);
    addSideMirrors(0.95, 1.12, -0.58, 0.16, 0.14, 0.1);
    for (const [ax, az] of [[-0.95, -1.34], [0.95, -1.34], [-0.95, 1.34], [0.95, 1.34]]) {
      addArch(ax, 0.39, az, 0.38);
    }
    addWheel(-0.92, 0.38, -1.34, 0.38, 0.25);
    addWheel(0.92, 0.38, -1.34, 0.38, 0.25);
    addWheel(-0.92, 0.38, 1.34, 0.38, 0.25);
    addWheel(0.92, 0.38, 1.34, 0.38, 0.25);
  } else if (type === 'sedan') {
    // Sleek Modern Clearcoated Fastback Sedan with Mirrors, Shark-Fin, Fog Lamps & Connected Rear LED Bar
    const sProfile: [number, number][] = [
      [-2.18, 0.34],
      [2.1, 0.34],
      [2.24, 0.56],
      [2.08, 0.82],
      [0.86, 0.94],
      [0.18, 1.36],
      [-1.08, 1.36],
      [-1.82, 0.96],
      [-2.18, 0.82],
    ];
    const body = new THREE.Mesh(
      createSculptedProfileGeometry(sProfile, 1.82, 0.07),
      new THREE.MeshPhysicalMaterial({ color: colorHex, roughness: 0.2, metalness: 0.58, clearcoat: 1.0, clearcoatRoughness: 0.06 })
    );
    body.castShadow = true;
    g.add(body);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.38, 1.88), glassMat);
    glass.position.set(0, 1.12, 0.18);
    g.add(glass);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 0.18), trimMat);
    fin.position.set(0, 1.44, 0.84);
    g.add(fin);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.22, 0.08), trimMat);
    grille.position.set(0, 0.62, -2.22);
    g.add(grille);
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.07, 0.08), tlMat);
    tailBar.position.set(0, 0.78, 2.18);
    g.add(tailBar);
    for (const sx of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.08), hlMat);
      hl.position.set(sx, 0.7, -2.2);
      g.add(hl);
      const drl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.032, 0.09), drlMat);
      drl.position.set(sx, 0.64, -2.22);
      g.add(drl);
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 8), chromeMat);
      ex.rotation.x = Math.PI / 2;
      ex.position.set(sx * 0.78, 0.42, 2.22);
      g.add(ex);
    }
    addPlates(0.48, -2.24, 0.6, 2.2);
    addSideMirrors(0.9, 0.96, -0.45, 0.14, 0.12, 0.09);
    for (const [ax, az] of [[-0.9, -1.36], [0.9, -1.36], [-0.9, 1.36], [0.9, 1.36]]) {
      addArch(ax, 0.35, az, 0.34);
    }
    addWheel(-0.88, 0.34, -1.36, 0.34, 0.22);
    addWheel(0.88, 0.34, -1.36, 0.34, 0.22);
    addWheel(-0.88, 0.34, 1.36, 0.34, 0.22);
    addWheel(0.88, 0.34, 1.36, 0.34, 0.22);
  } else if (type === 'police') {
    // MVD / Kerala Patrol Interceptor SUV with push-bar, mirrors, wheel arches & flashing beacon lightbar
    const suvProfile: [number, number][] = [
      [-2.2, 0.42],
      [2.1, 0.42],
      [2.25, 0.82],
      [2.12, 1.05],
      [0.85, 1.1],
      [0.42, 1.72],
      [-1.85, 1.72],
      [-2.18, 1.05],
    ];
    const body = new THREE.Mesh(
      createSculptedProfileGeometry(suvProfile, 1.9, 0.08),
      new THREE.MeshPhysicalMaterial({ color: 0xf2f4f6, roughness: 0.26, metalness: 0.32, clearcoat: 0.92 })
    );
    body.castShadow = true;
    g.add(body);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 2.35), glassMat);
    glass.position.set(0, 1.38, 0.32);
    g.add(glass);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.94, 0.2, 3.8),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.38 })
    );
    stripe.position.set(0, 0.82, 0.05);
    g.add(stripe);
    // Steel patrol push-bar
    const pushBar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.14), trimMat);
    pushBar.position.set(0, 0.72, -2.32);
    g.add(pushBar);
    const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.09, 0.28), trimMat);
    barBase.position.set(0, 1.76, 0.15);
    g.add(barBase);
    const beaconRed = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.15, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xff2828, emissive: 0xff1f1f, emissiveIntensity: 2.3 })
    );
    beaconRed.position.set(-0.32, 1.87, 0.15);
    beaconRed.name = 'beaconRed';
    g.add(beaconRed);
    const beaconBlue = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.15, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x286bff, emissiveIntensity: 2.3 })
    );
    beaconBlue.position.set(0.32, 1.87, 0.15);
    beaconBlue.name = 'beaconBlue';
    g.add(beaconBlue);
    for (const sx of [-0.66, 0.66]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.08), hlMat);
      hl.position.set(sx, 0.9, -2.25);
      g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.11, 0.08), tlMat);
      tl.position.set(sx, 0.98, 2.22);
      g.add(tl);
    }
    addSideMirrors(0.95, 1.12, -0.56, 0.16, 0.14, 0.1);
    addWheel(-0.92, 0.38, -1.32, 0.38, 0.24);
    addWheel(0.92, 0.38, -1.32, 0.38, 0.24);
    addWheel(-0.92, 0.38, 1.32, 0.38, 0.24);
    addWheel(0.92, 0.38, 1.32, 0.38, 0.24);
  } else if (type === 'van') {
    const vanProfile: [number, number][] = [
      [-2.2, 0.38],
      [2.1, 0.38],
      [2.22, 0.72],
      [2.1, 1.15],
      [1.45, 1.92],
      [-2.05, 1.92],
      [-2.2, 1.5],
    ];
    const body = new THREE.Mesh(
      createSculptedProfileGeometry(vanProfile, 1.86, 0.08),
      new THREE.MeshPhysicalMaterial({ color: colorHex, roughness: 0.3, clearcoat: 0.78 })
    );
    body.castShadow = true;
    g.add(body);
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.58, 2.86), glassMat);
    win.position.set(0, 1.48, 0.1);
    g.add(win);
    for (const mz of [-0.65, 0.55]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.62, 0.1), trimMat);
      pillar.position.set(0, 1.48, mz);
      g.add(pillar);
    }
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 2.4), chromeMat);
    rack.position.set(0, 2.0, 0.2);
    g.add(rack);
    for (const sx of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.08), hlMat);
      hl.position.set(sx, 0.78, -2.22);
      g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.08), tlMat);
      tl.position.set(sx, 0.96, 2.2);
      g.add(tl);
    }
    addSideMirrors(0.92, 1.24, -0.82, 0.15, 0.12, 0.16);
    addWheel(-0.88, 0.35, -1.3, 0.35, 0.22);
    addWheel(0.88, 0.35, -1.3, 0.35, 0.22);
    addWheel(-0.88, 0.35, 1.3, 0.35, 0.22);
    addWheel(0.88, 0.35, 1.3, 0.35, 0.22);
  } else {
    // Sculpted modern hatchback AI car with mirrors, wheel arches, shark-fin & rear spoiler lip
    const hProfile: [number, number][] = [
      [-1.92, 0.34],
      [1.82, 0.3],
      [1.94, 0.58],
      [1.8, 0.82],
      [0.72, 0.94],
      [0.14, 1.36],
      [-1.36, 1.36],
      [-1.82, 0.86],
    ];
    const body = new THREE.Mesh(
      createSculptedProfileGeometry(hProfile, 1.76, 0.07),
      new THREE.MeshPhysicalMaterial({ color: colorHex, roughness: 0.24, metalness: 0.48, clearcoat: 0.96 })
    );
    body.castShadow = true;
    g.add(body);
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.38, 1.65), glassMat);
    win.position.set(0, 1.12, 0.28);
    g.add(win);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.06, 0.2), trimMat);
    lip.position.set(0, 1.4, 1.24);
    g.add(lip);
    for (const sx of [-0.56, 0.56]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.08), hlMat);
      hl.position.set(sx, 0.72, -1.91);
      g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.08), tlMat);
      tl.position.set(sx, 0.76, 1.9);
      g.add(tl);
    }
    addPlates(0.54, -1.94, 0.6, 1.92, 0.44, 0.11);
    addSideMirrors(0.88, 0.92, -0.44, 0.12, 0.11, 0.08);
    for (const [ax, az] of [[-0.86, -1.22], [0.86, -1.22], [-0.86, 1.22], [0.86, 1.22]]) {
      addArch(ax, 0.33, az, 0.32);
    }
    addWheel(-0.84, 0.32, -1.22, 0.32, 0.2);
    addWheel(0.84, 0.32, -1.22, 0.32, 0.2);
    addWheel(-0.84, 0.32, 1.22, 0.32, 0.2);
    addWheel(0.84, 0.32, 1.22, 0.32, 0.2);
  }

  g.userData.wheels = wheelSpinners;
  return g;
}
