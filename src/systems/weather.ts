import * as THREE from 'three';
import { TimePresetId, WeatherId, SeasonId } from './saveSystem';

export interface AtmosphereConfig {
  skyColor: number;
  zenithColor: number;
  cloudColor: number;
  cloudCover: number;
  windStrength: number;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  exposure: number;
  nightFactor: number; // 0 = day, 1 = night
}

export const SEASON_PROFILES: Record<
  SeasonId,
  { label: string; labelMl: string; windMult: number; fogAdd: number; cloudAdd: number; warmthHex: number; defaultWeather: WeatherId }
> = {
  summer: { label: 'Summer', labelMl: 'വേനൽ', windMult: 0.85, fogAdd: 0, cloudAdd: 0, warmthHex: 0xffe4b8, defaultWeather: 'sunny' },
  sw_monsoon: { label: 'Edavappathi', labelMl: 'ഇടവപ്പാതി', windMult: 2.3, fogAdd: 0.0014, cloudAdd: 0.42, warmthHex: 0x8ea3b3, defaultWeather: 'monsoon' },
  ne_monsoon: { label: 'Thulavarsham', labelMl: 'തുലാവർഷം', windMult: 1.75, fogAdd: 0.001, cloudAdd: 0.3, warmthHex: 0xaab4c2, defaultWeather: 'drizzle' },
  winter: { label: 'Hill Winter', labelMl: 'മഞ്ഞുകാലം', windMult: 1.1, fogAdd: 0.0022, cloudAdd: 0.14, warmthHex: 0xd8ebe8, defaultWeather: 'mist' },
};

const TIME_CONFIGS: Record<TimePresetId, Omit<AtmosphereConfig, 'zenithColor' | 'cloudColor' | 'cloudCover' | 'windStrength'>> = {
  dawn: {
    skyColor: 0xe3b196,
    fogColor: 0xd9ad98,
    fogDensity: 0.0026,
    sunColor: 0xffbc8c,
    sunIntensity: 1.6,
    sunPos: [150, 44, 60],
    hemiSky: 0x9aa4c2,
    hemiGround: 0x4d4338,
    hemiIntensity: 0.85,
    exposure: 1.1,
    nightFactor: 0.32,
  },
  morning: {
    skyColor: 0x9ed0eb,
    fogColor: 0xa8d1e4,
    fogDensity: 0.0019,
    sunColor: 0xfff6e3,
    sunIntensity: 2.5,
    sunPos: [110, 145, 70],
    hemiSky: 0x9ad0f0,
    hemiGround: 0x465c3e,
    hemiIntensity: 1.05,
    exposure: 1.12,
    nightFactor: 0.0,
  },
  golden: {
    skyColor: 0xebb97f,
    fogColor: 0xdeb688,
    fogDensity: 0.0022,
    sunColor: 0xffd19c,
    sunIntensity: 2.55,
    sunPos: [-160, 50, 60],
    hemiSky: 0x89badc,
    hemiGround: 0x544b3a,
    hemiIntensity: 0.94,
    exposure: 1.14,
    nightFactor: 0.14,
  },
  sunset: {
    skyColor: 0xc8745f,
    fogColor: 0xa8685c,
    fogDensity: 0.0028,
    sunColor: 0xff8d57,
    sunIntensity: 1.85,
    sunPos: [-175, 22, 42],
    hemiSky: 0x706e96,
    hemiGround: 0x3b2f28,
    hemiIntensity: 0.76,
    exposure: 1.06,
    nightFactor: 0.54,
  },
  night: {
    skyColor: 0x101d2b,
    fogColor: 0x142230,
    fogDensity: 0.0032,
    sunColor: 0x8aa8d6,
    sunIntensity: 0.75,
    sunPos: [65, 110, -85],
    hemiSky: 0x2c4868,
    hemiGround: 0x17211d,
    hemiIntensity: 0.72,
    exposure: 1.08,
    nightFactor: 1.0,
  },
};

export interface WeatherParams {
  rainIntensity: number; // 0..1
  wetness: number; // 0..1
  fogBoost: number;
  lightScale: number;
  skyTintHex: number;
  cloudBase: number;
  windBase: number;
}

export const WEATHER_PARAMS: Record<WeatherId, WeatherParams> = {
  sunny: { rainIntensity: 0, wetness: 0, fogBoost: 0, lightScale: 1.0, skyTintHex: 0xffffff, cloudBase: 0.28, windBase: 0.85 },
  overcast: { rainIntensity: 0, wetness: 0.22, fogBoost: 0.0009, lightScale: 0.82, skyTintHex: 0xc2cbd4, cloudBase: 0.65, windBase: 1.25 },
  drizzle: { rainIntensity: 0.44, wetness: 0.62, fogBoost: 0.0016, lightScale: 0.72, skyTintHex: 0x9aa8b4, cloudBase: 0.76, windBase: 1.65 },
  monsoon: { rainIntensity: 1.0, wetness: 0.96, fogBoost: 0.0026, lightScale: 0.58, skyTintHex: 0x708394, cloudBase: 0.9, windBase: 2.5 },
  mist: { rainIntensity: 0.1, wetness: 0.36, fogBoost: 0.0046, lightScale: 0.8, skyTintHex: 0xcfdad8, cloudBase: 0.58, windBase: 1.05 },
};

const ZENITH_BY_TIME: Record<TimePresetId, number> = {
  dawn: 0x45608c,
  morning: 0x2674b8,
  golden: 0x3b76a8,
  sunset: 0x2b3e6a,
  night: 0x060d18,
};

export function getAtmosphere(time: TimePresetId, weather: WeatherId, season: SeasonId = 'summer'): AtmosphereConfig {
  const base = TIME_CONFIGS[time];
  const wp = WEATHER_PARAMS[weather];
  const sp = SEASON_PROFILES[season];
  const skyCol = new THREE.Color(base.skyColor)
    .lerp(new THREE.Color(wp.skyTintHex), weather === 'sunny' ? 0.08 : 0.38)
    .lerp(new THREE.Color(sp.warmthHex), 0.12);
  const zenithCol = new THREE.Color(ZENITH_BY_TIME[time]).lerp(
    new THREE.Color(wp.skyTintHex),
    weather === 'sunny' ? 0.05 : 0.48
  );
  const cloudCol = new THREE.Color(time === 'night' ? 0x203144 : time === 'sunset' ? 0xf2ab88 : time === 'golden' ? 0xffe8c6 : 0xf4f8fc).lerp(
    new THREE.Color(0x526373),
    weather === 'monsoon' ? 0.65 : weather === 'drizzle' ? 0.4 : 0.0
  );
  const fogCol = new THREE.Color(base.fogColor).lerp(new THREE.Color(wp.skyTintHex), weather === 'sunny' ? 0.05 : 0.45);
  return {
    ...base,
    skyColor: skyCol.getHex(),
    zenithColor: zenithCol.getHex(),
    cloudColor: cloudCol.getHex(),
    cloudCover: Math.min(0.96, wp.cloudBase + sp.cloudAdd * 0.4),
    windStrength: wp.windBase * sp.windMult,
    fogColor: fogCol.getHex(),
    fogDensity: base.fogDensity + wp.fogBoost + sp.fogAdd * 0.4,
    sunIntensity: base.sunIntensity * wp.lightScale,
    hemiIntensity: base.hemiIntensity * (0.85 + 0.15 * wp.lightScale),
    nightFactor: Math.max(base.nightFactor, weather === 'monsoon' ? 0.48 : 0),
  };
}

// Pooled volumetric rain streaks following the player camera
export class RainSystem {
  public readonly mesh: THREE.LineSegments;
  private positions: Float32Array;
  private count: number;
  private maxActiveDrops: number;
  private intensity = 0;

  constructor(maxDrops: number) {
    this.count = maxDrops;
    this.maxActiveDrops = maxDrops;
    this.positions = new Float32Array(maxDrops * 6);
    for (let i = 0; i < maxDrops; i++) {
      const x = (Math.random() - 0.5) * 65;
      const y = Math.random() * 26;
      const z = (Math.random() - 0.5) * 65;
      this.positions[i * 6] = x;
      this.positions[i * 6 + 1] = y;
      this.positions[i * 6 + 2] = z;
      this.positions[i * 6 + 3] = x;
      this.positions[i * 6 + 4] = y - 1.3;
      this.positions[i * 6 + 5] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xd0e3ef,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.mesh = new THREE.LineSegments(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  setMaxActiveDrops(limit: number): void {
    this.maxActiveDrops = Math.max(0, Math.min(this.count, Math.round(limit)));
  }

  setIntensity(val: number): void {
    this.intensity = Math.max(0, Math.min(1, val));
    this.mesh.visible = this.intensity > 0.04;
    (this.mesh.material as THREE.LineBasicMaterial).opacity = 0.22 + this.intensity * 0.36;
  }

  update(centerX: number, centerY: number, centerZ: number, dt: number, vx: number, vz: number): void {
    if (!this.mesh.visible) return;
    const dropSpeed = 28 + this.intensity * 14;
    const pos = this.positions;
    const activeCount = Math.floor(Math.min(this.count, this.maxActiveDrops) * (0.35 + this.intensity * 0.65));
    const slantX = Math.max(-2.0, Math.min(2.0, -vx * 0.08));
    const slantZ = Math.max(-2.0, Math.min(2.0, -vz * 0.08));

    for (let i = 0; i < this.count; i++) {
      const idx = i * 6;
      if (i >= activeCount) {
        pos[idx + 1] = -999;
        pos[idx + 4] = -999;
        continue;
      }
      let x = pos[idx];
      let y = pos[idx + 1] - dropSpeed * dt;
      let z = pos[idx + 2];
      if (y < centerY - 2) {
        x = centerX + (Math.random() - 0.5) * 62;
        y = centerY + 22 + Math.random() * 8;
        z = centerZ + (Math.random() - 0.5) * 62;
      }
      pos[idx] = x;
      pos[idx + 1] = y;
      pos[idx + 2] = z;
      pos[idx + 3] = x + slantX * 0.45;
      pos[idx + 4] = y - 1.25;
      pos[idx + 5] = z + slantZ * 0.45;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
  }
}
