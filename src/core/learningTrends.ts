/**
 * Flexible Date-Range & Multi-Track Learning Trend Engine (QuestVault + OneStudy+).
 *
 * Reads from `buildEffectiveDailyLog(player)` (combining 2-year `archivedDailyLog` + live
 * `runHistory`, `externalCourses`, and `delayedReviews` with zero double-counting) and
 * auto-buckets arbitrary date ranges (14d, 30d, 2 months, 1 quarter, 6 months, all-time,
 * or any parent-chosen start..end window) into Day / Week / Month chart bars.
 */

import { buildEffectiveDailyLog, MAX_DAILY_LEARNING_LOG_DAYS } from './dailyLedger';
import { getLocalDateKey } from './date';
import type {
  DailyLearningLogEntry,
  ExternalSubjectId,
  PlayerState,
  SubjectId,
} from './types';

export type TrendRangePreset = '14d' | '30d' | '60d' | '90d' | '180d' | 'all' | 'custom';
export type TrendScope = 'combined' | 'questvault' | 'onestudy';
export type TrendGranularity = 'day' | 'week' | 'month';

export interface FlexibleTrendBucket {
  key: string;
  label: string;
  rangeLabel: string;
  primaryCount: number;
  /** Secondary stacked slice (e.g., OneStudy+ items in 'combined', or +3d delayed reviews in 'onestudy') */
  secondaryCount: number;
  linePct: number | null;
  questRuns: number;
  soloQuestRuns: number;
  assistedQuestRuns: number;
  extLessonsDone: number;
  extVerified: number;
  extDelayedDone: number;
  activeDays: number;
}

export interface FlexibleLearningTrend {
  scope: TrendScope;
  preset: TrendRangePreset;
  granularity: TrendGranularity;
  startDate: string;
  endDate: string;
  totalDays: number;
  earliestRecordDate: string | null;
  latestRecordDate: string | null;
  hasAnyHistory: boolean;
  buckets: FlexibleTrendBucket[];
  maxBucketCount: number;
  /** Tells chart legend whether the green curve shows QuestVault accuracy, OneStudy+ scores, or verified rate */
  lineMetricLabelZh: string;
  // Summary KPIs over [startDate..endDate]
  activeDays: number;
  longestStreakInRange: number;
  totalQuestRuns: number;
  soloQuestRuns: number;
  assistedQuestRuns: number;
  questAvgAccuracyPct: number | null;
  totalExtLessons: number;
  extVerifiedCount: number;
  extDelayedDoneCount: number;
  extAvgQuizScorePct: number | null;
  extVerifiedRatePct: number | null;
  totalTokensEarned: number;
  questBySubject: Record<SubjectId, number>;
  extBySubject: Record<ExternalSubjectId, number>;
}

const DATE_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseLocalDateKey(dateKey: string): Date | null {
  const m = DATE_KEY_RE.exec(dateKey.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(y, mo - 1, d, 12, 0, 0, 0);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) {
    return null;
  }
  return dt;
}

function addDaysLocal(base: Date, delta: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta, 12, 0, 0, 0);
}

function diffDaysInclusive(start: Date, end: Date): number {
  const ms = end.getTime() - start.getTime();
  return Math.max(1, Math.round(ms / (24 * 60 * 60 * 1000)) + 1);
}

export function resolveTrendDateRange(
  preset: TrendRangePreset,
  opts: {
    customStartDate?: string;
    customEndDate?: string;
    earliestRecordDate: string | null;
    now: Date;
  },
): { startDate: string; endDate: string; startObj: Date; endObj: Date } {
  const todayObj = new Date(opts.now.getFullYear(), opts.now.getMonth(), opts.now.getDate(), 12, 0, 0, 0);
  const todayKey = getLocalDateKey(todayObj);

  if (preset === 'custom') {
    let sObj = opts.customStartDate ? parseLocalDateKey(opts.customStartDate) : null;
    let eObj = opts.customEndDate ? parseLocalDateKey(opts.customEndDate) : null;
    if (!eObj) eObj = todayObj;
    if (!sObj) sObj = addDaysLocal(eObj, -29);
    if (sObj.getTime() > eObj.getTime()) {
      const tmp = sObj;
      sObj = eObj;
      eObj = tmp;
    }
    // Cap arbitrary custom range at 2 years (730 days) for snappy rendering
    if (diffDaysInclusive(sObj, eObj) > MAX_DAILY_LEARNING_LOG_DAYS) {
      sObj = addDaysLocal(eObj, -(MAX_DAILY_LEARNING_LOG_DAYS - 1));
    }
    return {
      startDate: getLocalDateKey(sObj),
      endDate: getLocalDateKey(eObj),
      startObj: sObj,
      endObj: eObj,
    };
  }

  if (preset === 'all') {
    const earliestObj = opts.earliestRecordDate ? parseLocalDateKey(opts.earliestRecordDate) : null;
    let sObj =
      earliestObj && earliestObj.getTime() <= todayObj.getTime()
        ? earliestObj
        : addDaysLocal(todayObj, -29);
    if (diffDaysInclusive(sObj, todayObj) > MAX_DAILY_LEARNING_LOG_DAYS) {
      sObj = addDaysLocal(todayObj, -(MAX_DAILY_LEARNING_LOG_DAYS - 1));
    }
    return {
      startDate: getLocalDateKey(sObj),
      endDate: todayKey,
      startObj: sObj,
      endObj: todayObj,
    };
  }

  const presetDays: Record<Exclude<TrendRangePreset, 'all' | 'custom'>, number> = {
    '14d': 14,
    '30d': 30,
    '60d': 60,
    '90d': 90,
    '180d': 180,
  };
  const days = presetDays[preset] ?? 14;
  const sObj = addDaysLocal(todayObj, -(days - 1));
  return {
    startDate: getLocalDateKey(sObj),
    endDate: todayKey,
    startObj: sObj,
    endObj: todayObj,
  };
}

interface RawBucketAcc {
  key: string;
  label: string;
  rangeLabel: string;
  questRuns: number;
  soloQuestRuns: number;
  assistedQuestRuns: number;
  questAccSum: number;
  questAccCount: number;
  extLessonsDone: number;
  extVerified: number;
  extDelayedDone: number;
  extScoreSum: number;
  extScoreCount: number;
  activeDays: number;
}

function isDayActiveForScope(entry: DailyLearningLogEntry | undefined, scope: TrendScope): boolean {
  if (!entry) return false;
  const q = entry.runs > 0;
  const e = (entry.extLessonsDone ?? 0) > 0 || (entry.extDelayedDone ?? 0) > 0;
  if (scope === 'questvault') return q;
  if (scope === 'onestudy') return e;
  return q || e;
}

export function computeFlexibleLearningTrend(
  player: Pick<PlayerState, 'runHistory' | 'archivedDailyLog' | 'externalCourses' | 'delayedReviews'>,
  options: {
    preset?: TrendRangePreset;
    customStartDate?: string;
    customEndDate?: string;
    scope?: TrendScope;
    now?: Date;
  } = {},
): FlexibleLearningTrend {
  const now = options.now ?? new Date();
  const scope: TrendScope = options.scope ?? 'combined';
  const preset: TrendRangePreset = options.preset ?? '14d';

  const effectiveLog = buildEffectiveDailyLog(player);
  const allRecordedKeys = Array.from(effectiveLog.keys()).sort();
  const earliestRecordDate = allRecordedKeys.length > 0 ? allRecordedKeys[0] : null;
  const latestRecordDate =
    allRecordedKeys.length > 0 ? allRecordedKeys[allRecordedKeys.length - 1] : null;

  const { startDate, endDate, startObj, endObj } = resolveTrendDateRange(preset, {
    customStartDate: options.customStartDate,
    customEndDate: options.customEndDate,
    earliestRecordDate,
    now,
  });
  const totalDays = diffDaysInclusive(startObj, endObj);
  const granularity: TrendGranularity =
    totalDays <= 21 ? 'day' : totalDays <= 120 ? 'week' : 'month';

  const spansMultipleYears = startObj.getFullYear() !== endObj.getFullYear();

  // Accumulate KPIs & buckets across every calendar day in [startObj..endObj]
  let activeDays = 0;
  let longestStreakInRange = 0;
  let runningStreak = 0;
  let totalQuestRuns = 0;
  let soloQuestRuns = 0;
  let assistedQuestRuns = 0;
  let questAccSum = 0;
  let questAccCount = 0;
  let totalExtLessons = 0;
  let extVerifiedCount = 0;
  let extDelayedDoneCount = 0;
  let extScoreSum = 0;
  let extScoreCount = 0;
  let totalTokensEarned = 0;
  const questBySubject: Record<SubjectId, number> = { english: 0, math: 0, chinese: 0 };
  const extBySubject: Record<ExternalSubjectId, number> = {
    chinese: 0,
    math: 0,
    science: 0,
    social: 0,
    life: 0,
    english: 0,
  };

  const bucketMap = new Map<string, RawBucketAcc>();
  const bucketOrder: string[] = [];

  for (let offset = 0; offset < totalDays; offset += 1) {
    const dt = addDaysLocal(startObj, offset);
    const dk = getLocalDateKey(dt);
    const entry = effectiveLog.get(dk);

    let bKey: string;
    let bLabel: string;
    let bRangeLabel: string;

    if (granularity === 'day') {
      bKey = dk;
      bLabel = `${dt.getMonth() + 1}/${dt.getDate()}`;
      bRangeLabel = dk;
    } else if (granularity === 'week') {
      const weekIdx = Math.floor(offset / 7);
      const wStart = addDaysLocal(startObj, weekIdx * 7);
      const wEnd = addDaysLocal(startObj, Math.min(totalDays - 1, weekIdx * 7 + 6));
      bKey = `w-${weekIdx}`;
      bLabel = `${wStart.getMonth() + 1}/${wStart.getDate()}`;
      bRangeLabel = `${wStart.getMonth() + 1}/${wStart.getDate()}–${wEnd.getMonth() + 1}/${wEnd.getDate()}`;
    } else {
      const y = dt.getFullYear();
      const m = dt.getMonth() + 1;
      bKey = `${y}-${String(m).padStart(2, '0')}`;
      bLabel = spansMultipleYears ? `${String(y).slice(2)}/${m}月` : `${m}月`;
      bRangeLabel = `${y}年${m}月`;
    }

    let acc = bucketMap.get(bKey);
    if (!acc) {
      acc = {
        key: bKey,
        label: bLabel,
        rangeLabel: bRangeLabel,
        questRuns: 0,
        soloQuestRuns: 0,
        assistedQuestRuns: 0,
        questAccSum: 0,
        questAccCount: 0,
        extLessonsDone: 0,
        extVerified: 0,
        extDelayedDone: 0,
        extScoreSum: 0,
        extScoreCount: 0,
        activeDays: 0,
      };
      bucketMap.set(bKey, acc);
      bucketOrder.push(bKey);
    }

    const dayActive = isDayActiveForScope(entry, scope);
    if (dayActive) {
      activeDays += 1;
      runningStreak += 1;
      if (runningStreak > longestStreakInRange) longestStreakInRange = runningStreak;
      acc.activeDays += 1;
    } else {
      runningStreak = 0;
    }

    if (entry) {
      totalQuestRuns += entry.runs;
      soloQuestRuns += entry.soloRuns;
      assistedQuestRuns += entry.assistedRuns;
      questAccSum += entry.accuracySum;
      questAccCount += entry.accuracyCount;
      totalTokensEarned += entry.tokensEarned;
      if (entry.bySubject) {
        for (const [sub, cnt] of Object.entries(entry.bySubject)) {
          if (sub in questBySubject && typeof cnt === 'number') {
            questBySubject[sub as SubjectId] += cnt;
          }
        }
      }

      const extL = entry.extLessonsDone ?? 0;
      const extV = entry.extVerified ?? 0;
      const extD = entry.extDelayedDone ?? 0;
      const extSS = entry.extQuizScoreSum ?? 0;
      const extSC = entry.extQuizScoreCount ?? 0;
      totalExtLessons += extL;
      extVerifiedCount += extV;
      extDelayedDoneCount += extD;
      extScoreSum += extSS;
      extScoreCount += extSC;
      if (entry.extBySubject) {
        for (const [sub, cnt] of Object.entries(entry.extBySubject)) {
          if (sub in extBySubject && typeof cnt === 'number') {
            extBySubject[sub as ExternalSubjectId] += cnt;
          }
        }
      }

      acc.questRuns += entry.runs;
      acc.soloQuestRuns += entry.soloRuns;
      acc.assistedQuestRuns += entry.assistedRuns;
      acc.questAccSum += entry.accuracySum;
      acc.questAccCount += entry.accuracyCount;
      acc.extLessonsDone += extL;
      acc.extVerified += extV;
      acc.extDelayedDone += extD;
      acc.extScoreSum += extSS;
      acc.extScoreCount += extSC;
    }
  }

  // Decide OneStudy+ line metric cleanly across the whole chart (scores if any exist, else parent verified rate)
  const useOneStudyScores = extScoreCount > 0;
  const lineMetricLabelZh =
    scope === 'questvault'
      ? '平均正確率 (%)'
      : scope === 'onestudy'
        ? useOneStudyScores
          ? '小考／抽考平均 (%)'
          : '家長真懂認證率 (%)'
        : '綜合平均分數 (%)';

  let maxBucketCount = 0;
  const buckets: FlexibleTrendBucket[] = bucketOrder.map((k) => {
    const a = bucketMap.get(k)!;
    const extTotal = a.extLessonsDone + a.extDelayedDone;
    let primaryCount = 0;
    let secondaryCount = 0;
    let linePct: number | null = null;

    if (scope === 'questvault') {
      primaryCount = a.questRuns;
      secondaryCount = 0;
      linePct = a.questAccCount > 0 ? Math.round(a.questAccSum / a.questAccCount) : null;
    } else if (scope === 'onestudy') {
      primaryCount = extTotal;
      secondaryCount = a.extDelayedDone;
      if (useOneStudyScores) {
        linePct = a.extScoreCount > 0 ? Math.round(a.extScoreSum / a.extScoreCount) : null;
      } else {
        linePct = a.extLessonsDone > 0 ? Math.round((a.extVerified / a.extLessonsDone) * 100) : null;
      }
    } else {
      primaryCount = a.questRuns + extTotal;
      secondaryCount = extTotal;
      const sum = a.questAccSum + a.extScoreSum;
      const cnt = a.questAccCount + a.extScoreCount;
      linePct = cnt > 0 ? Math.round(sum / cnt) : null;
    }

    if (primaryCount > maxBucketCount) maxBucketCount = primaryCount;

    return {
      key: a.key,
      label: a.label,
      rangeLabel: a.rangeLabel,
      primaryCount,
      secondaryCount,
      linePct,
      questRuns: a.questRuns,
      soloQuestRuns: a.soloQuestRuns,
      assistedQuestRuns: a.assistedQuestRuns,
      extLessonsDone: a.extLessonsDone,
      extVerified: a.extVerified,
      extDelayedDone: a.extDelayedDone,
      activeDays: a.activeDays,
    };
  });

  return {
    scope,
    preset,
    granularity,
    startDate,
    endDate,
    totalDays,
    earliestRecordDate,
    latestRecordDate,
    hasAnyHistory: allRecordedKeys.length > 0,
    buckets,
    maxBucketCount,
    lineMetricLabelZh,
    activeDays,
    longestStreakInRange,
    totalQuestRuns,
    soloQuestRuns,
    assistedQuestRuns,
    questAvgAccuracyPct: questAccCount > 0 ? Math.round(questAccSum / questAccCount) : null,
    totalExtLessons,
    extVerifiedCount,
    extDelayedDoneCount,
    extAvgQuizScorePct: extScoreCount > 0 ? Math.round(extScoreSum / extScoreCount) : null,
    extVerifiedRatePct:
      totalExtLessons > 0 ? Math.round((extVerifiedCount / totalExtLessons) * 100) : null,
    totalTokensEarned,
    questBySubject,
    extBySubject,
  };
}
