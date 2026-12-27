import { VehicleTune, VEHICLE_SPECS, createDefaultTune } from '../data/vehicles';
import { LanguageCode } from '../data/missions';
import { QualityModeId, QualityTierId } from '../data/sources';
import { DEFAULT_RADIO_STATION_ID, KERALA_RADIO_STATIONS, clampRadioVolume } from '../data/radioStations';
import type { BorderMode } from '../data/keralaBoundary';

export type WeatherId = 'sunny' | 'overcast' | 'drizzle' | 'monsoon' | 'mist';
export type TimePresetId = 'dawn' | 'morning' | 'golden' | 'sunset' | 'night';
export type SeasonId = 'summer' | 'sw_monsoon' | 'ne_monsoon' | 'winter';

export interface TripEntry {
  id: string;
  fromId: string;
  toId: string;
  distanceKm: number;
  durationText?: string;
  mode: 'drive' | 'route';
  timestamp: number;
}

export interface SaveData {
  version: number;
  selectedVehicleId: string;
  tunes: Record<string, VehicleTune>;
  credits: number;
  discoveredIds: string[];
  completedMissionIds: string[];
  worldDay: number;
  qualityMode: QualityModeId;
  qualityTier: QualityTierId;
  language: LanguageCode;
  muted: boolean;
  cameraMode: 'chase' | 'far' | 'hood' | 'orbit';
  weather: WeatherId;
  timePreset: TimePresetId;
  season: SeasonId;
  activePlaceId: string;
  totalKmDriven: number;
  favoritePlaceIds: string[];
  tripHistory: TripEntry[];
  radioEnabled: boolean;
  radioStationId: string;
  radioVolume: number;
  borderMode: BorderMode;
}

const SAVE_KEY = 'nattuverse_kerala_save_v1';

export function createDefaultSave(): SaveData {
  const tunes: Record<string, VehicleTune> = {};
  for (const spec of VEHICLE_SPECS) {
    tunes[spec.id] = createDefaultTune(spec);
  }
  return {
    version: 1,
    selectedVehicleId: 'kerala-auto',
    tunes,
    credits: 600,
    discoveredIds: [],
    completedMissionIds: [],
    worldDay: 2,
    qualityMode: 'auto',
    qualityTier: 'balanced',
    language: 'en',
    muted: false,
    cameraMode: 'chase',
    weather: 'sunny',
    timePreset: 'golden',
    season: 'summer',
    activePlaceId: 'kl-tvm-thampanoor',
    totalKmDriven: 0,
    favoritePlaceIds: ['kl-knr-muzhappilangad', 'kl-idk-munnar', 'kl-kkd-kuttichira'],
    tripHistory: [],
    radioEnabled: true,
    radioStationId: DEFAULT_RADIO_STATION_ID,
    radioVolume: 0.65,
    borderMode: 'kerala',
  };
}

export function migrateSave(raw: unknown): SaveData {
  const fallback = createDefaultSave();
  if (!raw || typeof raw !== 'object') return fallback;
  const r = raw as Partial<SaveData>;

  const tunes: Record<string, VehicleTune> = { ...fallback.tunes };
  if (r.tunes && typeof r.tunes === 'object') {
    for (const spec of VEHICLE_SPECS) {
      const candidate = (r.tunes as Record<string, unknown>)[spec.id];
      if (candidate && typeof candidate === 'object') {
        tunes[spec.id] = {
          ...fallback.tunes[spec.id],
          ...(candidate as Partial<VehicleTune>),
        };
      }
    }
  }

  const validVehicles = new Set(VEHICLE_SPECS.map((v) => v.id));
  const selectedVehicleId =
    typeof r.selectedVehicleId === 'string' && validVehicles.has(r.selectedVehicleId)
      ? r.selectedVehicleId
      : fallback.selectedVehicleId;

  const validQuality = new Set<QualityTierId>(['lite', 'balanced', 'high', 'ultra']);
  const qualityTier =
    typeof r.qualityTier === 'string' && validQuality.has(r.qualityTier as QualityTierId)
      ? (r.qualityTier as QualityTierId)
      : fallback.qualityTier;
  const validQualityMode = new Set<QualityModeId>(['auto', 'lite', 'balanced', 'high', 'ultra']);
  const qualityMode: QualityModeId =
    typeof r.qualityMode === 'string' && validQualityMode.has(r.qualityMode as QualityModeId)
      ? (r.qualityMode as QualityModeId)
      : 'auto';

  const validLang = new Set<LanguageCode>(['en', 'ml']);
  const language =
    typeof r.language === 'string' && validLang.has(r.language as LanguageCode)
      ? (r.language as LanguageCode)
      : fallback.language;

  const validWeather = new Set<WeatherId>(['sunny', 'overcast', 'drizzle', 'monsoon', 'mist']);
  const weather =
    typeof r.weather === 'string' && validWeather.has(r.weather as WeatherId)
      ? (r.weather as WeatherId)
      : fallback.weather;

  const validTime = new Set<TimePresetId>(['dawn', 'morning', 'golden', 'sunset', 'night']);
  const timePreset =
    typeof r.timePreset === 'string' && validTime.has(r.timePreset as TimePresetId)
      ? (r.timePreset as TimePresetId)
      : fallback.timePreset;

  const validSeason = new Set<SeasonId>(['summer', 'sw_monsoon', 'ne_monsoon', 'winter']);
  const season =
    typeof r.season === 'string' && validSeason.has(r.season as SeasonId)
      ? (r.season as SeasonId)
      : fallback.season;

  const validCam = new Set(['chase', 'far', 'hood', 'orbit']);
  const cameraMode =
    typeof r.cameraMode === 'string' && validCam.has(r.cameraMode)
      ? (r.cameraMode as SaveData['cameraMode'])
      : fallback.cameraMode;

  return {
    version: 1,
    selectedVehicleId,
    tunes,
    credits: typeof r.credits === 'number' && Number.isFinite(r.credits) ? Math.max(0, Math.round(r.credits)) : fallback.credits,
    discoveredIds: Array.isArray(r.discoveredIds) ? r.discoveredIds.filter((x): x is string => typeof x === 'string') : [],
    completedMissionIds: Array.isArray(r.completedMissionIds)
      ? r.completedMissionIds.filter((x): x is string => typeof x === 'string')
      : [],
    worldDay: typeof r.worldDay === 'number' && Number.isFinite(r.worldDay) ? Math.max(0, Math.min(5, Math.floor(r.worldDay))) : 2,
    qualityMode,
    qualityTier,
    language,
    muted: typeof r.muted === 'boolean' ? r.muted : false,
    cameraMode,
    weather,
    timePreset,
    season,
    activePlaceId: typeof r.activePlaceId === 'string' && r.activePlaceId.startsWith('kl-') ? r.activePlaceId : fallback.activePlaceId,
    totalKmDriven:
      typeof r.totalKmDriven === 'number' && Number.isFinite(r.totalKmDriven) && r.totalKmDriven >= 0
        ? r.totalKmDriven
        : 0,
    favoritePlaceIds: Array.isArray(r.favoritePlaceIds)
      ? Array.from(new Set(r.favoritePlaceIds.filter((id): id is string => typeof id === 'string' && id.startsWith('kl-'))))
      : fallback.favoritePlaceIds,
    tripHistory: Array.isArray(r.tripHistory)
      ? r.tripHistory
          .filter((item): item is TripEntry => {
            if (!item || typeof item !== 'object') return false;
            const t = item as Partial<TripEntry>;
            return (
              typeof t.id === 'string' &&
              typeof t.fromId === 'string' &&
              t.fromId.startsWith('kl-') &&
              typeof t.toId === 'string' &&
              t.toId.startsWith('kl-') &&
              typeof t.distanceKm === 'number' &&
              Number.isFinite(t.distanceKm) &&
              t.distanceKm >= 0 &&
              (t.mode === 'drive' || t.mode === 'route') &&
              typeof t.timestamp === 'number' &&
              Number.isFinite(t.timestamp)
            );
          })
          .slice(0, 30)
      : [],
    radioEnabled: typeof r.radioEnabled === 'boolean' ? r.radioEnabled : fallback.radioEnabled,
    radioStationId:
      typeof r.radioStationId === 'string' && KERALA_RADIO_STATIONS.some((s) => s.id === r.radioStationId)
        ? r.radioStationId
        : fallback.radioStationId,
    radioVolume: typeof r.radioVolume === 'number' ? clampRadioVolume(r.radioVolume) : fallback.radioVolume,
    borderMode: r.borderMode === 'district' || r.borderMode === 'none' || r.borderMode === 'kerala' ? r.borderMode : 'kerala',
  };
}

export function loadSave(): SaveData {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    return migrateSave(JSON.parse(raw));
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save: SaveData): void {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Handle storage quota errors gracefully
  }
}
