// Original Lead Cast & Safe Character Switching System for NATTUVERSE

export type CharacterId = 'ilan_dev' | 'maya_nairan' | 'rayan_kade';

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  role: string;
  accentHex: string;
  homeDistrictId: string;
  homeLandmarkId: string;
  preferredVehicleId: string;
  bio: string;
  shirtHex: number;
}

export const NATTUVERSE_CHARACTERS: CharacterProfile[] = [
  {
    id: 'ilan_dev',
    name: 'Ilan Dev',
    role: 'Vehicle Builder & Test Driver',
    accentHex: '#e6b85c',
    homeDistrictId: 'perunila',
    homeLandmarkId: 'lm-hillcrest-villa',
    preferredVehicleId: 'kaveri-rs',
    bio: 'Restoring the family workshop at Hillcrest Villa in Perunila while tuning cars for the regional festival showcase.',
    shirtHex: 0x2c6e58,
  },
  {
    id: 'maya_nairan',
    name: 'Maya Nairan',
    role: 'Documentary Photographer',
    accentHex: '#5ec9a8',
    homeDistrictId: 'neerthalam',
    homeLandmarkId: 'lm-neerthalam-ferry',
    preferredVehicleId: 'aether-s1',
    bio: 'Capturing the coastal harbours, paddy bunds, and highland mist across all 14 districts before festival weekend.',
    shirtHex: 0xc95e42,
  },
  {
    id: 'rayan_kade',
    name: 'Rayan Kade',
    role: 'Transport & Route Planner',
    accentHex: '#63a8e6',
    homeDistrictId: 'vayalmeri',
    homeLandmarkId: 'lm-vayalmeri-hub',
    preferredVehicleId: 'highrange-4x',
    bio: 'Connecting remote coastal villages, backwater ferry piers, and mountain estates along one living road network.',
    shirtHex: 0x35648c,
  },
];

export function getCharacterById(id: string): CharacterProfile {
  return NATTUVERSE_CHARACTERS.find((c) => c.id === id) ?? NATTUVERSE_CHARACTERS[0];
}

export function canSwitchCharacter(ctx: {
  inRaceCountdown: boolean;
  inCutscene: boolean;
  speedKmh: number;
}): { allowed: boolean; reason?: string } {
  if (ctx.inCutscene) return { allowed: false, reason: 'Cannot switch during a story scene.' };
  if (ctx.inRaceCountdown) return { allowed: false, reason: 'Wait for the race countdown to finish.' };
  if (ctx.speedKmh > 12) return { allowed: false, reason: 'Slow down below 12 km/h to switch protagonists.' };
  return { allowed: true };
}
