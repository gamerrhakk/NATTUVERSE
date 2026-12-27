// Pure NPC Attitude & Reaction State Machine + Safe Decision Rules (zero DOM dependencies)

export type NPCMood = 'CALM' | 'CURIOUS' | 'CAUTION' | 'ANNOYED' | 'HAPPY';

export type NPCWorldEvent =
  | { type: 'PLAYER_APPROACH'; distance: number; speedMps: number }
  | { type: 'HORN'; intensity: 'brief' | 'repeated'; distance: number }
  | { type: 'NEAR_MISS'; distance: number }
  | { type: 'RAIN_STARTED'; intensity: number }
  | { type: 'DELIVERY_COMPLETE' };

export interface NPCTraits {
  patience: number; // 0..1
  friendliness: number; // 0..1
  caution: number; // 0..1
}

export interface NPCReactionResult {
  action: 'glance' | 'step_aside' | 'polite_request' | 'seek_shelter' | 'thank_player' | 'continue';
  mood: NPCMood;
  messageEn?: string;
  messageMl?: string;
  cooldownSec: number;
}

export function resolveNPCReaction(event: NPCWorldEvent, traits: NPCTraits): NPCReactionResult {
  switch (event.type) {
    case 'NEAR_MISS':
      return {
        action: 'step_aside',
        mood: 'CAUTION',
        messageEn: 'Please drive carefully near the footpath.',
        messageMl: 'ദയവായി പതുക്കെ വണ്ടി ഓടിക്കുക.',
        cooldownSec: 4.5,
      };
    case 'RAIN_STARTED':
      if (event.intensity > 0.32) {
        return {
          action: 'seek_shelter',
          mood: 'CALM',
          messageEn: 'Monsoon shower rolling in — opening umbrellas.',
          messageMl: 'മഴ തുടങ്ങി — കുട നിവർത്താം.',
          cooldownSec: 6.0,
        };
      }
      return { action: 'continue', mood: 'CALM', cooldownSec: 2.0 };
    case 'HORN':
      if (event.distance > 20) return { action: 'continue', mood: 'CALM', cooldownSec: 1.0 };
      if (event.intensity === 'repeated' && traits.patience < 0.55) {
        return {
          action: 'polite_request',
          mood: 'ANNOYED',
          messageEn: 'Easy on the horn, road is clearing.',
          messageMl: 'ഹോൺ കുറയ്ക്കൂ, വഴി തുറക്കാം.',
          cooldownSec: 5.0,
        };
      }
      return {
        action: 'glance',
        mood: traits.friendliness > 0.6 ? 'CURIOUS' : 'CALM',
        cooldownSec: 2.0,
      };
    case 'PLAYER_APPROACH':
      if (event.speedMps > 6 && event.distance < 6.5) {
        return {
          action: 'step_aside',
          mood: 'CAUTION',
          cooldownSec: 2.5,
        };
      }
      if (event.distance < 7.5 && traits.friendliness > 0.45) {
        return {
          action: 'glance',
          mood: 'CURIOUS',
          cooldownSec: 3.0,
        };
      }
      return { action: 'continue', mood: 'CALM', cooldownSec: 1.5 };
    case 'DELIVERY_COMPLETE':
      return {
        action: 'thank_player',
        mood: 'HAPPY',
        messageEn: 'Thank you for the safe delivery!',
        messageMl: 'വളരെ നന്ദി, സുരക്ഷിതമായി എത്തിച്ചതിന്!',
        cooldownSec: 6.0,
      };
  }
}

export function decayAttitude(attitude: number, dtSeconds: number, halfLifeSeconds = 18): number {
  const clamped = Math.max(-1, Math.min(1, attitude));
  const decay = Math.exp((-Math.LN2 * Math.max(0, dtSeconds)) / Math.max(1, halfLifeSeconds));
  const next = clamped * decay;
  return Math.abs(next) < 0.005 ? 0 : next;
}
