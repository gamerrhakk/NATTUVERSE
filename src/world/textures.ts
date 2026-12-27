import * as THREE from 'three';

export interface ProceduralTexturePack {
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  cobbleMap: THREE.CanvasTexture;
  gravelMap: THREE.CanvasTexture;
  sandMap: THREE.CanvasTexture;
  tileRoofMap: THREE.CanvasTexture;
  tileRoofBump: THREE.CanvasTexture;
  lateriteMap: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  windowMap: THREE.CanvasTexture;
  interlockMap: THREE.CanvasTexture;
  plateMap: THREE.CanvasTexture;
  dangerPlateMap: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  palmFrondMap: THREE.CanvasTexture;
  leafClusterMap: THREE.CanvasTexture;
  bananaLeafMap: THREE.CanvasTexture;
  makeSignTexture: (titleMl: string, titleEn: string, bg: string, fg: string, accent: string) => THREE.CanvasTexture;
  makeHighwayBoardTexture: (
    titleMl: string,
    titleEn: string,
    district: string,
    gpsText: string,
    elevText: string,
    neighbors: { name: string; km: number }[]
  ) => THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTexturePack {
  const disposables: THREE.Texture[] = [];

  const track = (tex: THREE.CanvasTexture, isColor: boolean, repeatX = 1, repeatY = 1) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = Math.min(8, maxAnisotropy);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    disposables.push(tex);
    return tex;
  };

  // 1. Kerala Monsoon Asphalt (aggregate grain + faded dashed center + edge lines)
  const asphaltCanvas = document.createElement('canvas');
  asphaltCanvas.width = 512;
  asphaltCanvas.height = 512;
  const actx = asphaltCanvas.getContext('2d')!;
  actx.fillStyle = '#33383c';
  actx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6000; i++) {
    const x = (i * 73) % 512;
    const y = (i * 197 + ((i >> 4) * 31)) % 512;
    const v = 42 + ((i * 17) % 28);
    actx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    actx.fillRect(x, y, 2, 2);
  }
  // Subtle wheel tracks
  actx.fillStyle = 'rgba(20, 22, 24, 0.28)';
  actx.fillRect(110, 0, 75, 512);
  actx.fillRect(327, 0, 75, 512);
  // Edge white lines
  actx.fillStyle = 'rgba(235, 232, 220, 0.78)';
  actx.fillRect(20, 0, 12, 512);
  actx.fillRect(480, 0, 12, 512);
  // Dashed yellow/cream center line
  actx.fillStyle = 'rgba(236, 200, 96, 0.85)';
  actx.fillRect(250, 24, 12, 160);
  actx.fillRect(250, 280, 12, 160);
  const asphaltMap = track(new THREE.CanvasTexture(asphaltCanvas), true, 1, 1);

  const asphaltBumpCanvas = document.createElement('canvas');
  asphaltBumpCanvas.width = 256;
  asphaltBumpCanvas.height = 256;
  const abctx = asphaltBumpCanvas.getContext('2d')!;
  abctx.fillStyle = '#808080';
  abctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    const x = (i * 53) % 256;
    const y = (i * 131 + ((i >> 3) * 19)) % 256;
    const g = 95 + ((i * 37) % 70);
    abctx.fillStyle = `rgb(${g},${g},${g})`;
    abctx.fillRect(x, y, 2, 2);
  }
  const asphaltBump = track(new THREE.CanvasTexture(asphaltBumpCanvas), false, 1, 1);

  // 2. Fort Kochi Cobblestone Promenade
  const cobCanvas = document.createElement('canvas');
  cobCanvas.width = 256;
  cobCanvas.height = 256;
  const cctx = cobCanvas.getContext('2d')!;
  cctx.fillStyle = '#5c544b';
  cctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 16; row++) {
    const y = row * 16;
    const off = (row % 2) * 16;
    for (let col = -1; col < 9; col++) {
      const x = col * 32 + off;
      const tone = 112 + (((row * 13 + col * 29) & 7) * 6);
      cctx.fillStyle = `rgb(${tone + 12}, ${tone + 2}, ${tone - 10})`;
      cctx.fillRect(x + 2, y + 2, 28, 12);
    }
  }
  const cobbleMap = track(new THREE.CanvasTexture(cobCanvas), true, 1, 1);

  // 3. Laterite / Estate Gravel Track
  const gravCanvas = document.createElement('canvas');
  gravCanvas.width = 256;
  gravCanvas.height = 256;
  const gctx = gravCanvas.getContext('2d')!;
  gctx.fillStyle = '#8d563c';
  gctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3600; i++) {
    const x = (i * 97) % 256;
    const y = (i * 151 + (i >> 2) * 13) % 256;
    const r = 110 + ((i * 23) % 60);
    gctx.fillStyle = `rgb(${r},${Math.round(r * 0.56)},${Math.round(r * 0.36)})`;
    gctx.fillRect(x, y, 3, 3);
  }
  const gravelMap = track(new THREE.CanvasTexture(gravCanvas), true, 1, 1);

  // 3b. Firm Golden Drive-in Beach Sand (damp wet shoreline tone + subtle tire grooves)
  const sandCanvas = document.createElement('canvas');
  sandCanvas.width = 256;
  sandCanvas.height = 256;
  const sandCtx = sandCanvas.getContext('2d')!;
  const sGrad = sandCtx.createLinearGradient(0, 0, 256, 0);
  sGrad.addColorStop(0, '#9c8660'); // wetter dark sand near surf
  sGrad.addColorStop(0.55, '#c4ad80');
  sGrad.addColorStop(1, '#d8c499'); // drier golden shore edge
  sandCtx.fillStyle = sGrad;
  sandCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const x = (i * 83) % 256;
    const y = (i * 179 + (i >> 3) * 17) % 256;
    const dark = (i & 1) === 0;
    sandCtx.fillStyle = dark ? 'rgba(92,72,44,0.16)' : 'rgba(255,244,218,0.18)';
    sandCtx.fillRect(x, y, 2, 2);
  }
  // Subtle coastal vehicle tire tracks along driving line
  sandCtx.fillStyle = 'rgba(110,88,54,0.18)';
  sandCtx.fillRect(72, 0, 18, 256);
  sandCtx.fillRect(154, 0, 18, 256);
  const sandMap = track(new THREE.CanvasTexture(sandCanvas), true, 1, 1);

  // 4. Mangalore Terracotta Clay Tile Roof
  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = 256;
  tileCanvas.height = 256;
  const tctx = tileCanvas.getContext('2d')!;
  tctx.fillStyle = '#8f3f29';
  tctx.fillRect(0, 0, 256, 256);
  const tileBumpCanvas = document.createElement('canvas');
  tileBumpCanvas.width = 256;
  tileBumpCanvas.height = 256;
  const tbctx = tileBumpCanvas.getContext('2d')!;
  tbctx.fillStyle = '#606060';
  tbctx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 10; row++) {
    const y = row * 26;
    for (let col = 0; col < 16; col++) {
      const x = col * 16;
      const shade = ((row * 17 + col * 31) % 28) - 14;
      const grad = tctx.createLinearGradient(x, y, x + 16, y);
      grad.addColorStop(0, `rgb(${132 + shade},${58 + shade * 0.4},${36 + shade * 0.3})`);
      grad.addColorStop(0.5, `rgb(${178 + shade},${82 + shade * 0.5},${52 + shade * 0.3})`);
      grad.addColorStop(1, `rgb(${115 + shade},${48 + shade * 0.4},${30 + shade * 0.3})`);
      tctx.fillStyle = grad;
      tctx.fillRect(x, y, 16, 24);
      tctx.fillStyle = 'rgba(42,18,10,0.45)';
      tctx.fillRect(x, y + 23, 16, 3);

      const bgrad = tbctx.createLinearGradient(x, y, x + 16, y);
      bgrad.addColorStop(0, '#383838');
      bgrad.addColorStop(0.5, '#d8d8d8');
      bgrad.addColorStop(1, '#383838');
      tbctx.fillStyle = bgrad;
      tbctx.fillRect(x, y, 16, 24);
    }
  }
  const tileRoofMap = track(new THREE.CanvasTexture(tileCanvas), true, 2, 2);
  const tileRoofBump = track(new THREE.CanvasTexture(tileBumpCanvas), false, 2, 2);

  // 5. Exposed Laterite (Vettukallu) Compound Wall
  const latCanvas = document.createElement('canvas');
  latCanvas.width = 256;
  latCanvas.height = 128;
  const lctx = latCanvas.getContext('2d')!;
  lctx.fillStyle = '#9c7d6b';
  lctx.fillRect(0, 0, 256, 128);
  for (let row = 0; row < 4; row++) {
    const y = row * 32;
    const off = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + off;
      const d = ((row * 19 + col * 11) & 3) * 8;
      lctx.fillStyle = `rgb(${152 - d},${78 - d * 0.5},${56 - d * 0.4})`;
      lctx.fillRect(x + 2, y + 2, 60, 28);
    }
  }
  const lateriteMap = track(new THREE.CanvasTexture(latCanvas), true, 2, 1);

  // 6. Lush Kerala Terrain Ground Noise Texture
  const grCanvas = document.createElement('canvas');
  grCanvas.width = 256;
  grCanvas.height = 256;
  const grctx = grCanvas.getContext('2d')!;
  grctx.fillStyle = '#e5e9df'; // tinted by vertexColors!
  grctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    const x = (i * 83) % 256;
    const y = (i * 127 + (i >> 3) * 17) % 256;
    const v = 212 + ((i * 29) % 36);
    grctx.fillStyle = `rgb(${v - 4},${v + 2},${v - 8})`;
    grctx.fillRect(x, y, 4, 4);
  }
  const grassMap = track(new THREE.CanvasTexture(grCanvas), true, 28, 28);

  // 7. Soft Radial Contact Shadow Disc
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const sctx = shCanvas.getContext('2d')!;
  const rg = sctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  rg.addColorStop(0, 'rgba(8, 12, 10, 0.72)');
  rg.addColorStop(0.55, 'rgba(8, 12, 10, 0.34)');
  rg.addColorStop(1, 'rgba(8, 12, 10, 0.0)');
  sctx.fillStyle = rg;
  sctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  disposables.push(contactShadow);

  // 8. Bilingual Malayalam + English Signboard Generator
  const makeSignTexture = (titleMl: string, titleEn: string, bg: string, fg: string, accent: string) => {
    const sc = document.createElement('canvas');
    sc.width = 512;
    sc.height = 160;
    const ctx = sc.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 46px "Noto Sans Malayalam", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(titleMl, 256, 62);
    ctx.fillStyle = accent;
    ctx.font = 'bold 34px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(titleEn, 256, 118);
    const tex = new THREE.CanvasTexture(sc);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, maxAnisotropy);
    disposables.push(tex);
    return tex;
  };

  // 9. Detailed Kerala Mullioned Window Texture (glass reflection + teak crossbars + curtains)
  const wCanvas = document.createElement('canvas');
  wCanvas.width = 128;
  wCanvas.height = 128;
  const wctx = wCanvas.getContext('2d')!;
  const wg = wctx.createLinearGradient(0, 0, 128, 128);
  wg.addColorStop(0, '#1f3644');
  wg.addColorStop(0.5, '#3b5c70');
  wg.addColorStop(1, '#1a2b36');
  wctx.fillStyle = wg;
  wctx.fillRect(0, 0, 128, 128);
  // Subtle cream curtain edges
  wctx.fillStyle = 'rgba(240, 224, 195, 0.25)';
  wctx.fillRect(6, 6, 20, 116);
  wctx.fillRect(102, 6, 20, 116);
  // Diagonal glass reflection glint
  wctx.fillStyle = 'rgba(215, 240, 255, 0.22)';
  wctx.beginPath();
  wctx.moveTo(16, 110);
  wctx.lineTo(72, 16);
  wctx.lineTo(94, 16);
  wctx.lineTo(38, 110);
  wctx.closePath();
  wctx.fill();
  // Dark teak outer frame & inner mullions
  wctx.strokeStyle = '#3b2416';
  wctx.lineWidth = 10;
  wctx.strokeRect(4, 4, 120, 120);
  wctx.lineWidth = 6;
  wctx.beginPath();
  wctx.moveTo(64, 0);
  wctx.lineTo(64, 128);
  wctx.moveTo(0, 64);
  wctx.lineTo(128, 64);
  wctx.stroke();
  const windowMap = track(new THREE.CanvasTexture(wCanvas), true, 1, 1);

  // 10. Kerala Courtyard Interlock Brick Paving (Muttam grey/terracotta)
  const ilCanvas = document.createElement('canvas');
  ilCanvas.width = 128;
  ilCanvas.height = 128;
  const ictx = ilCanvas.getContext('2d')!;
  ictx.fillStyle = '#5a5a58';
  ictx.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const red = (r + c) % 3 === 0;
      ictx.fillStyle = red ? '#8f5949' : '#7b8082';
      ictx.fillRect(c * 16 + 1, r * 16 + 1, 14, 14);
    }
  }
  const interlockMap = track(new THREE.CanvasTexture(ilCanvas), true, 4, 4);

  // 11. Authentic Kerala IND License Plate ("KL 07 NV 2026")
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 256;
  pCanvas.height = 64;
  const pctx = pCanvas.getContext('2d')!;
  pctx.fillStyle = '#f2f2ec';
  pctx.fillRect(0, 0, 256, 64);
  pctx.fillStyle = '#1f4f9c';
  pctx.fillRect(4, 4, 28, 56);
  pctx.fillStyle = '#ffffff';
  pctx.font = 'bold 12px sans-serif';
  pctx.textAlign = 'center';
  pctx.fillText('IND', 18, 42);
  pctx.strokeStyle = '#1e2226';
  pctx.lineWidth = 4;
  pctx.strokeRect(2, 2, 252, 60);
  pctx.fillStyle = '#14171a';
  pctx.font = 'bold 31px "JetBrains Mono", monospace';
  pctx.fillText('KL 07 NV 26', 142, 43);
  const plateMap = new THREE.CanvasTexture(pCanvas);
  plateMap.colorSpace = THREE.SRGBColorSpace;
  disposables.push(plateMap);

  // 12. KSEB 11kV Danger Sign Plate
  const dCanvas = document.createElement('canvas');
  dCanvas.width = 128;
  dCanvas.height = 96;
  const dctx = dCanvas.getContext('2d')!;
  dctx.fillStyle = '#f0c419';
  dctx.fillRect(0, 0, 128, 96);
  dctx.strokeStyle = '#1a1a1a';
  dctx.lineWidth = 6;
  dctx.strokeRect(4, 4, 120, 88);
  dctx.fillStyle = '#c92a2a';
  dctx.font = 'bold 28px sans-serif';
  dctx.textAlign = 'center';
  dctx.fillText('11kV', 64, 42);
  dctx.fillStyle = '#111111';
  dctx.font = 'bold 18px sans-serif';
  dctx.fillText('DANGER', 64, 72);
  const dangerPlateMap = new THREE.CanvasTexture(dCanvas);
  dangerPlateMap.colorSpace = THREE.SRGBColorSpace;
  disposables.push(dangerPlateMap);

  // 13. Kerala PWD Highway Welcome & Real-km Distance Gantry Board
  const makeHighwayBoardTexture = (
    titleMl: string,
    titleEn: string,
    district: string,
    gpsText: string,
    elevText: string,
    neighbors: { name: string; km: number }[]
  ) => {
    const bc = document.createElement('canvas');
    bc.width = 1024;
    bc.height = 384;
    const ctx = bc.getContext('2d')!;
    // Classic Indian NH emerald-green reflective sign background
    ctx.fillStyle = '#0e5c3e';
    ctx.fillRect(0, 0, 1024, 384);
    ctx.strokeStyle = '#f2efe6';
    ctx.lineWidth = 12;
    ctx.strokeRect(14, 14, 996, 356);
    // Subtle gold top stripe
    ctx.fillStyle = '#f4c95d';
    ctx.fillRect(26, 26, 972, 48);
    ctx.fillStyle = '#0b1e16';
    ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`NATTUVERSE KERALA · ${district.toUpperCase()}`, 44, 51, 560);
    ctx.textAlign = 'right';
    ctx.font = 'bold 21px "JetBrains Mono", monospace';
    ctx.fillText(`${gpsText}  ·  ${elevText}`, 980, 51, 380);

    // Main bilingual title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 66px "Noto Sans Malayalam", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(titleMl, 512, 150, 920);
    ctx.fillStyle = '#ffe59c';
    ctx.font = 'bold 42px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
    const shortEn = titleEn.split('(')[0].trim();
    ctx.fillText(shortEn.toUpperCase(), 512, 222, 920);

    // Divider line
    ctx.strokeStyle = 'rgba(242, 239, 230, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(46, 272);
    ctx.lineTo(978, 272);
    ctx.stroke();

    // Real km distances row to nearest hubs
    ctx.fillStyle = '#f4f7f4';
    ctx.font = 'bold 25px "JetBrains Mono", "Plus Jakarta Sans", sans-serif';
    const distLine = neighbors
      .slice(0, 3)
      .map((n) => `${n.name.split('(')[0].split('&')[0].trim().slice(0, 14).toUpperCase()}  ${n.km < 10 ? n.km.toFixed(1) : Math.round(n.km)} km`)
      .join('   •   ');
    ctx.fillText(distLine, 512, 320, 920);

    const tex = new THREE.CanvasTexture(bc);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, maxAnisotropy);
    tex.needsUpdate = true;
    return tex; // Caller manages lifecycle so hub swaps don't leak textures
  };

  // 14. Alpha-cutout feathered coconut palm frond texture (detailed leaflets + midrib)
  const pfCanvas = document.createElement('canvas');
  pfCanvas.width = 256;
  pfCanvas.height = 512;
  const pfctx = pfCanvas.getContext('2d')!;
  pfctx.clearRect(0, 0, 256, 512);
  // Individual tapering coconut leaflets radiating from central rachis
  const leafletPairs = 34;
  for (let i = 0; i < leafletPairs; i++) {
    const t = i / (leafletPairs - 1);
    const y = 496 - t * 472;
    const spread = Math.sin(Math.pow(t, 0.72) * Math.PI) * 108 + (1 - t) * 14;
    const droop = -28 - t * 22;
    const lw = Math.max(3.5, 9.5 * (1 - t * 0.55));
    for (const side of [-1, 1]) {
      const tipX = 128 + side * spread;
      const tipY = y + droop;
      const lGrad = pfctx.createLinearGradient(128, y, tipX, tipY);
      const darkBase = i % 2 === 0 ? '#2f6d29' : '#3a7d31';
      lGrad.addColorStop(0, darkBase);
      lGrad.addColorStop(0.55, i % 3 === 0 ? '#5ea641' : '#4b9336');
      lGrad.addColorStop(1, '#79bd4e');
      pfctx.fillStyle = lGrad;
      pfctx.beginPath();
      pfctx.moveTo(128, y + lw * 0.45);
      pfctx.quadraticCurveTo(128 + side * spread * 0.52, y + droop * 0.28 - lw * 0.5, tipX, tipY);
      pfctx.quadraticCurveTo(128 + side * spread * 0.48, y + droop * 0.22 + lw * 0.65, 128, y - lw * 0.45);
      pfctx.closePath();
      pfctx.fill();
      // Crisp bright leaflet center vein
      pfctx.strokeStyle = 'rgba(176, 218, 120, 0.42)';
      pfctx.lineWidth = 1.1;
      pfctx.beginPath();
      pfctx.moveTo(128, y);
      pfctx.quadraticCurveTo(128 + side * spread * 0.5, y + droop * 0.24, tipX, tipY);
      pfctx.stroke();
    }
  }
  // Central woody yellow-green midrib (rachis)
  const midGrad = pfctx.createLinearGradient(128, 504, 128, 18);
  midGrad.addColorStop(0, '#8d9b44');
  midGrad.addColorStop(0.6, '#6e9a3d');
  midGrad.addColorStop(1, '#84ba4e');
  pfctx.strokeStyle = midGrad;
  pfctx.lineWidth = 8;
  pfctx.lineCap = 'round';
  pfctx.beginPath();
  pfctx.moveTo(128, 506);
  pfctx.lineTo(128, 18);
  pfctx.stroke();
  const palmFrondMap = new THREE.CanvasTexture(pfCanvas);
  palmFrondMap.colorSpace = THREE.SRGBColorSpace;
  palmFrondMap.anisotropy = Math.min(8, maxAnisotropy);
  palmFrondMap.wrapS = THREE.ClampToEdgeWrapping;
  palmFrondMap.wrapT = THREE.ClampToEdgeWrapping;
  disposables.push(palmFrondMap);

  // 15. Alpha-cutout lush tropical mango / rain-tree leaf cluster card
  const lcCanvas = document.createElement('canvas');
  lcCanvas.width = 256;
  lcCanvas.height = 256;
  const lcctx = lcCanvas.getContext('2d')!;
  lcctx.clearRect(0, 0, 256, 256);
  // Subtle branching twig silhouette beneath leaves
  lcctx.strokeStyle = '#4e3928';
  lcctx.lineWidth = 5;
  lcctx.lineCap = 'round';
  for (let b = 0; b < 5; b++) {
    const ba = (b / 5) * Math.PI * 2 + 0.3;
    lcctx.beginPath();
    lcctx.moveTo(128, 134);
    lcctx.lineTo(128 + Math.cos(ba) * 62, 128 + Math.sin(ba) * 58);
    lcctx.stroke();
  }
  const leafPalette = ['#1e4d26', '#28612c', '#347434', '#3f8638', '#4f9a40', '#63ab4a'];
  for (let i = 0; i < 46; i++) {
    const a = ((i * 137.5) * Math.PI) / 180;
    const rad = Math.sqrt((i + 0.6) / 46) * 84;
    const lx = 128 + Math.cos(a) * rad;
    const ly = 128 + Math.sin(a) * rad;
    const lAngle = a + ((i % 3) - 1) * 0.45;
    const len = 26 + ((i * 19) % 18);
    const wid = 11 + ((i * 11) % 7);
    const colIdx = Math.min(leafPalette.length - 1, Math.floor((rad / 86) * leafPalette.length * 0.92 + (i % 2) * 0.5));
    lcctx.save();
    lcctx.translate(lx, ly);
    lcctx.rotate(lAngle);
    const gLeaf = lcctx.createLinearGradient(-len * 0.3, 0, len * 0.85, 0);
    gLeaf.addColorStop(0, leafPalette[Math.max(0, colIdx - 1)]);
    gLeaf.addColorStop(1, leafPalette[colIdx]);
    lcctx.fillStyle = gLeaf;
    lcctx.beginPath();
    lcctx.moveTo(-len * 0.25, 0);
    lcctx.quadraticCurveTo(len * 0.2, -wid, len * 0.85, 0);
    lcctx.quadraticCurveTo(len * 0.2, wid, -len * 0.25, 0);
    lcctx.closePath();
    lcctx.fill();
    lcctx.strokeStyle = 'rgba(180, 224, 130, 0.32)';
    lcctx.lineWidth = 1;
    lcctx.beginPath();
    lcctx.moveTo(-len * 0.15, 0);
    lcctx.lineTo(len * 0.72, 0);
    lcctx.stroke();
    lcctx.restore();
  }
  const leafClusterMap = new THREE.CanvasTexture(lcCanvas);
  leafClusterMap.colorSpace = THREE.SRGBColorSpace;
  leafClusterMap.anisotropy = Math.min(8, maxAnisotropy);
  leafClusterMap.wrapS = THREE.ClampToEdgeWrapping;
  leafClusterMap.wrapT = THREE.ClampToEdgeWrapping;
  disposables.push(leafClusterMap);

  // 16. Alpha-cutout broad Kerala banana / plantain leaf blade
  const blCanvas = document.createElement('canvas');
  blCanvas.width = 128;
  blCanvas.height = 256;
  const blctx = blCanvas.getContext('2d')!;
  blctx.clearRect(0, 0, 128, 256);
  const bGrad = blctx.createLinearGradient(0, 256, 128, 0);
  bGrad.addColorStop(0, '#367d2e');
  bGrad.addColorStop(0.5, '#52a33e');
  bGrad.addColorStop(1, '#71ba4a');
  blctx.fillStyle = bGrad;
  blctx.beginPath();
  blctx.moveTo(64, 248);
  blctx.bezierCurveTo(10, 210, 8, 90, 64, 14);
  blctx.bezierCurveTo(120, 90, 118, 210, 64, 248);
  blctx.closePath();
  blctx.fill();
  // Glossy parallel banana leaf veins
  blctx.strokeStyle = 'rgba(185, 228, 122, 0.32)';
  blctx.lineWidth = 1.4;
  for (let vy = 42; vy < 236; vy += 14) {
    blctx.beginPath();
    blctx.moveTo(64, vy);
    blctx.lineTo(14, vy - 10);
    blctx.moveTo(64, vy);
    blctx.lineTo(114, vy - 10);
    blctx.stroke();
  }
  // Natural small wind splits in banana blade
  blctx.globalCompositeOperation = 'destination-out';
  blctx.strokeStyle = '#000';
  blctx.lineWidth = 3.5;
  for (const [sx, sy] of [[18, 92], [110, 124], [16, 162], [112, 74]]) {
    blctx.beginPath();
    blctx.moveTo(sx, sy);
    blctx.lineTo(sx < 64 ? 46 : 82, sy + 6);
    blctx.stroke();
  }
  blctx.globalCompositeOperation = 'source-over';
  blctx.strokeStyle = '#b4c96b';
  blctx.lineWidth = 5;
  blctx.beginPath();
  blctx.moveTo(64, 252);
  blctx.lineTo(64, 20);
  blctx.stroke();
  const bananaLeafMap = new THREE.CanvasTexture(blCanvas);
  bananaLeafMap.colorSpace = THREE.SRGBColorSpace;
  bananaLeafMap.anisotropy = Math.min(8, maxAnisotropy);
  bananaLeafMap.wrapS = THREE.ClampToEdgeWrapping;
  bananaLeafMap.wrapT = THREE.ClampToEdgeWrapping;
  disposables.push(bananaLeafMap);

  return {
    asphaltMap,
    asphaltBump,
    cobbleMap,
    gravelMap,
    sandMap,
    tileRoofMap,
    tileRoofBump,
    lateriteMap,
    grassMap,
    windowMap,
    interlockMap,
    plateMap,
    dangerPlateMap,
    contactShadow,
    palmFrondMap,
    leafClusterMap,
    bananaLeafMap,
    makeSignTexture,
    makeHighwayBoardTexture,
    dispose: () => {
      for (const t of disposables) t.dispose();
    },
  };
}
