import * as THREE from 'three';
import { BiomeId } from '../data/gazetteer';
import { BuildingExclusionBox, groundHeightAt, isClearForProp } from './coordinates';

export interface BiomeLandmarksRig {
  group: THREE.Group;
  setBiome: (biome: BiomeId) => void;
  update: (elapsed: number) => void;
}

export function buildBiomeLandmarkSets(exclusionBoxes: BuildingExclusionBox[]): BiomeLandmarksRig {
  const group = new THREE.Group();
  const biomeGroups = new Map<BiomeId, THREE.Group>();
  const rotatingBeams: THREE.Object3D[] = [];
  const driftingMists: { mesh: THREE.Mesh; baseX: number; phase: number }[] = [];

  const register = (id: BiomeId): THREE.Group => {
    const g = new THREE.Group();
    g.visible = false;
    biomeGroups.set(id, g);
    group.add(g);
    return g;
  };

  // =========================================================================
  // 1. COASTAL (Fort Kochi / Kannur / Kollam / Kovalam / Kozhikode Beach)
  // Iconic red-white striped Lighthouse + glowing rotating beam + beach parasols
  // =========================================================================
  const coastalG = register('coastal');
  const lh = new THREE.Group();
  lh.position.set(-100, groundHeightAt(-100, -56), -56);
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc9352b, roughness: 0.55 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.58 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x242a30, metalness: 0.65, roughness: 0.35 });
  const lampBeamMat = new THREE.MeshBasicMaterial({
    color: 0xfff3c4,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // 7 red/white banded tapered lighthouse tower
  for (let i = 0; i < 6; i++) {
    const rBot = 2.6 - i * 0.24;
    const rTop = 2.6 - (i + 1) * 0.24;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, 3.4, 16),
      i % 2 === 0 ? whiteMat : redMat
    );
    band.position.y = 1.7 + i * 3.4;
    band.castShadow = true;
    lh.add(band);
  }
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.55, 0.45, 16), darkMetal);
  gallery.position.y = 20.6;
  lh.add(gallery);
  const lanternGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.05, 2.0, 12),
    new THREE.MeshStandardMaterial({ color: 0xfff6d2, emissive: 0xffe296, emissiveIntensity: 2.2 })
  );
  lanternGlass.position.y = 21.8;
  lh.add(lanternGlass);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.18, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), redMat);
  dome.position.y = 22.8;
  lh.add(dome);
  const beamPivot = new THREE.Group();
  beamPivot.position.set(0, 21.8, 0);
  const beamCone = new THREE.Mesh(new THREE.ConeGeometry(4.5, 28, 12, 1, true), lampBeamMat);
  beamCone.rotation.z = Math.PI / 2;
  beamCone.position.x = 14;
  beamPivot.add(beamCone);
  lh.add(beamPivot);
  rotatingBeams.push(beamPivot);
  coastalG.add(lh);

  // Colorful beach umbrellas lining Fort Kochi / drive-in shoreline shelf
  const umbColors = [0xd94832, 0x1b7a8c, 0xf4b41a, 0x26855b];
  for (let i = 0; i < 6; i++) {
    const ux = -119;
    const uz = -26 + i * 16;
    const uy = groundHeightAt(ux, uz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6), whiteMat);
    pole.position.set(ux, uy + 1.25, uz);
    coastalG.add(pole);
    const top = new THREE.Mesh(
      new THREE.ConeGeometry(1.6, 0.65, 8),
      new THREE.MeshStandardMaterial({ color: umbColors[i % umbColors.length], roughness: 0.6, side: THREE.DoubleSide })
    );
    top.position.set(ux, uy + 2.45, uz);
    coastalG.add(top);
  }

  // =========================================================================
  // 2. BACKWATER (Alappuzha / Kuttanad / Kumarakom / Munroe)
  // Shimmering paddy water mirrors, bund stakes & lotus lily clusters!
  // =========================================================================
  const backwaterG = register('backwater');
  const paddyWaterMat = new THREE.MeshStandardMaterial({
    color: 0x24827d,
    roughness: 0.14,
    metalness: 0.3,
    transparent: true,
    opacity: 0.85,
  });
  const paddyPlots: [number, number, number, number][] = [
    [-64, 72, 26, 22],
    [16, 56, 20, 14],
    [104, 58, 22, 18],
    [-64, -46, 22, 18],
  ];
  for (const [px, pz, pw, pd] of paddyPlots) {
    const py = groundHeightAt(px, pz) + 0.08;
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), paddyWaterMat);
    mirror.rotation.x = -Math.PI / 2;
    mirror.position.set(px, py, pz);
    backwaterG.add(mirror);
    const lotusMat = new THREE.MeshStandardMaterial({ color: 0xf085a8, roughness: 0.5 });
    const padMat = new THREE.MeshStandardMaterial({ color: 0x2f7d45, roughness: 0.72 });
    for (let k = 0; k < 5; k++) {
      const lx = px + (k - 2) * 3.4;
      const lz = pz + ((k % 2) - 0.5) * 4.5;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.06, 8), padMat);
      pad.position.set(lx, py + 0.05, lz);
      backwaterG.add(pad);
      if (k % 2 === 0) {
        const flower = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 5), lotusMat);
        flower.position.set(lx, py + 0.16, lz);
        backwaterG.add(flower);
      }
    }
  }
  // Wooden Chinese-stake jetty poles flanking backwater canals
  const woodStakeMat = new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.9 });
  for (let i = 0; i < 12; i++) {
    const sx = -8 + i * 11;
    const sz = 66 + Math.sin(sx * 0.028) * 6;
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.2, 6), woodStakeMat);
    stake.position.set(sx, 0.25, sz);
    backwaterG.add(stake);
  }

  // =========================================================================
  // 3. HIGHLAND GHAT (Munnar / Wayanad / Idukki / Ponmudi / Vagamon)
  // Tall misty Silver-Oak & Hill Pine groves + Tea-Estate Timber Arch + Mist layers!
  // =========================================================================
  const highlandG = register('highland_ghat');
  const pineTrunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3828, roughness: 0.92 });
  const pineLeafMat = new THREE.MeshStandardMaterial({ color: 0x235238, roughness: 0.85 });
  const pineLeafMat2 = new THREE.MeshStandardMaterial({ color: 0x2f6944, roughness: 0.82 });
  const pineSpots: [number, number, number][] = [
    [-68, -22, 1.2], [-54, -36, 1.4], [-22, -40, 1.15], [32, -26, 1.3],
    [48, -42, 1.45], [-86, 40, 1.2], [-66, 74, 1.35], [16, 62, 1.25],
    [98, -24, 1.4], [116, -24, 1.25], [134, -18, 1.35], [64, 48, 1.2],
    [138, 64, 1.35], [-88, -32, 1.3], [30, -68, 1.5], [18, -82, 1.35],
    [-20, -76, 1.4], [104, 42, 1.15],
  ];
  for (let i = 0; i < pineSpots.length; i++) {
    const [px, pz, s] = pineSpots[i];
    if (!isClearForProp(px, pz, 4.2, exclusionBoxes, 3.2)) continue;
    const py = groundHeightAt(px, pz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.3 * s, 4.2 * s, 6), pineTrunkMat);
    trunk.position.set(px, py + 2.1 * s, pz);
    highlandG.add(trunk);
    for (let layer = 0; layer < 3; layer++) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry((2.4 - layer * 0.52) * s, (4.2 - layer * 0.4) * s, 7),
        layer % 2 === 0 ? pineLeafMat : pineLeafMat2
      );
      cone.position.set(px, py + (4.2 + layer * 2.1) * s, pz);
      cone.castShadow = true;
      highlandG.add(cone);
    }
  }
  // Floating highland hill mist wisps
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0xe6f2ee,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 6; i++) {
    const mist = new THREE.Mesh(new THREE.PlaneGeometry(42, 9), mistMat);
    const mx = -40 + i * 34;
    const mz = -32 - (i % 2) * 32;
    mist.position.set(mx, groundHeightAt(mx, mz) + 7.5, mz);
    highlandG.add(mist);
    driftingMists.push({ mesh: mist, baseX: mx, phase: i * 1.3 });
  }

  // =========================================================================
  // 4. MALABAR HERITAGE (Kozhikode / Kuttichira / Thrissur / East Fort)
  // Brass Kalvilakku festival lamps & ornate red-gold laterite temple pillars
  // =========================================================================
  const heritageG = register('malabar_heritage');
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a838, metalness: 0.78, roughness: 0.26 });
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xffefc2,
    emissive: 0xff9b28,
    emissiveIntensity: 2.2,
  });
  const lateriteMat = new THREE.MeshStandardMaterial({ color: 0x8f432c, roughness: 0.88 });
  const lampXs = [-62, -48, -2, 34, 52, 94];
  for (const lx of lampXs) {
    for (const lz of [2.5, 17.6]) {
      const ly = groundHeightAt(lx, lz);
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.85, 0.82), lateriteMat);
      ped.position.set(lx, ly + 0.42, lz);
      heritageG.add(ped);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.24, 2.0, 10), brassMat);
      shaft.position.set(lx, ly + 1.85, lz);
      heritageG.add(shaft);
      for (const tierY of [1.75, 2.35, 2.85]) {
        const bowl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42 - (tierY - 1.75) * 0.14, 0.16, 0.16, 10),
          brassMat
        );
        bowl.position.set(lx, ly + tierY, lz);
        heritageG.add(bowl);
      }
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), flameMat);
      flame.position.set(lx, ly + 3.05, lz);
      heritageG.add(flame);
    }
  }

  // =========================================================================
  // 5. PALAKKAD PLAIN (Golden Paddy & Towering Palmyra Palms!)
  // =========================================================================
  const palakkadG = register('palakkad_plain');
  const palmyraTrunk = new THREE.MeshStandardMaterial({ color: 0x3b302a, roughness: 0.94 });
  const palmyraFan = new THREE.MeshStandardMaterial({ color: 0x3f6e33, roughness: 0.78 });
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xd4ad48, roughness: 0.96 });
  const palSpots: [number, number][] = [
    [-70, -18], [-48, -32], [18, -32], [44, -28], [-82, 62], [-62, 68],
    [18, 60], [108, 46], [104, -26], [136, 36],
  ];
  for (const [px, pz] of palSpots) {
    if (!isClearForProp(px, pz, 4.4, exclusionBoxes, 3.4)) continue;
    const py = groundHeightAt(px, pz);
    const h = 11.5;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, h, 7), palmyraTrunk);
    trunk.position.set(px, py + h * 0.5, pz);
    palakkadG.add(trunk);
    // Iconic rounded spiky Palmyra fan crown
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 0), palmyraFan);
    crown.position.set(px, py + h, pz);
    crown.scale.set(1.1, 0.85, 1.1);
    palakkadG.add(crown);
    // Golden harvested haystack next to plains
    const hay = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.8, 1.8, 10), hayMat);
    hay.position.set(px + 3.4, groundHeightAt(px + 3.4, pz) + 0.9, pz);
    palakkadG.add(hay);
  }

  // =========================================================================
  // 6. MIDLAND URBAN (Ernakulam / Kakkanad / Thampanoor / Technopark)
  // Sleek modern glass/concrete high-rise towers framing the outer skyline!
  // =========================================================================
  const urbanG = register('midland_urban');
  const glassTowerMat = new THREE.MeshPhysicalMaterial({
    color: 0x264861,
    roughness: 0.16,
    metalness: 0.65,
    clearcoat: 0.8,
  });
  const concreteTowerMat = new THREE.MeshStandardMaterial({ color: 0xd8dde0, roughness: 0.72 });
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0xdcf0ff,
    emissive: 0x8cc7f0,
    emissiveIntensity: 0.55,
  });
  const towers: [number, number, number, number, number][] = [
    [-76, -54, 16, 26, 12],
    [-52, -78, 14, 34, 12],
    [16, -68, 18, 30, 13],
    [42, -82, 16, 24, 14],
    [146, -12, 14, 28, 12],
    [148, 80, 14, 22, 12],
    [-20, 132, 18, 25, 12],
    [60, 132, 16, 22, 12],
  ];
  for (let i = 0; i < towers.length; i++) {
    const [tx, tz, tw, th, td] = towers[i];
    const ty = groundHeightAt(tx, tz);
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(tw, th, td),
      i % 2 === 0 ? glassTowerMat : concreteTowerMat
    );
    tower.position.set(tx, ty + th * 0.5, tz);
    tower.castShadow = true;
    urbanG.add(tower);
    for (let fl = 5; fl < th - 2; fl += 4.2) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.16, 1.15, td + 0.16), winGlowMat);
      strip.position.set(tx, ty + fl, tz);
      urbanG.add(strip);
    }
  }

  // =========================================================================
  // 7. FOREST WATERFALL (Athirappilly / Silent Valley / Gavi / Thenmala)
  // Lush deep emerald rainforest giants + drifting waterfall mist curtains
  // =========================================================================
  const forestG = register('forest_waterfall');
  const rainCanopy1 = new THREE.MeshStandardMaterial({ color: 0x1e5c34, roughness: 0.85 });
  const rainCanopy2 = new THREE.MeshStandardMaterial({ color: 0x2a703a, roughness: 0.82 });
  const rainTrunk = new THREE.MeshStandardMaterial({ color: 0x423022, roughness: 0.94 });
  const giantSpots: [number, number, number][] = [
    [-72, -26, 1.4], [-54, -44, 1.5], [-16, -48, 1.5], [22, -46, 1.4],
    [48, -50, 1.35], [-88, 38, 1.35], [-66, 76, 1.45], [14, 62, 1.3],
    [102, 48, 1.4], [116, -30, 1.45], [96, -24, 1.35], [-34, -84, 1.5],
  ];
  for (let i = 0; i < giantSpots.length; i++) {
    const [fx, fz, s] = giantSpots[i];
    if (!isClearForProp(fx, fz, 4.6, exclusionBoxes, 3.6)) continue;
    const fy = groundHeightAt(fx, fz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * s, 0.48 * s, 6.2 * s, 7), rainTrunk);
    trunk.position.set(fx, fy + 3.1 * s, fz);
    forestG.add(trunk);
    const crown = new THREE.Mesh(
      new THREE.DodecahedronGeometry(3.5 * s, 1),
      i % 2 === 0 ? rainCanopy1 : rainCanopy2
    );
    crown.scale.set(1.25, 0.72, 1.25);
    crown.position.set(fx, fy + 6.8 * s, fz);
    forestG.add(crown);
  }
  const wfMistMat = new THREE.MeshBasicMaterial({
    color: 0xdcf7f5,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 4; i++) {
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(34, 8), wfMistMat);
    const mx = -48 + i * 28;
    const mz = -18 - (i % 2) * 30;
    wm.position.set(mx, groundHeightAt(mx, mz) + 5.0, mz);
    forestG.add(wm);
    driftingMists.push({ mesh: wm, baseX: mx, phase: i * 1.9 });
  }

  return {
    group,
    setBiome: (biome: BiomeId) => {
      biomeGroups.forEach((g, id) => {
        g.visible = id === biome;
      });
    },
    update: (elapsed: number) => {
      for (const b of rotatingBeams) {
        b.rotation.y = elapsed * 0.65;
      }
      for (const m of driftingMists) {
        m.mesh.position.x = m.baseX + Math.sin(elapsed * 0.25 + m.phase) * 8;
      }
    },
  };
}
