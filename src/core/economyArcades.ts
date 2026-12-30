import { FACT_FLUENCY_DAILY_TOKEN_CAP } from '../subjects/math/factFluencyEngine';
import { LOGIC_DAILY_TOKEN_CAP } from '../subjects/logic/logicTypes';
import {
  EXPLORE_DAILY_REPLAY_CAP,
  EXPLORE_FIRST_CLEAR_TOKENS,
  EXPLORE_REPLAY_TOKENS,
} from '../subjects/explore/exploreTypes';
import {
  calculateSpellOffTokens,
  SPELL_OFF_DAILY_TOKEN_CAP,
} from '../subjects/english/spellingTypes';
import { getBaselineTierForSubject } from './weeklySchedule';
import type { DifficultyTier, PlayerState, SubjectId } from './types';

export {
  EXPLORE_DAILY_REPLAY_CAP,
  EXPLORE_FIRST_CLEAR_TOKENS,
  EXPLORE_REPLAY_TOKENS,
  LOGIC_DAILY_TOKEN_CAP,
  SPELL_OFF_DAILY_TOKEN_CAP,
};

export const BLITZ_DAILY_TOKEN_CAP = 120;
export const ARCADE_DAILY_TOKEN_CAP = 150;
export const BELOW_GRADE_1_MULTIPLIER = 0.3;
export const BELOW_GRADE_DAILY_TOKEN_CAP = 25;
export const MATH_REPLAY_MULTIPLIER = 0.2;
export const MATH_REPLAY_DAILY_TOKEN_CAP = 30;
export const TEST_OUT_PASS_TOKENS = 20;
export const TEST_OUT_MAX_ATTEMPTS_PER_DAY = 2;
export const MATH_FLUENCY_DAILY_CAP = FACT_FLUENCY_DAILY_TOKEN_CAP;

export function getTodayBelowGradeTokensEarned(state: PlayerState, todayKey: string): number {
  return state.belowGradeDailyTokens?.dateKey === todayKey
    ? state.belowGradeDailyTokens.earned
    : 0;
}

export function getTodayMathReplayTokensEarned(state: PlayerState, todayKey: string): number {
  return state.mathReplayDailyTokens?.dateKey === todayKey
    ? state.mathReplayDailyTokens.earned
    : 0;
}

export function recordBelowGradeTokens(
  state: PlayerState,
  tokens: number,
  todayKey: string,
): PlayerState {
  if (tokens <= 0) return state;
  const prev = getTodayBelowGradeTokensEarned(state, todayKey);
  return {
    ...state,
    belowGradeDailyTokens: {
      dateKey: todayKey,
      earned: prev + Math.floor(tokens),
    },
  };
}

export function recordMathReplayTokens(
  state: PlayerState,
  tokens: number,
  todayKey: string,
): PlayerState {
  if (tokens <= 0) return state;
  const prev = getTodayMathReplayTokensEarned(state, todayKey);
  return {
    ...state,
    mathReplayDailyTokens: {
      dateKey: todayKey,
      earned: prev + Math.floor(tokens),
    },
  };
}

export function getTodayTestOutAttempts(
  state: PlayerState,
  questSetId: string,
  todayKey: string,
): number {
  if (state.testOutDailyAttempts?.dateKey !== todayKey) return 0;
  return state.testOutDailyAttempts.counts[questSetId] ?? 0;
}

export function recordTestOutAttempt(
  state: PlayerState,
  questSetId: string,
  todayKey: string,
): PlayerState {
  const prevCounts =
    state.testOutDailyAttempts?.dateKey === todayKey ? state.testOutDailyAttempts.counts : {};
  return {
    ...state,
    testOutDailyAttempts: {
      dateKey: todayKey,
      counts: {
        ...prevCounts,
        [questSetId]: (prevCounts[questSetId] ?? 0) + 1,
      },
    },
  };
}

/**
 * Evaluates grade-scaled reward cap for Arcade sessions.
 * Playing at or above baseline grade earns 100%; 1 grade below earns 30% capped by BELOW_GRADE_DAILY_TOKEN_CAP;
 * 2+ grades below earns 0 Tokens (pure fun practice mode).
 */
function scaleArcadeTokensByGrade(
  state: PlayerState,
  subjectId: SubjectId,
  rawTokens: number,
  todayKey: string,
  playedTier?: DifficultyTier,
): { scaledTokens: number; useBelowGradeBucket: boolean } {
  const safeEarned = Number.isFinite(rawTokens) ? Math.max(0, Math.floor(rawTokens)) : 0;
  if (safeEarned <= 0 || !playedTier) {
    return { scaledTokens: safeEarned, useBelowGradeBucket: false };
  }
  const baseline = getBaselineTierForSubject(state, subjectId);
  const diff = playedTier - baseline;
  if (diff >= 0) {
    return { scaledTokens: safeEarned, useBelowGradeBucket: false };
  }
  if (diff <= -2) {
    return { scaledTokens: 0, useBelowGradeBucket: false };
  }
  const remainingBelow = Math.max(
    0,
    BELOW_GRADE_DAILY_TOKEN_CAP - getTodayBelowGradeTokensEarned(state, todayKey),
  );
  if (remainingBelow <= 0) {
    return { scaledTokens: 0, useBelowGradeBucket: true };
  }
  const reduced = Math.max(1, Math.round(safeEarned * BELOW_GRADE_1_MULTIPLIER));
  return { scaledTokens: Math.min(remainingBelow, reduced), useBelowGradeBucket: true };
}

export function getTodayArcadeTokensEarned(state: PlayerState, todayKey: string): number {
  const blitz = state.blitzDailyTokens?.dateKey === todayKey ? state.blitzDailyTokens.earned : 0;
  const arcade = state.arcadeDailyTokens?.dateKey === todayKey ? state.arcadeDailyTokens.earned : 0;
  return blitz + arcade;
}

export function awardBlitzSessionRewards(
  state: PlayerState,
  subjectId: 'english' | 'math' | 'chinese',
  score: number,
  rawTokensEarned: number,
  todayKey: string,
  playedTier?: DifficultyTier,
): { state: PlayerState; tokensAwarded: number; remainingDailyCap: number } {
  const prevDaily =
    state.blitzDailyTokens?.dateKey === todayKey ? state.blitzDailyTokens.earned : 0;
  const remainingBlitz = Math.max(0, BLITZ_DAILY_TOKEN_CAP - prevDaily);
  const remainingArcade = Math.max(
    0,
    ARCADE_DAILY_TOKEN_CAP - getTodayArcadeTokensEarned(state, todayKey),
  );
  const remainingBefore = Math.min(remainingBlitz, remainingArcade);
  const { scaledTokens, useBelowGradeBucket } = scaleArcadeTokensByGrade(
    state,
    subjectId,
    rawTokensEarned,
    todayKey,
    playedTier,
  );
  const safeScore = Number.isFinite(score) ? Math.max(0, Math.floor(score)) : 0;
  const tokensAwarded = Math.min(remainingBefore, scaledTokens);
  const prevBest = state.blitzHighScores?.[subjectId] ?? 0;

  let nextState: PlayerState = {
    ...state,
    tokens: state.tokens + tokensAwarded,
    blitzHighScores: {
      ...state.blitzHighScores,
      [subjectId]: Math.max(prevBest, safeScore),
    },
    blitzDailyTokens: {
      dateKey: todayKey,
      earned: prevDaily + tokensAwarded,
    },
  };
  if (useBelowGradeBucket && tokensAwarded > 0) {
    nextState = recordBelowGradeTokens(nextState, tokensAwarded, todayKey);
  }

  return {
    tokensAwarded,
    remainingDailyCap: Math.max(0, remainingBefore - tokensAwarded),
    state: nextState,
  };
}

type StandardArcadeScoreField =
  | 'cafeHighScores'
  | 'fishingHighScores'
  | 'bossHighScores'
  | 'towerHighScores';

function awardStandardArcadeRewards(
  state: PlayerState,
  scoreField: StandardArcadeScoreField,
  subjectId: 'english' | 'math' | 'chinese',
  score: number,
  rawTokensEarned: number,
  todayKey: string,
  playedTier?: DifficultyTier,
): { state: PlayerState; tokensAwarded: number; remainingDailyCap: number } {
  const earnedSoFar = getTodayArcadeTokensEarned(state, todayKey);
  const remainingBefore = Math.max(0, ARCADE_DAILY_TOKEN_CAP - earnedSoFar);
  const { scaledTokens, useBelowGradeBucket } = scaleArcadeTokensByGrade(
    state,
    subjectId,
    rawTokensEarned,
    todayKey,
    playedTier,
  );
  const safeScore = Number.isFinite(score) ? Math.max(0, Math.floor(score)) : 0;
  const tokensAwarded = Math.min(remainingBefore, scaledTokens);
  const prevScores = state[scoreField] ?? {};
  const prevBest = prevScores[subjectId] ?? 0;
  const prevArcade =
    state.arcadeDailyTokens?.dateKey === todayKey ? state.arcadeDailyTokens.earned : 0;

  let nextState: PlayerState = {
    ...state,
    tokens: state.tokens + tokensAwarded,
    [scoreField]: {
      ...prevScores,
      [subjectId]: Math.max(prevBest, safeScore),
    },
    arcadeDailyTokens: {
      dateKey: todayKey,
      earned: prevArcade + tokensAwarded,
    },
  };
  if (useBelowGradeBucket && tokensAwarded > 0) {
    nextState = recordBelowGradeTokens(nextState, tokensAwarded, todayKey);
  }

  return {
    tokensAwarded,
    remainingDailyCap: Math.max(0, remainingBefore - tokensAwarded),
    state: nextState,
  };
}

export function awardCafeSessionRewards(
  state: PlayerState,
  subjectId: 'english' | 'math' | 'chinese',
  coinsScore: number,
  rawTokensEarned: number,
  todayKey: string,
  playedTier?: DifficultyTier,
): { state: PlayerState; tokensAwarded: number; remainingDailyCap: number } {
  return awardStandardArcadeRewards(
    state,
    'cafeHighScores',
    subjectId,
    coinsScore,
    rawTokensEarned,
    todayKey,
    playedTier,
  );
}

export function awardFishingSessionRewards(
  state: PlayerState,
  subjectId: 'english' | 'math' | 'chinese',
  totalLbs: number,
  rawTokensEarned: number,
  todayKey: string,
  playedTier?: DifficultyTier,
): { state: PlayerState; tokensAwarded: number; remainingDailyCap: number } {
  return awardStandardArcadeRewards(
    state,
    'fishingHighScores',
    subjectId,
    totalLbs,
    rawTokensEarned,
    todayKey,
    playedTier,
  );
}

export function awardBossSessionRewards(
  state: PlayerState,
  subjectId: 'english' | 'math' | 'chinese',
  score: number,
  rawTokensEarned: number,
  todayKey: string,
  playedTier?: DifficultyTier,
): { state: PlayerState; tokensAwarded: number; remainingDailyCap: number } {
  return awardStandardArcadeRewards(
    state,
    'bossHighScores',
    subjectId,
    score,
    rawTokensEarned,
    todayKey,
    playedTier,
  );
}

export function awardTowerSessionRewards(
  state: PlayerState,
  subjectId: 'english' | 'math' | 'chinese',
  score: number,
  rawTokensEarned: number,
  todayKey: string,
  playedTier?: DifficultyTier,
): { state: PlayerState; tokensAwarded: number; remainingDailyCap: number } {
  return awardStandardArcadeRewards(
    state,
    'towerHighScores',
    subjectId,
    score,
    rawTokensEarned,
    todayKey,
    playedTier,
  );
}

export function awardMathFluencyRewards(
  state: PlayerState,
  rawTokensEarned: number,
  todayKey: string,
  updatedMastery: PlayerState['mathFactMastery'],
): { state: PlayerState; tokensAwarded: number; remainingDailyCap: number } {
  const prevEarned =
    state.mathFluencyDailyTokens?.dateKey === todayKey
      ? state.mathFluencyDailyTokens.earned
      : 0;
  const remainingBefore = Math.max(0, MATH_FLUENCY_DAILY_CAP - prevEarned);
  const safeRaw = Number.isFinite(rawTokensEarned) ? Math.max(0, Math.floor(rawTokensEarned)) : 0;
  const tokensAwarded = Math.min(remainingBefore, safeRaw);

  return {
    tokensAwarded,
    remainingDailyCap: Math.max(0, remainingBefore - tokensAwarded),
    state: {
      ...state,
      tokens: state.tokens + tokensAwarded,
      mathFactMastery: updatedMastery,
      mathFluencyDailyTokens: {
        dateKey: todayKey,
        earned: prevEarned + tokensAwarded,
      },
    },
  };
}

export function getTodayLogicTokensEarned(state: PlayerState, todayKey: string): number {
  return state.logicDailyTokens?.dateKey === todayKey ? state.logicDailyTokens.earned : 0;
}

export function awardLogicModuleRewards(
  state: PlayerState,
  moduleId: string,
  correctCount: number,
  totalQuestions: number,
  todayKey: string,
): { state: PlayerState; tokensAwarded: number; remainingDailyCap: number } {
  const safeTotal = Number.isFinite(totalQuestions) ? Math.max(1, Math.floor(totalQuestions)) : 5;
  const safeCorrect = Number.isFinite(correctCount)
    ? Math.max(0, Math.min(safeTotal, Math.floor(correctCount)))
    : 0;

  // Anti-farming: require >= 60% accuracy (e.g. >= 3/5) to earn tokens & mark module completed
  const passed = safeCorrect / safeTotal >= 0.6;
  const rawTokens = passed ? 10 + safeCorrect * 3 + (safeCorrect === safeTotal ? 5 : 0) : 0;

  const prevEarned = getTodayLogicTokensEarned(state, todayKey);
  const remainingBefore = Math.max(0, LOGIC_DAILY_TOKEN_CAP - prevEarned);
  const tokensAwarded = Math.min(remainingBefore, rawTokens);

  const prevCompleted = state.completedLogicModuleIds ?? [];
  const nextCompleted =
    passed && !prevCompleted.includes(moduleId)
      ? [...prevCompleted, moduleId]
      : prevCompleted;

  const prevStats = state.logicStats ?? {};
  const existing = prevStats[moduleId] ?? { runs: 0, totalCorrect: 0, totalQuestions: 0 };
  const nextStats = {
    ...prevStats,
    [moduleId]: {
      runs: existing.runs + 1,
      totalCorrect: existing.totalCorrect + safeCorrect,
      totalQuestions: existing.totalQuestions + safeTotal,
    },
  };

  return {
    tokensAwarded,
    remainingDailyCap: Math.max(0, remainingBefore - tokensAwarded),
    state: {
      ...state,
      tokens: state.tokens + tokensAwarded,
      completedLogicModuleIds: nextCompleted,
      logicStats: nextStats,
      logicDailyTokens: {
        dateKey: todayKey,
        earned: prevEarned + tokensAwarded,
      },
    },
  };
}

export function getTodayExploreTokensEarned(state: PlayerState, todayKey: string): number {
  return state.exploreDailyTokens?.dateKey === todayKey ? state.exploreDailyTokens.earned : 0;
}

/**
 * Awards Explore Lab unit completion tokens with Plan A anti-farming:
 * - First clear of a unit grants full EXPLORE_FIRST_CLEAR_TOKENS (35) regardless of daily replay cap.
 * - Replays of an already-completed unit grant up to EXPLORE_REPLAY_TOKENS (15), bounded by
 *   EXPLORE_DAILY_REPLAY_CAP (60) per day so same-day farming cannot break token economy.
 * - Requires >= 50% first-try or mastery completion (passed = safeCorrect / safeTotal >= 0.5).
 */
export function awardExploreUnitRewards(
  state: PlayerState,
  unitId: string,
  correctCount: number,
  totalQuestions: number,
  todayKey: string,
): {
  state: PlayerState;
  tokensAwarded: number;
  isFirstClear: boolean;
  remainingDailyReplayCap: number;
} {
  const safeTotal = Number.isFinite(totalQuestions) ? Math.max(1, Math.floor(totalQuestions)) : 6;
  const safeCorrect = Number.isFinite(correctCount)
    ? Math.max(0, Math.min(safeTotal, Math.floor(correctCount)))
    : 0;

  const passed = safeCorrect / safeTotal >= 0.5;
  const prevCompleted = state.completedExploreUnitIds ?? [];
  const isFirstClear = passed && !prevCompleted.includes(unitId);

  const prevReplayEarned = getTodayExploreTokensEarned(state, todayKey);
  const remainingBefore = Math.max(0, EXPLORE_DAILY_REPLAY_CAP - prevReplayEarned);

  let tokensAwarded = 0;
  let nextReplayEarned = prevReplayEarned;

  if (passed) {
    if (isFirstClear) {
      tokensAwarded = EXPLORE_FIRST_CLEAR_TOKENS;
    } else {
      tokensAwarded = Math.min(remainingBefore, EXPLORE_REPLAY_TOKENS);
      nextReplayEarned = prevReplayEarned + tokensAwarded;
    }
  }

  const nextCompleted = isFirstClear ? [...prevCompleted, unitId] : prevCompleted;

  return {
    tokensAwarded,
    isFirstClear,
    remainingDailyReplayCap: Math.max(0, EXPLORE_DAILY_REPLAY_CAP - nextReplayEarned),
    state: {
      ...state,
      tokens: state.tokens + tokensAwarded,
      completedExploreUnitIds: nextCompleted,
      exploreDailyTokens: {
        dateKey: todayKey,
        earned: nextReplayEarned,
      },
    },
  };
}

export function getTodaySpellOffTokensEarned(state: PlayerState, todayKey: string): number {
  return state.spellOffDailyTokens?.dateKey === todayKey ? state.spellOffDailyTokens.earned : 0;
}

/**
 * Awards 90-second Spell-Off lightning rewards with strict daily cap (60 tokens/day)
 * and updates personal best score (`bestSpellOffScore`).
 */
export function awardSpellOffRewards(
  state: PlayerState,
  correctCount: number,
  bestStreak: number,
  todayKey: string,
): {
  state: PlayerState;
  tokensAwarded: number;
  remainingDailyCap: number;
  isNewBest: boolean;
} {
  const safeCorrect = Number.isFinite(correctCount) ? Math.max(0, Math.floor(correctCount)) : 0;
  const safeStreak = Number.isFinite(bestStreak) ? Math.max(0, Math.floor(bestStreak)) : 0;

  const prevEarned = getTodaySpellOffTokensEarned(state, todayKey);
  const remainingBefore = Math.max(0, SPELL_OFF_DAILY_TOKEN_CAP - prevEarned);
  const rawTokens = calculateSpellOffTokens(safeCorrect, safeStreak);
  const tokensAwarded = Math.min(remainingBefore, rawTokens);

  const prevBest = state.bestSpellOffScore ?? 0;
  const isNewBest = safeCorrect > prevBest;
  const nextBest = Math.max(prevBest, safeCorrect);

  return {
    tokensAwarded,
    remainingDailyCap: Math.max(0, remainingBefore - tokensAwarded),
    isNewBest,
    state: {
      ...state,
      tokens: state.tokens + tokensAwarded,
      bestSpellOffScore: nextBest,
      spellOffDailyTokens: {
        dateKey: todayKey,
        earned: prevEarned + tokensAwarded,
      },
    },
  };
}
