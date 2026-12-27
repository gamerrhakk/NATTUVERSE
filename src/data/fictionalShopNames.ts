// 100% original, non-copyrighted everyday fictional names for Kerala shops,
// bakeries, thattukadas, tea stalls, hotels, clinics, fuel stops & streets.
// Rendered in crisp ASCII English on 3D CanvasTextures so zero Malayalam letters
// ever break or appear as missing boxes on any GPU/OS font stack.

export type ShopCategory =
  | 'bakery'
  | 'thattukada'
  | 'tea_stall'
  | 'hotel'
  | 'commercial'
  | 'office'
  | 'hospital'
  | 'school'
  | 'fuel'
  | 'worship';

const NAMES_BY_CATEGORY: Record<ShopCategory, readonly string[]> = {
  bakery: [
    'Malabar Bakehouse',
    'Palm Leaf Bakery',
    'Sahya Sweets & Bakes',
    'Golden Bun Corner',
    'Vembanad Bakers',
    'Nattu Cake Studio',
    'Spice Crust Bakery',
    'Morning Loaf House',
  ],
  thattukada: [
    'Nattu Thattukada',
    'Breeze Night Stall',
    'Dosa Corner Live',
    'Junction Thattukada',
    'Lantern Street Eats',
    'Pepper Pot Stall',
    'Harbour Bite Cart',
    'Evening Tiffin Hub',
  ],
  tea_stall: [
    'Nair Chaya Kadai',
    'Sulaimani Tea Corner',
    'Green Leaf Tea Stall',
    'Cardamom Cup Stop',
    'Pazhampori Point',
    'Bazaar Chai House',
    'Highrange Tea Bar',
    'Backwater Brew Hut',
  ],
  hotel: [
    'Grand Malabar Mess',
    'Hotel Spice Garden',
    'Kayal Residency',
    'Travancore Kitchen',
    'Coconut Grove Inn',
    'Sea Breeze Meals',
    'Sadhya Palace Hotel',
    'Palakkad Mess House',
  ],
  commercial: [
    'Nattu Supermart',
    'Kasavu Textiles',
    'Keralam Stores',
    'Sahya Hardware',
    'Green Valley Mart',
    'Spice Route Traders',
    'Coastal Provision',
    'Town Optics & Bags',
    'Pamba Electronics',
    'Bazaar Fancy Shop',
  ],
  office: [
    'Malabar Co-op Bank',
    'Civic Hub Complex',
    'Sahya Info Centre',
    'Travancore Chambers',
    'Harbour Trade Plaza',
    'Kairali Tech Square',
  ],
  hospital: [
    'CareLine Clinic',
    'Town Health Centre',
    'Sahya Medicals',
    'Green Cross Care',
    'Hope Care Hospital',
    'Ayur Wellness Home',
  ],
  school: [
    'Vidya Public School',
    'Malabar High School',
    'Sahya Academy',
    'Pamba Arts College',
    'Coastal Model School',
  ],
  fuel: [
    'Nattu Fuel Point',
    'Highway Petrol Stop',
    'Malabar Energy Pump',
    'Coastal Fuel Station',
  ],
  worship: [
    'Heritage Prayer Hall',
    'Peace Community Hall',
    'Temple Square Hall',
    'Old Town Shrine',
  ],
};

const COMMON_ROADS: readonly string[] = [
  'Bazaar Road',
  'Market Junction',
  'Station Avenue',
  'Harbour Road',
  'Canal Bund Road',
  'Temple Lane',
  'Highrange Road',
  'Paddy Field Road',
  'Town Hall Road',
  'College Avenue',
];

/**
 * Picks a consistent, original fictional Kerala shop/building signboard name
 * for any building ID & family (zero trademarked brand names, zero broken glyphs).
 */
export function pickFictionalShopName(
  family: string,
  buildingId: number,
  rawOsmName?: string
): { title: string; subtitle: string } {
  const seed = Math.abs(buildingId * 2654435761) >>> 0;
  let cat: ShopCategory = 'commercial';
  if (family === 'hotel') {
    const r = seed % 3;
    cat = r === 0 ? 'hotel' : r === 1 ? 'bakery' : 'thattukada';
  } else if (family === 'commercial') {
    const r = seed % 4;
    cat = r === 0 ? 'commercial' : r === 1 ? 'bakery' : r === 2 ? 'tea_stall' : 'thattukada';
  } else if (family === 'office') {
    cat = 'office';
  } else if (family === 'hospital') {
    cat = 'hospital';
  } else if (family === 'school') {
    cat = 'school';
  } else if (family === 'fuel') {
    cat = 'fuel';
  } else if (family === 'worship') {
    cat = 'worship';
  }

  const list = NAMES_BY_CATEGORY[cat];
  const title = list[seed % list.length];
  const subtitleMap: Record<ShopCategory, string> = {
    bakery: 'FRESH BAKES & SNACKS',
    thattukada: 'HOT DOSA & STREET FOOD',
    tea_stall: 'CHAYA - SULAIMANI - SNACKS',
    hotel: 'MEALS & FAMILY DINING',
    commercial: 'LOCAL KERALA STORE',
    office: 'OFFICE & SERVICES',
    hospital: 'CLINIC & PHARMACY',
    school: 'EDUCATION CAMPUS',
    fuel: 'PETROL - DIESEL - AIR',
    worship: 'HERITAGE LANDMARK',
  };

  // Preserve generic ASCII town/station descriptors only when non-brand and clean
  const safeOsm = rawOsmName && /^[A-Za-z0-9\s.,&'-]{3,22}$/.test(rawOsmName) && /station|junction|hospital|college|school|hall|market/i.test(rawOsmName)
    ? rawOsmName.toUpperCase()
    : null;

  return {
    title: safeOsm ?? title,
    subtitle: subtitleMap[cat],
  };
}

/**
 * Sanitizes an OSM road name for 3D green Kerala road boards (removes non-ASCII
 * broken Malayalam characters so zero tofu/square glyphs appear in WebGL).
 */
export function sanitizeRoadBoardName(rawName: string | undefined, idx: number): string {
  if (rawName) {
    const ascii = rawName.replace(/[^\x20-\x7E]/g, '').replace(/\s+/g, ' ').trim();
    if (ascii.length >= 3) {
      return ascii.length > 20 ? `${ascii.slice(0, 19).trim()}` : ascii;
    }
  }
  return COMMON_ROADS[Math.abs(idx) % COMMON_ROADS.length];
}
