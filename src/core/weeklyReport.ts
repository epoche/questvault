import { EXPLORE_UNIT_META_LIST } from '../subjects/explore/exploreTypes';
import { getLocalDateKey, isoToLocalDateKey } from './date';
import {
  computeReturnTaiwanProgress,
  EXTERNAL_GRADE_LABELS,
  EXTERNAL_SUBJECT_META,
  getDueDelayedReviews,
  getPendingVoiceReviewLessons,
  type ReturnTaiwanProgressSummary,
} from './externalCourses';
import {
  countCrownExamWeeks,
  countPassedExamWeeks,
  getWeeklyExamRecord,
  resolveWeeklyExamConfig,
} from './exam/weeklyExamLedger';
import { collectWeeklyExamScope } from './exam/weeklyScopeCollector';
import {
  getIsoWeekKey,
  getNextWeekStartTimestamp,
  getWeekStartTimestamp,
  isArcadeQuestSetId,
} from './playerHelpers';
import { listPendingSoloChecks } from './soloCheck';
import type {
  DifficultyTier,
  PlayerState,
  ScheduleDayIndex,
  SchedulePaceId,
  SoloCheckEntry,
  SubjectId,
  WeeklyScheduleItem,
} from './types';
import {
  getNextIsoWeekKey,
  getRolloverProvenanceForItem,
  getScheduledItemCompletion,
  getWeekdayIndex,
  getWeeklyScheduleByKey,
  SCHEDULE_DAY_LABELS,
  SCHEDULE_DAYS,
  SCHEDULE_PACE_CATALOG,
} from './weeklySchedule';

import {
  generateWebhookSecret,
  MAX_WEBHOOK_URL_LENGTH,
  MAX_WEEKLY_REPORT_RECIPIENTS,
  parseRecipientsInput,
  sanitizeEmailAddress,
  sanitizeWebhookSecret,
  sanitizeWebhookUrl,
  sanitizeWeeklyReportEmailConfig,
  setWeeklyReportEmailConfig,
} from './weeklyReportConfig';

export {
  generateWebhookSecret,
  MAX_WEBHOOK_URL_LENGTH,
  MAX_WEEKLY_REPORT_RECIPIENTS,
  parseRecipientsInput,
  sanitizeEmailAddress,
  sanitizeWebhookSecret,
  sanitizeWebhookUrl,
  sanitizeWeeklyReportEmailConfig,
  setWeeklyReportEmailConfig,
};

export const MAX_MAILTO_URL_CHARS = 1950;
export const WEBHOOK_TIMEOUT_MS = 12_000;

const SUBJECT_LABEL_ZH: Record<SubjectId, string> = {
  english: '英文',
  math: '數學',
  chinese: '中文',
};

export interface WeeklyReportScheduleItem {
  id: string;
  questSetId: string;
  title: string;
  subjectId: SubjectId;
  subjectLabelZh: string;
  dayIndex: ScheduleDayIndex;
  dayLabelZh: string;
  originalDayIndex: ScheduleDayIndex;
  originalDayLabelZh: string;
  isExternal: boolean;
  kind: 'quest' | 'external' | 'delayed-review' | 'spelling-prep';
  carriedFromWeekKey?: string;
  deferredToWeekend: boolean;
  rolloverBadgeZh?: string;
  done: boolean;
  assisted: boolean;
  completedAt?: string;
}

export interface WeeklyReportNextWeekDay {
  dayIndex: ScheduleDayIndex;
  labelZh: string;
  shortZh: string;
  items: WeeklyReportScheduleItem[];
}

export interface WeeklyReportWeakSpot {
  word: string;
  subjectId: SubjectId;
  subjectLabelZh: string;
  tier: DifficultyTier;
  missed: number;
  seen: number;
  accuracyPct: number;
}

export interface WeeklyReportExternalLessonDone {
  courseTitle: string;
  lessonTitle: string;
  subjectLabelZh: string;
  verified: boolean;
  needsReview: boolean;
}

export interface WeeklyReportExamSummary {
  hasAttempt: boolean;
  passed: boolean;
  crown: boolean;
  bestScorePct: number;
  officialAttempts: number;
  reviewAttempts: number;
  totalPassedWeeks: number;
  totalCrownWeeks: number;
  blindSpotCount: number;
  passThresholdPct: number;
  crownThresholdPct: number;
}

export interface WeeklyReportSpellingExamSummary {
  title: string;
  examDate: string;
  scopeLabelZh: string;
  daysUntilExam: number;
  phaseLabelZh: string;
  paceStatus: 'completed' | 'ahead' | 'on-track' | 'behind';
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

export interface WeeklySummaryReport {
  generatedAt: string;
  todayKey: string;
  displayName: string;
  weekKey: string;
  weekRangeLabel: string;
  nextWeekKey: string;
  nextWeekRangeLabel: string;
  isWeekend: boolean;
  currentWeek: {
    hasSchedule: boolean;
    pace?: SchedulePaceId;
    paceLabelZh?: string;
    totalCount: number;
    completedCount: number;
    deferredToWeekendCount: number;
    rolledOverOrOverdueCount: number;
    upcomingCount: number;
    pct: number;
    completedItems: WeeklyReportScheduleItem[];
    deferredToWeekendItems: WeeklyReportScheduleItem[];
    rolledOverOrOverdueItems: WeeklyReportScheduleItem[];
    upcomingItems: WeeklyReportScheduleItem[];
    questVault: {
      runsThisWeek: number;
      soloRuns: number;
      assistedRuns: number;
      avgAccuracyPct: number;
      soloAvgAccuracyPct: number | null;
      tokensEarned: number;
      activeDays: number;
      bySubject: Record<SubjectId, number>;
    };
  };
  nextWeek: {
    hasSchedule: boolean;
    pace?: SchedulePaceId;
    paceLabelZh?: string;
    totalItems: number;
    questVaultCount: number;
    oneStudyCount: number;
    carryoverCount: number;
    days: WeeklyReportNextWeekDay[];
  };
  oneStudy: {
    watchedThisWeek: number;
    verifiedThisWeek: number;
    watchedLessonsThisWeek: WeeklyReportExternalLessonDone[];
    pendingVoiceCount: number;
    dueDelayedReviewCount: number;
    returnTaiwan: ReturnTaiwanProgressSummary;
  };
  weeklyExam: WeeklyReportExamSummary;
  spellingExam?: WeeklyReportSpellingExamSummary;
  attention: {
    pendingSoloCheckTotal: number;
    pendingSoloChecks: SoloCheckEntry[];
    weakSpotTotal: number;
    weakSpots: WeeklyReportWeakSpot[];
    writingCountThisWeek: number;
  };
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatSlashDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}/${m}/${day}`;
}

function formatWeekDateRange(weekStartMs: number): string {
  const mon = new Date(weekStartMs);
  const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6, 0, 0, 0, 0);
  return `${formatSlashDate(mon)} – ${formatSlashDate(sun)}`;
}

function isExternalScheduleItem(item: WeeklyScheduleItem): boolean {
  return item.kind === 'external' || item.kind === 'delayed-review';
}

function toReportScheduleItem(
  item: WeeklyScheduleItem,
  done: boolean,
  assisted: boolean,
  completedAt: string | undefined,
  rolloverBadgeZh: string | undefined,
): WeeklyReportScheduleItem {
  const origDay = item.originalDayIndex ?? item.dayIndex;
  return {
    id: item.id,
    questSetId: item.questSetId,
    title: item.title,
    subjectId: item.subjectId,
    subjectLabelZh: SUBJECT_LABEL_ZH[item.subjectId],
    dayIndex: item.dayIndex,
    dayLabelZh: SCHEDULE_DAY_LABELS[item.dayIndex]?.shortZh ?? `週${item.dayIndex}`,
    originalDayIndex: origDay,
    originalDayLabelZh: SCHEDULE_DAY_LABELS[origDay]?.shortZh ?? `週${origDay}`,
    isExternal: isExternalScheduleItem(item),
    kind: item.kind ?? 'quest',
    ...(item.carriedFromWeekKey ? { carriedFromWeekKey: item.carriedFromWeekKey } : {}),
    deferredToWeekend: Boolean(item.deferredToWeekend),
    ...(rolloverBadgeZh ? { rolloverBadgeZh } : {}),
    done,
    assisted,
    ...(completedAt ? { completedAt } : {}),
  };
}

function computeLightweightWeakSpots(
  wordMastery: PlayerState['wordMastery'],
  limit = 6,
): { total: number; items: WeeklyReportWeakSpot[] } {
  const rows: WeeklyReportWeakSpot[] = [];
  const exploreBuckets = new Map<
    string,
    {
      word: string;
      subjectId: SubjectId;
      tier: DifficultyTier;
      missed: number;
      seen: number;
      correctFirstTry: number;
    }
  >();

  for (const rec of Object.values(wordMastery)) {
    const recSubj: SubjectId = rec.subjectId ?? 'english';
    if (rec.missed <= 0 && rec.correctFirstTry >= rec.seen) continue;
    const isExploreKey = rec.word.trim().toLowerCase().startsWith('explore:');
    if (isExploreKey) {
      const parts = rec.word.split(':');
      const unitId = (parts[1] ?? '').trim();
      const unitMeta = EXPLORE_UNIT_META_LIST.find((u) => u.id === unitId);
      const displayWord = unitMeta
        ? `${unitMeta.domain === 'science' ? '自然' : '社會'}·${unitMeta.title}`
        : `探索題·${unitId}`;
      const key = `${recSubj}|${displayWord}`;
      const existing = exploreBuckets.get(key);
      if (existing) {
        existing.missed += rec.missed;
        existing.seen += rec.seen;
        existing.correctFirstTry += rec.correctFirstTry;
        if (rec.tier > existing.tier) existing.tier = rec.tier;
      } else {
        exploreBuckets.set(key, {
          word: displayWord,
          subjectId: recSubj,
          tier: rec.tier,
          missed: rec.missed,
          seen: rec.seen,
          correctFirstTry: rec.correctFirstTry,
        });
      }
      continue;
    }

    const accuracyPct = rec.seen > 0 ? Math.round((rec.correctFirstTry / rec.seen) * 100) : 0;
    rows.push({
      word: rec.word,
      subjectId: recSubj,
      subjectLabelZh: SUBJECT_LABEL_ZH[recSubj],
      tier: rec.tier,
      missed: rec.missed,
      seen: rec.seen,
      accuracyPct,
    });
  }

  for (const b of exploreBuckets.values()) {
    rows.push({
      word: b.word,
      subjectId: b.subjectId,
      subjectLabelZh: SUBJECT_LABEL_ZH[b.subjectId],
      tier: b.tier,
      missed: b.missed,
      seen: b.seen,
      accuracyPct: b.seen > 0 ? Math.round((b.correctFirstTry / b.seen) * 100) : 0,
    });
  }

  rows.sort((a, b) => {
    if (b.missed !== a.missed) return b.missed - a.missed;
    if (a.accuracyPct !== b.accuracyPct) return a.accuracyPct - b.accuracyPct;
    return b.seen - a.seen;
  });

  return {
    total: rows.length,
    items: rows.slice(0, limit),
  };
}

export function buildWeeklySummaryReport(
  player: PlayerState,
  now: Date = new Date(),
  options?: { spellingExam?: WeeklyReportSpellingExamSummary },
): WeeklySummaryReport {
  const generatedAt = now.toISOString();
  const todayKey = getLocalDateKey(now);
  const weekKey = getIsoWeekKey(now);
  const nextWeekKey = getNextIsoWeekKey(now);
  const weekStartMs = getWeekStartTimestamp(now);
  const weekEndMs = getNextWeekStartTimestamp(now);
  const weekday = getWeekdayIndex(now);
  const isWeekend = weekday >= 6;
  const effectiveDay = Math.min(5, weekday) as ScheduleDayIndex;

  const currentSchedule = getWeeklyScheduleByKey(player, weekKey);
  const completedItems: WeeklyReportScheduleItem[] = [];
  const deferredToWeekendItems: WeeklyReportScheduleItem[] = [];
  const rolledOverOrOverdueItems: WeeklyReportScheduleItem[] = [];
  const upcomingItems: WeeklyReportScheduleItem[] = [];

  if (currentSchedule) {
    const rolloverPolicy =
      currentSchedule.rolloverPolicy ?? player.scheduleRolloverPolicy ?? 'next-day';
    const sorted = [...currentSchedule.items].sort((a, b) => a.dayIndex - b.dayIndex);
    for (const item of sorted) {
      const status = getScheduledItemCompletion(item, player, weekStartMs, weekEndMs);
      const prov = getRolloverProvenanceForItem(item, {
        isWeekend,
        effectiveDay,
        done: status.done,
      });
      const entry = toReportScheduleItem(
        item,
        status.done,
        status.assisted,
        status.completedAt,
        prov.rolloverBadgeZh,
      );
      if (status.done) {
        completedItems.push(entry);
      } else if (
        item.deferredToWeekend ||
        (rolloverPolicy === 'weekend-buffer' && (isWeekend || item.dayIndex < effectiveDay))
      ) {
        deferredToWeekendItems.push({ ...entry, deferredToWeekend: true });
      } else if (isWeekend || item.dayIndex < effectiveDay) {
        rolledOverOrOverdueItems.push(entry);
      } else {
        upcomingItems.push(entry);
      }
    }
  }

  const totalCount = currentSchedule?.items.length ?? 0;
  const completedCount = completedItems.length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const currentPaceMeta = currentSchedule
    ? SCHEDULE_PACE_CATALOG.find((p) => p.id === currentSchedule.pace)
    : undefined;

  // QuestVault runs in current ISO week [weekStartMs, weekEndMs)
  const weekRuns = player.runHistory.filter((r) => {
    const ts = Date.parse(r.completedAt);
    return Number.isFinite(ts) && ts >= weekStartMs && ts < weekEndMs;
  });
  const bySubject: Record<SubjectId, number> = { english: 0, math: 0, chinese: 0 };
  let formalRunsCount = 0;
  let accSum = 0;
  let soloRuns = 0;
  let assistedRuns = 0;
  let soloAccSum = 0;
  let tokensEarned = 0;
  const activeDaySet = new Set<string>();
  for (const r of weekRuns) {
    tokensEarned += r.tokensEarned;
    activeDaySet.add(isoToLocalDateKey(r.completedAt));
    if (isArcadeQuestSetId(r.questSetId)) continue;
    formalRunsCount += 1;
    bySubject[r.subjectId] = (bySubject[r.subjectId] ?? 0) + 1;
    accSum += r.accuracyPct;
    if (r.assisted) {
      assistedRuns += 1;
    } else {
      soloRuns += 1;
      soloAccSum += r.accuracyPct;
    }
  }

  // Next week schedule grouped by Mon–Fri
  const nextSchedule = getWeeklyScheduleByKey(player, nextWeekKey);
  const nextPaceMeta = nextSchedule
    ? SCHEDULE_PACE_CATALOG.find((p) => p.id === nextSchedule.pace)
    : undefined;
  let nextQuestVaultCount = 0;
  let nextOneStudyCount = 0;
  let nextCarryoverCount = 0;

  const nextWeekDays: WeeklyReportNextWeekDay[] = SCHEDULE_DAYS.map((dayIndex) => {
    const rawItems = (nextSchedule?.items ?? []).filter((it) => it.dayIndex === dayIndex);
    const mapped = rawItems.map((it) => {
      const ext = isExternalScheduleItem(it);
      if (ext) nextOneStudyCount += 1;
      else nextQuestVaultCount += 1;
      const isCarry = Boolean(it.carriedFromWeekKey || it.source === 'carryover');
      if (isCarry) nextCarryoverCount += 1;
      const badge = isCarry
        ? `↪ 順延自上週${SCHEDULE_DAY_LABELS[it.originalDayIndex ?? it.dayIndex]?.shortZh ?? ''}`
        : undefined;
      return toReportScheduleItem(it, false, false, undefined, badge);
    });
    return {
      dayIndex,
      labelZh: SCHEDULE_DAY_LABELS[dayIndex].zh,
      shortZh: SCHEDULE_DAY_LABELS[dayIndex].shortZh,
      items: mapped,
    };
  });

  // OneStudy+ weekly activity & Return-to-Taiwan pacing
  const watchedLessonsThisWeek: WeeklyReportExternalLessonDone[] = [];
  let verifiedThisWeek = 0;
  for (const course of player.externalCourses ?? []) {
    const subjLabel = EXTERNAL_SUBJECT_META[course.subjectId]?.labelZh ?? '課程';
    for (const lesson of course.lessons) {
      if (lesson.skipped || lesson.priorCompleted) continue;
      const doneTs = lesson.completedAt ? Date.parse(lesson.completedAt) : NaN;
      if (Number.isFinite(doneTs) && doneTs >= weekStartMs && doneTs < weekEndMs) {
        watchedLessonsThisWeek.push({
          courseTitle: course.title,
          lessonTitle: lesson.title,
          subjectLabelZh: subjLabel,
          verified: lesson.reviewStatus === 'verified-mastered',
          needsReview: lesson.reviewStatus === 'needs-review',
        });
      }
      const verTs = lesson.parentVerifiedAt ? Date.parse(lesson.parentVerifiedAt) : NaN;
      if (Number.isFinite(verTs) && verTs >= weekStartMs && verTs < weekEndMs) {
        verifiedThisWeek += 1;
      }
    }
  }

  const returnTaiwan = computeReturnTaiwanProgress(player, todayKey);
  const pendingVoiceCount = getPendingVoiceReviewLessons(player).length;
  const dueDelayedReviewCount = getDueDelayedReviews(player, todayKey).length;

  // Weekly Gatekeeper Exam summary
  const examConfig = resolveWeeklyExamConfig(player);
  const examRec = getWeeklyExamRecord(player, weekKey);
  const examScope = collectWeeklyExamScope(player, weekKey, examConfig);
  const officialAttempts = (examRec?.attempts ?? []).filter((a) => a.mode === 'official').length;
  const reviewAttempts = (examRec?.attempts ?? []).filter((a) => a.mode === 'review').length;
  const weeklyExam: WeeklyReportExamSummary = {
    hasAttempt: officialAttempts > 0,
    passed: Boolean(examRec?.passedAt),
    crown: Boolean(examRec?.crownAt),
    bestScorePct: examRec?.bestScorePct ?? 0,
    officialAttempts,
    reviewAttempts,
    totalPassedWeeks: countPassedExamWeeks(player),
    totalCrownWeeks: countCrownExamWeeks(player),
    blindSpotCount: examScope.blindSpotLessons.length,
    passThresholdPct: examConfig.passThresholdPct,
    crownThresholdPct: examConfig.crownThresholdPct,
  };

  // Attention: Pending solo checks, weak spots, writing count
  const allSoloChecks = listPendingSoloChecks(player);
  const weakData = computeLightweightWeakSpots(player.wordMastery, 6);
  const writingCountThisWeek = player.writingLog.filter((w) => {
    const ts = Date.parse(w.createdAt);
    return Number.isFinite(ts) && ts >= weekStartMs && ts < weekEndMs;
  }).length;

  return {
    generatedAt,
    todayKey,
    displayName: player.displayName || '小朋友',
    weekKey,
    weekRangeLabel: formatWeekDateRange(weekStartMs),
    nextWeekKey,
    nextWeekRangeLabel: formatWeekDateRange(weekEndMs),
    isWeekend,
    currentWeek: {
      hasSchedule: Boolean(currentSchedule && currentSchedule.items.length > 0),
      ...(currentSchedule ? { pace: currentSchedule.pace } : {}),
      ...(currentPaceMeta ? { paceLabelZh: currentPaceMeta.labelZh } : {}),
      totalCount,
      completedCount,
      deferredToWeekendCount: deferredToWeekendItems.length,
      rolledOverOrOverdueCount: rolledOverOrOverdueItems.length,
      upcomingCount: upcomingItems.length,
      pct,
      completedItems,
      deferredToWeekendItems,
      rolledOverOrOverdueItems,
      upcomingItems,
      questVault: {
        runsThisWeek: formalRunsCount,
        soloRuns,
        assistedRuns,
        avgAccuracyPct: formalRunsCount > 0 ? Math.round(accSum / formalRunsCount) : 0,
        soloAvgAccuracyPct: soloRuns > 0 ? Math.round(soloAccSum / soloRuns) : null,
        tokensEarned,
        activeDays: activeDaySet.size,
        bySubject,
      },
    },
    nextWeek: {
      hasSchedule: Boolean(nextSchedule && nextSchedule.items.length > 0),
      ...(nextSchedule ? { pace: nextSchedule.pace } : {}),
      ...(nextPaceMeta ? { paceLabelZh: nextPaceMeta.labelZh } : {}),
      totalItems: nextSchedule?.items.length ?? 0,
      questVaultCount: nextQuestVaultCount,
      oneStudyCount: nextOneStudyCount,
      carryoverCount: nextCarryoverCount,
      days: nextWeekDays,
    },
    oneStudy: {
      watchedThisWeek: watchedLessonsThisWeek.length,
      verifiedThisWeek,
      watchedLessonsThisWeek,
      pendingVoiceCount,
      dueDelayedReviewCount,
      returnTaiwan,
    },
    weeklyExam,
    ...(options?.spellingExam ? { spellingExam: options.spellingExam } : {}),
    attention: {
      pendingSoloCheckTotal: allSoloChecks.length,
      pendingSoloChecks: allSoloChecks.slice(0, 8),
      weakSpotTotal: weakData.total,
      weakSpots: weakData.items,
      writingCountThisWeek,
    },
  };
}

export function formatWeeklyReportSubject(report: WeeklySummaryReport): string {
  return `[QuestVault 週報] ${report.displayName} ${report.weekKey}（${report.weekRangeLabel}）學習總覽與下週課表`;
}

function paceStatusLabelZh(status: ReturnTaiwanProgressSummary['paceStatus']): string {
  if (status === 'ahead') return '進度超前';
  if (status === 'on-track') return '符合節奏';
  if (status === 'behind') return '進度落後（建議加排）';
  if (status === 'completed') return '已全部完成';
  return '尚未設定返台日';
}

export function formatWeeklyReportPlainText(report: WeeklySummaryReport): string {
  const lines: string[] = [];
  lines.push(`QuestVault 每週學習總覽報告 — ${report.displayName}`);
  lines.push(`本週期間：${report.weekKey}（${report.weekRangeLabel}）`);
  lines.push(`報表產生日期：${report.todayKey}`);
  lines.push('');

  // Section 1
  lines.push('【一、本週課表完成度與學習紀錄】');
  if (report.currentWeek.hasSchedule) {
    lines.push(
      `• 本週課表完成：${report.currentWeek.completedCount}/${report.currentWeek.totalCount} 項（${report.currentWeek.pct}%）${
        report.currentWeek.paceLabelZh ? `｜節奏：${report.currentWeek.paceLabelZh}` : ''
      }`,
    );
    lines.push(
      `• 延後／未完成統計：順延或逾期 ${report.currentWeek.rolledOverOrOverdueCount} 項、週末緩衝 ${report.currentWeek.deferredToWeekendCount} 項、尚待進行 ${report.currentWeek.upcomingCount} 項`,
    );
    if (report.currentWeek.rolledOverOrOverdueItems.length > 0) {
      lines.push('  ▸ 順延／逾期未完成項目：');
      for (const item of report.currentWeek.rolledOverOrOverdueItems) {
        const srcTag = item.isExternal ? '[OneStudy+]' : '[QuestVault]';
        const note = item.rolloverBadgeZh ? `（${item.rolloverBadgeZh}）` : `（原排 ${item.originalDayLabelZh}）`;
        lines.push(`    - ${srcTag} ${item.title} ${note}`);
      }
    }
    if (report.currentWeek.deferredToWeekendItems.length > 0) {
      lines.push('  ▸ 移至週末緩衝項目：');
      for (const item of report.currentWeek.deferredToWeekendItems) {
        const srcTag = item.isExternal ? '[OneStudy+]' : '[QuestVault]';
        lines.push(`    - ${srcTag} ${item.title}（原排 ${item.originalDayLabelZh}）`);
      }
    }
  } else {
    lines.push('• 本週尚未建立週課表。');
  }
  const qv = report.currentWeek.questVault;
  lines.push(
    `• QuestVault 本週實做：共 ${qv.runsThisWeek} 關（獨立 ${qv.soloRuns} 關／家長陪練 ${qv.assistedRuns} 關），活躍 ${qv.activeDays} 天，平均正確率 ${qv.avgAccuracyPct}%（英 ${qv.bySubject.english} / 數 ${qv.bySubject.math} / 中 ${qv.bySubject.chinese}）`,
  );
  lines.push('');

  // Section 2
  lines.push(`【二、下週課表安排：${report.nextWeekKey}（${report.nextWeekRangeLabel}）】`);
  if (report.nextWeek.hasSchedule) {
    lines.push(
      `• 下週共排 ${report.nextWeek.totalItems} 項（QuestVault ${report.nextWeek.questVaultCount} 項 · OneStudy+ ${report.nextWeek.oneStudyCount} 項${
        report.nextWeek.carryoverCount > 0 ? ` · 含順延 ${report.nextWeek.carryoverCount} 項` : ''
      }）`,
    );
    for (const day of report.nextWeek.days) {
      if (day.items.length === 0) {
        lines.push(`  • ${day.shortZh}：尚未排課`);
        continue;
      }
      const itemStr = day.items
        .map((it) => {
          const src = it.isExternal ? 'OneStudy+' : 'QV';
          const carry = it.rolloverBadgeZh ? ` [${it.rolloverBadgeZh}]` : '';
          return `[${src}] ${it.title}${carry}`;
        })
        .join('；');
      lines.push(`  • ${day.shortZh}（${day.items.length}）：${itemStr}`);
    }
  } else {
    lines.push('• 下週課表尚未安排（可於家長檢視室「每週排課」一鍵排好下週五天）。');
  }
  lines.push('');

  // Section 3
  lines.push('【三、OneStudy+ 本週進度與返台銜接狀態】');
  lines.push(
    `• 本週回報看課：${report.oneStudy.watchedThisWeek} 堂｜家長已驗收：${report.oneStudy.verifiedThisWeek} 堂｜待抽聽語音：${report.oneStudy.pendingVoiceCount} 則｜到期 3 天抽考：${report.oneStudy.dueDelayedReviewCount} 題`,
  );
  const rt = report.oneStudy.returnTaiwan;
  if (rt.totalLessons > 0) {
    const scopeText =
      rt.blueprint.mode === 'imported-only'
        ? '已匯入課程'
        : `${EXTERNAL_GRADE_LABELS[rt.blueprint.startGrade]}～${EXTERNAL_GRADE_LABELS[rt.blueprint.endGrade]}`;
    lines.push(
      `• 返台總進度（${scopeText}）：已完成 ${rt.completedLessons}/${rt.totalLessons} 堂（${rt.overallPct}%）｜狀態：${paceStatusLabelZh(rt.paceStatus)}`,
    );
    if (rt.targetDate && rt.effectiveStudyWeeks !== null) {
      lines.push(
        `• 目標返台日：${rt.targetDate}｜有效排課剩 ${rt.effectiveStudyWeeks} 週（已扣假期與返台前 ${rt.bufferMeta.preMoveBufferWeeks} 週緩衝）｜建議每週共排 ${rt.totalRecommendedWeeklySlots} 堂`,
      );
    }
    const subjLines = rt.bySubject
      .filter((s) => s.totalLessons > 0)
      .map(
        (s) =>
          `${s.labelZh} ${s.pct}%（${s.completedLessons}/${s.totalLessons}，建議 ${s.recommendedWeeklySlot} 堂/週）`,
      );
    if (subjLines.length > 0) {
      lines.push(`• 各科進度：${subjLines.join('｜')}`);
    }
  } else {
    lines.push('• 尚未匯入 OneStudy+ 課程或啟用返台藍圖。');
  }
  lines.push('');

  // Section 4
  lines.push('【四、本週弱點雷達與待孩子獨立複驗】');
  if (report.attention.pendingSoloChecks.length > 0) {
    lines.push(
      `• 待獨立複驗共 ${report.attention.pendingSoloCheckTotal} 項：${report.attention.pendingSoloChecks
        .slice(0, 5)
        .map((c) => c.title)
        .join('、')}`,
    );
  } else {
    lines.push('• 待獨立複驗：目前無待複驗項目。');
  }
  if (report.attention.weakSpots.length > 0) {
    lines.push(
      `• 常錯詞彙／題目（共 ${report.attention.weakSpotTotal} 項，前 ${report.attention.weakSpots.length} 項）：${report.attention.weakSpots
        .map((w) => `${w.word}（${w.subjectLabelZh}，錯 ${w.missed} 次）`)
        .join('、')}`,
    );
  } else {
    lines.push('• 弱點雷達：目前尚無累積易錯項目。');
  }
  lines.push(`• 本週英文造句／寫作紀錄：${report.attention.writingCountThisWeek} 則`);
  lines.push('');
  lines.push('【五、本週把關考卷紀錄】');
  const ex = report.weeklyExam;
  const exStatus = ex.crown
    ? `皇冠通過（最高 ${ex.bestScorePct}%）`
    : ex.passed
      ? `已過關（最高 ${ex.bestScorePct}%）`
      : ex.hasAttempt
        ? `挑戰中（最高 ${ex.bestScorePct}%，過關門檻 ${ex.passThresholdPct}%）`
        : '本週尚未測驗';
  lines.push(
    `• 本週把關狀態：${exStatus}｜正式考 ${ex.officialAttempts} 次 · 考前複習卷 ${ex.reviewAttempts} 次`,
  );
  lines.push(
    `• 累積里程碑：共通過 ${ex.totalPassedWeeks} 週（皇冠 ${ex.totalCrownWeeks} 週）｜本週 OneStudy+ 盲區課：${ex.blindSpotCount} 堂`,
  );
  if (report.spellingExam) {
    const se = report.spellingExam;
    lines.push('');
    lines.push('【六、Spelling Bee 備賽進度與本週重點口考字】');
    lines.push(
      `• 比賽目標：${se.title}（${se.scopeLabelZh} · 共 ${se.totalWords} 詞）｜比賽日：${se.examDate}（${
        se.daysUntilExam > 0
          ? `倒數 ${se.daysUntilExam} 天`
          : se.daysUntilExam === 0
            ? '今天比賽日'
            : '已過考期'
      }）`,
    );
    lines.push(
      `• 備戰度：${se.readinessPct}%（預期 ${se.expectedReadinessPct}% · ${paceStatusLabelZh(se.paceStatus)}）｜✅ 穩固 ${se.freshVerifiedCount} · 🔄 SRS到期 ${se.dueReviewCount} · 🟠 不熟 ${se.needReviewCount} · ⬜ 未考 ${se.untestedCount}`,
    );
    lines.push(
      `• 本週表現：實測 ${se.testedInWeek} 詞（驗證 ${se.verifiedInWeek} 詞）｜模擬賽／口考 ${se.mockCountInWeek} 場${
        se.bestMockAccuracyInWeek !== null ? `（最高 ${se.bestMockAccuracyInWeek}%）` : ''
      }｜建議每日配額 ${se.dailyTarget} 詞`,
    );
    if (se.topTroubleWords.length > 0) {
      lines.push(
        `• 本週最需家長口頭抽考字（前 ${se.topTroubleWords.length} 詞）：${se.topTroubleWords
          .map(
            (tw) =>
              `${tw.word}${tw.zhMeaning ? `(${tw.zhMeaning})` : ''}[${tw.tagZh}${
                tw.missedCount > 0 ? `/錯${tw.missedCount}` : ''
              }]`,
          )
          .join('、')}`,
      );
    }
  }
  return lines.join('\n');
}

export function formatWeeklyReportHtmlEmail(report: WeeklySummaryReport): string {
  const esc = escapeHtml;
  const qv = report.currentWeek.questVault;
  const rt = report.oneStudy.returnTaiwan;
  const ex = report.weeklyExam;
  const se = report.spellingExam;
  const exStatusHtml = ex.crown
    ? `<strong style="color:#B45309;">👑 皇冠通過（${ex.bestScorePct}%）</strong>`
    : ex.passed
      ? `<strong style="color:#047857;">🏅 已過關（${ex.bestScorePct}%）</strong>`
      : ex.hasAttempt
        ? `<strong style="color:#BE123C;">📝 挑戰中（最高 ${ex.bestScorePct}% / 門檻 ${ex.passThresholdPct}%）</strong>`
        : '<span style="color:#64748B;">本週尚未測驗</span>';

  const delayedRows = [
    ...report.currentWeek.rolledOverOrOverdueItems.map(
      (it) =>
        `<li style="margin:4px 0;color:#9F1239;"><strong>${esc(it.isExternal ? '[OneStudy+]' : '[QuestVault]')}</strong> ${esc(it.title)} <span style="font-size:12px;color:#BE123C;">(${esc(it.rolloverBadgeZh ?? `原排 ${it.originalDayLabelZh}`)})</span></li>`,
    ),
    ...report.currentWeek.deferredToWeekendItems.map(
      (it) =>
        `<li style="margin:4px 0;color:#92400E;"><strong>${esc(it.isExternal ? '[OneStudy+]' : '[QuestVault]')}</strong> ${esc(it.title)} <span style="font-size:12px;color:#B45309;">(🌴 移至週末緩衝 · 原排 ${esc(it.originalDayLabelZh)})</span></li>`,
    ),
  ].join('');

  const nextWeekRows = report.nextWeek.days
    .map((d) => {
      const content =
        d.items.length === 0
          ? '<span style="color:#94A3B8;">尚未排課</span>'
          : d.items
              .map((it) => {
                const badgeBg = it.isExternal ? '#F3E8FF' : '#EFF6FF';
                const badgeColor = it.isExternal ? '#6B21A8' : '#1D4ED8';
                const badgeLabel = it.isExternal ? 'OneStudy+' : 'QV';
                const carryTag = it.rolloverBadgeZh
                  ? ` <span style="color:#C2410C;font-size:11px;">(${esc(it.rolloverBadgeZh)})</span>`
                  : '';
                return `<div style="margin:3px 0;"><span style="display:inline-block;padding:1px 6px;border-radius:6px;background:${badgeBg};color:${badgeColor};font-size:11px;font-weight:700;margin-right:6px;">${badgeLabel}</span>${esc(it.title)}${carryTag}</div>`;
              })
              .join('');
      return `<tr><td style="padding:8px 10px;border-bottom:1px solid #E2E8F0;font-weight:700;color:#334155;width:64px;vertical-align:top;">${esc(d.shortZh)}</td><td style="padding:8px 10px;border-bottom:1px solid #E2E8F0;color:#1E293B;font-size:13px;">${content}</td></tr>`;
    })
    .join('');

  const subjectRows = rt.bySubject
    .filter((s) => s.totalLessons > 0)
    .map(
      (s) =>
        `<tr><td style="padding:6px 8px;border-bottom:1px solid #E2E8F0;font-weight:700;color:#1E293B;">${esc(s.labelZh)}</td><td style="padding:6px 8px;border-bottom:1px solid #E2E8F0;color:#334155;">${s.completedLessons}/${s.totalLessons} 堂（${s.pct}%）</td><td style="padding:6px 8px;border-bottom:1px solid #E2E8F0;color:#475569;">建議 ${s.recommendedWeeklySlot} 堂/週</td></tr>`,
    )
    .join('');

  const soloListHtml =
    report.attention.pendingSoloChecks.length > 0
      ? `<ul style="margin:6px 0 0 18px;padding:0;color:#92400E;font-size:13px;">${report.attention.pendingSoloChecks
          .map((c) => `<li style="margin:3px 0;">${esc(c.title)}</li>`)
          .join('')}</ul>`
      : '<p style="margin:6px 0 0;color:#64748B;font-size:13px;">目前無待獨立複驗項目。</p>';

  const weakListHtml =
    report.attention.weakSpots.length > 0
      ? `<ul style="margin:6px 0 0 18px;padding:0;color:#9F1239;font-size:13px;">${report.attention.weakSpots
          .map(
            (w) =>
              `<li style="margin:3px 0;"><strong>${esc(w.word)}</strong>（${esc(w.subjectLabelZh)} · 錯 ${w.missed} 次 · 正確率 ${w.accuracyPct}%）</li>`,
          )
          .join('')}</ul>`
      : '<p style="margin:6px 0 0;color:#64748B;font-size:13px;">目前尚無累積易錯項目。</p>';

  const spellingSectionHtml = se
    ? `
      <h2 style="margin:18px 0 10px;font-size:16px;color:#1E1B4B;border-bottom:2px solid #FDE68A;padding-bottom:6px;">六、Spelling Bee 備賽進度與本週重點口考字</h2>
      <p style="margin:0 0 6px;font-size:13px;color:#334155;">
        <strong>${esc(se.title)}</strong>（${esc(se.scopeLabelZh)} · ${se.totalWords} 詞）｜比賽日 <strong>${esc(se.examDate)}</strong>（${
          se.daysUntilExam > 0
            ? `倒數 ${se.daysUntilExam} 天`
            : se.daysUntilExam === 0
              ? '今天比賽日'
              : '已過考期'
        }）
      </p>
      <p style="margin:0 0 6px;font-size:13px;color:#334155;">
        備戰度：<strong>${se.readinessPct}%</strong>（預期 ${se.expectedReadinessPct}% · ${esc(paceStatusLabelZh(se.paceStatus))}）｜✅ 穩固 ${se.freshVerifiedCount} · 🔄 SRS 到期 ${se.dueReviewCount} · 🟠 不熟 ${se.needReviewCount} · ⬜ 未考 ${se.untestedCount}
      </p>
      <p style="margin:0 0 8px;font-size:12px;color:#475569;">
        本週實測 ${se.testedInWeek} 詞（驗證 ${se.verifiedInWeek} 詞）｜口考／模擬賽 ${se.mockCountInWeek} 場${
          se.bestMockAccuracyInWeek !== null ? `（最高 ${se.bestMockAccuracyInWeek}%）` : ''
        }｜建議每日配額 ${se.dailyTarget} 詞
      </p>
      ${
        se.topTroubleWords.length > 0
          ? `<div style="background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;padding:10px 14px;"><div style="font-size:12px;font-weight:700;color:#92400E;margin-bottom:4px;">本週最需家長口頭抽考字（前 ${se.topTroubleWords.length} 詞）</div><ul style="margin:0 0 0 18px;padding:0;font-size:13px;color:#78350F;">${se.topTroubleWords
              .map(
                (tw) =>
                  `<li style="margin:3px 0;"><strong>${esc(tw.word)}</strong> <span style="color:#64748B;">(${esc(tw.syllables)})</span>${
                    tw.zhMeaning ? ` — ${esc(tw.zhMeaning)}` : ''
                  } <span style="font-size:11px;color:#B45309;">[${esc(tw.tagZh)}${
                    tw.missedCount > 0 ? ` · 錯 ${tw.missedCount} 次` : ''
                  }]</span></li>`,
              )
              .join('')}</ul></div>`
          : ''
      }`
    : '';

  return `<!DOCTYPE html>
<html lang="zh-Hant">
<head><meta charset="utf-8" /><title>${esc(formatWeeklyReportSubject(report))}</title></head>
<body style="margin:0;padding:16px;background:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'PingFang TC','Noto Sans TC','Microsoft JhengHei',sans-serif;color:#0F172A;">
  <div style="max-width:640px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
    <div style="background:#312E81;color:#FFFFFF;padding:20px 24px;">
      <div style="font-size:12px;letter-spacing:0.06em;opacity:0.85;">QUESTVAULT 每週學習總覽報告</div>
      <h1 style="margin:6px 0 4px;font-size:22px;line-height:1.3;">${esc(report.displayName)} — ${esc(report.weekKey)}</h1>
      <div style="font-size:13px;opacity:0.9;">本週期間：${esc(report.weekRangeLabel)}｜報表日期：${esc(report.todayKey)}</div>
    </div>
    <div style="padding:20px 24px;">
      <h2 style="margin:0 0 10px;font-size:16px;color:#1E1B4B;border-bottom:2px solid #E0E7FF;padding-bottom:6px;">一、本週課表完成度與延後明細</h2>
      <p style="margin:0 0 8px;font-size:14px;color:#334155;">
        ${
          report.currentWeek.hasSchedule
            ? `課表完成：<strong>${report.currentWeek.completedCount}/${report.currentWeek.totalCount} 項（${report.currentWeek.pct}%）</strong>｜順延／逾期：<strong>${report.currentWeek.rolledOverOrOverdueCount}</strong>｜週末緩衝：<strong>${report.currentWeek.deferredToWeekendCount}</strong>`
            : '本週尚未建立週課表。'
        }
      </p>
      <p style="margin:0 0 10px;font-size:13px;color:#475569;">
        QuestVault 本週實做：<strong>${qv.runsThisWeek} 關</strong>（獨立 ${qv.soloRuns} 關／家長陪練 ${qv.assistedRuns} 關）｜活躍 ${qv.activeDays} 天｜平均正確率 ${qv.avgAccuracyPct}%（英 ${qv.bySubject.english} / 數 ${qv.bySubject.math} / 中 ${qv.bySubject.chinese}）
      </p>
      ${
        delayedRows
          ? `<div style="background:#FFF1F2;border:1px solid #FECDD3;border-radius:10px;padding:10px 14px;margin-bottom:14px;"><div style="font-size:12px;font-weight:700;color:#9F1239;margin-bottom:4px;">需留意的延後／週末緩衝項目</div><ul style="margin:0 0 0 18px;padding:0;font-size:13px;">${delayedRows}</ul></div>`
          : ''
      }

      <h2 style="margin:18px 0 10px;font-size:16px;color:#1E1B4B;border-bottom:2px solid #E0E7FF;padding-bottom:6px;">二、下週課表安排（${esc(report.nextWeekKey)} · ${esc(report.nextWeekRangeLabel)}）</h2>
      ${
        report.nextWeek.hasSchedule
          ? `<p style="margin:0 0 8px;font-size:13px;color:#475569;">下週共排 <strong>${report.nextWeek.totalItems} 項</strong>（QuestVault ${report.nextWeek.questVaultCount} 項 · OneStudy+ ${report.nextWeek.oneStudyCount} 項${report.nextWeek.carryoverCount > 0 ? ` · 含順延 ${report.nextWeek.carryoverCount} 項` : ''}）</p><table style="width:100%;border-collapse:collapse;border:1px solid #E2E8F0;border-radius:8px;">${nextWeekRows}</table>`
          : '<p style="margin:0 0 10px;font-size:13px;color:#64748B;">下週課表尚未安排，可於家長檢視室「每週排課」一鍵排課。</p>'
      }

      <h2 style="margin:18px 0 10px;font-size:16px;color:#1E1B4B;border-bottom:2px solid #E0E7FF;padding-bottom:6px;">三、OneStudy+ 本週進度與返台銜接狀態</h2>
      <p style="margin:0 0 8px;font-size:13px;color:#334155;">
        本週看課：<strong>${report.oneStudy.watchedThisWeek} 堂</strong>｜家長已驗收：<strong>${report.oneStudy.verifiedThisWeek} 堂</strong>｜待抽聽語音：<strong>${report.oneStudy.pendingVoiceCount} 則</strong>｜到期 3 天抽考：<strong>${report.oneStudy.dueDelayedReviewCount} 題</strong>
      </p>
      ${
        rt.totalLessons > 0
          ? `<p style="margin:0 0 8px;font-size:13px;color:#334155;">返台總進度：<strong>${rt.completedLessons}/${rt.totalLessons} 堂（${rt.overallPct}%）</strong>｜狀態：<strong>${esc(paceStatusLabelZh(rt.paceStatus))}</strong>${rt.targetDate && rt.effectiveStudyWeeks !== null ? `｜目標日 ${esc(rt.targetDate)}（有效排課剩 ${rt.effectiveStudyWeeks} 週，建議每週 ${rt.totalRecommendedWeeklySlots} 堂）` : ''}</p>${subjectRows ? `<table style="width:100%;border-collapse:collapse;border:1px solid #E2E8F0;font-size:13px;">${subjectRows}</table>` : ''}`
          : '<p style="margin:0 0 10px;font-size:13px;color:#64748B;">尚未匯入 OneStudy+ 課程或啟用返台藍圖。</p>'
      }

      <h2 style="margin:18px 0 10px;font-size:16px;color:#1E1B4B;border-bottom:2px solid #E0E7FF;padding-bottom:6px;">四、弱點雷達與待獨立複驗</h2>
      <div style="font-size:13px;font-weight:700;color:#78350F;">待獨立複驗（共 ${report.attention.pendingSoloCheckTotal} 項）</div>
      ${soloListHtml}
      <div style="font-size:13px;font-weight:700;color:#9F1239;margin-top:10px;">常錯詞彙／題目（共 ${report.attention.weakSpotTotal} 項）</div>
      ${weakListHtml}
      <p style="margin:10px 0 0;font-size:12px;color:#64748B;">本週英文造句／寫作紀錄：${report.attention.writingCountThisWeek} 則</p>

      <h2 style="margin:18px 0 10px;font-size:16px;color:#1E1B4B;border-bottom:2px solid #E0E7FF;padding-bottom:6px;">五、本週把關考卷紀錄</h2>
      <p style="margin:0 0 6px;font-size:13px;color:#334155;">
        狀態：${exStatusHtml}｜正式考 <strong>${ex.officialAttempts} 次</strong> · 考前複習卷 <strong>${ex.reviewAttempts} 次</strong>
      </p>
      <p style="margin:0;font-size:12px;color:#64748B;">
        累積過關週數：${ex.totalPassedWeeks} 週（皇冠 ${ex.totalCrownWeeks} 週）｜本週 OneStudy+ 盲區課：${ex.blindSpotCount} 堂
      </p>
      ${spellingSectionHtml}
    </div>
  </div>
</body>
</html>`;
}

export function buildWeeklyReportMailtoUrl(
  report: WeeklySummaryReport,
  recipients: string[],
): { url: string; truncated: boolean; validRecipients: string[] } {
  const validRecipients = Array.from(
    new Set(
      recipients
        .map((r) => sanitizeEmailAddress(r))
        .filter((r): r is string => Boolean(r)),
    ),
  ).slice(0, MAX_WEEKLY_REPORT_RECIPIENTS);

  const subject = formatWeeklyReportSubject(report);
  const fullBody = formatWeeklyReportPlainText(report);
  const toPart = validRecipients.map((e) => encodeURIComponent(e)).join(',');
  const prefix = `mailto:${toPart}?subject=${encodeURIComponent(subject)}&body=`;
  const fullEncodedBody = encodeURIComponent(fullBody);

  if (prefix.length + fullEncodedBody.length <= MAX_MAILTO_URL_CHARS) {
    return {
      url: `${prefix}${fullEncodedBody}`,
      truncated: false,
      validRecipients,
    };
  }

  // CJK chars expand 9x in URI encoding; binary-search over Unicode code points so we never split surrogate pairs
  const footer =
    '\n\n…（郵件連結已精簡，完整細節請於家長室「匯出 PDF」或「複製文字」）';
  const encodedFooter = encodeURIComponent(footer);
  const budgetForBody = Math.max(0, MAX_MAILTO_URL_CHARS - prefix.length - encodedFooter.length);
  const chars = Array.from(fullBody);
  let lo = 0;
  let hi = chars.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const candidateEncoded = encodeURIComponent(chars.slice(0, mid).join(''));
    if (candidateEncoded.length <= budgetForBody) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  const truncatedBody = `${chars.slice(0, lo).join('')}${footer}`;
  return {
    url: `${prefix}${encodeURIComponent(truncatedBody)}`,
    truncated: true,
    validRecipients,
  };
}

export interface WebhookSendResult {
  ok: boolean;
  message: string;
}

export async function sendWeeklyReportViaWebhook(
  webhookUrl: string,
  recipients: string[],
  report: WeeklySummaryReport,
  fetchImpl: typeof fetch = fetch,
  webhookSecret?: string,
): Promise<WebhookSendResult> {
  const safeUrl = sanitizeWebhookUrl(webhookUrl);
  if (!safeUrl) {
    return {
      ok: false,
      message: 'Google Apps Script 網址格式不正確（須為 https:// 開頭的正式網址）。',
    };
  }
  const validRecipients = Array.from(
    new Set(
      recipients
        .map((r) => sanitizeEmailAddress(r))
        .filter((r): r is string => Boolean(r)),
    ),
  ).slice(0, MAX_WEEKLY_REPORT_RECIPIENTS);
  if (validRecipients.length === 0) {
    return {
      ok: false,
      message: '請先填入至少一個有效的收件人 Email。',
    };
  }

  const cleanSecret = sanitizeWebhookSecret(webhookSecret);
  const payload = {
    ...(cleanSecret ? { secret: cleanSecret } : {}),
    to: validRecipients.join(', '),
    recipients: validRecipients,
    subject: formatWeeklyReportSubject(report),
    textBody: formatWeeklyReportPlainText(report),
    htmlBody: formatWeeklyReportHtmlEmail(report),
    weekKey: report.weekKey,
    generatedAt: report.generatedAt,
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), WEBHOOK_TIMEOUT_MS);
  try {
    // Use text/plain;charset=utf-8 to avoid CORS preflight OPTIONS rejection by Google Apps Script
    const res = await fetchImpl(safeUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const rawText = await res.text().catch(() => '');
    if (!res.ok) {
      return {
        ok: false,
        message: `寄信服務回傳錯誤（HTTP ${res.status}），請確認 Apps Script 已部署為「任何人皆可存取」。`,
      };
    }
    if (rawText.trim()) {
      try {
        const parsed = JSON.parse(rawText) as { ok?: boolean; error?: string };
        if (parsed && parsed.ok === false) {
          return {
            ok: false,
            message: parsed.error ? `寄信失敗：${parsed.error}` : 'Apps Script 回報寄信失敗。',
          };
        }
      } catch {
        // Non-JSON 200 text response is acceptable from custom Apps Script deployments
      }
    }
    return {
      ok: true,
      message: `已成功寄出 HTML 週報至 ${validRecipients.join('、')}！`,
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        ok: false,
        message: '寄信連線逾時（超過 12 秒），請稍後再試或改用「開啟郵件 App」。',
      };
    }
    return {
      ok: false,
      message: '無法連線至 Apps Script 網址，請檢查網路狀態與部署權限設定。',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Generates a hardened, zero-third-party Google Apps Script Web App snippet with 3-layer protection:
 * 1) Hardcoded ALLOWED_TO recipient allowlist (ignores arbitrary external `to` addresses even if URL leaks)
 * 2) Mandatory SECRET_TOKEN verification (blocks unauthorized requests)
 * 3) Daily rate limit (MAX_PER_DAY = 5 via PropertiesService) + forced `[QuestVault 週報]` subject prefix + size cap
 */
export function buildHardenedAppsScriptTemplate(
  recipients: readonly string[] = [],
  secret?: string,
): string {
  const cleanRecipients = Array.from(
    new Set(
      recipients
        .map((r) => sanitizeEmailAddress(r))
        .filter((r): r is string => Boolean(r)),
    ),
  ).slice(0, MAX_WEEKLY_REPORT_RECIPIENTS);
  const allowlist = cleanRecipients.length > 0 ? cleanRecipients : ['your-email@example.com'];
  const cleanSecret = sanitizeWebhookSecret(secret) ?? 'REPLACE_WITH_YOUR_24_CHAR_SECRET';

  return `// 貼到 https://script.google.com/ 新專案 -> 部署為「網頁應用程式」
// 執行身分：我 ｜ 誰可以存取：任何人
// 🛡️ 三層安全防護：1) 鎖死收件白名單  2) 24 碼專屬密鑰驗證  3) 每日上限 5 封 + 標題鎖定
var ALLOWED_TO = ${JSON.stringify(allowlist)};
var SECRET_TOKEN = ${JSON.stringify(cleanSecret)};
var MAX_PER_DAY = 5;

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    // Layer 1: 強制核對專屬密鑰（未設定或錯誤一律拒絕）
    if (!SECRET_TOKEN || SECRET_TOKEN.indexOf('REPLACE_') === 0 || String(data.secret || '') !== SECRET_TOKEN) {
      return jsonOut({ ok: false, error: 'Unauthorized: 密鑰未設定或驗證失敗' });
    }

    // Layer 2: 嚴格鎖死收件人白名單（完全無視並拒絕外部傳入的陌生信箱）
    var cleanAllow = ALLOWED_TO.map(function (addr) {
      return String(addr || '').trim().toLowerCase();
    }).filter(function (clean) {
      return clean && clean !== 'your-email@example.com';
    });
    if (cleanAllow.length === 0) {
      return jsonOut({ ok: false, error: '請先在 ALLOWED_TO 填入收件人 Email' });
    }
    var requested = Array.isArray(data.recipients)
      ? data.recipients
          .map(function (x) { return String(x || '').trim().toLowerCase(); })
          .filter(Boolean)
      : [];
    var safeTargets = requested.length === 0
      ? cleanAllow
      : cleanAllow.filter(function (clean) { return requested.indexOf(clean) !== -1; });
    if (safeTargets.length === 0) {
      return jsonOut({ ok: false, error: '收件人不在 Apps Script ALLOWED_TO 白名單內，請先更新白名單並部署新版本' });
    }

    // Layer 3: 每日寄信上限保護（防惡意連打洗信）+ 強制主旨前綴、清除換行與內文長度上限
    var props = PropertiesService.getScriptProperties();
    var dayKey = 'qv_sent_' + Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'UTC', 'yyyy-MM-dd');
    var sentToday = Number(props.getProperty(dayKey) || '0');
    if (sentToday >= MAX_PER_DAY) {
      return jsonOut({ ok: false, error: '今日寄信已達上限（每日最多 ' + MAX_PER_DAY + ' 封）' });
    }

    var rawSubject = String(data.subject || 'QuestVault 每週學習總覽').replace(/[\\r\\n]+/g, ' ').trim().slice(0, 140);
    var safeSubject = rawSubject.indexOf('[QuestVault 週報] ') === 0 ? rawSubject : '[QuestVault 週報] ' + rawSubject;
    var safeText = String(data.textBody || '').slice(0, 30000);
    var safeHtml = String(data.htmlBody || '').slice(0, 60000);

    MailApp.sendEmail({
      to: safeTargets.join(', '),
      subject: safeSubject,
      body: safeText,
      htmlBody: safeHtml,
    });
    props.setProperty(dayKey, String(sentToday + 1));
    return jsonOut({ ok: true });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}`;
}

export const GOOGLE_APPS_SCRIPT_TEMPLATE = buildHardenedAppsScriptTemplate([], '');
