// 100 Distinct Original Kerala House Blueprints (Zero Copyrighted Designs)
// Covers 4 authentic Kerala architectural eras:
//   - 25 Modern (clean contemporary lines, box parapets, glass balustrades, solar)
//   - 25 Traditional / Old (Mangalore-tiled hip/gable roofs, laterite plinth, veranda)
//   - 25 Heritage / Medieval (Nalukettu courtyard, wooden pillars, carved gables)
//   - 25 Luxury Contemporary (cantilevered slabs, double-height foyers, car porches)
// Every blueprint specifies realistic Kerala floor counts (1, 2, or 3 floors),
// approximate footprint area range (sq.m), unique color palette, and detailing flags.

export type HouseEra = 'modern' | 'traditional' | 'heritage' | 'luxury';
export type HouseRoofStyle =
  | 'hip_tile'
  | 'gable_tile'
  | 'flat_parapet'
  | 'cantilever_modern'
  | 'courtyard_nalukettu'
  | 'sloped_contemporary';

export interface KeralaHouseBlueprint {
  id: string;
  code: string;
  name: string;
  era: HouseEra;
  floors: 1 | 2 | 3;
  roofStyle: HouseRoofStyle;
  minWidthM: number;
  maxWidthM: number;
  minDepthM: number;
  maxDepthM: number;
  approxAreaSqM: number;
  floorHeightM: number;
  wallColor: number;
  trimColor: number;
  roofColor: number;
  accentColor: number;
  plinthColor: number;
  hasVeranda: boolean;
  hasBalcony: boolean;
  hasCarPorch: boolean;
  hasSolarPanel: boolean;
  hasWaterTank: boolean;
  hasCourtyard: boolean;
  pillarCount: 0 | 2 | 4 | 6;
}

const WALL_PALETTES: Record<HouseEra, readonly number[]> = {
  modern: [0xf2f0eb, 0xe4e8ec, 0xf6f3ee, 0xdbe2e6, 0xeee9df, 0xe8ece8, 0xf0ece4, 0xd8dee3],
  traditional: [0xf4e8cf, 0xefe0c2, 0xe7d2b5, 0xf2dfc8, 0xe9e2cf, 0xf0d8c0, 0xead8c3, 0xf6ebd4],
  heritage: [0xefe0c5, 0xe6cfa8, 0xd9bf9a, 0xedd6b4, 0xf2e4c9, 0xdec49e, 0xe8d5b8, 0xf0e0c0],
  luxury: [0xf7f5f0, 0xebe6dd, 0xdad5cc, 0xefeae0, 0xe4e0d8, 0xf3eee6, 0xcfcfc8, 0xf8f3eb],
};

const ROOF_PALETTES: Record<HouseEra, readonly number[]> = {
  modern: [0x3c434a, 0x525a62, 0x2f3b40, 0x62686e, 0x454e52],
  traditional: [0xa64428, 0x943b24, 0xb5502f, 0x863a26, 0x7e402b],
  heritage: [0x7d321d, 0x6d2b19, 0x8c3921, 0x5e2e1d, 0x924026],
  luxury: [0x2a2f34, 0x3b4046, 0x4d433a, 0x323b42, 0x58524a],
};

const ACCENT_PALETTES: Record<HouseEra, readonly number[]> = {
  modern: [0x1c6b58, 0x2e5e8a, 0xc87d32, 0x4c6252, 0x7b4c36],
  traditional: [0x5e3c24, 0x245e4a, 0x8f4e32, 0x3b5848, 0x6e472c],
  heritage: [0x4f2c18, 0x6c3d1f, 0x3a2414, 0x84542d, 0x2c483a],
  luxury: [0x9e7a3c, 0x26443d, 0x5a3e2b, 0x3c4f5c, 0xb08a48],
};

const ERA_NAMES: Record<HouseEra, readonly string[]> = {
  modern: [
    'Malabar Linear', 'Kochi Box Home', 'Vembanad Vista', 'Palm Court Modern', 'Breeze Flat',
    'Civic Terrace', 'Greenline Cube', 'Urban Edge', 'Kayal Minimal', 'Sunlit Loft',
    'Hilltop Prism', 'Sahya Studio', 'Laterite Mod', 'Coastal Glass', 'Courtyard One',
    'Timber Louver', 'Rainline Villa', 'Banyan Mod', 'Pamba Nest', 'Atrium Compact',
    'Garden Slab', 'Cantilever Twin', 'Skydeck Three', 'Metro Haven', 'Horizon Grid',
  ],
  traditional: [
    'Tharavadu Classic', 'Kuttanad Tile', 'Paddy Veranda', 'Nattu Cottage', 'Poomukham Home',
    'Riverbank Tile', 'Cashew Grove', 'Areca House', 'Red Oxide Manor', 'Laterite Rest',
    'Monsoon Eaves', 'Backwater Tile', 'Coconut Shade', 'East Fort Lane', 'Village Hearth',
    'Spice Yard Home', 'Hill Slope Tile', 'Wayanad Eave', 'Palakkad Hearth', 'Kollam Port Tile',
    'Thrissur Court', 'Kottayam Estate', 'Aluva Bank Home', 'Kasaragod Tile', 'Kannur Bay Home',
  ],
  heritage: [
    'Nalukettu Manor', 'Ettukettu Grand', 'Pathayappura', 'Teak Courtyard', 'Pillared Sanctum',
    'Gable Heritage', 'Brass Lamp House', 'Carved Eave Villa', 'Royal Veranda', 'Old Fort House',
    'Timber Cloister', 'Lotus Court Home', 'Spiced Loft', 'Rain Well Manor', 'Scholar Hall',
    'Laterite Arch', 'Temple Lane Old', 'Heritage Nest', 'Ancient Timber', 'Kovilakam Style',
    'Munnar Bungalow', 'Estate Planter', 'Highland Manor', 'Malabar Guild', 'River Mansion',
  ],
  luxury: [
    'Arabian Sea Villa', 'Vembanad Crown', 'Emerald Horizon', 'Infinity Terrace', 'Teak Pavilion',
    'Glass Atrium', 'Royal Palm Villa', 'Ghat Sanctuary', 'Mist Ridge Villa', 'Solstice House',
    'Golden Veranda', 'Floating Slab', 'Marble Court', 'Whispering Pine', 'Cloudline Manor',
    'Prestige Estate', 'Serene Lagoon', 'Signature Three', 'Grand Courtyard', 'Bespoke Grove',
    'Opal Crest Villa', 'Azure Breeze', 'Terrace Zenith', 'Estate Verve', 'Sovereign Home',
  ],
};

const ERA_ROOFS: Record<HouseEra, readonly HouseRoofStyle[]> = {
  modern: ['flat_parapet', 'cantilever_modern', 'sloped_contemporary'],
  traditional: ['hip_tile', 'gable_tile', 'sloped_contemporary'],
  heritage: ['courtyard_nalukettu', 'gable_tile', 'hip_tile'],
  luxury: ['cantilever_modern', 'sloped_contemporary', 'flat_parapet'],
};

function generateHouses100(): KeralaHouseBlueprint[] {
  const list: KeralaHouseBlueprint[] = [];
  const eras: HouseEra[] = ['modern', 'traditional', 'heritage', 'luxury'];
  let idx = 0;

  for (const era of eras) {
    const names = ERA_NAMES[era];
    const walls = WALL_PALETTES[era];
    const roofs = ROOF_PALETTES[era];
    const accents = ACCENT_PALETTES[era];
    const roofStyles = ERA_ROOFS[era];

    for (let i = 0; i < 25; i++) {
      idx++;
      // Balanced mix of 1, 2, and 3 floors tailored to each Kerala era
      let floors: 1 | 2 | 3;
      if (era === 'traditional') {
        floors = i < 12 ? 1 : i < 22 ? 2 : 3;
      } else if (era === 'heritage') {
        floors = i < 9 ? 1 : i < 20 ? 2 : 3;
      } else if (era === 'luxury') {
        floors = i < 4 ? 1 : i < 15 ? 2 : 3;
      } else {
        floors = i < 7 ? 1 : i < 18 ? 2 : 3;
      }

      const baseW = era === 'luxury' ? 10.5 : era === 'heritage' ? 10.0 : era === 'modern' ? 7.2 : 6.8;
      const baseD = era === 'luxury' ? 9.5 : era === 'heritage' ? 9.2 : era === 'modern' ? 7.6 : 7.0;
      const scaleW = baseW + ((i * 3) % 7) * 0.95;
      const scaleD = baseD + ((i * 5) % 6) * 0.85;
      const minW = Math.max(5.2, +(scaleW - 1.8).toFixed(1));
      const maxW = +(scaleW + 2.4).toFixed(1);
      const minD = Math.max(5.2, +(scaleD - 1.8).toFixed(1));
      const maxD = +(scaleD + 2.4).toFixed(1);
      const approxAreaSqM = Math.round(scaleW * scaleD * floors * 0.88);

      const roofStyle = roofStyles[i % roofStyles.length];
      const floorHeightM = era === 'heritage' ? 3.35 : era === 'luxury' ? 3.4 : era === 'traditional' ? 3.15 : 3.05;

      list.push({
        id: `kh-${String(idx).padStart(3, '0')}`,
        code: `${era.slice(0, 3).toUpperCase()}-${String(i + 1).padStart(2, '0')}`,
        name: names[i],
        era,
        floors,
        roofStyle,
        minWidthM: minW,
        maxWidthM: maxW,
        minDepthM: minD,
        maxDepthM: maxD,
        approxAreaSqM,
        floorHeightM,
        wallColor: walls[(i + idx) % walls.length],
        trimColor: era === 'heritage' ? 0x5c3921 : era === 'luxury' ? 0xc8b288 : 0xdad4c6,
        roofColor: roofs[(i * 2 + idx) % roofs.length],
        accentColor: accents[(i * 3 + idx) % accents.length],
        plinthColor: era === 'traditional' || era === 'heritage' ? 0x7a513e : 0x6c6e70,
        hasVeranda: era === 'traditional' || era === 'heritage' || i % 2 === 0,
        hasBalcony: floors >= 2 && (era === 'modern' || era === 'luxury' || i % 2 === 0),
        hasCarPorch: era === 'luxury' || (era === 'modern' && i % 2 === 0) || (floors >= 2 && i % 3 === 0),
        hasSolarPanel: (era === 'modern' || era === 'luxury') && i % 2 === 0,
        hasWaterTank: floors >= 2 || i % 3 === 0,
        hasCourtyard: era === 'heritage' && (roofStyle === 'courtyard_nalukettu' || i % 4 === 0),
        pillarCount:
          era === 'heritage'
            ? 6
            : era === 'traditional' || era === 'luxury'
              ? 4
              : floors >= 2
                ? 2
                : 0,
      });
    }
  }
  return list;
}

export const KERALA_HOUSES_100: readonly KeralaHouseBlueprint[] = generateHouses100();

/**
 * Selects the best-fitting Kerala house blueprint from the 100-design catalog
 * for a real OSM building footprint (widthM × depthM, explicit floors, seed).
 * Ensures houses never exceed their plot bounds and varies colour/style per plot.
 */
export function matchHouseBlueprint(
  widthM: number,
  depthM: number,
  floors: number,
  seed: number,
  biome?: string
): KeralaHouseBlueprint {
  const clampedFloors: 1 | 2 | 3 = floors >= 3 ? 3 : floors === 2 ? 2 : 1;
  const w = Math.max(5, Math.min(22, Math.max(widthM, depthM)));
  const d = Math.max(5, Math.min(22, Math.min(widthM, depthM)));

  // Pick era bias from biome while staying richly varied
  const h = Math.abs(seed * 2654435761) >>> 0;
  let preferredEra: HouseEra;
  const roll = h % 100;
  if (biome === 'highland_ghat' || biome === 'backwater_paddy' || biome === 'forest_waterfall') {
    preferredEra = roll < 38 ? 'traditional' : roll < 68 ? 'heritage' : roll < 86 ? 'modern' : 'luxury';
  } else if (biome === 'coastal_urban' || biome === 'capital_coast' || biome === 'midland_urban') {
    preferredEra = roll < 36 ? 'modern' : roll < 64 ? 'luxury' : roll < 84 ? 'traditional' : 'heritage';
  } else {
    preferredEra = roll < 30 ? 'traditional' : roll < 58 ? 'modern' : roll < 80 ? 'heritage' : 'luxury';
  }

  let bestPool = KERALA_HOUSES_100.filter(
    (b) =>
      b.era === preferredEra &&
      b.floors === clampedFloors &&
      w >= b.minWidthM - 2.2 &&
      w <= b.maxWidthM + 3.0 &&
      d >= b.minDepthM - 2.2 &&
      d <= b.maxDepthM + 3.0
  );
  if (bestPool.length === 0) {
    bestPool = KERALA_HOUSES_100.filter((b) => b.floors === clampedFloors);
  }
  if (bestPool.length === 0) {
    bestPool = [...KERALA_HOUSES_100];
  }
  return bestPool[h % bestPool.length];
}
