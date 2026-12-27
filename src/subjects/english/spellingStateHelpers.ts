import type {
  PlayerState,
  SpellingDiagnosticRecord,
  SpellingDiagnosticSessionSize,
  SpellingVerifiedRecord,
  SpellingWordFlag,
} from '../../core/types';
import type { SpellingBeeLevel } from './spellingOrigins';
import type { SpellingItem } from './spellingTypes';

export type SpellingWordMasteryStatus =
  | 'verified'
  | 'need-review'
  | 'self-known'
  | 'unseen';

export type SpellingDiagnosticMode = 'quick' | 'sweep';
export type SpellingOutcomeSource =
  | 'standard'
  | 'diagnostic'
  | 'sweep'
  | 'review-focus'
  | 'spot-check';

export const SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP = 120;
export const SPELLING_SESSION_SIZE_OPTIONS: readonly SpellingDiagnosticSessionSize[] = [
  10, 15, 20, 25, 30,
];
export const DEFAULT_SESSION_SIZE_BY_LEVEL: Record<
  SpellingBeeLevel,
  SpellingDiagnosticSessionSize
> = {
  'one-bee': 20,
  'two-bee': 20,
  'three-bee': 15,
};

export const BEE_MASTERY_TROPHY_PCT = 85;
export const BEE_MASTERY_CROWN_PCT = 95;
export const BEE_MASTERY_TROPHY_BONUS: Record<SpellingBeeLevel, number> = {
  'one-bee': 60,
  'two-bee': 90,
  'three-bee': 120,
};
export const BEE_MASTERY_CROWN_UPGRADE_BONUS = 30;
export const REVIEW_GRADUATION_STREAK = 2;

export const SPELLING_FOCUS_REVIEW_SET_ID = 'spelling-focus-review';
export const SPELLING_SPOTCHECK_SET_ID = 'spelling-spotcheck-review';

export function isDynamicSpellingDrillSetId(setId: string): boolean {
  return setId === SPELLING_FOCUS_REVIEW_SET_ID || setId === SPELLING_SPOTCHECK_SET_ID;
}

export function normalizeSpellingWordKey(word: string): string {
  return word.trim().toLowerCase();
}

/**
 * Resolves the authoritative 4-state mastery status for any Spelling Bee word:
 * - `need-review`: flagged manually or missed in practice/diagnostic (always takes priority)
 * - `verified`: proven by actually spelling cleanly in battle (counts toward Bee Mastery Trophy/Crown)
 * - `self-known`: self-marked "I know this" in Study List / Quick Triage (does NOT count toward Trophy/Crown)
 * - `unseen`: neither tested nor marked yet
 */
export function getSpellingWordMasteryStatus(
  word: string,
  player: Pick<PlayerState, 'spellingWordFlags' | 'spellingVerifiedWords'>,
): SpellingWordMasteryStatus {
  const key = normalizeSpellingWordKey(word);
  if (!key) return 'unseen';
  const flag = player.spellingWordFlags?.[key];
  if (flag === 'need-review') return 'need-review';
  const rec = player.spellingVerifiedWords?.[key];
  if (rec?.verified) return 'verified';
  if (flag === 'self-known') return 'self-known';
  return 'unseen';
}

export function getSpellingWordGraduationStreak(
  word: string,
  player: Pick<PlayerState, 'spellingWordFlags' | 'spellingVerifiedWords'>,
): number {
  const key = normalizeSpellingWordKey(word);
  if (player.spellingWordFlags?.[key] !== 'need-review') return 0;
  return player.spellingVerifiedWords?.[key]?.consecutiveCorrect ?? 0;
}

/**
 * Manually sets or clears a child's self-assessment flag on a spelling word.
 * - Marking `need-review` demotes an old `verified` status so the child must prove it again.
 * - Marking `self-known` on an already-`verified` word keeps `verified` intact (no downgrade).
 */
export function setSpellingWordFlag(
  state: PlayerState,
  word: string,
  flag: SpellingWordFlag | null,
): PlayerState {
  const key = normalizeSpellingWordKey(word);
  if (!key || !/^[a-z]{2,24}$/.test(key)) return state;

  const prevFlags = state.spellingWordFlags ?? {};
  const prevVerified = state.spellingVerifiedWords ?? {};
  const existingRec = prevVerified[key];

  // Do not downgrade an already combat-verified word to mere self-known
  if (flag === 'self-known' && existingRec?.verified) {
    if (prevFlags[key] === undefined) return state;
    const cleanedFlags = { ...prevFlags };
    delete cleanedFlags[key];
    return {
      ...state,
      ...(Object.keys(cleanedFlags).length > 0
        ? { spellingWordFlags: cleanedFlags }
        : { spellingWordFlags: undefined }),
    };
  }

  const nextFlags: Record<string, SpellingWordFlag> = { ...prevFlags };
  if (flag === null) {
    delete nextFlags[key];
  } else {
    nextFlags[key] = flag;
  }

  let nextVerified = prevVerified;
  if (flag === 'need-review' && existingRec) {
    nextVerified = {
      ...prevVerified,
      [key]: {
        ...existingRec,
        verified: false,
        consecutiveCorrect: 0,
      },
    };
  }

  return {
    ...state,
    ...(Object.keys(nextFlags).length > 0
      ? { spellingWordFlags: nextFlags }
      : { spellingWordFlags: undefined }),
    ...(Object.keys(nextVerified).length > 0
      ? { spellingVerifiedWords: nextVerified }
      : {}),
  };
}

export function setSpellingPreferredSessionSize(
  state: PlayerState,
  size: SpellingDiagnosticSessionSize,
): PlayerState {
  if (!SPELLING_SESSION_SIZE_OPTIONS.includes(size)) return state;
  if (state.spellingPreferredSessionSize === size) return state;
  return {
    ...state,
    spellingPreferredSessionSize: size,
  };
}

export interface SpellingWordOutcomeInput {
  word: string;
  firstTryCorrect: boolean;
}

export interface ApplySpellingOutcomesResult {
  state: PlayerState;
  graduatedWords: string[];
  newlyFlaggedReviewWords: string[];
}

export function applySpellingWordOutcomes(
  state: PlayerState,
  outcomes: readonly SpellingWordOutcomeInput[],
  source: SpellingOutcomeSource,
  nowIso = new Date().toISOString(),
): ApplySpellingOutcomesResult {
  if (outcomes.length === 0) {
    return { state, graduatedWords: [], newlyFlaggedReviewWords: [] };
  }

  const nextFlags: Record<string, SpellingWordFlag> = { ...(state.spellingWordFlags ?? {}) };
  const nextVerified: Record<string, SpellingVerifiedRecord> = {
    ...(state.spellingVerifiedWords ?? {}),
  };
  const graduatedWords: string[] = [];
  const newlyFlaggedReviewWords: string[] = [];

  for (const out of outcomes) {
    const key = normalizeSpellingWordKey(out.word);
    if (!key || !/^[a-z]{2,24}$/.test(key)) continue;

    const prevRec = nextVerified[key];
    const attempts = (prevRec?.attempts ?? 0) + 1;
    const wasNeedReview = nextFlags[key] === 'need-review';

    if (!out.firstTryCorrect) {
      nextFlags[key] = 'need-review';
      nextVerified[key] = {
        attempts,
        verified: false,
        consecutiveCorrect: 0,
        lastTestedAt: nowIso,
      };
      if (!wasNeedReview) {
        newlyFlaggedReviewWords.push(key);
      }
      continue;
    }

    const nextStreak = (prevRec?.consecutiveCorrect ?? 0) + 1;
    if (source === 'review-focus' && wasNeedReview) {
      if (nextStreak >= REVIEW_GRADUATION_STREAK) {
        delete nextFlags[key];
        nextVerified[key] = {
          attempts,
          verified: true,
          consecutiveCorrect: nextStreak,
          lastTestedAt: nowIso,
        };
        graduatedWords.push(key);
      } else {
        nextVerified[key] = {
          attempts,
          verified: false,
          consecutiveCorrect: nextStreak,
          lastTestedAt: nowIso,
        };
      }
    } else {
      delete nextFlags[key];
      nextVerified[key] = {
        attempts,
        verified: true,
        consecutiveCorrect: nextStreak,
        lastTestedAt: nowIso,
      };
      if (wasNeedReview) {
        graduatedWords.push(key);
      }
    }
  }

  return {
    graduatedWords,
    newlyFlaggedReviewWords,
    state: {
      ...state,
      ...(Object.keys(nextFlags).length > 0
        ? { spellingWordFlags: nextFlags }
        : { spellingWordFlags: undefined }),
      spellingVerifiedWords: nextVerified,
    },
  };
}

export interface BeeLevelMasterySummary {
  level: SpellingBeeLevel;
  totalWords: number;
  testedCount: number;
  untestedCount: number;
  verifiedCount: number;
  needReviewCount: number;
  selfKnownCount: number;
  unseenCount: number;
  testedPct: number;
  verifiedPct: number;
  trophyTargetCount: number;
  crownTargetCount: number;
  allTested: boolean;
  earnedTier: 'trophy' | 'crown' | null;
  claimedTier: 'trophy' | 'crown' | null;
  bestQuickPct: number;
  quickAttempts: number;
}

export function computeBeeLevelMasteryFromItems(
  level: SpellingBeeLevel,
  items: readonly Pick<SpellingItem, 'word'>[],
  player: Pick<
    PlayerState,
    'spellingWordFlags' | 'spellingVerifiedWords' | 'spellingDiagnostics'
  >,
): BeeLevelMasterySummary {
  const totalWords = items.length;
  let testedCount = 0;
  let verifiedCount = 0;
  let needReviewCount = 0;
  let selfKnownCount = 0;
  let unseenCount = 0;

  for (const item of items) {
    const key = normalizeSpellingWordKey(item.word);
    const vRec = player.spellingVerifiedWords?.[key];
    if (vRec && vRec.attempts > 0) {
      testedCount += 1;
    }
    const status = getSpellingWordMasteryStatus(item.word, player);
    if (status === 'verified') verifiedCount += 1;
    else if (status === 'need-review') needReviewCount += 1;
    else if (status === 'self-known') selfKnownCount += 1;
    else unseenCount += 1;
  }

  const untestedCount = Math.max(0, totalWords - testedCount);
  const trophyTargetCount = Math.ceil((totalWords * BEE_MASTERY_TROPHY_PCT) / 100);
  const crownTargetCount = Math.ceil((totalWords * BEE_MASTERY_CROWN_PCT) / 100);
  const testedPct = totalWords > 0 ? Math.floor((testedCount * 100) / totalWords) : 0;
  const verifiedPct = totalWords > 0 ? Math.floor((verifiedCount * 100) / totalWords) : 0;
  const allTested = totalWords > 0 && testedCount >= totalWords;

  let earnedTier: 'trophy' | 'crown' | null = null;
  if (allTested && verifiedCount >= crownTargetCount) {
    earnedTier = 'crown';
  } else if (allTested && verifiedCount >= trophyTargetCount) {
    earnedTier = 'trophy';
  }

  const diagRec = player.spellingDiagnostics?.[level];
  return {
    level,
    totalWords,
    testedCount,
    untestedCount,
    verifiedCount,
    needReviewCount,
    selfKnownCount,
    unseenCount,
    testedPct,
    verifiedPct,
    trophyTargetCount,
    crownTargetCount,
    allTested,
    earnedTier,
    claimedTier: diagRec?.claimedTier ?? null,
    bestQuickPct: diagRec?.bestQuickPct ?? 0,
    quickAttempts: diagRec?.quickAttempts ?? 0,
  };
}

export function getTodaySpellingDiagnosticTokensEarned(
  state: Pick<PlayerState, 'spellingDiagnosticDailyTokens'>,
  todayKey: string,
): number {
  return state.spellingDiagnosticDailyTokens?.dateKey === todayKey
    ? state.spellingDiagnosticDailyTokens.earned
    : 0;
}

export function awardCappedSpellingDiagnosticTokens(
  state: PlayerState,
  rawTokens: number,
  todayKey: string,
): { state: PlayerState; tokensAwarded: number; remainingDailyCap: number } {
  const safeRaw = Number.isFinite(rawTokens) ? Math.max(0, Math.floor(rawTokens)) : 0;
  const prevEarned = getTodaySpellingDiagnosticTokensEarned(state, todayKey);
  const remainingBefore = Math.max(0, SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP - prevEarned);
  const tokensAwarded = Math.min(remainingBefore, safeRaw);

  return {
    tokensAwarded,
    remainingDailyCap: Math.max(0, remainingBefore - tokensAwarded),
    state: {
      ...state,
      tokens: state.tokens + tokensAwarded,
      spellingDiagnosticDailyTokens: {
        dateKey: todayKey,
        earned: prevEarned + tokensAwarded,
      },
    },
  };
}

export interface SpellingDiagnosticRewardResult {
  state: PlayerState;
  accuracyPct: number;
  correctCount: number;
  totalCount: number;
  sessionTokensAwarded: number;
  certificationBonusAwarded: number;
  totalTokensAwarded: number;
  remainingDailyCap: number;
  newlyUnlockedTier: 'trophy' | 'crown' | null;
  masteryAfter: BeeLevelMasterySummary;
  graduatedWords: string[];
  newlyFlaggedReviewWords: string[];
}

export function calculateDiagnosticRawSessionTokens(
  correctCount: number,
  totalCount: number,
): number {
  const safeCorrect = Number.isFinite(correctCount) ? Math.max(0, Math.floor(correctCount)) : 0;
  const safeTotal = Number.isFinite(totalCount) ? Math.max(1, Math.floor(totalCount)) : 1;
  if (safeCorrect <= 0) return 0;
  const pct = Math.round((safeCorrect / safeTotal) * 100);
  const base = Math.max(10, Math.round(safeCorrect * 3));
  const highScoreBonus = pct >= 80 && safeCorrect >= 4 ? 12 : 0;
  return Math.min(70, base + highScoreBonus);
}

export function recordSpellingDiagnosticSessionFromItems(
  state: PlayerState,
  levelItems: readonly Pick<SpellingItem, 'word'>[],
  input: {
    level: SpellingBeeLevel;
    mode: SpellingDiagnosticMode;
    outcomes: readonly SpellingWordOutcomeInput[];
    todayKey: string;
    nowIso?: string;
  },
): SpellingDiagnosticRewardResult {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const totalCount = input.outcomes.length;
  const correctCount = input.outcomes.filter((o) => o.firstTryCorrect).length;
  const accuracyPct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  const outcomeApplied = applySpellingWordOutcomes(
    state,
    input.outcomes,
    input.mode === 'quick' ? 'diagnostic' : 'sweep',
    nowIso,
  );

  const rawSessionTokens = calculateDiagnosticRawSessionTokens(correctCount, totalCount);
  const cappedRes = awardCappedSpellingDiagnosticTokens(
    outcomeApplied.state,
    rawSessionTokens,
    input.todayKey,
  );

  let nextState = cappedRes.state;
  const masteryBeforeClaim = computeBeeLevelMasteryFromItems(input.level, levelItems, nextState);
  const prevDiag: SpellingDiagnosticRecord = nextState.spellingDiagnostics?.[input.level] ?? {
    bestQuickPct: 0,
    quickAttempts: 0,
  };

  let certificationBonusAwarded = 0;
  let newlyUnlockedTier: 'trophy' | 'crown' | null = null;
  let nextClaimedTier = prevDiag.claimedTier;

  if (masteryBeforeClaim.earnedTier === 'crown' && prevDiag.claimedTier !== 'crown') {
    newlyUnlockedTier = 'crown';
    nextClaimedTier = 'crown';
    certificationBonusAwarded =
      prevDiag.claimedTier === 'trophy'
        ? BEE_MASTERY_CROWN_UPGRADE_BONUS
        : BEE_MASTERY_TROPHY_BONUS[input.level] + BEE_MASTERY_CROWN_UPGRADE_BONUS;
  } else if (masteryBeforeClaim.earnedTier === 'trophy' && !prevDiag.claimedTier) {
    newlyUnlockedTier = 'trophy';
    nextClaimedTier = 'trophy';
    certificationBonusAwarded = BEE_MASTERY_TROPHY_BONUS[input.level];
  }

  const nextDiag: SpellingDiagnosticRecord = {
    bestQuickPct:
      input.mode === 'quick'
        ? Math.max(prevDiag.bestQuickPct, accuracyPct)
        : prevDiag.bestQuickPct,
    quickAttempts:
      input.mode === 'quick' ? prevDiag.quickAttempts + 1 : prevDiag.quickAttempts,
    lastQuickAt: input.mode === 'quick' ? nowIso : prevDiag.lastQuickAt,
    ...(nextClaimedTier ? { claimedTier: nextClaimedTier } : {}),
  };

  nextState = {
    ...nextState,
    tokens: nextState.tokens + certificationBonusAwarded,
    spellingDiagnostics: {
      ...(nextState.spellingDiagnostics ?? {}),
      [input.level]: nextDiag,
    },
  };

  const masteryAfter = computeBeeLevelMasteryFromItems(input.level, levelItems, nextState);

  return {
    state: nextState,
    accuracyPct,
    correctCount,
    totalCount,
    sessionTokensAwarded: cappedRes.tokensAwarded,
    certificationBonusAwarded,
    totalTokensAwarded: cappedRes.tokensAwarded + certificationBonusAwarded,
    remainingDailyCap: cappedRes.remainingDailyCap,
    newlyUnlockedTier,
    masteryAfter,
    graduatedWords: outcomeApplied.graduatedWords,
    newlyFlaggedReviewWords: outcomeApplied.newlyFlaggedReviewWords,
  };
}
