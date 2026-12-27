// Reusable Data-Driven Mission Engine with Strict State Machine & Idempotent Fixed Rewards

export type MissionLifecycle =
  | 'LOCKED'
  | 'AVAILABLE'
  | 'OFFERED'
  | 'ACCEPTED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'ABANDONED'
  | 'FAILED';

export interface MissionObjective {
  id: string;
  label: string;
  type: 'reach' | 'checkpoint' | 'photo' | 'talk';
  targetX: number;
  targetZ: number;
  radiusM: number;
  required: boolean;
}

export interface MissionDefinition {
  mission_id: string;
  title: string;
  chapter: string;
  mission_type: 'story' | 'side_activity' | 'festival';
  district_id: string;
  giver_id: string;
  prerequisites: string[];
  description: string;
  objectives: MissionObjective[];
  rewards: {
    credits: number;
    unlock_label?: string;
  };
  reward_txn_id: string;
  can_abandon: boolean;
  can_replay: boolean;
}

export interface MissionRuntimeState {
  status: MissionLifecycle;
  completedObjectiveIds: string[];
  activeObjectiveIndex: number;
}

export interface MissionStore {
  states: Record<string, MissionRuntimeState>;
  claimedRewardTxnIds: string[];
  activeMissionId: string | null;
}

export const NATTUVERSE_MISSIONS: MissionDefinition[] = [
  {
    mission_id: 'story_ch01_test_run_001',
    title: 'The First Test Run',
    chapter: 'Chapter 1',
    mission_type: 'story',
    district_id: 'perunila',
    giver_id: 'ilan_dev',
    prerequisites: [],
    description:
      'Drive from Perunila Grand Boulevard past the Festival Arcade, Medical Centre, and Academy, then return to Ilan Auto Works.',
    objectives: [
      { id: 'obj_arcade', label: 'Pass the Grand Festival Arcade', type: 'checkpoint', targetX: -12, targetZ: 88, radiusM: 28, required: true },
      { id: 'obj_hosp', label: 'Check Perunila Medical Centre avenue', type: 'checkpoint', targetX: 8, targetZ: -112, radiusM: 32, required: true },
      { id: 'obj_garage', label: 'Park at Ilan Auto Works Garage', type: 'reach', targetX: -12, targetZ: -240, radiusM: 30, required: true },
    ],
    rewards: { credits: 300, unlock_label: 'Festival Arcade Time Trial' },
    reward_txn_id: 'txn_ch01_test_run',
    can_abandon: true,
    can_replay: true,
  },
  {
    mission_id: 'side_photo_trail_001',
    title: 'Rain on the Bund Road',
    chapter: 'Side Activity',
    mission_type: 'side_activity',
    district_id: 'ponnely',
    giver_id: 'maya_nairan',
    prerequisites: [],
    description:
      'Follow the backwater coastal road north to Neerthalam Ferry Terminal and Ponnely Sunset Bund for festival documentary photos.',
    objectives: [
      { id: 'obj_coast', label: 'Reach Perunila Beachfront', type: 'checkpoint', targetX: -540, targetZ: -20, radiusM: 42, required: true },
      { id: 'obj_ferry', label: 'Photograph Neerthalam Ferry Pier', type: 'photo', targetX: -520, targetZ: -560, radiusM: 48, required: true },
      { id: 'obj_bund', label: 'Reach Ponnely Sunset Bund', type: 'photo', targetX: -340, targetZ: -1040, radiusM: 52, required: true },
    ],
    rewards: { credits: 450, unlock_label: 'Backwater Documentary Frame' },
    reward_txn_id: 'txn_side_photo_trail',
    can_abandon: true,
    can_replay: true,
  },
  {
    mission_id: 'story_ch02_long_connection',
    title: 'The Long Connection',
    chapter: 'Chapter 2',
    mission_type: 'story',
    district_id: 'vayalmeri',
    giver_id: 'rayan_kade',
    prerequisites: ['story_ch01_test_run_001'],
    description:
      'Deliver community event supplies north along the Grand Spine Highway from Perunila to Vayalmeri Bus Hub.',
    objectives: [
      { id: 'obj_north', label: 'Cross Perunila North Junction', type: 'checkpoint', targetX: 0, targetZ: -360, radiusM: 40, required: true },
      { id: 'obj_vay', label: 'Arrive at Vayalmeri Bus Hub', type: 'reach', targetX: 180, targetZ: -1080, radiusM: 52, required: true },
    ],
    rewards: { credits: 600, unlock_label: 'Highland Pass Marker' },
    reward_txn_id: 'txn_ch02_long_connection',
    can_abandon: true,
    can_replay: true,
  },
  {
    mission_id: 'festival_arcade_trial_001',
    title: 'Festival Arcade Sprint',
    chapter: 'Festival',
    mission_type: 'festival',
    district_id: 'perunila',
    giver_id: 'ilan_dev',
    prerequisites: [],
    description:
      'Non-wagering skill circuit around Perunila’s inner ring. Clear all 4 gates cleanly for a fixed festival credit reward.',
    objectives: [
      { id: 'obj_gate_1', label: 'Gate 1: Arcade Plaza West', type: 'checkpoint', targetX: -340, targetZ: -20, radiusM: 38, required: true },
      { id: 'obj_gate_2', label: 'Gate 2: Academy North Crossing', type: 'checkpoint', targetX: -340, targetZ: -360, radiusM: 38, required: true },
      { id: 'obj_gate_3', label: 'Gate 3: Skyline Tech East', type: 'checkpoint', targetX: 340, targetZ: -360, radiusM: 38, required: true },
      { id: 'obj_gate_4', label: 'Gate 4: Hillcrest Return', type: 'checkpoint', targetX: 4, targetZ: 92, radiusM: 38, required: true },
    ],
    rewards: { credits: 400, unlock_label: 'Festival Gold Decal' },
    reward_txn_id: 'txn_festival_arcade_sprint',
    can_abandon: true,
    can_replay: true,
  },
];

export function createInitialMissionStore(): MissionStore {
  const states: Record<string, MissionRuntimeState> = {};
  for (const m of NATTUVERSE_MISSIONS) {
    states[m.mission_id] = {
      status: m.prerequisites.length === 0 ? 'AVAILABLE' : 'LOCKED',
      completedObjectiveIds: [],
      activeObjectiveIndex: 0,
    };
  }
  return { states, claimedRewardTxnIds: [], activeMissionId: null };
}

export function getMissionById(id: string): MissionDefinition | undefined {
  return NATTUVERSE_MISSIONS.find((m) => m.mission_id === id);
}

export function refreshMissionAvailability(store: MissionStore): void {
  for (const m of NATTUVERSE_MISSIONS) {
    const st = store.states[m.mission_id];
    if (!st || st.status !== 'LOCKED') continue;
    const ready = m.prerequisites.every((pid) => store.states[pid]?.status === 'COMPLETED');
    if (ready) st.status = 'AVAILABLE';
  }
}

export function acceptMission(store: MissionStore, missionId: string): boolean {
  const def = getMissionById(missionId);
  const st = store.states[missionId];
  if (!def || !st) return false;
  const canStart = st.status === 'AVAILABLE' || st.status === 'OFFERED' || st.status === 'ABANDONED' || st.status === 'FAILED' || (st.status === 'COMPLETED' && def.can_replay);
  if (!canStart) return false;

  // Safely pause/abandon any other active mission
  if (store.activeMissionId && store.activeMissionId !== missionId) {
    const prev = store.states[store.activeMissionId];
    if (prev && prev.status === 'ACTIVE') prev.status = 'ABANDONED';
  }
  st.status = 'ACTIVE';
  st.completedObjectiveIds = [];
  st.activeObjectiveIndex = 0;
  store.activeMissionId = missionId;
  return true;
}

export function abandonActiveMission(store: MissionStore): boolean {
  if (!store.activeMissionId) return false;
  const st = store.states[store.activeMissionId];
  if (st && st.status === 'ACTIVE') st.status = 'ABANDONED';
  store.activeMissionId = null;
  return true;
}

export interface MissionTickResult {
  objectiveCompletedLabel?: string;
  missionCompleted?: MissionDefinition;
  creditsAwarded: number;
}

/** Evaluates player position against active mission's current objective. Grants rewards strictly ONCE. */
export function tickActiveMission(store: MissionStore, playerX: number, playerZ: number): MissionTickResult {
  if (!store.activeMissionId) return { creditsAwarded: 0 };
  const def = getMissionById(store.activeMissionId);
  const st = store.states[store.activeMissionId];
  if (!def || !st || st.status !== 'ACTIVE') return { creditsAwarded: 0 };

  const curObj = def.objectives[st.activeObjectiveIndex];
  if (!curObj) return { creditsAwarded: 0 };

  const dist = Math.hypot(playerX - curObj.targetX, playerZ - curObj.targetZ);
  if (dist > curObj.radiusM) return { creditsAwarded: 0 };

  if (!st.completedObjectiveIds.includes(curObj.id)) {
    st.completedObjectiveIds.push(curObj.id);
  }
  st.activeObjectiveIndex += 1;

  const allDone = def.objectives.every((o) => !o.required || st.completedObjectiveIds.includes(o.id));
  if (allDone) {
    st.status = 'COMPLETED';
    store.activeMissionId = null;
    let creditsAwarded = 0;
    // Idempotent reward transaction check — NEVER grants duplicate credits
    if (!store.claimedRewardTxnIds.includes(def.reward_txn_id)) {
      store.claimedRewardTxnIds.push(def.reward_txn_id);
      creditsAwarded = def.rewards.credits;
    }
    refreshMissionAvailability(store);
    return {
      objectiveCompletedLabel: curObj.label,
      missionCompleted: def,
      creditsAwarded,
    };
  }

  return { objectiveCompletedLabel: curObj.label, creditsAwarded: 0 };
}
