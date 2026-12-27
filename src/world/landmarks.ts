import * as THREE from 'three';
import { canalCenterZ, groundHeightAt } from './coordinates';
import { ProceduralTexturePack } from './textures';
import { NightEmissiveRegistry } from './architecture';

export interface LandmarksRig {
  group: THREE.Group;
  setConstructionStage: (stage: number) => void;
  update: (elapsed: number, dt: number) => void;
}

export function buildKeralaLandmarks(tex: ProceduralTexturePack, nightRegistry: NightEmissiveRegistry): LandmarksRig {
  const group = new THREE.Group();

  // 1. FORT KOCHI CHINESE FISHING NETS (Cheena Vala) along Western Shore
  const fishingNetArms: THREE.Group[] = [];
  const teak = new THREE.MeshStandardMaterial({ color: 0x5c3a22, roughness: 0.78 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xa68d68, roughness: 0.9 });
  const netMat = new THREE.MeshStandardMaterial({
    color: 0x262928,
    roughness: 0.85,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6f6e6b, roughness: 0.92 });

  for (let i = 0; i < 3; i++) {
    const netZ = 38 + i * 20;
    const base = new THREE.Group();
    base.position.set(-138.5, 0.25, netZ);

    // Timber walkway pier extending out over Arabian Sea (completely clear west of drive-in beach lane!)
    const pier = new THREE.Mesh(new THREE.BoxGeometry(9, 0.35, 3.2), teak);
    pier.position.set(1.5, 0.4, 0);
    base.add(pier);
    for (const px of [-2.2, 2.2, 5.2]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.6, 6), teak);
      piling.position.set(px, -1.1, 1.1);
      base.add(piling);
      const piling2 = piling.clone();
      piling2.position.z = -1.1;
      base.add(piling2);
    }

    // Pivot boom frame
    const arm = new THREE.Group();
    arm.position.set(-1.5, 0.9, 0);
    const pole1 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 15, 6), teak);
    pole1.rotation.z = Math.PI * 0.38;
    pole1.position.set(-5.2, 3.4, 1.1);
    arm.add(pole1);
    const pole2 = pole1.clone();
    pole2.position.z = -1.1;
    arm.add(pole2);

    // Crossbar & suspended square mesh net over ocean
    const netMesh = new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.2, 4, 1, true), netMat);
    netMesh.rotation.x = Math.PI;
    netMesh.position.set(-11.8, 3.4, 0);
    arm.add(netMesh);

    // Counterweight stones hanging on land side
    for (const sz of [-0.9, 0, 0.9]) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.0, 4), ropeMat);
      rope.position.set(2.4, 2.2, sz);
      arm.add(rope);
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), stoneMat);
      stone.position.set(2.4, 0.2, sz);
      arm.add(stone);
    }

    base.add(arm);
    group.add(base);
    fishingNetArms.push(arm);
  }

  // 2. ALAPPUZHA KETTUVALLAM (Traditional Sculpted Houseboat gliding in the canal!)
  const boat = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.72, metalness: 0.08 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x26160c, roughness: 0.76 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0xc29958, roughness: 0.94 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xdca53e, roughness: 0.45, metalness: 0.35 });
  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xfff0c2, emissive: 0xffb347, emissiveIntensity: 1.8 });
  const cabinWinMat = new THREE.MeshStandardMaterial({
    color: 0x2a1d12,
    emissive: 0xffc873,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });

  // Curved swept wooden hull profile (ExtrudeGeometry)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-8.8, 1.42);
  hullShape.quadraticCurveTo(-6.2, -0.35, -3.5, -0.38);
  hullShape.lineTo(3.5, -0.38);
  hullShape.quadraticCurveTo(6.4, -0.35, 8.9, 1.65);
  hullShape.lineTo(8.35, 1.9);
  hullShape.quadraticCurveTo(5.8, 0.85, 3.5, 0.85);
  hullShape.lineTo(-3.5, 0.85);
  hullShape.quadraticCurveTo(-5.8, 0.85, -8.3, 1.72);
  hullShape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 3.4,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.14,
    bevelSegments: 2,
  });
  hullGeo.translate(0, 0, -1.7);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.castShadow = true;
  boat.add(hull);

  // Brass hull rub-rails along both sides
  for (const sz of [-1.82, 1.82]) {
    const rub = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.12, 0.1), trimMat);
    rub.position.set(0, 0.65, sz);
    boat.add(rub);
  }

  // Arched woven bamboo Kettuvallam roof with transverse wooden ribs & warm cabin side windows
  const canopy = new THREE.Mesh(
    new THREE.CylinderGeometry(1.92, 2.02, 8.2, 14, 1, false, 0, Math.PI),
    thatchMat
  );
  canopy.rotation.z = Math.PI / 2;
  canopy.rotation.y = Math.PI / 2;
  canopy.position.set(-0.55, 0.92, 0);
  canopy.castShadow = true;
  boat.add(canopy);
  for (let rx = -4.2; rx <= 3.1; rx += 1.45) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1.98, 0.06, 6, 14, Math.PI), darkWoodMat);
    rib.rotation.y = Math.PI / 2;
    rib.position.set(rx, 0.92, 0);
    boat.add(rib);
  }
  for (const sz of [-1.88, 1.88]) {
    for (const wx of [-2.8, -0.5, 1.8]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.62, 0.14), cabinWinMat);
      win.position.set(wx, 1.42, sz);
      boat.add(win);
    }
  }
  // Upper ridge beam
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.14, 0.24), trimMat);
  ridge.position.set(-0.55, 2.86, 0);
  boat.add(ridge);

  // Front open lounge veranda with timber deck, corner pillars, railings, chairs & tea table
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 3.0), trimMat);
  deck.position.set(4.95, 0.9, 0);
  boat.add(deck);
  for (const [px, pz] of [[3.55, -1.35], [3.55, 1.35], [6.25, -1.35], [6.25, 1.35]]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.75, 8), darkWoodMat);
    col.position.set(px, 1.78, pz);
    boat.add(col);
  }
  // Lounge railing bars
  for (const pz of [-1.42, 1.42]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.08, 0.08), darkWoodMat);
    rail.position.set(4.9, 1.5, pz);
    boat.add(rail);
  }
  // Two lounge chairs & low tea table
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.42, 10), darkWoodMat);
  table.position.set(5.15, 1.18, 0);
  boat.add(table);
  for (const cz of [-0.72, 0.72]) {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.5), thatchMat);
    chair.position.set(4.8, 1.12, cz);
    boat.add(chair);
  }
  // Front shade awning
  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 3.1), thatchMat);
  awning.position.set(4.9, 2.66, 0);
  boat.add(awning);

  // Brass bow & stern lanterns + wooden steering rudder + wake foam strip
  const bowLamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), lanternMat);
  bowLamp.position.set(8.45, 2.08, 0);
  boat.add(bowLamp);
  const sternLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lanternMat);
  sternLamp.position.set(-8.35, 1.9, 0);
  boat.add(sternLamp);
  const rudder = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 0.12), darkWoodMat);
  rudder.position.set(-6.9, 0.15, 0);
  boat.add(rudder);
  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xeaf7fc, transparent: true, opacity: 0.42 });
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 2.6), wakeMat);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(-9.5, 0.08, 0);
  boat.add(wake);
  group.add(boat);

  // 2B. SECOND BACKWATER VESSEL: Traditional Malabar Wooden Fishing Vallam (Canoe)
  const vallam = new THREE.Group();
  const vShape = new THREE.Shape();
  vShape.moveTo(-4.2, 0.85);
  vShape.quadraticCurveTo(-2.6, -0.22, 0, -0.24);
  vShape.quadraticCurveTo(2.6, -0.22, 4.3, 0.92);
  vShape.lineTo(3.9, 1.04);
  vShape.quadraticCurveTo(2.2, 0.42, 0, 0.42);
  vShape.quadraticCurveTo(-2.2, 0.42, -3.85, 0.96);
  vShape.closePath();
  const vGeo = new THREE.ExtrudeGeometry(vShape, {
    depth: 1.05,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  vGeo.translate(0, 0, -0.525);
  const vHull = new THREE.Mesh(vGeo, darkWoodMat);
  vallam.add(vHull);
  for (const tx of [-1.4, 0, 1.4]) {
    const thwart = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 1.06), trimMat);
    thwart.position.set(tx, 0.48, 0);
    vallam.add(thwart);
  }
  const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.8, 6), thatchMat);
  oar.rotation.z = Math.PI / 2;
  oar.rotation.y = 0.35;
  oar.position.set(-0.2, 0.56, 0.58);
  vallam.add(oar);
  const vLamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), lanternMat);
  vLamp.position.set(3.95, 1.18, 0);
  vallam.add(vLamp);
  group.add(vallam);

  // 3. ATHIRAPPILLY-INSPIRED WATERFALL & MIST POOL (North-West Cliff!)
  const wfGroup = new THREE.Group();
  wfGroup.position.set(-36, 0.4, -133);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x566052, roughness: 0.96, flatShading: true });
  for (let i = 0; i < 6; i++) {
    const crag = new THREE.Mesh(new THREE.DodecahedronGeometry(5.8 + (i % 3) * 2.0, 1), rockMat);
    crag.position.set(-16 + i * 6.2, 4.4 + (i % 2) * 1.8, -3.5 + (i % 2) * 1.2);
    crag.scale.set(1.45, 0.95, 1.05);
    wfGroup.add(crag);
  }
  const cascadeMat = new THREE.MeshStandardMaterial({
    color: 0xdff5ff,
    emissive: 0x6ba7c2,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.82,
    roughness: 0.25,
  });
  const cascade1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 15.5, 0.65), cascadeMat);
  cascade1.position.set(-4.5, 7.6, 1.4);
  cascade1.rotation.x = 0.22;
  wfGroup.add(cascade1);
  const cascade2 = new THREE.Mesh(new THREE.BoxGeometry(5.4, 13.8, 0.6), cascadeMat);
  cascade2.position.set(4.5, 6.8, 1.6);
  cascade2.rotation.x = 0.26;
  wfGroup.add(cascade2);

  // Plunge pool
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(14, 24),
    new THREE.MeshStandardMaterial({ color: 0x1d7c86, roughness: 0.14, metalness: 0.18 })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.2, 7.5);
  wfGroup.add(pool);

  // Animated foam puffs
  const foamPuffs: THREE.Mesh[] = [];
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xeaf7fc, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 8; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1.4, 8, 6), foamMat);
    puff.position.set(-7 + i * 2.0, 0.9, 3.8 + (i % 2) * 1.4);
    wfGroup.add(puff);
    foamPuffs.push(puff);
  }
  group.add(wfGroup);

  // 4. SIMULATED 6-STAGE EVOLVING CONSTRUCTION SITE (beside Market Avenue!)
  const siteGroup = new THREE.Group();
  const siteX = 24;
  const siteZ = -10;
  siteGroup.position.set(siteX, groundHeightAt(siteX, siteZ), siteZ);

  const stageMeshes: THREE.Group[] = [];
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x9c4832, roughness: 0.9 });
  const concMat = new THREE.MeshStandardMaterial({ color: 0x8f9294, roughness: 0.86 });
  const yellowJcb = new THREE.MeshStandardMaterial({ color: 0xe6a825, roughness: 0.45, metalness: 0.25 });
  const safetyNet = new THREE.MeshStandardMaterial({ color: 0x268255, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0xe8b824, roughness: 0.5 });

  // Permanent safety fence & signboard
  const boardTex = tex.makeSignTexture('നിർമ്മാണ സ്ഥലം', 'HERITAGE VILLA PROJECT', '#3b2e1a', '#f7efe0', '#e6b85c');
  const board = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.4, 0.14), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.55 }));
  board.position.set(-4.2, 1.8, 6.2);
  siteGroup.add(board);
  for (const fx of [-5.8, 5.8]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 0.18), concMat);
    post.position.set(fx, 1.1, 6.2);
    siteGroup.add(post);
  }
  const tape = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.12, 0.06), tapeMat);
  tape.position.set(0, 1.0, 6.2);
  siteGroup.add(tape);

  for (let s = 0; s < 6; s++) {
    const st = new THREE.Group();
    if (s === 0) {
      // Plot clearing + JCB excavator silhouette + brick stacks
      const pad = new THREE.Mesh(new THREE.BoxGeometry(10, 0.12, 8.5), new THREE.MeshStandardMaterial({ color: 0x9c724d, roughness: 0.95 }));
      pad.position.y = 0.06;
      st.add(pad);
      const jcb = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.7, 1.8), yellowJcb);
      jcb.position.set(-1.5, 1.0, 0.5);
      st.add(jcb);
      const boom = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.35, 0.35), yellowJcb);
      boom.position.set(1.2, 2.2, 0.5);
      boom.rotation.z = 0.55;
      st.add(boom);
      const stack = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 1.6), brickMat);
      stack.position.set(3.2, 0.6, 2.2);
      st.add(stack);
    } else if (s === 1) {
      // Foundation trenches + rebar starter rods
      const fnd = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.75, 7.6), concMat);
      fnd.position.y = 0.35;
      st.add(fnd);
      for (const rx of [-3.8, 0, 3.8]) {
        for (const rz of [-3, 3]) {
          const rod = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.4, 0.32), new THREE.MeshStandardMaterial({ color: 0x6e3a22, roughness: 0.85 }));
          rod.position.set(rx, 1.4, rz);
          st.add(rod);
        }
      }
    } else if (s === 2) {
      // Ground floor slab + concrete mixer drum
      const base = new THREE.Mesh(new THREE.BoxGeometry(9.4, 3.2, 7.8), concMat);
      base.position.y = 1.6;
      st.add(base);
      const mixer = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 1.3, 10), yellowJcb);
      mixer.rotation.z = 0.6;
      mixer.position.set(-5.2, 0.9, 3.2);
      st.add(mixer);
    } else if (s === 3) {
      // Multi-story red-brick frame wrapped in green safety netting
      const frame = new THREE.Mesh(new THREE.BoxGeometry(9.4, 6.4, 7.8), brickMat);
      frame.position.y = 3.2;
      st.add(frame);
      const net = new THREE.Mesh(new THREE.BoxGeometry(9.8, 6.0, 8.2), safetyNet);
      net.position.y = 3.3;
      st.add(net);
    } else if (s === 4) {
      // Plastering primer + exterior ladders
      const walls = new THREE.Mesh(new THREE.BoxGeometry(9.4, 6.4, 7.8), new THREE.MeshStandardMaterial({ color: 0xe3e4df, roughness: 0.86 }));
      walls.position.y = 3.2;
      st.add(walls);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.35, 8.4), concMat);
      roof.position.y = 6.55;
      st.add(roof);
      const tilePile = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 1.6), brickMat);
      tilePile.position.set(3.2, 0.45, 5.0);
      st.add(tilePile);
    } else {
      // Completed contemporary Kerala villa with warm porch lamps!
      const walls = new THREE.Mesh(new THREE.BoxGeometry(9.4, 6.4, 7.8), new THREE.MeshStandardMaterial({ color: 0xf4ede0, roughness: 0.78 }));
      walls.position.y = 3.2;
      st.add(walls);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.32, 8.8), new THREE.MeshStandardMaterial({ color: 0x3b4852, roughness: 0.6 }));
      roof.position.y = 6.55;
      st.add(roof);
      const warmWin = new THREE.MeshStandardMaterial({ color: 0x2a3b47, emissive: 0xffc773, emissiveIntensity: 0.6, roughness: 0.2 });
      nightRegistry.windowMaterials.push(warmWin);
      for (const wx of [-2.4, 2.4]) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.6, 0.16), warmWin);
        w.position.set(wx, 4.6, 3.92);
        st.add(w);
      }
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.4, 0.16), teak);
      door.position.set(0, 1.2, 3.92);
      st.add(door);
    }
    st.visible = s === 2;
    siteGroup.add(st);
    stageMeshes.push(st);
  }
  group.add(siteGroup);

  // 5. Munnar Viewpoint Pavilion Platform
  const munnarY = groundHeightAt(118, -98);
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x7c746b, roughness: 0.88 });
  const viewDeck = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.2, 1.2, 8), deckMat);
  viewDeck.position.set(130, munnarY - 0.1, -104);
  group.add(viewDeck);
  const viewRoof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.2, 4), new THREE.MeshStandardMaterial({ color: 0x9b452d, roughness: 0.8 }));
  viewRoof.rotation.y = Math.PI / 4;
  viewRoof.position.set(130, munnarY + 3.8, -104);
  group.add(viewRoof);
  for (const [px, pz] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 8), teak);
    col.position.set(130 + px, munnarY + 1.8, -104 + pz);
    group.add(col);
  }

  let boatPhase = 0;

  return {
    group,
    setConstructionStage: (stage: number) => {
      const idx = Math.max(0, Math.min(5, Math.floor(stage)));
      for (let i = 0; i < stageMeshes.length; i++) {
        stageMeshes[i].visible = i === idx;
      }
    },
    update: (elapsed: number, dt: number) => {
      // Gently animate Chinese fishing nets dipping & rising
      for (let i = 0; i < fishingNetArms.length; i++) {
        fishingNetArms[i].rotation.z = Math.sin(elapsed * 0.4 + i * 1.4) * 0.12;
      }
      // Glide Kettuvallam houseboat & Malabar Fishing Vallam peacefully along the Alappuzha backwater canal
      boatPhase += dt * 0.08;
      const bx = 18 + Math.sin(boatPhase) * 32;
      const bz = canalCenterZ(bx);
      const nextX = 18 + Math.sin(boatPhase + 0.05) * 32;
      const nextZ = canalCenterZ(nextX);
      boat.position.set(bx, -0.32 + Math.sin(elapsed * 1.5) * 0.05, bz);
      boat.rotation.y = Math.atan2(-(nextZ - bz), nextX - bx);

      const vPhase = boatPhase + 2.4;
      const vx = -14 + Math.sin(vPhase * 1.15) * 26;
      const vz = canalCenterZ(vx) + 1.6;
      const nextVx = -14 + Math.sin((vPhase + 0.05) * 1.15) * 26;
      const nextVz = canalCenterZ(nextVx) + 1.6;
      vallam.position.set(vx, -0.22 + Math.sin(elapsed * 2.1 + 1.2) * 0.06, vz);
      vallam.rotation.y = Math.atan2(-(nextVz - vz), nextVx - vx);

      // Animate waterfall mist puffs
      for (let i = 0; i < foamPuffs.length; i++) {
        const s = 0.85 + 0.35 * Math.sin(elapsed * 2.2 + i * 0.9);
        foamPuffs[i].scale.set(s, s * 0.7, s);
        foamPuffs[i].position.y = 0.75 + Math.abs(Math.sin(elapsed * 1.8 + i)) * 0.85;
      }
    },
  };
}
