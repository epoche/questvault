import { getLocalDateKey, isoToLocalDateKey } from '../../core/date';
import type {
  PlayerState,
  SpellingExamMilestonePct,
  SpellingExamPlan,
} from '../../core/types';
import type { SpellingBeeLevel } from './spellingOrigins';
import {
  getAllSpellingItems,
  getSpellingItemLookup,
  getSpellingSetsByBeeLevel,
} from './spellingSets';
import {
  addDaysToSpellingDateKey,
  buildFallbackSpellingItem,
  daysBetweenSpellingDateKeys,
  getSpellingNeedReviewStats,
  getSpellingWordGraduationStreak,
  getSpellingWordMasteryStatus,
  isSpellingMilestoneOnCooldown,
  isSpellingWordDueForReview,
  isValidSpellingDateKey,
  normalizeSpellingWordKey,
  SPELLING_EXAM_MILESTONES,
  SPELLING_EXAM_MILESTONE_REWARDS,
  type SpellingWordMasteryStatus,
} from './spellingStateHelpers';
import {
  CUSTOM_SPELLING_WORD_RE,
  customSpellingRecordToSet,
  type SpellingItem,
} from './spellingTypes';

export type SpellingExamPhase = 'sweep' | 'taper' | 'exam-day' | 'post-exam';
export type SpellingExamPaceStatus = 'completed' | 'ahead' | 'on-track' | 'behind';
export type SpellingPronouncerQueueMode =
  | 'smart-priority'
  | 'weak-and-trouble'
  | 'self-known'
  | 'all-random';

export interface SpellingTroubleWordEntry {
  item: SpellingItem;
  status: SpellingWordMasteryStatus;
  dueForReview: boolean;
  missedCount: number;
  attempts: number;
  consecutiveCorrect: number;
  oralVerifiedCount: number;
  nextReviewDate?: string;
  riskScore: number;
}

export interface SpellingExamDailyQuota {
  totalTarget: number;
  newWordsTarget: number;
  reviewWordsTarget: number;
  spotCheckTarget: number;
  comfortableCap: number;
  exceedsComfortableCap: boolean;
  /** Raw recommended new words/day needed to finish sweeping all untested words before taper buffer */
  requiredNewPerStudyDay: number;
}

export interface SpellingExamSnapshot {
  plan: SpellingExamPlan;
  todayKey: string;
  scopeLabelZh: string;
  totalWords: number;
  daysUntilExam: number;
  phase: SpellingExamPhase;
  phaseLabelZh: string;
  /** Effective study days remaining BEFORE the final taper review buffer */
  effectiveSweepStudyDaysLeft: number;
  /** Effective study days remaining all the way to examDate */
  effectiveTotalStudyDaysLeft: number;
  /** Verified AND not currently due for SRS review */
  freshVerifiedCount: number;
  /** Verified BUT due for Exam-Aware SRS freshness confirmation */
  dueReviewCount: number;
  /** Total verified (freshVerifiedCount + dueReviewCount) */
  verifiedCount: number;
  needReviewCount: number;
  selfKnownCount: number;
  unseenCount: number;
  testedCount: number;
  untestedCount: number;
  /** Count of words verified at least once via Oral Pronouncer or tile-free Mock Stage */
  oralVerifiedCount: number;
  /** Count of fresh verified words passed ONLY via letter-tile mode (capped at 0.65 weight until blind/oral verified) */
  tileOnlyVerifiedCount: number;
  /** Words becoming SRS-due in the next 3 days (tomorrow..+3d) */
  upcomingDue3DaysCount: number;
  /** Honest weighted exam readiness score (0..100); self-known and tile-only taps cannot reach 100% */
  readinessPct: number;
  /** Expected readiness % today along [planStartDate .. examDate] */
  expectedReadinessPct: number;
  paceStatus: SpellingExamPaceStatus;
  dailyQuota: SpellingExamDailyQuota;
  todayProgress: {
    practiced: number;
    newWordsSwept: number;
    reviewWordsDone: number;
    remaining: number;
    goalMet: boolean;
    bonusClaimed: boolean;
  };
  /** Highest readiness milestone (25/50/75/100) currently reached and unclaimed */
  claimableMilestones: SpellingExamMilestonePct[];
  claimedMilestones: SpellingExamMilestonePct[];
  /** High-risk trouble / weak / due words sorted most urgent first */
  troubleWords: SpellingTroubleWordEntry[];
  /** All deduplicated target SpellingItems in this exam scope */
  targetItems: SpellingItem[];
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

export function resolvePlanBuiltInLevels(plan: SpellingExamPlan): SpellingBeeLevel[] {
  if (plan.scopeMode === 'one-bee') return ['one-bee'];
  if (plan.scopeMode === 'one-two-bee') return ['one-bee', 'two-bee'];
  if (plan.scopeMode === 'all-builtin') return ['one-bee', 'two-bee', 'three-bee'];
  if (plan.scopeMode === 'custom-list') return [];
  const explicit = (plan.builtInLevels ?? []).filter(
    (l): l is SpellingBeeLevel => l === 'one-bee' || l === 'two-bee' || l === 'three-bee',
  );
  return explicit.length > 0 ? Array.from(new Set(explicit)) : ['one-bee', 'two-bee'];
}

/**
 * Resolves all unique target SpellingItems for a SpellingExamPlan (built-in Bee levels
 * and/or parent-imported 3–500 word official school competition lists), preserving built-in
 * rich metadata and layering any custom zhMeaning/definitions cleanly.
 */
export function resolveExamTargetItems(
  plan: SpellingExamPlan,
  player: Pick<PlayerState, 'customSpellingSets'>,
): SpellingItem[] {
  const seen = new Map<string, SpellingItem>();
  const lookup = getSpellingItemLookup();

  // 1. Built-in Bee levels
  const levels = resolvePlanBuiltInLevels(plan);
  for (const lvl of levels) {
    for (const set of getSpellingSetsByBeeLevel(lvl)) {
      for (const item of set.items) {
        const key = normalizeSpellingWordKey(item.word);
        if (key && !seen.has(key)) {
          seen.set(key, item);
        }
      }
    }
  }

  // 2. Selected custom spelling sets (official school lists / weekly lists)
  if (plan.scopeMode === 'custom-list' || plan.scopeMode === 'combined') {
    const customRecords = player.customSpellingSets ?? [];
    const hasExplicitSelection = Array.isArray(plan.customSetIds);
    const wantedIds = new Set(plan.customSetIds ?? []);
    const selectedRecords = hasExplicitSelection
      ? customRecords.filter((r) => wantedIds.has(r.id))
      : customRecords.filter((r) => r.kind === 'competition');
    const fallbackRecords =
      selectedRecords.length > 0
        ? selectedRecords
        : plan.scopeMode === 'custom-list'
          ? customRecords.slice(0, 1)
          : hasExplicitSelection
            ? []
            : customRecords.slice(0, 1);

    for (const rec of fallbackRecords) {
      const playable = customSpellingRecordToSet(rec, lookup);
      for (const item of playable.items) {
        const key = normalizeSpellingWordKey(item.word);
        if (!key) continue;
        const existing = seen.get(key);
        if (!existing) {
          seen.set(key, item);
        } else if (item.zhMeaning && !existing.zhMeaning) {
          seen.set(key, { ...existing, zhMeaning: item.zhMeaning });
        }
      }
    }
  }

  // Graceful fallback if custom list was deleted so the exam UI never crashes with 0 words
  if (seen.size === 0) {
    for (const item of getSpellingSetsByBeeLevel('one-bee').flatMap((s) => s.items)) {
      const key = normalizeSpellingWordKey(item.word);
      if (key && !seen.has(key)) seen.set(key, item);
    }
  }

  return Array.from(seen.values());
}

export function buildExamScopeLabelZh(
  plan: SpellingExamPlan,
  player: Pick<PlayerState, 'customSpellingSets'>,
): string {
  const levels = resolvePlanBuiltInLevels(plan);
  const lvlLabel =
    levels.length === 3
      ? '全部內建三級'
      : levels.length === 2 && levels.includes('one-bee') && levels.includes('two-bee')
        ? 'One + Two Bee'
        : levels
            .map((l) => (l === 'one-bee' ? 'One Bee' : l === 'two-bee' ? 'Two Bee' : 'Three Bee'))
            .join(' + ');

  if (plan.scopeMode === 'custom-list' || plan.scopeMode === 'combined') {
    const wantedIds = new Set(plan.customSetIds ?? []);
    const matched = (player.customSpellingSets ?? []).filter((r) =>
      wantedIds.size > 0 ? wantedIds.has(r.id) : r.kind === 'competition',
    );
    const customLabel =
      matched.length === 1
        ? matched[0].title
        : matched.length > 1
          ? `${matched.length} 份學校字表`
          : '學校自訂字表';
    return plan.scopeMode === 'combined' && lvlLabel
      ? `${lvlLabel} ＋ ${customLabel}`
      : customLabel;
  }

  return lvlLabel || 'One Bee';
}

export function computeSpellingExamSnapshot(
  player: Pick<
    PlayerState,
    | 'spellingExamPlan'
    | 'spellingWordFlags'
    | 'spellingVerifiedWords'
    | 'customSpellingSets'
    | 'spellingExamDailyBonusDateKey'
    | 'spellingExamMilestoneClaimedDates'
  >,
  todayKey: string = getLocalDateKey(),
): SpellingExamSnapshot | null {
  const plan = player.spellingExamPlan;
  if (!plan || !isValidSpellingDateKey(plan.examDate)) return null;

  const targetItems = resolveExamTargetItems(plan, player);
  const totalWords = targetItems.length;
  const daysUntilExam = daysBetweenSpellingDateKeys(todayKey, plan.examDate);
  const taperBufferDays = Math.max(0, Math.min(21, Math.floor(plan.taperBufferDays ?? 5)));
  const studyDaysPerWeek =
    plan.studyDaysPerWeek === 4 || plan.studyDaysPerWeek === 6 ? plan.studyDaysPerWeek : 5;
  const comfortableCap = Math.max(5, Math.min(60, Math.floor(plan.dailyWordCap ?? 18)));

  let phase: SpellingExamPhase = 'sweep';
  let phaseLabelZh = '📘 全面掃描期';
  if (daysUntilExam < 0) {
    phase = 'post-exam';
    phaseLabelZh = '🏆 已完賽（可歸檔或開下一場）';
  } else if (daysUntilExam === 0) {
    phase = 'exam-day';
    phaseLabelZh = '🌟 比賽當天輕量暖身';
  } else if (daysUntilExam <= taperBufferDays) {
    phase = 'taper';
    phaseLabelZh = '🔥 考前緩衝總複習期';
  }

  const rawSweepDays = Math.max(0, daysUntilExam - taperBufferDays);
  const effectiveSweepStudyDaysLeft =
    rawSweepDays > 0 ? Math.max(1, Math.ceil((rawSweepDays * studyDaysPerWeek) / 7)) : 0;
  const effectiveTotalStudyDaysLeft =
    daysUntilExam > 0 ? Math.max(1, Math.ceil((daysUntilExam * studyDaysPerWeek) / 7)) : 0;

  const plus3DateKey = addDaysToSpellingDateKey(todayKey, 3);

  let freshVerifiedCount = 0;
  let dueReviewCount = 0;
  let needReviewCount = 0;
  let selfKnownCount = 0;
  let unseenCount = 0;
  let testedCount = 0;
  let oralVerifiedCount = 0;
  let tileOnlyVerifiedCount = 0;
  let upcomingDue3DaysCount = 0;
  let readinessPoints = 0;

  const troubleWords: SpellingTroubleWordEntry[] = [];

  for (const item of targetItems) {
    const key = normalizeSpellingWordKey(item.word);
    const vRec = player.spellingVerifiedWords?.[key];
    const attempts = vRec?.attempts ?? 0;
    const missedCount = vRec?.missedCount ?? 0;
    const consecutiveCorrect = vRec?.consecutiveCorrect ?? 0;
    const oralCount = vRec?.oralVerifiedCount ?? 0;
    if (attempts > 0) testedCount += 1;
    if (oralCount > 0) oralVerifiedCount += 1;

    const status = getSpellingWordMasteryStatus(item.word, player);
    const due = isSpellingWordDueForReview(item.word, player, todayKey, plan.examDate);

    if (status === 'verified') {
      const isTileOnly = Boolean(vRec?.tileOnly && oralCount === 0);
      if (isTileOnly) {
        tileOnlyVerifiedCount += 1;
      }
      if (due) {
        dueReviewCount += 1;
        readinessPoints += isTileOnly ? 0.5 : 0.65;
      } else {
        freshVerifiedCount += 1;
        if (isTileOnly) {
          // Letter-tile tap only: cap readiness contribution at 0.65 until confirmed by blind typing or oral stage
          readinessPoints += 0.65;
        } else {
          // Historically missed words with only 1 streak after miss get 0.85 until re-confirmed
          readinessPoints += missedCount > 0 && consecutiveCorrect <= 1 ? 0.85 : 1.0;
        }
        if (
          vRec?.nextReviewDate &&
          isValidSpellingDateKey(vRec.nextReviewDate) &&
          vRec.nextReviewDate > todayKey &&
          vRec.nextReviewDate <= plus3DateKey
        ) {
          upcomingDue3DaysCount += 1;
        }
      }
    } else if (status === 'need-review') {
      needReviewCount += 1;
      const gradStreak = getSpellingWordGraduationStreak(item.word, player);
      readinessPoints += gradStreak >= 1 ? 0.35 : 0.15;
    } else if (status === 'self-known') {
      selfKnownCount += 1;
      readinessPoints += 0.1;
    } else {
      unseenCount += 1;
    }

    // Track risk candidates (weak, due, or historically missed)
    if (status === 'need-review' || due || missedCount >= 1) {
      let riskScore = 0;
      if (status === 'need-review') riskScore += 100;
      if (due) riskScore += 60;
      riskScore += Math.min(80, missedCount * 22);
      if (oralCount === 0 && missedCount >= 1) riskScore += 12;
      if (vRec?.nextReviewDate && vRec.nextReviewDate < todayKey) {
        const overdueDays = Math.min(
          20,
          Math.max(0, daysBetweenSpellingDateKeys(vRec.nextReviewDate, todayKey)),
        );
        riskScore += overdueDays * 3;
      }
      troubleWords.push({
        item,
        status,
        dueForReview: due,
        missedCount,
        attempts,
        consecutiveCorrect,
        oralVerifiedCount: oralCount,
        nextReviewDate: vRec?.nextReviewDate,
        riskScore,
      });
    }
  }

  troubleWords.sort(
    (a, b) =>
      b.riskScore - a.riskScore ||
      b.missedCount - a.missedCount ||
      a.item.word.localeCompare(b.item.word),
  );

  const verifiedCount = freshVerifiedCount + dueReviewCount;
  const untestedCount = Math.max(0, totalWords - testedCount);
  const readinessPct =
    totalWords > 0 ? Math.min(100, Math.round((readinessPoints / totalWords) * 100)) : 0;

  // Expected readiness % along [planStartDate .. examDate] (aiming for ~92% by taper end, 100% by examDate)
  let expectedReadinessPct = 0;
  if (daysUntilExam <= 0) {
    expectedReadinessPct = 100;
  } else if (isValidSpellingDateKey(plan.planStartDate)) {
    const totalSpan = Math.max(1, daysBetweenSpellingDateKeys(plan.planStartDate, plan.examDate));
    const elapsed = Math.max(
      0,
      Math.min(totalSpan, daysBetweenSpellingDateKeys(plan.planStartDate, todayKey)),
    );
    expectedReadinessPct = Math.round((elapsed / totalSpan) * 100);
  }

  // Compute daily quota
  let requiredNewPerStudyDay = 0;
  let newWordsTarget = 0;
  let reviewWordsTarget = 0;
  let spotCheckTarget = 0;
  let totalTarget = 0;

  if (phase === 'exam-day') {
    reviewWordsTarget = Math.min(8, needReviewCount + dueReviewCount + Math.min(4, troubleWords.length));
    totalTarget = Math.max(5, Math.min(8, totalWords));
    reviewWordsTarget = Math.min(totalTarget, reviewWordsTarget);
  } else if (phase === 'post-exam') {
    totalTarget = Math.min(10, Math.max(5, needReviewCount + dueReviewCount));
    reviewWordsTarget = Math.min(totalTarget, needReviewCount + dueReviewCount);
  } else {
    const reviewPool = needReviewCount + dueReviewCount;
    if (phase === 'sweep') {
      requiredNewPerStudyDay =
        untestedCount > 0
          ? Math.ceil(untestedCount / Math.max(1, effectiveSweepStudyDaysLeft))
          : 0;
      const reviewBudget = Math.min(
        reviewPool,
        Math.max(4, Math.min(10, Math.round(comfortableCap * 0.4))),
      );
      reviewWordsTarget = reviewBudget;
      spotCheckTarget = selfKnownCount > 0 ? Math.min(2, selfKnownCount) : 0;
      const remainingRoomForNew = Math.max(
        4,
        comfortableCap - reviewWordsTarget - spotCheckTarget,
      );
      newWordsTarget =
        untestedCount > 0
          ? Math.min(untestedCount, Math.max(requiredNewPerStudyDay, Math.min(remainingRoomForNew, 10)))
          : 0;
      // Don't blow past comfortableCap when requiredNewPerStudyDay itself is modest
      if (requiredNewPerStudyDay <= remainingRoomForNew) {
        newWordsTarget = Math.min(untestedCount, Math.max(requiredNewPerStudyDay, Math.min(remainingRoomForNew, 8)));
      } else {
        newWordsTarget = Math.min(untestedCount, requiredNewPerStudyDay);
      }
      totalTarget = Math.max(
        Math.min(8, totalWords),
        Math.min(totalWords, newWordsTarget + reviewWordsTarget + spotCheckTarget),
      );
    } else {
      // Taper phase: prioritize clearing any leftover untested words + heavy weak/due drills
      requiredNewPerStudyDay =
        untestedCount > 0
          ? Math.ceil(untestedCount / Math.max(1, effectiveTotalStudyDaysLeft))
          : 0;
      newWordsTarget = Math.min(untestedCount, requiredNewPerStudyDay);
      spotCheckTarget = selfKnownCount > 0 ? Math.min(3, selfKnownCount) : 0;
      const desiredTotal = Math.min(totalWords, Math.max(12, comfortableCap));
      reviewWordsTarget = Math.min(
        reviewPool,
        Math.max(6, desiredTotal - newWordsTarget - spotCheckTarget),
      );
      totalTarget = Math.max(
        Math.min(10, totalWords),
        Math.min(totalWords, newWordsTarget + reviewWordsTarget + spotCheckTarget),
      );
    }
  }

  const exceedsComfortableCap = totalTarget > comfortableCap;

  // Pace status
  let paceStatus: SpellingExamPaceStatus = 'on-track';
  if (readinessPct >= 95 && untestedCount === 0 && needReviewCount === 0) {
    paceStatus = 'completed';
  } else if (
    exceedsComfortableCap ||
    (phase === 'taper' && untestedCount > 10) ||
    readinessPct + 10 < expectedReadinessPct
  ) {
    paceStatus = 'behind';
  } else if (readinessPct >= expectedReadinessPct + 10) {
    paceStatus = 'ahead';
  }

  const tracker =
    plan.dailyPrepTracker?.dateKey === todayKey
      ? plan.dailyPrepTracker
      : {
          dateKey: todayKey,
          wordsPracticed: 0,
          newWordsSwept: 0,
          reviewWordsDone: 0,
          dailyBonusClaimed: false,
        };

  const remainingToday = Math.max(0, totalTarget - tracker.wordsPracticed);
  const claimedSet = new Set<SpellingExamMilestonePct>(plan.claimedMilestones ?? []);
  for (const ms of SPELLING_EXAM_MILESTONES) {
    if (isSpellingMilestoneOnCooldown(ms, player.spellingExamMilestoneClaimedDates, todayKey)) {
      claimedSet.add(ms);
    }
  }
  const claimableMilestones = SPELLING_EXAM_MILESTONES.filter(
    (m) => readinessPct >= m && !claimedSet.has(m),
  );

  return {
    plan,
    todayKey,
    scopeLabelZh: buildExamScopeLabelZh(plan, player),
    totalWords,
    daysUntilExam,
    phase,
    phaseLabelZh,
    effectiveSweepStudyDaysLeft,
    effectiveTotalStudyDaysLeft,
    freshVerifiedCount,
    dueReviewCount,
    verifiedCount,
    needReviewCount,
    selfKnownCount,
    unseenCount,
    testedCount,
    untestedCount,
    oralVerifiedCount,
    tileOnlyVerifiedCount,
    upcomingDue3DaysCount,
    readinessPct,
    expectedReadinessPct,
    paceStatus,
    dailyQuota: {
      totalTarget,
      newWordsTarget,
      reviewWordsTarget,
      spotCheckTarget,
      comfortableCap,
      exceedsComfortableCap,
      requiredNewPerStudyDay,
    },
    todayProgress: {
      practiced: tracker.wordsPracticed,
      newWordsSwept: tracker.newWordsSwept,
      reviewWordsDone: tracker.reviewWordsDone,
      remaining: remainingToday,
      goalMet: tracker.wordsPracticed >= totalTarget && totalTarget > 0,
      bonusClaimed:
        Boolean(tracker.dailyBonusClaimed) || player.spellingExamDailyBonusDateKey === todayKey,
    },
    claimableMilestones,
    claimedMilestones: SPELLING_EXAM_MILESTONES.filter((m) => claimedSet.has(m)),
    troubleWords,
    targetItems,
  };
}

export interface DailyExamPrepBatch {
  items: SpellingItem[];
  newWordKeys: string[];
  reviewWordKeys: string[];
  spotCheckWordKeys: string[];
  targetCount: number;
}

/**
 * Builds today's zero-duplicate Daily Exam Prep batch mixing:
 * 1) Weak (`need-review`) words sorted by highest risk
 * 2) Exam-Aware SRS due freshness words
 * 3) Untested new words to stay on schedule before the taper buffer
 * 4) Up to 2–3 surprise spot-checks from `self-known` words
 */
export function buildDailyExamPrepBatch(
  player: Pick<
    PlayerState,
    | 'spellingExamPlan'
    | 'spellingWordFlags'
    | 'spellingVerifiedWords'
    | 'customSpellingSets'
  >,
  todayKey: string = getLocalDateKey(),
  seed = 1,
  maxOverride?: number,
): DailyExamPrepBatch {
  const snap = computeSpellingExamSnapshot(player, todayKey);
  if (!snap || snap.targetItems.length === 0) {
    return { items: [], newWordKeys: [], reviewWordKeys: [], spotCheckWordKeys: [], targetCount: 0 };
  }

  const batchCap = Math.max(
    1,
    Math.min(
      30,
      snap.targetItems.length,
      maxOverride ?? (snap.todayProgress.remaining > 0 ? snap.todayProgress.remaining : snap.dailyQuota.totalTarget),
    ),
  );

  const picked: SpellingItem[] = [];
  const seen = new Set<string>();
  const newWordKeys: string[] = [];
  const reviewWordKeys: string[] = [];
  const spotCheckWordKeys: string[] = [];

  const pushUnique = (item: SpellingItem, bucket: 'new' | 'review' | 'spot'): boolean => {
    const key = normalizeSpellingWordKey(item.word);
    if (!key || seen.has(key) || picked.length >= batchCap) return false;
    seen.add(key);
    picked.push(item);
    if (bucket === 'new') newWordKeys.push(key);
    else if (bucket === 'review') reviewWordKeys.push(key);
    else spotCheckWordKeys.push(key);
    return true;
  };

  // Bucket A: Need-review + SRS due words (up to review target, prioritized by riskScore)
  const reviewQuota = Math.min(
    batchCap,
    snap.phase === 'exam-day' ? batchCap : Math.max(4, snap.dailyQuota.reviewWordsTarget),
  );
  const weakAndDue = snap.troubleWords.filter((t) => t.status === 'need-review' || t.dueForReview);
  for (const entry of weakAndDue) {
    if (reviewWordKeys.length >= reviewQuota) break;
    pushUnique(entry.item, 'review');
  }

  // Bucket B: Untested new words (priority: untested need-review -> untested unseen -> untested self-known)
  if (snap.phase !== 'exam-day') {
    const untestedUnseen: SpellingItem[] = [];
    const untestedSelfKnown: SpellingItem[] = [];
    for (const item of snap.targetItems) {
      const key = normalizeSpellingWordKey(item.word);
      if (seen.has(key)) continue;
      const vRec = player.spellingVerifiedWords?.[key];
      if (vRec && vRec.attempts > 0) continue;
      const st = getSpellingWordMasteryStatus(item.word, player);
      if (st === 'self-known') untestedSelfKnown.push(item);
      else untestedUnseen.push(item);
    }

    const newTarget = Math.min(
      batchCap - picked.length,
      Math.max(snap.dailyQuota.newWordsTarget, batchCap - picked.length - snap.dailyQuota.spotCheckTarget),
    );
    const shuffledUnseen = deterministicShuffle(untestedUnseen, seed * 17 + 3);
    for (const item of shuffledUnseen) {
      if (newWordKeys.length >= newTarget) break;
      pushUnique(item, 'new');
    }

    // Bucket C: Surprise spot-check on self-known words
    const shuffledSelf = deterministicShuffle(untestedSelfKnown, seed * 29 + 7);
    const spotLimit = Math.max(snap.dailyQuota.spotCheckTarget, batchCap - picked.length);
    for (const item of shuffledSelf) {
      if (spotCheckWordKeys.length >= spotLimit && picked.length >= batchCap) break;
      if (spotCheckWordKeys.length >= Math.max(2, snap.dailyQuota.spotCheckTarget) && newWordKeys.length < newTarget) {
        break;
      }
      pushUnique(item, 'spot');
    }
  }

  // Bucket D: Fill any remaining room with trouble words, then oldest-tested words for championship polish
  if (picked.length < batchCap) {
    for (const entry of snap.troubleWords) {
      if (picked.length >= batchCap) break;
      pushUnique(entry.item, 'review');
    }
  }
  if (picked.length < batchCap) {
    const oldestFirst = [...snap.targetItems].sort((a, b) => {
      const aTs = Date.parse(player.spellingVerifiedWords?.[normalizeSpellingWordKey(a.word)]?.lastTestedAt ?? '') || 0;
      const bTs = Date.parse(player.spellingVerifiedWords?.[normalizeSpellingWordKey(b.word)]?.lastTestedAt ?? '') || 0;
      return aTs - bTs;
    });
    for (const item of oldestFirst) {
      if (picked.length >= batchCap) break;
      pushUnique(item, 'review');
    }
  }

  return {
    items: deterministicShuffle(picked, seed * 53 + 11),
    newWordKeys,
    reviewWordKeys,
    spotCheckWordKeys,
    targetCount: snap.dailyQuota.totalTarget,
  };
}

/**
 * Builds a realistic Mock Bee Stage batch:
 * - Warm-up words (40%) + mid-challenge/random scope words (35%) + high-risk trouble words (25%)
 * ordered gently from accessible to trickier so it feels like advancing rounds on stage!
 */
export function buildMockBeeBatch(
  player: Pick<
    PlayerState,
    | 'spellingExamPlan'
    | 'spellingWordFlags'
    | 'spellingVerifiedWords'
    | 'customSpellingSets'
  >,
  count = 15,
  seed = 1,
  todayKey: string = getLocalDateKey(),
): SpellingItem[] {
  const snap = computeSpellingExamSnapshot(player, todayKey);
  const pool = snap && snap.targetItems.length > 0 ? snap.targetItems : getAllSpellingItems();
  const safeCount = Math.max(1, Math.min(pool.length, Math.floor(count)));

  const picked: SpellingItem[] = [];
  const seen = new Set<string>();
  const add = (it: SpellingItem) => {
    const k = normalizeSpellingWordKey(it.word);
    if (!k || seen.has(k) || picked.length >= safeCount) return;
    seen.add(k);
    picked.push(it);
  };

  // High-risk trouble words (~30%)
  const riskTarget = Math.min(Math.ceil(safeCount * 0.3), snap?.troubleWords.length ?? 0);
  const riskPool = deterministicShuffle(
    (snap?.troubleWords ?? []).slice(0, Math.max(riskTarget * 2, 12)).map((t) => t.item),
    seed * 23 + 5,
  );
  const riskPicked: SpellingItem[] = [];
  for (const it of riskPool) {
    if (riskPicked.length >= riskTarget) break;
    const k = normalizeSpellingWordKey(it.word);
    if (!seen.has(k)) {
      seen.add(k);
      riskPicked.push(it);
    }
  }

  // General pool words for the rest
  const generalPool = deterministicShuffle(pool, seed * 41 + 9).filter(
    (it) => !seen.has(normalizeSpellingWordKey(it.word)),
  );
  const generalNeeded = Math.max(0, safeCount - riskPicked.length);
  const generalPicked = generalPool.slice(0, generalNeeded);

  // Order smoothly by word length / difficulty proxy so early rounds feel welcoming and late rounds ramp up
  const earlyWarmup = generalPicked
    .slice()
    .sort((a, b) => a.word.length - b.word.length);
  const splitIdx = Math.ceil(earlyWarmup.length * 0.6);
  const finalOrder = [
    ...earlyWarmup.slice(0, splitIdx),
    ...deterministicShuffle([...earlyWarmup.slice(splitIdx), ...riskPicked], seed * 71 + 3),
  ];

  // Safety deduplication
  seen.clear();
  for (const it of finalOrder) {
    add(it);
  }
  return picked;
}

/**
 * Builds an Oral Pronouncer queue for parent-led or solo oral spelling drills.
 */
export function buildPronouncerQueue(
  player: Pick<
    PlayerState,
    | 'spellingExamPlan'
    | 'spellingWordFlags'
    | 'spellingVerifiedWords'
    | 'customSpellingSets'
  >,
  mode: SpellingPronouncerQueueMode,
  count = 15,
  todayKey: string = getLocalDateKey(),
  seed = 1,
): SpellingItem[] {
  const snap = computeSpellingExamSnapshot(player, todayKey);
  const pool = snap && snap.targetItems.length > 0 ? snap.targetItems : getAllSpellingItems();
  const safeCount = Math.max(1, Math.min(pool.length, Math.floor(count)));

  if (mode === 'smart-priority' && snap) {
    const batch = buildDailyExamPrepBatch(player, todayKey, seed, safeCount);
    if (batch.items.length > 0) return batch.items;
  }

  if (mode === 'weak-and-trouble') {
    const stats = getSpellingNeedReviewStats(player, todayKey);
    const playableByKey = new Map<string, SpellingItem>();
    for (const it of pool) {
      const k = normalizeSpellingWordKey(it.word);
      if (k && !playableByKey.has(k)) playableByKey.set(k, it);
    }
    for (const it of getAllSpellingItems()) {
      const k = normalizeSpellingWordKey(it.word);
      if (k && !playableByKey.has(k)) playableByKey.set(k, it);
    }
    const customRecords = player.customSpellingSets ?? [];
    if (customRecords.length > 0) {
      const lookup = getSpellingItemLookup();
      for (const rec of customRecords) {
        for (const it of customSpellingRecordToSet(rec, lookup).items) {
          const k = normalizeSpellingWordKey(it.word);
          if (k && !playableByKey.has(k)) playableByKey.set(k, it);
        }
      }
    }

    const seenWeak = new Set<string>();
    const activeNeedReview: SpellingItem[] = [];
    for (const k of stats.allNeedReviewKeys) {
      if (!k || seenWeak.has(k)) continue;
      seenWeak.add(k);
      activeNeedReview.push(playableByKey.get(k) ?? buildFallbackSpellingItem(k));
    }

    const historicalTrouble: SpellingItem[] = [];
    const baseHistorical = snap
      ? snap.troubleWords.map((t) => t.item)
      : pool.filter((it) => {
          const rec = player.spellingVerifiedWords?.[normalizeSpellingWordKey(it.word)];
          return (rec?.missedCount ?? 0) >= 1;
        });
    for (const it of baseHistorical) {
      const k = normalizeSpellingWordKey(it.word);
      if (!k || seenWeak.has(k)) continue;
      seenWeak.add(k);
      historicalTrouble.push(it);
    }

    if (activeNeedReview.length > 0 || historicalTrouble.length > 0) {
      const targetLen = Math.min(safeCount, activeNeedReview.length + historicalTrouble.length);
      if (activeNeedReview.length >= targetLen) {
        return deterministicShuffle(
          activeNeedReview.slice(0, Math.max(targetLen * 2, 20)),
          seed * 31 + 1,
        ).slice(0, targetLen);
      }
      const remaining = targetLen - activeNeedReview.length;
      const topUp = deterministicShuffle(
        historicalTrouble.slice(0, Math.max(remaining * 2, 20)),
        seed * 31 + 7,
      ).slice(0, remaining);
      return deterministicShuffle([...activeNeedReview, ...topUp], seed * 31 + 1);
    }
  }

  if (mode === 'self-known') {
    const selfPool = pool.filter(
      (it) => getSpellingWordMasteryStatus(it.word, player) === 'self-known',
    );
    if (selfPool.length > 0) {
      return deterministicShuffle(selfPool, seed * 37 + 5).slice(
        0,
        Math.min(safeCount, selfPool.length),
      );
    }
  }

  return deterministicShuffle(pool, seed * 61 + 13).slice(0, safeCount);
}

/**
 * Claims a one-time readiness milestone reward (25 / 50 / 75 / 100%) on the active SpellingExamPlan.
 */
export function claimSpellingExamMilestone(
  state: PlayerState,
  milestone: SpellingExamMilestonePct,
  todayKey: string = getLocalDateKey(),
): { state: PlayerState; tokensAwarded: number } {
  const snap = computeSpellingExamSnapshot(state, todayKey);
  if (!snap || !state.spellingExamPlan) {
    return { state, tokensAwarded: 0 };
  }
  if (!snap.claimableMilestones.includes(milestone)) {
    return { state, tokensAwarded: 0 };
  }
  const reward = SPELLING_EXAM_MILESTONE_REWARDS[milestone];
  const nextClaimed = Array.from(
    new Set<SpellingExamMilestonePct>([...(state.spellingExamPlan.claimedMilestones ?? []), milestone]),
  ).sort((a, b) => a - b);

  return {
    tokensAwarded: reward,
    state: {
      ...state,
      tokens: state.tokens + reward,
      spellingExamMilestoneClaimedDates: {
        ...(state.spellingExamMilestoneClaimedDates ?? {}),
        [milestone]: todayKey,
      },
      spellingExamPlan: {
        ...state.spellingExamPlan,
        claimedMilestones: nextClaimed,
      },
    },
  };
}

/**
 * Counts how many words in the active exam scope were freshly verified or tested during
 * a specific ISO week window (for the Parent Weekly Report).
 */
export function countExamWordsTestedInWindow(
  player: Pick<
    PlayerState,
    | 'spellingExamPlan'
    | 'spellingWordFlags'
    | 'spellingVerifiedWords'
    | 'customSpellingSets'
  >,
  windowStartMs: number,
  windowEndMs: number,
): { testedInWeek: number; verifiedInWeek: number } {
  const plan = player.spellingExamPlan;
  if (!plan) return { testedInWeek: 0, verifiedInWeek: 0 };
  const items = resolveExamTargetItems(plan, player);
  let testedInWeek = 0;
  let verifiedInWeek = 0;
  for (const item of items) {
    const rec = player.spellingVerifiedWords?.[normalizeSpellingWordKey(item.word)];
    if (!rec) continue;
    const ts = Date.parse(rec.lastTestedAt);
    if (!Number.isFinite(ts) || ts < windowStartMs || ts >= windowEndMs) continue;
    testedInWeek += 1;
    if (rec.verified) verifiedInWeek += 1;
  }
  return { testedInWeek, verifiedInWeek };
}

/**
 * Generates an offline copy-paste AI prompt helping parents enrich school-specific words
 * not found in QuestVault's built-in 460-word Scripps catalog.
 */
export function buildUnenrichedWordsAiPrompt(words: readonly string[]): string {
  const unique = Array.from(
    new Set(
      words
        .map((w) => normalizeSpellingWordKey(w))
        .filter((w) => CUSTOM_SPELLING_WORD_RE.test(w)),
    ),
  ).slice(0, 80);
  if (unique.length === 0) return '';
  return [
    'Please enrich the following English Spelling Bee words for a Grade 4 student.',
    'Return ONLY plain lines (no markdown tables, no numbering, no extra commentary) in this exact 5-column pipe format:',
    'word | 台灣繁體中文意思(簡短自然) | kid-friendly English definition (never containing the target word) | context sentence with ___ replacing the target word | hyphen-syllables',
    '',
    'Example:',
    'necessary | 必要的、不可缺少的 | truly needed or essential | A warm coat is ___ when snow falls in winter. | nec-es-sar-y',
    '',
    `Words (${unique.length}):`,
    unique.join(', '),
  ].join('\n');
}

/** Helper checking whether a completed date key falls within the last N days */
export function getRecentExamVelocityPerDay(
  player: Pick<
    PlayerState,
    | 'spellingExamPlan'
    | 'spellingWordFlags'
    | 'spellingVerifiedWords'
    | 'customSpellingSets'
  >,
  todayKey: string = getLocalDateKey(),
  lookbackDays = 7,
): number {
  const plan = player.spellingExamPlan;
  if (!plan) return 0;
  const startKey = addDaysToSpellingDateKey(todayKey, -(Math.max(1, lookbackDays) - 1));
  const items = resolveExamTargetItems(plan, player);
  let recentCount = 0;
  for (const item of items) {
    const rec = player.spellingVerifiedWords?.[normalizeSpellingWordKey(item.word)];
    if (!rec) continue;
    const dk = isoToLocalDateKey(rec.lastTestedAt);
    if (isValidSpellingDateKey(dk) && dk >= startKey && dk <= todayKey) {
      recentCount += 1;
    }
  }
  return Math.round((recentCount / Math.max(1, lookbackDays)) * 10) / 10;
}

export interface WeeklyReportSpellingExamPayload {
  title: string;
  examDate: string;
  scopeLabelZh: string;
  daysUntilExam: number;
  phaseLabelZh: string;
  paceStatus: SpellingExamPaceStatus;
  totalWords: number;
  readinessPct: number;
  expectedReadinessPct: number;
  freshVerifiedCount: number;
  dueReviewCount: number;
  needReviewCount: number;
  selfKnownCount: number;
  untestedCount: number;
  oralVerifiedCount: number;
  dailyTarget: number;
  testedInWeek: number;
  verifiedInWeek: number;
  mockCountInWeek: number;
  bestMockAccuracyInWeek: number | null;
  topTroubleWords: Array<{
    word: string;
    syllables: string;
    zhMeaning?: string;
    missedCount: number;
    tagZh: string;
  }>;
}

/**
 * Builds Section 6 ("Spelling Bee 備賽進度與本週重點口考字") for the Parent Weekly Summary Report.
 * Lives inside `spellingExamEngine.ts` (lazy leaf chunk) so `weeklyReport.ts` stays zero-catalog.
 */
export function buildWeeklyReportSpellingExamSummary(
  player: Pick<
    PlayerState,
    | 'spellingExamPlan'
    | 'spellingWordFlags'
    | 'spellingVerifiedWords'
    | 'customSpellingSets'
  >,
  windowStartMs: number,
  windowEndMs: number,
  todayKey: string = getLocalDateKey(),
  zhLookup?: (word: string) => string | undefined,
): WeeklyReportSpellingExamPayload | undefined {
  const snap = computeSpellingExamSnapshot(player, todayKey);
  if (!snap) return undefined;

  const { testedInWeek, verifiedInWeek } = countExamWordsTestedInWindow(
    player,
    windowStartMs,
    windowEndMs,
  );
  const weekMocks = (snap.plan.mockHistory ?? []).filter((m) => {
    const ts = Date.parse(m.completedAt);
    return Number.isFinite(ts) && ts >= windowStartMs && ts < windowEndMs;
  });
  const bestMockAccuracyInWeek =
    weekMocks.length > 0 ? Math.max(...weekMocks.map((m) => m.accuracyPct)) : null;

  return {
    title: snap.plan.title,
    examDate: snap.plan.examDate,
    scopeLabelZh: snap.scopeLabelZh,
    daysUntilExam: snap.daysUntilExam,
    phaseLabelZh: snap.phaseLabelZh,
    paceStatus: snap.paceStatus,
    totalWords: snap.totalWords,
    readinessPct: snap.readinessPct,
    expectedReadinessPct: snap.expectedReadinessPct,
    freshVerifiedCount: snap.freshVerifiedCount,
    dueReviewCount: snap.dueReviewCount,
    needReviewCount: snap.needReviewCount,
    selfKnownCount: snap.selfKnownCount,
    untestedCount: snap.untestedCount,
    oralVerifiedCount: snap.oralVerifiedCount,
    dailyTarget: snap.dailyQuota.totalTarget,
    testedInWeek,
    verifiedInWeek,
    mockCountInWeek: weekMocks.length,
    bestMockAccuracyInWeek,
    topTroubleWords: snap.troubleWords.slice(0, 8).map((tw) => ({
      word: tw.item.word,
      syllables: tw.item.syllables,
      zhMeaning: tw.item.zhMeaning || zhLookup?.(tw.item.word),
      missedCount: tw.missedCount,
      tagZh: tw.status === 'need-review' ? '不熟' : tw.dueForReview ? '到期' : '頑固',
    })),
  };
}

