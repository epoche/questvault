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
import {
  getBaselineTierForSubject,
  isQuestInActiveWeeklySchedule,
} from './weeklySchedule';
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
export const STRETCH_GRADE_MULTIPLIER = 1.2;
export const BELOW_GRADE_1_MULTIPLIER = 0.3;
export const BELOW_GRADE_DAILY_TOKEN_CAP = 25;
export const MATH_REPLAY_MULTIPLIER = 0.2;
export const MATH_REPLAY_DAILY_TOKEN_CAP = 30;
export const TEST_OUT_PASS_TOKENS = 20;
export const TEST_OUT_MAX_ATTEMPTS_PER_DAY = 2;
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

export const PACK_SOFT_PITY_START = 10;
export const PACK_EPIC_PITY_THRESHOLD = 15;
export const PACK_LEGENDARY_PITY_THRESHOLD = 35;
export const PACK_MULTI_OPEN_COUNT = 5;

function isHighRarityTier(rarity: Rarity): boolean {
  return rarity === 'epic' || rarity === 'legendary' || rarity === 'chroma';
}

function isLegendaryOrChroma(rarity: Rarity): boolean {
  return rarity === 'legendary' || rarity === 'chroma';
}

function drawRarityWithPity(
  roll: number,
  epicPityCount: number,
  legendaryPityCount: number,
): { rarity: Rarity; pityTriggered: boolean } {
  const clamped = Math.min(0.999999, Math.max(0, roll));

  // Hard Legendary+ guarantee at 35 consecutive non-Legendary/Chroma pulls
  if (
    legendaryPityCount >= PACK_LEGENDARY_PITY_THRESHOLD ||
    epicPityCount >= PACK_LEGENDARY_PITY_THRESHOLD
  ) {
    const legPool: Rarity[] = ['legendary', 'chroma'];
    const totalW = legPool.reduce((s, r) => s + RARITY_CONFIGS[r].weight, 0);
    let cursor = clamped * totalW;
    for (const r of legPool) {
      cursor -= RARITY_CONFIGS[r].weight;
      if (cursor < 0) return { rarity: r, pityTriggered: true };
    }
    return { rarity: 'legendary', pityTriggered: true };
  }

  // Hard Epic+ guarantee at 15 consecutive non-Epic+ pulls
  if (epicPityCount >= PACK_EPIC_PITY_THRESHOLD) {
    const epicPool: Rarity[] = ['epic', 'legendary', 'chroma'];
    const totalW = epicPool.reduce((s, r) => s + RARITY_CONFIGS[r].weight, 0);
    let cursor = clamped * totalW;
    for (const r of epicPool) {
      cursor -= RARITY_CONFIGS[r].weight;
      if (cursor < 0) return { rarity: r, pityTriggered: true };
    }
    return { rarity: 'epic', pityTriggered: true };
  }

  // Soft Pity boost (2x Epic+/Legendary+/Chroma odds) starting at 10 pulls
  const boostMult = epicPityCount >= PACK_SOFT_PITY_START ? 2 : 1;
  const weights = RARITY_ORDER.map((r) => ({
    r,
    w: isHighRarityTier(r) ? RARITY_CONFIGS[r].weight * boostMult : RARITY_CONFIGS[r].weight,
  }));
  const totalWeight = weights.reduce((sum, x) => sum + x.w, 0);
  let cursor = clamped * totalWeight;
  for (const entry of weights) {
    cursor -= entry.w;
    if (cursor < 0) {
      return { rarity: entry.r, pityTriggered: boostMult > 1 && isHighRarityTier(entry.r) };
    }
  }
  return { rarity: 'common', pityTriggered: false };
}

export type OpenPackResult =
  | {
      ok: true;
      state: PlayerState;
      collectible: Collectible;
      isNew: boolean;
      newCount: number;
      pityTriggered?: boolean;
      packJustCompleted?: boolean;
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

  const wasPackCompleteBefore = pool.every((item) => (state.vault[item.id] ?? 0) > 0);
  const prevPity = Number.isFinite(state.packPityCounter)
    ? Math.max(0, Math.floor(state.packPityCounter ?? 0))
    : 0;
  const prevLegPity = Number.isFinite(state.packLegendaryPityCounter)
    ? Math.max(0, Math.floor(state.packLegendaryPityCounter ?? 0))
    : prevPity;

  const isFirstPull = Object.keys(state.vault).length <= 1;
  const { rarity, pityTriggered } = drawRarityWithPity(rng(), prevPity, prevLegPity);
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
  const nextVault = {
    ...state.vault,
    [collectible.id]: newCount,
  };
  const isPackCompleteAfter = pool.every((item) => (nextVault[item.id] ?? 0) > 0);
  const nextPity = isHighRarityTier(collectible.rarity) ? 0 : Math.min(99, prevPity + 1);
  const nextLegPity = isLegendaryOrChroma(collectible.rarity)
    ? 0
    : Math.min(99, prevLegPity + 1);

  return {
    ok: true,
    collectible,
    isNew: prevCount === 0,
    newCount,
    pityTriggered,
    packJustCompleted: !wasPackCompleteBefore && isPackCompleteAfter,
    state: {
      ...state,
      tokens: state.tokens - pack.cost,
      packPityCounter: nextPity,
      packLegendaryPityCounter: nextLegPity,
      vault: nextVault,
    },
  };
}

export interface MultiPackPullEntry {
  collectible: Collectible;
  isNew: boolean;
  newCount: number;
  pityTriggered?: boolean;
}

export type OpenMultiPackResult =
  | {
      ok: true;
      state: PlayerState;
      packId: PackId;
      pulls: MultiPackPullEntry[];
      packJustCompleted: boolean;
    }
  | {
      ok: false;
      reason: 'unknown_pack' | 'insufficient_tokens' | 'empty_pack';
    };

/**
 * Opens `count` (default 5) Mystery Packs in a single burst, preserving soft pity & first-pull logic.
 */
export function openMysteryPackMulti(
  state: PlayerState,
  packId: PackId,
  count = PACK_MULTI_OPEN_COUNT,
  rng: () => number = Math.random,
): OpenMultiPackResult {
  const pack = getPackById(packId);
  if (!pack) return { ok: false, reason: 'unknown_pack' };
  const safeCount = Math.max(1, Math.min(10, Math.floor(count)));
  if (state.tokens < pack.cost * safeCount) {
    return { ok: false, reason: 'insufficient_tokens' };
  }
  const pool = getCollectiblesByPack(packId);
  if (pool.length === 0) return { ok: false, reason: 'empty_pack' };

  let curState = state;
  const pulls: MultiPackPullEntry[] = [];
  let packJustCompleted = false;

  for (let i = 0; i < safeCount; i += 1) {
    const res = openMysteryPack(curState, packId, rng);
    if (!res.ok) return res;
    curState = res.state;
    if (res.packJustCompleted) packJustCompleted = true;
    pulls.push({
      collectible: res.collectible,
      isNew: res.isNew,
      newCount: res.newCount,
      pityTriggered: res.pityTriggered,
    });
  }

  return {
    ok: true,
    state: curState,
    packId,
    pulls,
    packJustCompleted,
  };
}

export function getPackCompletionReward(packId: PackId): { tokens: number; starDust: number } {
  const pack = getPackById(packId);
  if (pack && pack.cost > 25) {
    return { tokens: 50, starDust: 25 };
  }
  if (pack && pack.cost < 25) {
    return { tokens: 30, starDust: 15 };
  }
  return { tokens: 40, starDust: 20 };
}

export type ClaimPackCompletionResult =
  | { ok: true; state: PlayerState; tokensAwarded: number; starDustAwarded: number }
  | { ok: false; reason: 'unknown_pack' | 'incomplete' | 'already_claimed' };

/**
 * Awards a one-time celebration reward (+Tokens & +Star Dust) whenever a child completes
 * all critters inside any of the 48 Mystery Packs.
 */
export function claimPackCompletionReward(
  state: PlayerState,
  packId: PackId,
): ClaimPackCompletionResult {
  const pack = getPackById(packId);
  if (!pack) return { ok: false, reason: 'unknown_pack' };
  const claimed = state.claimedPackCompletionIds ?? [];
  if (claimed.includes(packId)) {
    return { ok: false, reason: 'already_claimed' };
  }
  const items = getCollectiblesByPack(packId);
  if (items.length === 0 || !items.every((item) => (state.vault[item.id] ?? 0) > 0)) {
    return { ok: false, reason: 'incomplete' };
  }
  const reward = getPackCompletionReward(packId);
  return {
    ok: true,
    tokensAwarded: reward.tokens,
    starDustAwarded: reward.starDust,
    state: {
      ...state,
      tokens: state.tokens + reward.tokens,
      starDust: (state.starDust ?? 0) + reward.starDust,
      claimedPackCompletionIds: [...claimed, packId],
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
 * Computes Star Dust gained from melting 1 duplicate collectible.
 * Mini Packs (cost < 25) scale Rare+ Star Dust proportionally to pack cost (0.8x) to prevent
 * Mini Pack Star Dust arbitrage while keeping Standard (25) & Deluxe (30) packs at full value.
 */
export function getMeltStarDustValue(collectible: Collectible): number {
  const base = STAR_DUST_MELT_VALUE[collectible.rarity];
  const pack = getPackById(collectible.packId);
  if (pack && pack.cost < 25 && base >= 5) {
    return Math.max(1, Math.round(base * (pack.cost / 25)));
  }
  return base;
}

/**
 * Checks whether the player already owns 100% of collectibles in the target rarity tier for 5->1 fusion.
 */
export function isTargetRarityFullyOwned(state: PlayerState, sourceRarity: Rarity): boolean {
  const targetRarity = FUSE_NEXT_RARITY[sourceRarity];
  if (!targetRarity) return false;
  const targetAll = COLLECTIBLES.filter((c) => c.rarity === targetRarity);
  return targetAll.length > 0 && targetAll.every((c) => (state.vault[c.id] ?? 0) > 0);
}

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
  const dustGained = getMeltStarDustValue(collectible);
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
  | 'full-solo-check'
  | 'full-scheduled'
  | 'full-stretch'
  | 'full-srs-due'
  | 'full-math'
  | 'review-50'
  | 'below-grade-30'
  | 'below-grade-0'
  | 'math-replay-20'
  | 'math-diminished'
  | 'practice-0';

export interface QuestRewardPolicy {
  multiplier: number;
  tier: QuestRewardTier;
  todayCount: number;
  isAlreadyCompleted: boolean;
  dueWordCount: number;
  /** Optional remaining daily cap for below-grade or mastered math replay buckets */
  maxTokensCap?: number;
  capBucket?: 'below-grade' | 'math-replay';
  badgeLabel: string;
  zhBadgeLabel: string;
}

export const CUSTOM_AND_WEEKLY_DAILY_FULL_RUNS = 2;

const EXEMPT_FULL_REWARD_IDS = new Set([
  'en-srs-review',
  'zh-srs-review',
  'math-srs-review',
  'en-tricky-rematch',
  'zh-tricky-rematch',
  'math-tricky-rematch',
]);

const CAPPED_SPECIAL_REVIEW_IDS = new Set([
  'en-weekly-parent-review',
  'zh-weekly-parent-review',
]);

export function isExemptFullRewardQuest(questSetId: string): boolean {
  return EXEMPT_FULL_REWARD_IDS.has(questSetId);
}

export function isCappedSpecialQuest(questSetId: string): boolean {
  return CAPPED_SPECIAL_REVIEW_IDS.has(questSetId) || questSetId.startsWith('custom-');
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
  /** Optional parent-level series ID for weekly schedule lookup (e.g., Chapter Series ID when playing an episode) */
  scheduleQuestSetId?: string;
  kind: QuestRewardKind;
  subjectId: SubjectId;
  todayKey: string;
  /** Optional grade tier (1=G2 .. 4=G5) of this quest for baseline grade anti-farming */
  questTier?: DifficultyTier;
  words?: string[];
  completedIds?: string[];
  nowIso?: string;
}

/**
 * Grade-scaled & schedule-aware anti-farming reward policy:
 * - SRS Warm-Up & Boss Rematch: always 100% (bounded by due items / daily rematch date).
 * - Custom Sets & Weekly Parent Review: up to 2 full-reward runs/day (3rd+ => 0% Practice Mode).
 * - Pending Solo Verification (`pendingSoloChecks`): 100% encouraging reward (bounded to todayCount < 2).
 * - Active Parent Weekly Schedule items: ALWAYS 100% until independently cleared this week (even if below baseline grade or math replay!).
 * - Grade Scaling (when `questTier` is known and not scheduled):
 *   - 2+ grades below baseline (e.g., G4 playing G2) => 0% warm-up practice.
 *   - 1 grade below baseline (e.g., G4 playing G3) => 30% warm-up capped at 25 Tokens/day shared across below-grade runs.
 *   - Above baseline on a brand-new quest => 120% Stretch Challenge bonus!
 * - Dynamic Math:
 *   - Brand-new (uncompleted) unit at/above baseline => 100% (120% stretch) up to 2 runs/day, 3rd+ => 30%.
 *   - Already-mastered math unit (non-scheduled, non-SRS) => 20% replay capped at 30 Tokens/day shared across math replays.
 * - Static quests: same-day repeat => 0%; new => 100% (120% stretch); earlier-day completed => 100% if SRS-due else 50%.
 */
export function getQuestRewardPolicy(
  state: PlayerState,
  input: QuestRewardPolicyInput,
): QuestRewardPolicy {
  const { questSetId, scheduleQuestSetId, kind, subjectId, todayKey, questTier, words, nowIso } = input;
  const todayCount = getTodayQuestClaimCount(state, questSetId, todayKey);
  const completedPool = input.completedIds ?? state.completedQuestSetIds;
  const isAlreadyCompleted = completedPool.includes(questSetId);
  const isPendingSoloCheck = Boolean(state.pendingSoloChecks?.[questSetId]);
  const refDate = nowIso && Number.isFinite(Date.parse(nowIso)) ? new Date(nowIso) : new Date();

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

  if (isCappedSpecialQuest(questSetId)) {
    if (todayCount < CUSTOM_AND_WEEKLY_DAILY_FULL_RUNS) {
      return {
        multiplier: 1,
        tier: 'full-special',
        todayCount,
        isAlreadyCompleted,
        dueWordCount: 0,
        badgeLabel: `100% Reward (${todayCount}/${CUSTOM_AND_WEEKLY_DAILY_FULL_RUNS} today)`,
        zhBadgeLabel: `100% 獎勵（今日 ${todayCount}/${CUSTOM_AND_WEEKLY_DAILY_FULL_RUNS}）`,
      };
    }
    return {
      multiplier: 0,
      tier: 'practice-0',
      todayCount,
      isAlreadyCompleted,
      dueWordCount: 0,
      badgeLabel: 'Daily Reward Limit · Practice (+0)',
      zhBadgeLabel: '今日已達上限 · 純練習 (+0)',
    };
  }

  // Pending Solo Verification (guided-with-parent quest awaiting independent retry):
  const soloEntry = state.pendingSoloChecks?.[questSetId];
  if (
    isPendingSoloCheck &&
    todayCount < 2 &&
    (!isAlreadyCompleted || soloEntry?.reason === 'parent-flagged')
  ) {
    return {
      multiplier: 1,
      tier: 'full-solo-check',
      todayCount,
      isAlreadyCompleted,
      dueWordCount: 0,
      badgeLabel: 'Solo Challenge · 100%',
      zhBadgeLabel: '⭐ 獨立挑戰 · 100%',
    };
  }

  // Parent Weekly Schedule privilege: always 100% until independently cleared this week
  const scheduleLookupId = scheduleQuestSetId ?? questSetId;
  const isScheduledThisWeek = isQuestInActiveWeeklySchedule(state, scheduleLookupId, refDate);
  if (isScheduledThisWeek && todayCount < 1) {
    return {
      multiplier: 1,
      tier: 'full-scheduled',
      todayCount,
      isAlreadyCompleted,
      dueWordCount: 0,
      badgeLabel: 'Scheduled · 100%',
      zhBadgeLabel: '📅 課表指定 · 100%',
    };
  }

  // Grade-scaled anti-farming guard (applies whenever questTier is provided)
  const baselineTier = getBaselineTierForSubject(state, subjectId);
  const gradeDiff = typeof questTier === 'number' ? questTier - baselineTier : 0;

  if (gradeDiff <= -2) {
    return {
      multiplier: 0,
      tier: 'below-grade-0',
      todayCount,
      isAlreadyCompleted,
      dueWordCount: 0,
      badgeLabel: 'Basic Warm-Up · Practice (+0)',
      zhBadgeLabel: '🌱 基礎熱身 · 純練習 (+0)',
    };
  }

  if (gradeDiff === -1) {
    if (kind !== 'math' && todayCount >= 1) {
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
    const remainingBelow = Math.max(
      0,
      BELOW_GRADE_DAILY_TOKEN_CAP - getTodayBelowGradeTokensEarned(state, todayKey),
    );
    if (remainingBelow <= 0) {
      return {
        multiplier: 0,
        tier: 'below-grade-0',
        todayCount,
        isAlreadyCompleted,
        dueWordCount: 0,
        badgeLabel: 'Warm-Up Cap Full · Practice (+0)',
        zhBadgeLabel: '🌱 今日低年級暖身幣已滿 · 純練習 (+0)',
      };
    }
    return {
      multiplier: BELOW_GRADE_1_MULTIPLIER,
      tier: 'below-grade-30',
      todayCount,
      isAlreadyCompleted,
      dueWordCount: 0,
      maxTokensCap: remainingBelow,
      capBucket: 'below-grade',
      badgeLabel: 'Warm-Up · 30%',
      zhBadgeLabel: '🌱 低年級暖身 · 30%',
    };
  }

  if (kind === 'math') {
    if (!isAlreadyCompleted) {
      if (todayCount < MATH_FULL_REWARD_RUNS_PER_DAY) {
        if (gradeDiff > 0) {
          return {
            multiplier: STRETCH_GRADE_MULTIPLIER,
            tier: 'full-stretch',
            todayCount,
            isAlreadyCompleted: false,
            dueWordCount: 0,
            badgeLabel: 'Stretch Challenge · 120%',
            zhBadgeLabel: '🚀 跳級挑戰 · 120%',
          };
        }
        return {
          multiplier: 1,
          tier: 'full-math',
          todayCount,
          isAlreadyCompleted: false,
          dueWordCount: 0,
          badgeLabel: '100% Dynamic Math',
          zhBadgeLabel: '100% 動態出題獎勵',
        };
      }
      return {
        multiplier: MATH_DIMINISHED_MULTIPLIER,
        tier: 'math-diminished',
        todayCount,
        isAlreadyCompleted: false,
        dueWordCount: 0,
        badgeLabel: '30% Extra Practice',
        zhBadgeLabel: '今日第 3+ 次 · 30% 練習獎勵',
      };
    }

    // Already-mastered dynamic math unit: 20% replay capped by MATH_REPLAY_DAILY_TOKEN_CAP
    const remainingMathReplay = Math.max(
      0,
      MATH_REPLAY_DAILY_TOKEN_CAP - getTodayMathReplayTokensEarned(state, todayKey),
    );
    if (remainingMathReplay <= 0) {
      return {
        multiplier: 0,
        tier: 'practice-0',
        todayCount,
        isAlreadyCompleted: true,
        dueWordCount: 0,
        badgeLabel: 'Math Replay Cap · Practice (+0)',
        zhBadgeLabel: '今日數學重練已滿 · 純練習 (+0)',
      };
    }
    return {
      multiplier: MATH_REPLAY_MULTIPLIER,
      tier: 'math-replay-20',
      todayCount,
      isAlreadyCompleted: true,
      dueWordCount: 0,
      maxTokensCap: remainingMathReplay,
      capBucket: 'math-replay',
      badgeLabel: 'Mastered Replay · 20%',
      zhBadgeLabel: '🔁 已過關重練 · 20%',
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
    if (gradeDiff > 0) {
      return {
        multiplier: STRETCH_GRADE_MULTIPLIER,
        tier: 'full-stretch',
        todayCount,
        isAlreadyCompleted: false,
        dueWordCount: 0,
        badgeLabel: 'Stretch Challenge · 120%',
        zhBadgeLabel: '🚀 跳級挑戰 · 120%',
      };
    }
    return {
      multiplier: 1,
      tier: 'full-new',
      todayCount,
      isAlreadyCompleted: false,
      dueWordCount: 0,
      badgeLabel: '100% New Quest',
      zhBadgeLabel: '100% 新關卡首次過關',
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

export function applyQuestRewardMultiplier(
  rawTokens: number,
  multiplier: number,
  maxTokensCap?: number,
): number {
  if (!Number.isFinite(rawTokens) || !Number.isFinite(multiplier)) return 0;
  if (rawTokens <= 0 || multiplier <= 0) return 0;
  const scaled =
    multiplier === 1 ? Math.round(rawTokens) : Math.max(1, Math.round(rawTokens * multiplier));
  if (typeof maxTokensCap === 'number' && Number.isFinite(maxTokensCap)) {
    return Math.max(0, Math.min(Math.floor(maxTokensCap), scaled));
  }
  return scaled;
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
