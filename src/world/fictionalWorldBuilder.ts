import * as THREE from 'three';
import {
  FICTIONAL_ROAD_NODES,
  FictionalBuildingPlot,
  SEA_LEVEL,
  coastlineX,
  distanceToSegmentSq,
  fictionalGroundHeightAt,
  getFictionalBuildingPlots,
  getSampledRoadPolylines,
  isPointInsideRegionBorder,
  seededRng,
} from './fictionalWorld';
import { FictionalTexturePack } from './fictionalTextures';
import { buildBorderGateGroup, buildPlotMesh } from './fictionalBuildings';
import { BoxObstacle, CircleObstacle } from '../physics/collisions';

export interface BuiltFictionalWorld {
  root: THREE.Group;
  waterMesh: THREE.Mesh;
  buildingBoxes: BoxObstacle[];
  treeObstacles: CircleObstacle[];
  plots: FictionalBuildingPlot[];
  updateDistanceLOD: (px: number, pz: number, viewRadius: number) => void;
  setNightFactor: (nightFactor: number) => void;
  animateWater: (elapsed: number) => void;
  dispose: () => void;
}

function makePalmCrownGeometry(): THREE.BufferGeometry {
  // Composite merged 6-frond radial palm canopy for single draw-call instancing
  const positions: number[] = [];
  const normals: number[] = [];
  const fronds = 6;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const px = -sa;
    const pz = ca;
    const len = 4.2 + (i % 2) * 0.6;
    const w = 0.85;
    const droop = -1.6;
    // Triangle 1 & 2 forming arched diamond frond
    const p0 = [0, 0.3, 0];
    const pL = [ca * len * 0.55 + px * w, 0.45, sa * len * 0.55 + pz * w];
    const pR = [ca * len * 0.55 - px * w, 0.45, sa * len * 0.55 - pz * w];
    const pTip = [ca * len, droop, sa * len];
    const pushTri = (u: number[], v: number[], wv: number[]) => {
      positions.push(...u, ...v, ...wv);
      normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    };
    pushTri(p0, pL, pTip);
    pushTri(p0, pTip, pR);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildRoadRibbonGeometry(
  pts: [number, number][],
  widthM: number,
  yOffset = 0.14
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const hw = widthM * 0.5;
  let dist = 0;

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    if (i > 0) dist += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    const tx = next[0] - prev[0];
    const tz = next[1] - prev[1];
    const len = Math.hypot(tx, tz) || 1;
    const nx = -tz / len;
    const nz = tx / len;
    const lx = p[0] + nx * hw;
    const lz = p[1] + nz * hw;
    const rx = p[0] - nx * hw;
    const rz = p[1] - nz * hw;
    const cy = fictionalGroundHeightAt(p[0], p[1]) + yOffset;
    positions.push(lx, cy, lz, rx, cy, rz);
    const vCoord = dist / Math.max(10, widthM * 1.35);
    uvs.push(0, vCoord, 1, vCoord);
    if (i < pts.length - 1) {
      const b = i * 2;
      indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildFictionalWorld(
  tex: FictionalTexturePack,
  foliageDensity = 1.0
): BuiltFictionalWorld {
  const root = new THREE.Group();
  const buildingBoxes: BoxObstacle[] = [];
  const treeObstacles: CircleObstacle[] = [];
  const plotGroups: { group: THREE.Group; x: number; z: number; isHero: boolean }[] = [];
  const lampBulbs: THREE.MeshStandardMaterial[] = [];

  // 1. Continuous sweeping vertex-colored terrain extending well beyond borders into horizon fog
  const tMinX = -1500;
  const tMaxX = 1850;
  const tMinZ = -3500;
  const tMaxZ = 3500;
  const segX = 128;
  const segZ = 210;
  const tGeo = new THREE.PlaneGeometry(tMaxX - tMinX, tMaxZ - tMinZ, segX, segZ);
  tGeo.rotateX(-Math.PI / 2);
  tGeo.translate((tMinX + tMaxX) * 0.5, 0, (tMinZ + tMaxZ) * 0.5);

  const posAttr = tGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const h = fictionalGroundHeightAt(x, z);
    posAttr.setY(i, h);
    const coast = coastlineX(z);
    const dxCoast = x - coast;

    if (h < 0.05) {
      c.setHex(0x1f5c6e);
    } else if (dxCoast < 46) {
      c.setHex(0xe5cfa0); // warm golden beach sand
    } else if (h < 5.5 && Math.abs(x) < 380 && Math.abs(z) < 400) {
      c.setHex(0x698f54); // manicured urban greenbelt in Perunila
    } else if (h < 12) {
      // Blend emerald paddy/coastal greens
      c.setHex(z < -700 && z > -1400 && x < 40 ? 0x6ea342 : 0x4b7d39);
    } else if (h < 28) {
      c.setHex(0x9a5d3b); // warm laterite midland earth
    } else if (h < 52) {
      c.setHex(0x3a6e39); // tea & plantation emerald slopes
    } else {
      c.setHex(0x4c6158); // high misty granite ridge
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  tGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: tex.grassMap,
    bumpMap: tex.grassBump,
    bumpScale: 0.14,
    roughness: 0.92,
    metalness: 0.02,
  });
  const terrain = new THREE.Mesh(tGeo, terrainMat);
  terrain.receiveShadow = true;
  root.add(terrain);

  // 2. Vast western sea & coastal estuary sheet extending seamlessly to horizon
  const waterGeo = new THREE.PlaneGeometry(5400, 10000);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f758e,
    roughness: 0.12,
    metalness: 0.25,
    bumpMap: tex.waterNormalHint,
    bumpScale: 0.18,
    transparent: true,
    opacity: 0.88,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(-3050, SEA_LEVEL + 0.05, 0);
  waterMesh.receiveShadow = true;
  root.add(waterMesh);

  // 3. Road ribbons, shoulders, bridges & street lamps derived directly from graph
  const expressMat = new THREE.MeshStandardMaterial({
    map: tex.asphaltExpress,
    bumpMap: tex.asphaltBump,
    bumpScale: 0.04,
    roughness: 0.82,
    metalness: 0.06,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const roadMat = new THREE.MeshStandardMaterial({
    map: tex.asphaltRoad,
    bumpMap: tex.asphaltBump,
    bumpScale: 0.04,
    roughness: 0.85,
    metalness: 0.05,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0xc8c2b4,
    roughness: 0.88,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xd8d3c8, roughness: 0.65 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b444b, metalness: 0.6, roughness: 0.35 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c8,
    emissive: 0xffc668,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  lampBulbs.push(bulbMat);

  const polylines = getSampledRoadPolylines();
  const lampPositions: { x: number; y: number; z: number }[] = [];

  for (const poly of polylines) {
    if (poly.points.length < 2) continue;
    const isExp = poly.edge.roadClass === 'express' || poly.edge.hasDivider;
    if (isExp) {
      // Wide raised concrete shoulder/sidewalk apron directly under expressways
      const apronGeo = buildRoadRibbonGeometry(poly.points, poly.edge.widthM + 4.4, poly.edge.isBridge ? 0.26 : 0.09);
      const apronMesh = new THREE.Mesh(apronGeo, curbMat);
      apronMesh.receiveShadow = true;
      root.add(apronMesh);
    }
    const rGeo = buildRoadRibbonGeometry(poly.points, poly.edge.widthM, poly.edge.isBridge ? 0.34 : 0.16);
    const mesh = new THREE.Mesh(rGeo, isExp ? expressMat : roadMat);
    mesh.receiveShadow = true;
    root.add(mesh);

    // Bridge concrete parapets
    if (poly.edge.isBridge) {
      for (let i = 0; i < poly.points.length - 1; i += 2) {
        const a = poly.points[i];
        const b = poly.points[i + 1];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const ang = Math.atan2(b[0] - a[0], b[1] - a[1]);
        const nx = -(b[1] - a[1]) / (len || 1);
        const nz = (b[0] - a[0]) / (len || 1);
        const mx = (a[0] + b[0]) * 0.5;
        const mz = (a[1] + b[1]) * 0.5;
        const my = fictionalGroundHeightAt(mx, mz) + 0.9;
        for (const side of [-1, 1]) {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, len + 0.2), railMat);
          wall.position.set(mx + nx * side * (poly.edge.widthM * 0.5 + 0.25), my, mz + nz * side * (poly.edge.widthM * 0.5 + 0.25));
          wall.rotation.y = ang;
          root.add(wall);
        }
      }
    }

    // Street lamp anchors along urban / lit corridors
    if (poly.edge.hasLamps) {
      for (let i = 1; i < poly.points.length - 1; i += 3) {
        const p = poly.points[i];
        const pNext = poly.points[i + 1];
        const tx = pNext[0] - p[0];
        const tz = pNext[1] - p[1];
        const tLen = Math.hypot(tx, tz) || 1;
        const nx = -tz / tLen;
        const nz = tx / tLen;
        const side = i % 2 === 0 ? 1 : -1;
        const lx = p[0] + nx * side * (poly.edge.widthM * 0.5 + 1.3);
        const lz = p[1] + nz * side * (poly.edge.widthM * 0.5 + 1.3);
        lampPositions.push({ x: lx, y: fictionalGroundHeightAt(lx, lz), z: lz });
      }
    }
  }

  // Instanced street poles & warm bulbs (2 draw calls for the whole 6km world!)
  if (lampPositions.length > 0) {
    const pGeo = new THREE.CylinderGeometry(0.11, 0.16, 7.2, 6);
    pGeo.translate(0, 3.6, 0);
    const poles = new THREE.InstancedMesh(pGeo, poleMat, lampPositions.length);
    const bGeo = new THREE.SphereGeometry(0.32, 8, 6);
    const bulbs = new THREE.InstancedMesh(bGeo, bulbMat, lampPositions.length);
    const m = new THREE.Matrix4();
    lampPositions.forEach((lp, idx) => {
      m.makeTranslation(lp.x, lp.y, lp.z);
      poles.setMatrixAt(idx, m);
      m.makeTranslation(lp.x, lp.y + 7.25, lp.z);
      bulbs.setMatrixAt(idx, m);
    });
    poles.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true;
    poles.computeBoundingSphere();
    bulbs.computeBoundingSphere();
    root.add(poles, bulbs);
  }

  // 4. Dramatic North & South Regional Border Highway Gates
  for (const node of FICTIONAL_ROAD_NODES) {
    if (!node.isBorderGate) continue;
    const gate = buildBorderGateGroup(node.id === 'kad-north' ? 'NORTH FRONTIER' : 'SOUTH CAPE GATE', tex);
    gate.position.set(node.x, fictionalGroundHeightAt(node.x, node.z), node.z);
    root.add(gate);
  }

  // 5. Planned Non-Overlapping Buildings (Hero Landmarks + Zoned Houses/Offices/Shops)
  const plots = getFictionalBuildingPlots();
  for (const plot of plots) {
    const grp = buildPlotMesh(plot, tex);
    const gy = fictionalGroundHeightAt(plot.x, plot.z);
    grp.position.set(plot.x, gy - 0.15, plot.z);
    grp.rotation.y = plot.rotationY;
    root.add(grp);
    plotGroups.push({ group: grp, x: plot.x, z: plot.z, isHero: plot.isHero });

    // Tight solid collision box aligned safely to plot
    const hw = plot.halfW * 0.78;
    const hd = plot.halfD * 0.78;
    buildingBoxes.push({
      minX: plot.x - hw,
      maxX: plot.x + hw,
      minZ: plot.z - hd,
      maxZ: plot.z + hd,
      cx: plot.x,
      cz: plot.z,
      halfW: hw,
      halfD: hd,
      family: plot.kind === 'hospital' ? 'hospital' : plot.kind === 'school' ? 'school' : plot.kind === 'office_tower' ? 'office' : plot.kind === 'fuel_station' ? 'fuel' : plot.kind === 'house_modern' || plot.kind === 'luxury_villa' ? 'modern_house' : plot.kind === 'house_heritage' || plot.kind === 'house_coastal' || plot.kind === 'house_hill' ? 'tiled_house' : 'commercial',
      kind: 'building',
    });
  }

  // 6. Lush Instanced Tropical Coconut Palms & Canopy Trees (strictly off roads & plots!)
  const rng = seededRng(774411);
  const palmCount = Math.round(900 * foliageDensity);
  const treeCount = Math.round(700 * foliageDensity);
  const palmMats: THREE.Matrix4[] = [];
  const palmCrownMats: THREE.Matrix4[] = [];
  const treeTrunks: THREE.Matrix4[] = [];
  const treeCrowns: THREE.Matrix4[] = [];
  const treeColors: THREE.Color[] = [];

  const isBlocked = (x: number, z: number, pad: number): boolean => {
    if (x - coastlineX(z) < 22) return true;
    if (!isPointInsideRegionBorder(x, z, -10)) return true;
    for (let i = 0; i < plots.length; i++) {
      const p = plots[i];
      if (Math.abs(x - p.x) < p.halfW + pad + 4 && Math.abs(z - p.z) < p.halfD + pad + 4) return true;
    }
    for (let e = 0; e < polylines.length; e++) {
      const poly = polylines[e];
      const minSq = (poly.edge.widthM * 0.5 + pad + 3.2) ** 2;
      const pts = poly.points;
      for (let i = 0; i < pts.length - 1; i++) {
        if (distanceToSegmentSq(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) < minSq) return true;
      }
    }
    return false;
  };

  const matTmp = new THREE.Matrix4();
  const quatTmp = new THREE.Quaternion();
  const posTmp = new THREE.Vector3();
  const sclTmp = new THREE.Vector3();
  const eulerTmp = new THREE.Euler();

  for (let tries = 0; tries < palmCount * 4 && palmMats.length < palmCount; tries++) {
    const x = -800 + rng() * 1400;
    const z = -2800 + rng() * 5600;
    const h = fictionalGroundHeightAt(x, z);
    if (h < 0.8 || h > 22) continue;
    if (isBlocked(x, z, 2.8)) continue;
    const s = 0.82 + rng() * 0.42;
    const tiltX = (rng() - 0.5) * 0.14;
    const tiltZ = (rng() - 0.5) * 0.14;
    const yaw = rng() * Math.PI * 2;
    eulerTmp.set(tiltX, yaw, tiltZ);
    quatTmp.setFromEuler(eulerTmp);
    posTmp.set(x, h - 0.1, z);
    sclTmp.set(s, s, s);
    matTmp.compose(posTmp, quatTmp, sclTmp);
    palmMats.push(matTmp.clone());

    posTmp.set(x + Math.sin(tiltZ) * -4.2 * s, h + 10.6 * s, z + Math.sin(tiltX) * 4.2 * s);
    eulerTmp.set(0, yaw, 0);
    quatTmp.setFromEuler(eulerTmp);
    matTmp.compose(posTmp, quatTmp, sclTmp);
    palmCrownMats.push(matTmp.clone());
    if (Math.hypot(x, z) < 550) treeObstacles.push({ x, z, r: 0.75 * s, kind: 'tree' });
  }

  // Curated avenue palms lining Perunila Grand Boulevard sidewalks (clear of crossroads)
  for (let bz = 290; bz >= -330; bz -= 32) {
    if (Math.abs(bz - -20) < 22) continue;
    for (const side of [-1, 1]) {
      const px = side * 11.4;
      const h = fictionalGroundHeightAt(px, bz);
      const s = 0.96 + ((Math.abs(bz) % 7) * 0.03);
      const tiltZ = side * -0.08;
      eulerTmp.set(0, bz * 0.1 + side, tiltZ);
      quatTmp.setFromEuler(eulerTmp);
      posTmp.set(px, h - 0.1, bz);
      sclTmp.set(s, s, s);
      matTmp.compose(posTmp, quatTmp, sclTmp);
      palmMats.push(matTmp.clone());

      posTmp.set(px + Math.sin(tiltZ) * -4.2 * s, h + 10.6 * s, bz);
      eulerTmp.set(0, bz * 0.1 + side, 0);
      quatTmp.setFromEuler(eulerTmp);
      matTmp.compose(posTmp, quatTmp, sclTmp);
      palmCrownMats.push(matTmp.clone());
    }
  }

  for (let tries = 0; tries < treeCount * 4 && treeTrunks.length < treeCount; tries++) {
    const x = -600 + rng() * 1680;
    const z = -2800 + rng() * 5600;
    const h = fictionalGroundHeightAt(x, z);
    if (h < 1.2 || h > 85) continue;
    if (isBlocked(x, z, 3.6)) continue;
    const s = 0.75 + rng() * 0.65;
    posTmp.set(x, h - 0.15, z);
    quatTmp.identity();
    sclTmp.set(s, s, s);
    matTmp.compose(posTmp, quatTmp, sclTmp);
    treeTrunks.push(matTmp.clone());

    posTmp.set(x, h + 5.8 * s, z);
    matTmp.compose(posTmp, quatTmp, new THREE.Vector3(s * 1.15, s * 0.9, s * 1.15));
    treeCrowns.push(matTmp.clone());
    treeColors.push(new THREE.Color().setHSL(0.28 + rng() * 0.08, 0.42 + rng() * 0.14, 0.28 + rng() * 0.12));
    if (Math.hypot(x, z) < 550) treeObstacles.push({ x, z, r: 0.9 * s, kind: 'tree' });
  }

  const palmTrunkGeo = new THREE.CylinderGeometry(0.18, 0.36, 11.2, 6);
  palmTrunkGeo.translate(0, 5.6, 0);
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x6e4e34, roughness: 0.92 });
  const palmTrunksMesh = new THREE.InstancedMesh(palmTrunkGeo, palmTrunkMat, palmMats.length);
  const palmCrownGeo = makePalmCrownGeometry();
  const palmCrownMat = new THREE.MeshStandardMaterial({ color: 0x2f7c33, roughness: 0.72, side: THREE.DoubleSide });
  const palmCrownsMesh = new THREE.InstancedMesh(palmCrownGeo, palmCrownMat, palmCrownMats.length);

  for (let i = 0; i < palmMats.length; i++) {
    palmTrunksMesh.setMatrixAt(i, palmMats[i]);
    palmCrownsMesh.setMatrixAt(i, palmCrownMats[i]);
  }
  palmTrunksMesh.instanceMatrix.needsUpdate = true;
  palmCrownsMesh.instanceMatrix.needsUpdate = true;
  palmTrunksMesh.computeBoundingSphere();
  palmCrownsMesh.computeBoundingSphere();
  root.add(palmTrunksMesh, palmCrownsMesh);

  const treeTrunkGeo = new THREE.CylinderGeometry(0.28, 0.48, 4.8, 6);
  treeTrunkGeo.translate(0, 2.4, 0);
  const treeTrunkMesh = new THREE.InstancedMesh(treeTrunkGeo, palmTrunkMat, treeTrunks.length);
  const treeCrownGeo = new THREE.IcosahedronGeometry(3.4, 0);
  const treeCrownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const treeCrownMesh = new THREE.InstancedMesh(treeCrownGeo, treeCrownMat, treeCrowns.length);

  for (let i = 0; i < treeTrunks.length; i++) {
    treeTrunkMesh.setMatrixAt(i, treeTrunks[i]);
    treeCrownMesh.setMatrixAt(i, treeCrowns[i]);
    treeCrownMesh.setColorAt(i, treeColors[i]);
  }
  treeTrunkMesh.instanceMatrix.needsUpdate = true;
  treeCrownMesh.instanceMatrix.needsUpdate = true;
  if (treeCrownMesh.instanceColor) treeCrownMesh.instanceColor.needsUpdate = true;
  treeTrunkMesh.computeBoundingSphere();
  treeCrownMesh.computeBoundingSphere();
  root.add(treeTrunkMesh, treeCrownMesh);

  // Subtle golden horizon ring for ocean/sky grounding
  return {
    root,
    waterMesh,
    buildingBoxes,
    treeObstacles,
    plots,
    updateDistanceLOD: (px: number, pz: number, viewRadius: number) => {
      const rSq = viewRadius * viewRadius;
      for (let i = 0; i < plotGroups.length; i++) {
        const pg = plotGroups[i];
        if (pg.isHero) {
          pg.group.visible = true;
          continue;
        }
        const dSq = (pg.x - px) ** 2 + (pg.z - pz) ** 2;
        pg.group.visible = dSq <= rSq;
      }
    },
    setNightFactor: (nightFactor: number) => {
      const em = 0.25 + nightFactor * 1.45;
      for (const m of lampBulbs) m.emissiveIntensity = em;
    },
    animateWater: (elapsed: number) => {
      tex.waterNormalHint.offset.x = elapsed * 0.012;
      tex.waterNormalHint.offset.y = elapsed * 0.008;
    },
    dispose: () => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
    },
  };
}
