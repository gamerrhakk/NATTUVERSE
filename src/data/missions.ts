import { SourceConfidence } from './districts';

export type LanguageCode = 'en' | 'ml';

export interface LandmarkPOI {
  id: string;
  name: string;
  nameMl: string;
  districtId: string;
  x: number;
  z: number;
  radius: number;
  category: 'landmark' | 'viewpoint' | 'service' | 'crossing';
  summary: string;
  summaryMl: string;
  fact: string;
  confidence: SourceConfidence;
  rewardCredits: number;
  color: string;
}

export interface MissionDef {
  id: string;
  title: string;
  titleMl: string;
  description: string;
  descriptionMl: string;
  type: 'discover' | 'delivery' | 'patience' | 'climb';
  pickup?: { x: number; z: number; label: string };
  target: { x: number; z: number; label: string };
  radius: number;
  rewardCredits: number;
}

export const LANDMARK_POIS: LandmarkPOI[] = [
  {
    id: 'fort-kochi-nets',
    name: 'Fort Kochi Nets',
    nameMl: 'ഫോർട്ട് കൊച്ചി വലകൾ',
    districtId: 'ernakulam',
    x: -112,
    z: 36,
    radius: 19,
    category: 'landmark',
    summary: 'Cantilevered shore fishing nets along the Arabian Sea promenade.',
    summaryMl: 'അറബിക്കടൽ തീരത്തെ ചീനവലകളും പ്രഭാത കാറ്റും.',
    fact: 'Inspired by historic Cheena Vala installations in Fort Kochi, Ernakulam. Public coastal walkway; exact positions are compressed for driving.',
    confidence: 'researched_landmark',
    rewardCredits: 220,
    color: '#d46542',
  },
  {
    id: 'chayakada-market',
    name: 'Malabar Market Junction',
    nameMl: 'ചന്ത ജംഗ്ഷൻ & ചായക്കട',
    districtId: 'ernakulam',
    x: -10,
    z: 18,
    radius: 16,
    category: 'service',
    summary: 'Bilingual tea stall, bakery, provision store, and town bus shelter.',
    summaryMl: 'ചായക്കട, ബേക്കറി, ബസ് സ്റ്റോപ്പ് എന്നിവയുള്ള തിരക്കേറിയ ജംഗ്ഷൻ.',
    fact: 'Procedural regional archetype illustrating a typical Kerala roadside junction with concrete utility poles and awning-shaded shops.',
    confidence: 'regional_archetype',
    rewardCredits: 120,
    color: '#e6b85c',
  },
  {
    id: 'alleppey-bridge',
    name: 'Backwater Bund & Bridge',
    nameMl: 'കായൽ ബണ്ട് റോഡും പാലവും',
    districtId: 'alappuzha',
    x: 42,
    z: 100,
    radius: 19,
    category: 'landmark',
    summary: 'Narrow canal embankment overlooking gliding kettuvallam houseboats.',
    summaryMl: 'കെട്ടുവള്ളങ്ങൾ നീങ്ങുന്ന കായൽ തീരത്തെ മനോഹരമായ ബണ്ട് റോഡ്.',
    fact: 'Regional archetype inspired by Kuttanad and Alappuzha waterways where roads follow elevated embankments alongside coconut groves.',
    confidence: 'regional_archetype',
    rewardCredits: 240,
    color: '#2ea87e',
  },
  {
    id: 'munnar-viewpoint',
    name: 'Highrange Tea Viewpoint',
    nameMl: 'മൂന്നാർ തേയില വ്യൂപോയിന്റ്',
    districtId: 'idukki',
    x: 118,
    z: -98,
    radius: 20,
    category: 'viewpoint',
    summary: 'Elevated hairpin overlook wrapped in terraced tea bushes and hill mist.',
    summaryMl: 'മൂടൽമഞ്ഞും തേയിലത്തോട്ടങ്ങളും നിറഞ്ഞ ഹെയർപിൻ വ്യൂപോയിന്റ്.',
    fact: 'Researched Western Ghats landscape cue inspired by Munnar, Idukki. Road grade and curve radius are tuned for smooth browser driving.',
    confidence: 'researched_landmark',
    rewardCredits: 320,
    color: '#58b368',
  },
  {
    id: 'athirappilly-falls',
    name: 'Cascade Viewing Bridge',
    nameMl: 'വെള്ളച്ചാട്ടം പാലം',
    districtId: 'thrissur',
    x: -36,
    z: -116,
    radius: 19,
    category: 'landmark',
    summary: 'Lush forest ridge waterfall sending cool mist across the rock pool.',
    summaryMl: 'കാടിനു നടുവിലെ തണുത്ത വെള്ളച്ചാട്ടവും കാഴ്ചപ്പാലവും.',
    fact: 'Stylized tribute to Thrissur’s Athirappilly waterfall corridor with wet-stone surroundings and forest canopy.',
    confidence: 'researched_landmark',
    rewardCredits: 280,
    color: '#4c9fb8',
  },
  {
    id: 'rail-crossing',
    name: 'West Coast Rail Crossing',
    nameMl: 'റെയിൽവേ ലെവൽ ക്രോസിംഗ്',
    districtId: 'ernakulam',
    x: 78,
    z: 6,
    radius: 18,
    category: 'crossing',
    summary: 'Automated boom barriers protecting the broad-gauge express line.',
    summaryMl: 'എക്സ്പ്രസ് ട്രെയിൻ കടന്നുപോകുന്ന സുരക്ഷിത ലെവൽ ക്രോസ്.',
    fact: 'Fictional local crossing schedule demonstrating safety-first barrier gating for AI traffic and player vehicles.',
    confidence: 'fictional',
    rewardCredits: 180,
    color: '#e8a23d',
  },
];

export const MISSIONS: MissionDef[] = [
  {
    id: 'kochi-discovery',
    title: 'Fort Kochi Breeze',
    titleMl: 'ഫോർട്ട് കൊച്ചി യാത്ര',
    description: 'Cruise west down the coastal avenue to the Chinese Fishing Nets promenade.',
    descriptionMl: 'കടൽത്തീര റോഡിലൂടെ ഫോർട്ട് കൊച്ചി ചീനവലകൾ കാണുക.',
    type: 'discover',
    target: { x: -112, z: 36, label: 'Fort Kochi Nets' },
    radius: 20,
    rewardCredits: 250,
  },
  {
    id: 'tea-parcel',
    title: 'Chayakada Parcel Run',
    titleMl: 'ചായക്കട ഡെലിവറി',
    description: 'Pick up spiced snacks at Market Junction and deliver safely to the Backwater Bridge.',
    descriptionMl: 'ചന്ത ജംഗ്ഷനിൽ നിന്ന് പാഴ്സൽ എടുത്ത് കായൽ പാലത്തിൽ എത്തിക്കുക.',
    type: 'delivery',
    pickup: { x: -10, z: 18, label: 'Market Chayakada' },
    target: { x: 42, z: 100, label: 'Backwater Bridge' },
    radius: 19,
    rewardCredits: 320,
  },
  {
    id: 'munnar-climb',
    title: 'Munnar Hairpin Climb',
    titleMl: 'മൂന്നാർ ചുരം കയറ്റം',
    description: 'Ascend the eastern tea-estate switchback smoothly to reach the ridge overlook.',
    descriptionMl: 'തേയിലത്തോട്ടങ്ങളിലൂടെ ഉയർന്ന വ്യൂപോയിന്റിൽ എത്തുക.',
    type: 'climb',
    target: { x: 118, z: -98, label: 'Tea Viewpoint' },
    radius: 20,
    rewardCredits: 400,
  },
  {
    id: 'waterfall-mist',
    title: 'Forest Cascade Route',
    titleMl: 'വെള്ളച്ചാട്ട യാത്ര',
    description: 'Head north past the rail line to discover the misty forest waterfall bridge.',
    descriptionMl: 'വടക്കൻ കാട്ടിലൂടെയുള്ള വെള്ളച്ചാട്ടം പാലം സന്ദർശിക്കുക.',
    type: 'discover',
    target: { x: -36, z: -116, label: 'Cascade Bridge' },
    radius: 19,
    rewardCredits: 300,
  },
  {
    id: 'crossing-patience',
    title: 'Crossing Courtesy',
    titleMl: 'റെയിൽവേ ക്രോസിംഗ് മര്യാദ',
    description: 'Visit the automated level crossing and stop safely while the express passes.',
    descriptionMl: 'ഗേറ്റ് അടയുമ്പോൾ സുരക്ഷിതമായി കാത്തുനിൽക്കുക.',
    type: 'patience',
    target: { x: 78, z: 6, label: 'Rail Crossing' },
    radius: 22,
    rewardCredits: 260,
  },
];

export interface UIStrings {
  tagline: string;
  play: string;
  resume: string;
  restart: string;
  backToTitle: string;
  garage: string;
  worldMap: string;
  settings: string;
  photoMode: string;
  paused: string;
  speed: string;
  gear: string;
  credits: string;
  discovered: string;
  objective: string;
  controlHint: string;
  pickUpAt: string;
  deliverTo: string;
  driveTo: string;
  allComplete: string;
  crossingWarning: string;
  rainGripNote: string;
  surfaceDry: string;
  surfaceWet: string;
  surfaceGravel: string;
}

export const STRINGS: Record<LanguageCode, UIStrings> = {
  en: {
    tagline: 'Every road has a story.',
    play: 'DRIVE',
    resume: 'Resume',
    restart: 'Reset Car',
    backToTitle: 'Title Screen',
    garage: 'Garage',
    worldMap: 'Map',
    settings: 'Settings',
    photoMode: 'Photo',
    paused: 'Paused',
    speed: 'KM/H',
    gear: 'GEAR',
    credits: 'CREDITS',
    discovered: 'SIGHTS',
    objective: 'ROUTE',
    controlHint: 'WASD / Arrows Drive · Space Brake · H Horn · C Camera · G Garage · M Map · P Photo · Esc Pause',
    pickUpAt: 'Pick up at',
    deliverTo: 'Deliver to',
    driveTo: 'Head to',
    allComplete: 'Pilot Corridor Explored — Free Drive',
    crossingWarning: 'Rail Gate Closing — Wait Safely',
    rainGripNote: 'Wet Road',
    surfaceDry: 'Asphalt',
    surfaceWet: 'Wet Road',
    surfaceGravel: 'Estate Track',
  },
  ml: {
    tagline: 'ഓരോ വഴിക്കും ഒരു കഥയുണ്ട്.',
    play: 'യാത്ര തുടങ്ങുക',
    resume: 'തുടരുക',
    restart: 'കാർ പുനഃസ്ഥാപിക്കുക',
    backToTitle: 'പ്രധാന പേജ്',
    garage: 'ഗാരേജ്',
    worldMap: 'മാപ്പ്',
    settings: 'സെറ്റിംഗ്സ്',
    photoMode: 'ഫോട്ടോ',
    paused: 'നിർത്തിവച്ചു',
    speed: 'KM/H',
    gear: 'ഗിയർ',
    credits: 'പോയിന്റ്',
    discovered: 'കാഴ്ചകൾ',
    objective: 'ലക്ഷ്യം',
    controlHint: 'WASD / Arrows ഡ്രൈവ് · Space ബ്രേക്ക് · H ഹോൺ · C ക്യാമറ · G ഗാരേജ് · M മാപ്പ് · Esc നിർത്തുക',
    pickUpAt: 'എടുക്കേണ്ടത്',
    deliverTo: 'എത്തിക്കേണ്ടത്',
    driveTo: 'പോകുക',
    allComplete: 'എല്ലാ വഴികളും കണ്ടു — സ്വതന്ത്ര യാത്ര',
    crossingWarning: 'ട്രെയിൻ വരുന്നു — സുരക്ഷിതമായി നിൽക്കുക',
    rainGripNote: 'നനഞ്ഞ റോഡ്',
    surfaceDry: 'ടാർ റോഡ്',
    surfaceWet: 'നനഞ്ഞ റോഡ്',
    surfaceGravel: 'മൺറോഡ്',
  },
};
