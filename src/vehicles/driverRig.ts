import * as THREE from 'three';
import { getCharacterById, CharacterId } from '../systems/characterSystem';
import type { VehicleCategory } from './vehicleRigMath';

export interface SeatedDriverRig {
  group: THREE.Group;
  update: (params: {
    steerAngle: number;
    accelPitch: number;
    speedKmh: number;
    elapsedSec: number;
    characterId?: CharacterId;
  }) => void;
  dispose: () => void;
}

/**
 * Builds an articulated, organically sculpted seated driver character (Ilan / Maya / Rayan)
 * with rounded shoulders, bent knees, collar, sunglasses/helmet visor, live torso corner lean,
 * accel/brake pitch, head look-into-turn, steering wheel/handlebar tracking, and road bob.
 */
export function buildSeatedDriverRig(options: {
  category: VehicleCategory;
  fileName: string;
  widthM: number;
  lengthM: number;
  heightM: number;
  characterId?: CharacterId;
}): SeatedDriverRig {
  const { category, fileName, widthM, lengthM, heightM } = options;
  const profile = getCharacterById(options.characterId ?? 'ilan_dev');
  const isFormula = /formula|f1/i.test(fileName);
  const isAuto = category === 'auto';
  const isBike = category === 'bike';
  const isBus = category === 'bus';
  const isTruck = category === 'truck';

  const group = new THREE.Group();

  // Compute authentic driver seat coordinates per class (RHD = +X right in Kerala!)
  let seatX = Math.min(0.42, widthM * 0.22);
  let seatY = Math.max(0.38, heightM * 0.28);
  let seatZ = -lengthM * 0.04;
  let handlebarMode = false;
  let helmetMode = false;

  if (isAuto) {
    seatX = 0;
    seatY = 0.56;
    seatZ = -0.18;
    handlebarMode = true;
  } else if (isBike) {
    seatX = 0;
    seatY = heightM * 0.58;
    seatZ = lengthM * 0.06;
    handlebarMode = true;
    helmetMode = true;
  } else if (isFormula) {
    seatX = 0;
    seatY = 0.28;
    seatZ = 0.08;
    helmetMode = true;
  } else if (isBus) {
    seatX = widthM * 0.24;
    seatY = heightM * 0.38;
    seatZ = -lengthM * 0.34;
  } else if (isTruck) {
    seatX = widthM * 0.22;
    seatY = heightM * 0.38;
    seatZ = -lengthM * 0.28;
  } else if (category === 'suv' || category === 'van') {
    seatX = widthM * 0.22;
    seatY = heightM * 0.34;
    seatZ = -lengthM * 0.06;
  }

  group.position.set(seatX, seatY, seatZ);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const mkMat = (color: number, roughness = 0.72, metalness = 0.05) => {
    const mat = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    mats.push(mat);
    return mat;
  };
  const mkGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const skinMat = mkMat(0xc58a5e, 0.74);
  const shirtMat = mkMat(profile.shirtHex, 0.78);
  const collarMat = mkMat(0x1f2830, 0.8);
  const pantMat = mkMat(0x26313d, 0.86);
  const shoeMat = mkMat(0x1c1e22, 0.7);
  const hairMat = mkMat(0x191514, 0.86);
  const shadesMat = mkMat(0x0b1015, 0.14, 0.88);
  const helmetMat = mkMat(isFormula ? 0xd83228 : 0x1c2630, 0.2, 0.38);
  const visorMat = mkMat(0x0a131c, 0.06, 0.94);
  const wheelMat = mkMat(0x1b2026, 0.58, 0.25);
  const chromeMat = mkMat(0xcfd6dc, 0.22, 0.88);

  // Pelvis / seated hips (rounded capsule — zero sharp Minecraft cube!)
  const pelvis = new THREE.Mesh(mkGeo(new THREE.CapsuleGeometry(0.115, 0.14, 6, 12)), pantMat);
  pelvis.rotation.z = Math.PI / 2;
  pelvis.scale.set(1, 1, 0.82);
  pelvis.position.set(0, 0.05, 0);
  group.add(pelvis);

  // Sculpted seated thighs + bent lower calves + shoes reaching down to floorboard
  const thighGeo = mkGeo(new THREE.CapsuleGeometry(0.064, 0.26, 6, 10));
  const calfGeo = mkGeo(new THREE.CapsuleGeometry(0.052, 0.25, 6, 10));
  const shoeGeo = mkGeo(new THREE.CapsuleGeometry(0.044, 0.1, 4, 8));
  for (const sx of [-1, 1]) {
    const legX = sx * (isAuto ? 0.1 : isBike ? 0.13 : 0.095);
    const thigh = new THREE.Mesh(thighGeo, pantMat);
    thigh.position.set(legX, 0.075, -0.17);
    thigh.rotation.x = Math.PI * 0.46;
    thigh.rotation.z = sx * (isBike ? -0.18 : 0);
    group.add(thigh);

    if (!isFormula) {
      const calf = new THREE.Mesh(calfGeo, pantMat);
      calf.position.set(legX, -0.09, -0.32);
      calf.rotation.x = isAuto ? -0.22 : isBike ? 0.35 : -0.1;
      group.add(calf);

      const shoe = new THREE.Mesh(shoeGeo, shoeMat);
      shoe.position.set(legX, isAuto ? -0.23 : -0.22, isAuto ? -0.39 : -0.36);
      shoe.rotation.x = Math.PI * 0.5;
      group.add(shoe);
    }
  }

  // Torso pivot (leans into turns and pitches forward/back with braking/acceleration!)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.1, 0.02);
  torsoPivot.rotation.x = isFormula ? 0.56 : isBike ? -0.24 : -0.06;
  group.add(torsoPivot);

  // Rounded contoured torso + chest/shoulders
  const torso = new THREE.Mesh(mkGeo(new THREE.CapsuleGeometry(0.145, 0.26, 8, 14)), shirtMat);
  torso.scale.set(1.16, 1, 0.72);
  torso.position.set(0, 0.23, 0);
  torsoPivot.add(torso);

  // Subtle jacket/shirt collar band + shoulders for silhouette crispness
  const collar = new THREE.Mesh(mkGeo(new THREE.TorusGeometry(0.088, 0.024, 6, 14)), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.415, 0);
  torsoPivot.add(collar);

  const shoulderGeo = mkGeo(new THREE.SphereGeometry(0.072, 10, 8));
  for (const sx of [-1, 1]) {
    const sh = new THREE.Mesh(shoulderGeo, shirtMat);
    sh.position.set(sx * 0.19, 0.355, -0.01);
    sh.scale.set(0.95, 1.0, 0.9);
    torsoPivot.add(sh);
  }

  // Neck + sculpted head pivot (turns smoothly into corners!)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.44, -0.01);
  torsoPivot.add(headPivot);

  const neck = new THREE.Mesh(mkGeo(new THREE.CylinderGeometry(0.048, 0.056, 0.085, 10)), skinMat);
  neck.position.set(0, 0.02, 0);
  headPivot.add(neck);

  if (helmetMode) {
    const helmet = new THREE.Mesh(mkGeo(new THREE.SphereGeometry(0.132, 18, 14)), helmetMat);
    helmet.scale.set(0.96, 1.04, 1.08);
    helmet.position.set(0, 0.135, 0);
    headPivot.add(helmet);
    const visor = new THREE.Mesh(
      mkGeo(new THREE.SphereGeometry(0.134, 14, 10, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.32, Math.PI * 0.24)),
      visorMat
    );
    visor.rotation.y = -Math.PI / 2;
    visor.scale.set(0.96, 1.04, 1.08);
    visor.position.set(0, 0.135, -0.008);
    headPivot.add(visor);
  } else {
    const head = new THREE.Mesh(mkGeo(new THREE.SphereGeometry(0.105, 16, 14)), skinMat);
    head.scale.set(0.92, 1.08, 0.98);
    head.position.set(0, 0.135, 0);
    headPivot.add(head);

    // Sculpted dark hair crown wrapping back & temples
    const hair = new THREE.Mesh(
      mkGeo(new THREE.SphereGeometry(0.111, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62)),
      hairMat
    );
    hair.scale.set(0.94, 1.04, 1.02);
    hair.position.set(0, 0.145, 0.012);
    hair.rotation.x = 0.24;
    headPivot.add(hair);

    // Sleek dark sunglasses facing forward
    const shades = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.138, 0.036, 0.025)), shadesMat);
    shades.position.set(0, 0.14, -0.095);
    headPivot.add(shades);
  }

  // Steering wheel / curved chrome handlebar column cleanly in front of driver hands
  const steeringPivot = new THREE.Group();
  const barZ = isAuto ? -0.45 : isBike ? -0.42 : -0.45;
  const barY = isFormula ? 0.33 : isAuto ? 0.42 : isBike ? 0.4 : 0.4;
  steeringPivot.position.set(0, barY, barZ);
  group.add(steeringPivot);

  if (handlebarMode) {
    const stem = new THREE.Mesh(mkGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.24, 8)), chromeMat);
    stem.position.set(0, -0.1, -0.02);
    stem.rotation.x = -0.35;
    steeringPivot.add(stem);

    const bar = new THREE.Mesh(mkGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 10)), chromeMat);
    bar.rotation.z = Math.PI / 2;
    steeringPivot.add(bar);

    const gripGeo = mkGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.11, 8));
    gripGeo.rotateZ(Math.PI / 2);
    for (const sx of [-1, 1]) {
      const grip = new THREE.Mesh(gripGeo, wheelMat);
      grip.position.set(sx * 0.22, 0, 0.01);
      steeringPivot.add(grip);
    }
  } else {
    const rim = new THREE.Mesh(mkGeo(new THREE.TorusGeometry(0.155, 0.019, 8, 22)), wheelMat);
    rim.rotation.x = 0.35;
    steeringPivot.add(rim);
    const spoke = new THREE.Mesh(mkGeo(new THREE.BoxGeometry(0.28, 0.028, 0.02)), wheelMat);
    spoke.rotation.x = 0.35;
    steeringPivot.add(spoke);
  }

  // Smooth rounded articulated arms reaching cleanly onto grips / steering wheel rim
  const upperArmGeo = mkGeo(new THREE.CapsuleGeometry(0.044, 0.22, 6, 10));
  const forearmGeo = mkGeo(new THREE.CapsuleGeometry(0.036, 0.21, 6, 10));
  const handGeo = mkGeo(new THREE.SphereGeometry(0.036, 10, 8));

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.2, 0.35, -0.01);
  torsoPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.2, 0.35, -0.01);
  torsoPivot.add(rightArm);

  for (const [arm, sx] of [[leftArm, -1], [rightArm, 1]] as const) {
    const ua = new THREE.Mesh(upperArmGeo, shirtMat);
    ua.position.set(sx * 0.015, -0.045, -0.13);
    ua.rotation.x = Math.PI * 0.42;
    ua.rotation.z = sx * 0.1;
    arm.add(ua);

    const fa = new THREE.Mesh(forearmGeo, skinMat);
    fa.position.set(sx * 0.01, -0.02, -0.32);
    fa.rotation.x = Math.PI * 0.52;
    fa.rotation.z = sx * -0.08;
    arm.add(fa);

    const hd = new THREE.Mesh(handGeo, helmetMode ? wheelMat : skinMat);
    hd.position.set(sx * 0.01, 0.0, -0.43);
    arm.add(hd);
  }

  const baseTorsoPitch = torsoPivot.rotation.x;
  let currentCharId = options.characterId ?? 'ilan_dev';

  return {
    group,
    update: ({ steerAngle, accelPitch, speedKmh, elapsedSec, characterId }) => {
      if (characterId && characterId !== currentCharId) {
        currentCharId = characterId;
        shirtMat.color.setHex(getCharacterById(characterId).shirtHex);
      }

      // Live breathing + road-speed micro bounce
      const breath = Math.sin(elapsedSec * 2.3) * 0.01;
      const bump =
        speedKmh > 2
          ? Math.sin(elapsedSec * Math.min(24, 5 + speedKmh * 0.16)) * Math.min(0.016, speedKmh * 0.00022)
          : 0;

      // Body leans into corners and rocks subtly under braking/acceleration
      torsoPivot.rotation.z = -steerAngle * 0.42;
      torsoPivot.rotation.x = baseTorsoPitch + Math.max(-0.18, Math.min(0.22, accelPitch * 1.45)) + breath * 0.5;
      torsoPivot.position.y = 0.1 + breath + bump;

      // Driver turns head smoothly toward the steering direction
      headPivot.rotation.y = -steerAngle * 0.9;
      headPivot.rotation.z = -steerAngle * 0.18;

      // Arms track the turning steering wheel / handlebar
      if (handlebarMode) {
        steeringPivot.rotation.y = steerAngle * 1.15;
        leftArm.rotation.x = steerAngle * 0.25;
        rightArm.rotation.x = -steerAngle * 0.25;
      } else {
        steeringPivot.rotation.z = -steerAngle * 2.35;
        leftArm.rotation.x = -steerAngle * 0.28;
        rightArm.rotation.x = steerAngle * 0.28;
      }
    },
    dispose: () => {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}
