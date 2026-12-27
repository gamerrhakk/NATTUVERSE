import * as THREE from 'three';

export interface FictionalTexturePack {
  asphaltExpress: THREE.CanvasTexture;
  asphaltRoad: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  roofTileMap: THREE.CanvasTexture;
  roofTileBump: THREE.CanvasTexture;
  officeGlassMap: THREE.CanvasTexture;
  officeGlassEmissive: THREE.CanvasTexture;
  villaStoneMap: THREE.CanvasTexture;
  teakWoodMap: THREE.CanvasTexture;
  windowWallMap: THREE.CanvasTexture;
  windowWallEmissive: THREE.CanvasTexture;
  waterNormalHint: THREE.CanvasTexture;
  makeSignTexture: (
    title: string,
    subtitle: string,
    bgHex?: string,
    accentHex?: string,
    fgHex?: string
  ) => THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finishTex(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  srgb: boolean,
  anisotropy: number
): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.max(1, Math.min(8, anisotropy));
  t.needsUpdate = true;
  return t;
}

export function createFictionalTextures(maxAnisotropy = 4): FictionalTexturePack {
  const all: THREE.Texture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };

  // 1. Express asphalt (4-lane with crisp shoulders & double amber divider)
  const [ac, ax] = makeCanvas(512, 512);
  ax.fillStyle = '#252930';
  ax.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    const v = 30 + Math.floor(Math.random() * 26);
    ax.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ax.fillRect(px, py, 2, 2);
  }
  // Subtle worn tyre tracks
  ax.fillStyle = 'rgba(14,16,20,0.22)';
  ax.fillRect(72, 0, 48, 512);
  ax.fillRect(156, 0, 48, 512);
  ax.fillRect(308, 0, 48, 512);
  ax.fillRect(392, 0, 48, 512);
  // Crisp white edge lines
  ax.fillStyle = '#e8eaee';
  ax.fillRect(16, 0, 8, 512);
  ax.fillRect(488, 0, 8, 512);
  // Center double gold divider
  ax.fillStyle = '#eab33e';
  ax.fillRect(247, 0, 6, 512);
  ax.fillRect(259, 0, 6, 512);
  // Lane dashes
  ax.fillStyle = 'rgba(235,240,248,0.88)';
  for (let y = 0; y < 512; y += 96) {
    ax.fillRect(134, y + 12, 5, 44);
    ax.fillRect(373, y + 12, 5, 44);
  }
  const asphaltExpress = track(finishTex(ac, 1, 1, true, maxAnisotropy));

  // 2. Arterial/coastal 2-lane asphalt
  const [rc, rx] = makeCanvas(512, 512);
  rx.fillStyle = '#292e36';
  rx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6000; i++) {
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    const v = 34 + Math.floor(Math.random() * 26);
    rx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    rx.fillRect(px, py, 2, 2);
  }
  rx.fillStyle = '#e2e6ec';
  rx.fillRect(18, 0, 7, 512);
  rx.fillRect(487, 0, 7, 512);
  rx.fillStyle = '#eab33e';
  for (let y = 0; y < 512; y += 108) {
    rx.fillRect(252, y + 16, 8, 54);
  }
  const asphaltRoad = track(finishTex(rc, 1, 1, true, maxAnisotropy));

  // 3. Asphalt bump
  const [abc, abx] = makeCanvas(256, 256);
  abx.fillStyle = '#808080';
  abx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8000; i++) {
    const v = 96 + Math.floor(Math.random() * 76);
    abx.fillStyle = `rgb(${v},${v},${v})`;
    abx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const asphaltBump = track(finishTex(abc, 2, 2, false, maxAnisotropy));

  // 4. Lush tropical grass (fine organic tiling so close-up ground looks crisp, never blocky)
  const [gc, gx] = makeCanvas(512, 512);
  gx.fillStyle = '#477237';
  gx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 18000; i++) {
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    const g = 96 + Math.floor(Math.random() * 44);
    const r = Math.floor(g * 0.58 + Math.random() * 12);
    const b = Math.floor(g * 0.42);
    gx.fillStyle = `rgba(${r},${g},${b},0.48)`;
    gx.fillRect(px, py, 2, 3);
  }
  const grassMap = track(finishTex(gc, 220, 440, true, maxAnisotropy));

  const [gbc, gbx] = makeCanvas(256, 256);
  gbx.fillStyle = '#808080';
  gbx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    const v = 104 + Math.floor(Math.random() * 48);
    gbx.fillStyle = `rgb(${v},${v},${v})`;
    gbx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const grassBump = track(finishTex(gbc, 220, 440, false, maxAnisotropy));

  // 5. Terracotta Mangalore roof tile
  const [tc, tx] = makeCanvas(256, 256);
  tx.fillStyle = '#9c3e26';
  tx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 24) {
    for (let x = 0; x < 256; x += 20) {
      const shade = (Math.random() - 0.5) * 20;
      tx.fillStyle = `rgb(${156 + shade},${62 + shade * 0.4},${38 + shade * 0.3})`;
      tx.fillRect(x + 1, y + 1, 18, 22);
      tx.fillStyle = 'rgba(255,215,180,0.16)';
      tx.fillRect(x + 2, y + 1, 16, 4);
      tx.fillStyle = 'rgba(40,12,8,0.28)';
      tx.fillRect(x, y + 21, 20, 3);
    }
  }
  const roofTileMap = track(finishTex(tc, 2.5, 2.5, true, maxAnisotropy));

  const [tbc, tbx] = makeCanvas(256, 256);
  tbx.fillStyle = '#808080';
  tbx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 24) {
    tbx.fillStyle = '#383838';
    tbx.fillRect(0, y + 21, 256, 3);
    tbx.fillStyle = '#cfcfcf';
    tbx.fillRect(0, y, 256, 5);
  }
  const roofTileBump = track(finishTex(tbc, 2.5, 2.5, false, maxAnisotropy));

  // 6. Office glass curtain wall + warm interior emissive map
  const [oc, ox] = makeCanvas(512, 512);
  const [oec, oex] = makeCanvas(512, 512);
  ox.fillStyle = '#1f4156';
  ox.fillRect(0, 0, 512, 512);
  oex.fillStyle = '#000000';
  oex.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 6; col++) {
      const x = col * 85 + 6;
      const y = row * 64 + 8;
      const w = 73;
      const h = 48;
      const grad = ox.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, '#5a94b4');
      grad.addColorStop(0.5, '#2b5e7c');
      grad.addColorStop(1, '#1b384c');
      ox.fillStyle = grad;
      ox.fillRect(x, y, w, h);
      // Warm glow on select windows for HD dusk/night skyline
      if ((row * 7 + col * 11) % 3 === 0) {
        oex.fillStyle = row % 2 === 0 ? '#ffd796' : '#ffe4b8';
        oex.fillRect(x + 4, y + 4, w - 8, h - 8);
      } else if ((row + col) % 5 === 0) {
        oex.fillStyle = '#8ad4ea';
        oex.fillRect(x + 4, y + 4, w - 8, h - 8);
      }
      // Subtle diagonal reflection
      ox.fillStyle = 'rgba(255,255,255,0.12)';
      ox.beginPath();
      ox.moveTo(x + 8, y);
      ox.lineTo(x + 28, y);
      ox.lineTo(x + 12, y + h);
      ox.lineTo(x, y + h);
      ox.closePath();
      ox.fill();
    }
    // Crisp concrete/aluminum spandrel band
    ox.fillStyle = '#d3d9de';
    ox.fillRect(0, row * 64, 512, 8);
  }
  const officeGlassMap = track(finishTex(oc, 1, 1, true, maxAnisotropy));
  const officeGlassEmissive = track(finishTex(oec, 1, 1, true, maxAnisotropy));

  // 7. Tropical villa limestone ashlar
  const [vc, vx] = makeCanvas(256, 256);
  vx.fillStyle = '#dfd5c3';
  vx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const off = row % 2 === 0 ? 0 : 32;
    for (let col = -1; col < 5; col++) {
      const shade = (Math.random() - 0.5) * 14;
      vx.fillStyle = `rgb(${222 + shade},${212 + shade},${194 + shade})`;
      vx.fillRect(col * 64 + off + 1, row * 32 + 1, 62, 30);
    }
  }
  const villaStoneMap = track(finishTex(vc, 2, 1, true, maxAnisotropy));

  // 8. Rich teak timber cladding
  const [wc, wx] = makeCanvas(256, 256);
  wx.fillStyle = '#734525';
  wx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 16; row++) {
    const shade = (Math.random() - 0.5) * 24;
    wx.fillStyle = `rgb(${115 + shade},${69 + shade * 0.6},${36 + shade * 0.4})`;
    wx.fillRect(0, row * 16 + 1, 256, 14);
    wx.fillStyle = 'rgba(30,14,5,0.25)';
    wx.fillRect(0, row * 16 + 15, 256, 1);
  }
  const teakWoodMap = track(finishTex(wc, 2, 1, true, maxAnisotropy));

  // 9. Residential plaster wall with crisp framed windows
  const [pwc, pwx] = makeCanvas(256, 256);
  const [pwec, pwex] = makeCanvas(256, 256);
  pwx.fillStyle = '#f2ece1';
  pwx.fillRect(0, 0, 256, 256);
  pwex.fillStyle = '#000000';
  pwex.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const wxp = 22 + c * 82;
      const wyp = 34 + r * 124;
      pwx.fillStyle = '#5c412c';
      pwx.fillRect(wxp - 3, wyp - 3, 52, 58);
      pwx.fillStyle = '#2e5166';
      pwx.fillRect(wxp, wyp, 46, 52);
      pwx.fillStyle = '#dfd8cd';
      pwx.fillRect(wxp + 21, wyp, 4, 52);
      pwx.fillRect(wxp, wyp + 24, 46, 4);
      if ((r + c) % 2 === 0) {
        pwex.fillStyle = '#ffcf87';
        pwex.fillRect(wxp + 2, wyp + 2, 42, 48);
      }
    }
  }
  const windowWallMap = track(finishTex(pwc, 1, 1, true, maxAnisotropy));
  const windowWallEmissive = track(finishTex(pwec, 1, 1, true, maxAnisotropy));

  // 10. Water subtle ripple bump
  const [wtc, wtx] = makeCanvas(256, 256);
  wtx.fillStyle = '#808080';
  wtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    wtx.strokeStyle = y % 16 === 0 ? 'rgba(220,220,220,0.45)' : 'rgba(50,50,50,0.35)';
    wtx.lineWidth = 2;
    wtx.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      const yy = y + Math.sin((x / 256) * Math.PI * 4 + y * 0.12) * 3;
      if (x === 0) wtx.moveTo(x, yy);
      else wtx.lineTo(x, yy);
    }
    wtx.stroke();
  }
  const waterNormalHint = track(finishTex(wtc, 16, 40, false, maxAnisotropy));

  const makeSignTexture = (
    title: string,
    subtitle: string,
    bgHex = '#0f2820',
    accentHex = '#e6b85c',
    fgHex = '#f5efe4'
  ): THREE.CanvasTexture => {
    const [sc, sx] = makeCanvas(512, 160);
    sx.fillStyle = bgHex;
    sx.fillRect(0, 0, 512, 160);
    sx.strokeStyle = accentHex;
    sx.lineWidth = 8;
    sx.strokeRect(8, 8, 496, 144);
    sx.fillStyle = fgHex;
    sx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
    sx.textAlign = 'center';
    sx.textBaseline = 'middle';
    sx.fillText(title.toUpperCase().slice(0, 26), 256, subtitle ? 64 : 82);
    if (subtitle) {
      sx.fillStyle = accentHex;
      sx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
      sx.fillText(subtitle.toUpperCase().slice(0, 40), 256, 114);
    }
    const t = new THREE.CanvasTexture(sc);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
    t.needsUpdate = true;
    all.push(t);
    return t;
  };

  return {
    asphaltExpress,
    asphaltRoad,
    asphaltBump,
    grassMap,
    grassBump,
    roofTileMap,
    roofTileBump,
    officeGlassMap,
    officeGlassEmissive,
    villaStoneMap,
    teakWoodMap,
    windowWallMap,
    windowWallEmissive,
    waterNormalHint,
    makeSignTexture,
    dispose: () => {
      for (const t of all) t.dispose();
      all.length = 0;
    },
  };
}
