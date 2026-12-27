import { LanguageCode } from './missions';

export type RadioPatternId =
  | 'chenda_pooram'
  | 'nadanpattu_folk'
  | 'mappila_oppana'
  | 'sopana_raga'
  | 'akashvani_retro';

export interface KeralaRadioStation {
  id: string;
  frequency: string;
  band: 'FM' | 'AM';
  name: string;
  nameMl: string;
  subtitle: string;
  subtitleMl: string;
  region: string;
  instruments: string;
  bpm: number;
  accentColor: string;
  patternId: RadioPatternId;
  programs: { en: string; ml: string }[];
}

export const KERALA_RADIO_STATIONS: KeralaRadioStation[] = [
  {
    id: 'chenda-pooram',
    frequency: '101.9',
    band: 'FM',
    name: 'Thrissur Pooram',
    nameMl: 'തൃശ്ശൂർ പൂരം മേളം',
    subtitle: 'Chenda Melam & Panchavadyam',
    subtitleMl: 'ചെണ്ടമേളവും പഞ്ചവാദ്യവും',
    region: 'Thrissur',
    instruments: 'Chenda · Ilathalam · Kombu',
    bpm: 112,
    accentColor: '#e6b85c',
    patternId: 'chenda_pooram',
    programs: [
      { en: 'Pandi Melam — Temple Courtyard', ml: 'പാണ്ടിമേളം — വടക്കുംനാഥൻ നട' },
      { en: 'Panchari Melam — Evening Kalasham', ml: 'പഞ്ചാരി മേളം — സന്ധ്യാ കലാശം' },
      { en: 'Kombu & Ilathalam Brass Call', ml: 'കൊമ്പും ഇലത്താളവും' },
    ],
  },
  {
    id: 'nadanpattu-folk',
    frequency: '98.6',
    band: 'FM',
    name: 'Kuttanad Nadanpattu',
    nameMl: 'കുട്ടനാട് നാടൻപാട്ട്',
    subtitle: 'Backwater Folk & Boat Songs',
    subtitleMl: 'വഞ്ചിപ്പാട്ടും കൊയ്ത്തുപാട്ടും',
    region: 'Alappuzha',
    instruments: 'Vanchipattu · Flute · Udukku',
    bpm: 98,
    accentColor: '#2ea87e',
    patternId: 'nadanpattu_folk',
    programs: [
      { en: 'Vanchipattu — Pampa River Oars', ml: 'വഞ്ചിപ്പാട്ട് — പമ്പാ തീരം' },
      { en: 'Koythu Pattu — Paddy Harvest', ml: 'കൊയ്ത്തുപാട്ട് — കുട്ടനാടൻ പാടം' },
      { en: 'Bamboo Flute — Monsoon Mist', ml: 'ഓടക്കുഴൽ — കായൽ കാറ്റ്' },
    ],
  },
  {
    id: 'mappila-oppana',
    frequency: '104.2',
    band: 'FM',
    name: 'Malabar Mappila FM',
    nameMl: 'മലബാർ മാപ്പിള എഫ്.എം',
    subtitle: 'Kuttichira Oppana & Harmonium',
    subtitleMl: 'ഒപ്പനയും മാപ്പിളപ്പാട്ടും',
    region: 'Kozhikode',
    instruments: 'Duff · Harmonium · Oud',
    bpm: 116,
    accentColor: '#d46542',
    patternId: 'mappila_oppana',
    programs: [
      { en: 'Kuttichira Duff & Evening Breeze', ml: 'കുറ്റിച്ചിറ ദഫ് മുട്ട്' },
      { en: 'Ishq Malabar — Coastal Harmonium', ml: 'മലബാർ ഹാർമോണിയം ഈണം' },
      { en: 'Beypore Harbour Folk Session', ml: 'ബേപ്പൂർ തീരദേശ ഗാനം' },
    ],
  },
  {
    id: 'sopana-raga',
    frequency: '91.4',
    band: 'FM',
    name: 'Sopana Sangeetham',
    nameMl: 'സോപാന സംഗീതം',
    subtitle: 'Idakka & Classical Dawn Ragas',
    subtitleMl: 'ഇടയ്ക്കയും ശാസ്ത്രീയ രാഗവും',
    region: 'Palakkad',
    instruments: 'Idakka · Veena · Tanpura',
    bpm: 76,
    accentColor: '#69b8d4',
    patternId: 'sopana_raga',
    programs: [
      { en: 'Mohanam Raga — Idakka & Veena', ml: 'മോഹനം രാഗം — ഇടയ്ക്കയും വീണയും' },
      { en: 'Kalpathy Dawn Recital', ml: 'കൽപ്പാത്തി പ്രഭാത കച്ചേരി' },
      { en: 'Ashtapadi — Temple Steps', ml: 'അഷ്ടപദി — സോപാനപ്പടി' },
    ],
  },
  {
    id: 'akashvani-retro',
    frequency: '675',
    band: 'AM',
    name: 'Akashvani Kochi',
    nameMl: 'ആകാശവാണി കൊച്ചി',
    subtitle: 'Classic Kerala Highway Melodies',
    subtitleMl: 'പഴയ ചലച്ചിത്ര-ലളിത ഗാനങ്ങൾ',
    region: 'Ernakulam',
    instruments: 'Mandolin · Mridangam · Strings',
    bpm: 92,
    accentColor: '#c9a66b',
    patternId: 'akashvani_retro',
    programs: [
      { en: 'Lalitha Ganam — Arabian Sea Drive', ml: 'ലളിതഗാനം — തീരദേശ യാത്ര' },
      { en: 'Nostalgia 80s — NH-66 Cruise', ml: 'എൺപതുകളിലെ പ്രിയഗാനങ്ങൾ' },
      { en: 'Malabar Tea-Shop Evening Request', ml: 'സായാഹ്ന ചായക്കട ഗാനങ്ങൾ' },
    ],
  },
];

export const DEFAULT_RADIO_STATION_ID = KERALA_RADIO_STATIONS[1].id;

export function getStationById(id: string): KeralaRadioStation {
  return KERALA_RADIO_STATIONS.find((s) => s.id === id) ?? KERALA_RADIO_STATIONS[0];
}

export function getAdjacentStationId(currentId: string, delta: 1 | -1): string {
  const idx = KERALA_RADIO_STATIONS.findIndex((s) => s.id === currentId);
  const safeIdx = idx >= 0 ? idx : 0;
  const nextIdx = (safeIdx + delta + KERALA_RADIO_STATIONS.length) % KERALA_RADIO_STATIONS.length;
  return KERALA_RADIO_STATIONS[nextIdx].id;
}

export function clampRadioVolume(vol: number): number {
  if (!Number.isFinite(vol)) return 0.65;
  return Math.max(0, Math.min(1, Number(vol.toFixed(2))));
}

export function getCurrentProgramTitle(
  station: KeralaRadioStation,
  elapsedSec: number,
  language: LanguageCode
): string {
  const list = station.programs;
  if (!list.length) return language === 'ml' ? station.subtitleMl : station.subtitle;
  const slot = Math.floor(Math.max(0, elapsedSec) / 28) % list.length;
  return language === 'ml' ? list[slot].ml : list[slot].en;
}
