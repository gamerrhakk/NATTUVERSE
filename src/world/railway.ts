import * as THREE from 'three';
import { RAIL_X, CROSSING_Z_MAIN, CROSSING_Z_SOUTH, STATION_Z, canalCenterZ } from './coordinates';
import { CrossingState } from '../systems/construction';
import { buildArticulatedNpc, ArticulatedNpcRig } from './npcMesh';

export interface RailwaySystemRig {
  group: THREE.Group;
  setStationName: (nameEn: string, nameMl: string) => void;
  update: (crossing: CrossingState, elapsed: number) => void;
}

function makeStationBoardTexture(nameEn: string, nameMl: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f5c528';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#181818';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = '#111111';
  ctx.textAlign = 'center';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText(nameMl || 'എറണാകുളം', 256, 68);
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText((nameEn || 'KOCHI').toUpperCase(), 256, 114);
  ctx.font = '600 18px sans-serif';
  ctx.fillStyle = '#2d2d2d';
  ctx.fillText('SOUTHERN RAILWAY · PLATFORM 1', 256, 142);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildRailwaySystem(): RailwaySystemRig {
  const group = new THREE.Group();

  const ballastMat = new THREE.MeshStandardMaterial({ color: 0x62605d, roughness: 0.94 });
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x8e8d88, roughness: 0.9 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x9aa2a8, metalness: 0.86, roughness: 0.28 });
  const mastMat = new THREE.MeshStandardMaterial({ color: 0x5d646b, metalness: 0.7, roughness: 0.45 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xd93626, roughness: 0.45 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf2f0eb, roughness: 0.45 });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0x3a120e,
    emissive: 0xff2b1f,
    emissiveIntensity: 0,
    roughness: 0.2,
  });

  // Ballast bed along x = RAIL_X
  const ballast = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 300), ballastMat);
  ballast.position.set(RAIL_X, 0.04, 0);
  ballast.receiveShadow = true;
  group.add(ballast);

  // Dual steel rails
  for (const dx of [-0.95, 0.95]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 300), railMat);
    rail.position.set(RAIL_X + dx, 0.22, 0);
    group.add(rail);
  }

  // Concrete sleepers via InstancedMesh
  const sleeperCount = 190;
  const sleeperGeo = new THREE.BoxGeometry(3.2, 0.12, 0.34);
  const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < sleeperCount; i++) {
    dummy.position.set(RAIL_X, 0.16, -142 + i * 1.5);
    dummy.updateMatrix();
    sleepers.setMatrixAt(i, dummy.matrix);
  }
  sleepers.instanceMatrix.needsUpdate = true;
  sleepers.computeBoundingSphere();
  group.add(sleepers);

  // Steel Girder Rail Bridge frame over the Backwater Canal
  const cz = canalCenterZ(RAIL_X);
  const girderMat = new THREE.MeshStandardMaterial({ color: 0x3c4c57, metalness: 0.68, roughness: 0.42 });
  for (const dx of [-2.4, 2.4]) {
    const truss = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 24), girderMat);
    truss.position.set(RAIL_X + dx, 1.5, cz);
    group.add(truss);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.2, 1.8), new THREE.MeshStandardMaterial({ color: 0x7b7e80, roughness: 0.9 }));
    pier.position.set(RAIL_X + dx * 0.7, -1.0, cz);
    group.add(pier);
  }

  // Overhead catenary masts every 32m
  for (let z = -128; z <= 128; z += 32) {
    if (Math.abs(z - CROSSING_Z_MAIN) < 12 || Math.abs(z - CROSSING_Z_SOUTH) < 12) continue;
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.28, 7.6, 0.28), mastMat);
    mast.position.set(RAIL_X + 3.1, 3.8, z);
    group.add(mast);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 0.12), mastMat);
    arm.position.set(RAIL_X + 1.2, 6.8, z);
    group.add(arm);
  }
  // Catenary wire
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 280, 4), new THREE.MeshBasicMaterial({ color: 0x1a1e20 }));
  wire.rotation.x = Math.PI / 2;
  wire.position.set(RAIL_X, 6.45, 0);
  group.add(wire);

  // Level Crossing Boom Gates (Main & South Crossings)
  const gateArms: { pivot: THREE.Group; side: number }[] = [];
  for (const crossZ of [CROSSING_Z_MAIN, CROSSING_Z_SOUTH]) {
    for (const side of [-1, 1]) {
      const postX = RAIL_X + side * 6.4;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.3, 8), mastMat);
      post.position.set(postX, 1.15, crossZ + side * 6.2);
      group.add(post);

      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), beaconMat);
      beacon.position.set(postX, 2.65, crossZ + side * 6.2);
      group.add(beacon);

      const pivot = new THREE.Group();
      pivot.position.set(postX, 1.45, crossZ + side * 6.2);
      // Striped red/white boom arm reaching across the road
      const armLen = 11.2;
      for (let s = 0; s < 8; s++) {
        const seg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, armLen / 8), s % 2 === 0 ? redMat : whiteMat);
        seg.position.set(0, 0, -side * (s + 0.5) * (armLen / 8));
        pivot.add(seg);
      }
      group.add(pivot);
      gateArms.push({ pivot, side });
    }
  }

  // Sculpted Kerala Vande-Express Train Consist (Aerodynamic Lead + Coaches + Rear Cab)
  const train = new THREE.Group();
  const bodyWhite = new THREE.MeshPhysicalMaterial({ color: 0xf2f4f6, roughness: 0.24, metalness: 0.34, clearcoat: 0.85 });
  const stripeOrange = new THREE.MeshPhysicalMaterial({ color: 0xdd6822, roughness: 0.28, metalness: 0.26, clearcoat: 0.72 });
  const stripeCharcoal = new THREE.MeshStandardMaterial({ color: 0x1e252c, roughness: 0.42, metalness: 0.35 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xc2c8ce, roughness: 0.46, metalness: 0.38 });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x162430,
    roughness: 0.14,
    metalness: 0.65,
    emissive: 0xffd796,
    emissiveIntensity: 0.55,
  });
  const cabGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x101c26, roughness: 0.08, metalness: 0.7, clearcoat: 1.0 });
  const bogieMat = new THREE.MeshStandardMaterial({ color: 0x26292c, roughness: 0.78, metalness: 0.35 });
  const steelWheelMat = new THREE.MeshStandardMaterial({ color: 0x9fa7ae, roughness: 0.28, metalness: 0.88 });
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xfff8e6, emissive: 0xfff0c2, emissiveIntensity: 2.2 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0xcc2018, emissive: 0xff281c, emissiveIntensity: 1.8 });

  const buildNoseCab = (dir: 1 | -1): THREE.Group => {
    const cab = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.78);
    shape.lineTo(3.45, 0.92);
    shape.lineTo(3.85, 1.38);
    shape.lineTo(2.9, 2.35);
    shape.lineTo(1.55, 3.38);
    shape.lineTo(0, 3.92);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 2.75,
      bevelEnabled: true,
      bevelThickness: 0.22,
      bevelSize: 0.18,
      bevelSegments: 3,
    });
    geo.translate(0, 0, -1.375);
    geo.rotateY(dir === 1 ? -Math.PI / 2 : Math.PI / 2);
    geo.computeVertexNormals();
    const noseMesh = new THREE.Mesh(geo, bodyWhite);
    noseMesh.castShadow = true;
    cab.add(noseMesh);

    // Orange aero swoop mask & recessed dark cockpit windshield
    const mask = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.42, 2.15), stripeOrange);
    mask.position.set(0, 1.48, dir * 1.65);
    cab.add(mask);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.92, 0.24), cabGlassMat);
    windshield.position.set(0, 2.78, dir * 2.1);
    windshield.rotation.x = dir * -0.56;
    cab.add(windshield);
    // Windshield wiper
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.78, 0.05), bogieMat);
    wiper.position.set(0, 2.74, dir * 2.24);
    wiper.rotation.x = dir * -0.56;
    cab.add(wiper);
    // Twin LED headlamps (front) or crimson marker taillights (rear)
    const lightMat = dir === 1 ? hlMat : tlMat;
    for (const lx of [-0.92, 0.92]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.18), lightMat);
      lamp.position.set(lx, 1.48, dir * 3.55);
      cab.add(lamp);
    }
    // Lower cowcatcher / aero skirt
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.42, 1.6), stripeCharcoal);
    skirt.position.set(0, 0.72, dir * 2.55);
    cab.add(skirt);
    return cab;
  };

  const coachCount = 5;
  const coachLen = 13.5;
  const gap = 0.7;
  const slidingDoors: { mesh: THREE.Mesh; baseZ: number; dir: number }[] = [];
  const alignedDoorOffsetsZ: number[] = [];
  for (let i = 0; i < coachCount; i++) {
    const czPos = (i - 2) * (coachLen + gap);
    alignedDoorOffsetsZ.push(czPos - 5.85, czPos + 5.85);
    const coach = new THREE.Group();
    coach.position.set(0, 0, czPos);

    // Lower chassis skirt + painted aluminium hull
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.36, coachLen - 0.1), stripeCharcoal);
    chassis.position.y = 0.68;
    coach.add(chassis);

    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.18, 3.08, coachLen), bodyWhite);
    hull.position.y = 2.38;
    hull.castShadow = true;
    coach.add(hull);

    // Signature orange + charcoal aerodynamic waist stripes
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.42, coachLen + 0.04), stripeOrange);
    stripe.position.y = 1.42;
    coach.add(stripe);
    const winTrim = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.12, coachLen - 0.4), stripeCharcoal);
    winTrim.position.y = 2.66;
    coach.add(winTrim);

    // Individual framed tinted passenger windows with warm interior glow
    for (let wz = -4.6; wz <= 4.6; wz += 1.54) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(3.24, 0.82, 1.18), windowMat);
      win.position.set(0, 2.66, wz);
      coach.add(win);
    }

    // Recessed automatic sliding passenger doors at both coach ends
    for (const dz of [-5.85, 5.85]) {
      // Dark interior vestibule opening visible when doors slide open
      const doorway = new THREE.Mesh(new THREE.BoxGeometry(3.19, 2.08, 0.88), bogieMat);
      doorway.position.set(0, 1.98, dz);
      coach.add(doorway);
      const door = new THREE.Mesh(new THREE.BoxGeometry(3.22, 2.15, 0.9), stripeOrange);
      door.position.set(0, 1.98, dz);
      coach.add(door);
      const doorWin = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.72, 0.54), cabGlassMat);
      doorWin.position.set(0, 2.55, dz);
      coach.add(doorWin);
      slidingDoors.push({ mesh: door, baseZ: dz, dir: dz < 0 ? 1 : -1 });
      slidingDoors.push({ mesh: doorWin, baseZ: dz, dir: dz < 0 ? 1 : -1 });
    }

    // Curved roof fairing + dual HVAC AC pods
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.34, coachLen - 0.15), roofMat);
    roof.position.y = 4.06;
    coach.add(roof);
    for (const az of [-3.4, 3.4]) {
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.32, 2.2), stripeCharcoal);
      hvac.position.set(0, 4.32, az);
      coach.add(hvac);
    }

    // Accordion rubber gangway connector between coaches
    if (i < coachCount - 1) {
      const gangway = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.9, gap + 0.18), bogieMat);
      gangway.position.set(0, 2.32, coachLen * 0.5 + gap * 0.5);
      coach.add(gangway);
    }

    // Detailed bogies with twin steel flanged wheelsets
    for (const bz of [-4.2, 4.2]) {
      const bogie = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.44, 2.4), bogieMat);
      bogie.position.set(0, 0.56, bz);
      coach.add(bogie);
      for (const wz of [-0.78, 0.78]) {
        for (const wx of [-0.95, 0.95]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 14), steelWheelMat);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(wx, 0.42, bz + wz);
          coach.add(wheel);
        }
      }
    }

    // Diamond overhead pantograph reaching up to catenary wire on coach #2
    if (i === 2) {
      const pBase = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.16, 1.4), bogieMat);
      pBase.position.set(0, 4.3, 0);
      coach.add(pBase);
      for (const s of [-1, 1]) {
        const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.08), stripeOrange);
        lowerArm.position.set(0, 4.82, s * 0.36);
        lowerArm.rotation.x = s * 0.52;
        coach.add(lowerArm);
        const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.12, 0.07), steelWheelMat);
        upperArm.position.set(0, 5.66, s * 0.28);
        upperArm.rotation.x = -s * 0.46;
        coach.add(upperArm);
      }
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.06, 0.14), steelWheelMat);
      shoe.position.set(0, 6.22, 0);
      coach.add(shoe);
    }

    // Aerodynamic nose cabs on BOTH ends (lead and rear!)
    if (i === coachCount - 1) {
      const frontCab = buildNoseCab(1);
      frontCab.position.set(0, 0, coachLen * 0.5 - 0.12);
      coach.add(frontCab);
    } else if (i === 0) {
      const rearCab = buildNoseCab(-1);
      rearCab.position.set(0, 0, -coachLen * 0.5 + 0.12);
      coach.add(rearCab);
    }

    train.add(coach);
  }
  train.position.set(RAIL_X, 0.22, -200);
  train.visible = false;
  group.add(train);

  // =========================================================================
  // KERALA HERITAGE RAILWAY STATION (Platform flush along WEST side of track!)
  // =========================================================================
  const station = new THREE.Group();
  const platformLen = 50;
  const platformW = 6.2;
  const platformY = 0.92;
  const platX = RAIL_X - 4.75; // Right edge at RAIL_X - 1.65 (flush next to coach width 3.18 / 2 = 1.59!)
  station.position.set(platX, 0, STATION_Z);

  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xbcbab2, roughness: 0.92 });
  const tactileMat = new THREE.MeshStandardMaterial({ color: 0xf4c428, roughness: 0.65 });
  const heritageGreenMat = new THREE.MeshStandardMaterial({ color: 0x1e5c45, roughness: 0.52, metalness: 0.25 });
  const creamWallMat = new THREE.MeshStandardMaterial({ color: 0xf0e8d4, roughness: 0.8 });
  const tileRoofMat = new THREE.MeshStandardMaterial({ color: 0xa6442d, roughness: 0.72 });
  const steelRoofMat = new THREE.MeshStandardMaterial({ color: 0x89989e, roughness: 0.45, metalness: 0.55 });
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x6b4125, roughness: 0.76 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: 0xffd180,
    emissiveIntensity: 1.5,
  });

  // Main raised concrete platform + yellow tactile safety strip
  const platSlab = new THREE.Mesh(new THREE.BoxGeometry(platformW, platformY, platformLen), concreteMat);
  platSlab.position.set(0, platformY * 0.5, 0);
  platSlab.receiveShadow = true;
  platSlab.castShadow = true;
  station.add(platSlab);

  const yellowLine = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, platformLen - 0.6), tactileMat);
  yellowLine.position.set(platformW * 0.5 - 0.48, platformY + 0.02, 0);
  station.add(yellowLine);

  // North & South sloped exit ramps down to town ground level
  for (const rz of [-1, 1]) {
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(platformW - 0.4, 0.26, 6.2), concreteMat);
    ramp.position.set(-0.2, platformY * 0.42, rz * (platformLen * 0.5 + 2.8));
    ramp.rotation.x = rz * 0.16;
    station.add(ramp);
  }

  // Green & Cream Steel Truss Platform Canopy (spans 32m centered on station)
  for (let pz = -14; pz <= 14; pz += 7) {
    for (const px of [-2.2, 2.0]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.85, 8), heritageGreenMat);
      col.position.set(px, platformY + 1.92, pz);
      col.castShadow = true;
      station.add(col);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), creamWallMat);
      collar.position.set(px, platformY + 0.17, pz);
      station.add(collar);
    }
    const truss = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.22, 0.2), heritageGreenMat);
    truss.position.set(-0.1, platformY + 3.85, pz);
    station.add(truss);
    // Warm hanging platform lamp
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), lampGlowMat);
    lamp.position.set(0.1, platformY + 3.56, pz);
    station.add(lamp);
  }
  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.18, 34), steelRoofMat);
  canopyRoof.position.set(0.1, platformY + 4.18, 0);
  canopyRoof.rotation.z = -0.09;
  canopyRoof.castShadow = true;
  station.add(canopyRoof);
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 34), heritageGreenMat);
  fascia.position.set(3.22, platformY + 3.9, 0);
  station.add(fascia);

  // Iconic Black-on-Yellow Kerala Station Nameboards (facing track & facing town)
  let stationBoardTex: THREE.CanvasTexture | null = makeStationBoardTexture('FORT KOCHI', 'ഫോർട്ട് കൊച്ചി');
  const boardMat = new THREE.MeshStandardMaterial({ map: stationBoardTex, roughness: 0.45 });
  const boardGeo = new THREE.BoxGeometry(0.16, 1.35, 4.4);
  const mainBoard = new THREE.Mesh(boardGeo, boardMat);
  mainBoard.position.set(1.6, platformY + 2.35, -18.5);
  station.add(mainBoard);
  const southBoard = mainBoard.clone();
  southBoard.position.set(1.6, platformY + 2.35, 18.5);
  station.add(southBoard);
  for (const bz of [-18.5, 18.5]) {
    for (const dz of [-1.75, 1.75]) {
      const bPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.2, 6), heritageGreenMat);
      bPost.position.set(1.6, platformY + 1.0, bz + dz);
      station.add(bPost);
    }
  }

  // Ticket Counter & Station Master Office Building behind canopy
  const hallW = 4.6;
  const hallL = 14.5;
  const hall = new THREE.Mesh(new THREE.BoxGeometry(hallW, 3.6, hallL), creamWallMat);
  hall.position.set(-platformW * 0.5 - hallW * 0.5 + 0.1, 1.8, 0);
  hall.castShadow = true;
  hall.receiveShadow = true;
  station.add(hall);
  const hallRoof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 1.8, 4), tileRoofMat);
  hallRoof.rotation.y = Math.PI / 4;
  hallRoof.scale.set(1.0, 1.0, 2.55);
  hallRoof.position.set(-platformW * 0.5 - hallW * 0.5 + 0.1, 4.45, 0);
  hallRoof.castShadow = true;
  station.add(hallRoof);
  const ticketGlow = new THREE.MeshStandardMaterial({
    color: 0xffe4a8,
    emissive: 0xffc66e,
    emissiveIntensity: 0.72,
  });
  for (const wz of [-4.2, 0, 4.2]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 1.85), ticketGlow);
    win.position.set(-platformW * 0.5 + 0.14, platformY + 1.25, wz);
    station.add(win);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.55, 2.05), heritageGreenMat);
    frame.position.set(-platformW * 0.5 + 0.08, platformY + 1.25, wz);
    station.add(frame);
  }

  // Double-sided hanging vintage station clock
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 16), heritageGreenMat);
  clockRim.rotation.z = Math.PI / 2;
  clockRim.position.set(1.0, platformY + 3.2, 0);
  station.add(clockRim);
  const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.19, 16), creamWallMat);
  clockFace.rotation.z = Math.PI / 2;
  clockFace.position.set(1.0, platformY + 3.2, 0);
  station.add(clockFace);

  // Teak & Cast-Iron Platform Benches
  for (const bz of [-10.5, -3.5, 3.5, 10.5]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 2.2), teakMat);
    seat.position.set(-1.3, platformY + 0.46, bz);
    station.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 2.2), teakMat);
    back.position.set(-1.55, platformY + 0.72, bz);
    station.add(back);
    for (const lz of [-0.9, 0.9]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.46, 0.08), heritageGreenMat);
      leg.position.set(-1.3, platformY + 0.23, bz + lz);
      station.add(leg);
    }
  }

  group.add(station);

  // =========================================================================
  // ANIMATED PLATFORM COMMUTERS (Walking, Boarding INTO train & Alighting OUT!)
  // =========================================================================
  interface StationPassenger {
    npc: ArticulatedNpcRig;
    mode: 'board' | 'alight' | 'stroll';
    waitX: number; // local X on station platform
    waitZ: number; // local Z on station platform
    doorZ: number; // local Z aligned with train coach door when train is stopped at STATION_Z!
    phase: number;
    speed: number;
  }
  const stationPassengers: StationPassenger[] = [];
  // Train doors relative to STATION_Z are at alignedDoorOffsetsZ; pick doors inside platform (-20..+20)
  const platformDoorsZ = alignedDoorOffsetsZ.filter((dz) => Math.abs(dz) <= 19);
  const doorChoices = platformDoorsZ.length > 0 ? platformDoorsZ : [-8.3, -5.85, 5.85, 8.3];

  const paxDefs: { role: 'commuter' | 'woman' | 'tourist' | 'worker'; mode: 'board' | 'alight' | 'stroll'; waitX: number; waitZ: number; doorIdx: number }[] = [
    { role: 'commuter', mode: 'board', waitX: 0.4, waitZ: -10.0, doorIdx: 0 },
    { role: 'woman', mode: 'board', waitX: 0.2, waitZ: -4.2, doorIdx: 1 },
    { role: 'tourist', mode: 'board', waitX: 0.5, waitZ: 4.5, doorIdx: 2 % doorChoices.length },
    { role: 'worker', mode: 'board', waitX: 0.1, waitZ: 10.2, doorIdx: 3 % doorChoices.length },
    { role: 'woman', mode: 'alight', waitX: -0.9, waitZ: -12.0, doorIdx: 0 },
    { role: 'commuter', mode: 'alight', waitX: -1.1, waitZ: 1.2, doorIdx: 1 },
    { role: 'tourist', mode: 'alight', waitX: -0.8, waitZ: 8.8, doorIdx: 2 % doorChoices.length },
    { role: 'commuter', mode: 'stroll', waitX: -0.4, waitZ: -1.5, doorIdx: 0 },
    { role: 'woman', mode: 'stroll', waitX: -0.6, waitZ: 13.5, doorIdx: 0 },
  ];

  paxDefs.forEach((pd, i) => {
    const npc = buildArticulatedNpc(pd.role, i + 10);
    npc.group.position.set(pd.waitX, platformY, pd.waitZ);
    station.add(npc.group);
    stationPassengers.push({
      npc,
      mode: pd.mode,
      waitX: pd.waitX,
      waitZ: pd.waitZ,
      doorZ: doorChoices[pd.doorIdx % doorChoices.length],
      phase: i * 1.4,
      speed: 1.0 + (i % 3) * 0.18,
    });
  });

  const doorThresholdX = platformW * 0.5 + 0.12; // Exact edge stepping onto train coach doorway!

  return {
    group,
    setStationName: (nameEn: string, nameMl: string) => {
      const next = makeStationBoardTexture(nameEn, nameMl);
      boardMat.map = next;
      boardMat.needsUpdate = true;
      if (stationBoardTex) stationBoardTex.dispose();
      stationBoardTex = next;
    },
    update: (crossing: CrossingState, elapsed: number) => {
      train.visible = crossing.trainVisible;
      train.position.z = crossing.trainZ;

      // Slide coach doors smoothly when stopped at station
      for (const sd of slidingDoors) {
        sd.mesh.position.z = sd.baseZ + sd.dir * crossing.doorOpenAmount * 0.72;
      }

      // Animate articulated station passengers: stroll -> board INSIDE -> alight & walk away!
      const sp = crossing.stopProgress;
      for (const p of stationPassengers) {
        if (p.mode === 'stroll' || !crossing.stationStopped) {
          if (p.mode === 'alight' && !crossing.stationStopped) {
            // Alighting passengers vanish into arriving train just before stop so they step out fresh!
            p.npc.group.visible = crossing.cycleTime < 38 || crossing.cycleTime > 53;
            const walkAway = Math.sin(elapsed * 0.65 + p.phase) * 3.8;
            p.npc.group.position.set(p.waitX, platformY, p.waitZ + walkAway);
            p.npc.group.rotation.y = Math.cos(elapsed * 0.65 + p.phase) >= 0 ? 0 : Math.PI;
            p.npc.setWalkPose(elapsed * 4.5 + p.phase, 0.42);
          } else {
            p.npc.group.visible = true;
            const strollOff = Math.sin(elapsed * 0.5 + p.phase) * 2.4;
            const moving = Math.abs(Math.cos(elapsed * 0.5 + p.phase)) > 0.2;
            p.npc.group.position.set(p.waitX, platformY, p.waitZ + strollOff);
            p.npc.group.rotation.y = crossing.trainVisible
              ? Math.PI / 2 // face arriving train!
              : Math.cos(elapsed * 0.5 + p.phase) >= 0
              ? 0
              : Math.PI;
            p.npc.setWalkPose(elapsed * 4.2 + p.phase, moving && !crossing.trainVisible ? 0.36 : 0.04);
          }
          continue;
        }

        // Train IS stopped at station!
        if (p.mode === 'board') {
          if (sp < 0.55) {
            // Walk across platform toward aligned coach door & STEP UP inside!
            const t = Math.max(0, Math.min(1, (sp - 0.08) / 0.42));
            const curX = p.waitX + (doorThresholdX - p.waitX) * t;
            const curZ = p.waitZ + (p.doorZ - p.waitZ) * t;
            const stepY = t > 0.78 ? ((t - 0.78) / 0.22) * 0.28 : 0;
            p.npc.group.visible = true;
            p.npc.group.position.set(curX, platformY + stepY, curZ);
            p.npc.group.rotation.y = Math.atan2(doorThresholdX - p.waitX, p.doorZ - p.waitZ);
            p.npc.setWalkPose(elapsed * 6.8 + p.phase, t > 0 ? 0.52 : 0.04);
          } else {
            // Inside the train coach!
            p.npc.group.visible = false;
          }
        } else if (p.mode === 'alight') {
          if (sp < 0.14) {
            // Still inside coach waiting for doors to slide open
            p.npc.group.visible = false;
          } else {
            // Step DOWN out of coach door onto platform and walk toward Ticket Hall exit!
            const t = Math.max(0, Math.min(1, (sp - 0.14) / 0.68));
            const exitX = -2.2;
            const exitZ = p.doorZ + (p.phase > 18 ? 4 : -4);
            const curX = doorThresholdX + (exitX - doorThresholdX) * t;
            const curZ = p.doorZ + (exitZ - p.doorZ) * t;
            const stepDownY = t < 0.22 ? (1 - t / 0.22) * 0.28 : 0;
            p.npc.group.visible = true;
            p.npc.group.position.set(curX, platformY + stepDownY, curZ);
            p.npc.group.rotation.y = Math.atan2(exitX - doorThresholdX, exitZ - p.doorZ);
            p.npc.setWalkPose(elapsed * 6.5 + p.phase, 0.5);
          }
        }
      }

      for (const g of gateArms) {
        // 0 = vertical open (Math.PI/2 tilted up), 1 = horizontal closed
        g.pivot.rotation.x = g.side * (1 - crossing.gateAngle) * 1.42;
      }
      beaconMat.emissiveIntensity = crossing.warningActive ? (Math.sin(elapsed * 9) > 0 ? 3.2 : 0.3) : 0;
    },
  };
}
