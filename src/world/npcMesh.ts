import * as THREE from 'three';

export type ArticulatedNpcRole = 'shopkeeper' | 'commuter' | 'tourist' | 'worker' | 'woman';

export interface ArticulatedNpcRig {
  group: THREE.Group;
  umbrella: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  setWalkPose: (phase: number, strideAmp: number) => void;
}

const SHIRT_PALETTES: Record<ArticulatedNpcRole, number[]> = {
  shopkeeper: [0xe8e2d5, 0x2f6b64, 0xd4a348],
  commuter: [0x2b5f8f, 0xc8553d, 0x1d7a64, 0x5c4b8a, 0xd9822b],
  tourist: [0xd4a348, 0x3b8ea5, 0xe06d5b, 0x4b9e63],
  worker: [0x3d6e43, 0xd46d31, 0x355c85],
  woman: [0x1a7f6c, 0xb83358, 0x2f5da8, 0xd9822b, 0x8f3478, 0xf2e9d0],
};

export function buildArticulatedNpc(role: ArticulatedNpcRole, idx: number): ArticulatedNpcRig {
  const group = new THREE.Group();
  const isWoman = role === 'woman';
  const palette = SHIRT_PALETTES[role];
  const shirtHex = palette[idx % palette.length];
  const lowerHex = isWoman
    ? shirtHex
    : role === 'worker'
    ? 0x364454
    : role === 'tourist'
    ? 0x5c4a38
    : idx % 3 === 0
    ? 0xf2eee6
    : 0x2a3644;

  const skinMat = new THREE.MeshStandardMaterial({
    color: idx % 2 === 0 ? 0x8a583b : 0xa16c49,
    roughness: 0.78,
  });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.68 });
  const lowerMat = new THREE.MeshStandardMaterial({ color: lowerHex, roughness: 0.82 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x23201e, roughness: 0.88 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1d1c1b, roughness: 0.9 });

  // Articulated Legs (hip pivot at y = 0.78m)
  const makeLeg = (sx: number): THREE.Group => {
    const hip = new THREE.Group();
    hip.position.set(sx * 0.1, 0.78, 0);
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(isWoman ? 0.088 : 0.082, 0.068, 0.7, 7),
      lowerMat
    );
    thigh.position.y = -0.35;
    thigh.castShadow = true;
    hip.add(thigh);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.22), shoeMat);
    foot.position.set(0, -0.73, 0.05);
    hip.add(foot);
    return hip;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  group.add(leftLeg, rightLeg);

  // Pelvis / draped mundu or saree flare attached gently around hips
  const hipWrap = new THREE.Mesh(
    new THREE.CylinderGeometry(isWoman ? 0.18 : 0.185, isWoman ? 0.25 : 0.2, 0.36, 8),
    lowerMat
  );
  hipWrap.position.y = 0.68;
  group.add(hipWrap);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(isWoman ? 0.36 : 0.4, 0.56, 0.23), shirtMat);
  torso.position.y = 1.09;
  torso.castShadow = true;
  group.add(torso);

  // Kasavu gold border & flowing saree pallu for women
  if (isWoman) {
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b85c, roughness: 0.44, metalness: 0.25 });
    const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.26, 0.07, 8), goldMat);
    hem.position.y = 0.52;
    group.add(hem);
    const pallu = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.55, 0.25), goldMat);
    pallu.position.set(0.06, 1.09, 0.01);
    pallu.rotation.z = 0.36;
    group.add(pallu);
  }

  // Commuter backpack / shoulder bag for station & bus travelers
  if ((role === 'commuter' || role === 'tourist') && idx % 2 === 0) {
    const bagMat = new THREE.MeshStandardMaterial({
      color: idx % 4 === 0 ? 0x264653 : 0x7b3f2b,
      roughness: 0.85,
    });
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.38, 0.16), bagMat);
    bag.position.set(0, 1.1, -0.18);
    group.add(bag);
  }

  // Articulated Arms (shoulder pivot at y = 1.32m)
  const makeArm = (sx: number): THREE.Group => {
    const sh = new THREE.Group();
    sh.position.set(sx * (isWoman ? 0.205 : 0.225), 1.32, 0);
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.48, 6), shirtMat);
    limb.position.y = -0.24;
    sh.add(limb);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 6, 6), skinMat);
    hand.position.y = -0.5;
    sh.add(hand);
    sh.rotation.z = sx * 0.1;
    return sh;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  group.add(leftArm, rightArm);

  // Head & Hair
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 8), skinMat);
  head.position.y = 1.54;
  group.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hair.position.y = 1.56;
  group.add(hair);
  if (isWoman) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.088, 8, 6), hairMat);
    bun.position.set(0, 1.52, -0.165);
    group.add(bun);
  }

  // Optional Monsoon Umbrella
  const umbrella = new THREE.Group();
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.85, 6),
    new THREE.MeshStandardMaterial({ color: 0x222528, roughness: 0.6 })
  );
  handle.position.set(0.24, 1.57, 0.12);
  umbrella.add(handle);
  const canopyColors = [0x1c2833, 0xb83a2d, 0x255b7a, 0x2e6f4a, 0x8a2f6e];
  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(0.62, 0.22, 10),
    new THREE.MeshStandardMaterial({
      color: canopyColors[idx % canopyColors.length],
      roughness: 0.55,
      side: THREE.DoubleSide,
    })
  );
  canopy.position.set(0.24, 2.04, 0.12);
  umbrella.add(canopy);
  umbrella.visible = false;
  group.add(umbrella);

  const setWalkPose = (phase: number, strideAmp: number) => {
    const s = Math.sin(phase) * strideAmp;
    leftLeg.rotation.x = s;
    rightLeg.rotation.x = -s;
    leftArm.rotation.x = -s * 0.72;
    rightArm.rotation.x = s * 0.72;
  };

  return { group, umbrella, leftLeg, rightLeg, leftArm, rightArm, setWalkPose };
}
