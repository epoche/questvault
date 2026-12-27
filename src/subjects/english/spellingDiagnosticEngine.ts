import type {
  PlayerState,
  SpellingDiagnosticRecord,
  SpellingDiagnosticSessionSize,
  SpellingVerifiedRecord,
  SpellingWordFlag,
} from '../../core/types';
import {
  ALL_SPELLING_ORIGIN_IDS,
  SPELLING_ORIGIN_GUIDES,
  type SpellingBeeLevel,
  type SpellingOriginId,
} from './spellingOrigins';
import {
  ENGLISH_SPELLING_SETS,
  getAllSpellingItems,
  getSpellingSetsByBeeLevel,
} from './spellingSets';
import type { SpellingItem, SpellingSet } from './spellingTypes';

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

export const SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP = 60;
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

function deterministicShuffle<T>(arr: readonly T[], seed: number): T[] {
  const out = [...arr];
  let s = ((seed | 0) * 1664525 + 1013904223) >>> 0;
  for (let i = out.length - 1; i > 0; i -= 1) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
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

/**
 * Updates `spellingVerifiedWords` and `spellingWordFlags` from real battle spelling outcomes:
 * - Any miss automatically flags the word `need-review` and resets streak to 0.
 * - In `review-focus` mode, a `need-review` word graduates to `verified` after 2 consecutive clean solves.
 * - In `standard` / `diagnostic` / `sweep` / `spot-check` modes, a clean first-try solve marks `verified`.
 */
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

export function getSpellingItemsByBeeLevel(level: SpellingBeeLevel): SpellingItem[] {
  return getSpellingSetsByBeeLevel(level).flatMap((s) => s.items);
}

/**
 * Computes honest real-world coverage & certification readiness for One/Two/Three Bee.
 * Self-marked (`self-known`) words NEVER count toward official `verifiedCount` or Trophy/Crown!
 */
export function computeBeeLevelMastery(
  level: SpellingBeeLevel,
  player: Pick<
    PlayerState,
    'spellingWordFlags' | 'spellingVerifiedWords' | 'spellingDiagnostics'
  >,
): BeeLevelMasterySummary {
  const items = getSpellingItemsByBeeLevel(level);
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

  const diag = player.spellingDiagnostics?.[level];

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
    claimedTier: diag?.claimedTier ?? null,
    bestQuickPct: diag?.bestQuickPct ?? 0,
    quickAttempts: diag?.quickAttempts ?? 0,
  };
}

export function estimateRemainingSweepSessions(
  untestedCount: number,
  sessionSize: number,
): number {
  if (untestedCount <= 0) return 0;
  return Math.ceil(untestedCount / Math.max(1, sessionSize));
}

/**
 * Stratified representative sampling across sets/rules/origins for a Quick Diagnostic Check.
 * Ensures every major pattern family within the Bee level is represented instead of clustering
 * all questions inside 2-3 sets.
 */
export function buildQuickDiagnosticItems(
  level: SpellingBeeLevel,
  count: number,
  seed = 1,
): SpellingItem[] {
  const sets = getSpellingSetsByBeeLevel(level);
  const allItems = sets.flatMap((s) => s.items);
  const target = Math.max(1, Math.min(allItems.length, Math.floor(count)));

  const shuffledSets = deterministicShuffle(sets, seed * 17 + level.length);
  const picked: SpellingItem[] = [];
  const seenWords = new Set<string>();

  // Round-robin pick 1 item per set first for maximum rule/origin spread
  let pass = 0;
  while (picked.length < target && pass < 5) {
    for (const set of shuffledSets) {
      if (picked.length >= target) break;
      const setItems = deterministicShuffle(set.items, seed * 31 + pass * 13 + set.id.length);
      const candidate = setItems.find((it) => !seenWords.has(normalizeSpellingWordKey(it.word)));
      if (candidate) {
        seenWords.add(normalizeSpellingWordKey(candidate.word));
        picked.push(candidate);
      }
    }
    pass += 1;
  }

  return deterministicShuffle(picked, seed * 53 + 7);
}

/**
 * Zero-duplicate Progressive Full-Level Sweep selector:
 * Prioritizes words NEVER tested yet (`attempts === 0`) so daily sessions sweep 100% of the Bee
 * level with zero wasted repeats!
 * If fewer than `count` untested words remain (e.g., final cleanup session), returns ONLY the
 * remaining untested words (or, if 100% already tested, prioritizes `need-review` words to help
 * push verified accuracy over the 85% / 95% certification bar!).
 */
export function buildProgressiveSweepItems(
  level: SpellingBeeLevel,
  player: Pick<PlayerState, 'spellingWordFlags' | 'spellingVerifiedWords'>,
  count: number,
  seed = 1,
): { items: SpellingItem[]; isFinalUntestedSweep: boolean; isReviewBoostSweep: boolean } {
  const allItems = getSpellingItemsByBeeLevel(level);
  const safeCount = Math.max(1, Math.min(allItems.length, Math.floor(count)));

  const untestedUnseen: SpellingItem[] = [];
  const untestedSelfKnown: SpellingItem[] = [];
  const untestedNeedReview: SpellingItem[] = [];
  const testedNeedReview: SpellingItem[] = [];

  for (const item of allItems) {
    const key = normalizeSpellingWordKey(item.word);
    const vRec = player.spellingVerifiedWords?.[key];
    const hasBeenTested = Boolean(vRec && vRec.attempts > 0);
    const status = getSpellingWordMasteryStatus(item.word, player);

    if (!hasBeenTested) {
      if (status === 'need-review') untestedNeedReview.push(item);
      else if (status === 'self-known') untestedSelfKnown.push(item);
      else untestedUnseen.push(item);
    } else if (status === 'need-review' || !vRec?.verified) {
      testedNeedReview.push(item);
    }
  }

  const totalUntested =
    untestedNeedReview.length + untestedUnseen.length + untestedSelfKnown.length;

  if (totalUntested > 0) {
    // Prioritize untested need-review -> untested unseen -> untested self-known (all strictly untested!)
    const pool = [
      ...deterministicShuffle(untestedNeedReview, seed * 11 + 1),
      ...deterministicShuffle(untestedUnseen, seed * 19 + 3),
      ...deterministicShuffle(untestedSelfKnown, seed * 29 + 5),
    ];
    const picked = pool.slice(0, Math.min(safeCount, pool.length));
    return {
      items: picked,
      isFinalUntestedSweep: picked.length >= totalUntested,
      isReviewBoostSweep: false,
    };
  }

  // All words in this level have been tested at least once -> boost remaining unverified/need-review words!
  if (testedNeedReview.length > 0) {
    const picked = deterministicShuffle(testedNeedReview, seed * 37 + 9).slice(
      0,
      Math.min(safeCount, testedNeedReview.length),
    );
    return {
      items: picked,
      isFinalUntestedSweep: false,
      isReviewBoostSweep: true,
    };
  }

  // 100% tested AND 100% verified -> offer a fresh championship refresher sample
  return {
    items: buildQuickDiagnosticItems(level, safeCount, seed),
    isFinalUntestedSweep: false,
    isReviewBoostSweep: false,
  };
}

/**
 * Builds a playable SpellingSet targeting the child's `need-review` words (5–10 words)
 * for direct launch inside `SpellingBeeView`.
 */
export function buildNeedReviewFocusSet(
  player: Pick<PlayerState, 'spellingWordFlags' | 'spellingVerifiedWords'>,
  levelFilter: 'all' | SpellingBeeLevel = 'all',
  maxCount = 8,
  seed = 1,
): SpellingSet | null {
  const pool =
    levelFilter === 'all' ? getAllSpellingItems() : getSpellingItemsByBeeLevel(levelFilter);
  const reviewItems = pool.filter(
    (item) => getSpellingWordMasteryStatus(item.word, player) === 'need-review',
  );
  if (reviewItems.length === 0) return null;

  const picked = deterministicShuffle(reviewItems, seed * 41 + 3).slice(
    0,
    Math.max(1, Math.min(maxCount, reviewItems.length)),
  );
  const levelLabel =
    levelFilter === 'one-bee'
      ? 'One Bee'
      : levelFilter === 'two-bee'
        ? 'Two Bee'
        : levelFilter === 'three-bee'
          ? 'Three Bee'
          : 'All Levels';

  return {
    id: SPELLING_FOCUS_REVIEW_SET_ID,
    tier: levelFilter === 'three-bee' ? 4 : levelFilter === 'one-bee' ? 2 : 3,
    beeLevel: levelFilter === 'all' ? 'two-bee' : levelFilter,
    title: `Targeted Weak Words · 不熟單字複習 (${picked.length})`,
    subtitle: `${levelLabel} 弱字加強 · 連續拼對 2 次就畢業成「✅ 考過已會」！`,
    badge: 'Weak-Word Drill',
    emblemCollectibleId: 'space-astro-corgi',
    items: picked,
  };
}

/**
 * Builds a playful surprise Spot-Check set from the child's `self-known` words (up to 10 words).
 * Passing upgrades words to true `verified`; missing demotes them immediately to `need-review`!
 */
export function buildSelfKnownSpotCheckSet(
  player: Pick<PlayerState, 'spellingWordFlags' | 'spellingVerifiedWords'>,
  levelFilter: 'all' | SpellingBeeLevel = 'all',
  maxCount = 10,
  seed = 1,
): SpellingSet | null {
  const pool =
    levelFilter === 'all' ? getAllSpellingItems() : getSpellingItemsByBeeLevel(levelFilter);
  const selfKnownItems = pool.filter(
    (item) => getSpellingWordMasteryStatus(item.word, player) === 'self-known',
  );
  if (selfKnownItems.length === 0) return null;

  const picked = deterministicShuffle(selfKnownItems, seed * 59 + 11).slice(
    0,
    Math.max(1, Math.min(maxCount, selfKnownItems.length)),
  );

  return {
    id: SPELLING_SPOTCHECK_SET_ID,
    tier: levelFilter === 'three-bee' ? 4 : levelFilter === 'one-bee' ? 2 : 3,
    beeLevel: levelFilter === 'all' ? 'two-bee' : levelFilter,
    title: `Spot-Check Challenge · 抽考「我會了」的字 (${picked.length})`,
    subtitle: '拼對立刻變成「✅ 考過已會」，拼錯就加進不熟清單再多練幾次！',
    badge: 'Spot-Check',
    emblemCollectibleId: 'critter-sprout-bunny',
    items: picked,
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

/**
 * Awards capped daily tokens (shared 60 Tokens/day cap across Diagnostic, Sweep, Focus Review,
 * and Spot-Check drills) to prevent token farming while rewarding honest daily progress.
 */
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
  const base = Math.max(5, Math.round(safeCorrect * 1.5));
  const highScoreBonus = pct >= 80 && safeCorrect >= 4 ? 10 : 0;
  return Math.min(40, base + highScoreBonus);
}

/**
 * Records a completed Quick Diagnostic or Progressive Sweep session:
 * 1. Applies per-word outcomes (`verified` vs `need-review`).
 * 2. Awards daily-capped encouragement tokens.
 * 3. Updates quick-check best score / attempt count.
 * 4. Evaluates 100% coverage + 85% Trophy / 95% Crown certification and awards one-time bonus!
 */
export function recordSpellingDiagnosticSession(
  state: PlayerState,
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
  const masteryBeforeClaim = computeBeeLevelMastery(input.level, nextState);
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

  const masteryAfter = computeBeeLevelMastery(input.level, nextState);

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

export interface OriginWeaknessStat {
  originId: SpellingOriginId;
  label: string;
  zhLabel: string;
  emoji: string;
  correct: number;
  total: number;
  missed: number;
  accuracyPct: number;
}

/**
 * Aggregates diagnostic/sweep outcomes by Language of Origin (sorted weakest first)
 * so both the child and parent immediately see which etymology families need focus.
 */
export function computeSessionOriginBreakdown(
  items: readonly SpellingItem[],
  outcomes: readonly SpellingWordOutcomeInput[],
): OriginWeaknessStat[] {
  const outcomeByWord = new Map<string, boolean>();
  for (const out of outcomes) {
    outcomeByWord.set(normalizeSpellingWordKey(out.word), out.firstTryCorrect);
  }

  const map = new Map<SpellingOriginId, { correct: number; total: number }>();
  for (const item of items) {
    const key = normalizeSpellingWordKey(item.word);
    if (!outcomeByWord.has(key)) continue;
    const prev = map.get(item.languageOfOrigin) ?? { correct: 0, total: 0 };
    prev.total += 1;
    if (outcomeByWord.get(key)) prev.correct += 1;
    map.set(item.languageOfOrigin, prev);
  }

  const rows: OriginWeaknessStat[] = [];
  for (const originId of ALL_SPELLING_ORIGIN_IDS) {
    const stat = map.get(originId);
    if (!stat || stat.total === 0) continue;
    const guide = SPELLING_ORIGIN_GUIDES[originId];
    rows.push({
      originId,
      label: guide.label,
      zhLabel: guide.zhLabel,
      emoji: guide.emoji,
      correct: stat.correct,
      total: stat.total,
      missed: stat.total - stat.correct,
      accuracyPct: Math.round((stat.correct / stat.total) * 100),
    });
  }

  return rows.sort((a, b) => a.accuracyPct - b.accuracyPct || b.missed - a.missed);
}

/**
 * Computes global weakest origins across all 450 built-in words based on `need-review` flags
 * (used in ParentView report).
 */
export function computeTopWeakOriginsForParent(
  player: Pick<PlayerState, 'spellingWordFlags' | 'spellingVerifiedWords'>,
  limit = 5,
): Array<{
  originId: SpellingOriginId;
  label: string;
  zhLabel: string;
  emoji: string;
  needReviewCount: number;
  verifiedCount: number;
  totalWords: number;
}> {
  const stats = new Map<
    SpellingOriginId,
    { needReviewCount: number; verifiedCount: number; totalWords: number }
  >();
  for (const item of getAllSpellingItems()) {
    const cur = stats.get(item.languageOfOrigin) ?? {
      needReviewCount: 0,
      verifiedCount: 0,
      totalWords: 0,
    };
    cur.totalWords += 1;
    const status = getSpellingWordMasteryStatus(item.word, player);
    if (status === 'need-review') cur.needReviewCount += 1;
    else if (status === 'verified') cur.verifiedCount += 1;
    stats.set(item.languageOfOrigin, cur);
  }

  return ALL_SPELLING_ORIGIN_IDS.map((originId) => {
    const cur = stats.get(originId) ?? { needReviewCount: 0, verifiedCount: 0, totalWords: 0 };
    const guide = SPELLING_ORIGIN_GUIDES[originId];
    return {
      originId,
      label: guide.label,
      zhLabel: guide.zhLabel,
      emoji: guide.emoji,
      ...cur,
    };
  })
    .filter((row) => row.needReviewCount > 0)
    .sort((a, b) => b.needReviewCount - a.needReviewCount || a.verifiedCount - b.verifiedCount)
    .slice(0, limit);
}

/**
 * Counts per-set mastery breakdown for all 90 built-in sets (used in SpellingHubView cards).
 */
export function getSpellingSetMasteryCounts(
  set: SpellingSet,
  player: Pick<PlayerState, 'spellingWordFlags' | 'spellingVerifiedWords'>,
): {
  verified: number;
  needReview: number;
  selfKnown: number;
  unseen: number;
  total: number;
} {
  let verified = 0;
  let needReview = 0;
  let selfKnown = 0;
  let unseen = 0;
  for (const item of set.items) {
    const st = getSpellingWordMasteryStatus(item.word, player);
    if (st === 'verified') verified += 1;
    else if (st === 'need-review') needReview += 1;
    else if (st === 'self-known') selfKnown += 1;
    else unseen += 1;
  }
  return { verified, needReview, selfKnown, unseen, total: set.items.length };
}

export function getGlobalSpellingFlagCounts(
  player: Pick<PlayerState, 'spellingWordFlags' | 'spellingVerifiedWords'>,
): {
  totalWords: number;
  verified: number;
  needReview: number;
  selfKnown: number;
  unseen: number;
} {
  let verified = 0;
  let needReview = 0;
  let selfKnown = 0;
  let unseen = 0;
  let totalWords = 0;
  for (const set of ENGLISH_SPELLING_SETS) {
    for (const item of set.items) {
      totalWords += 1;
      const st = getSpellingWordMasteryStatus(item.word, player);
      if (st === 'verified') verified += 1;
      else if (st === 'need-review') needReview += 1;
      else if (st === 'self-known') selfKnown += 1;
      else unseen += 1;
    }
  }
  return { totalWords, verified, needReview, selfKnown, unseen };
}
