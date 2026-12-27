import * as THREE from 'three';
import { ProceduralTexturePack } from './textures';
import { createRng, groundHeightAt } from './coordinates';

export type HouseStyle =
  | 'traditional_tile'
  | 'nalukettu'
  | 'modern_flat'
  | 'villa'
  | 'modern_3f'
  | 'arcade'
  | 'coastal'
  | 'hillside';

export interface NightEmissiveRegistry {
  lampMaterials: THREE.MeshStandardMaterial[];
  windowMaterials: THREE.MeshStandardMaterial[];
}

function addAcOutdoorUnit(parent: THREE.Group, x: number, y: number, z: number, rotY = 0): void {
  const unit = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.56, 0.34),
    new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 0.45, metalness: 0.15 })
  );
  unit.add(body);
  const fan = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.04, 12),
    new THREE.MeshStandardMaterial({ color: 0x262a2e, roughness: 0.7 })
  );
  fan.rotation.x = Math.PI / 2;
  fan.position.set(-0.14, 0, 0.17);
  unit.add(fan);
  const pipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.65, 6),
    new THREE.MeshStandardMaterial({ color: 0x6f757a, roughness: 0.5 })
  );
  pipe.position.set(0.32, -0.35, -0.05);
  unit.add(pipe);
  unit.position.set(x, y, z);
  unit.rotation.y = rotY;
  parent.add(unit);
}

function addSintexTankAndPipe(parent: THREE.Group, x: number, roofY: number, z: number, wallDropZ: number, dark: boolean): void {
  const ped = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 0.55, 1.35),
    new THREE.MeshStandardMaterial({ color: 0x828485, roughness: 0.88 })
  );
  ped.position.set(x, roofY + 0.275, z);
  parent.add(ped);

  const tankMat = new THREE.MeshStandardMaterial({ color: dark ? 0x1c2126 : 0xe4e8ea, roughness: 0.48, metalness: 0.08 });
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.3, 14), tankMat);
  tank.position.set(x, roofY + 1.2, z);
  parent.add(tank);
  // Subtle horizontal structural ribs
  for (const ry of [-0.32, 0.02, 0.34]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.59, 0.03, 6, 14), tankMat);
    rib.rotation.x = Math.PI / 2;
    rib.position.set(x, roofY + 1.2 + ry, z);
    parent.add(rib);
  }
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.16, 12), tankMat);
  lid.position.set(x, roofY + 1.92, z);
  parent.add(lid);

  // Exterior grey PVC downpipe along back edge
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x6f7780, roughness: 0.45 });
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, roofY, 6), pipeMat);
  pipe.position.set(x, roofY * 0.5, wallDropZ);
  parent.add(pipe);
}

export function createKeralaHouse(
  style: HouseStyle,
  seed: number,
  tex: ProceduralTexturePack,
  nightRegistry: NightEmissiveRegistry
): THREE.Group {
  const rng = createRng(seed);
  const g = new THREE.Group();

  const plasterPalettes = [0xf2ece0, 0xede5d4, 0xe8e2d6, 0xdfe7e3, 0xe4dbd2, 0xeaeef0];
  const coastalPalettes = [0x82b8b6, 0xe8c96b, 0xdf9e92, 0x99c2a6, 0xf2ece0];
  const wallHex =
    style === 'coastal'
      ? coastalPalettes[Math.floor(rng() * coastalPalettes.length)]
      : plasterPalettes[Math.floor(rng() * plasterPalettes.length)];

  const wallMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.82, metalness: 0.02 });
  const darkPlasterMat = new THREE.MeshStandardMaterial({ color: 0x4b535c, roughness: 0.78, metalness: 0.06 });
  const accentCreamMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.76, metalness: 0.02 });
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x6c655e, roughness: 0.92, metalness: 0.04 });
  const roofTileMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.tileRoofMap,
    bumpMap: tex.tileRoofBump,
    bumpScale: 0.09,
    roughness: 0.76,
    metalness: 0.04,
  });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x8d9094, roughness: 0.82, metalness: 0.05 });
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x5d3620, roughness: 0.56, metalness: 0.08 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xc2cbd2, metalness: 0.82, roughness: 0.25 });
  const railGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x9bc4d4,
    transparent: true,
    opacity: 0.44,
    roughness: 0.12,
    metalness: 0.2,
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.windowMap,
    emissive: 0xffc773,
    emissiveMap: tex.windowMap,
    emissiveIntensity: 0.0,
    roughness: 0.18,
    metalness: 0.35,
  });
  nightRegistry.windowMaterials.push(winMat);
  const lampGlobeMat = new THREE.MeshStandardMaterial({
    color: 0xfff4d6,
    emissive: 0xffcb70,
    emissiveIntensity: 0.15,
    roughness: 0.2,
  });
  nightRegistry.lampMaterials.push(lampGlobeMat);

  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0xf0eadf, roughness: 0.72, metalness: 0.04 });
  const lateriteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.lateriteMap,
    roughness: 0.9,
    metalness: 0.02,
  });
  const interlockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.interlockMap,
    roughness: 0.88,
    metalness: 0.02,
  });

  // Grounding plinth / deep skirt for hilly terrain
  const plinthH = style === 'hillside' ? 2.6 : 0.6;
  const plinthY = style === 'hillside' ? -1.0 : plinthH * 0.5;

  if (style === 'traditional_tile' || style === 'coastal' || style === 'hillside') {
    const w = 8.6 + rng() * 1.8;
    const d = 7.0 + rng() * 1.2;
    const h = 3.25;

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.7, plinthH, d + 2.0),
      style === 'hillside' ? lateriteMat : plinthMat
    );
    plinth.position.set(0, plinthY, 0.5);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    g.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    body.position.set(0, 0.55 + h * 0.5, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Pitched hip Mangalore tile roof with deep eaves + white ridge cap
    const roofGeo = new THREE.ConeGeometry(Math.max(w, d) * 0.79, 2.85, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, roofTileMat);
    roof.scale.set(1.08, 1, d / w + 0.28);
    roof.position.set(0, 0.55 + h + 1.32, 0.2);
    roof.castShadow = true;
    g.add(roof);

    const ridge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.54, 0.16, 0.24), ridgeMat);
    ridge.position.set(0, 0.55 + h + 2.68, 0.2);
    g.add(ridge);

    // Poomukham veranda with turned teak pillars & slanted Charupadi rail
    const porchFloor = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 0.22, 1.9), plinthMat);
    porchFloor.position.set(0, 0.62, d * 0.5 + 0.9);
    g.add(porchFloor);
    for (const px of [-w * 0.35, -w * 0.13, w * 0.13, w * 0.35]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.7, 10), teakMat);
      col.position.set(px, 1.95, d * 0.5 + 1.58);
      g.add(col);
    }
    for (const side of [-1, 1]) {
      const charupadi = new THREE.Mesh(new THREE.BoxGeometry(w * 0.23, 0.58, 0.14), teakMat);
      charupadi.position.set(side * (w * 0.24), 1.02, d * 0.5 + 1.62);
      charupadi.rotation.x = side * 0.18;
      g.add(charupadi);
    }
    const porchEave = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.18, 2.35), roofTileMat);
    porchEave.position.set(0, 3.35, d * 0.5 + 0.95);
    porchEave.rotation.x = 0.24;
    g.add(porchEave);

    // Carved teak double entrance door + detailed mullioned windows + Chajja sunshades
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.2, 0.14), teakMat);
    door.position.set(0, 1.68, d * 0.5 + 0.04);
    g.add(door);
    for (const wx of [-w * 0.28, w * 0.28]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.2, 0.14), winMat);
      win.position.set(wx, 2.15, d * 0.5 + 0.04);
      g.add(win);
      const chajja = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 0.42), accentCreamMat);
      chajja.position.set(wx, 2.82, d * 0.5 + 0.16);
      g.add(chajja);
    }
  } else if (style === 'nalukettu') {
    // Grand 2-tier Kerala Courtyard Heritage Nalukettu
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.72, 11.8), plinthMat);
    plinth.position.y = 0.36;
    plinth.receiveShadow = true;
    g.add(plinth);

    const wingSpecs = [
      { w: 12.6, d: 3.2, x: 0, z: 3.7 },
      { w: 12.6, d: 3.2, x: 0, z: -3.7 },
      { w: 3.2, d: 4.6, x: -4.7, z: 0 },
      { w: 3.2, d: 4.6, x: 4.7, z: 0 },
    ];
    for (const ws of wingSpecs) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(ws.w, 3.3, ws.d), wallMat);
      wall.position.set(ws.x, 2.35, ws.z);
      wall.castShadow = true;
      wall.receiveShadow = true;
      g.add(wall);

      const roofGeo = new THREE.ConeGeometry(Math.max(ws.w, ws.d) * 0.78, 2.55, 4);
      roofGeo.rotateY(Math.PI / 4);
      const roof = new THREE.Mesh(roofGeo, roofTileMat);
      roof.scale.set(ws.w / Math.max(ws.w, ws.d) + 0.24, 1, ws.d / Math.max(ws.w, ws.d) + 0.3);
      roof.position.set(ws.x, 5.15, ws.z);
      roof.castShadow = true;
      g.add(roof);
    }
    // Windows across front wing
    for (const wx of [-4.2, -2.1, 2.1, 4.2]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.25, 0.14), winMat);
      win.position.set(wx, 2.45, 5.32);
      g.add(win);
    }
    // Carved teak entry porch
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.4, 0.18), teakMat);
    door.position.set(0, 1.9, 5.32);
    g.add(door);
    for (const px of [-2.0, -0.95, 0.95, 2.0]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 2.9, 10), teakMat);
      col.position.set(px, 2.1, 5.85);
      g.add(col);
    }
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.2, 2.0), roofTileMat);
    porchRoof.position.set(0, 3.7, 5.85);
    porchRoof.rotation.x = 0.26;
    g.add(porchRoof);
  } else if (style === 'arcade') {
    // 3-Floor Kerala Town Commercial / Apartment Shop-House
    const w = 10.6;
    const d = 7.4;
    const fH = 3.25;
    const floors = 3;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.45, d + 1.0), concreteMat);
    plinth.position.set(0, 0.22, 0.25);
    g.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, fH * floors, d), accentCreamMat);
    body.position.set(0, 0.45 + (fH * floors) * 0.5, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Ground floor shutters + bold shop awning
    for (const sx of [-3.3, 0, 3.3]) {
      const shutter = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 2.55, 0.14),
        new THREE.MeshStandardMaterial({ color: sx === 0 ? 0x3b4d5a : 0x5c6e78, roughness: 0.42, metalness: 0.55 })
      );
      shutter.position.set(sx, 1.72, d * 0.5 + 0.04);
      g.add(shutter);
    }
    const shopSign = tex.makeSignTexture('സൂപ്പർ മാർക്കറ്റ്', 'KERALA ARCADE · 3F', '#1e4236', '#f7f1e3', '#e6b85c');
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.88, 0.95, 0.18),
      new THREE.MeshStandardMaterial({ map: shopSign, roughness: 0.4 })
    );
    signBoard.position.set(0, 3.55, d * 0.5 + 0.16);
    g.add(signBoard);

    // Floors 2 & 3 recessed balconies, glass railings, concrete sunshades & mullioned windows
    for (let fl = 1; fl < floors; fl++) {
      const fy = 0.45 + fl * fH;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.26, d + 1.3), darkPlasterMat);
      slab.position.set(0, fy, 0.45);
      slab.castShadow = true;
      g.add(slab);

      const glassRail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.92, 0.08), railGlassMat);
      glassRail.position.set(0, fy + 0.58, d * 0.5 + 0.98);
      g.add(glassRail);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.06, 0.1), steelMat);
      topBar.position.set(0, fy + 1.06, d * 0.5 + 0.98);
      g.add(topBar);

      for (const wx of [-3.4, 0, 3.4]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.35, 0.14), winMat);
        win.position.set(wx, fy + 1.65, d * 0.5 + 0.05);
        g.add(win);
        const bWin = win.clone();
        bWin.position.z = -d * 0.5 - 0.05;
        g.add(bWin);
      }
      for (const side of [-1, 1]) {
        for (const wz of [-1.8, 1.6]) {
          const sWin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 1.45), winMat);
          sWin.position.set(side * (w * 0.5 + 0.05), fy + 1.65, wz);
          g.add(sWin);
        }
      }
      addAcOutdoorUnit(g, w * 0.5 + 0.22, fy + 1.5, 0.8, Math.PI / 2);
    }

    // Parapet terrace + Dual Sintex tanks
    const roofY = 0.45 + fH * floors;
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.9, d + 0.5), darkPlasterMat);
    parapet.position.set(0, roofY + 0.45, 0);
    g.add(parapet);
    addSintexTankAndPipe(g, -2.5, roofY + 0.85, -1.6, -d * 0.5 - 0.08, true);
    addSintexTankAndPipe(g, -0.9, roofY + 0.85, -1.6, -d * 0.5 - 0.08, false);
  } else {
    // Authentic 2-Floor & 3-Floor Contemporary Kerala Flat-Roof Villa (Muttam interlock, glass balconies, pergola, AC, Sintex, solar!)
    const is3F = style === 'modern_3f';
    const isVilla = style === 'villa' || is3F;
    const w = isVilla ? 9.8 : 8.6;
    const d = isVilla ? 8.0 : 7.2;
    const f1 = 3.25;
    const f2 = 3.1;
    const f3 = is3F ? 2.95 : 0;

    // Interlock courtyard driveway (Muttam)
    const muttam = new THREE.Mesh(new THREE.PlaneGeometry(w + 2.8, d + 5.0), interlockMat);
    muttam.rotation.x = -Math.PI / 2;
    muttam.position.set(0, 0.06, 1.8);
    muttam.receiveShadow = true;
    g.add(muttam);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.48, d + 0.6), plinthMat);
    plinth.position.y = 0.24;
    plinth.receiveShadow = true;
    g.add(plinth);

    // Floor 1
    const floor1 = new THREE.Mesh(new THREE.BoxGeometry(w, f1, d), wallMat);
    floor1.position.set(0, 0.48 + f1 * 0.5, 0);
    floor1.castShadow = true;
    floor1.receiveShadow = true;
    g.add(floor1);

    // Floor 2 cantilevered contrasting modern block
    const floor2 = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.82, f2, d * 0.86),
      accentCreamMat
    );
    floor2.position.set(-0.45, 0.48 + f1 + f2 * 0.5, -0.2);
    floor2.castShadow = true;
    floor2.receiveShadow = true;
    g.add(floor2);

    // Dramatic exposed laterite or slate accent vertical fin
    const accentFin = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, f1 + f2 + f3 + 0.4, d * 0.34),
      rng() > 0.45 ? lateriteMat : darkPlasterMat
    );
    accentFin.position.set(w * 0.33, 0.48 + (f1 + f2 + f3) * 0.5, d * 0.38);
    accentFin.castShadow = true;
    g.add(accentFin);

    // Flat overhanging slabs
    const slab1 = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.28, d + 1.4), darkPlasterMat);
    slab1.position.set(0, 0.48 + f1 + 0.14, 0.45);
    slab1.castShadow = true;
    g.add(slab1);

    const slab2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.28, d * 0.96), darkPlasterMat);
    slab2.position.set(-0.45, 0.48 + f1 + f2 + 0.14, 0.1);
    slab2.castShadow = true;
    g.add(slab2);

    // Glass-railed front balcony on Floor 2 + warm teak pergola slats
    const balGlass = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 0.92, 0.08), railGlassMat);
    balGlass.position.set(-0.9, 0.48 + f1 + 0.72, d * 0.5 + 0.98);
    g.add(balGlass);
    const balHandrail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.58, 0.06, 0.1), steelMat);
    balHandrail.position.set(-0.9, 0.48 + f1 + 1.2, d * 0.5 + 0.98);
    g.add(balHandrail);
    for (let px = -3.0; px <= 0.6; px += 0.52) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 2.2), teakMat);
      slat.position.set(px, 0.48 + f1 + f2 - 0.08, d * 0.5 + 0.2);
      g.add(slat);
    }

    // Optional 3rd Floor Penthouse / Stair-Head Room + Solar Water Heater
    let topY = 0.48 + f1 + f2 + 0.28;
    if (is3F) {
      const floor3 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.58, f3, d * 0.64), darkPlasterMat);
      floor3.position.set(-1.1, 0.48 + f1 + f2 + f3 * 0.5, -0.7);
      floor3.castShadow = true;
      g.add(floor3);
      const slab3 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 0.26, d * 0.74), concreteMat);
      slab3.position.set(-1.1, 0.48 + f1 + f2 + f3 + 0.13, -0.5);
      g.add(slab3);
      // 3rd floor glass balcony
      const b3 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.48, 0.9, 0.08), railGlassMat);
      b3.position.set(-1.1, 0.48 + f1 + f2 + 0.72, d * 0.34);
      g.add(b3);
      // Solar water heater collector tilted toward sun
      const solarFrame = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.08, 1.35),
        new THREE.MeshStandardMaterial({ color: 0x1e3552, metalness: 0.78, roughness: 0.18 })
      );
      solarFrame.position.set(-1.8, 0.48 + f1 + f2 + f3 + 0.85, -0.6);
      solarFrame.rotation.x = 0.42;
      g.add(solarFrame);
      topY = 0.48 + f1 + f2 + f3 + 0.26;
    }

    // Sloped Polycarbonate Carport Canopy on ground side
    const carport = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.1, 4.2),
      new THREE.MeshPhysicalMaterial({ color: 0x5c7d8a, transparent: true, opacity: 0.62, roughness: 0.18 })
    );
    carport.position.set(-w * 0.5 - 1.4, 2.85, 1.2);
    carport.rotation.z = 0.08;
    g.add(carport);
    for (const pz of [-0.6, 2.9]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.85, 0.14), darkPlasterMat);
      post.position.set(-w * 0.5 - 2.9, 1.42, pz);
      g.add(post);
    }

    // Real textured mullioned windows + chajja sunshades on ALL 4 sides of every floor!
    const frontWinRows = is3F ? [2.1, 5.2, 8.2] : [2.1, 5.2];
    for (const wy of frontWinRows) {
      for (const wx of [-2.4, 0.2]) {
        const winZ = wy > 7 ? d * 0.04 + 0.1 : wy > 4 ? d * 0.43 - 0.15 : d * 0.5 + 0.04;
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.32, 0.14), winMat);
        win.position.set(wx, wy, winZ);
        g.add(win);
        const chajja = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.1, 0.36), concreteMat);
        chajja.position.set(wx, wy + 0.72, winZ + 0.12);
        g.add(chajja);
      }
      if (wy < 7) {
        for (const side of [-1, 1]) {
          for (const wz of [-1.7, 1.4]) {
            const xEdge = wy > 4 ? (side > 0 ? w * 0.41 - 0.45 : -w * 0.41 - 0.45) : side * (w * 0.5 + 0.05);
            const sWin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 1.4), winMat);
            sWin.position.set(xEdge + side * 0.04, wy, wz);
            g.add(sWin);
            const sChajja = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 1.62), concreteMat);
            sChajja.position.set(xEdge + side * 0.12, wy + 0.68, wz);
            g.add(sChajja);
          }
        }
        // Rear facade windows
        const backZ = wy > 4 ? -d * 0.43 - 0.22 : -d * 0.5 - 0.05;
        for (const wx of [-2.2, 1.2]) {
          const bWin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 0.14), winMat);
          bWin.position.set(wx, wy, backZ);
          g.add(bWin);
        }
      }
    }

    // AC Outdoor Units bolted on exterior side wall
    addAcOutdoorUnit(g, w * 0.5 + 0.2, 4.6, -1.2, Math.PI / 2);
    if (is3F) addAcOutdoorUnit(g, w * 0.5 + 0.2, 7.6, -1.2, Math.PI / 2);

    // Rooftop ribbed Sintex water tank(s) + grey PVC downpipe
    addSintexTankAndPipe(g, isVilla ? 1.5 : 1.2, topY, -1.3, -d * 0.48 - 0.06, rng() > 0.35);
    if (isVilla) addSintexTankAndPipe(g, 0.1, topY, -1.4, -d * 0.48 - 0.06, false);
  }

  // Laterite compound wall (Mathil), wrought-iron gate & glowing pillar globe lamps
  if (style !== 'hillside' && style !== 'arcade') {
    const wallW = style === 'nalukettu' ? 14.8 : 11.4;
    const cZ = style === 'nalukettu' ? 7.4 : 6.1;
    for (const side of [-1, 1]) {
      const cw = new THREE.Mesh(new THREE.BoxGeometry(wallW * 0.36, 1.25, 0.3), lateriteMat);
      cw.position.set(side * (wallW * 0.32), 0.62, cZ);
      cw.castShadow = true;
      g.add(cw);
      const coping = new THREE.Mesh(new THREE.BoxGeometry(wallW * 0.37, 0.1, 0.38), concreteMat);
      coping.position.set(side * (wallW * 0.32), 1.28, cZ);
      g.add(coping);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.62, 0.48), wallMat);
      pillar.position.set(side * 1.75, 0.81, cZ);
      g.add(pillar);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lampGlobeMat);
      globe.position.set(side * 1.75, 1.78, cZ);
      g.add(globe);
    }
    const gate = new THREE.Mesh(
      new THREE.BoxGeometry(3.1, 1.15, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x242a30, metalness: 0.78, roughness: 0.36 })
    );
    gate.position.set(0, 0.6, cZ);
    g.add(gate);
  }

  return g;
}

export type KeralaShopType =
  | 'chayakada'
  | 'bakery'
  | 'provision'
  | 'fuel'
  | 'ev_fuel'
  | 'bus_shelter'
  | 'bus_stand'
  | 'hotel'
  | 'garage';

export function createKeralaShop(
  type: KeralaShopType,
  tex: ProceduralTexturePack,
  nightRegistry: NightEmissiveRegistry
): THREE.Group {
  const g = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xdfd8cb, roughness: 0.85 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2e353b, metalness: 0.65, roughness: 0.42 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d1,
    emissive: 0xffc668,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  nightRegistry.lampMaterials.push(bulbMat);

  if (type === 'chayakada') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.3, 4.6), new THREE.MeshStandardMaterial({ color: 0x706c64, roughness: 0.9 }));
    base.position.y = 0.15;
    base.receiveShadow = true;
    g.add(base);

    const body = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.1, 3.4), new THREE.MeshStandardMaterial({ color: 0xefe3c8, roughness: 0.84 }));
    body.position.set(0, 1.85, -0.5);
    body.castShadow = true;
    g.add(body);

    const awning = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.16, 2.7), new THREE.MeshStandardMaterial({ color: 0x256594, roughness: 0.55, metalness: 0.25 }));
    awning.position.set(0, 3.18, 1.65);
    awning.rotation.x = 0.24;
    awning.castShadow = true;
    g.add(awning);

    for (const px of [-3.1, 3.1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.9, 8), new THREE.MeshStandardMaterial({ color: 0x5c3621, roughness: 0.72 }));
      pole.position.set(px, 1.65, 2.6);
      g.add(pole);
    }

    const counter = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.95, 0.8), new THREE.MeshStandardMaterial({ color: 0x7d4c2c, roughness: 0.72 }));
    counter.position.set(0, 0.78, 1.15);
    g.add(counter);
    const glassCase = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.65, 0.55),
      new THREE.MeshStandardMaterial({ color: 0xcbe8f0, transparent: true, opacity: 0.5, roughness: 0.15, metalness: 0.2 })
    );
    glassCase.position.set(-1.3, 1.58, 1.15);
    g.add(glassCase);
    const samovar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.26, 0.65, 10),
      new THREE.MeshStandardMaterial({ color: 0xd4a442, metalness: 0.88, roughness: 0.24 })
    );
    samovar.position.set(1.5, 1.58, 1.15);
    g.add(samovar);
    const bananaMat = new THREE.MeshStandardMaterial({ color: 0xdcb432, roughness: 0.68 });
    const bunch = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.1, 0.72, 8), bananaMat);
    bunch.position.set(2.8, 2.25, 2.25);
    g.add(bunch);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.52), new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.78 }));
    bench.position.set(-1.0, 0.52, 2.55);
    g.add(bench);

    const signTex = tex.makeSignTexture('ചായക്കട', 'MALABAR CHAYA STALL', '#1d4034', '#f7f1e3', '#e6b85c');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 1.3, 0.16),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45, emissive: 0x201a10, emissiveIntensity: 0.22 })
    );
    sign.position.set(0, 3.85, 1.18);
    g.add(sign);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), bulbMat);
    bulb.position.set(0, 2.68, 1.85);
    g.add(bulb);
  } else if (type === 'bakery' || type === 'provision') {
    const isBakery = type === 'bakery';
    const w = isBakery ? 8.2 : 7.4;
    // 2-story Kerala Bakery / Provision Shop-House!
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 6.8, 5.6), concreteMat);
    body.position.set(0, 3.4, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const midSlab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.24, 6.4), new THREE.MeshStandardMaterial({ color: 0x5c646b, roughness: 0.8 }));
    midSlab.position.set(0, 3.65, 0.3);
    g.add(midSlab);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.32, 6.3), new THREE.MeshStandardMaterial({ color: 0x6f757a, roughness: 0.8 }));
    roof.position.set(0, 6.85, 0.2);
    g.add(roof);

    // Upper floor textured windows on front, sides, and back (plus side shop shutters!)
    const winMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.windowMap, emissive: 0xffc773, emissiveMap: tex.windowMap, emissiveIntensity: 0.0, roughness: 0.2 });
    nightRegistry.windowMaterials.push(winMat);
    for (const wx of [-w * 0.26, w * 0.26]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.25, 0.14), winMat);
      win.position.set(wx, 5.3, 2.82);
      g.add(win);
      const bWin = win.clone();
      bWin.position.z = -2.82;
      g.add(bWin);
    }
    for (const side of [-1, 1]) {
      for (const wz of [-1.2, 1.2]) {
        const sWin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.2, 1.35), winMat);
        sWin.position.set(side * (w * 0.5 + 0.05), 5.3, wz);
        g.add(sWin);
        const sChajja = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 1.55), concreteMat);
        sChajja.position.set(side * (w * 0.5 + 0.12), 5.95, wz);
        g.add(sChajja);
      }
      const gWin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 1.6), winMat);
      gWin.position.set(side * (w * 0.5 + 0.05), 2.1, -0.4);
      g.add(gWin);
    }

    const shutter = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.72, 2.6, 0.15),
      isBakery
        ? new THREE.MeshStandardMaterial({ color: 0x3b4d5a, roughness: 0.22, metalness: 0.45, emissive: 0xffd088, emissiveIntensity: 0.22 })
        : new THREE.MeshStandardMaterial({ color: 0x6b7c87, roughness: 0.55, metalness: 0.6 })
    );
    shutter.position.set(0, 1.4, 2.82);
    g.add(shutter);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.2, 0.16, 1.8),
      new THREE.MeshStandardMaterial({ color: isBakery ? 0xb84333 : 0x2a7a5c, roughness: 0.6 })
    );
    awning.position.set(0, 3.05, 3.55);
    awning.rotation.x = 0.25;
    g.add(awning);

    for (let i = 0; i < 3; i++) {
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.45, 0.55),
        new THREE.MeshStandardMaterial({ color: i === 0 ? 0xc25432 : i === 1 ? 0x3b8c58 : 0xd49c3a, roughness: 0.72 })
      );
      crate.position.set(-2.3 + i * 0.8, 0.22, 3.3);
      g.add(crate);
    }

    const signTex = isBakery
      ? tex.makeSignTexture('ബേക്കറി & കൂൾ ബാർ', 'KERALA BAKERY & COOL BAR', '#6e231c', '#fff6e5', '#f2c15a')
      : tex.makeSignTexture('പലചരക്ക് കട', 'NATTU PROVISION STORE', '#1f4458', '#f5f2ea', '#7be0ba');
    const sign = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 1.45, 0.18), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 }));
    sign.position.set(0, 4.18, 2.95);
    g.add(sign);

    addSintexTankAndPipe(g, -2.0, 7.0, -1.0, -2.85, true);
    addAcOutdoorUnit(g, w * 0.5 + 0.2, 5.1, 0.4, Math.PI / 2);
  } else if (type === 'fuel' || type === 'ev_fuel') {
    const isEv = type === 'ev_fuel';
    const apron = new THREE.Mesh(new THREE.BoxGeometry(16, 0.14, 11.5), new THREE.MeshStandardMaterial({ color: 0x565b61, roughness: 0.88 }));
    apron.position.y = 0.07;
    apron.receiveShadow = true;
    g.add(apron);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(14, 0.85, 9.0), new THREE.MeshStandardMaterial({ color: 0xf0f2f4, roughness: 0.42, metalness: 0.15 }));
    canopy.position.set(0, 4.9, 0);
    canopy.castShadow = true;
    g.add(canopy);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.44, 9.2), new THREE.MeshStandardMaterial({ color: isEv ? 0x0f7c5c : 0x1c7554, roughness: 0.38 }));
    fascia.position.set(0, 5.12, 0);
    g.add(fascia);
    for (const px of [-4.6, 4.6]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 4.85, 10), darkMetal);
      col.position.set(px, 2.42, 0);
      g.add(col);
    }
    for (const dx of [-2.8, -0.4]) {
      const disp = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.6), new THREE.MeshStandardMaterial({ color: 0xd94832, roughness: 0.42, metalness: 0.25 }));
      disp.position.set(dx, 1.0, 0);
      g.add(disp);
    }
    if (isEv) {
      const evGlowMat = new THREE.MeshStandardMaterial({ color: 0x2de39b, emissive: 0x19c983, emissiveIntensity: 1.4, roughness: 0.2 });
      for (const ex of [2.4, 4.2]) {
        const charger = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.9, 0.5), new THREE.MeshStandardMaterial({ color: 0xf4f7f6, roughness: 0.32 }));
        charger.position.set(ex, 1.0, 2.2);
        g.add(charger);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 0.54), evGlowMat);
        strip.position.set(ex, 1.05, 2.2);
        g.add(strip);
      }
      const bayPad = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.8), new THREE.MeshStandardMaterial({ color: 0x185c45, roughness: 0.85 }));
      bayPad.rotation.x = -Math.PI / 2;
      bayPad.position.set(3.3, 0.16, 0.2);
      g.add(bayPad);
    }
    const signTex = isEv
      ? tex.makeSignTexture('ഇന്ധനം & ഇവി ചാർജിംഗ്', 'FUEL & EV FAST CHARGE', '#0f4736', '#f4fbf7', '#5ce6b0')
      : tex.makeSignTexture('ഇന്ധന കേന്ദ്രം', 'MALABAR FUEL POINT', '#174233', '#f4f8f5', '#f2b84b');
    const sign = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.15, 0.12), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 }));
    sign.position.set(0, 4.98, 4.66);
    g.add(sign);
  } else if (type === 'hotel') {
    // 2-Story Malabar Hotel & Restaurant with outdoor dining terrace & umbrellas
    const w = 12.2;
    const d = 7.8;
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(w + 2.4, 0.35, d + 4.2), new THREE.MeshStandardMaterial({ color: 0x8f887d, roughness: 0.88 }));
    terrace.position.set(0, 0.175, 1.4);
    terrace.receiveShadow = true;
    g.add(terrace);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf5e8d2, roughness: 0.8 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0xa63c2b, roughness: 0.62 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 6.9, d), wallMat);
    body.position.set(0, 3.8, -0.4);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.55, d + 0.35), accentMat);
    band.position.set(0, 3.85, -0.4);
    g.add(band);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.38, d + 0.9), new THREE.MeshStandardMaterial({ color: 0x5c2f24, roughness: 0.72 }));
    roof.position.set(0, 7.35, -0.35);
    roof.castShadow = true;
    g.add(roof);

    const winMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.windowMap, emissive: 0xffca7a, emissiveMap: tex.windowMap, emissiveIntensity: 0.2, roughness: 0.2 });
    nightRegistry.windowMaterials.push(winMat);
    for (const wx of [-4.2, -1.4, 1.4, 4.2]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.45, 0.14), winMat);
      win.position.set(wx, 5.5, d * 0.5 - 0.38);
      g.add(win);
      const bWin = win.clone();
      bWin.position.z = -d * 0.5 - 0.42;
      g.add(bWin);
    }
    // Wide glass restaurant storefront
    const shopFront = new THREE.Mesh(new THREE.BoxGeometry(8.6, 2.55, 0.16), winMat);
    shopFront.position.set(0, 1.65, d * 0.5 - 0.36);
    g.add(shopFront);

    // Outdoor shaded dining tables + umbrellas
    const umbColors = [0xd9533a, 0x267a5c];
    for (let i = 0; i < 2; i++) {
      const tx = i === 0 ? -3.4 : 3.4;
      const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 12), new THREE.MeshStandardMaterial({ color: 0xefe7da, roughness: 0.6 }));
      tbl.position.set(tx, 0.92, 4.6);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.75, 8), darkMetal);
      leg.position.set(tx, 0.54, 4.6);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 6), darkMetal);
      pole.position.set(tx, 1.9, 4.6);
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.52, 10), new THREE.MeshStandardMaterial({ color: umbColors[i], roughness: 0.65, side: THREE.DoubleSide }));
      umb.position.set(tx, 2.85, 4.6);
      g.add(tbl, leg, pole, umb);
    }

    const signTex = tex.makeSignTexture('മലബാർ ഹോട്ടൽ & റെസ്റ്റോറന്റ്', 'MALABAR HOTEL & RESTAURANT', '#5e1e16', '#fff6e6', '#f4c95d');
    const sign = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.5, 0.2), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4, emissive: 0x2b180e, emissiveIntensity: 0.25 }));
    sign.position.set(0, 4.2, d * 0.5 - 0.15);
    g.add(sign);

    addSintexTankAndPipe(g, -3.2, 7.55, -1.6, -d * 0.5 - 0.42, true);
    addAcOutdoorUnit(g, w * 0.5 + 0.2, 5.4, 0.4, Math.PI / 2);
  } else if (type === 'garage') {
    // Authentic Kerala Double-Bay Auto Garage & Service Centre
    const w = 12.6;
    const d = 8.4;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(w + 2.0, 0.22, d + 4.0), new THREE.MeshStandardMaterial({ color: 0x5c6066, roughness: 0.9 }));
    pad.position.set(0, 0.11, 1.4);
    pad.receiveShadow = true;
    g.add(pad);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2e5e8, roughness: 0.85 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, 4.6, 0.45), wallMat);
    backWall.position.set(0, 2.4, -d * 0.5 + 0.2);
    backWall.castShadow = true;
    g.add(backWall);
    for (const sx of [-1, 1]) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.6, d), wallMat);
      sideWall.position.set(sx * (w * 0.5 - 0.2), 2.4, 0);
      sideWall.castShadow = true;
      g.add(sideWall);
    }
    const midPier = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.6, 1.4), wallMat);
    midPier.position.set(0, 2.4, d * 0.5 - 0.7);
    g.add(midPier);

    // Corrugated steel roof + bold red/slate workshop fascia
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.32, d + 2.6), new THREE.MeshStandardMaterial({ color: 0x3b4852, roughness: 0.55, metalness: 0.5 }));
    roof.position.set(0, 4.82, 0.9);
    roof.rotation.x = 0.06;
    roof.castShadow = true;
    g.add(roof);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.55, 0.3), new THREE.MeshStandardMaterial({ color: 0xc23828, roughness: 0.45 }));
    fascia.position.set(0, 4.6, d * 0.5 + 2.05);
    g.add(fascia);

    // Yellow two-post hydraulic car lift in left bay
    const liftMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4, metalness: 0.45 });
    for (const lx of [-4.4, -2.0]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.2, 0.26), liftMat);
      post.position.set(lx, 1.7, 0.2);
      g.add(post);
    }
    // Stacked spare tyres & oil drums in right bay
    const tyreMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.9 });
    for (let i = 0; i < 4; i++) {
      const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.14, 8, 14), tyreMat);
      tyre.rotation.x = Math.PI / 2;
      tyre.position.set(4.5, 0.36 + i * 0.26, -1.8);
      g.add(tyre);
    }
    const drumColors = [0xd94832, 0x2563eb];
    for (let i = 0; i < 2; i++) {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.95, 12), new THREE.MeshStandardMaterial({ color: drumColors[i], roughness: 0.48, metalness: 0.35 }));
      drum.position.set(2.2 + i * 0.85, 0.68, -2.6);
      g.add(drum);
    }
    const signTex = tex.makeSignTexture('ഓട്ടോ ഗാരേജ് & സർവീസ്', 'KERALA AUTO GARAGE', '#1c2b36', '#f4f7f9', '#f4c95d');
    const sign = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.35, 0.18), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 }));
    sign.position.set(0, 5.45, d * 0.5 + 2.02);
    g.add(sign);
  } else if (type === 'bus_stand') {
    // Long 3-bay KSRTC Town Bus Stand with red-cream arched shelter & timetable board
    const pad = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.26, 4.2), new THREE.MeshStandardMaterial({ color: 0x7a7e82, roughness: 0.9 }));
    pad.position.y = 0.13;
    pad.receiveShadow = true;
    g.add(pad);
    const back = new THREE.Mesh(new THREE.BoxGeometry(10.8, 2.8, 0.26), new THREE.MeshStandardMaterial({ color: 0xf4ecda, roughness: 0.78 }));
    back.position.set(0, 1.66, -1.65);
    back.castShadow = true;
    g.add(back);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(10.9, 0.7, 0.3), new THREE.MeshStandardMaterial({ color: 0xb92b27, roughness: 0.55 }));
    stripe.position.set(0, 0.85, -1.65);
    g.add(stripe);
    for (const px of [-5.2, -1.7, 1.7, 5.2]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.05, 8), darkMetal);
      col.position.set(px, 1.65, 1.45);
      g.add(col);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.28, 4.5), new THREE.MeshStandardMaterial({ color: 0xb92b27, roughness: 0.48, metalness: 0.22 }));
    roof.position.set(0, 3.2, 0.1);
    roof.rotation.x = 0.12;
    roof.castShadow = true;
    g.add(roof);
    const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(12.25, 0.12, 0.16), new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.4 }));
    goldEdge.position.set(0, 2.98, 2.3);
    g.add(goldEdge);
    for (const bx of [-3.0, 0, 3.0]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 0.55), new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.75 }));
      bench.position.set(bx, 0.65, -0.9);
      g.add(bench);
    }
    const signTex = tex.makeSignTexture('കെ.എസ്.ആർ.ടി.സി ബസ് സ്റ്റാൻഡ്', 'KSRTC BUS STAND', '#7a1916', '#fff8e8', '#f4c95d');
    const sign = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.15, 0.14), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 }));
    sign.position.set(0, 3.92, 1.75);
    g.add(sign);
  } else {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 2.6), new THREE.MeshStandardMaterial({ color: 0x767a7d, roughness: 0.9 }));
    pad.position.y = 0.11;
    g.add(pad);
    const back = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.5, 0.18), new THREE.MeshStandardMaterial({ color: 0x266343, roughness: 0.72 }));
    back.position.set(0, 1.45, -1.0);
    g.add(back);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.18, 2.8), new THREE.MeshStandardMaterial({ color: 0xe6b85c, roughness: 0.48, metalness: 0.25 }));
    roof.position.set(0, 2.75, 0);
    roof.rotation.x = 0.15;
    roof.castShadow = true;
    g.add(roof);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.14, 0.55), new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.75 }));
    bench.position.set(0, 0.62, -0.45);
    g.add(bench);
    const signTex = tex.makeSignTexture('ബസ് സ്റ്റോപ്പ്', 'BUS STOP', '#17382c', '#f5f0e2', '#e6b85c');
    const sign = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.8, 0.1), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 }));
    sign.position.set(0, 3.25, 1.15);
    g.add(sign);
  }

  return g;
}

// KSEB-Inspired Concrete PSC Electric Posts + Double Cross-Arms + Sagging Catenary Wires
export function buildPowerGrid(
  polePositions: { x: number; z: number; hasLamp: boolean; lampDirX?: number; lampDirZ?: number }[],
  nightRegistry: NightEmissiveRegistry
): THREE.Group {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x9c9e9b, roughness: 0.88, metalness: 0.05 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xe6b828, roughness: 0.6 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x4b5257, metalness: 0.72, roughness: 0.4 });
  const insMat = new THREE.MeshStandardMaterial({ color: 0x5c2e1c, roughness: 0.35, metalness: 0.1 });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x1b1f22 });

  const lampHeadMat = new THREE.MeshStandardMaterial({
    color: 0xf4f0e4,
    emissive: 0xffd078,
    emissiveIntensity: 0.1,
    roughness: 0.25,
  });
  nightRegistry.lampMaterials.push(lampHeadMat);

  const wireAnchors: THREE.Vector3[] = [];

  for (let i = 0; i < polePositions.length; i++) {
    const p = polePositions[i];
    const y = groundHeightAt(p.x, p.z);
    const pole = new THREE.Group();
    pole.position.set(p.x, y, p.z);

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 8.4, 0.2), poleMat);
    shaft.position.y = 4.2;
    pole.add(shaft);

    const band = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.58, 0.22), bandMat);
    band.position.y = 1.6;
    pole.add(band);

    // Double cross-arms with brown ceramic pin insulators
    for (const ay of [7.8, 6.95]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.08), steelMat);
      arm.position.y = ay;
      pole.add(arm);
      for (const ix of [-0.62, 0, 0.62]) {
        const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.2, 6), insMat);
        ins.position.set(ix, ay + 0.14, 0);
        pole.add(ins);
      }
    }

    if (p.hasLamp) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.45), steelMat);
      bracket.position.set(0, 6.4, 0.72);
      pole.add(bracket);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.48), lampHeadMat);
      lamp.position.set(0, 6.32, 1.38);
      pole.add(lamp);
      if (p.lampDirX !== undefined && p.lampDirZ !== undefined) {
        pole.rotation.y = Math.atan2(p.lampDirX, p.lampDirZ);
      }
    }

    group.add(pole);
    wireAnchors.push(new THREE.Vector3(p.x, y + 7.95, p.z));
  }

  // Dual parabolic sagging catenary overhead power cables
  for (let i = 0; i < wireAnchors.length - 1; i++) {
    const a = wireAnchors[i];
    const b = wireAnchors[i + 1];
    if (a.distanceTo(b) > 46) continue;
    const sag = 0.75 + Math.min(1.1, a.distanceTo(b) * 0.025);
    for (const offsetY of [0, -0.85]) {
      const pA = new THREE.Vector3(a.x, a.y + offsetY, a.z);
      const pB = new THREE.Vector3(b.x, b.y + offsetY, b.z);
      const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
      mid.y -= sag;
      const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
      const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.026, 4, false), wireMat);
      group.add(cable);
    }
  }

  return group;
}

// KSEB Double H-Pole 11kV Distribution Transformer Station
export function buildTransformerStation(tex: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x9c9e9b, roughness: 0.88 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x454f57, metalness: 0.75, roughness: 0.42 });
  const drumMat = new THREE.MeshStandardMaterial({ color: 0x4f6170, metalness: 0.55, roughness: 0.42 });
  const insMat = new THREE.MeshStandardMaterial({ color: 0x5c2e1c, roughness: 0.35 });

  // Double concrete poles
  for (const px of [-1.25, 1.25]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.26, 8.6, 0.24), poleMat);
    p.position.set(px, 4.3, 0);
    g.add(p);
  }
  // Steel platform cross-beams
  for (const by of [2.6, 6.2, 7.6]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.18), steelMat);
    beam.position.set(0, by, 0);
    g.add(beam);
  }
  // Oil-cooled transformer drum + bushings
  const drum = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.35, 1.05), drumMat);
  drum.position.set(0, 3.35, 0);
  drum.castShadow = true;
  g.add(drum);
  for (const bx of [-0.45, 0, 0.45]) {
    const bushing = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.5, 8), insMat);
    bushing.position.set(bx, 4.25, 0);
    g.add(bushing);
  }
  // 11kV Danger Sign Plate
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.48, 0.05),
    new THREE.MeshStandardMaterial({ map: tex.dangerPlateMap, roughness: 0.4 })
  );
  plate.position.set(1.25, 2.2, 0.16);
  g.add(plate);
  return g;
}

export type CivicBuildingType = 'police' | 'post_office' | 'krishi_bhavan' | 'village_office' | 'tourist_lodge';

export function createCivicBuilding(
  type: CivicBuildingType,
  tex: ProceduralTexturePack,
  nightRegistry: NightEmissiveRegistry
): THREE.Group {
  const g = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x8e9296, roughness: 0.86 });
  const roofTileMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.tileRoofMap,
    bumpMap: tex.tileRoofBump,
    bumpScale: 0.08,
    roughness: 0.78,
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.windowMap,
    emissive: 0xffc773,
    emissiveMap: tex.windowMap,
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  nightRegistry.windowMaterials.push(winMat);
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x5c3620, roughness: 0.58 });

  const w = type === 'police' ? 11.4 : type === 'tourist_lodge' ? 11.0 : type === 'village_office' ? 10.6 : type === 'post_office' ? 9.6 : 10.2;
  const d = 7.2;
  const h = 4.2;

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 0.55, d + 2.2), concreteMat);
  plinth.position.set(0, 0.275, 0.6);
  plinth.receiveShadow = true;
  g.add(plinth);

  const wallHex =
    type === 'police'
      ? 0xf2f4f8
      : type === 'post_office'
      ? 0xf7ecd6
      : type === 'village_office'
      ? 0xf4f0e2
      : type === 'tourist_lodge'
      ? 0xf0e4cd
      : 0xedf4ec;
  const fasciaHex =
    type === 'police'
      ? 0x163f78
      : type === 'post_office'
      ? 0xb52b27
      : type === 'village_office'
      ? 0x1a5e44
      : type === 'tourist_lodge'
      ? 0x7c4520
      : 0x1d6a42;
  const accentHex =
    type === 'police'
      ? 0xc42828
      : type === 'post_office'
      ? 0xeab308
      : type === 'village_office'
      ? 0xf0c44f
      : type === 'tourist_lodge'
      ? 0x2ea87e
      : 0xe5b84b;

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.8 })
  );
  body.position.set(0, 0.55 + h * 0.5, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Horizontal civic livery stripe
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.14, 0.42, d + 0.14),
    new THREE.MeshStandardMaterial({ color: fasciaHex, roughness: 0.52 })
  );
  stripe.position.set(0, 1.35, 0);
  g.add(stripe);
  const accentStripe = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.16, 0.14, d + 0.16),
    new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.45 })
  );
  accentStripe.position.set(0, 1.66, 0);
  g.add(accentStripe);

  // Sloped Mangalore clay roof + front porch canopy
  const roofGeo = new THREE.ConeGeometry(Math.max(w, d) * 0.78, 2.5, 4);
  roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, roofTileMat);
  roof.scale.set(1.06, 1, d / w + 0.25);
  roof.position.set(0, 0.55 + h + 1.18, 0);
  roof.castShadow = true;
  g.add(roof);

  // Pillared entrance portico
  const porchRoof = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.28, 2.8),
    new THREE.MeshStandardMaterial({ color: fasciaHex, roughness: 0.55 })
  );
  porchRoof.position.set(0, 3.65, d * 0.5 + 1.25);
  g.add(porchRoof);
  for (const px of [-2.05, 2.05]) {
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.17, 3.15, 10),
      new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.75 })
    );
    col.position.set(px, 2.05, d * 0.5 + 2.35);
    g.add(col);
  }

  // Entrance double door + mullioned windows on front & rear
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.45, 0.16), teakMat);
  door.position.set(0, 1.78, d * 0.5 + 0.04);
  g.add(door);
  for (const wx of [-w * 0.34, w * 0.34]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.32, 0.14), winMat);
    win.position.set(wx, 2.65, d * 0.5 + 0.04);
    g.add(win);
    const bWin = win.clone();
    bWin.position.z = -d * 0.5 - 0.04;
    g.add(bWin);
  }

  // Bilingual Civic Signboard
  const signMeta =
    type === 'police'
      ? { ml: 'പോലീസ് സ്റ്റേഷൻ', en: 'KERALA POLICE', bg: '#103160', fg: '#ffffff', ac: '#ef4444' }
      : type === 'post_office'
      ? { ml: 'തപാൽ ഓഫീസ്', en: 'INDIA POST OFFICE', bg: '#a3211e', fg: '#fff9e6', ac: '#facc15' }
      : type === 'village_office'
      ? { ml: 'വില്ലേജ് ഓഫീസ്', en: 'VILLAGE OFFICE', bg: '#134a36', fg: '#fff9e6', ac: '#f0c44f' }
      : type === 'tourist_lodge'
      ? { ml: 'ടൂറിസം കേന്ദ്രം', en: 'KERALA TOURISM HUB', bg: '#144234', fg: '#fff6e0', ac: '#52cfa0' }
      : { ml: 'കൃഷി ഭവൻ', en: 'KRISHI BHAVAN', bg: '#145334', fg: '#f4fbf5', ac: '#f0c44f' };

  const signTex = tex.makeSignTexture(signMeta.ml, signMeta.en, signMeta.bg, signMeta.fg, signMeta.ac);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.35, 0.18),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 })
  );
  sign.position.set(0, 4.45, d * 0.5 + 1.38);
  g.add(sign);

  // Iconic archetype props
  if (type === 'police') {
    // Subtle red/blue porch entrance globes + flagpole
    const redL = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.85, roughness: 0.2 })
    );
    redL.position.set(-2.05, 3.88, d * 0.5 + 2.35);
    const blueL = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 0.85, roughness: 0.2 })
    );
    blueL.position.set(2.05, 3.88, d * 0.5 + 2.35);
    g.add(redL, blueL);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.07, 7.2, 8),
      new THREE.MeshStandardMaterial({ color: 0xdce2e8, metalness: 0.65, roughness: 0.3 })
    );
    pole.position.set(w * 0.46, 3.6, d * 0.5 + 2.2);
    g.add(pole);
  } else if (type === 'post_office') {
    // Iconic cylindrical red & black Indian Postbox beside entrance
    const postMat = new THREE.MeshStandardMaterial({ color: 0xc2201b, roughness: 0.42, metalness: 0.2 });
    const pBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.85, 12), postMat);
    pBase.position.set(-3.2, 0.98, d * 0.5 + 2.2);
    const pBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.285, 0.285, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6 })
    );
    pBand.position.set(-3.2, 0.68, d * 0.5 + 2.2);
    const pCap = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 8), postMat);
    pCap.position.set(-3.2, 1.42, d * 0.5 + 2.2);
    g.add(pBase, pBand, pCap);
  } else {
    // Krishi Bhavan lush planter boxes flanking the portico
    const potMat = new THREE.MeshStandardMaterial({ color: 0x9c5a3a, roughness: 0.82 });
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x3b8c42, roughness: 0.88 });
    for (const px of [-3.3, 3.3]) {
      const pot = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 0.85), potMat);
      pot.position.set(px, 0.8, d * 0.5 + 1.9);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), bushMat);
      bush.scale.set(1.25, 0.85, 0.85);
      bush.position.set(px, 1.32, d * 0.5 + 1.9);
      g.add(pot, bush);
    }
  }

  return g;
}

