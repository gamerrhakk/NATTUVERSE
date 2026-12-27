import * as THREE from 'three';
import { FictionalBuildingPlot } from './fictionalWorld';
import { FictionalTexturePack } from './fictionalTextures';

const PLASTER_COLORS = [0xf4ede0, 0xe8dfd0, 0xd8e4ea, 0xeee2c4, 0xdce6d9, 0xeed8cf];
const ACCENT_COLORS = [0xc85e3e, 0x2a7a62, 0x3b6c94, 0xd4a442, 0x5c7c48, 0x8f4e3d];

function makeMat(params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial(params);
}

/** Shared helper for a hipped/pitched clay tile roof */
function addTiledRoof(
  group: THREE.Group,
  w: number,
  d: number,
  height: number,
  yBase: number,
  tex: FictionalTexturePack,
  tint = 0xffffff
): void {
  const geo = new THREE.ConeGeometry(1, height, 4);
  geo.rotateY(Math.PI / 4);
  const scaleX = (w * 1.18) / Math.SQRT2;
  const scaleZ = (d * 1.18) / Math.SQRT2;
  geo.scale(scaleX, 1, scaleZ);
  const mat = makeMat({
    map: tex.roofTileMap,
    bumpMap: tex.roofTileBump,
    bumpScale: 0.08,
    color: tint,
    roughness: 0.78,
    metalness: 0.04,
  });
  const roof = new THREE.Mesh(geo, mat);
  roof.position.y = yBase + height * 0.5;
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);
}

/** Hero Landmark #1: Ilan Dev's Hillcrest Luxury Villa (multi-part tropical modern mansion) */
export function buildLuxuryVillaGroup(tex: FictionalTexturePack): THREE.Group {
  const g = new THREE.Group();

  const stoneMat = makeMat({ map: tex.villaStoneMap, roughness: 0.68, metalness: 0.05 });
  const whiteMat = makeMat({ color: 0xf7f3eb, roughness: 0.55, metalness: 0.04 });
  const teakMat = makeMat({ map: tex.teakWoodMap, roughness: 0.62, metalness: 0.06 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x8fd0df,
    roughness: 0.08,
    metalness: 0.25,
    transparent: true,
    opacity: 0.72,
    emissive: 0x3b2c12,
    emissiveIntensity: 0.45,
  });
  const poolMat = new THREE.MeshPhysicalMaterial({
    color: 0x16a8b8,
    roughness: 0.08,
    metalness: 0.15,
    emissive: 0x0a5e6b,
    emissiveIntensity: 0.35,
  });
  const goldMat = makeMat({ color: 0xe6b85c, roughness: 0.3, metalness: 0.75 });

  // Ground plinth / courtyard terrace
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(34, 0.7, 26), stoneMat);
  plinth.position.y = 0.35;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Ground floor main living wing
  const groundWing = new THREE.Mesh(new THREE.BoxGeometry(20, 4.4, 14), whiteMat);
  groundWing.position.set(-2, 2.9, -2);
  groundWing.castShadow = true;
  groundWing.receiveShadow = true;
  g.add(groundWing);

  // Double-height glass living room wall facing front courtyard & pool
  const glassWall = new THREE.Mesh(new THREE.BoxGeometry(11, 3.8, 0.35), glassMat);
  glassWall.position.set(-1.5, 2.6, 5.02);
  g.add(glassWall);

  // Cantilevered teak upper master suite
  const upperSuite = new THREE.Mesh(new THREE.BoxGeometry(23, 3.9, 13), teakMat);
  upperSuite.position.set(0.5, 7.05, -2.5);
  upperSuite.castShadow = true;
  upperSuite.receiveShadow = true;
  g.add(upperSuite);

  // Crisp white overhang slab between floors
  const midSlab = new THREE.Mesh(new THREE.BoxGeometry(25, 0.45, 16), whiteMat);
  midSlab.position.set(0.5, 5.1, -1.2);
  midSlab.castShadow = true;
  g.add(midSlab);

  // Upper glass panorama terrace & balustrade
  const upperGlass = new THREE.Mesh(new THREE.BoxGeometry(16, 2.9, 0.3), glassMat);
  upperGlass.position.set(0, 7.0, 4.02);
  g.add(upperGlass);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(24, 1.0, 0.14), glassMat);
  rail.position.set(0.5, 5.82, 6.6);
  g.add(rail);

  // Signature pitched terracotta pavilion accent on upper roof
  const topSlab = new THREE.Mesh(new THREE.BoxGeometry(25.5, 0.45, 15.2), whiteMat);
  topSlab.position.set(0.5, 9.2, -2.2);
  topSlab.castShadow = true;
  g.add(topSlab);
  addTiledRoof(g, 13, 10, 3.1, 9.4, tex);

  // Covered 2-car garage carport on the right side
  const carportRoof = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.42, 11.5), whiteMat);
  carportRoof.position.set(12.2, 4.0, 4.5);
  carportRoof.castShadow = true;
  g.add(carportRoof);
  for (const px of [8.2, 16.2]) {
    for (const pz of [-0.5, 9.5]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.6, 0.45), goldMat);
      col.position.set(px, 2.1, pz);
      col.castShadow = true;
      g.add(col);
    }
  }

  // Turquoise infinity courtyard pool + timber deck
  const poolDeck = new THREE.Mesh(new THREE.BoxGeometry(15, 0.16, 8.2), teakMat);
  poolDeck.position.set(-4.5, 0.78, 8.2);
  poolDeck.receiveShadow = true;
  g.add(poolDeck);
  const poolWater = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.18, 5.6), poolMat);
  poolWater.position.set(-4.5, 0.84, 8.2);
  g.add(poolWater);

  // Low perimeter luxury wall & entrance gate pillars
  const wallMat = makeMat({ color: 0xe6dccb, roughness: 0.7 });
  const sideWallL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.8, 25), wallMat);
  sideWallL.position.set(-16.8, 1.1, 0);
  g.add(sideWallL);
  const sideWallR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.8, 15), wallMat);
  sideWallR.position.set(16.8, 1.1, -5);
  g.add(sideWallR);

  // Crisp sign plaque at driveway pillar
  const signTex = tex.makeSignTexture('HILLCREST VILLA', 'Ilan Dev Residence & Carport', '#10241d', '#e6b85c');
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.7, 0.3), makeMat({ map: signTex, roughness: 0.4 }));
  signBoard.position.set(-9.5, 2.1, 13.0);
  g.add(signBoard);

  return g;
}

/** Hero Landmark #2: Grand Festival Arcade & Entertainment Hall (Non-Wagering Replacement for Casino) */
export function buildFestivalArcadeGroup(tex: FictionalTexturePack): THREE.Group {
  const g = new THREE.Group();

  const ivoryMat = makeMat({ color: 0xf4ece0, roughness: 0.48, metalness: 0.05 });
  const emeraldMat = makeMat({ color: 0x165e4c, roughness: 0.38, metalness: 0.25 });
  const goldMat = makeMat({ color: 0xeab84e, roughness: 0.24, metalness: 0.82 });
  const glowMat = makeMat({ color: 0xffd27a, emissive: 0xffae34, emissiveIntensity: 1.1, roughness: 0.2 });
  const tealGlowMat = makeMat({ color: 0x45e0c8, emissive: 0x18b5a0, emissiveIntensity: 0.9, roughness: 0.25 });
  const podiumMat = makeMat({ map: tex.villaStoneMap, color: 0xebe3d6, roughness: 0.52 });

  // Grand stepped plaza podium
  const podium = new THREE.Mesh(new THREE.BoxGeometry(46, 0.9, 34), podiumMat);
  podium.position.y = 0.45;
  podium.receiveShadow = true;
  g.add(podium);

  // Main curved-feeling entertainment hall block
  const hall = new THREE.Mesh(new THREE.BoxGeometry(36, 10.5, 22), ivoryMat);
  hall.position.set(0, 6.15, -2);
  hall.castShadow = true;
  hall.receiveShadow = true;
  g.add(hall);

  // Architectural illuminated pilasters across facade
  for (let i = -3; i <= 3; i++) {
    const px = i * 5.2;
    const pil = new THREE.Mesh(new THREE.BoxGeometry(1.1, 10.8, 1.3), goldMat);
    pil.position.set(px, 6.2, 9.4);
    pil.castShadow = true;
    g.add(pil);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 9.4, 0.2), glowMat);
    strip.position.set(px, 6.2, 10.1);
    g.add(strip);
  }

  // Soaring emerald-and-gold domed rotunda
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.4, 4.4, 24), emeraldMat);
  drum.position.set(0, 13.6, -2);
  drum.castShadow = true;
  g.add(drum);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.38, 12, 32), goldMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 15.8, -2);
  g.add(ring);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(8.6, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), goldMat);
  dome.position.set(0, 15.8, -2);
  dome.castShadow = true;
  g.add(dome);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.65, 5.2, 12), glowMat);
  spire.position.set(0, 26.8, -2);
  g.add(spire);

  // Flanking music-stage pavilions & glowing trim
  for (const sx of [-18.5, 18.5]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(7.2, 6.8, 14), emeraldMat);
    wing.position.set(sx, 4.3, 1);
    wing.castShadow = true;
    g.add(wing);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.35, 14.4), tealGlowMat);
    trim.position.set(sx, 7.8, 1);
    g.add(trim);
  }

  // Grand entrance canopy & marquee signage
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(20, 0.6, 8.5), emeraldMat);
  canopy.position.set(0, 4.8, 12.6);
  canopy.castShadow = true;
  g.add(canopy);
  const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.25, 8.8), glowMat);
  canopyTrim.position.set(0, 5.18, 12.6);
  g.add(canopyTrim);

  const marqueeTex = tex.makeSignTexture('FESTIVAL ARCADE', 'Music Stage · Kart Trials · Free Fun', '#0c2c24', '#ffd06b', '#fff8eb');
  const marquee = new THREE.Mesh(new THREE.BoxGeometry(16.5, 3.2, 0.5), makeMat({ map: marqueeTex, emissive: 0x3b2c12, emissiveIntensity: 0.4 }));
  marquee.position.set(0, 7.4, 10.6);
  g.add(marquee);

  return g;
}

/** Hero Landmark #3: Perunila Medical Centre (Hospital) */
export function buildHospitalGroup(tex: FictionalTexturePack): THREE.Group {
  const g = new THREE.Group();
  const wallMat = makeMat({ map: tex.windowWallMap, color: 0xf7fafb, roughness: 0.52 });
  const tealMat = makeMat({ color: 0x1b7c86, roughness: 0.42, metalness: 0.12 });
  const redCrossMat = makeMat({ color: 0xd93832, emissive: 0x450b08, emissiveIntensity: 0.35, roughness: 0.35 });
  const slabMat = makeMat({ color: 0xe6edf0, roughness: 0.6 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(38, 0.5, 24), slabMat);
  base.position.y = 0.25;
  base.receiveShadow = true;
  g.add(base);

  const main = new THREE.Mesh(new THREE.BoxGeometry(32, 16.5, 16), wallMat);
  main.position.set(0, 8.75, -1);
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  // Horizontal teal medical bands
  for (const by of [4.8, 16.9]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(33.2, 0.8, 17.0), tealMat);
    band.position.set(0, by, -1);
    g.add(band);
  }

  // Ambulance drop-off porte-cochère canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(14, 0.65, 9), tealMat);
  canopy.position.set(0, 4.7, 10.5);
  canopy.castShadow = true;
  g.add(canopy);
  for (const cx of [-6.2, 6.2]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.4, 10), slabMat);
    col.position.set(cx, 2.4, 14.2);
    g.add(col);
  }

  // Crisp geometric Red Cross emblem mounted on parapet
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.6, 0.35), redCrossMat);
  crossV.position.set(0, 14.2, 7.22);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 0.35), redCrossMat);
  crossH.position.set(0, 14.2, 7.22);
  g.add(crossV, crossH);

  const signTex = tex.makeSignTexture('MEDICAL CENTRE', '24H Emergency & Clinic', '#133a42', '#70dce3');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(13.5, 2.3, 0.35), makeMat({ map: signTex, roughness: 0.38 }));
  sign.position.set(0, 6.2, 14.5);
  g.add(sign);

  return g;
}

/** Hero Landmark #4: Nattuverse Academy (School Campus) */
export function buildSchoolGroup(tex: FictionalTexturePack): THREE.Group {
  const g = new THREE.Group();
  const creamMat = makeMat({ map: tex.windowWallMap, color: 0xf6eedc, roughness: 0.62 });
  const terracottaMat = makeMat({ color: 0xb84c30, roughness: 0.7 });
  const turfMat = makeMat({ color: 0x3f8244, roughness: 0.92 });
  const poleMat = makeMat({ color: 0xd4dbe0, metalness: 0.8, roughness: 0.25 });

  // Courtyard green field
  const lawn = new THREE.Mesh(new THREE.BoxGeometry(42, 0.35, 30), turfMat);
  lawn.position.y = 0.18;
  lawn.receiveShadow = true;
  g.add(lawn);

  // Main academic wing + pitched terracotta roof
  const mainWing = new THREE.Mesh(new THREE.BoxGeometry(32, 8.2, 11), creamMat);
  mainWing.position.set(0, 4.4, -7.5);
  mainWing.castShadow = true;
  mainWing.receiveShadow = true;
  g.add(mainWing);
  addTiledRoof(g, 32, 11, 3.6, 8.5, tex);

  // Two side wings framing courtyard
  for (const sx of [-12.5, 12.5]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(7, 5.4, 14), creamMat);
    wing.position.set(sx, 3.0, 2);
    wing.castShadow = true;
    g.add(wing);
    addTiledRoof(g, 7, 14, 2.2, 5.7, tex);
  }

  // Flagpole in courtyard
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 10, 8), poleMat);
  pole.position.set(0, 5.2, 5.5);
  g.add(pole);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 0.06), makeMat({ color: 0xe6b85c, roughness: 0.6 }));
  flag.position.set(1.2, 9.4, 5.5);
  g.add(flag);

  // School gate arch & crisp signboard
  for (const px of [-5.5, 5.5]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.0, 1.1), terracottaMat);
    pillar.position.set(px, 2.1, 14.5);
    g.add(pillar);
  }
  const signTex = tex.makeSignTexture('NATTUVERSE ACADEMY', 'Public School & Sports Ground', '#421e14', '#f2cf7e');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(12, 2.1, 0.35), makeMat({ map: signTex, roughness: 0.42 }));
  sign.position.set(0, 4.4, 14.5);
  g.add(sign);

  return g;
}

/** Multi-storey glass commercial Office Tower */
export function buildOfficeTowerGroup(plot: FictionalBuildingPlot, tex: FictionalTexturePack): THREE.Group {
  const g = new THREE.Group();
  const w = Math.max(12, plot.halfW * 1.75);
  const d = Math.max(11, plot.halfD * 1.65);
  const h = Math.max(14, plot.floors * 3.8);

  const glassMat = new THREE.MeshPhysicalMaterial({
    map: tex.officeGlassMap,
    emissiveMap: tex.officeGlassEmissive,
    emissive: 0xffffff,
    emissiveIntensity: 0.35,
    roughness: 0.16,
    metalness: 0.55,
  });
  const concreteMat = makeMat({
    color: plot.isHero ? 0xdfe5ea : [0xd9e0e5, 0xe8e2d5, 0xcad6dc][plot.colorIndex % 3],
    roughness: 0.6,
    metalness: 0.08,
  });
  const podiumMat = makeMat({ color: 0x26343d, roughness: 0.5, metalness: 0.25 });

  // Ground lobby podium
  const podium = new THREE.Mesh(new THREE.BoxGeometry(w * 1.06, 4.2, d * 1.06), podiumMat);
  podium.position.y = 2.1;
  podium.castShadow = true;
  podium.receiveShadow = true;
  g.add(podium);

  // Main tower shaft
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassMat);
  shaft.position.y = 4.2 + h * 0.5;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  // Crown parapet & mechanical penthouse
  const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 1.03, 1.3, d * 1.03), concreteMat);
  crown.position.y = 4.2 + h + 0.65;
  g.add(crown);

  const mech = new THREE.Mesh(new THREE.BoxGeometry(w * 0.48, 2.8, d * 0.44), concreteMat);
  mech.position.y = 4.2 + h + 2.6;
  g.add(mech);

  if (plot.isHero) {
    const signTex = tex.makeSignTexture('SKYLINE TOWERS', 'Perunila Business District', '#10212b', '#7ad2f0');
    const sign = new THREE.Mesh(new THREE.BoxGeometry(12, 2.2, 0.35), makeMat({ map: signTex, roughness: 0.35 }));
    sign.position.set(0, 5.2, d * 0.55);
    g.add(sign);
  }
  return g;
}

/** Zoned Residential Houses (modern, heritage tiled, coastal, hill estate) */
export function buildHouseGroup(plot: FictionalBuildingPlot, tex: FictionalTexturePack): THREE.Group {
  const g = new THREE.Group();
  const w = Math.max(8.5, plot.halfW * 1.45);
  const d = Math.max(7.5, plot.halfD * 1.35);
  const wallTint = PLASTER_COLORS[plot.colorIndex % PLASTER_COLORS.length];
  const accentTint = ACCENT_COLORS[plot.colorIndex % ACCENT_COLORS.length];
  const wallMat = makeMat({
    map: tex.windowWallMap,
    emissiveMap: tex.windowWallEmissive,
    emissive: 0xffffff,
    emissiveIntensity: 0.25,
    color: wallTint,
    roughness: 0.72,
  });
  const trimMat = makeMat({ color: accentTint, roughness: 0.62 });
  const floorH = plot.floors === 3 ? 9.6 : plot.floors === 2 ? 6.6 : 3.6;

  // Low plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.45, d + 1.2), trimMat);
  plinth.position.y = 0.22;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Main body
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, floorH, d), wallMat);
  body.position.y = 0.45 + floorH * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Front sit-out veranda porch
  const porch = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 0.26, 2.2), trimMat);
  porch.position.set(0, 3.25, d * 0.5 + 1.0);
  g.add(porch);
  for (const px of [-w * 0.24, w * 0.24]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.9, 8), makeMat({ color: 0xf4ece0, roughness: 0.6 }));
    col.position.set(px, 1.8, d * 0.5 + 1.85);
    g.add(col);
  }

  // Distinct roof per architectural family
  if (plot.kind === 'house_modern') {
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.75, d + 0.7), trimMat);
    parapet.position.y = 0.45 + floorH + 0.37;
    g.add(parapet);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.25, 10), makeMat({ color: 0x262d33, roughness: 0.55 }));
    tank.position.set(-w * 0.25, 0.45 + floorH + 1.35, -d * 0.2);
    g.add(tank);
  } else {
    const roofTint = plot.kind === 'house_coastal' ? 0xd9a082 : plot.kind === 'house_hill' ? 0xa34532 : 0xffffff;
    addTiledRoof(g, w, d, plot.floors >= 2 ? 2.8 : 2.5, 0.45 + floorH, tex, roofTint);
  }

  return g;
}

/** Shops, bakeries, tea stalls, workshops, fuel stations & market halls */
export function buildUtilityOrShopGroup(plot: FictionalBuildingPlot, tex: FictionalTexturePack): THREE.Group {
  const g = new THREE.Group();
  const w = Math.max(8, plot.halfW * 1.55);
  const d = Math.max(6.5, plot.halfD * 1.4);

  if (plot.kind === 'fuel_station') {
    const canopyMat = makeMat({ color: 0x166953, roughness: 0.36, metalness: 0.25 });
    const whiteMat = makeMat({ color: 0xf4f2ed, roughness: 0.55 });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(18, 0.95, 11), canopyMat);
    canopy.position.set(0, 5.4, 0);
    canopy.castShadow = true;
    g.add(canopy);
    for (const cx of [-6.2, 6.2]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.1, 0.9), whiteMat);
      pillar.position.set(cx, 2.55, 0);
      g.add(pillar);
      const pump = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.75), makeMat({ color: 0xd84f36, roughness: 0.4 }));
      pump.position.set(cx, 1.0, 2.8);
      g.add(pump);
    }
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(8, 3.8, 5), whiteMat);
    kiosk.position.set(0, 1.9, -6.2);
    g.add(kiosk);
    const signTex = tex.makeSignTexture('HIGHWAY FUEL & EV', '24H Rapid Charge', '#0f362c', '#f4c75c');
    const sign = new THREE.Mesh(new THREE.BoxGeometry(12, 1.6, 0.25), makeMat({ map: signTex }));
    sign.position.set(0, 5.5, 5.65);
    g.add(sign);
    return g;
  }

  const labelMap: Record<string, [string, string, string]> = {
    workshop: ['ILAN AUTO WORKS', 'Garage · Tuning · Service', '#1e2c33'],
    market_hall: [plot.name.slice(0, 20), 'Community Market Square', '#3a261c'],
    bakery: ['KADAL BAKERY', 'Fresh Bread & Cool Bar', '#4a2416'],
    tea_stall: ['VAYAL TEA CORNER', 'Tea · Snacks · Rest', '#193524'],
    shop: ['NATTU MART', 'Provisions & Essentials', '#1d2f3c'],
  };
  const [title, sub, bg] = labelMap[plot.kind] ?? ['TOWN SHOP', 'Open Daily', '#1e2d28'];
  const h = plot.kind === 'workshop' ? 6.2 : plot.kind === 'market_hall' ? 6.8 : plot.floors * 3.8;
  const wallMat = makeMat({
    map: tex.windowWallMap,
    color: PLASTER_COLORS[plot.colorIndex % PLASTER_COLORS.length],
    roughness: 0.72,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Front awning
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.96, 0.28, 2.6),
    makeMat({ color: ACCENT_COLORS[plot.colorIndex % ACCENT_COLORS.length], roughness: 0.65 })
  );
  awning.position.set(0, 3.25, d * 0.5 + 1.1);
  g.add(awning);

  if (plot.kind === 'market_hall' || plot.kind === 'tea_stall') {
    addTiledRoof(g, w, d, 2.6, h, tex);
  }

  const signTex = tex.makeSignTexture(title, sub, bg, '#e8bc5c');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(Math.min(w * 0.9, 10.5), 1.9, 0.26), makeMat({ map: signTex }));
  sign.position.set(0, Math.min(h - 1.1, 4.3), d * 0.5 + 0.16);
  g.add(sign);

  return g;
}

/** Dramatic arched Border Gate at North & South frontier highway edges */
export function buildBorderGateGroup(title: string, tex: FictionalTexturePack): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = makeMat({ map: tex.villaStoneMap, roughness: 0.65 });
  const goldMat = makeMat({ color: 0xe6b85c, metalness: 0.78, roughness: 0.28 });

  for (const px of [-9.5, 9.5]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(2.4, 9.8, 2.6), stoneMat);
    col.position.set(px, 4.9, 0);
    col.castShadow = true;
    g.add(col);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(22.5, 2.6, 2.8), makeMat({ color: 0x102820, roughness: 0.5 }));
  beam.position.set(0, 10.2, 0);
  beam.castShadow = true;
  g.add(beam);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(23.0, 0.4, 3.0), goldMat);
  trim.position.set(0, 11.7, 0);
  g.add(trim);

  const signTex = tex.makeSignTexture(title, 'NATTUVERSE REGION BORDER', '#0e2820', '#e6b85c');
  const signF = new THREE.Mesh(new THREE.BoxGeometry(16.5, 2.0, 0.25), makeMat({ map: signTex }));
  signF.position.set(0, 10.2, 1.5);
  const signB = signF.clone();
  signB.position.z = -1.5;
  signB.rotation.y = Math.PI;
  g.add(signF, signB);

  return g;
}

export function buildPlotMesh(plot: FictionalBuildingPlot, tex: FictionalTexturePack): THREE.Group {
  switch (plot.kind) {
    case 'luxury_villa':
      return buildLuxuryVillaGroup(tex);
    case 'festival_arcade':
      return buildFestivalArcadeGroup(tex);
    case 'hospital':
      return buildHospitalGroup(tex);
    case 'school':
      return buildSchoolGroup(tex);
    case 'office_tower':
      return buildOfficeTowerGroup(plot, tex);
    case 'house_modern':
    case 'house_heritage':
    case 'house_coastal':
    case 'house_hill':
      return buildHouseGroup(plot, tex);
    default:
      return buildUtilityOrShopGroup(plot, tex);
  }
}
