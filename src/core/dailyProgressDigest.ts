import { getLocalDateKey, isoToLocalDateKey } from './date';
import { getWeeklyExamRecord, resolveWeeklyExamConfig } from './exam/weeklyExamLedger';
import {
  EXTERNAL_SUBJECT_META,
  getDueDelayedReviews,
  getPendingVoiceReviewLessons,
} from './externalCourses';
import { getIsoWeekKey, isArcadeQuestSetId } from './playerHelpers';
import type { PlayerState, SubjectId } from './types';
import { computeTodayMissions, getWeekdayIndex } from './weeklySchedule';

const SUBJECT_LABEL_ZH: Record<SubjectId, string> = {
  english: '英文',
  math: '數學',
  chinese: '中文',
};

const WEEKDAY_LABEL_ZH: Record<1 | 2 | 3 | 4 | 5 | 6 | 7, string> = {
  1: '週一',
  2: '週二',
  3: '週三',
  4: '週四',
  5: '週五',
  6: '週六',
  7: '週日',
};

export interface DailyProgressRunItem {
  id: string;
  title: string;
  subjectId: SubjectId;
  subjectLabelZh: string;
  accuracyPct: number;
  assisted: boolean;
  timeLabel: string;
}

export interface DailyProgressDigest {
  dateKey: string;
  weekdayLabelZh: string;
  displayName: string;
  hasActivity: boolean;
  hasSchedule: boolean;
  scheduleTotal: number;
  scheduleCompleted: number;
  schedulePendingTitles: string[];
  scheduleCompletedTitles: string[];
  runsToday: number;
  soloRunsToday: number;
  assistedRunsToday: number;
  avgAccuracyTodayPct: number | null;
  soloAvgAccuracyTodayPct: number | null;
  tokensEarnedToday: number;
  bySubjectToday: Record<SubjectId, number>;
  recentRunsToday: DailyProgressRunItem[];
  oneStudyWatchedToday: number;
  oneStudyTitlesToday: string[];
  pendingVoiceReviewCount: number;
  dueDelayedReviewCount: number;
  spellingWordsPracticedToday: number;
  weeklyExamStatusZh: string;
  examAttemptsToday: number;
  streakDays: number;
  lastActiveDate?: string;
  writingCountToday: number;
  handwritingCountToday: number;
}

function formatLocalTimeHHmm(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '--:--';
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Pure, lightweight daily learning summary used by both Parent Overview ("今日進度速覽卡")
 * and cloud push payloads (for Google Sheets daily logging & nightly email digests).
 * Strictly excludes `priorCompleted` and `skipped` external lessons (zero data pollution).
 */
export function buildDailyProgressDigest(
  player: PlayerState,
  now: Date = new Date(),
): DailyProgressDigest {
  const todayKey = getLocalDateKey(now);
  const weekday = getWeekdayIndex(now);
  const weekKey = getIsoWeekKey(now);

  // 1. Today's schedule progress
  const todayMissions = computeTodayMissions(player, now);
  const scheduleCompletedTitles: string[] = [];
  const schedulePendingTitles: string[] = [];
  for (const m of todayMissions.missions) {
    if (m.done) {
      scheduleCompletedTitles.push(m.item.title);
    } else {
      schedulePendingTitles.push(m.item.title);
    }
  }

  // 2. QuestVault runs today
  const bySubjectToday: Record<SubjectId, number> = { english: 0, math: 0, chinese: 0 };
  let runsToday = 0;
  let soloRunsToday = 0;
  let assistedRunsToday = 0;
  let accSum = 0;
  let soloAccSum = 0;
  let tokensEarnedToday = 0;
  const recentRunsToday: DailyProgressRunItem[] = [];

  for (const r of player.runHistory) {
    if (isoToLocalDateKey(r.completedAt) !== todayKey) continue;
    tokensEarnedToday += Math.max(0, Math.round(r.tokensEarned));
    if (isArcadeQuestSetId(r.questSetId)) continue;
    runsToday += 1;
    bySubjectToday[r.subjectId] = (bySubjectToday[r.subjectId] ?? 0) + 1;
    accSum += r.accuracyPct;
    if (r.assisted) {
      assistedRunsToday += 1;
    } else {
      soloRunsToday += 1;
      soloAccSum += r.accuracyPct;
    }
    if (recentRunsToday.length < 8) {
      recentRunsToday.push({
        id: r.id,
        title: r.questSetTitle,
        subjectId: r.subjectId,
        subjectLabelZh: SUBJECT_LABEL_ZH[r.subjectId],
        accuracyPct: r.accuracyPct,
        assisted: Boolean(r.assisted),
        timeLabel: formatLocalTimeHHmm(r.completedAt),
      });
    }
  }

  // 3. OneStudy+ lessons genuinely completed today (strictly skip priorCompleted / skipped)
  const oneStudyTitlesToday: string[] = [];
  for (const course of player.externalCourses ?? []) {
    const subjLabel = EXTERNAL_SUBJECT_META[course.subjectId]?.labelZh ?? '課程';
    for (const lesson of course.lessons) {
      if (lesson.skipped || lesson.priorCompleted || !lesson.completedAt) continue;
      if (isoToLocalDateKey(lesson.completedAt) === todayKey) {
        oneStudyTitlesToday.push(`${subjLabel}·${lesson.title}`);
      }
    }
  }
  const pendingVoiceReviewCount = getPendingVoiceReviewLessons(player).length;
  const dueDelayedReviewCount = getDueDelayedReviews(player, todayKey).length;

  // 4. Spelling Bee words practiced today (plan tracker + verified word timestamps)
  const trackerPracticed =
    player.spellingExamPlan?.dailyPrepTracker?.dateKey === todayKey
      ? player.spellingExamPlan.dailyPrepTracker.wordsPracticed
      : 0;
  let verifiedTestedToday = 0;
  for (const rec of Object.values(player.spellingVerifiedWords ?? {})) {
    if (rec.lastTestedAt && isoToLocalDateKey(rec.lastTestedAt) === todayKey) {
      verifiedTestedToday += 1;
    }
  }
  const spellingWordsPracticedToday = Math.max(trackerPracticed, verifiedTestedToday);

  // 5. Weekly Gatekeeper Exam status
  const examConfig = resolveWeeklyExamConfig(player);
  const examRec = getWeeklyExamRecord(player, weekKey);
  const officialAttempts = (examRec?.attempts ?? []).filter((a) => a.mode === 'official');
  const examAttemptsToday = (examRec?.attempts ?? []).filter(
    (a) => isoToLocalDateKey(a.completedAt) === todayKey,
  ).length;
  const weeklyExamStatusZh = examRec?.crownAt
    ? `👑 皇冠通過（${examRec.bestScorePct}%）`
    : examRec?.passedAt
      ? `🏆 已過關（${examRec.bestScorePct}%）`
      : officialAttempts.length > 0
        ? `📝 挑戰中（最高 ${examRec?.bestScorePct ?? 0}% / 門檻 ${examConfig.passThresholdPct}%）`
        : '本週尚未測驗';

  // 6. Writing & handwriting counts today
  const writingCountToday = player.writingLog.filter(
    (w) => isoToLocalDateKey(w.createdAt) === todayKey,
  ).length;
  const handwritingCountToday = (player.handwritingLog ?? []).filter(
    (h) => isoToLocalDateKey(h.createdAt) === todayKey,
  ).length;

  const hasActivity =
    runsToday > 0 ||
    oneStudyTitlesToday.length > 0 ||
    spellingWordsPracticedToday > 0 ||
    examAttemptsToday > 0 ||
    writingCountToday > 0 ||
    handwritingCountToday > 0 ||
    tokensEarnedToday > 0;

  return {
    dateKey: todayKey,
    weekdayLabelZh: WEEKDAY_LABEL_ZH[weekday],
    displayName: player.displayName || '小朋友',
    hasActivity,
    hasSchedule: todayMissions.hasParentSchedule,
    scheduleTotal: todayMissions.todayTotal,
    scheduleCompleted: todayMissions.todayCompleted,
    schedulePendingTitles: schedulePendingTitles.slice(0, 12),
    scheduleCompletedTitles: scheduleCompletedTitles.slice(0, 12),
    runsToday,
    soloRunsToday,
    assistedRunsToday,
    avgAccuracyTodayPct: runsToday > 0 ? Math.round(accSum / runsToday) : null,
    soloAvgAccuracyTodayPct: soloRunsToday > 0 ? Math.round(soloAccSum / soloRunsToday) : null,
    tokensEarnedToday,
    bySubjectToday,
    recentRunsToday,
    oneStudyWatchedToday: oneStudyTitlesToday.length,
    oneStudyTitlesToday: oneStudyTitlesToday.slice(0, 10),
    pendingVoiceReviewCount,
    dueDelayedReviewCount,
    spellingWordsPracticedToday,
    weeklyExamStatusZh,
    examAttemptsToday,
    streakDays: player.streakDays ?? 0,
    ...(player.lastActiveDate ? { lastActiveDate: player.lastActiveDate } : {}),
    writingCountToday,
    handwritingCountToday,
  };
}

export function formatDailyDigestPlainText(digest: DailyProgressDigest): string {
  const lines: string[] = [];
  lines.push(
    `QuestVault 每日學習進度 — ${digest.displayName}（${digest.dateKey} ${digest.weekdayLabelZh}）`,
  );
  if (!digest.hasActivity) {
    lines.push('• 今日尚未同步到新的學習紀錄。');
    if (digest.lastActiveDate) {
      lines.push(`• 上次活躍日期：${digest.lastActiveDate}（目前連勝 ${digest.streakDays} 天）`);
    }
  } else {
    const accText =
      digest.soloAvgAccuracyTodayPct !== null
        ? `獨立平均正確率 ${digest.soloAvgAccuracyTodayPct}%`
        : digest.avgAccuracyTodayPct !== null
          ? `平均正確率 ${digest.avgAccuracyTodayPct}%`
          : '尚無正式計分關卡';
    lines.push(
      `• QuestVault 今日實做：${digest.runsToday} 關（獨立 ${digest.soloRunsToday} · 陪練 ${digest.assistedRunsToday}，${accText}，獲得 ${digest.tokensEarnedToday} 代幣）`,
    );
    if (digest.oneStudyWatchedToday > 0) {
      lines.push(
        `• OneStudy+ 今日看課：${digest.oneStudyWatchedToday} 堂（${digest.oneStudyTitlesToday.join('、')}）`,
      );
    }
    if (digest.spellingWordsPracticedToday > 0) {
      lines.push(`• Spelling Bee 今日練習：${digest.spellingWordsPracticedToday} 詞`);
    }
    if (digest.writingCountToday > 0 || digest.handwritingCountToday > 0) {
      lines.push(
        `• 寫作與手寫：英文造句 ${digest.writingCountToday} 則 · 中文手寫 ${digest.handwritingCountToday} 字`,
      );
    }
  }
  if (digest.scheduleTotal > 0) {
    lines.push(`• 今日課表進度：${digest.scheduleCompleted}/${digest.scheduleTotal} 項`);
    if (digest.schedulePendingTitles.length > 0) {
      lines.push(`  ▸ 尚未完成：${digest.schedulePendingTitles.join('、')}`);
    }
  }
  lines.push(`• 本週把關考卷：${digest.weeklyExamStatusZh}`);
  if (digest.pendingVoiceReviewCount > 0 || digest.dueDelayedReviewCount > 0) {
    lines.push(
      `• 待家長留意：待審閱小老師語音 ${digest.pendingVoiceReviewCount} 則 · 到期 3 天抽考 ${digest.dueDelayedReviewCount} 項`,
    );
  }
  return lines.join('\n');
}
