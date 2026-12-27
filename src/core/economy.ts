import {
  COLLECTIBLES,
  getCollectibleById,
  getCollectiblesByPack,
  getPackById,
  RARITY_CONFIGS,
  RARITY_ORDER,
  STARTER_COLLECTIBLE_ID,
} from './packs';
import { getMasteryKey, isItemDueForReview, recordWordOutcome } from './mastery';
import {
  FACT_FLUENCY_DAILY_TOKEN_CAP,
  getFactHeatmapKey,
  recordFactAttempt,
} from '../subjects/math/factFluencyEngine';
import { LOGIC_DAILY_TOKEN_CAP } from '../subjects/logic/logicTypes';
import {
  EXPLORE_DAILY_REPLAY_CAP,
  EXPLORE_FIRST_CLEAR_TOKENS,
  EXPLORE_REPLAY_TOKENS,
} from '../subjects/explore/exploreTypes';
import {
  ADVENTURE_EXCLUSIVE_DECOR_IDS,
  CRITTER_ROOM_MAX_DECOR,
  CRITTER_ROOM_THEMES,
  VALID_CRITTER_ROOM_THEME_IDS,
  VALID_ROOM_DECOR_IDS,
} from './roomCatalog';
import {
  calculateSpellOffTokens,
  SPELL_OFF_DAILY_TOKEN_CAP,
} from '../subjects/english/spellingTypes';
import type {
  Collectible,
  CritterRoomLayout,
  CritterRoomState,
  CritterRoomThemeId,
  CustomSpellingSetRecord,
  DifficultyTier,
  PackId,
  PlayerState,
  Rarity,
  SubjectId,
} from './types';

export {
  CRITTER_ROOM_MAX_DECOR,
  EXPLORE_DAILY_REPLAY_CAP,
  EXPLORE_FIRST_CLEAR_TOKENS,
  EXPLORE_REPLAY_TOKENS,
  LOGIC_DAILY_TOKEN_CAP,
  SPELL_OFF_DAILY_TOKEN_CAP,
};
export const STARTER_TOKENS = 25;
export const PLACEMENT_BONUS_TOKENS = 50;
export const CHAPTER_SERIES_CHEST_BONUS = 40;
export const EN_CHAPTER_SERIES_CHEST_BONUS = 40;
export const SHINY_CRAFT_COPIES_REQUIRED = 3;
export const FUSE_COPIES_REQUIRED = 5;
export const MAX_FAVORITE_COLLECTIBLES = 6;
export const CRITTER_ROOM_SLOT_COUNT = 8;
export const DAILY_TRI_SUBJECT_BONUS = 30;
export const DAILY_MIXED_WARMUP_BONUS = 25;
export const CLINIC_DAILY_TOKEN_CAP = 30;
export const BLITZ_DAILY_TOKEN_CAP = 120;
export const ARCADE_DAILY_TOKEN_CAP = 150;
export const STATIC_REVIEW_MULTIPLIER = 0.5;
export const MATH_FULL_REWARD_RUNS_PER_DAY = 2;
export const MATH_DIMINISHED_MULTIPLIER = 0.3;
const MAX_COMBO_BONUS = 5;

export const STAR_DUST_MELT_VALUE: Record<Rarity, number> = {
  common: 1,
  uncommon: 2,
  rare: 5,
  epic: 12,
  legendary: 25,
  chroma: 60,
};

export const STAR_DUST_WISH_COST: Record<Rarity, number> = {
  common: 10,
  uncommon: 15,
  rare: 25,
  epic: 50,
  legendary: 95,
  chroma: 180,
};

export const FUSE_NEXT_RARITY: Partial<Record<Rarity, Rarity>> = {
  common: 'uncommon',
  uncommon: 'rare',
  rare: 'epic',
  epic: 'legendary',
};

export function createInitialPlayerState(displayName = 'Player'): PlayerState {
  return {
    version: 1,
    displayName: displayName.trim() || 'Player',
    tokens: STARTER_TOKENS,
    starDust: 0,
    activeSubjectId: 'english',
    activeTier: 2,
    subjectTiers: { english: 2, math: 2, chinese: 2 },
    placementCompleted: false,
    subjectPlacementCompleted: { english: false, math: false, chinese: false },
    equippedCollectibleId: STARTER_COLLECTIBLE_ID,
    vault: {
      [STARTER_COLLECTIBLE_ID]: 1,
    },
    shinyVault: {},
    favoriteCollectibleIds: [STARTER_COLLECTIBLE_ID],
    wordMastery: {},
    completedQuestSetIds: [],
    runHistory: [],
    writingLog: [],
    customWordSets: [],
    subjectBossRematchDate: {},
    streakDays: 0,
    blitzHighScores: {},
    showZhuyin: false,
    muted: false,
  };
}

export function calculateQuestionTokens(baseTokens: number, comboCount: number): number {
  const safeBase = Math.max(1, Math.floor(baseTokens));
  const bonus = Math.min(MAX_COMBO_BONUS, Math.max(0, Math.floor(comboCount)));
  return safeBase + bonus;
}

export function calculateForgeChestTokens(passedChecks: number, totalChecks: number): number {
  if (totalChecks <= 0 || passedChecks <= 0) return 0;
  if (passedChecks >= totalChecks) return 25;
  const ratio = passedChecks / totalChecks;
  if (ratio >= 0.75) return 15;
  return 8;
}

function drawRarity(roll: number): Rarity {
  const totalWeight = RARITY_ORDER.reduce((sum, r) => sum + RARITY_CONFIGS[r].weight, 0);
  const clamped = Math.min(0.999999, Math.max(0, roll));
  let cursor = clamped * totalWeight;

  for (const rarity of RARITY_ORDER) {
    cursor -= RARITY_CONFIGS[rarity].weight;
    if (cursor < 0) return rarity;
  }
  return 'common';
}

export type OpenPackResult =
  | {
      ok: true;
      state: PlayerState;
      collectible: Collectible;
      isNew: boolean;
      newCount: number;
    }
  | {
      ok: false;
      reason: 'unknown_pack' | 'insufficient_tokens' | 'empty_pack';
    };

export function openMysteryPack(
  state: PlayerState,
  packId: PackId,
  rng: () => number = Math.random,
): OpenPackResult {
  const pack = getPackById(packId);
  if (!pack) {
    return { ok: false, reason: 'unknown_pack' };
  }
  if (state.tokens < pack.cost) {
    return { ok: false, reason: 'insufficient_tokens' };
  }

  const pool = getCollectiblesByPack(packId);
  if (pool.length === 0) {
    return { ok: false, reason: 'empty_pack' };
  }

  const isFirstPull = Object.keys(state.vault).length <= 1;
  const rarity = drawRarity(rng());
  const byRarity = pool.filter((item) => item.rarity === rarity);
  const unownedByRarity = byRarity.filter((item) => (state.vault[item.id] ?? 0) === 0);
  const unownedInPack = pool.filter((item) => (state.vault[item.id] ?? 0) === 0);

  const pickPool = isFirstPull
    ? unownedByRarity.length > 0
      ? unownedByRarity
      : unownedInPack.length > 0
        ? unownedInPack
        : pool
    : byRarity.length > 0
      ? byRarity
      : pool;
  const pickIdx = Math.min(
    pickPool.length - 1,
    Math.floor(Math.max(0, Math.min(0.999999, rng())) * pickPool.length),
  );
  const collectible = pickPool[pickIdx];

  const prevCount = state.vault[collectible.id] ?? 0;
  const newCount = prevCount + 1;

  return {
    ok: true,
    collectible,
    isNew: prevCount === 0,
    newCount,
    state: {
      ...state,
      tokens: state.tokens - pack.cost,
      vault: {
        ...state.vault,
        [collectible.id]: newCount,
      },
    },
  };
}

export type SellDuplicateResult =
  | { ok: true; state: PlayerState; tokensRefunded: number }
  | { ok: false; reason: 'not_found' | 'cannot_sell_last_copy' };

export function sellDuplicateCollectible(
  state: PlayerState,
  collectibleId: string,
): SellDuplicateResult {
  const collectible = getCollectibleById(collectibleId);
  if (!collectible) {
    return { ok: false, reason: 'not_found' };
  }

  const count = state.vault[collectibleId] ?? 0;
  if (count <= 1) {
    return { ok: false, reason: 'cannot_sell_last_copy' };
  }

  const tokensRefunded = RARITY_CONFIGS[collectible.rarity].resaleTokens;
  return {
    ok: true,
    tokensRefunded,
    state: {
      ...state,
      tokens: state.tokens + tokensRefunded,
      vault: {
        ...state.vault,
        [collectibleId]: count - 1,
      },
    },
  };
}

export type CraftShinyResult =
  | { ok: true; state: PlayerState; collectible: Collectible }
  | { ok: false; reason: 'not_found' | 'already_shiny' | 'insufficient_copies' };

/**
 * 3-to-1 Shiny Foil crafting: requires at least 3 copies in Vault,
 * consumes 2 extra copies (leaving >= 1 copy so ownership/avatar stays intact)
 * and permanently unlocks the Shiny Foil version.
 */
export function craftShinyCollectible(
  state: PlayerState,
  collectibleId: string,
): CraftShinyResult {
  const collectible = getCollectibleById(collectibleId);
  if (!collectible) {
    return { ok: false, reason: 'not_found' };
  }
  if (state.shinyVault?.[collectibleId]) {
    return { ok: false, reason: 'already_shiny' };
  }
  const count = state.vault[collectibleId] ?? 0;
  if (count < SHINY_CRAFT_COPIES_REQUIRED) {
    return { ok: false, reason: 'insufficient_copies' };
  }

  return {
    ok: true,
    collectible,
    state: {
      ...state,
      vault: {
        ...state.vault,
        [collectibleId]: count - (SHINY_CRAFT_COPIES_REQUIRED - 1),
      },
      shinyVault: {
        ...state.shinyVault,
        [collectibleId]: true,
      },
    },
  };
}

export function equipCollectibleAvatar(
  state: PlayerState,
  collectibleId: string,
): PlayerState {
  if ((state.vault[collectibleId] ?? 0) < 1) {
    return state;
  }
  return {
    ...state,
    equippedCollectibleId: collectibleId,
  };
}

function getPreviousDateKey(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return '';
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  dt.setDate(dt.getDate() - 1);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function recordDailySubjectCompletion(
  state: PlayerState,
  subjectId: 'english' | 'math' | 'chinese',
  todayKey: string,
): PlayerState {
  const prevDaily = state.dailyQuest?.dateKey === todayKey
    ? state.dailyQuest
    : { dateKey: todayKey, completedSubjects: [], rewardClaimed: false };

  const completedSubjects = prevDaily.completedSubjects.includes(subjectId)
    ? prevDaily.completedSubjects
    : [...prevDaily.completedSubjects, subjectId];

  let nextStreak = state.streakDays ?? 0;
  if (state.lastActiveDate !== todayKey) {
    const yesterday = getPreviousDateKey(todayKey);
    nextStreak = state.lastActiveDate === yesterday ? nextStreak + 1 : 1;
  }

  return {
    ...state,
    dailyQuest: {
      ...prevDaily,
      completedSubjects,
    },
    streakDays: nextStreak,
    lastActiveDate: todayKey,
  };
}

export function claimDailyTriSubjectReward(
  state: PlayerState,
  todayKey: string,
): { ok: true; state: PlayerState; bonusTokens: number } | { ok: false; reason: 'incomplete' | 'already_claimed' } {
  const daily = state.dailyQuest;
  if (!daily || daily.dateKey !== todayKey) {
    return { ok: false, reason: 'incomplete' };
  }
  if (daily.rewardClaimed) {
    return { ok: false, reason: 'already_claimed' };
  }
  const hasAllThree =
    daily.completedSubjects.includes('english') &&
    daily.completedSubjects.includes('math') &&
    daily.completedSubjects.includes('chinese');
  if (!hasAllThree) {
    return { ok: false, reason: 'incomplete' };
  }

  const streakBonus = Math.min(15, Math.max(0, ((state.streakDays ?? 1) - 1) * 3));
  const bonusTokens = DAILY_TRI_SUBJECT_BONUS + streakBonus;

  return {
    ok: true,
    bonusTokens,
    state: {
      ...state,
      tokens: state.tokens + bonusTokens,
      dailyQuest: {
        ...daily,
        rewardClaimed: true,
      },
    },
  };
}

export function awardBlitzSessionRewards(
  state: PlayerState,
  subjectId: 'english' | 'math' | 'chinese',
  score: number,
  rawTokensEarned: number,
  todayKey: string,
): { state: PlayerState; tokensAwarded: number; remainingDailyCap: number } {
  const prevDaily =
    state.blitzDailyTokens?.dateKey === todayKey ? state.blitzDailyTokens.earned : 0;
  const remainingBlitz = Math.max(0, BLITZ_DAILY_TOKEN_CAP - prevDaily);
  const remainingArcade = Math.max(
    0,
    ARCADE_DAILY_TOKEN_CAP - getTodayArcadeTokensEarned(state, todayKey),
  );
  const remainingBefore = Math.min(remainingBlitz, remainingArcade);
  const safeEarned = Number.isFinite(rawTokensEarned)
    ? Math.max(0, Math.floor(rawTokensEarned))
    : 0;
  const safeScore = Number.isFinite(score) ? Math.max(0, Math.floor(score)) : 0;
  const tokensAwarded = Math.min(remainingBefore, safeEarned);
  const prevBest = state.blitzHighScores?.[subjectId] ?? 0;

  return {
    tokensAwarded,
    remainingDailyCap: Math.max(0, remainingBefore - tokensAwarded),
    state: {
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
    },
  };
}

export function getTodayArcadeTokensEarned(state: PlayerState, todayKey: string): number {
  const blitz = state.blitzDailyTokens?.dateKey === todayKey ? state.blitzDailyTokens.earned : 0;
  const arcade = state.arcadeDailyTokens?.dateKey === todayKey ? state.arcadeDailyTokens.earned : 0;
  return blitz + arcade;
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
): { state: PlayerState; tokensAwarded: number; remainingDailyCap: number } {
  const earnedSoFar = getTodayArcadeTokensEarned(state, todayKey);
  const remainingBefore = Math.max(0, ARCADE_DAILY_TOKEN_CAP - earnedSoFar);
  const safeEarned = Number.isFinite(rawTokensEarned)
    ? Math.max(0, Math.floor(rawTokensEarned))
    : 0;
  const safeScore = Number.isFinite(score) ? Math.max(0, Math.floor(score)) : 0;
  const tokensAwarded = Math.min(remainingBefore, safeEarned);
  const prevScores = state[scoreField] ?? {};
  const prevBest = prevScores[subjectId] ?? 0;
  const prevArcade =
    state.arcadeDailyTokens?.dateKey === todayKey ? state.arcadeDailyTokens.earned : 0;

  return {
    tokensAwarded,
    remainingDailyCap: Math.max(0, remainingBefore - tokensAwarded),
    state: {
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
    },
  };
}

export function awardCafeSessionRewards(
  state: PlayerState,
  subjectId: 'english' | 'math' | 'chinese',
  coinsScore: number,
  rawTokensEarned: number,
  todayKey: string,
): { state: PlayerState; tokensAwarded: number; remainingDailyCap: number } {
  return awardStandardArcadeRewards(
    state,
    'cafeHighScores',
    subjectId,
    coinsScore,
    rawTokensEarned,
    todayKey,
  );
}

export function awardFishingSessionRewards(
  state: PlayerState,
  subjectId: 'english' | 'math' | 'chinese',
  totalLbs: number,
  rawTokensEarned: number,
  todayKey: string,
): { state: PlayerState; tokensAwarded: number; remainingDailyCap: number } {
  return awardStandardArcadeRewards(
    state,
    'fishingHighScores',
    subjectId,
    totalLbs,
    rawTokensEarned,
    todayKey,
  );
}

export function awardBossSessionRewards(
  state: PlayerState,
  subjectId: 'english' | 'math' | 'chinese',
  score: number,
  rawTokensEarned: number,
  todayKey: string,
): { state: PlayerState; tokensAwarded: number; remainingDailyCap: number } {
  return awardStandardArcadeRewards(
    state,
    'bossHighScores',
    subjectId,
    score,
    rawTokensEarned,
    todayKey,
  );
}

export function awardTowerSessionRewards(
  state: PlayerState,
  subjectId: 'english' | 'math' | 'chinese',
  score: number,
  rawTokensEarned: number,
  todayKey: string,
): { state: PlayerState; tokensAwarded: number; remainingDailyCap: number } {
  return awardStandardArcadeRewards(
    state,
    'towerHighScores',
    subjectId,
    score,
    rawTokensEarned,
    todayKey,
  );
}

export const MATH_FLUENCY_DAILY_CAP = FACT_FLUENCY_DAILY_TOKEN_CAP;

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

export function saveCustomSpellingSet(
  state: PlayerState,
  record: CustomSpellingSetRecord,
): PlayerState {
  const prev = state.customSpellingSets ?? [];
  const filtered = prev.filter((item) => item.id !== record.id);
  return {
    ...state,
    customSpellingSets: [record, ...filtered].slice(0, 24),
  };
}

export function deleteCustomSpellingSet(state: PlayerState, setId: string): PlayerState {
  const prev = state.customSpellingSets ?? [];
  return {
    ...state,
    customSpellingSets: prev.filter((item) => item.id !== setId),
  };
}

export interface MixedWarmupOutcomeInput {
  correct: boolean;
  masteryRef?:
    | { kind: 'word'; word: string; subjectId: SubjectId; tier: DifficultyTier }
    | { kind: 'math-fact'; a: number; b: number };
}

export function getTodayClinicTokensEarned(state: PlayerState, todayKey: string): number {
  return state.clinicDailyTokens?.dateKey === todayKey ? state.clinicDailyTokens.earned : 0;
}

export function awardMixedWarmupCompletion(
  state: PlayerState,
  mode: 'daily-warmup' | 'mistake-clinic',
  outcomes: readonly MixedWarmupOutcomeInput[],
  todayKey: string,
  nowIso: string = new Date().toISOString(),
): {
  state: PlayerState;
  tokensAwarded: number;
  healedCount: number;
  alreadyClaimedToday: boolean;
  passed: boolean;
} {
  const safeTotal = Math.max(1, outcomes.length);
  const correctCount = outcomes.filter((o) => o.correct).length;

  // Apply mastery healing / SRS updates for every linked word or math fact
  let nextWordMastery = state.wordMastery;
  let nextMathFacts = state.mathFactMastery;
  let healedCount = 0;

  for (const out of outcomes) {
    if (!out.masteryRef) continue;
    if (out.masteryRef.kind === 'word') {
      nextWordMastery = recordWordOutcome(nextWordMastery, {
        word: out.masteryRef.word,
        subjectId: out.masteryRef.subjectId,
        tier: out.masteryRef.tier,
        outcome: out.correct ? 'clean' : 'missed',
        nowIso,
      });
      if (out.correct) healedCount += 1;
    } else if (out.masteryRef.kind === 'math-fact') {
      const key = getFactHeatmapKey(out.masteryRef.a, out.masteryRef.b);
      nextMathFacts = recordFactAttempt(nextMathFacts, key, out.correct, out.correct ? 2600 : 5000);
      if (out.correct) healedCount += 1;
    }
  }

  const passed =
    mode === 'mistake-clinic'
      ? healedCount > 0
      : outcomes.length > 0 && correctCount / safeTotal >= 0.6;

  // Update streak cleanly when completing a daily warmup pass or healing at least 1 mistake
  let nextStreak = state.streakDays ?? 0;
  let nextLastActive = state.lastActiveDate;
  if (passed && state.lastActiveDate !== todayKey) {
    const yesterday = getPreviousDateKey(todayKey);
    nextStreak = state.lastActiveDate === yesterday ? nextStreak + 1 : 1;
    nextLastActive = todayKey;
  }

  if (mode === 'daily-warmup') {
    const alreadyClaimedToday = state.dailyMixedWarmupDate === todayKey;
    const tokensAwarded = passed && !alreadyClaimedToday ? DAILY_MIXED_WARMUP_BONUS : 0;
    return {
      tokensAwarded,
      healedCount,
      alreadyClaimedToday,
      passed,
      state: {
        ...state,
        tokens: state.tokens + tokensAwarded,
        wordMastery: nextWordMastery,
        mathFactMastery: nextMathFacts,
        streakDays: nextStreak,
        lastActiveDate: nextLastActive,
        ...(passed ? { dailyMixedWarmupDate: todayKey } : {}),
      },
    };
  }

  // Mistake Clinic: +3 Tokens per healed mistake, capped at CLINIC_DAILY_TOKEN_CAP/day
  const prevClinicEarned = getTodayClinicTokensEarned(state, todayKey);
  const remainingClinicCap = Math.max(0, CLINIC_DAILY_TOKEN_CAP - prevClinicEarned);
  const rawClinicTokens = healedCount * 3;
  const tokensAwarded = Math.min(remainingClinicCap, rawClinicTokens);

  return {
    tokensAwarded,
    healedCount,
    alreadyClaimedToday: remainingClinicCap === 0 && rawClinicTokens > 0,
    passed,
    state: {
      ...state,
      tokens: state.tokens + tokensAwarded,
      wordMastery: nextWordMastery,
      mathFactMastery: nextMathFacts,
      streakDays: nextStreak,
      lastActiveDate: nextLastActive,
      clinicDailyTokens: {
        dateKey: todayKey,
        earned: prevClinicEarned + tokensAwarded,
      },
    },
  };
}

function normalizeRoomSlots(raw?: readonly (string | null)[]): (string | null)[] {
  return Array.from({ length: CRITTER_ROOM_SLOT_COUNT }, (_, idx) => {
    const val = raw?.[idx];
    return typeof val === 'string' && val.length > 0 ? val : null;
  });
}

function normalizeRoomDecor(raw?: readonly string[]): string[] {
  return Array.from(
    new Set((raw ?? []).filter((id) => VALID_ROOM_DECOR_IDS.has(id))),
  ).slice(0, CRITTER_ROOM_MAX_DECOR);
}

function toStoredRoomLayout(slots: (string | null)[], decorIds: string[]): CritterRoomLayout {
  return {
    slots,
    ...(decorIds.length > 0 ? { decorIds } : {}),
  };
}

/**
 * Returns the normalized 8-slot + decor layout for a specific room theme.
 * Falls back gracefully to legacy top-level slots/decorIds when the theme matches the active room.
 */
export function getCritterRoomLayoutForTheme(
  room: CritterRoomState | undefined,
  themeId: CritterRoomThemeId,
): CritterRoomLayout {
  const perTheme = room?.rooms?.[themeId];
  if (perTheme) {
    return toStoredRoomLayout(
      normalizeRoomSlots(perTheme.slots),
      normalizeRoomDecor(perTheme.decorIds),
    );
  }
  if (room && room.themeId === themeId) {
    return toStoredRoomLayout(
      normalizeRoomSlots(room.slots),
      normalizeRoomDecor(room.decorIds),
    );
  }
  return { slots: Array<string | null>(CRITTER_ROOM_SLOT_COUNT).fill(null) };
}

function cloneSavedRooms(
  room: CritterRoomState | undefined,
): Partial<Record<CritterRoomThemeId, CritterRoomLayout>> {
  const next: Partial<Record<CritterRoomThemeId, CritterRoomLayout>> = {};
  if (room?.rooms) {
    for (const [key, layout] of Object.entries(room.rooms)) {
      if (VALID_CRITTER_ROOM_THEME_IDS.has(key as CritterRoomThemeId) && layout) {
        next[key as CritterRoomThemeId] = toStoredRoomLayout(
          normalizeRoomSlots(layout.slots),
          normalizeRoomDecor(layout.decorIds),
        );
      }
    }
  }
  if (room && !next[room.themeId]) {
    next[room.themeId] = toStoredRoomLayout(
      normalizeRoomSlots(room.slots),
      normalizeRoomDecor(room.decorIds),
    );
  }
  return next;
}

export interface CritterRoomAssignment {
  themeId: CritterRoomThemeId;
  slotIndex: number;
}

/**
 * Maps each placed collectibleId to its single room + slot across all 8 Critter Rooms.
 * Active room is scanned first so any legacy duplicate resolves deterministically.
 */
export function getCritterRoomAssignments(
  room: CritterRoomState | undefined,
): Map<string, CritterRoomAssignment> {
  const map = new Map<string, CritterRoomAssignment>();
  if (!room) return map;

  const activeTheme: CritterRoomThemeId = VALID_CRITTER_ROOM_THEME_IDS.has(room.themeId)
    ? room.themeId
    : 'strawberry-cafe';
  const orderedThemes: CritterRoomThemeId[] = [
    activeTheme,
    ...CRITTER_ROOM_THEMES.map((t) => t.id).filter((id) => id !== activeTheme),
  ];

  for (const themeId of orderedThemes) {
    const layout = getCritterRoomLayoutForTheme(room, themeId);
    for (let slotIndex = 0; slotIndex < layout.slots.length; slotIndex += 1) {
      const cid = layout.slots[slotIndex];
      if (cid && !map.has(cid)) {
        map.set(cid, { themeId, slotIndex });
      }
    }
  }
  return map;
}

export function updateCritterRoomTheme(
  state: PlayerState,
  themeId: CritterRoomThemeId,
): PlayerState {
  if (!VALID_CRITTER_ROOM_THEME_IDS.has(themeId)) {
    return state;
  }
  const nextRooms = cloneSavedRooms(state.critterRoom);
  const targetLayout = getCritterRoomLayoutForTheme(state.critterRoom, themeId);
  nextRooms[themeId] = targetLayout;

  return {
    ...state,
    critterRoom: {
      themeId,
      slots: [...targetLayout.slots],
      ...(targetLayout.decorIds && targetLayout.decorIds.length > 0
        ? { decorIds: [...targetLayout.decorIds] }
        : {}),
      rooms: nextRooms,
    },
  };
}

export function placeCritterInRoomSlot(
  state: PlayerState,
  slotIndex: number,
  collectibleId: string | null,
): PlayerState {
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= CRITTER_ROOM_SLOT_COUNT) {
    return state;
  }
  if (collectibleId !== null) {
    if ((state.vault[collectibleId] ?? 0) < 1 || !getCollectibleById(collectibleId)) {
      return state;
    }
  }
  const rawTheme = state.critterRoom?.themeId;
  const prevTheme: CritterRoomThemeId =
    rawTheme && VALID_CRITTER_ROOM_THEME_IDS.has(rawTheme) ? rawTheme : 'strawberry-cafe';
  const nextRooms = cloneSavedRooms(state.critterRoom);
  const currentLayout = getCritterRoomLayoutForTheme(state.critterRoom, prevTheme);
  const nextSlots = [...currentLayout.slots];
  const prevDecorIds = currentLayout.decorIds ?? [];

  // Strict global uniqueness: each collectible can appear in at most ONE room across all 8 themes.
  // Placing a critter automatically moves it out of any previous slot in THIS room or ANY OTHER room.
  if (collectibleId !== null) {
    for (let i = 0; i < nextSlots.length; i += 1) {
      if (nextSlots[i] === collectibleId) nextSlots[i] = null;
    }
    for (const [otherThemeKey, otherLayout] of Object.entries(nextRooms)) {
      const otherTheme = otherThemeKey as CritterRoomThemeId;
      if (otherTheme === prevTheme || !otherLayout) continue;
      if (otherLayout.slots.includes(collectibleId)) {
        const cleanedSlots = otherLayout.slots.map((id) => (id === collectibleId ? null : id));
        nextRooms[otherTheme] = toStoredRoomLayout(cleanedSlots, otherLayout.decorIds ?? []);
      }
    }
  }
  nextSlots[slotIndex] = collectibleId;

  const updatedLayout = toStoredRoomLayout(nextSlots, prevDecorIds);
  nextRooms[prevTheme] = updatedLayout;

  return {
    ...state,
    critterRoom: {
      themeId: prevTheme,
      slots: [...nextSlots],
      ...(prevDecorIds.length > 0 ? { decorIds: [...prevDecorIds] } : {}),
      rooms: nextRooms,
    },
  };
}

export function toggleCritterRoomDecor(
  state: PlayerState,
  decorId: string,
): PlayerState {
  if (!VALID_ROOM_DECOR_IDS.has(decorId)) {
    return state;
  }
  const prevTheme: CritterRoomThemeId = state.critterRoom?.themeId ?? 'strawberry-cafe';
  const nextRooms = cloneSavedRooms(state.critterRoom);
  const currentLayout = getCritterRoomLayoutForTheme(state.critterRoom, prevTheme);
  const prevSlots = [...currentLayout.slots];
  const prevDecorIds = normalizeRoomDecor(currentLayout.decorIds);

  let nextDecorIds: string[];
  if (prevDecorIds.includes(decorId)) {
    nextDecorIds = prevDecorIds.filter((id) => id !== decorId);
  } else {
    if (
      ADVENTURE_EXCLUSIVE_DECOR_IDS.has(decorId) &&
      !(state.unlockedRoomDecorIds ?? []).includes(decorId)
    ) {
      return state;
    }
    if (prevDecorIds.length >= CRITTER_ROOM_MAX_DECOR) {
      return state;
    }
    nextDecorIds = [...prevDecorIds, decorId];
  }

  const updatedLayout = toStoredRoomLayout(prevSlots, nextDecorIds);
  nextRooms[prevTheme] = updatedLayout;

  return {
    ...state,
    critterRoom: {
      themeId: prevTheme,
      slots: [...prevSlots],
      ...(nextDecorIds.length > 0 ? { decorIds: [...nextDecorIds] } : {}),
      rooms: nextRooms,
    },
  };
}

export function claimChapterSeriesChest(
  state: PlayerState,
  seriesId: string,
  requiredEpisodeIds: string[],
  bonusTokens = 40,
): { ok: true; state: PlayerState; bonusTokens: number } | { ok: false; reason: 'incomplete' | 'already_claimed' } {
  const claimed = state.claimedChapterSeriesIds ?? [];
  if (claimed.includes(seriesId)) {
    return { ok: false, reason: 'already_claimed' };
  }
  const completed = state.completedChapterEpisodeIds ?? [];
  const allDone =
    requiredEpisodeIds.length > 0 && requiredEpisodeIds.every((id) => completed.includes(id));
  if (!allDone) {
    return { ok: false, reason: 'incomplete' };
  }
  return {
    ok: true,
    bonusTokens,
    state: {
      ...state,
      tokens: state.tokens + bonusTokens,
      claimedChapterSeriesIds: [...claimed, seriesId],
    },
  };
}

export function claimEnglishChapterSeriesChest(
  state: PlayerState,
  seriesId: string,
  requiredEpisodeIds: string[],
  bonusTokens = 40,
):
  | { ok: true; state: PlayerState; bonusTokens: number }
  | { ok: false; reason: 'incomplete' | 'already_claimed' } {
  const claimed = state.claimedEnglishChapterSeriesIds ?? [];
  if (claimed.includes(seriesId)) {
    return { ok: false, reason: 'already_claimed' };
  }
  const completed = state.completedEnglishChapterIds ?? [];
  const allDone =
    requiredEpisodeIds.length > 0 && requiredEpisodeIds.every((id) => completed.includes(id));
  if (!allDone) {
    return { ok: false, reason: 'incomplete' };
  }
  return {
    ok: true,
    bonusTokens,
    state: {
      ...state,
      tokens: state.tokens + bonusTokens,
      claimedEnglishChapterSeriesIds: [...claimed, seriesId],
    },
  };
}

export function getExtraDuplicateCountByRarity(state: PlayerState, rarity: Rarity): number {
  let extras = 0;
  for (const item of COLLECTIBLES) {
    if (item.rarity !== rarity) continue;
    const count = state.vault[item.id] ?? 0;
    if (count > 1) {
      extras += count - 1;
    }
  }
  return extras;
}

export type MeltStarDustResult =
  | { ok: true; state: PlayerState; dustGained: number; collectible: Collectible }
  | { ok: false; reason: 'not_found' | 'cannot_melt_last_copy' };

/**
 * Melts 1 extra duplicate copy into Star Dust (always preserving >= 1 copy in Vault).
 */
export function meltDuplicateForStarDust(
  state: PlayerState,
  collectibleId: string,
): MeltStarDustResult {
  const collectible = getCollectibleById(collectibleId);
  if (!collectible) {
    return { ok: false, reason: 'not_found' };
  }
  const count = state.vault[collectibleId] ?? 0;
  if (count <= 1) {
    return { ok: false, reason: 'cannot_melt_last_copy' };
  }
  const dustGained = STAR_DUST_MELT_VALUE[collectible.rarity];
  return {
    ok: true,
    dustGained,
    collectible,
    state: {
      ...state,
      starDust: (state.starDust ?? 0) + dustGained,
      vault: {
        ...state.vault,
        [collectibleId]: count - 1,
      },
    },
  };
}

export type WishUnlockResult =
  | { ok: true; state: PlayerState; collectible: Collectible; dustSpent: number }
  | { ok: false; reason: 'not_found' | 'already_owned' | 'insufficient_dust' };

/**
 * Star Dust Wish Pool pity system: spend Star Dust to directly unlock ANY unowned
 * collectible (including Chroma!).
 */
export function wishUnlockWithStarDust(
  state: PlayerState,
  collectibleId: string,
): WishUnlockResult {
  const collectible = getCollectibleById(collectibleId);
  if (!collectible) {
    return { ok: false, reason: 'not_found' };
  }
  if ((state.vault[collectibleId] ?? 0) > 0) {
    return { ok: false, reason: 'already_owned' };
  }
  const cost = STAR_DUST_WISH_COST[collectible.rarity];
  const currentDust = state.starDust ?? 0;
  if (currentDust < cost) {
    return { ok: false, reason: 'insufficient_dust' };
  }
  return {
    ok: true,
    collectible,
    dustSpent: cost,
    state: {
      ...state,
      starDust: currentDust - cost,
      vault: {
        ...state.vault,
        [collectibleId]: 1,
      },
    },
  };
}

export type FuseFiveResult =
  | {
      ok: true;
      state: PlayerState;
      awarded: Collectible;
      isNew: boolean;
      targetRarity: Rarity;
    }
  | { ok: false; reason: 'unsupported_rarity' | 'insufficient_duplicates' | 'empty_target_pool' };

/**
 * 5-to-1 Same-Rarity Fuse Upgrader: fuses any 5 extra duplicate copies of `sourceRarity`
 * (always keeping >= 1 copy of every owned card!) into 1 random collectible of the next
 * higher rarity (preferring unowned collectibles first!).
 */
export function fuseFiveDuplicatesUp(
  state: PlayerState,
  sourceRarity: Rarity,
  rng: () => number = Math.random,
): FuseFiveResult {
  const targetRarity = FUSE_NEXT_RARITY[sourceRarity];
  if (!targetRarity) {
    return { ok: false, reason: 'unsupported_rarity' };
  }

  const extraCount = getExtraDuplicateCountByRarity(state, sourceRarity);
  if (extraCount < FUSE_COPIES_REQUIRED) {
    return { ok: false, reason: 'insufficient_duplicates' };
  }

  const targetAll = COLLECTIBLES.filter((c) => c.rarity === targetRarity);
  if (targetAll.length === 0) {
    return { ok: false, reason: 'empty_target_pool' };
  }

  // Deduct 5 extra copies from cards with the highest surplus first, never dropping any card below 1
  const nextVault: Record<string, number> = { ...state.vault };
  const surplusEntries = COLLECTIBLES.filter(
    (c) => c.rarity === sourceRarity && (nextVault[c.id] ?? 0) > 1,
  )
    .map((c) => ({ id: c.id, extra: (nextVault[c.id] ?? 0) - 1 }))
    .sort((a, b) => b.extra - a.extra || a.id.localeCompare(b.id));

  let remainingToConsume = FUSE_COPIES_REQUIRED;
  for (const entry of surplusEntries) {
    if (remainingToConsume <= 0) break;
    const take = Math.min(entry.extra, remainingToConsume);
    nextVault[entry.id] = (nextVault[entry.id] ?? 1) - take;
    remainingToConsume -= take;
  }

  const unownedTargets = targetAll.filter((c) => (nextVault[c.id] ?? 0) === 0);
  const pickPool = unownedTargets.length > 0 ? unownedTargets : targetAll;
  const pickIdx = Math.min(
    pickPool.length - 1,
    Math.floor(Math.max(0, Math.min(0.999999, rng())) * pickPool.length),
  );
  const awarded = pickPool[pickIdx];
  const prevCount = nextVault[awarded.id] ?? 0;
  nextVault[awarded.id] = prevCount + 1;

  return {
    ok: true,
    awarded,
    isNew: prevCount === 0,
    targetRarity,
    state: {
      ...state,
      vault: nextVault,
    },
  };
}

export type ToggleFavoriteResult =
  | { ok: true; state: PlayerState; pinned: boolean }
  | { ok: false; reason: 'not_owned' | 'shelf_full' };

/**
 * Vault 6-Slot Favorite Showcase Shelf: pins/unpins up to 6 owned collectibles.
 */
export function toggleFavoriteCollectible(
  state: PlayerState,
  collectibleId: string,
): ToggleFavoriteResult {
  const prev = state.favoriteCollectibleIds ?? [];
  if (prev.includes(collectibleId)) {
    return {
      ok: true,
      pinned: false,
      state: {
        ...state,
        favoriteCollectibleIds: prev.filter((id) => id !== collectibleId),
      },
    };
  }
  if ((state.vault[collectibleId] ?? 0) < 1) {
    return { ok: false, reason: 'not_owned' };
  }
  if (prev.length >= MAX_FAVORITE_COLLECTIBLES) {
    return { ok: false, reason: 'shelf_full' };
  }
  return {
    ok: true,
    pinned: true,
    state: {
      ...state,
      favoriteCollectibleIds: [...prev, collectibleId],
    },
  };
}

export type QuestRewardKind = 'static' | 'math';

export type QuestRewardTier =
  | 'full-new'
  | 'full-special'
  | 'full-srs-due'
  | 'full-math'
  | 'review-50'
  | 'math-diminished'
  | 'practice-0';

export interface QuestRewardPolicy {
  multiplier: number;
  tier: QuestRewardTier;
  todayCount: number;
  isAlreadyCompleted: boolean;
  dueWordCount: number;
  badgeLabel: string;
  zhBadgeLabel: string;
}

const EXEMPT_FULL_REWARD_IDS = new Set([
  'en-srs-review',
  'zh-srs-review',
  'math-srs-review',
  'en-tricky-rematch',
  'zh-tricky-rematch',
  'math-tricky-rematch',
  'en-weekly-parent-review',
  'zh-weekly-parent-review',
]);

export function isExemptFullRewardQuest(questSetId: string): boolean {
  return EXEMPT_FULL_REWARD_IDS.has(questSetId) || questSetId.startsWith('custom-');
}

export function getTodayQuestClaimCount(
  state: PlayerState,
  questSetId: string,
  todayKey: string,
): number {
  const claims = state.dailyQuestClaims;
  if (!claims || claims.dateKey !== todayKey) return 0;
  return claims.counts[questSetId] ?? 0;
}

export interface QuestRewardPolicyInput {
  questSetId: string;
  kind: QuestRewardKind;
  subjectId: SubjectId;
  todayKey: string;
  words?: string[];
  completedIds?: string[];
  nowIso?: string;
}

/**
 * Plan A anti-farming reward policy:
 * - Special review / custom quests (SRS Warm-Up, Boss Rematch, Weekly Parent Review, Custom Sets): always 100%.
 * - Dynamic Math units: up to 2 full-reward runs per unit per day (100%), 3rd+ run same day = 30%.
 * - Static quests (EN/ZH vocab sets, Reading Quests, Radicals, Chapter Episodes):
 *   - Already rewarded today (todayCount >= 1) => 0% Practice Mode (prevents same-day farming).
 *   - First time ever (!isAlreadyCompleted) => 100% Full Reward.
 *   - Previously completed on an earlier day:
 *     - If any word/char in this quest is currently SRS-due => 100% Full SRS Review Reward.
 *     - Otherwise => 50% Review Reward.
 */
export function getQuestRewardPolicy(
  state: PlayerState,
  input: QuestRewardPolicyInput,
): QuestRewardPolicy {
  const { questSetId, kind, subjectId, todayKey, words, nowIso } = input;
  const todayCount = getTodayQuestClaimCount(state, questSetId, todayKey);
  const completedPool = input.completedIds ?? state.completedQuestSetIds;
  const isAlreadyCompleted = completedPool.includes(questSetId);

  if (isExemptFullRewardQuest(questSetId)) {
    return {
      multiplier: 1,
      tier: 'full-special',
      todayCount,
      isAlreadyCompleted,
      dueWordCount: 0,
      badgeLabel: '100% Full Reward',
      zhBadgeLabel: '100% 全額獎勵',
    };
  }

  if (kind === 'math') {
    if (todayCount < MATH_FULL_REWARD_RUNS_PER_DAY) {
      return {
        multiplier: 1,
        tier: 'full-math',
        todayCount,
        isAlreadyCompleted,
        dueWordCount: 0,
        badgeLabel: '100% Dynamic Math',
        zhBadgeLabel: '100% 動態出題獎勵',
      };
    }
    return {
      multiplier: MATH_DIMINISHED_MULTIPLIER,
      tier: 'math-diminished',
      todayCount,
      isAlreadyCompleted,
      dueWordCount: 0,
      badgeLabel: '30% Extra Practice',
      zhBadgeLabel: '今日第 3+ 次 · 30% 練習獎勵',
    };
  }

  // Static quests: same-day repeat => 0% pure practice
  if (todayCount >= 1) {
    return {
      multiplier: 0,
      tier: 'practice-0',
      todayCount,
      isAlreadyCompleted,
      dueWordCount: 0,
      badgeLabel: 'Claimed Today · Practice (+0)',
      zhBadgeLabel: '今日已領獎 · 純練習 (+0)',
    };
  }

  if (!isAlreadyCompleted) {
    return {
      multiplier: 1,
      tier: 'full-new',
      todayCount,
      isAlreadyCompleted: false,
      dueWordCount: 0,
      badgeLabel: '100% New Quest',
      zhBadgeLabel: '100% 新關卡首通',
    };
  }

  // Completed previously on an earlier day: reward 100% if SRS review is due!
  let dueWordCount = 0;
  if (words && words.length > 0) {
    const checkIso = nowIso ?? new Date().toISOString();
    for (const w of words) {
      const rec = state.wordMastery[getMasteryKey(w, subjectId)];
      if (rec && isItemDueForReview(rec, checkIso)) {
        dueWordCount += 1;
      }
    }
  }

  if (dueWordCount > 0) {
    return {
      multiplier: 1,
      tier: 'full-srs-due',
      todayCount,
      isAlreadyCompleted: true,
      dueWordCount,
      badgeLabel: 'SRS Review Due · 100%',
      zhBadgeLabel: '遺忘曲線到期複習 · 100%',
    };
  }

  return {
    multiplier: STATIC_REVIEW_MULTIPLIER,
    tier: 'review-50',
    todayCount,
    isAlreadyCompleted: true,
    dueWordCount: 0,
    badgeLabel: 'Review Mode · 50%',
    zhBadgeLabel: '複習模式 · 50% 代幣',
  };
}

export function applyQuestRewardMultiplier(rawTokens: number, multiplier: number): number {
  if (!Number.isFinite(rawTokens) || !Number.isFinite(multiplier)) return 0;
  if (rawTokens <= 0 || multiplier <= 0) return 0;
  if (multiplier >= 1) return Math.round(rawTokens);
  return Math.max(1, Math.round(rawTokens * multiplier));
}

export function recordDailyQuestClaim(
  state: PlayerState,
  questSetId: string,
  todayKey: string,
): PlayerState {
  const prevCounts =
    state.dailyQuestClaims?.dateKey === todayKey ? state.dailyQuestClaims.counts : {};
  return {
    ...state,
    dailyQuestClaims: {
      dateKey: todayKey,
      counts: {
        ...prevCounts,
        [questSetId]: (prevCounts[questSetId] ?? 0) + 1,
      },
    },
  };
}

export function setPinnedWishlistPack(
  state: PlayerState,
  packId: PackId | undefined,
): PlayerState {
  if (!packId) {
    const next = { ...state };
    delete next.pinnedWishlistPackId;
    return next;
  }
  if (!getPackById(packId)) return state;
  return {
    ...state,
    pinnedWishlistPackId: packId,
  };
}
