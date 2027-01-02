import { isoToLocalDateKey } from '../../core/date';
import type {
  PlayerState,
  SpellingDiagnosticRecord,
  SpellingDiagnosticSessionSize,
  SpellingExamMilestonePct,
  SpellingExamPlan,
  SpellingMockBeeResult,
  SpellingPronouncerVoicePref,
  SpellingVerifiedRecord,
  SpellingWordFlag,
} from '../../core/types';
import type { SpellingBeeLevel } from './spellingOrigins';
import { CUSTOM_SPELLING_WORD_RE, type SpellingItem } from './spellingTypes';

export type SpellingWordMasteryStatus =
  | 'verified'
  | 'need-review'
  | 'self-known'
  | 'unseen';

export type SpellingDiagnosticMode =
  | 'quick'
  | 'sweep'
  | 'daily-prep'
  | 'mock-stage'
  | 'mistake-retest';
export type SpellingOutcomeSource =
  | 'standard'
  | 'diagnostic'
  | 'sweep'
  | 'review-focus'
  | 'spot-check'
  | 'daily-prep'
  | 'oral-pronouncer'
  | 'mock-stage'
  | 'mistake-retest';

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

export const SPELLING_SRS_BASE_DAYS = [1, 3, 7, 14] as const;
export const SPELLING_SRS_TROUBLE_DAYS = [1, 2, 5, 10] as const;
export const SPELLING_EXAM_DAILY_BONUS = 15;
export const SPELLING_EXAM_MILESTONE_REWARDS: Record<SpellingExamMilestonePct, number> = {
  25: 25,
  50: 35,
  75: 50,
  100: 80,
};
export const SPELLING_EXAM_MILESTONES: readonly SpellingExamMilestonePct[] = [25, 50, 75, 100];
export const SPELLING_DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
export const MAX_SPELLING_MOCK_HISTORY = 20;

export const SPELLING_FOCUS_REVIEW_SET_ID = 'spelling-focus-review';
export const SPELLING_SPOTCHECK_SET_ID = 'spelling-spotcheck-review';
export const SPELLING_EXAM_PREP_PREFIX = 'spelling-exam-prep';

export function isDynamicSpellingDrillSetId(setId: string): boolean {
  return setId === SPELLING_FOCUS_REVIEW_SET_ID || setId === SPELLING_SPOTCHECK_SET_ID;
}

export function isSpellingExamPrepSetId(setId: string): boolean {
  return setId === SPELLING_EXAM_PREP_PREFIX || setId.startsWith(`${SPELLING_EXAM_PREP_PREFIX}:`);
}

export function makeSpellingExamPrepQuestId(dayIndex: 1 | 2 | 3 | 4 | 5): string {
  return `${SPELLING_EXAM_PREP_PREFIX}:d${dayIndex}`;
}

export function normalizeSpellingWordKey(word: string): string {
  return word
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ');
}

export function buildFallbackSpellingItem(wordKey: string): SpellingItem {
  const clean = normalizeSpellingWordKey(wordKey);
  return {
    id: `retest-fallback-${clean}`,
    word: clean,
    syllables: clean,
    partOfSpeech: 'noun',
    languageOfOrigin: 'latin',
    ruleTag: 'Custom Retest',
    trickyPart: '',
    definition: `Listen carefully and spell (${clean.length} letters).`,
    contextSentence: 'Please spell ___ carefully.',
    memoryTip: 'Listen carefully and break the word into syllables.',
    isUnenrichedCustom: true,
  };
}

export function isValidSpellingDateKey(dateKey: unknown): dateKey is string {
  if (typeof dateKey !== 'string' || !SPELLING_DATE_KEY_RE.test(dateKey)) return false;
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** DST-safe local calendar day difference: `toKey - fromKey` in whole days */
export function daysBetweenSpellingDateKeys(fromKey: string, toKey: string): number {
  if (!isValidSpellingDateKey(fromKey) || !isValidSpellingDateKey(toKey)) return 0;
  const [y1, m1, d1] = fromKey.split('-').map(Number);
  const [y2, m2, d2] = toKey.split('-').map(Number);
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((utc2 - utc1) / 86_400_000);
}

/** DST-safe YYYY-MM-DD addition */
export function addDaysToSpellingDateKey(dateKey: string, days: number): string {
  if (!isValidSpellingDateKey(dateKey)) return dateKey;
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + Math.trunc(days)));
  const ny = dt.getUTCFullYear();
  const nm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const nd = String(dt.getUTCDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

/**
 * Computes the next Exam-Aware SRS review date (`YYYY-MM-DD`):
 * - Normal intervals: 1 -> 3 -> 7 -> 14 days
 * - Chronic trouble words (`missedCount >= 2`): tighter 1 -> 2 -> 5 -> 10 days
 * - Exam taper compression: within 14 days of `examDate`, dynamically compresses intervals
 *   so words resurface before exam day and NEVER schedule past `examDate`.
 */
export function computeNextSpellingReviewDate(params: {
  srsLevel: number;
  missedCount: number;
  todayKey: string;
  examDate?: string;
}): string {
  const level = Math.max(1, Math.min(4, Math.floor(params.srsLevel)));
  const table = params.missedCount >= 2 ? SPELLING_SRS_TROUBLE_DAYS : SPELLING_SRS_BASE_DAYS;
  let intervalDays: number = table[level - 1];

  if (params.examDate && isValidSpellingDateKey(params.examDate) && isValidSpellingDateKey(params.todayKey)) {
    const daysLeft = daysBetweenSpellingDateKeys(params.todayKey, params.examDate);
    if (daysLeft >= 1 && daysLeft <= 7) {
      intervalDays = Math.min(intervalDays, Math.max(1, Math.floor(daysLeft / 2)));
    } else if (daysLeft >= 8 && daysLeft <= 14) {
      intervalDays = Math.min(intervalDays, Math.max(1, Math.floor(daysLeft * 0.6)));
    }
    if (daysLeft >= 1 && intervalDays > daysLeft) {
      intervalDays = daysLeft;
    }
  }

  return addDaysToSpellingDateKey(params.todayKey, intervalDays);
}

/**
 * Returns true if an already-`verified` spelling word is due for an Exam-Aware SRS freshness check.
 * - Keeps the child's green `verified` bar intact (no discouraging regression) while surfacing
 *   aging or historically tricky words into daily review queues.
 * - Gracefully handles legacy records lacking `nextReviewDate` by inferring from `lastTestedAt`.
 * - In the final 5 days before `examDate`, pulls back any word with prior misses or only 1 streak
 *   that hasn't been confirmed in the last 3 days.
 */
export function isSpellingWordDueForReview(
  word: string,
  player: Pick<PlayerState, 'spellingWordFlags' | 'spellingVerifiedWords' | 'spellingExamPlan'>,
  todayKey: string,
  examDateOverride?: string,
): boolean {
  if (!isValidSpellingDateKey(todayKey)) return false;
  if (getSpellingWordMasteryStatus(word, player) !== 'verified') return false;
  const key = normalizeSpellingWordKey(word);
  const rec = player.spellingVerifiedWords?.[key];
  if (!rec || !rec.verified) return false;

  if (rec.nextReviewDate && isValidSpellingDateKey(rec.nextReviewDate)) {
    if (rec.nextReviewDate <= todayKey) return true;
  } else {
    const lastDate = isoToLocalDateKey(rec.lastTestedAt);
    if (isValidSpellingDateKey(lastDate)) {
      const syntheticLevel = Math.max(1, Math.min(4, rec.consecutiveCorrect || 1));
      const table = (rec.missedCount ?? 0) >= 2 ? SPELLING_SRS_TROUBLE_DAYS : SPELLING_SRS_BASE_DAYS;
      const syntheticDue = addDaysToSpellingDateKey(lastDate, table[syntheticLevel - 1]);
      if (syntheticDue <= todayKey) return true;
    }
  }

  const examDate = examDateOverride ?? player.spellingExamPlan?.examDate;
  if (examDate && isValidSpellingDateKey(examDate)) {
    const daysLeft = daysBetweenSpellingDateKeys(todayKey, examDate);
    if (daysLeft >= 0 && daysLeft <= 5 && ((rec.missedCount ?? 0) >= 1 || rec.consecutiveCorrect <= 1)) {
      const lastDate = isoToLocalDateKey(rec.lastTestedAt);
      if (isValidSpellingDateKey(lastDate) && daysBetweenSpellingDateKeys(lastDate, todayKey) >= 3) {
        return true;
      }
    }
  }

  return false;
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
  if (!key || !CUSTOM_SPELLING_WORD_RE.test(key)) return state;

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
        srsLevel: 0,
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

export function setSpellingExamPlan(
  state: PlayerState,
  plan: SpellingExamPlan,
): PlayerState {
  const prev = state.spellingExamPlan;
  // Preserve historical claims & mockHistory when updating the same exam event; reset claims when starting a brand-new exam date/title
  const isSameEvent =
    Boolean(prev) &&
    prev!.examDate === plan.examDate &&
    prev!.title.trim().toLowerCase() === plan.title.trim().toLowerCase();

  const mergedPlan: SpellingExamPlan = {
    ...plan,
    claimedMilestones: plan.claimedMilestones ?? (isSameEvent ? prev?.claimedMilestones : undefined),
    mockHistory: plan.mockHistory ?? (isSameEvent ? prev?.mockHistory : undefined),
    dailyPrepTracker: plan.dailyPrepTracker ?? (isSameEvent ? prev?.dailyPrepTracker : undefined),
    pronouncerVoicePref: plan.pronouncerVoicePref ?? prev?.pronouncerVoicePref,
  };

  return {
    ...state,
    spellingExamPlan: mergedPlan,
  };
}

export function clearSpellingExamPlan(state: PlayerState): PlayerState {
  if (!state.spellingExamPlan) return state;
  const next = { ...state };
  delete next.spellingExamPlan;
  return next;
}

export function updateSpellingPronouncerVoicePref(
  state: PlayerState,
  pref: SpellingPronouncerVoicePref,
): PlayerState {
  if (!state.spellingExamPlan) return state;
  return {
    ...state,
    spellingExamPlan: {
      ...state.spellingExamPlan,
      pronouncerVoicePref: { ...pref },
    },
  };
}

export function appendSpellingMockBeeResult(
  state: PlayerState,
  result: SpellingMockBeeResult,
): PlayerState {
  if (!state.spellingExamPlan) return state;
  const prevHistory = state.spellingExamPlan.mockHistory ?? [];
  const nextHistory = [
    {
      ...result,
      missedWords: result.missedWords.slice(0, 25),
    },
    ...prevHistory.filter((h) => h.id !== result.id),
  ].slice(0, MAX_SPELLING_MOCK_HISTORY);

  return {
    ...state,
    spellingExamPlan: {
      ...state.spellingExamPlan,
      mockHistory: nextHistory,
    },
  };
}

export const SPELLING_EXAM_MILESTONE_COOLDOWN_DAYS = 30;

export function isSpellingMilestoneOnCooldown(
  milestone: SpellingExamMilestonePct,
  claimedDates: Partial<Record<SpellingExamMilestonePct, string>> | undefined,
  todayKey: string,
): boolean {
  const claimedAt = claimedDates?.[milestone];
  if (!claimedAt || !isValidSpellingDateKey(claimedAt) || !isValidSpellingDateKey(todayKey)) {
    return false;
  }
  const diffDays = daysBetweenSpellingDateKeys(claimedAt, todayKey);
  return diffDays < SPELLING_EXAM_MILESTONE_COOLDOWN_DAYS;
}

export function updateSpellingExamDailyProgress(
  state: PlayerState,
  input: {
    todayKey: string;
    practicedWordsCount: number;
    newWordsCount: number;
    reviewedWordsCount: number;
    dailyTarget: number;
  },
): { state: PlayerState; dailyBonusAwarded: number } {
  const plan = state.spellingExamPlan;
  if (!plan || !isValidSpellingDateKey(input.todayKey)) {
    return { state, dailyBonusAwarded: 0 };
  }
  const addPracticed = Math.max(0, Math.floor(input.practicedWordsCount));
  const addNew = Math.max(0, Math.floor(input.newWordsCount));
  const addReview = Math.max(0, Math.floor(input.reviewedWordsCount));
  if (addPracticed === 0 && addNew === 0 && addReview === 0) {
    return { state, dailyBonusAwarded: 0 };
  }

  const prevTracker =
    plan.dailyPrepTracker?.dateKey === input.todayKey
      ? plan.dailyPrepTracker
      : {
          dateKey: input.todayKey,
          wordsPracticed: 0,
          newWordsSwept: 0,
          reviewWordsDone: 0,
          dailyBonusClaimed: false,
        };

  const nextPracticed = prevTracker.wordsPracticed + addPracticed;
  const nextNew = prevTracker.newWordsSwept + addNew;
  const nextReview = prevTracker.reviewWordsDone + addReview;
  const target = Math.max(1, Math.floor(input.dailyTarget));

  const alreadyClaimedToday =
    Boolean(prevTracker.dailyBonusClaimed) || state.spellingExamDailyBonusDateKey === input.todayKey;
  const shouldAwardDailyBonus = !alreadyClaimedToday && nextPracticed >= target;
  const dailyBonusAwarded = shouldAwardDailyBonus ? SPELLING_EXAM_DAILY_BONUS : 0;

  return {
    dailyBonusAwarded,
    state: {
      ...state,
      tokens: state.tokens + dailyBonusAwarded,
      ...(alreadyClaimedToday || shouldAwardDailyBonus
        ? { spellingExamDailyBonusDateKey: input.todayKey }
        : {}),
      spellingExamPlan: {
        ...plan,
        dailyPrepTracker: {
          dateKey: input.todayKey,
          wordsPracticed: nextPracticed,
          newWordsSwept: nextNew,
          reviewWordsDone: nextReview,
          ...(alreadyClaimedToday || shouldAwardDailyBonus ? { dailyBonusClaimed: true } : {}),
        },
      },
    },
  };
}

export interface SpellingNeedReviewStats {
  todayCount: number;
  totalCount: number;
  todayMissedKeys: string[];
  allNeedReviewKeys: string[];
}

/**
 * Zero-catalog helper summarizing all currently flagged `need-review` spelling words,
 * separated into words missed today (`lastMissedAt` on `todayKey`) vs all accumulated
 * need-review words (sorted: missed today first -> highest `missedCount` -> most recent miss).
 */
export function getSpellingNeedReviewStats(
  player: Pick<PlayerState, 'spellingWordFlags' | 'spellingVerifiedWords'>,
  todayKey: string,
): SpellingNeedReviewStats {
  const flags = player.spellingWordFlags ?? {};
  const verified = player.spellingVerifiedWords ?? {};
  const validToday = isValidSpellingDateKey(todayKey);

  const entries: Array<{
    key: string;
    missedToday: boolean;
    missedCount: number;
    lastMissedMs: number;
  }> = [];

  for (const [rawKey, flag] of Object.entries(flags)) {
    if (flag !== 'need-review') continue;
    const key = normalizeSpellingWordKey(rawKey);
    if (!key) continue;
    const rec = verified[key];
    const lastMissedDate = rec?.lastMissedAt ? isoToLocalDateKey(rec.lastMissedAt) : '';
    const missedToday = Boolean(validToday && lastMissedDate === todayKey);
    const lastMissedMs = rec?.lastMissedAt ? Date.parse(rec.lastMissedAt) || 0 : 0;
    entries.push({
      key,
      missedToday,
      missedCount: rec?.missedCount ?? 0,
      lastMissedMs,
    });
  }

  entries.sort(
    (a, b) =>
      Number(b.missedToday) - Number(a.missedToday) ||
      b.missedCount - a.missedCount ||
      b.lastMissedMs - a.lastMissedMs ||
      a.key.localeCompare(b.key),
  );

  const allNeedReviewKeys = entries.map((e) => e.key);
  const todayMissedKeys = entries.filter((e) => e.missedToday).map((e) => e.key);
  return {
    todayCount: todayMissedKeys.length,
    totalCount: allNeedReviewKeys.length,
    todayMissedKeys,
    allNeedReviewKeys,
  };
}

export interface SpellingWordOutcomeInput {
  word: string;
  firstTryCorrect: boolean;
  /** True when answered via letter-tile taps; false when blind-typed via keyboard */
  usedTiles?: boolean;
}

export interface ApplySpellingOutcomesOptions {
  todayKey?: string;
  examDate?: string;
  isOralOrStage?: boolean;
  /** Default input mode for outcomes that don't specify `usedTiles` per-item */
  usedTiles?: boolean;
}

export interface ApplySpellingOutcomesResult {
  state: PlayerState;
  graduatedWords: string[];
  /** Need-review words passed 1/2 times via letter tiles (still need 1 more pass or 1 blind pass) */
  progressedWords: string[];
  newlyFlaggedReviewWords: string[];
}

export function applySpellingWordOutcomes(
  state: PlayerState,
  outcomes: readonly SpellingWordOutcomeInput[],
  source: SpellingOutcomeSource,
  nowIso = new Date().toISOString(),
  options?: ApplySpellingOutcomesOptions,
): ApplySpellingOutcomesResult {
  if (outcomes.length === 0) {
    return { state, graduatedWords: [], progressedWords: [], newlyFlaggedReviewWords: [] };
  }

  const nextFlags: Record<string, SpellingWordFlag> = { ...(state.spellingWordFlags ?? {}) };
  const nextVerified: Record<string, SpellingVerifiedRecord> = {
    ...(state.spellingVerifiedWords ?? {}),
  };
  const graduatedWords: string[] = [];
  const progressedWords: string[] = [];
  const newlyFlaggedReviewWords: string[] = [];

  const resolvedTodayKey =
    options?.todayKey && isValidSpellingDateKey(options.todayKey)
      ? options.todayKey
      : isoToLocalDateKey(nowIso);
  const resolvedExamDate = options?.examDate ?? state.spellingExamPlan?.examDate;
  const isOralOrStage =
    Boolean(options?.isOralOrStage) || source === 'oral-pronouncer' || source === 'mock-stage';

  for (const out of outcomes) {
    const key = normalizeSpellingWordKey(out.word);
    if (!key || !CUSTOM_SPELLING_WORD_RE.test(key)) continue;

    const prevRec = nextVerified[key];
    const attempts = (prevRec?.attempts ?? 0) + 1;
    const wasNeedReview = nextFlags[key] === 'need-review';
    const prevMissed = prevRec?.missedCount ?? 0;
    const prevOral = prevRec?.oralVerifiedCount ?? 0;

    if (!out.firstTryCorrect) {
      nextFlags[key] = 'need-review';
      nextVerified[key] = {
        attempts,
        verified: false,
        consecutiveCorrect: 0,
        lastTestedAt: nowIso,
        missedCount: prevMissed + 1,
        lastMissedAt: nowIso,
        srsLevel: 0,
        ...(isValidSpellingDateKey(resolvedTodayKey) ? { nextReviewDate: resolvedTodayKey } : {}),
        ...(prevOral > 0 ? { oralVerifiedCount: prevOral } : {}),
      };
      if (!wasNeedReview) {
        newlyFlaggedReviewWords.push(key);
      }
      continue;
    }

    const nextStreak = (prevRec?.consecutiveCorrect ?? 0) + 1;
    const nextOral = prevOral + (isOralOrStage ? 1 : 0);
    const itemUsedTiles = out.usedTiles ?? options?.usedTiles;
    const requiresTwoPassGraduation =
      wasNeedReview &&
      !isOralOrStage &&
      (itemUsedTiles === true || (source === 'review-focus' && itemUsedTiles !== false));

    if (requiresTwoPassGraduation) {
      if (nextStreak >= REVIEW_GRADUATION_STREAK) {
        delete nextFlags[key];
        const nextSrs = 1;
        const nextReviewDate = isValidSpellingDateKey(resolvedTodayKey)
          ? computeNextSpellingReviewDate({
              srsLevel: nextSrs,
              missedCount: prevMissed,
              todayKey: resolvedTodayKey,
              examDate: resolvedExamDate,
            })
          : undefined;
        const prevHadFullVerify = Boolean(prevRec?.verified && !prevRec.tileOnly) || nextOral > 0;
        const nextTileOnly = itemUsedTiles === true && !prevHadFullVerify ? true : undefined;
        nextVerified[key] = {
          attempts,
          verified: true,
          consecutiveCorrect: nextStreak,
          lastTestedAt: nowIso,
          ...(prevMissed > 0 ? { missedCount: prevMissed } : {}),
          ...(prevRec?.lastMissedAt ? { lastMissedAt: prevRec.lastMissedAt } : {}),
          srsLevel: nextSrs,
          ...(nextReviewDate ? { nextReviewDate } : {}),
          ...(nextOral > 0 ? { oralVerifiedCount: nextOral } : {}),
          ...(nextTileOnly ? { tileOnly: true } : {}),
        };
        graduatedWords.push(key);
      } else {
        nextVerified[key] = {
          attempts,
          verified: false,
          consecutiveCorrect: nextStreak,
          lastTestedAt: nowIso,
          ...(prevMissed > 0 ? { missedCount: prevMissed } : {}),
          ...(prevRec?.lastMissedAt ? { lastMissedAt: prevRec.lastMissedAt } : {}),
          srsLevel: 0,
          ...(isValidSpellingDateKey(resolvedTodayKey) ? { nextReviewDate: resolvedTodayKey } : {}),
          ...(prevOral > 0 ? { oralVerifiedCount: prevOral } : {}),
        };
        progressedWords.push(key);
      }
    } else {
      const wasDue =
        !prevRec?.verified ||
        wasNeedReview ||
        !prevRec.nextReviewDate ||
        (isValidSpellingDateKey(resolvedTodayKey) && prevRec.nextReviewDate <= resolvedTodayKey) ||
        isSpellingWordDueForReview(key, state, resolvedTodayKey, resolvedExamDate);

      delete nextFlags[key];
      const prevSrs = prevRec?.srsLevel ?? (prevRec?.verified ? 1 : 0);
      const nextSrs = wasDue ? Math.min(4, Math.max(1, prevSrs + 1)) : Math.max(1, prevSrs);
      const nextReviewDate =
        wasDue && isValidSpellingDateKey(resolvedTodayKey)
          ? computeNextSpellingReviewDate({
              srsLevel: nextSrs,
              missedCount: prevMissed,
              todayKey: resolvedTodayKey,
              examDate: resolvedExamDate,
            })
          : prevRec?.nextReviewDate;
      const isExplicitBlind = itemUsedTiles === false || isOralOrStage;
      const prevHadFullVerify =
        isExplicitBlind || Boolean(prevRec?.verified && !prevRec.tileOnly) || nextOral > 0;
      const nextTileOnly =
        (itemUsedTiles === true || (source === 'standard' && !isExplicitBlind)) && !prevHadFullVerify
          ? true
          : undefined;

      nextVerified[key] = {
        attempts,
        verified: true,
        consecutiveCorrect: nextStreak,
        lastTestedAt: nowIso,
        ...(prevMissed > 0 ? { missedCount: prevMissed } : {}),
        ...(prevRec?.lastMissedAt ? { lastMissedAt: prevRec.lastMissedAt } : {}),
        srsLevel: nextSrs,
        ...(nextReviewDate ? { nextReviewDate } : {}),
        ...(nextOral > 0 ? { oralVerifiedCount: nextOral } : {}),
        ...(nextTileOnly ? { tileOnly: true } : {}),
      };
      if (wasNeedReview) {
        graduatedWords.push(key);
      }
    }
  }

  return {
    graduatedWords,
    progressedWords,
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
  dailyBonusAwarded?: number;
  totalTokensAwarded: number;
  remainingDailyCap: number;
  newlyUnlockedTier: 'trophy' | 'crown' | null;
  masteryAfter: BeeLevelMasterySummary;
  graduatedWords: string[];
  /** Need-review words passed 1/2 via letter tiles (still need 1 more pass or 1 blind pass) */
  progressedWords?: string[];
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
    isStrictBlind?: boolean;
  },
): SpellingDiagnosticRewardResult {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const totalCount = input.outcomes.length;
  const correctCount = input.outcomes.filter((o) => o.firstTryCorrect).length;
  const accuracyPct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  const outcomeSource: SpellingOutcomeSource =
    input.mode === 'quick'
      ? 'diagnostic'
      : input.mode === 'daily-prep'
        ? 'daily-prep'
        : input.mode === 'mock-stage'
          ? 'mock-stage'
          : input.mode === 'mistake-retest'
            ? 'mistake-retest'
            : 'sweep';

  const outcomeApplied = applySpellingWordOutcomes(
    state,
    input.outcomes,
    outcomeSource,
    nowIso,
    {
      todayKey: input.todayKey,
      examDate: state.spellingExamPlan?.examDate,
      isOralOrStage: input.mode === 'mock-stage' || Boolean(input.isStrictBlind),
    },
  );

  const rawSessionTokens = calculateDiagnosticRawSessionTokens(correctCount, totalCount);
  const cappedRes = awardCappedSpellingDiagnosticTokens(
    outcomeApplied.state,
    rawSessionTokens,
    input.todayKey,
  );

  let nextState = cappedRes.state;
  const masteryBeforeClaim = computeBeeLevelMasteryFromItems(input.level, levelItems, nextState);
  const isBuiltInLevelMode = input.mode === 'quick' || input.mode === 'sweep';

  let certificationBonusAwarded = 0;
  let newlyUnlockedTier: 'trophy' | 'crown' | null = null;

  if (isBuiltInLevelMode) {
    const prevDiag: SpellingDiagnosticRecord = nextState.spellingDiagnostics?.[input.level] ?? {
      bestQuickPct: 0,
      quickAttempts: 0,
    };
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
  }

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
    progressedWords: outcomeApplied.progressedWords,
    newlyFlaggedReviewWords: outcomeApplied.newlyFlaggedReviewWords,
  };
}
