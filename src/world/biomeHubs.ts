import { BiomeId } from '../data/gazetteer';
import { WeatherId } from '../systems/saveSystem';

export interface BiomeVisualProfile {
  id: BiomeId;
  beachColor: number;
  canalBankColor: number;
  peakColor: number;
  hillColor: number;
  townEdgeColor: number;
  meadowColor: number;
  waterColor: number;
  fogTintShift: number;
  recommendedWeather: WeatherId;
  accentHex: string;
}

export const BIOME_VISUAL_PROFILES: Record<BiomeId, BiomeVisualProfile> = {
  coastal: {
    id: 'coastal',
    beachColor: 0xd9c394,
    canalBankColor: 0x6e6a46,
    peakColor: 0x3b634f,
    hillColor: 0x4c8241,
    townEdgeColor: 0x7e8e54,
    meadowColor: 0x588a45,
    waterColor: 0x157180,
    fogTintShift: 0.0,
    recommendedWeather: 'sunny',
    accentHex: '#2ea87e',
  },
  backwater: {
    id: 'backwater',
    beachColor: 0xc8b98b,
    canalBankColor: 0x5c683d,
    peakColor: 0x335d49,
    hillColor: 0x427c3b,
    townEdgeColor: 0x668443,
    meadowColor: 0x4b8939,
    waterColor: 0x186a6b,
    fogTintShift: 0.0,
    recommendedWeather: 'sunny',
    accentHex: '#37b59e',
  },
  midland_urban: {
    id: 'midland_urban',
    beachColor: 0xc4a278,
    canalBankColor: 0x7a5f42,
    peakColor: 0x3e6249,
    hillColor: 0x507d3f,
    townEdgeColor: 0x8f7a58,
    meadowColor: 0x5a8543,
    waterColor: 0x1a6870,
    fogTintShift: 0.0,
    recommendedWeather: 'sunny',
    accentHex: '#e6b85c',
  },
  palakkad_plain: {
    id: 'palakkad_plain',
    beachColor: 0xd4ba82,
    canalBankColor: 0x8c7848,
    peakColor: 0x4e6445,
    hillColor: 0x6e8541,
    townEdgeColor: 0xa68f5d,
    meadowColor: 0x7e9442,
    waterColor: 0x267478,
    fogTintShift: 0.0,
    recommendedWeather: 'sunny',
    accentHex: '#d9a441',
  },
  malabar_heritage: {
    id: 'malabar_heritage',
    beachColor: 0xcf9b74,
    canalBankColor: 0x87543c,
    peakColor: 0x425b44,
    hillColor: 0x5c753f,
    townEdgeColor: 0xa6694a,
    meadowColor: 0x648140,
    waterColor: 0x176272,
    fogTintShift: 0.0,
    recommendedWeather: 'sunny',
    accentHex: '#d46542',
  },
  highland_ghat: {
    id: 'highland_ghat',
    beachColor: 0x9e9d7a,
    canalBankColor: 0x4e6644,
    peakColor: 0x2d5446,
    hillColor: 0x347539,
    townEdgeColor: 0x557546,
    meadowColor: 0x3b7a3d,
    waterColor: 0x1c5d6b,
    fogTintShift: 0.0018,
    recommendedWeather: 'mist',
    accentHex: '#58b368',
  },
  forest_waterfall: {
    id: 'forest_waterfall',
    beachColor: 0x8e8669,
    canalBankColor: 0x475938,
    peakColor: 0x244639,
    hillColor: 0x2d6635,
    townEdgeColor: 0x4a663c,
    meadowColor: 0x366d37,
    waterColor: 0x145d66,
    fogTintShift: 0.0012,
    recommendedWeather: 'overcast',
    accentHex: '#4b9e63',
  },
};
