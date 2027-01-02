import { getTrickyWords } from './mastery';
import type { PlayerState } from './types';

export type MixedWarmupMode = 'daily-warmup' | 'mistake-clinic';

/**
 * Zero-catalog check indicating whether the player has ANY tricky words or weak math facts
 * that require loading `mixedWarmupEngine.countClinicPatients` for an exact badge count.
 */
export function hasRawClinicCandidates(player: PlayerState): boolean {
  if (getTrickyWords(player.wordMastery).length > 0) return true;
  if ((player.weeklyMistakeEvents?.length ?? 0) > 0) return true;
  const facts = player.mathFactMastery;
  if (facts && typeof facts === 'object') {
    for (const entry of Object.values(facts)) {
      if (entry && entry.attempts > 0 && entry.correct < entry.attempts) {
        return true;
      }
    }
  }
  return false;
}
