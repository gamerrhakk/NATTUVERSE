import * as THREE from 'three';
import { BuildingExclusionBox, createRng, groundHeightAt, isClearForProp } from './coordinates';
import { ProceduralTexturePack } from './textures';

export interface FoliageRig {
  group: THREE.Group;
  setPalmsVisible: (visible: boolean) => void;
  update: (elapsed: number, windStrength: number) => void;
}

export function buildKeralaFoliage(
  foliageScale: number,
  tex: ProceduralTexturePack,
  exclusionBoxes: BuildingExclusionBox[] = []
): FoliageRig {
  const group = new THREE.Group();
  const palmGroup = new THREE.Group();
  group.add(palmGroup);
  const rng = createRng(20261223);

  // Shared GPU wind-sway uniforms for every leaf card and frond
  const windUniforms = {
    uTime: { value: 0 },
    uWind: { value: 1.0 },
  };

  const attachWindSway = (mat: THREE.MeshStandardMaterial, swayCode: string) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = windUniforms.uTime;
      shader.uniforms.uWind = windUniforms.uWind;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uTime;
           uniform float uWind;`
        )
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${swayCode}`);
    };
  };

  // 1. Coconut Palms (ringed leaning trunks + 10 feathery alpha-cutout arched fronds + coconut clusters)
  const palmPositions: { x: number; y: number; z: number; h: number; rotY: number; lean: number }[] = [];
  const palmTarget = Math.round(155 * foliageScale);
  let attempts = 0;
  while (palmPositions.length < palmTarget && attempts < 2200) {
    attempts++;
    const x = -118 + rng() * 246;
    const z = -115 + rng() * 238;
    const y = groundHeightAt(x, z);
    if (y > 4.4) continue;
    if (!isClearForProp(x, z, 4.4, exclusionBoxes, 4.0)) continue;
    palmPositions.push({
      x,
      y,
      z,
      h: 7.4 + rng() * 5.6,
      rotY: rng() * Math.PI * 2,
      lean: 0.08 + rng() * 0.22,
    });
  }

  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.34, 1.0, 7, 4);
  trunkGeo.translate(0, 0.5, 0);
  // Subtle natural palm trunk bow
  const tPos = trunkGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tPos.count; i++) {
    const ty = tPos.getY(i);
    tPos.setX(i, tPos.getX(i) + Math.sin(ty * Math.PI) * 0.06);
  }
  trunkGeo.computeVertexNormals();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x735b43, roughness: 0.92, metalness: 0.02 });
  const palmTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, palmPositions.length);
  palmTrunks.receiveShadow = true;

  // Curved alpha-cutout feathered frond card with slight V-fold for volumetric depth
  const frondGeo = new THREE.PlaneGeometry(2.1, 4.75, 2, 6);
  frondGeo.translate(0, 2.375, 0);
  frondGeo.rotateX(Math.PI / 2); // reaches along +Z
  const fp = frondGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fp.count; i++) {
    const fx = fp.getX(i);
    const fz = fp.getZ(i);
    const t = Math.max(0, Math.min(1, fz / 4.75));
    const archY = Math.sin(t * Math.PI) * 0.62 - t * t * 1.45;
    const vFold = -Math.abs(fx) * 0.22;
    fp.setY(i, archY + vFold);
  }
  frondGeo.computeVertexNormals();

  const frondMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.palmFrondMap,
    alphaTest: 0.34,
    roughness: 0.68,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  attachWindSway(
    frondMat,
    `float tipWeight = smoothstep(0.4, 4.6, position.z);
     float wave = sin(uTime * (1.5 + uWind * 0.7) + instanceMatrix[3][0] * 0.14 + instanceMatrix[3][2] * 0.11);
     transformed.y += wave * tipWeight * 0.16 * uWind;
     transformed.x += wave * tipWeight * 0.24 * uWind;`
  );

  const frondCountPerPalm = 10;
  const palmFronds = new THREE.InstancedMesh(frondGeo, frondMat, palmPositions.length * frondCountPerPalm);

  const coconutGeo = new THREE.SphereGeometry(0.18, 6, 5);
  const coconutMat = new THREE.MeshStandardMaterial({ color: 0x6f8228, roughness: 0.72 });
  const coconuts = new THREE.InstancedMesh(coconutGeo, coconutMat, palmPositions.length * 3);

  const dummy = new THREE.Object3D();
  const crownOffset = new THREE.Vector3();
  const trunkQuat = new THREE.Quaternion();
  const trunkEuler = new THREE.Euler();
  const color = new THREE.Color();
  const palmTints = [0xdff5d0, 0xecf8d8, 0xcce8c4, 0xf2f4c8];

  let fi = 0;
  let ci = 0;
  for (let i = 0; i < palmPositions.length; i++) {
    const p = palmPositions[i];
    trunkEuler.set(Math.sin(p.rotY) * p.lean * 0.75, p.rotY, Math.cos(p.rotY) * p.lean * 0.75);
    trunkQuat.setFromEuler(trunkEuler);

    dummy.position.set(p.x, p.y - 0.15, p.z);
    dummy.quaternion.copy(trunkQuat);
    dummy.scale.set(1, p.h, 1);
    dummy.updateMatrix();
    palmTrunks.setMatrixAt(i, dummy.matrix);

    crownOffset.set(0, p.h * 0.985, 0).applyQuaternion(trunkQuat);
    const topX = p.x + crownOffset.x;
    const topY = p.y - 0.15 + crownOffset.y;
    const topZ = p.z + crownOffset.z;

    for (let k = 0; k < 3; k++) {
      const ca = p.rotY + k * 2.1;
      dummy.position.set(topX + Math.cos(ca) * 0.28, topY - 0.3, topZ + Math.sin(ca) * 0.28);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      coconuts.setMatrixAt(ci++, dummy.matrix);
    }

    color.setHex(palmTints[i % palmTints.length]);
    for (let f = 0; f < frondCountPerPalm; f++) {
      const ang = p.rotY + (f / frondCountPerPalm) * Math.PI * 2 + (rng() - 0.5) * 0.2;
      const lift = f % 3 === 0 ? -0.36 : f % 3 === 1 ? -0.04 : 0.28;
      dummy.position.set(topX, topY, topZ);
      dummy.rotation.set(lift, ang, (rng() - 0.5) * 0.16);
      const sc = 0.85 + rng() * 0.32;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      palmFronds.setMatrixAt(fi, dummy.matrix);
      palmFronds.setColorAt(fi, color);
      fi++;
    }
  }
  palmTrunks.instanceMatrix.needsUpdate = true;
  palmFronds.instanceMatrix.needsUpdate = true;
  coconuts.instanceMatrix.needsUpdate = true;
  if (palmFronds.instanceColor) palmFronds.instanceColor.needsUpdate = true;
  palmTrunks.computeBoundingSphere();
  palmFronds.computeBoundingSphere();
  coconuts.computeBoundingSphere();
  palmGroup.add(palmTrunks, palmFronds, coconuts);

  // 2. Branched Mango / Rain / Jackfruit Trees with Layered Alpha-Cutout Leaf Cluster Cards
  const treePositions: { x: number; y: number; z: number; s: number; rotY: number }[] = [];
  const treeTarget = Math.round(105 * foliageScale);
  attempts = 0;
  while (treePositions.length < treeTarget && attempts < 1400) {
    attempts++;
    const x = -98 + rng() * 255;
    const z = -132 + rng() * 250;
    const y = groundHeightAt(x, z);
    if (!isClearForProp(x, z, 5.2, exclusionBoxes, 4.8)) continue;
    treePositions.push({ x, y, z, s: 0.88 + rng() * 0.85, rotY: rng() * Math.PI * 2 });
  }

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x563f2d, roughness: 0.94, metalness: 0.0 });
  const tTrunkGeo = new THREE.CylinderGeometry(0.18, 0.38, 3.1, 7);
  tTrunkGeo.translate(0, 1.55, 0);
  const tBranchGeo = new THREE.CylinderGeometry(0.08, 0.16, 2.2, 5);
  tBranchGeo.translate(0, 1.1, 0);

  const tTrunkInst = new THREE.InstancedMesh(tTrunkGeo, woodMat, treePositions.length);
  const tBranchInst = new THREE.InstancedMesh(tBranchGeo, woodMat, treePositions.length * 3);

  // Gently cupped alpha-cutout leaf cluster card for lush dappled silhouettes from all angles
  const leafCardGeo = new THREE.PlaneGeometry(4.2, 4.2, 2, 2);
  const lp = leafCardGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < lp.count; i++) {
    const lx = lp.getX(i);
    const ly = lp.getY(i);
    lp.setZ(i, -(lx * lx + ly * ly) * 0.08);
  }
  leafCardGeo.computeVertexNormals();

  const leafCardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.leafClusterMap,
    alphaTest: 0.36,
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  attachWindSway(
    leafCardMat,
    `float sway = sin(uTime * 1.15 + instanceMatrix[3][0] * 0.13 + instanceMatrix[3][2] * 0.09) * 0.12 * uWind;
     transformed.x += sway * (position.y * 0.18 + 0.5);`
  );

  const cardsPerTree = 7;
  const leafCardsInst = new THREE.InstancedMesh(leafCardGeo, leafCardMat, treePositions.length * cardsPerTree);
  const leafTints = [0xd6f0c8, 0xe8f5cf, 0xc3e6bc, 0xf0efbe, 0xbfdcb8];

  let bi = 0;
  let li = 0;
  const cardSpecs: [number, number, number, number, number, number, number][] = [
    // [ox, oy, oz, rx, ry, rz, scale]
    [0, 4.4, 0, -Math.PI * 0.38, 0.0, 0.2, 1.18],
    [0, 4.7, 0.2, -Math.PI * 0.42, 1.57, -0.1, 1.12],
    [1.45, 3.7, 0.7, -0.65, 0.55, 0.25, 0.94],
    [-1.4, 3.8, -0.5, -0.55, 2.35, -0.2, 0.92],
    [-0.5, 4.1, 1.4, -0.45, 1.1, 0.15, 0.88],
    [0.8, 3.9, -1.35, -0.5, -0.9, -0.18, 0.86],
    [0, 5.2, -0.1, -Math.PI * 0.48, 0.78, 0.0, 1.0],
  ];

  for (let i = 0; i < treePositions.length; i++) {
    const t = treePositions[i];
    dummy.position.set(t.x, t.y - 0.12, t.z);
    dummy.rotation.set(0, t.rotY, 0);
    dummy.scale.setScalar(t.s);
    dummy.updateMatrix();
    tTrunkInst.setMatrixAt(i, dummy.matrix);

    for (let b = 0; b < 3; b++) {
      const ba = t.rotY + (b / 3) * Math.PI * 2;
      dummy.position.set(t.x, t.y + 2.3 * t.s, t.z);
      dummy.rotation.set(0.55, ba, 0.32);
      dummy.scale.setScalar(t.s);
      dummy.updateMatrix();
      tBranchInst.setMatrixAt(bi++, dummy.matrix);
    }

    color.setHex(leafTints[i % leafTints.length]);
    for (let c = 0; c < cardsPerTree; c++) {
      const [ox, oy, oz, rx, ry, rz, sc] = cardSpecs[c];
      const cosR = Math.cos(t.rotY);
      const sinR = Math.sin(t.rotY);
      const wx = t.x + (ox * cosR - oz * sinR) * t.s;
      const wz = t.z + (ox * sinR + oz * cosR) * t.s;
      dummy.position.set(wx, t.y + oy * t.s, wz);
      dummy.rotation.set(rx, ry + t.rotY, rz);
      dummy.scale.setScalar(t.s * sc);
      dummy.updateMatrix();
      leafCardsInst.setMatrixAt(li, dummy.matrix);
      leafCardsInst.setColorAt(li, color);
      li++;
    }
  }
  tTrunkInst.instanceMatrix.needsUpdate = true;
  tBranchInst.instanceMatrix.needsUpdate = true;
  leafCardsInst.instanceMatrix.needsUpdate = true;
  if (leafCardsInst.instanceColor) leafCardsInst.instanceColor.needsUpdate = true;
  tTrunkInst.computeBoundingSphere();
  tBranchInst.computeBoundingSphere();
  leafCardsInst.computeBoundingSphere();
  group.add(tTrunkInst, tBranchInst, leafCardsInst);

  // 3. Kerala Banana & Plantain Groves near houses, village lanes & canal banks
  const bananaPositions: { x: number; y: number; z: number; s: number; rotY: number }[] = [];
  attempts = 0;
  const bananaTarget = Math.round(48 * foliageScale);
  while (bananaPositions.length < bananaTarget && attempts < 900) {
    attempts++;
    const x = -104 + rng() * 212;
    const z = -60 + rng() * 165;
    const y = groundHeightAt(x, z);
    if (y > 2.8) continue;
    if (!isClearForProp(x, z, 4.0, exclusionBoxes, 3.2)) continue;
    bananaPositions.push({ x, y, z, s: 0.78 + rng() * 0.42, rotY: rng() * Math.PI * 2 });
  }
  const bStemGeo = new THREE.CylinderGeometry(0.08, 0.14, 1.9, 6);
  bStemGeo.translate(0, 0.95, 0);
  const bStemMat = new THREE.MeshStandardMaterial({ color: 0x56823b, roughness: 0.8 });
  const bStemInst = new THREE.InstancedMesh(bStemGeo, bStemMat, bananaPositions.length);

  const bLeafGeo = new THREE.PlaneGeometry(0.95, 2.35, 1, 5);
  bLeafGeo.translate(0, 1.175, 0);
  bLeafGeo.rotateX(Math.PI / 2);
  const bp = bLeafGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i++) {
    const bz = bp.getZ(i);
    const bt = Math.max(0, Math.min(1, bz / 2.35));
    bp.setY(i, Math.sin(bt * Math.PI) * 0.36 - bt * bt * 0.78);
  }
  bLeafGeo.computeVertexNormals();
  const bLeafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.bananaLeafMap,
    alphaTest: 0.35,
    roughness: 0.62,
    side: THREE.DoubleSide,
  });
  attachWindSway(
    bLeafMat,
    `float bw = sin(uTime * 1.4 + instanceMatrix[3][0] * 0.2) * 0.1 * uWind * smoothstep(0.2, 2.2, position.z);
     transformed.y += bw;`
  );
  const bLeafInst = new THREE.InstancedMesh(bLeafGeo, bLeafMat, bananaPositions.length * 6);
  let bli = 0;
  for (let i = 0; i < bananaPositions.length; i++) {
    const b = bananaPositions[i];
    dummy.position.set(b.x, b.y - 0.08, b.z);
    dummy.rotation.set(0, b.rotY, 0);
    dummy.scale.setScalar(b.s);
    dummy.updateMatrix();
    bStemInst.setMatrixAt(i, dummy.matrix);

    color.setHex(i % 2 === 0 ? 0xeaf8d2 : 0xd8efbe);
    for (let k = 0; k < 6; k++) {
      dummy.position.set(b.x, b.y + 1.8 * b.s, b.z);
      dummy.rotation.set(-0.3 + (k % 2) * 0.32, b.rotY + (k / 6) * Math.PI * 2, 0);
      dummy.scale.setScalar(b.s * (0.88 + (k % 3) * 0.08));
      dummy.updateMatrix();
      bLeafInst.setMatrixAt(bli, dummy.matrix);
      bLeafInst.setColorAt(bli, color);
      bli++;
    }
  }
  bStemInst.instanceMatrix.needsUpdate = true;
  bLeafInst.instanceMatrix.needsUpdate = true;
  if (bLeafInst.instanceColor) bLeafInst.instanceColor.needsUpdate = true;
  bStemInst.computeBoundingSphere();
  bLeafInst.computeBoundingSphere();
  group.add(bStemInst, bLeafInst);

  // 4. Munnar Terraced Tea Plantation Rows (smooth contoured organic hedges)
  const teaPos: { x: number; y: number; z: number; rotY: number; sx: number }[] = [];
  for (let r = 0; r < 14; r++) {
    for (let c = 0; c < 18; c++) {
      const x = 66 + c * 5.2 + (r % 2) * 1.4;
      const z = -126 + r * 4.8;
      if (!isClearForProp(x, z, 3.6, exclusionBoxes, 3.5)) continue;
      const y = groundHeightAt(x, z);
      if (y < 2.2) continue;
      teaPos.push({ x, y, z, rotY: 0.35 + (r % 3) * 0.08, sx: 1.55 + rng() * 0.5 });
    }
  }
  const teaGeo = new THREE.IcosahedronGeometry(0.92, 1);
  teaGeo.scale(1.65, 0.55, 0.85);
  const teaMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 });
  const teaInst = new THREE.InstancedMesh(teaGeo, teaMat, teaPos.length);
  const teaGreens = [0x3d8c37, 0x4ca142, 0x367d34, 0x56ab48];
  for (let i = 0; i < teaPos.length; i++) {
    const p = teaPos[i];
    dummy.position.set(p.x, p.y + 0.32, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.set(p.sx, 1, 1);
    dummy.updateMatrix();
    teaInst.setMatrixAt(i, dummy.matrix);
    color.setHex(teaGreens[i % teaGreens.length]);
    teaInst.setColorAt(i, color);
  }
  teaInst.instanceMatrix.needsUpdate = true;
  if (teaInst.instanceColor) teaInst.instanceColor.needsUpdate = true;
  teaInst.computeBoundingSphere();
  group.add(teaInst);

  // 5. Lush Flowering Bougainvillea, Hibiscus & Roadside Leafy Shrubs
  const shrubGeo = new THREE.PlaneGeometry(1.6, 1.35);
  shrubGeo.translate(0, 0.55, 0);
  const shrubMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.leafClusterMap,
    alphaTest: 0.35,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  const shrubPositions: { x: number; y: number; z: number; hex: number }[] = [];
  const flowerHexes = [0xffa6ca, 0xff9b93, 0xcaf2b8, 0xffc49c, 0xbbe8a8];
  for (let i = 0; i < Math.round(64 * foliageScale); i++) {
    const x = -108 + rng() * 215;
    const z = -95 + rng() * 195;
    if (!isClearForProp(x, z, 3.2, exclusionBoxes, 2.8)) continue;
    const y = groundHeightAt(x, z);
    if (y > 6.5) continue;
    shrubPositions.push({ x, y, z, hex: flowerHexes[i % flowerHexes.length] });
  }
  const shrubInst = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubPositions.length * 2);
  let si = 0;
  for (let i = 0; i < shrubPositions.length; i++) {
    const s = shrubPositions[i];
    const sc = 0.85 + rng() * 0.45;
    const baseRot = rng() * Math.PI;
    color.setHex(s.hex);
    for (let k = 0; k < 2; k++) {
      dummy.position.set(s.x, s.y - 0.05, s.z);
      dummy.rotation.set(0, baseRot + k * (Math.PI / 2), 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      shrubInst.setMatrixAt(si, dummy.matrix);
      shrubInst.setColorAt(si, color);
      si++;
    }
  }
  shrubInst.instanceMatrix.needsUpdate = true;
  if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;
  shrubInst.computeBoundingSphere();
  group.add(shrubInst);

  return {
    group,
    setPalmsVisible: (visible: boolean) => {
      palmGroup.visible = visible;
    },
    update: (elapsed: number, windStrength: number) => {
      windUniforms.uTime.value = elapsed;
      windUniforms.uWind.value = windStrength;
    },
  };
}
