// Free-First Kerala Real Road Network Graph & Kerala State GIS Reference Layers
// Connects all 14 Kerala districts across National Highways (NH), State Highways (SH / MC Road),
// Inter-District Shortcuts / Ghat Passes, and Village / Coastal / Estate Roads.
// Pure module (zero DOM dependencies) so both the 2D Atlas / OSRM fallback and unit tests share it.

import { KERALA_PLACES, haversineKm, getPlaceById } from './gazetteer';

export type KeralaRoadClass = 'nh' | 'sh' | 'shortcut' | 'village';

export interface KeralaRoadLink {
  id: string;
  code: string;
  name: string;
  roadClass: KeralaRoadClass;
  fromId: string;
  toId: string;
  /** Optional intermediate [lat, lon] waypoints so polyline follows real curves */
  via?: [number, number][];
  /** Road winding factor applied on top of great-circle km if distanceKm omitted */
  windingFactor?: number;
  distanceKm?: number;
  /** Average speed in km/h for travel time estimates */
  avgSpeedKmh: number;
}

export interface KeralaDistrictGISBoundary {
  districtId: string;
  name: string;
  color: string;
  /** Approximate simplified GeoJSON [lat, lon] ring for Kerala State GIS overlay */
  ring: [number, number][];
}

export const ROAD_CLASS_META: Record<
  KeralaRoadClass,
  { label: string; color: string; weight: number; dashArray?: string; avgSpeed: number }
> = {
  nh: { label: 'National Highways (NH)', color: '#f4c95d', weight: 3.4, avgSpeed: 62 },
  sh: { label: 'State Highways & MC Road (SH)', color: '#52cfa0', weight: 2.6, avgSpeed: 48 },
  shortcut: { label: 'Shortcuts & Ghat Passes', color: '#ff9d6c', weight: 2.2, dashArray: '6 4', avgSpeed: 38 },
  village: { label: 'Village, Coastal & Estate Roads', color: '#8bd3f5', weight: 1.8, dashArray: '3 4', avgSpeed: 28 },
};

// Real-world Kerala road graph linking every district HQ, requested town, tourist hub, and shortcut
export const KERALA_ROAD_LINKS: KeralaRoadLink[] = [
  // === NH-66 WEST COAST CORRIDOR (Kasaragod -> Thiruvananthapuram) ===
  { id: 'nh66-ksd-bkl', code: 'NH-66', name: 'Kasaragod – Bekal Coast Hwy', roadClass: 'nh', fromId: 'kl-ksd-town', toId: 'kl-ksd-bekal', avgSpeedKmh: 58 },
  { id: 'nh66-bkl-knr', code: 'NH-66', name: 'Bekal – Payyanur – Kannur Hwy', roadClass: 'nh', fromId: 'kl-ksd-bekal', toId: 'kl-knr-town', via: [[12.11, 75.2]], avgSpeedKmh: 62 },
  { id: 'nh66-knr-muz', code: 'NH-66', name: 'Kannur – Muzhappilangad Beach Hwy', roadClass: 'nh', fromId: 'kl-knr-town', toId: 'kl-knr-muzhappilangad', avgSpeedKmh: 52 },
  { id: 'nh66-muz-tly', code: 'NH-66', name: 'Muzhappilangad – Thalassery Hwy', roadClass: 'nh', fromId: 'kl-knr-muzhappilangad', toId: 'kl-knr-thalassery', avgSpeedKmh: 54 },
  { id: 'nh66-tly-kkd', code: 'NH-66', name: 'Thalassery – Vadakara – Kozhikode Hwy', roadClass: 'nh', fromId: 'kl-knr-thalassery', toId: 'kl-kkd-beach', via: [[11.6, 75.59], [11.44, 75.69]], avgSpeedKmh: 62 },
  { id: 'nh66-kkd-ktc', code: 'NH-66', name: 'Kozhikode Beach – Kuttichira Link', roadClass: 'sh', fromId: 'kl-kkd-beach', toId: 'kl-kkd-kuttichira', avgSpeedKmh: 30 },
  { id: 'nh66-kkd-byp', code: 'NH-66', name: 'Kuttichira – Beypore Port Road', roadClass: 'sh', fromId: 'kl-kkd-kuttichira', toId: 'kl-kkd-beypore', avgSpeedKmh: 38 },
  { id: 'nh66-byp-kdt', code: 'NH-66', name: 'Beypore – Ramanattukara – Kondotty', roadClass: 'nh', fromId: 'kl-kkd-beypore', toId: 'kl-mlp-kondotty', avgSpeedKmh: 56 },
  { id: 'nh66-byp-tir', code: 'NH-66', name: 'Kozhikode – Kottakkal – Tirur Corridor', roadClass: 'nh', fromId: 'kl-kkd-beypore', toId: 'kl-mlp-kottakkal', avgSpeedKmh: 58 },
  { id: 'nh66-ktk-tir', code: 'NH-66', name: 'Kottakkal – Tirur Hwy', roadClass: 'sh', fromId: 'kl-mlp-kottakkal', toId: 'kl-mlp-tirur', avgSpeedKmh: 46 },
  { id: 'nh66-ktk-pni', code: 'NH-66', name: 'Kottakkal – Kuttippuram – Ponnani', roadClass: 'nh', fromId: 'kl-mlp-kottakkal', toId: 'kl-mlp-ponnani', via: [[10.84, 76.03]], avgSpeedKmh: 60 },
  { id: 'nh66-pni-gur', code: 'NH-66', name: 'Ponnani – Chavakkad – Guruvayur', roadClass: 'nh', fromId: 'kl-mlp-ponnani', toId: 'kl-tcr-guruvayur', avgSpeedKmh: 58 },
  { id: 'nh66-gur-kdg', code: 'NH-66', name: 'Guruvayur – Kodungallur Coast Hwy', roadClass: 'nh', fromId: 'kl-tcr-guruvayur', toId: 'kl-tcr-kodungallur', via: [[10.37, 76.12]], avgSpeedKmh: 58 },
  { id: 'nh66-kdg-mdr', code: 'NH-66', name: 'Kodungallur – Edappally – Marine Drive', roadClass: 'nh', fromId: 'kl-tcr-kodungallur', toId: 'kl-ekm-marinedrive', via: [[10.14, 76.22], [10.02, 76.31]], avgSpeedKmh: 54 },
  { id: 'nh66-mdr-fkc', code: 'NH-66', name: 'Marine Drive – Fort Kochi Link', roadClass: 'sh', fromId: 'kl-ekm-marinedrive', toId: 'kl-ekm-fortkochi', avgSpeedKmh: 36 },
  { id: 'nh66-fkc-mtc', code: 'NH-66', name: 'Fort Kochi – Mattancherry Heritage Rd', roadClass: 'village', fromId: 'kl-ekm-fortkochi', toId: 'kl-ekm-mattancherry', avgSpeedKmh: 28 },
  { id: 'nh66-mdr-alp', code: 'NH-66', name: 'Kochi – Cherthala – Alappuzha Hwy', roadClass: 'nh', fromId: 'kl-ekm-marinedrive', toId: 'kl-alp-town', via: [[9.68, 76.34]], avgSpeedKmh: 62 },
  { id: 'nh66-alp-amp', code: 'NH-66', name: 'Alappuzha – Ambalappuzha Hwy', roadClass: 'nh', fromId: 'kl-alp-town', toId: 'kl-alp-ambalappuzha', avgSpeedKmh: 60 },
  { id: 'nh66-amp-kym', code: 'NH-66', name: 'Ambalappuzha – Haripad – Kayamkulam', roadClass: 'nh', fromId: 'kl-alp-ambalappuzha', toId: 'kl-alp-kayamkulam', avgSpeedKmh: 60 },
  { id: 'nh66-kym-klm', code: 'NH-66', name: 'Kayamkulam – Karunagappally – Kollam', roadClass: 'nh', fromId: 'kl-alp-kayamkulam', toId: 'kl-klm-town', avgSpeedKmh: 60 },
  { id: 'nh66-klm-vrk', code: 'NH-66', name: 'Kollam – Parippally – Varkala Link', roadClass: 'sh', fromId: 'kl-klm-town', toId: 'kl-tvm-varkala', avgSpeedKmh: 45 },
  { id: 'nh66-klm-kzk', code: 'NH-66', name: 'Kollam – Attingal – Kazhakkoottam Hwy', roadClass: 'nh', fromId: 'kl-klm-town', toId: 'kl-tvm-kazhakkoottam', via: [[8.7, 76.81]], avgSpeedKmh: 60 },
  { id: 'nh66-kzk-tmp', code: 'NH-66', name: 'Kazhakkoottam Bypass – Thampanoor', roadClass: 'nh', fromId: 'kl-tvm-kazhakkoottam', toId: 'kl-tvm-thampanoor', avgSpeedKmh: 56 },
  { id: 'nh66-tmp-ef', code: 'NH-66', name: 'Thampanoor – East Fort Heritage Rd', roadClass: 'sh', fromId: 'kl-tvm-thampanoor', toId: 'kl-tvm-eastfort', avgSpeedKmh: 30 },
  { id: 'nh66-ef-kvl', code: 'NH-66', name: 'East Fort – Kovalam Beach Hwy', roadClass: 'nh', fromId: 'kl-tvm-eastfort', toId: 'kl-tvm-kovalam', avgSpeedKmh: 48 },
  { id: 'nh66-kvl-viz', code: 'NH-66', name: 'Kovalam – Vizhinjam Harbour Road', roadClass: 'sh', fromId: 'kl-tvm-kovalam', toId: 'kl-tvm-vizhinjam', avgSpeedKmh: 42 },
  { id: 'nh66-viz-pvr', code: 'NH-66', name: 'Vizhinjam – Poovar Estuary Road', roadClass: 'village', fromId: 'kl-tvm-vizhinjam', toId: 'kl-tvm-poovar', avgSpeedKmh: 34 },

  // === NH-544 & NH-85 CENTRAL-EAST CORRIDOR (Palakkad -> Thrissur -> Aluva -> Kochi -> Munnar) ===
  { id: 'nh544-pkd-tcr', code: 'NH-544', name: 'Palakkad – Kuthiran – Thrissur Hwy', roadClass: 'nh', fromId: 'kl-pkd-town', toId: 'kl-tcr-round', via: [[10.63, 76.42]], avgSpeedKmh: 68 },
  { id: 'nh544-tcr-clk', code: 'NH-544', name: 'Thrissur – Chalakudy Hwy', roadClass: 'nh', fromId: 'kl-tcr-round', toId: 'kl-tcr-chalakudy', avgSpeedKmh: 66 },
  { id: 'nh544-clk-ang', code: 'NH-544', name: 'Chalakudy – Angamaly Hwy', roadClass: 'nh', fromId: 'kl-tcr-chalakudy', toId: 'kl-ekm-angamaly', avgSpeedKmh: 64 },
  { id: 'nh544-ang-ndb', code: 'NH-544', name: 'Angamaly – Nedumbassery Airport Rd', roadClass: 'sh', fromId: 'kl-ekm-angamaly', toId: 'kl-ekm-nedumbassery', avgSpeedKmh: 50 },
  { id: 'nh544-ang-alv', code: 'NH-544', name: 'Angamaly – Aluva Hwy', roadClass: 'nh', fromId: 'kl-ekm-angamaly', toId: 'kl-ekm-aluva', avgSpeedKmh: 64 },
  { id: 'nh544-alv-mdr', code: 'NH-544', name: 'Aluva – Edappally – Marine Drive', roadClass: 'nh', fromId: 'kl-ekm-aluva', toId: 'kl-ekm-marinedrive', avgSpeedKmh: 52 },
  { id: 'nh544-alv-kkn', code: 'SH-16', name: 'Aluva – Kakkanad Infopark Bypass', roadClass: 'shortcut', fromId: 'kl-ekm-aluva', toId: 'kl-ekm-kakkanad', avgSpeedKmh: 46 },
  { id: 'nh85-kkn-mvp', code: 'NH-85', name: 'Kakkanad – Kolenchery – Muvattupuzha', roadClass: 'nh', fromId: 'kl-ekm-kakkanad', toId: 'kl-ekm-muvattupuzha', avgSpeedKmh: 54 },
  { id: 'nh85-mvp-kmg', code: 'NH-85', name: 'Muvattupuzha – Kothamangalam Hwy', roadClass: 'nh', fromId: 'kl-ekm-muvattupuzha', toId: 'kl-ekm-kothamangalam', avgSpeedKmh: 52 },
  { id: 'nh85-kmg-mnr', code: 'NH-85', name: 'Kothamangalam – Neriamangalam – Munnar', roadClass: 'nh', fromId: 'kl-ekm-kothamangalam', toId: 'kl-idk-munnar', via: [[10.05, 76.78], [10.04, 76.96]], avgSpeedKmh: 44 },

  // === MC ROAD (SH-1: TVM -> Kottayam -> Perumbavoor -> Angamaly) ===
  { id: 'mc-tmp-pta', code: 'SH-1', name: 'MC Road: TVM – Kottarakkara – Pathanamthitta', roadClass: 'sh', fromId: 'kl-tvm-thampanoor', toId: 'kl-pta-town', via: [[8.8, 76.86], [9.0, 76.78]], avgSpeedKmh: 48 },
  { id: 'mc-pta-arn', code: 'SH-10', name: 'Pathanamthitta – Aranmula Heritage Rd', roadClass: 'sh', fromId: 'kl-pta-town', toId: 'kl-pta-aranmula', avgSpeedKmh: 42 },
  { id: 'mc-arn-ktm', code: 'SH-1', name: 'MC Road: Aranmula – Thiruvalla – Kottayam', roadClass: 'sh', fromId: 'kl-pta-aranmula', toId: 'kl-ktm-town', via: [[9.38, 76.57]], avgSpeedKmh: 50 },
  { id: 'mc-ktm-pala', code: 'SH-32', name: 'Kottayam – Ettumanoor – Pala Hwy', roadClass: 'sh', fromId: 'kl-ktm-town', toId: 'kl-ktm-pala', avgSpeedKmh: 48 },
  { id: 'mc-pala-tdp', code: 'SH-8', name: 'Pala – Thodupuzha State Hwy', roadClass: 'sh', fromId: 'kl-ktm-pala', toId: 'kl-idk-thodupuzha', avgSpeedKmh: 46 },
  { id: 'mc-tdp-mvp', code: 'SH-8', name: 'Thodupuzha – Muvattupuzha Hwy', roadClass: 'sh', fromId: 'kl-idk-thodupuzha', toId: 'kl-ekm-muvattupuzha', avgSpeedKmh: 48 },
  { id: 'mc-mvp-pbr', code: 'SH-1', name: 'MC Road: Muvattupuzha – Perumbavoor', roadClass: 'sh', fromId: 'kl-ekm-muvattupuzha', toId: 'kl-ekm-perumbavoor', avgSpeedKmh: 50 },
  { id: 'mc-pbr-kld', code: 'SH-1', name: 'MC Road: Perumbavoor – Kalady Bridge', roadClass: 'sh', fromId: 'kl-ekm-perumbavoor', toId: 'kl-ekm-kalady', avgSpeedKmh: 48 },
  { id: 'mc-kld-ang', code: 'SH-1', name: 'MC Road: Kalady – Angamaly', roadClass: 'sh', fromId: 'kl-ekm-kalady', toId: 'kl-ekm-angamaly', avgSpeedKmh: 48 },

  // === NH-766 & NH-966 NORTHERN HIGHLAND CORRIDORS ===
  { id: 'nh766-kkd-tmr', code: 'NH-766', name: 'Kozhikode – Thamarassery Churam Approach', roadClass: 'nh', fromId: 'kl-kkd-beach', toId: 'kl-kkd-thamarassery', avgSpeedKmh: 54 },
  { id: 'nh766-tmr-pkd', code: 'NH-766', name: 'Thamarassery – Pookode Ghat (9 Hairpins)', roadClass: 'nh', fromId: 'kl-kkd-thamarassery', toId: 'kl-wyd-pookode', via: [[11.51, 76.02]], avgSpeedKmh: 34 },
  { id: 'nh766-pkd-klp', code: 'NH-766', name: 'Pookode – Vythiri – Kalpetta Hwy', roadClass: 'nh', fromId: 'kl-wyd-pookode', toId: 'kl-wyd-kalpetta', avgSpeedKmh: 48 },
  { id: 'nh766-klp-mtg', code: 'NH-766', name: 'Kalpetta – Sulthan Bathery – Muthanga', roadClass: 'nh', fromId: 'kl-wyd-kalpetta', toId: 'kl-wyd-muthanga', via: [[11.66, 76.26]], avgSpeedKmh: 54 },
  { id: 'nh966-kdt-mlp', code: 'NH-966', name: 'Kondotty – Malappuram Hwy', roadClass: 'nh', fromId: 'kl-mlp-kondotty', toId: 'kl-mlp-town', avgSpeedKmh: 54 },
  { id: 'nh966-mlp-pkd', code: 'NH-966', name: 'Malappuram – Perinthalmanna – Palakkad', roadClass: 'nh', fromId: 'kl-mlp-town', toId: 'kl-pkd-town', via: [[10.98, 76.23], [10.85, 76.45]], avgSpeedKmh: 58 },

  // === REAL INTER-DISTRICT SHORTCUTS & GHAT PASSES ===
  { id: 'sc-alv-pbr', code: 'SH-16', name: 'Aluva – Perumbavoor Direct Shortcut', roadClass: 'shortcut', fromId: 'kl-ekm-aluva', toId: 'kl-ekm-perumbavoor', avgSpeedKmh: 46 },
  { id: 'sc-pbr-kmg', code: 'SH-16', name: 'Perumbavoor – Kothamangalam Shortcut', roadClass: 'shortcut', fromId: 'kl-ekm-perumbavoor', toId: 'kl-ekm-kothamangalam', avgSpeedKmh: 46 },
  { id: 'sc-clk-ath', code: 'SH-21', name: 'Chalakudy – Athirappilly Forest Rd', roadClass: 'shortcut', fromId: 'kl-tcr-chalakudy', toId: 'kl-tcr-athirappilly', avgSpeedKmh: 38 },
  { id: 'sc-ath-kmg', code: 'SH-21', name: 'Athirappilly – Malakkappara / Kothamangalam Link', roadClass: 'shortcut', fromId: 'kl-tcr-athirappilly', toId: 'kl-ekm-kothamangalam', windingFactor: 1.45, avgSpeedKmh: 30 },
  { id: 'sc-kkd-ktd', code: 'SH-34', name: 'Kozhikode – Balussery – Kuttiady Shortcut', roadClass: 'shortcut', fromId: 'kl-kkd-beach', toId: 'kl-kkd-kuttiady', avgSpeedKmh: 40 },
  { id: 'sc-ktd-bns', code: 'SH-54', name: 'Kuttiady Churam – Banasura Wayanad Shortcut', roadClass: 'shortcut', fromId: 'kl-kkd-kuttiady', toId: 'kl-wyd-banasura', windingFactor: 1.42, avgSpeedKmh: 28 },
  { id: 'sc-tcr-shr', code: 'SH-22', name: 'Thrissur – Wadakkanchery – Shoranur Shortcut', roadClass: 'shortcut', fromId: 'kl-tcr-round', toId: 'kl-pkd-shoranur', avgSpeedKmh: 48 },
  { id: 'sc-shr-otp', code: 'SH-62', name: 'Shoranur – Ottapalam Bharathapuzha Rd', roadClass: 'shortcut', fromId: 'kl-pkd-shoranur', toId: 'kl-pkd-ottapalam', avgSpeedKmh: 46 },
  { id: 'sc-otp-pkd', code: 'SH-52', name: 'Ottapalam – Palakkad Shortcut', roadClass: 'shortcut', fromId: 'kl-pkd-ottapalam', toId: 'kl-pkd-town', avgSpeedKmh: 48 },
  { id: 'sc-shr-mlp', code: 'SH-23', name: 'Shoranur – Pattambi – Malappuram Shortcut', roadClass: 'shortcut', fromId: 'kl-pkd-shoranur', toId: 'kl-mlp-town', avgSpeedKmh: 44 },
  { id: 'sc-mlp-nil', code: 'SH-28', name: 'Malappuram – Manjeri – Nilambur Forest Hwy', roadClass: 'shortcut', fromId: 'kl-mlp-town', toId: 'kl-mlp-nilambur', avgSpeedKmh: 44 },
  { id: 'sc-nil-wyd', code: 'SH-29', name: 'Nilambur – Vaduvanchal – Kalpetta Shortcut', roadClass: 'shortcut', fromId: 'kl-mlp-nilambur', toId: 'kl-wyd-kalpetta', windingFactor: 1.38, avgSpeedKmh: 34 },
  { id: 'sc-knr-air', code: 'SH-30', name: 'Kannur – Mattannur Airport Hwy', roadClass: 'sh', fromId: 'kl-knr-town', toId: 'kl-knr-airport', avgSpeedKmh: 50 },
  { id: 'sc-tly-wyd', code: 'SH-30', name: 'Thalassery – Nedumpoil – Wayanad Pass', roadClass: 'shortcut', fromId: 'kl-knr-thalassery', toId: 'kl-wyd-banasura', windingFactor: 1.38, avgSpeedKmh: 34 },
  { id: 'sc-ktm-kmk', code: 'SH-42', name: 'Kottayam – Kumarakom Lake Causeway', roadClass: 'shortcut', fromId: 'kl-ktm-town', toId: 'kl-ktm-kumarakom', avgSpeedKmh: 38 },
  { id: 'sc-kmk-alp', code: 'SH-40', name: 'Kumarakom – Thanneermukkom – Alappuzha Bund Shortcut', roadClass: 'shortcut', fromId: 'kl-ktm-kumarakom', toId: 'kl-alp-town', avgSpeedKmh: 36 },
  { id: 'sc-ktm-tkd', code: 'NH-183', name: 'Kottayam – Kanjirappally – Thekkady Hill Hwy', roadClass: 'sh', fromId: 'kl-ktm-town', toId: 'kl-idk-thekkady', via: [[9.56, 76.79], [9.57, 76.97]], avgSpeedKmh: 38 },
  { id: 'sc-tkd-mnr', code: 'SH-19', name: 'Thekkady – Rajakkad – Munnar Spice Hwy', roadClass: 'shortcut', fromId: 'kl-idk-thekkady', toId: 'kl-idk-munnar', via: [[9.85, 77.12]], avgSpeedKmh: 34 },
  { id: 'sc-tdp-iduk', code: 'SH-33', name: 'Thodupuzha – Moolamattom – Idukki Arch Dam', roadClass: 'shortcut', fromId: 'kl-idk-thodupuzha', toId: 'kl-idk-archdam', avgSpeedKmh: 34 },
  { id: 'sc-iduk-mnr', code: 'SH-40', name: 'Idukki Dam – Adimali – Munnar Hill Shortcut', roadClass: 'shortcut', fromId: 'kl-idk-archdam', toId: 'kl-idk-munnar', avgSpeedKmh: 34 },
  { id: 'sc-pta-kni', code: 'SH-80', name: 'Pathanamthitta – Konni Elephant Corridor', roadClass: 'sh', fromId: 'kl-pta-town', toId: 'kl-pta-konni', avgSpeedKmh: 40 },
  { id: 'sc-kni-gvi', code: 'GAVI-RD', name: 'Konni – Seethathode – Gavi Eco Road', roadClass: 'village', fromId: 'kl-pta-konni', toId: 'kl-pta-gavi', windingFactor: 1.5, avgSpeedKmh: 24 },
  { id: 'sc-klm-thm', code: 'NH-744', name: 'Kollam – Punalur – Thenmala Ghat Hwy', roadClass: 'sh', fromId: 'kl-klm-town', toId: 'kl-klm-thenmala', avgSpeedKmh: 46 },
  { id: 'sc-thm-plr', code: 'SH-59', name: 'Thenmala – Palaruvi Waterfall Road', roadClass: 'village', fromId: 'kl-klm-thenmala', toId: 'kl-klm-palaruvi', avgSpeedKmh: 28 },
  { id: 'sc-ef-pon', code: 'SH-45', name: 'Thiruvananthapuram – Vithura – Ponmudi 22 Hairpins', roadClass: 'shortcut', fromId: 'kl-tvm-eastfort', toId: 'kl-tvm-ponmudi', windingFactor: 1.4, avgSpeedKmh: 30 },

  // === SIGNATURE VILLAGE, COASTAL & ESTATE ROADS ===
  { id: 'vil-bkl-rnp', code: 'VR-KSD', name: 'Bekal – Panathur – Ranipuram Hill Road', roadClass: 'village', fromId: 'kl-ksd-bekal', toId: 'kl-ksd-ranipuram', windingFactor: 1.35, avgSpeedKmh: 28 },
  { id: 'vil-ksd-vyp', code: 'VR-KSD', name: 'Bekal – Valiyaparamba Backwater Lane', roadClass: 'village', fromId: 'kl-ksd-bekal', toId: 'kl-ksd-valiyaparamba', avgSpeedKmh: 30 },
  { id: 'vil-knr-pms', code: 'VR-KNR', name: 'Kannur – Taliparamba – Paithalmala Ridge Rd', roadClass: 'village', fromId: 'kl-knr-town', toId: 'kl-knr-paithalmala', windingFactor: 1.38, avgSpeedKmh: 28 },
  { id: 'vil-kkd-kpd', code: 'VR-KKD', name: 'Kozhikode – Elathur – Kappad Coast Lane', roadClass: 'village', fromId: 'kl-kkd-beach', toId: 'kl-kkd-kappad', avgSpeedKmh: 32 },
  { id: 'vil-tmr-tsh', code: 'VR-KKD', name: 'Thamarassery – Thusharagiri Mist Rd', roadClass: 'village', fromId: 'kl-kkd-thamarassery', toId: 'kl-kkd-thusharagiri', avgSpeedKmh: 26 },
  { id: 'vil-bns-edk', code: 'VR-WYD', name: 'Kalpetta – Edakkal Caves Spice Lane', roadClass: 'village', fromId: 'kl-wyd-kalpetta', toId: 'kl-wyd-edakkal', avgSpeedKmh: 32 },
  { id: 'vil-bns-klp', code: 'VR-WYD', name: 'Banasura Dam – Padinjarathara – Kalpetta Rd', roadClass: 'village', fromId: 'kl-wyd-banasura', toId: 'kl-wyd-kalpetta', avgSpeedKmh: 30 },
  { id: 'vil-pkd-mlpz', code: 'VR-PKD', name: 'Palakkad – Malampuzha Dam Garden Rd', roadClass: 'village', fromId: 'kl-pkd-town', toId: 'kl-pkd-malampuzha', avgSpeedKmh: 34 },
  { id: 'vil-pkd-kln', code: 'VR-PKD', name: 'Palakkad – Kollengode Paddy Village Lane', roadClass: 'village', fromId: 'kl-pkd-town', toId: 'kl-pkd-kollengode', avgSpeedKmh: 36 },
  { id: 'vil-kln-nlp', code: 'VR-PKD', name: 'Kollengode – Nemmara – Nelliyampathy Hairpins', roadClass: 'village', fromId: 'kl-pkd-kollengode', toId: 'kl-pkd-nelliyampathy', windingFactor: 1.48, avgSpeedKmh: 24 },
  { id: 'vil-ekm-chr', code: 'VR-EKM', name: 'Fort Kochi – Vypeen Ferry – Cherai Beach Rd', roadClass: 'village', fromId: 'kl-ekm-fortkochi', toId: 'kl-ekm-cherai', avgSpeedKmh: 32 },
  { id: 'vil-kmg-ttk', code: 'VR-EKM', name: 'Kothamangalam – Bhoothathankettu – Thattekad Rd', roadClass: 'village', fromId: 'kl-ekm-kothamangalam', toId: 'kl-ekm-thattekad', avgSpeedKmh: 30 },
  { id: 'vil-alp-ktn', code: 'VR-ALP', name: 'Alappuzha – Kuttanad AC Road Bund Lane', roadClass: 'village', fromId: 'kl-alp-town', toId: 'kl-alp-kuttanad', avgSpeedKmh: 32 },
  { id: 'vil-alp-mri', code: 'VR-ALP', name: 'Alappuzha – Marari Fishing Village Lane', roadClass: 'village', fromId: 'kl-alp-town', toId: 'kl-alp-marari', avgSpeedKmh: 30 },
  { id: 'vil-mnr-klm', code: 'VR-IDK', name: 'Munnar – Suryanelli – Kolukkumalai 4x4 Track', roadClass: 'village', fromId: 'kl-idk-munnar', toId: 'kl-idk-kolukkumalai', windingFactor: 1.55, avgSpeedKmh: 18 },
  { id: 'vil-mnr-mry', code: 'VR-IDK', name: 'Munnar – Eravikulam – Marayoor Sandalwood Rd', roadClass: 'village', fromId: 'kl-idk-munnar', toId: 'kl-idk-marayoor', windingFactor: 1.35, avgSpeedKmh: 28 },
  { id: 'vil-pala-vgm', code: 'VR-IDK', name: 'Pala – Erattupetta – Vagamon Meadow Rd', roadClass: 'village', fromId: 'kl-ktm-pala', toId: 'kl-idk-vagamon', windingFactor: 1.36, avgSpeedKmh: 28 },
  { id: 'vil-klm-mri', code: 'VR-KLM', name: 'Kollam – Kundara – Munroe Island Canal Rd', roadClass: 'village', fromId: 'kl-klm-town', toId: 'kl-klm-munroe', avgSpeedKmh: 28 },
  { id: 'vil-tvm-nyr', code: 'VR-TVM', name: 'East Fort – Kattakada – Neyyar Dam Rd', roadClass: 'village', fromId: 'kl-tvm-eastfort', toId: 'kl-tvm-neyyar', avgSpeedKmh: 34 },
];

// Real OpenStreetMap (ODbL) Kerala 14-District GIS Boundary Polygons (simplified [lat, lon] rings)
export const KERALA_DISTRICT_BOUNDARIES: KeralaDistrictGISBoundary[] = [
  {"districtId":"kasaragod","name":"Kasaragod","color":"#c48358","ring":[[12.7601,74.8641],[12.0483,75.1817],[12.0908,75.1671],[12.0967,75.1896],[12.1395,75.1964],[12.1885,75.1752],[12.2155,75.2253],[12.2341,75.2869],[12.269,75.2979],[12.2664,75.3462],[12.3084,75.432],[12.3475,75.41],[12.3736,75.4207],[12.4122,75.366],[12.4578,75.3654],[12.4673,75.4237],[12.5,75.4161],[12.5008,75.3821],[12.4646,75.3596],[12.4638,75.3368],[12.4987,75.332],[12.5024,75.3046],[12.5476,75.27],[12.5715,75.2742],[12.5739,75.3143],[12.5921,75.3271],[12.6189,75.2739],[12.5693,75.2201],[12.5895,75.2005],[12.6289,75.2006],[12.6215,75.1617],[12.6425,75.1408],[12.6715,75.1614],[12.6828,75.1517],[12.679,75.1215],[12.7036,75.0858],[12.6745,75.0865],[12.6704,75.0447],[12.7204,75.0527],[12.716,75.0021],[12.7286,75.0135],[12.7357,74.9841],[12.7685,75.0109],[12.7923,75.0066],[12.7601,74.8641]]},
  {"districtId":"kannur","name":"Kannur","color":"#d46b59","ring":[[12.0813,75.1726],[12.1395,75.1964],[12.1898,75.1764],[12.2341,75.2869],[12.269,75.2979],[12.2664,75.3462],[12.2974,75.3904],[12.2956,75.476],[12.1581,75.5771],[12.1471,75.6381],[12.0993,75.6615],[12.1094,75.7015],[12.0703,75.7156],[12.0783,75.8031],[12.056,75.7944],[11.9862,75.8294],[11.9534,75.8692],[11.9417,75.9383],[11.9308,75.925],[11.8898,75.9353],[11.8755,75.9117],[11.8429,75.9268],[11.8566,75.8084],[11.8411,75.7901],[11.8202,75.7983],[11.8056,75.7512],[11.7847,75.7518],[11.7998,75.6912],[11.7456,75.6479],[11.712,75.5871],[11.6895,75.603],[11.6759,75.5722],[11.7594,75.4764],[11.8552,75.3858],[11.8599,75.3551],[12.0121,75.2451],[12.0059,75.2013],[12.0813,75.1726]]},
  {"districtId":"wayanad","name":"Wayanad","color":"#69b86c","ring":[[11.804,75.7731],[11.857,75.8098],[11.8429,75.9268],[11.8755,75.9117],[11.8898,75.9353],[11.9308,75.925],[11.9417,75.9383],[11.9312,76.0036],[11.9787,76.1126],[11.8506,76.1201],[11.8715,76.1908],[11.8061,76.2267],[11.8115,76.2805],[11.7382,76.3403],[11.7587,76.4134],[11.7261,76.4274],[11.7076,76.403],[11.6447,76.4435],[11.6403,76.441],[11.6358,76.4351],[11.6315,76.4327],[11.6298,76.3882],[11.6017,76.3775],[11.5713,76.3023],[11.6009,76.2789],[11.5887,76.2602],[11.5704,76.2331],[11.5276,76.2506],[11.507,76.2002],[11.4756,76.1862],[11.4514,76.1433],[11.482,76.0922],[11.525,76.0761],[11.5052,76.0386],[11.6017,75.9092],[11.6424,75.8977],[11.6914,75.9139],[11.7027,75.8539],[11.743,75.7941],[11.789,75.7945],[11.804,75.7731]]},
  {"districtId":"kozhikode","name":"Kozhikode","color":"#e07b55","ring":[[11.6924,75.5359],[11.4773,75.6172],[11.4359,75.6909],[11.2037,75.7876],[11.1558,75.7962],[11.1252,75.8254],[11.141,75.8592],[11.1729,75.8666],[11.1726,75.888],[11.2066,75.8571],[11.2419,75.8999],[11.2688,75.975],[11.2527,75.997],[11.2688,76.0498],[11.3201,76.1187],[11.3527,76.0921],[11.4095,76.1061],[11.4225,76.1441],[11.4514,76.1433],[11.482,76.0922],[11.525,76.0761],[11.5052,76.0386],[11.6017,75.9092],[11.6424,75.8977],[11.6914,75.9139],[11.7027,75.8539],[11.743,75.7941],[11.789,75.7945],[11.804,75.7731],[11.7819,75.7308],[11.7998,75.6912],[11.7456,75.6479],[11.712,75.5871],[11.6874,75.6009],[11.6756,75.5696],[11.7026,75.5536],[11.6924,75.5359]]},
  {"districtId":"malappuram","name":"Malappuram","color":"#d98f4f","ring":[[11.1252,75.8254],[10.7867,75.9085],[10.6841,75.9574],[10.7044,76.052],[10.7269,76.0708],[10.7564,76.0419],[10.8022,76.0495],[10.8219,76.0267],[10.8482,76.0435],[10.841,76.0982],[10.8701,76.1032],[10.9159,76.1691],[10.8982,76.1915],[10.9146,76.2149],[10.8854,76.2324],[10.885,76.2525],[10.9157,76.2688],[10.9054,76.3371],[10.9757,76.3302],[10.9732,76.3648],[10.9953,76.3724],[11.0014,76.3286],[11.0218,76.3307],[11.0208,76.2885],[11.0353,76.2855],[11.0554,76.3325],[11.088,76.3441],[11.1187,76.4085],[11.2096,76.4046],[11.2055,76.449],[11.2394,76.4532],[11.2996,76.5455],[11.3582,76.5477],[11.3535,76.5081],[11.3589,76.515],[11.3708,76.5176],[11.3875,76.4619],[11.3936,76.4538],[11.3947,76.4523],[11.4227,76.4152],[11.4418,76.4188],[11.4387,76.4087],[11.4347,76.3978],[11.4675,76.3421],[11.4534,76.3254],[11.483,76.2844],[11.4685,76.2476],[11.5293,76.234],[11.4514,76.1433],[11.4225,76.1441],[11.4095,76.1061],[11.3527,76.0921],[11.3151,76.1146],[11.3088,76.0838],[11.2688,76.0498],[11.2527,75.997],[11.2688,75.975],[11.2419,75.8999],[11.2066,75.8571],[11.1726,75.888],[11.1729,75.8666],[11.141,75.8592],[11.1252,75.8254]]},
  {"districtId":"palakkad","name":"Palakkad","color":"#e0b34c","ring":[[10.8219,76.0267],[10.8022,76.0495],[10.7446,76.0485],[10.7105,76.1227],[10.7148,76.1716],[10.7557,76.203],[10.7824,76.1887],[10.7727,76.2434],[10.7474,76.2535],[10.7431,76.3545],[10.768,76.3838],[10.7465,76.3961],[10.751,76.4684],[10.7061,76.461],[10.6968,76.4405],[10.6662,76.4511],[10.5962,76.4012],[10.5577,76.4378],[10.5238,76.4418],[10.4339,76.5587],[10.4342,76.5896],[10.3799,76.6224],[10.3624,76.7624],[10.3363,76.754],[10.3489,76.8148],[10.337,76.8327],[10.3688,76.8486],[10.4232,76.8162],[10.5373,76.8431],[10.5973,76.8382],[10.6233,76.8109],[10.6394,76.8826],[10.6854,76.8663],[10.7774,76.9077],[10.8085,76.8994],[10.8192,76.8481],[10.8389,76.8537],[10.8719,76.8286],[10.8911,76.7408],[10.9389,76.6559],[11.039,76.711],[11.029,76.7665],[11.0543,76.801],[11.0424,76.7774],[11.0566,76.7446],[11.1362,76.7481],[11.13,76.7282],[11.1595,76.6897],[11.2136,76.7318],[11.2397,76.6983],[11.1941,76.6297],[11.2114,76.5005],[11.1877,76.4584],[11.2096,76.4046],[11.1187,76.4085],[11.0353,76.2855],[11.0208,76.2885],[11.0218,76.3307],[11.0014,76.3286],[10.9953,76.3724],[10.9732,76.3648],[10.9757,76.3302],[10.9054,76.3371],[10.9157,76.2688],[10.885,76.2525],[10.8854,76.2324],[10.9146,76.2149],[10.8982,76.1915],[10.9159,76.1691],[10.8701,76.1032],[10.841,76.0982],[10.8482,76.0435],[10.8219,76.0267]]},
  {"districtId":"thrissur","name":"Thrissur","color":"#f0c95d","ring":[[10.6841,75.9574],[10.4011,76.0898],[10.1773,76.1619],[10.2073,76.2211],[10.1768,76.2982],[10.2062,76.3115],[10.2671,76.3943],[10.2939,76.4163],[10.2838,76.5549],[10.3032,76.5778],[10.2743,76.6217],[10.2648,76.6959],[10.2837,76.841],[10.2516,76.9013],[10.2986,76.8732],[10.2851,76.8482],[10.3039,76.8302],[10.3378,76.8377],[10.3363,76.754],[10.3624,76.7624],[10.3799,76.6224],[10.4342,76.5896],[10.4339,76.5587],[10.5238,76.4418],[10.5577,76.4378],[10.5962,76.4012],[10.6662,76.4511],[10.6968,76.4405],[10.725,76.47],[10.7524,76.4654],[10.7465,76.3961],[10.768,76.3838],[10.7431,76.3545],[10.7474,76.2535],[10.7727,76.2434],[10.7824,76.1887],[10.7557,76.203],[10.7065,76.1621],[10.7299,76.0696],[10.7044,76.052],[10.6841,75.9574]]},
  {"districtId":"ernakulam","name":"Ernakulam","color":"#38ba8f","ring":[[10.1769,76.1628],[9.9739,76.2246],[9.9726,76.2439],[9.7737,76.2818],[9.8906,76.2928],[9.8835,76.3531],[9.8367,76.3726],[9.8443,76.3885],[9.8231,76.4147],[9.8505,76.5094],[9.7993,76.5471],[9.8209,76.5801],[9.8431,76.5796],[9.8361,76.6165],[9.85,76.6092],[9.8639,76.635],[9.9139,76.6293],[9.9206,76.6473],[9.9087,76.6961],[9.9246,76.6839],[9.956,76.725],[9.9797,76.7118],[9.9813,76.7665],[10.0361,76.7836],[10.0127,76.8315],[10.025,76.8392],[10.0661,76.7697],[10.0623,76.8252],[10.0904,76.8234],[10.0735,76.8648],[10.1725,76.9196],[10.1809,76.8844],[10.2132,76.8636],[10.2361,76.8804],[10.2359,76.9106],[10.2574,76.8966],[10.2861,76.81],[10.2648,76.6959],[10.2743,76.6217],[10.3032,76.5778],[10.2838,76.5549],[10.2939,76.4163],[10.2553,76.3917],[10.2062,76.3115],[10.1825,76.3117],[10.1753,76.274],[10.2025,76.2615],[10.2073,76.2211],[10.1769,76.1628]]},
  {"districtId":"idukki","name":"Idukki","color":"#5ec96f","ring":[[9.856,76.6288],[9.9139,76.6293],[9.9087,76.6961],[9.9246,76.6839],[9.956,76.725],[9.9864,76.7175],[9.9813,76.7665],[10.0361,76.7836],[10.0127,76.8315],[10.025,76.8392],[10.0661,76.7697],[10.0623,76.8252],[10.0904,76.8234],[10.0735,76.8648],[10.1725,76.9196],[10.1887,76.8744],[10.2132,76.8636],[10.2355,76.8793],[10.2395,76.9385],[10.2206,76.9839],[10.256,77.0453],[10.2838,77.0435],[10.3583,77.1769],[10.3522,77.2368],[10.3142,77.2291],[10.247,77.2581],[10.2303,77.259],[10.2366,77.281],[10.22,77.2953],[10.1297,77.2742],[10.1058,77.2013],[10.0302,77.2618],[9.9647,77.2729],[9.9043,77.2183],[9.8776,77.2122],[9.8514,77.237],[9.8225,77.222],[9.7979,77.2467],[9.7879,77.2227],[9.7299,77.2235],[9.7233,77.2044],[9.6128,77.1659],[9.6135,77.2088],[9.5816,77.2342],[9.5728,77.2699],[9.6026,77.3178],[9.5734,77.3395],[9.6022,77.3612],[9.5669,77.3503],[9.5352,77.3654],[9.509,77.4124],[9.4595,77.3925],[9.4411,77.3493],[9.3616,77.3359],[9.3371,77.3252],[9.3367,77.3001],[9.2747,77.2884],[9.2971,77.2246],[9.3899,77.2448],[9.4353,77.2231],[9.4705,77.1787],[9.4655,77.0929],[9.4479,77.0606],[9.4172,77.0659],[9.4106,77.0105],[9.4415,77.0159],[9.463,76.9698],[9.4701,76.9841],[9.5017,76.9746],[9.491,76.9489],[9.5396,76.8861],[9.6316,76.8929],[9.6217,76.9349],[9.7157,76.8897],[9.8077,76.7787],[9.8174,76.7541],[9.8039,76.7426],[9.856,76.6288]]},
  {"districtId":"kottayam","name":"Kottayam","color":"#4cb8a0","ring":[[9.7982,76.3663],[9.6969,76.3762],[9.6876,76.3985],[9.6866,76.4009],[9.686,76.4023],[9.5481,76.3919],[9.5613,76.4655],[9.5081,76.483],[9.4883,76.5158],[9.4442,76.4944],[9.4363,76.5112],[9.4036,76.5059],[9.4242,76.5522],[9.4136,76.5934],[9.4488,76.5916],[9.4844,76.6759],[9.4549,76.7084],[9.4739,76.7478],[9.4368,76.7649],[9.4583,76.8008],[9.4575,76.8539],[9.4161,76.9269],[9.4258,76.9845],[9.4312,76.9424],[9.4685,76.9838],[9.4907,76.9826],[9.5091,76.9613],[9.491,76.9489],[9.522,76.9044],[9.5818,76.8827],[9.6336,76.8948],[9.6203,76.9349],[9.6549,76.9268],[9.7157,76.8897],[9.7989,76.7943],[9.8573,76.6232],[9.8361,76.6165],[9.8431,76.5796],[9.8209,76.5801],[9.7993,76.5471],[9.8505,76.5094],[9.8474,76.4574],[9.8231,76.421],[9.8442,76.3844],[9.7982,76.3663]]},
  {"districtId":"alappuzha","name":"Alappuzha","color":"#3cc0de","ring":[[9.7751,76.2795],[9.4382,76.3304],[9.1795,76.4431],[9.1275,76.4666],[9.1349,76.5437],[9.1101,76.5516],[9.152,76.6685],[9.1787,76.6911],[9.2062,76.6488],[9.2341,76.6392],[9.2872,76.6742],[9.2895,76.6516],[9.3417,76.6374],[9.3566,76.5933],[9.3508,76.5514],[9.3221,76.5424],[9.3292,76.4743],[9.3653,76.524],[9.4363,76.5112],[9.4442,76.4944],[9.4883,76.5158],[9.5081,76.483],[9.5613,76.4655],[9.5481,76.3919],[9.686,76.4023],[9.6866,76.4009],[9.6876,76.3985],[9.6969,76.3762],[9.7919,76.3657],[9.8198,76.3816],[9.8835,76.3531],[9.8906,76.2928],[9.7751,76.2795]]},
  {"districtId":"pathanamthitta","name":"Pathanamthitta","color":"#78b068","ring":[[9.3374,76.4794],[9.3653,76.524],[9.4081,76.5157],[9.4242,76.5522],[9.4136,76.5934],[9.4484,76.5911],[9.4818,76.6521],[9.478,76.6972],[9.4549,76.7088],[9.4739,76.7478],[9.4368,76.7649],[9.4583,76.8008],[9.4573,76.8549],[9.4161,76.9269],[9.4239,76.9835],[9.4321,76.942],[9.4656,76.9698],[9.4415,77.0159],[9.4077,77.0203],[9.4172,77.0659],[9.4479,77.0606],[9.4655,77.0929],[9.4705,77.1787],[9.4353,77.2231],[9.3899,77.2448],[9.2971,77.2246],[9.2699,77.283],[9.217,77.2818],[9.1884,77.2515],[9.1521,77.2665],[9.1005,77.2125],[9.0722,77.2077],[9.0936,77.1099],[9.174,76.9309],[9.1416,76.9278],[9.13,76.9615],[9.121,76.9506],[9.1322,76.8755],[9.0958,76.8443],[9.1152,76.7851],[9.0748,76.7709],[9.0885,76.7544],[9.0787,76.6754],[9.1165,76.6759],[9.1247,76.6333],[9.1512,76.6391],[9.152,76.6685],[9.1787,76.6911],[9.2308,76.6393],[9.2821,76.6756],[9.2895,76.6516],[9.3417,76.6374],[9.3573,76.5759],[9.3508,76.5514],[9.3221,76.5424],[9.3374,76.4794]]},
  {"districtId":"kollam","name":"Kollam","color":"#58aad1","ring":[[9.1275,76.4666],[9.0189,76.5185],[8.9029,76.5469],[8.8566,76.6135],[8.7815,76.6732],[8.8034,76.7213],[8.7915,76.76],[8.813,76.7918],[8.862,76.7827],[8.8593,76.8166],[8.8138,76.8545],[8.81,76.901],[8.7804,76.9161],[8.7609,76.9341],[8.7885,76.9826],[8.7738,77.0259],[8.8127,77.0088],[8.8471,77.0517],[8.7681,77.2179],[8.8422,77.2629],[8.8788,77.2564],[8.9257,77.1932],[8.9536,77.1967],[9.0218,77.1465],[9.0469,77.1974],[9.0722,77.2077],[9.0936,77.1099],[9.174,76.9309],[9.1416,76.9278],[9.13,76.9615],[9.121,76.9506],[9.1322,76.8755],[9.0939,76.8265],[9.1152,76.7851],[9.0732,76.759],[9.0885,76.7552],[9.0787,76.6754],[9.1165,76.6759],[9.1222,76.6344],[9.1423,76.6346],[9.1109,76.5625],[9.1349,76.5437],[9.1275,76.4666]]},
  {"districtId":"thiruvananthapuram","name":"Thiruvananthapuram","color":"#de855f","ring":[[8.7815,76.6732],[8.8034,76.7213],[8.7915,76.76],[8.813,76.7918],[8.862,76.7827],[8.8593,76.8166],[8.8138,76.8545],[8.81,76.901],[8.7609,76.9341],[8.7885,76.9826],[8.7738,77.0259],[8.8127,77.0088],[8.8471,77.0517],[8.772,77.1993],[8.745,77.1929],[8.7418,77.1701],[8.5466,77.2838],[8.5062,77.2618],[8.5014,77.2026],[8.4472,77.228],[8.385,77.1512],[8.3239,77.1801],[8.3298,77.1397],[8.2935,77.0963],[8.3644,76.9894],[8.3565,76.9989],[8.7815,76.6732]]},
];

export function computeLinkDistanceKm(link: KeralaRoadLink): number {
  if (typeof link.distanceKm === 'number' && link.distanceKm > 0) return link.distanceKm;
  const a = getPlaceById(link.fromId);
  const b = getPlaceById(link.toId);
  const pts: [number, number][] = [[a.lat, a.lon], ...(link.via ?? []), [b.lat, b.lon]];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    total += haversineKm(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
  }
  const factor = link.windingFactor ?? (link.roadClass === 'nh' ? 1.16 : link.roadClass === 'sh' ? 1.24 : 1.3);
  return Math.max(0.8, total * factor);
}

export interface GraphRouteStep {
  instruction: string;
  roadCode: string;
  roadClass: KeralaRoadClass;
  distanceKm: number;
  durationMin: number;
}

export interface GraphRouteResult {
  placeIds: string[];
  coordinates: [number, number][]; // [lat, lon]
  distanceKm: number;
  durationMin: number;
  steps: GraphRouteStep[];
  source: 'kerala_graph';
}

function nearestConnectedNode(placeId: string, connectedIds: Set<string>): string {
  if (connectedIds.has(placeId)) return placeId;
  const target = getPlaceById(placeId);
  let bestId = '';
  let bestKm = Infinity;
  for (const id of connectedIds) {
    const p = KERALA_PLACES.find((x) => x.place_id === id);
    if (!p) continue;
    const d = haversineKm(target.lat, target.lon, p.lat, p.lon);
    if (d < bestKm) {
      bestKm = d;
      bestId = id;
    }
  }
  return bestId || placeId;
}

/**
 * Pure Dijkstra router across Kerala's National Highways, State Highways, Shortcuts & Village Roads.
 * Works 100% offline with zero API keys!
 */
export function findKeralaRoadRoute(
  fromPlaceId: string,
  toPlaceId: string,
  mode: 'fastest' | 'shortcut' = 'fastest'
): GraphRouteResult | null {
  const adj = new Map<string, { to: string; link: KeralaRoadLink; distKm: number; min: number; reverse: boolean }[]>();
  const addEdge = (u: string, v: string, link: KeralaRoadLink, reverse: boolean) => {
    const distKm = computeLinkDistanceKm(link);
    const min = (distKm / Math.max(10, link.avgSpeedKmh)) * 60;
    const list = adj.get(u) ?? [];
    list.push({ to: v, link, distKm, min, reverse });
    adj.set(u, list);
  };

  for (const link of KERALA_ROAD_LINKS) {
    addEdge(link.fromId, link.toId, link, false);
    addEdge(link.toId, link.fromId, link, true);
  }

  const connected = new Set(adj.keys());
  const startId = nearestConnectedNode(fromPlaceId, connected);
  const endId = nearestConnectedNode(toPlaceId, connected);

  if (startId === endId) {
    const p = getPlaceById(fromPlaceId);
    return {
      placeIds: [fromPlaceId],
      coordinates: [[p.lat, p.lon]],
      distanceKm: 0,
      durationMin: 0,
      steps: [],
      source: 'kerala_graph',
    };
  }

  const dist = new Map<string, number>();
  const prev = new Map<string, { from: string; link: KeralaRoadLink; distKm: number; min: number; reverse: boolean }>();
  const unvisited = new Set<string>(connected);

  for (const id of connected) dist.set(id, Infinity);
  dist.set(startId, 0);

  while (unvisited.size > 0) {
    let cur = '';
    let best = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < best) {
        best = d;
        cur = id;
      }
    }
    if (!cur || best === Infinity || cur === endId) break;
    unvisited.delete(cur);

    for (const edge of adj.get(cur) ?? []) {
      if (!unvisited.has(edge.to)) continue;
      // Fastest favors NH highways by travel time; shortcut favors raw shortest km with slight bonus for shortcut links
      const weight =
        mode === 'shortcut'
          ? edge.distKm * (edge.link.roadClass === 'shortcut' ? 0.92 : edge.link.roadClass === 'village' ? 0.98 : 1.0)
          : edge.min;
      const alt = best + weight;
      if (alt < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, alt);
        prev.set(edge.to, { from: cur, link: edge.link, distKm: edge.distKm, min: edge.min, reverse: edge.reverse });
      }
    }
  }

  if (!prev.has(endId)) return null;

  const edges: { from: string; to: string; link: KeralaRoadLink; distKm: number; min: number; reverse: boolean }[] = [];
  let cursor = endId;
  while (cursor !== startId) {
    const step = prev.get(cursor);
    if (!step) break;
    edges.push({ to: cursor, ...step });
    cursor = step.from;
  }
  edges.reverse();

  const coordinates: [number, number][] = [];
  const steps: GraphRouteStep[] = [];
  const placeIds: string[] = [startId];
  let totalKm = 0;
  let totalMin = 0;

  // Include short connector from exact origin if snapped to a nearby road node
  const origP = getPlaceById(fromPlaceId);
  if (fromPlaceId !== startId) {
    const snapP = getPlaceById(startId);
    const connKm = haversineKm(origP.lat, origP.lon, snapP.lat, snapP.lon) * 1.25;
    coordinates.push([origP.lat, origP.lon]);
    totalKm += connKm;
    totalMin += (connKm / 30) * 60;
    steps.push({
      instruction: `Take local village road from ${origP.name_en} to ${snapP.name_en}`,
      roadCode: 'LOCAL',
      roadClass: 'village',
      distanceKm: Number(connKm.toFixed(1)),
      durationMin: Math.max(1, Math.round((connKm / 30) * 60)),
    });
  }

  for (const e of edges) {
    const a = getPlaceById(e.link.fromId);
    const b = getPlaceById(e.link.toId);
    const segPts: [number, number][] = [[a.lat, a.lon], ...(e.link.via ?? []), [b.lat, b.lon]];
    if (e.reverse) segPts.reverse();
    for (const pt of segPts) {
      const last = coordinates[coordinates.length - 1];
      if (!last || last[0] !== pt[0] || last[1] !== pt[1]) {
        coordinates.push(pt);
      }
    }
    const targetName = getPlaceById(e.to).name_en.split('(')[0].trim();
    const classWord =
      e.link.roadClass === 'nh'
        ? 'highway'
        : e.link.roadClass === 'sh'
        ? 'state highway'
        : e.link.roadClass === 'shortcut'
        ? 'shortcut'
        : 'village road';
    steps.push({
      instruction: `Follow ${e.link.code} (${classWord}) via ${e.link.name} toward ${targetName}`,
      roadCode: e.link.code,
      roadClass: e.link.roadClass,
      distanceKm: Number(e.distKm.toFixed(1)),
      durationMin: Math.max(1, Math.round(e.min)),
    });
    placeIds.push(e.to);
    totalKm += e.distKm;
    totalMin += e.min;
  }

  if (toPlaceId !== endId) {
    const snapEnd = getPlaceById(endId);
    const destP = getPlaceById(toPlaceId);
    const connKm = haversineKm(snapEnd.lat, snapEnd.lon, destP.lat, destP.lon) * 1.25;
    coordinates.push([destP.lat, destP.lon]);
    totalKm += connKm;
    totalMin += (connKm / 30) * 60;
    steps.push({
      instruction: `Turn onto local approach road to ${destP.name_en}`,
      roadCode: 'LOCAL',
      roadClass: 'village',
      distanceKm: Number(connKm.toFixed(1)),
      durationMin: Math.max(1, Math.round((connKm / 30) * 60)),
    });
  }

  return {
    placeIds,
    coordinates,
    distanceKm: Number(totalKm.toFixed(1)),
    durationMin: Math.max(1, Math.round(totalMin)),
    steps,
    source: 'kerala_graph',
  };
}
