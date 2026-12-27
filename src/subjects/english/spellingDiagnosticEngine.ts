import type { PlayerState } from '../../core/types';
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
import {
  applySpellingWordOutcomes,
  awardCappedSpellingDiagnosticTokens,
  BEE_MASTERY_CROWN_PCT,
  BEE_MASTERY_CROWN_UPGRADE_BONUS,
  BEE_MASTERY_TROPHY_BONUS,
  BEE_MASTERY_TROPHY_PCT,
  calculateDiagnosticRawSessionTokens,
  computeBeeLevelMasteryFromItems,
  DEFAULT_SESSION_SIZE_BY_LEVEL,
  getSpellingWordGraduationStreak,
  getSpellingWordMasteryStatus,
  getTodaySpellingDiagnosticTokensEarned,
  isDynamicSpellingDrillSetId,
  normalizeSpellingWordKey,
  recordSpellingDiagnosticSessionFromItems,
  REVIEW_GRADUATION_STREAK,
  setSpellingPreferredSessionSize,
  setSpellingWordFlag,
  SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP,
  SPELLING_FOCUS_REVIEW_SET_ID,
  SPELLING_SESSION_SIZE_OPTIONS,
  SPELLING_SPOTCHECK_SET_ID,
  type ApplySpellingOutcomesResult,
  type BeeLevelMasterySummary,
  type SpellingDiagnosticMode,
  type SpellingDiagnosticRewardResult,
  type SpellingOutcomeSource,
  type SpellingWordMasteryStatus,
  type SpellingWordOutcomeInput,
} from './spellingStateHelpers';
import type { SpellingItem, SpellingSet } from './spellingTypes';

export {
  applySpellingWordOutcomes,
  awardCappedSpellingDiagnosticTokens,
  BEE_MASTERY_CROWN_PCT,
  BEE_MASTERY_CROWN_UPGRADE_BONUS,
  BEE_MASTERY_TROPHY_BONUS,
  BEE_MASTERY_TROPHY_PCT,
  calculateDiagnosticRawSessionTokens,
  computeBeeLevelMasteryFromItems,
  DEFAULT_SESSION_SIZE_BY_LEVEL,
  getSpellingWordGraduationStreak,
  getSpellingWordMasteryStatus,
  getTodaySpellingDiagnosticTokensEarned,
  isDynamicSpellingDrillSetId,
  normalizeSpellingWordKey,
  recordSpellingDiagnosticSessionFromItems,
  REVIEW_GRADUATION_STREAK,
  setSpellingPreferredSessionSize,
  setSpellingWordFlag,
  SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP,
  SPELLING_FOCUS_REVIEW_SET_ID,
  SPELLING_SESSION_SIZE_OPTIONS,
  SPELLING_SPOTCHECK_SET_ID,
  type ApplySpellingOutcomesResult,
  type BeeLevelMasterySummary,
  type SpellingDiagnosticMode,
  type SpellingDiagnosticRewardResult,
  type SpellingOutcomeSource,
  type SpellingWordMasteryStatus,
  type SpellingWordOutcomeInput,
};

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
  return computeBeeLevelMasteryFromItems(level, getSpellingItemsByBeeLevel(level), player);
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
  return recordSpellingDiagnosticSessionFromItems(
    state,
    getSpellingItemsByBeeLevel(input.level),
    input,
  );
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
