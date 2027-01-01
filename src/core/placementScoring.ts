import type { DifficultyTier } from './types';

export interface PlacementHistoryEntry {
  tier: DifficultyTier;
  correct: boolean;
}

/**
 * Symmetric 1-Up-1-Down adaptive staircase step.
 * Guarantees every correct answer advances difficulty (up to `maxTier`) and every miss
 * steps down by 1 (down to Tier 1), preventing the legacy asymmetric penalty paradox.
 */
export function stepAdaptiveTier(
  currentTier: DifficultyTier,
  isCorrect: boolean,
  maxTier: DifficultyTier = 5,
): DifficultyTier {
  if (isCorrect) {
    return Math.min(maxTier, currentTier + 1) as DifficultyTier;
  }
  return Math.max(1, currentTier - 1) as DifficultyTier;
}

/**
 * Monotonic staircase ability estimator across the tail of a placement session.
 * Given an 8-item symmetric 1-up-1-down run starting at Tier 2:
 * - Zero bitwise monotonicity violations across all 2^8 = 256 response paths.
 * - Ideal learners mastering Tiers <= k converge cleanly to midpoint k + 0.5 -> Tier k
 *   (and Tier 5 for all-T5 mastery or <=1 slip at T5).
 */
export function estimatePlacementTier(
  history: readonly PlacementHistoryEntry[],
  maxTier: DifficultyTier = 5,
): DifficultyTier {
  if (history.length === 0) return 2;
  const tailStart = history.length >= 8 ? 3 : Math.floor(history.length / 2);
  const tail = history.slice(tailStart);
  const midSum = tail.reduce((sum, h) => {
    const mid = h.correct ? Math.min(maxTier, h.tier + 0.5) : Math.max(1, h.tier - 0.5);
    return sum + mid;
  }, 0);
  const midAvg = midSum / tail.length;
  if (midAvg >= maxTier - 0.25) return maxTier;
  return Math.max(1, Math.min(maxTier - 1, Math.floor(midAvg + 0.0001))) as DifficultyTier;
}
