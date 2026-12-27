// Single source of truth for the original fictional 14-district NATTUVERSE region.
// Elongated Kerala-inspired geography (~6 km North–South x ~2.4 km West–East) with:
//   - Original smooth border polygon (0 self-intersections, NOT tracing real Kerala)
//   - 14 fictional districts across coast, backwaters, plains, metro, laterite & highlands
//   - Continuous connected road graph (expressway, coastal, arterial, ghat, bund, village)
//   - Authored hero landmarks (Luxury Villa, Festival Arcade, Hospital, School, Offices, etc.)
//   - Deterministic zoned plot planner guaranteeing zero road/building overlaps
//   - Seamless C¹ terrain heightfield with road-corridor leveling and extended sea/ridges

export type FictionalBiome =
  | 'coastal'
  | 'estuary'
  | 'plains'
  | 'wetlands'
  | 'backwater'
  | 'midland'
  | 'metro'
  | 'heritage'
  | 'laterite'
  | 'plantation'
  | 'mountain'
  | 'reservoir'
  | 'forest'
  | 'cape';

export type FictionalRoadClass = 'express' | 'coastal' | 'arterial' | 'ghat' | 'bund' | 'village';

export type FictionalPlotKind =
  | 'luxury_villa'
  | 'festival_arcade'
  | 'hospital'
  | 'school'
  | 'office_tower'
  | 'workshop'
  | 'fuel_station'
  | 'market_hall'
  | 'house_modern'
  | 'house_heritage'
  | 'house_coastal'
  | 'house_hill'
  | 'shop'
  | 'tea_stall'
  | 'bakery';

export interface FictionalDistrict {
  id: string;
  name: string;
  subtitle: string;
  biome: FictionalBiome;
  color: string;
  centerX: number;
  centerZ: number;
  elevationBandM: [number, number];
  typicalWeather: 'sunny' | 'overcast' | 'drizzle' | 'monsoon' | 'mist';
  heroLandmarkId: string;
  description: string;
  neighbours: string[];
  polygon: readonly [number, number][]; // [x, z] in metres
}

export interface FictionalRoadNode {
  id: string;
  name: string;
  districtId: string;
  x: number;
  z: number;
  hasSignal?: boolean;
  isBorderGate?: boolean;
}

export interface FictionalRoadEdge {
  id: string;
  name: string;
  roadClass: FictionalRoadClass;
  from: string;
  to: string;
  widthM: number;
  speedLimitKmh: number;
  surface: 'asphalt' | 'gravel' | 'cobble' | 'bridge' | 'sand';
  via?: readonly [number, number][]; // intermediate [x, z] control points
  isBridge?: boolean;
  hasLamps?: boolean;
  hasDivider?: boolean;
}

export interface FictionalLandmark {
  id: string;
  name: string;
  category:
    | 'villa'
    | 'arcade'
    | 'hospital'
    | 'school'
    | 'office'
    | 'workshop'
    | 'fuel'
    | 'market'
    | 'viewpoint'
    | 'race';
  districtId: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  rotationY: number;
  description: string;
  fastTravelHeading: number;
  spawnX: number;
  spawnZ: number;
}

export interface FictionalBuildingPlot {
  id: string;
  kind: FictionalPlotKind;
  districtId: string;
  name: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  rotationY: number;
  floors: 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10;
  colorIndex: number;
  isHero: boolean;
}

export interface SampledRoadPolyline {
  edge: FictionalRoadEdge;
  points: [number, number][];
  lengthM: number;
}

export const WORLD_HALF_W = 1200;
export const WORLD_HALF_H = 3000;
export const SEA_LEVEL = 0;

/** Smooth natural western shoreline X(z) curving between -860 and -520 */
export function coastlineX(z: number): number {
  return (
    -680 +
    Math.sin(z * 0.00145) * 95 +
    Math.cos(z * 0.0031 + 0.6) * 48 +
    Math.sin(z * 0.00055 - 0.3) * 55
  );
}

/** Smooth eastern mountain ridge crest X(z) */
export function eastRidgeX(z: number): number {
  return 920 + Math.sin(z * 0.0011 + 1.2) * 110 + Math.cos(z * 0.0024) * 55;
}

// Original elongated fictional region border polygon [x, z] in metres (0 self-intersections).
// Does NOT trace real Kerala boundaries. Leaves generous coastal beach & highland buffers.
export const REGION_BORDER_POLYGON: readonly [number, number][] = [
  [-620, -2920],
  [-120, -2980],
  [440, -2940],
  [880, -2780],
  [1040, -2380],
  [1090, -1820],
  [1120, -1240],
  [1080, -680],
  [1140, -120],
  [1160, 460],
  [1110, 1080],
  [1060, 1680],
  [990, 2260],
  [860, 2760],
  [460, 2960],
  [-120, 2980],
  [-580, 2860],
  [-740, 2420],
  [-820, 1880],
  [-780, 1320],
  [-840, 760],
  [-860, 220],
  [-820, -340],
  [-880, -900],
  [-840, -1480],
  [-790, -2060],
  [-760, -2560],
];

function makeDistrictRect(
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  skewN = 0,
  skewS = 0
): readonly [number, number][] {
  return [
    [x0 + skewN, z0],
    [x1 + skewN, z0],
    [x1 + skewS, z1],
    [x0 + skewS, z1],
  ];
}

export const FICTIONAL_DISTRICTS: FictionalDistrict[] = [
  {
    id: 'kadalvani',
    name: 'Kadalvani',
    subtitle: 'Northern Fishing Coast',
    biome: 'coastal',
    color: '#3aa4c4',
    centerX: -360,
    centerZ: -2520,
    elevationBandM: [1, 8],
    typicalWeather: 'sunny',
    heroLandmarkId: 'lm-kadalvani-pier',
    description: 'Breezy northern harbour, lighthouse pier, golden beaches, and coastal fish markets.',
    neighbours: ['vellithura', 'maruthara'],
    polygon: makeDistrictRect(-740, 80, -2900, -2100, 40, -10),
  },
  {
    id: 'vellithura',
    name: 'Vellithura',
    subtitle: 'Estuary & Island Belt',
    biome: 'estuary',
    color: '#2fb8a6',
    centerX: -460,
    centerZ: -1720,
    elevationBandM: [1, 6],
    typicalWeather: 'overcast',
    heroLandmarkId: 'lm-vellithura-bridge',
    description: 'Winding estuarine bridges, mangrove lagoons, and boat-building yards.',
    neighbours: ['kadalvani', 'maruthara', 'ponnely', 'neerthalam'],
    polygon: makeDistrictRect(-790, -80, -2100, -1300, -10, 0),
  },
  {
    id: 'maruthara',
    name: 'Maruthara',
    subtitle: 'River Plains',
    biome: 'plains',
    color: '#5fb064',
    centerX: 380,
    centerZ: -2150,
    elevationBandM: [4, 22],
    typicalWeather: 'sunny',
    heroLandmarkId: 'lm-maruthara-market',
    description: 'Wide leafy avenues, old spice market square, and long river bridges.',
    neighbours: ['kadalvani', 'vellithura', 'vayalmeri', 'thelivana'],
    polygon: makeDistrictRect(80, 960, -2800, -1620, 0, 20),
  },
  {
    id: 'ponnely',
    name: 'Ponnely',
    subtitle: 'Paddy & Wetlands',
    biome: 'wetlands',
    color: '#88c456',
    centerX: -420,
    centerZ: -1020,
    elevationBandM: [1, 5],
    typicalWeather: 'drizzle',
    heroLandmarkId: 'lm-ponnely-bund',
    description: 'Emerald paddy fields criss-crossed by narrow sunset bund roads and canals.',
    neighbours: ['vellithura', 'neerthalam', 'vayalmeri', 'perunila'],
    polygon: makeDistrictRect(-820, 20, -1300, -760),
  },
  {
    id: 'neerthalam',
    name: 'Neerthalam',
    subtitle: 'Backwater Lagoons',
    biome: 'backwater',
    color: '#2c8fc9',
    centerX: -480,
    centerZ: -540,
    elevationBandM: [1, 6],
    typicalWeather: 'sunny',
    heroLandmarkId: 'lm-neerthalam-ferry',
    description: 'Reflective palm-lined lagoons, waterfront cafés, and ferry piers.',
    neighbours: ['ponnely', 'perunila'],
    polygon: makeDistrictRect(-810, -240, -760, -320),
  },
  {
    id: 'vayalmeri',
    name: 'Vayalmeri',
    subtitle: 'Midland Market Towns',
    biome: 'midland',
    color: '#d99a4e',
    centerX: 280,
    centerZ: -1080,
    elevationBandM: [5, 24],
    typicalWeather: 'overcast',
    heroLandmarkId: 'lm-vayalmeri-hub',
    description: 'Bustling mid-country junction towns, bus depots, workshops, and bakeries.',
    neighbours: ['maruthara', 'ponnely', 'perunila', 'manjora', 'thelivana'],
    polygon: makeDistrictRect(20, 620, -1620, -480),
  },
  {
    id: 'thelivana',
    name: 'Thelivana',
    subtitle: 'Forest-Edge Sanctuary',
    biome: 'forest',
    color: '#2d7a4f',
    centerX: 820,
    centerZ: -1240,
    elevationBandM: [18, 65],
    typicalWeather: 'mist',
    heroLandmarkId: 'lm-thelivana-watch',
    description: 'Shaded canopy roads curving along the cool northeastern highland reserve.',
    neighbours: ['maruthara', 'vayalmeri', 'manjora'],
    polygon: makeDistrictRect(620, 1080, -1720, -720),
  },
  {
    id: 'perunila',
    name: 'Perunila',
    subtitle: 'Metropolitan Starter Core',
    biome: 'metro',
    color: '#e6b85c',
    centerX: 0,
    centerZ: 0,
    elevationBandM: [2, 12],
    typicalWeather: 'sunny',
    heroLandmarkId: 'lm-hillcrest-villa',
    description: 'Flagship coastal metropolis: Hillcrest Luxury Villa, Festival Arcade, Skyline Offices, Hospital & Academy.',
    neighbours: ['neerthalam', 'ponnely', 'vayalmeri', 'thazhavur', 'kallimedu', 'manjora'],
    polygon: makeDistrictRect(-820, 460, -480, 560),
  },
  {
    id: 'manjora',
    name: 'Manjora',
    subtitle: 'Plantation Slopes',
    biome: 'plantation',
    color: '#4ea854',
    centerX: 780,
    centerZ: -200,
    elevationBandM: [22, 72],
    typicalWeather: 'mist',
    heroLandmarkId: 'lm-manjora-estate',
    description: 'Terraced tea and spice slopes linked by sweeping mist-kissed hairpin curves.',
    neighbours: ['thelivana', 'vayalmeri', 'perunila', 'kurinjivaram'],
    polygon: makeDistrictRect(460, 1110, -720, 320),
  },
  {
    id: 'kurinjivaram',
    name: 'Kurinjivaram',
    subtitle: 'High Mountain Spine',
    biome: 'mountain',
    color: '#6b94c4',
    centerX: 820,
    centerZ: 820,
    elevationBandM: [36, 95],
    typicalWeather: 'mist',
    heroLandmarkId: 'lm-kurinji-pass',
    description: 'Dramatic mountain pass with cloud viewpoints, rock cuttings, and ridge roads.',
    neighbours: ['manjora', 'kallimedu', 'aruvellam'],
    polygon: makeDistrictRect(480, 1100, 320, 1340),
  },
  {
    id: 'kallimedu',
    name: 'Kallimedu',
    subtitle: 'Laterite Highlands',
    biome: 'laterite',
    color: '#c96f4b',
    centerX: 180,
    centerZ: 1080,
    elevationBandM: [8, 30],
    typicalWeather: 'sunny',
    heroLandmarkId: 'lm-kallimedu-overlook',
    description: 'Red-earth hill roads, laterite walls, workshops, and breezy ridge towns.',
    neighbours: ['perunila', 'thazhavur', 'kurinjivaram', 'aruvellam'],
    polygon: makeDistrictRect(-180, 480, 560, 1580),
  },
  {
    id: 'thazhavur',
    name: 'Thazhavur',
    subtitle: 'Heritage & Craft Belt',
    biome: 'heritage',
    color: '#d47c5e',
    centerX: -480,
    centerZ: 1220,
    elevationBandM: [2, 14],
    typicalWeather: 'sunny',
    heroLandmarkId: 'lm-thazhavur-pavilion',
    description: 'Old tiled-roof lanes, craft markets, cultural squares, and coastal avenues.',
    neighbours: ['perunila', 'kallimedu', 'chooramala'],
    polygon: makeDistrictRect(-810, -180, 560, 1920),
  },
  {
    id: 'aruvellam',
    name: 'Aruvellam',
    subtitle: 'River & Dam Country',
    biome: 'reservoir',
    color: '#3499b5',
    centerX: 520,
    centerZ: 1820,
    elevationBandM: [16, 62],
    typicalWeather: 'drizzle',
    heroLandmarkId: 'lm-aruvellam-dam',
    description: 'Scenic reservoir gorge, arch dam causeway, and quiet lakeside villages.',
    neighbours: ['kallimedu', 'kurinjivaram', 'chooramala'],
    polygon: makeDistrictRect(80, 1020, 1340, 2280),
  },
  {
    id: 'chooramala',
    name: 'Chooramala',
    subtitle: 'Southern Highland & Cape',
    biome: 'cape',
    color: '#cf9d48',
    centerX: -60,
    centerZ: 2420,
    elevationBandM: [2, 42],
    typicalWeather: 'sunny',
    heroLandmarkId: 'lm-chooramala-cape',
    description: 'Grand southern road-trip finale where forested foothills sweep down to the sea.',
    neighbours: ['thazhavur', 'kallimedu', 'aruvellam'],
    polygon: makeDistrictRect(-740, 840, 1920, 2900, 0, -40),
  },
];

// Connected road graph nodes spanning all 14 districts
export const FICTIONAL_ROAD_NODES: FictionalRoadNode[] = [
  // Perunila Starter Metro Core (rich ring + grand boulevard centered at 0,0)
  { id: 'prn-south', name: 'Perunila South Gate', districtId: 'perunila', x: 0, z: 320, hasSignal: true },
  { id: 'prn-center', name: 'Perunila Grand Circle', districtId: 'perunila', x: 0, z: -20, hasSignal: true },
  { id: 'prn-north', name: 'Perunila North Junction', districtId: 'perunila', x: 0, z: -360, hasSignal: true },
  { id: 'prn-west-s', name: 'Arcade Promenade South', districtId: 'perunila', x: -340, z: 320 },
  { id: 'prn-west', name: 'Festival Arcade Plaza', districtId: 'perunila', x: -340, z: -20, hasSignal: true },
  { id: 'prn-west-n', name: 'Academy West Crossing', districtId: 'perunila', x: -340, z: -360 },
  { id: 'prn-east-s', name: 'Villa Estate South', districtId: 'perunila', x: 340, z: 320 },
  { id: 'prn-east', name: 'Hospital Avenue East', districtId: 'perunila', x: 340, z: -20, hasSignal: true },
  { id: 'prn-east-n', name: 'Skyline Tech East', districtId: 'perunila', x: 340, z: -360 },
  { id: 'prn-coast', name: 'Perunila Beachfront', districtId: 'perunila', x: -560, z: -20 },

  // Northern districts
  { id: 'nee-ferry', name: 'Neerthalam Ferry Pier', districtId: 'neerthalam', x: -520, z: -560 },
  { id: 'pon-bund', name: 'Ponnely Sunset Bund', districtId: 'ponnely', x: -340, z: -1040 },
  { id: 'vay-hub', name: 'Vayalmeri Bus Hub', districtId: 'vayalmeri', x: 180, z: -1080, hasSignal: true },
  { id: 'the-watch', name: 'Thelivana Sanctuary Gate', districtId: 'thelivana', x: 780, z: -1240 },
  { id: 'vel-bridge', name: 'Vellithura Bridge West', districtId: 'vellithura', x: -480, z: -1720 },
  { id: 'mar-market', name: 'Maruthara Market Square', districtId: 'maruthara', x: 300, z: -2140, hasSignal: true },
  { id: 'kad-harbour', name: 'Kadalvani Harbour', districtId: 'kadalvani', x: -420, z: -2540 },
  { id: 'kad-north', name: 'North Border Highway Gate', districtId: 'kadalvani', x: -40, z: -2780, isBorderGate: true },

  // Eastern & Southern districts
  { id: 'man-estate', name: 'Manjora Tea Estate', districtId: 'manjora', x: 780, z: -180 },
  { id: 'kur-pass', name: 'Kurinjivaram Cloud Pass', districtId: 'kurinjivaram', x: 820, z: 820 },
  { id: 'kal-town', name: 'Kallimedu Ridge Junction', districtId: 'kallimedu', x: 140, z: 1080, hasSignal: true },
  { id: 'tha-square', name: 'Thazhavur Craft Square', districtId: 'thazhavur', x: -480, z: 1220, hasSignal: true },
  { id: 'aru-dam', name: 'Aruvellam Arch Dam', districtId: 'aruvellam', x: 520, z: 1820 },
  { id: 'cho-cape', name: 'Chooramala Cape', districtId: 'chooramala', x: -340, z: 2420 },
  { id: 'cho-south', name: 'South Border Cape Gate', districtId: 'chooramala', x: 80, z: 2740, isBorderGate: true },
];

export const FICTIONAL_ROAD_EDGES: FictionalRoadEdge[] = [
  // Perunila Grand Boulevard & Metro Ring
  { id: 'ed-prn-blvd-s', name: 'Perunila Grand Boulevard', roadClass: 'express', from: 'prn-south', to: 'prn-center', widthM: 16, speedLimitKmh: 70, surface: 'asphalt', hasLamps: true, hasDivider: true },
  { id: 'ed-prn-blvd-n', name: 'Perunila Skyline Avenue', roadClass: 'express', from: 'prn-center', to: 'prn-north', widthM: 16, speedLimitKmh: 70, surface: 'asphalt', hasLamps: true, hasDivider: true },
  { id: 'ed-prn-cross-w', name: 'Festival Arcade Road', roadClass: 'arterial', from: 'prn-center', to: 'prn-west', widthM: 12, speedLimitKmh: 50, surface: 'asphalt', hasLamps: true },
  { id: 'ed-prn-cross-e', name: 'Medical Centre Way', roadClass: 'arterial', from: 'prn-center', to: 'prn-east', widthM: 12, speedLimitKmh: 50, surface: 'asphalt', hasLamps: true },
  { id: 'ed-prn-beach', name: 'Sunset Promenade', roadClass: 'coastal', from: 'prn-west', to: 'prn-coast', widthM: 10, speedLimitKmh: 45, surface: 'asphalt', hasLamps: true },
  { id: 'ed-prn-ring-ws', name: 'Arcade South Link', roadClass: 'arterial', from: 'prn-west-s', to: 'prn-west', widthM: 11, speedLimitKmh: 50, surface: 'asphalt', hasLamps: true },
  { id: 'ed-prn-ring-wn', name: 'Academy Lane', roadClass: 'arterial', from: 'prn-west', to: 'prn-west-n', widthM: 11, speedLimitKmh: 45, surface: 'asphalt', hasLamps: true },
  { id: 'ed-prn-ring-es', name: 'Hillcrest Villa Drive', roadClass: 'arterial', from: 'prn-east-s', to: 'prn-east', widthM: 11, speedLimitKmh: 45, surface: 'asphalt', hasLamps: true },
  { id: 'ed-prn-ring-en', name: 'Tech Park Crescent', roadClass: 'arterial', from: 'prn-east', to: 'prn-east-n', widthM: 11, speedLimitKmh: 50, surface: 'asphalt', hasLamps: true },
  { id: 'ed-prn-s-w', name: 'South Ring West', roadClass: 'arterial', from: 'prn-south', to: 'prn-west-s', widthM: 12, speedLimitKmh: 60, surface: 'asphalt', hasLamps: true },
  { id: 'ed-prn-s-e', name: 'South Ring East', roadClass: 'arterial', from: 'prn-south', to: 'prn-east-s', widthM: 12, speedLimitKmh: 60, surface: 'asphalt', hasLamps: true },
  { id: 'ed-prn-n-w', name: 'North Ring West', roadClass: 'arterial', from: 'prn-north', to: 'prn-west-n', widthM: 12, speedLimitKmh: 60, surface: 'asphalt', hasLamps: true },
  { id: 'ed-prn-n-e', name: 'North Ring East', roadClass: 'arterial', from: 'prn-north', to: 'prn-east-n', widthM: 12, speedLimitKmh: 60, surface: 'asphalt', hasLamps: true },

  // Western Coastal Expressway (NH-1)
  { id: 'ed-nh1-prn-nee', name: 'Backwater Coastal Hwy', roadClass: 'coastal', from: 'prn-coast', to: 'nee-ferry', widthM: 11, speedLimitKmh: 65, surface: 'asphalt', via: [[-565, -280]], hasLamps: true },
  { id: 'ed-nh1-nee-pon', name: 'Ponnely Lagoon Causeway', roadClass: 'bund', from: 'nee-ferry', to: 'pon-bund', widthM: 9.5, speedLimitKmh: 50, surface: 'asphalt', via: [[-450, -810]], isBridge: true, hasLamps: true },
  { id: 'ed-nh1-pon-vel', name: 'Vellithura Estuary Hwy', roadClass: 'coastal', from: 'pon-bund', to: 'vel-bridge', widthM: 11, speedLimitKmh: 65, surface: 'asphalt', via: [[-490, -1380]], hasLamps: true },
  { id: 'ed-nh1-vel-kad', name: 'Kadalvani Harbour Hwy', roadClass: 'coastal', from: 'vel-bridge', to: 'kad-harbour', widthM: 11.5, speedLimitKmh: 70, surface: 'asphalt', via: [[-510, -2140]], isBridge: true, hasLamps: true },
  { id: 'ed-nh1-kad-gate', name: 'Northern Frontier Hwy', roadClass: 'express', from: 'kad-harbour', to: 'kad-north', widthM: 13, speedLimitKmh: 80, surface: 'asphalt', hasLamps: true, hasDivider: true },
  { id: 'ed-nh1-prn-tha', name: 'Thazhavur Coastal Hwy', roadClass: 'coastal', from: 'prn-west-s', to: 'tha-square', widthM: 12, speedLimitKmh: 75, surface: 'asphalt', via: [[-440, 760]], hasLamps: true },
  { id: 'ed-nh1-tha-cho', name: 'Chooramala Sea Drive', roadClass: 'coastal', from: 'tha-square', to: 'cho-cape', widthM: 11.5, speedLimitKmh: 70, surface: 'asphalt', via: [[-480, 1840]], hasLamps: true },
  { id: 'ed-nh1-cho-gate', name: 'Southern Cape Expressway', roadClass: 'express', from: 'cho-cape', to: 'cho-south', widthM: 13, speedLimitKmh: 80, surface: 'asphalt', hasLamps: true, hasDivider: true },

  // Central Grand Spine Highway (NH-2)
  { id: 'ed-nh2-prn-vay', name: 'Midland Spine Hwy', roadClass: 'express', from: 'prn-north', to: 'vay-hub', widthM: 14, speedLimitKmh: 85, surface: 'asphalt', via: [[60, -720]], hasLamps: true, hasDivider: true },
  { id: 'ed-nh2-vay-mar', name: 'Maruthara Plains Hwy', roadClass: 'express', from: 'vay-hub', to: 'mar-market', widthM: 14, speedLimitKmh: 85, surface: 'asphalt', via: [[290, -1620]], hasLamps: true, hasDivider: true },
  { id: 'ed-nh2-mar-gate', name: 'Maruthara North Express', roadClass: 'express', from: 'mar-market', to: 'kad-north', widthM: 13, speedLimitKmh: 85, surface: 'asphalt', via: [[180, -2520]], hasLamps: true, hasDivider: true },
  { id: 'ed-nh2-prn-kal', name: 'Kallimedu Spine Hwy', roadClass: 'express', from: 'prn-south', to: 'kal-town', widthM: 14, speedLimitKmh: 85, surface: 'asphalt', via: [[40, 720]], hasLamps: true, hasDivider: true },
  { id: 'ed-nh2-kal-aru', name: 'Aruvellam Gorge Hwy', roadClass: 'express', from: 'kal-town', to: 'aru-dam', widthM: 13, speedLimitKmh: 75, surface: 'asphalt', via: [[320, 1460]], hasLamps: true },
  { id: 'ed-nh2-aru-gate', name: 'Southern Foothills Hwy', roadClass: 'express', from: 'aru-dam', to: 'cho-south', widthM: 13, speedLimitKmh: 80, surface: 'asphalt', via: [[360, 2320]], hasLamps: true },

  // Eastern Highland Ghat Road (SH-1)
  { id: 'ed-sh1-mar-the', name: 'Thelivana Forest Rd', roadClass: 'ghat', from: 'mar-market', to: 'the-watch', widthM: 9.5, speedLimitKmh: 55, surface: 'asphalt', via: [[640, -1720]] },
  { id: 'ed-sh1-the-man', name: 'Manjora Mist Pass', roadClass: 'ghat', from: 'the-watch', to: 'man-estate', widthM: 9.0, speedLimitKmh: 45, surface: 'asphalt', via: [[860, -720], [720, -480]] },
  { id: 'ed-sh1-man-kur', name: 'Kurinjivaram Hairpins', roadClass: 'ghat', from: 'man-estate', to: 'kur-pass', widthM: 8.8, speedLimitKmh: 40, surface: 'asphalt', via: [[910, 180], [720, 480]] },
  { id: 'ed-sh1-kur-aru', name: 'Reservoir Descent Rd', roadClass: 'ghat', from: 'kur-pass', to: 'aru-dam', widthM: 9.2, speedLimitKmh: 50, surface: 'asphalt', via: [[760, 1360]] },

  // Cross-District Connectors
  { id: 'ed-cx-pon-vay', name: 'Paddy Bund Cross Rd', roadClass: 'bund', from: 'pon-bund', to: 'vay-hub', widthM: 9.0, speedLimitKmh: 50, surface: 'asphalt' },
  { id: 'ed-cx-vel-mar', name: 'Estuary River Link', roadClass: 'arterial', from: 'vel-bridge', to: 'mar-market', widthM: 10.5, speedLimitKmh: 60, surface: 'asphalt', via: [[-80, -1920]] },
  { id: 'ed-cx-vay-the', name: 'Sanctuary Approach', roadClass: 'village', from: 'vay-hub', to: 'the-watch', widthM: 8.5, speedLimitKmh: 45, surface: 'gravel' },
  { id: 'ed-cx-prn-man', name: 'Plantation Climb', roadClass: 'ghat', from: 'prn-east', to: 'man-estate', widthM: 9.5, speedLimitKmh: 50, surface: 'asphalt', via: [[560, -90]] },
  { id: 'ed-cx-tha-kal', name: 'Laterite Heritage Link', roadClass: 'arterial', from: 'tha-square', to: 'kal-town', widthM: 10.5, speedLimitKmh: 60, surface: 'asphalt' },
  { id: 'ed-cx-kal-kur', name: 'Cloud Ridge Climb', roadClass: 'ghat', from: 'kal-town', to: 'kur-pass', widthM: 8.8, speedLimitKmh: 45, surface: 'asphalt', via: [[500, 960]] },
  { id: 'ed-cx-prn-nee', name: 'North West Lagoon Rd', roadClass: 'village', from: 'prn-west-n', to: 'nee-ferry', widthM: 8.5, speedLimitKmh: 45, surface: 'asphalt' },
];

// Authored Hero Landmarks — guaranteed dedicated plots with clear driveways
export const FICTIONAL_LANDMARKS: FictionalLandmark[] = [
  {
    id: 'lm-hillcrest-villa',
    name: 'Hillcrest Luxury Villa',
    category: 'villa',
    districtId: 'perunila',
    x: 42,
    z: 92,
    halfW: 20,
    halfD: 16,
    rotationY: -Math.PI / 2,
    description: 'Ilan Dev’s tropical modern residence with glass living wing, courtyard pool, terrace deck & 2-car carport.',
    fastTravelHeading: 0,
    spawnX: 5,
    spawnZ: 92,
  },
  {
    id: 'lm-festival-arcade',
    name: 'Grand Festival Arcade',
    category: 'arcade',
    districtId: 'perunila',
    x: -52,
    z: 88,
    halfW: 26,
    halfD: 20,
    rotationY: Math.PI / 2,
    description: 'Non-wagering entertainment hall with illuminated dome, music stage & kart time-trial circuit (fixed rewards only).',
    fastTravelHeading: 0,
    spawnX: -6,
    spawnZ: 88,
  },
  {
    id: 'lm-perunila-hospital',
    name: 'Perunila Medical Centre',
    category: 'hospital',
    districtId: 'perunila',
    x: 52,
    z: -112,
    halfW: 22,
    halfD: 15,
    rotationY: -Math.PI / 2,
    description: 'Modern 4-storey regional hospital with covered ambulance drop-off bay and emergency drive.',
    fastTravelHeading: 0,
    spawnX: 6,
    spawnZ: -112,
  },
  {
    id: 'lm-perunila-school',
    name: 'Nattuverse Academy',
    category: 'school',
    districtId: 'perunila',
    x: -54,
    z: -130,
    halfW: 24,
    halfD: 18,
    rotationY: Math.PI / 2,
    description: 'Courtyard public school campus with tiled veranda wings, clock gable, and green sports ground.',
    fastTravelHeading: 0,
    spawnX: -6,
    spawnZ: -130,
  },
  {
    id: 'lm-skyline-towers',
    name: 'Perunila Skyline Offices',
    category: 'office',
    districtId: 'perunila',
    x: 48,
    z: -245,
    halfW: 24,
    halfD: 18,
    rotationY: -Math.PI / 2,
    description: 'Reflective glass commercial towers anchoring Perunila’s north boulevard.',
    fastTravelHeading: 0,
    spawnX: 5,
    spawnZ: -245,
  },
  {
    id: 'lm-ilan-workshop',
    name: 'Ilan Auto Works Garage',
    category: 'workshop',
    districtId: 'perunila',
    x: -44,
    z: -240,
    halfW: 16,
    halfD: 12,
    rotationY: Math.PI / 2,
    description: 'Family tuning garage, test bay & starting point for the first story test run.',
    fastTravelHeading: 0,
    spawnX: -5,
    spawnZ: -240,
  },
  {
    id: 'lm-arcade-race',
    name: 'Perunila Circuit Start',
    category: 'race',
    districtId: 'perunila',
    x: -340,
    z: -20,
    halfW: 12,
    halfD: 12,
    rotationY: 0,
    description: 'Start gate for the Perunila Boulevard Loop and Festival Arcade Time Trial.',
    fastTravelHeading: -Math.PI / 2,
    spawnX: -328,
    spawnZ: -20,
  },
  {
    id: 'lm-highway-fuel',
    name: 'Perunila Highway Fuel',
    category: 'fuel',
    districtId: 'perunila',
    x: 40,
    z: 215,
    halfW: 14,
    halfD: 11,
    rotationY: -Math.PI / 2,
    description: 'Modern canopy fuel & EV rapid-charge stop right along South Boulevard.',
    fastTravelHeading: 0,
    spawnX: 5,
    spawnZ: 215,
  },
  // Regional Hero Landmarks (1 per other district)
  { id: 'lm-kadalvani-pier', name: 'Kadalvani Lighthouse Pier', category: 'viewpoint', districtId: 'kadalvani', x: -468, z: -2540, halfW: 18, halfD: 14, rotationY: Math.PI / 2, description: 'Harbour lighthouse overlooking the northern fishing bay.', fastTravelHeading: 0, spawnX: -420, spawnZ: -2540 },
  { id: 'lm-vellithura-bridge', name: 'Vellithura Twin Span', category: 'viewpoint', districtId: 'vellithura', x: -535, z: -1720, halfW: 18, halfD: 14, rotationY: Math.PI / 2, description: 'Estuary ferry viewpoint and twin bridge promenade.', fastTravelHeading: 0, spawnX: -480, spawnZ: -1720 },
  { id: 'lm-maruthara-market', name: 'Maruthara Old Market', category: 'market', districtId: 'maruthara', x: 356, z: -2140, halfW: 20, halfD: 16, rotationY: -Math.PI / 2, description: 'Historic river-plain market square & spice stalls.', fastTravelHeading: 0, spawnX: 300, spawnZ: -2140 },
  { id: 'lm-ponnely-bund', name: 'Ponnely Sunset Bund', category: 'viewpoint', districtId: 'ponnely', x: -395, z: -1040, halfW: 16, halfD: 12, rotationY: Math.PI / 2, description: 'Panoramic view over broad emerald paddy fields.', fastTravelHeading: 0, spawnX: -340, spawnZ: -1040 },
  { id: 'lm-neerthalam-ferry', name: 'Neerthalam Ferry Terminal', category: 'viewpoint', districtId: 'neerthalam', x: -575, z: -560, halfW: 18, halfD: 14, rotationY: Math.PI / 2, description: 'Backwater terminal with palm-shaded piers.', fastTravelHeading: 0, spawnX: -520, spawnZ: -560 },
  { id: 'lm-vayalmeri-hub', name: 'Vayalmeri Bus Hub', category: 'market', districtId: 'vayalmeri', x: 232, z: -1080, halfW: 22, halfD: 15, rotationY: -Math.PI / 2, description: 'Central regional bus depot, bakery lane, and repair bay.', fastTravelHeading: 0, spawnX: 180, spawnZ: -1080 },
  { id: 'lm-thelivana-watch', name: 'Thelivana Canopy Watch', category: 'viewpoint', districtId: 'thelivana', x: 830, z: -1240, halfW: 16, halfD: 14, rotationY: -Math.PI / 2, description: 'Elevated forest-edge viewpoint overlooking the valley.', fastTravelHeading: 0, spawnX: 780, spawnZ: -1240 },
  { id: 'lm-manjora-estate', name: 'Manjora Mist Estate', category: 'villa', districtId: 'manjora', x: 834, z: -180, halfW: 18, halfD: 14, rotationY: -Math.PI / 2, description: 'Hillside tea planter’s lodge surrounded by misty terraces.', fastTravelHeading: 0, spawnX: 780, spawnZ: -180 },
  { id: 'lm-kurinji-pass', name: 'Kurinjivaram Cloud Pass', category: 'viewpoint', districtId: 'kurinjivaram', x: 874, z: 820, halfW: 18, halfD: 14, rotationY: -Math.PI / 2, description: 'Highest sweeping ridge lookout in NATTUVERSE.', fastTravelHeading: 0, spawnX: 820, spawnZ: 820 },
  { id: 'lm-kallimedu-overlook', name: 'Kallimedu Red Overlook', category: 'viewpoint', districtId: 'kallimedu', x: 196, z: 1080, halfW: 16, halfD: 14, rotationY: -Math.PI / 2, description: 'Warm laterite cliff ridge road and town square.', fastTravelHeading: 0, spawnX: 140, spawnZ: 1080 },
  { id: 'lm-thazhavur-pavilion', name: 'Thazhavur Craft Pavilion', category: 'market', districtId: 'thazhavur', x: -535, z: 1220, halfW: 20, halfD: 16, rotationY: Math.PI / 2, description: 'Heritage tiled square for local art, pottery, and music.', fastTravelHeading: 0, spawnX: -480, spawnZ: 1220 },
  { id: 'lm-aruvellam-dam', name: 'Aruvellam Arch Dam', category: 'viewpoint', districtId: 'aruvellam', x: 576, z: 1820, halfW: 20, halfD: 14, rotationY: -Math.PI / 2, description: 'Engineering lookout overlooking the wide highland reservoir.', fastTravelHeading: 0, spawnX: 520, spawnZ: 1820 },
  { id: 'lm-chooramala-cape', name: 'Chooramala Cape Promenade', category: 'viewpoint', districtId: 'chooramala', x: -395, z: 2420, halfW: 18, halfD: 14, rotationY: Math.PI / 2, description: 'Grand southern cape finale where mountains meet the sea.', fastTravelHeading: 0, spawnX: -340, spawnZ: 2420 },
];

export const DEFAULT_SPAWN = {
  x: -2.8, // Left-hand lane heading north toward the Villa / Arcade / Skyline vista!
  z: 168,
  heading: 0, // Facing -Z (North down Perunila Grand Boulevard)
  districtId: 'perunila',
};

// Cached road node lookup and sampled polylines
const nodeById = new Map<string, FictionalRoadNode>();
for (const n of FICTIONAL_ROAD_NODES) nodeById.set(n.id, n);

export function getRoadNode(id: string): FictionalRoadNode | undefined {
  return nodeById.get(id);
}

function catmullRomSample(pts: [number, number][], segsPerSpan = 8): [number, number][] {
  if (pts.length <= 2) {
    const out: [number, number][] = [];
    const [a, b] = [pts[0], pts[pts.length - 1]];
    const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(2, Math.min(20, Math.ceil(dist / 60)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    return out;
  }
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < segsPerSpan; s++) {
      const t = s / segsPerSpan;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1[0] +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const z =
        0.5 *
        (2 * p1[1] +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      out.push([x, z]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

let cachedPolylines: SampledRoadPolyline[] | null = null;
export function getSampledRoadPolylines(): SampledRoadPolyline[] {
  if (cachedPolylines) return cachedPolylines;
  cachedPolylines = FICTIONAL_ROAD_EDGES.map((edge) => {
    const a = nodeById.get(edge.from);
    const b = nodeById.get(edge.to);
    if (!a || !b) return { edge, points: [], lengthM: 0 };
    const ctrl: [number, number][] = [[a.x, a.z], ...(edge.via ?? []), [b.x, b.z]];
    const points = catmullRomSample(ctrl, edge.roadClass === 'ghat' ? 14 : 10);
    let lengthM = 0;
    for (let i = 0; i < points.length - 1; i++) {
      lengthM += Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
    }
    return { edge, points, lengthM };
  });
  return cachedPolylines;
}

export function distanceToSegmentSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const lSq = vx * vx + vz * vz;
  if (lSq < 1e-6) return (px - ax) ** 2 + (pz - az) ** 2;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lSq));
  const dx = px - (ax + t * vx);
  const dz = pz - (az + t * vz);
  return dx * dx + dz * dz;
}

export interface NearestRoadResult {
  edge: FictionalRoadEdge;
  distM: number;
  halfWidthM: number;
  surface: FictionalRoadEdge['surface'];
  roadX: number;
  roadZ: number;
}

export function queryNearestRoad(x: number, z: number): NearestRoadResult | null {
  const polylines = getSampledRoadPolylines();
  let bestDistSq = Infinity;
  let bestEdge: FictionalRoadEdge | null = null;
  let bestX = x;
  let bestZ = z;
  for (let e = 0; e < polylines.length; e++) {
    const poly = polylines[e];
    const pts = poly.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i][0];
      const az = pts[i][1];
      const bx = pts[i + 1][0];
      const bz = pts[i + 1][1];
      const vx = bx - ax;
      const vz = bz - az;
      const lSq = vx * vx + vz * vz;
      const t = lSq < 1e-6 ? 0 : Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / lSq));
      const rx = ax + t * vx;
      const rz = az + t * vz;
      const dSq = (x - rx) ** 2 + (z - rz) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestEdge = poly.edge;
        bestX = rx;
        bestZ = rz;
      }
    }
  }
  if (!bestEdge) return null;
  return {
    edge: bestEdge,
    distM: Math.sqrt(bestDistSq),
    halfWidthM: bestEdge.widthM * 0.5,
    surface: bestEdge.surface,
    roadX: bestX,
    roadZ: bestZ,
  };
}

/** Raw natural terrain height before road flattening */
function rawTerrainHeight(x: number, z: number): number {
  const coast = coastlineX(z);
  const dxCoast = x - coast;
  // Sea bed west of coastline
  if (dxCoast < 0) {
    return Math.max(-18, dxCoast * 0.08);
  }
  // Smooth coastal beach rise
  const beachBlend = Math.min(1, dxCoast / 85);
  let h = beachBlend * 1.45;

  // Flat metropolitan Perunila core pad so skyscrapers, villa, arcade, hospital & school sit cleanly
  const metroDx = Math.max(0, Math.abs(x) - 380);
  const metroDz = Math.max(0, Math.abs(z) - 380);
  const metroDist = Math.hypot(metroDx, metroDz);
  const metroFlat = Math.max(0, Math.min(1, 1 - metroDist / 260));

  // Rolling midlands & laterite waves
  const wave =
    Math.sin(x * 0.0042 + z * 0.0021) * 3.8 +
    Math.cos(z * 0.0033 - x * 0.0018) * 3.1 +
    Math.sin(x * 0.011 + z * 0.009) * 1.1;

  // Sweeping eastern highland / mountain spine
  const hillStart = 420;
  const hillT = Math.max(0, Math.min(1, (x - hillStart) / 620));
  const mountainRidge =
    hillT * hillT * 58 +
    hillT * (Math.sin(z * 0.0028 + 0.5) * 18 + Math.cos(x * 0.0052 + z * 0.004) * 14);

  // Far eastern backdrop mountains outside border (natural horizon perimeter)
  const backRidgeT = Math.max(0, (x - 1050) / 550);
  const backMountains =
    backRidgeT * backRidgeT * 120 + backRidgeT * Math.abs(Math.sin(z * 0.0024 + x * 0.0012)) * 42;

  h += Math.max(0, wave + 1.5) * beachBlend * (1 - metroFlat * 0.92);
  h += mountainRidge * (1 - metroFlat * 0.65);
  h += backMountains;

  return Math.max(-18, h);
}

/** Continuous terrain heightfield used by terrain mesh, roads, buildings, vehicles & foliage */
export function fictionalGroundHeightAt(x: number, z: number): number {
  const base = rawTerrainHeight(x, z);
  const road = queryNearestRoad(x, z);
  if (road && road.distM < road.halfWidthM + 26) {
    // Keep highway corridors smoothly leveled relative to terrain with zero abrupt cliffs
    const targetH = Math.max(1.2, rawTerrainHeight(road.roadX, road.roadZ));
    // Smooth plateau in Perunila core
    const isMetro = Math.abs(road.roadX) < 390 && Math.abs(road.roadZ) < 400;
    const roadY = isMetro ? 1.5 : targetH;
    const edgePad = road.halfWidthM + 5;
    if (road.distM <= edgePad) return roadY;
    const t = Math.max(0, Math.min(1, (road.distM - edgePad) / 21));
    const smooth = t * t * (3 - 2 * t);
    return roadY * (1 - smooth) + base * smooth;
  }
  return base;
}

export function fictionalSurfaceAt(x: number, z: number): 'asphalt' | 'gravel' | 'cobble' | 'bridge' | 'sand' | 'earth' {
  const road = queryNearestRoad(x, z);
  if (road && road.distM <= road.halfWidthM + 0.6) {
    return road.edge.isBridge ? 'bridge' : road.surface;
  }
  const coast = coastlineX(z);
  if (x - coast < 55) return 'sand';
  return 'earth';
}

export function findDistrictAt(x: number, z: number): FictionalDistrict {
  let best = FICTIONAL_DISTRICTS[7]; // Perunila fallback
  let bestD = Infinity;
  for (const d of FICTIONAL_DISTRICTS) {
    const dist = Math.hypot(x - d.centerX, z - d.centerZ);
    if (dist < bestD) {
      bestD = dist;
      best = d;
    }
  }
  return best;
}

/** Deterministic seeded PRNG (Mulberry32) */
export function seededRng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generates planned, non-overlapping residential, commercial, civic & hero plots along all roads */
let cachedPlots: FictionalBuildingPlot[] | null = null;
export function getFictionalBuildingPlots(): FictionalBuildingPlot[] {
  if (cachedPlots) return cachedPlots;

  const plots: FictionalBuildingPlot[] = [];

  // 1. Add all authored hero landmarks first so procedural buildings always respect them
  const heroKindMap: Record<FictionalLandmark['category'], FictionalPlotKind> = {
    villa: 'luxury_villa',
    arcade: 'festival_arcade',
    hospital: 'hospital',
    school: 'school',
    office: 'office_tower',
    workshop: 'workshop',
    fuel: 'fuel_station',
    market: 'market_hall',
    viewpoint: 'tea_stall',
    race: 'market_hall',
  };

  for (const lm of FICTIONAL_LANDMARKS) {
    if (lm.category === 'race') continue; // Race gate is an open arch, not a solid plot box
    plots.push({
      id: `hero-${lm.id}`,
      kind: heroKindMap[lm.category],
      districtId: lm.districtId,
      name: lm.name,
      x: lm.x,
      z: lm.z,
      halfW: lm.halfW,
      halfD: lm.halfD,
      rotationY: lm.rotationY,
      floors:
        lm.category === 'office'
          ? 8
          : lm.category === 'hospital'
            ? 4
            : lm.category === 'villa' || lm.category === 'school' || lm.category === 'arcade'
              ? 2
              : 1,
      colorIndex: 0,
      isHero: true,
    });
  }

  // 2. Zoned procedural plots lining both sides of every non-bridge road
  const polylines = getSampledRoadPolylines();
  const rng = seededRng(20261226);

  const overlapsExisting = (x: number, z: number, radius: number): boolean => {
    for (let i = 0; i < plots.length; i++) {
      const p = plots[i];
      const pr = Math.hypot(p.halfW, p.halfD);
      if (Math.hypot(x - p.x, z - p.z) < pr + radius + 5) return true;
    }
    return false;
  };

  const tooCloseToAnyRoad = (x: number, z: number, pad: number): boolean => {
    for (let e = 0; e < polylines.length; e++) {
      const poly = polylines[e];
      const minDist = poly.edge.widthM * 0.5 + pad;
      const minSq = minDist * minDist;
      const pts = poly.points;
      for (let i = 0; i < pts.length - 1; i++) {
        if (distanceToSegmentSq(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) < minSq) {
          return true;
        }
      }
    }
    return false;
  };

  let idx = 0;
  for (const poly of polylines) {
    if (poly.edge.isBridge) continue;
    const pts = poly.points;
    const stepStride = poly.edge.roadClass === 'express' ? 2 : 3;
    for (let i = 1; i < pts.length - 1; i += stepStride) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const tx = p2[0] - p0[0];
      const tz = p2[1] - p0[1];
      const tLen = Math.hypot(tx, tz);
      if (tLen < 1e-3) continue;
      const nx = -tz / tLen;
      const nz = tx / tLen;
      const roadAngle = Math.atan2(tx, tz);

      for (const side of [-1, 1]) {
        const dist = findDistrictAt(p1[0], p1[1]);
        const isMetro = dist.id === 'perunila';
        // Higher density in Perunila metro & midland towns, airy rural spacing in ghats/wetlands
        const placeChance = isMetro
          ? 0.82
          : poly.edge.roadClass === 'ghat' || poly.edge.roadClass === 'bund'
            ? 0.28
            : 0.45;
        if (rng() > placeChance) continue;

        let kind: FictionalPlotKind = 'house_modern';
        let halfW = 7.5 + rng() * 3.5;
        let halfD = 6.5 + rng() * 3;
        let floors: FictionalBuildingPlot['floors'] = 1;

        const r = rng();
        if (isMetro) {
          if (r < 0.22) {
            kind = 'office_tower';
            halfW = 10 + rng() * 4;
            halfD = 9 + rng() * 3;
            floors = (rng() < 0.5 ? 6 : 10) as FictionalBuildingPlot['floors'];
          } else if (r < 0.36) {
            kind = 'shop';
            halfW = 7 + rng() * 2.5;
            halfD = 5.5 + rng() * 1.5;
            floors = rng() < 0.5 ? 2 : 1;
          } else if (r < 0.44) {
            kind = 'bakery';
            halfW = 6.5;
            halfD = 5.5;
            floors = 1;
          } else if (r < 0.52) {
            kind = 'tea_stall';
            halfW = 5;
            halfD = 4.2;
            floors = 1;
          } else if (r < 0.72) {
            kind = 'house_modern';
            halfW = 7.5 + rng() * 2.5;
            halfD = 6.5 + rng() * 2;
            floors = rng() < 0.6 ? 2 : 3;
          } else {
            kind = 'house_heritage';
            halfW = 8 + rng() * 2.5;
            halfD = 7 + rng() * 2;
            floors = rng() < 0.5 ? 1 : 2;
          }
        } else if (dist.biome === 'coastal' || dist.biome === 'estuary' || dist.biome === 'backwater') {
          kind = r < 0.62 ? 'house_coastal' : r < 0.85 ? 'tea_stall' : 'shop';
          floors = r < 0.3 ? 2 : 1;
        } else if (dist.biome === 'mountain' || dist.biome === 'plantation' || dist.biome === 'forest') {
          kind = r < 0.7 ? 'house_hill' : 'tea_stall';
          floors = r < 0.4 ? 2 : 1;
        } else {
          kind = r < 0.45 ? 'house_heritage' : r < 0.72 ? 'house_modern' : r < 0.88 ? 'shop' : 'bakery';
          floors = kind === 'house_modern' ? 2 : 1;
        }

        const setback = poly.edge.widthM * 0.5 + 8 + halfD + rng() * 6;
        const bx = p1[0] + nx * side * setback;
        const bz = p1[1] + nz * side * setback;

        // Keep strictly on dry land & inside region border
        if (bx - coastlineX(bz) < 30) continue;
        if (!isPointInsideRegionBorder(bx, bz, -25)) continue;
        if (tooCloseToAnyRoad(bx, bz, halfD + 4)) continue;
        if (overlapsExisting(bx, bz, Math.hypot(halfW, halfD))) continue;

        idx += 1;
        plots.push({
          id: `plot-${dist.id}-${idx}`,
          kind,
          districtId: dist.id,
          name: `${dist.name} ${kind === 'office_tower' ? 'Plaza' : kind === 'shop' ? 'Mart' : kind === 'bakery' ? 'Bakery' : kind === 'tea_stall' ? 'Tea Corner' : 'Residence'} ${idx}`,
          x: bx,
          z: bz,
          halfW,
          halfD,
          rotationY: roadAngle + (side > 0 ? Math.PI : 0),
          floors,
          colorIndex: Math.floor(rng() * 6),
          isHero: false,
        });
      }
    }
  }

  cachedPlots = plots;
  return plots;
}

// --- Pure Geometry Helpers for Fictional Border & Connectivity ---

function rawPointInRingXZ(x: number, z: number, ring: readonly [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const zi = ring[i][1];
    const xi = ring[i][0];
    const zj = ring[j][1];
    const xj = ring[j][0];
    const intersects = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

export function isPointInsideRegionBorder(x: number, z: number, bufferM = 0): boolean {
  if (rawPointInRingXZ(x, z, REGION_BORDER_POLYGON) && bufferM >= 0) return true;
  if (bufferM > 0) {
    return (
      rawPointInRingXZ(x + bufferM, z, REGION_BORDER_POLYGON) ||
      rawPointInRingXZ(x - bufferM, z, REGION_BORDER_POLYGON) ||
      rawPointInRingXZ(x, z + bufferM, REGION_BORDER_POLYGON) ||
      rawPointInRingXZ(x, z - bufferM, REGION_BORDER_POLYGON)
    );
  }
  if (bufferM < 0) {
    const b = -bufferM;
    return (
      rawPointInRingXZ(x, z, REGION_BORDER_POLYGON) &&
      rawPointInRingXZ(x + b, z, REGION_BORDER_POLYGON) &&
      rawPointInRingXZ(x - b, z, REGION_BORDER_POLYGON) &&
      rawPointInRingXZ(x, z + b, REGION_BORDER_POLYGON) &&
      rawPointInRingXZ(x, z - b, REGION_BORDER_POLYGON)
    );
  }
  return rawPointInRingXZ(x, z, REGION_BORDER_POLYGON);
}

export function nearestInwardRegionNormal(x: number, z: number): { normalX: number; normalZ: number } {
  let bestX = 0;
  let bestZ = 0;
  let bestSq = Infinity;
  const ring = REGION_BORDER_POLYGON;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz + 1e-9)));
    const px = a[0] + t * dx;
    const pz = a[1] + t * dz;
    const dSq = (x - px) ** 2 + (z - pz) ** 2;
    if (dSq < bestSq) {
      bestSq = dSq;
      bestX = px;
      bestZ = pz;
    }
  }
  const vx = bestX - x;
  const vz = bestZ - z;
  const len = Math.hypot(vx, vz);
  if (len < 1e-6) return { normalX: 0, normalZ: 0 };
  return { normalX: vx / len, normalZ: vz / len };
}

export function countRingSelfIntersections(ring: readonly [number, number][]): number {
  const n = ring.length;
  if (n < 4) return 0;
  const ccw = (a: [number, number], b: [number, number], c: [number, number]) =>
    (c[1] - a[1]) * (b[0] - a[0]) > (b[1] - a[1]) * (c[0] - a[0]);
  const inter = (a: [number, number], b: [number, number], c: [number, number], d: [number, number]) =>
    ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);

  let count = 0;
  for (let i = 0; i < n; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (inter(a, b, ring[j], ring[(j + 1) % n])) count++;
    }
  }
  return count;
}

export interface FictionalRouteResult {
  nodeIds: string[];
  points: [number, number][];
  distanceKm: number;
  etaMin: number;
}

/** Dijkstra shortest route across the fictional NATTUVERSE road graph */
export function findFictionalRoute(fromNodeId: string, toNodeId: string): FictionalRouteResult | null {
  const adj = new Map<string, { to: string; poly: SampledRoadPolyline; reverse: boolean }[]>();
  for (const poly of getSampledRoadPolylines()) {
    const u = adj.get(poly.edge.from) ?? [];
    u.push({ to: poly.edge.to, poly, reverse: false });
    adj.set(poly.edge.from, u);
    const v = adj.get(poly.edge.to) ?? [];
    v.push({ to: poly.edge.from, poly, reverse: true });
    adj.set(poly.edge.to, v);
  }

  const dist = new Map<string, number>();
  const prev = new Map<string, { from: string; poly: SampledRoadPolyline; reverse: boolean }>();
  const visited = new Set<string>();
  dist.set(fromNodeId, 0);

  while (true) {
    let cur = '';
    let best = Infinity;
    for (const [id, d] of dist) {
      if (!visited.has(id) && d < best) {
        best = d;
        cur = id;
      }
    }
    if (!cur || cur === toNodeId) break;
    visited.add(cur);
    for (const step of adj.get(cur) ?? []) {
      const nd = best + step.poly.lengthM;
      if (nd < (dist.get(step.to) ?? Infinity)) {
        dist.set(step.to, nd);
        prev.set(step.to, { from: cur, poly: step.poly, reverse: step.reverse });
      }
    }
  }

  if (!dist.has(toNodeId)) return null;
  const nodeIds: string[] = [toNodeId];
  const segments: { poly: SampledRoadPolyline; reverse: boolean }[] = [];
  let walk = toNodeId;
  while (walk !== fromNodeId) {
    const p = prev.get(walk);
    if (!p) break;
    segments.push({ poly: p.poly, reverse: p.reverse });
    nodeIds.push(p.from);
    walk = p.from;
  }
  nodeIds.reverse();
  segments.reverse();

  const points: [number, number][] = [];
  let totalM = 0;
  let totalMin = 0;
  for (const s of segments) {
    const pts = s.reverse ? [...s.poly.points].reverse() : s.poly.points;
    for (let i = points.length === 0 ? 0 : 1; i < pts.length; i++) points.push(pts[i]);
    totalM += s.poly.lengthM;
    totalMin += (s.poly.lengthM / 1000 / Math.max(20, s.poly.edge.speedLimitKmh * 0.85)) * 60;
  }
  return { nodeIds, points, distanceKm: totalM / 1000, etaMin: totalMin };
}

export function nearestRoadNode(x: number, z: number): FictionalRoadNode {
  let best = FICTIONAL_ROAD_NODES[0];
  let bestD = Infinity;
  for (const n of FICTIONAL_ROAD_NODES) {
    const d = Math.hypot(x - n.x, z - n.z);
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

export function isRoadGraphFullyConnected(): boolean {
  const start = FICTIONAL_ROAD_NODES[0].id;
  const seen = new Set<string>([start]);
  const q: string[] = [start];
  while (q.length > 0) {
    const cur = q.shift()!;
    for (const e of FICTIONAL_ROAD_EDGES) {
      const next = e.from === cur ? e.to : e.to === cur ? e.from : null;
      if (next && !seen.has(next)) {
        seen.add(next);
        q.push(next);
      }
    }
  }
  return seen.size === FICTIONAL_ROAD_NODES.length;
}
