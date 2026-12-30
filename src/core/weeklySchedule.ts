import { getLocalDateKey } from './date';
import {
  getIsoWeekKey,
  getNextWeekStartTimestamp,
  getWeekStartTimestamp,
  ISO_WEEK_KEY_RE,
} from './playerHelpers';
import type {
  DifficultyTier,
  PlayerState,
  ScheduleDayIndex,
  ScheduleItemSource,
  SchedulePaceId,
  ScheduleRolloverPolicy,
  SubjectId,
  WeeklySchedule,
  WeeklyScheduleItem,
} from './types';

export const DAILY_MISSION_CHEST_BONUS = 35;
export const MAX_STORED_WEEKLY_SCHEDULES = 52;
export const MAX_ITEMS_PER_WEEKLY_SCHEDULE = 30;
export const SCHEDULE_DAYS: readonly ScheduleDayIndex[] = [1, 2, 3, 4, 5];

export const SCHEDULE_DAY_LABELS: Record<
  ScheduleDayIndex,
  { zh: string; shortZh: string; en: string }
> = {
  1: { zh: '星期一', shortZh: '週一', en: 'Mon' },
  2: { zh: '星期二', shortZh: '週二', en: 'Tue' },
  3: { zh: '星期三', shortZh: '週三', en: 'Wed' },
  4: { zh: '星期四', shortZh: '週四', en: 'Thu' },
  5: { zh: '星期五', shortZh: '週五', en: 'Fri' },
};

export interface SchedulePaceMeta {
  id: SchedulePaceId;
  emoji: string;
  labelZh: string;
  subtitleZh: string;
  itemsPerDay: number;
}

export const SCHEDULE_PACE_CATALOG: readonly SchedulePaceMeta[] = [
  {
    id: 'light',
    emoji: '🌱',
    labelZh: '輕鬆節奏',
    subtitleZh: '每天 2 關 · 約 10 分鐘，建立規律零壓力',
    itemsPerDay: 2,
  },
  {
    id: 'steady',
    emoji: '⭐',
    labelZh: '穩健進步',
    subtitleZh: '每天 3 關 · 約 15 分鐘，英數中均衡推進',
    itemsPerDay: 3,
  },
  {
    id: 'sprint',
    emoji: '🔥',
    labelZh: '考前衝刺',
    subtitleZh: '每天 4 關 · 納入拼字、錯題複習與專館強化',
    itemsPerDay: 4,
  },
];

export const VALID_SCHEDULE_PACES = new Set<string>(['light', 'steady', 'sprint']);
export const VALID_SCHEDULE_SOURCES = new Set<string>([
  'auto',
  'parent',
  'carryover',
  'solo-check',
  'weakness',
  'external-course',
  'delayed-review',
  'spelling-prep',
]);

/** Local weekday index: 1 = Monday .. 7 = Sunday */
export function getWeekdayIndex(now: Date = new Date()): 1 | 2 | 3 | 4 | 5 | 6 | 7 {
  const day = now.getDay();
  return (day === 0 ? 7 : day) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
}

/** DST-safe ISO weekKey for next Monday's week */
export function getNextIsoWeekKey(now: Date = new Date()): string {
  const start = new Date(getWeekStartTimestamp(now));
  start.setDate(start.getDate() + 7);
  return getIsoWeekKey(start);
}

/** DST-safe ISO weekKey for last Monday's week */
export function getPreviousIsoWeekKey(now: Date = new Date()): string {
  const start = new Date(getWeekStartTimestamp(now));
  start.setDate(start.getDate() - 7);
  return getIsoWeekKey(start);
}

/**
 * Resolves the child's baseline grade tier for a subject (1=G2 .. 4=G5).
 * Prefers parent-configured `subjectBaselineTiers`, falling back gracefully to `subjectTiers`.
 */
export function getBaselineTierForSubject(
  state: Pick<PlayerState, 'subjectBaselineTiers' | 'subjectTiers' | 'activeTier'>,
  subjectId: SubjectId,
): DifficultyTier {
  const isValidTier = (v: unknown): v is DifficultyTier =>
    v === 1 || v === 2 || v === 3 || v === 4 || v === 5;
  const explicit = state.subjectBaselineTiers?.[subjectId];
  if (isValidTier(explicit)) {
    return explicit;
  }
  const current = state.subjectTiers?.[subjectId];
  if (isValidTier(current)) {
    return current;
  }
  return isValidTier(state.activeTier) ? state.activeTier : 2;
}

export function setSubjectBaselineTier(
  state: PlayerState,
  subjectId: SubjectId,
  tier: DifficultyTier,
): PlayerState {
  const currentExplicit = state.subjectBaselineTiers ?? {};
  return {
    ...state,
    subjectBaselineTiers: {
      english: getBaselineTierForSubject(state, 'english'),
      math: getBaselineTierForSubject(state, 'math'),
      chinese: getBaselineTierForSubject(state, 'chinese'),
      ...currentExplicit,
      [subjectId]: tier,
    },
  };
}

export function getWeeklyScheduleByKey(
  state: Pick<PlayerState, 'weeklySchedules'>,
  weekKey: string,
): WeeklySchedule | null {
  const found = state.weeklySchedules?.[weekKey];
  if (!found || !Array.isArray(found.items)) return null;
  return found;
}

export function getActiveWeeklySchedule(
  state: Pick<PlayerState, 'weeklySchedules'>,
  now: Date = new Date(),
): WeeklySchedule | null {
  return getWeeklyScheduleByKey(state, getIsoWeekKey(now));
}

/**
 * Returns true when a RunSummary counts as a valid mission completion
 * (excludes failed Logic Lab attempts under 60% accuracy).
 */
export function isQualifyingMissionRun(run: Pick<PlayerState['runHistory'][number], 'questSetId' | 'accuracyPct'>): boolean {
  if (run.questSetId.startsWith('logic-') && run.accuracyPct < 60) {
    return false;
  }
  return true;
}

/**
 * Returns true if `questSetId` is explicitly assigned in the active week's parent schedule
 * AND has NOT yet been independently completed this week (prevents 7x/week farming of already-cleared scheduled quests).
 */
export function isQuestInActiveWeeklySchedule(
  state: Pick<PlayerState, 'weeklySchedules' | 'runHistory'>,
  questSetId: string,
  now: Date = new Date(),
): boolean {
  const active = getActiveWeeklySchedule(state, now);
  if (!active || active.items.length === 0) return false;
  const weekStartMs = getWeekStartTimestamp(now);
  const weekEndMs = getNextWeekStartTimestamp(now);
  return active.items.some((item) => {
    if (item.questSetId !== questSetId) return false;
    const status = getScheduledItemCompletion(item, state, weekStartMs, weekEndMs);
    return !status.done || status.assisted;
  });
}

export function saveWeeklySchedule(
  state: PlayerState,
  schedule: WeeklySchedule,
): PlayerState {
  if (!ISO_WEEK_KEY_RE.test(schedule.weekKey)) return state;
  // Enforce unique questSetId per week so completing a quest once cannot silently clear two separate weekdays
  const seenQuestIds = new Set<string>();
  const uniqueItems: WeeklyScheduleItem[] = [];
  for (const item of schedule.items) {
    if (uniqueItems.length >= MAX_ITEMS_PER_WEEKLY_SCHEDULE) break;
    if (seenQuestIds.has(item.questSetId)) continue;
    seenQuestIds.add(item.questSetId);
    uniqueItems.push(item);
  }
  const nextMap: Record<string, WeeklySchedule> = {
    ...(state.weeklySchedules ?? {}),
    [schedule.weekKey]: {
      ...schedule,
      items: uniqueItems,
    },
  };
  // Keep at most MAX_STORED_WEEKLY_SCHEDULES most recent ISO weekKeys (lexicographic sort matches chronological order for YYYY-Www)
  const keys = Object.keys(nextMap).sort();
  while (keys.length > MAX_STORED_WEEKLY_SCHEDULES) {
    const oldest = keys.shift();
    if (oldest) delete nextMap[oldest];
  }
  return {
    ...state,
    weeklySchedules: nextMap,
  };
}

export function deleteWeeklySchedule(state: PlayerState, weekKey: string): PlayerState {
  if (!state.weeklySchedules?.[weekKey]) return state;
  const nextMap = { ...state.weeklySchedules };
  delete nextMap[weekKey];
  if (Object.keys(nextMap).length === 0) {
    const next = { ...state };
    delete next.weeklySchedules;
    return next;
  }
  return {
    ...state,
    weeklySchedules: nextMap,
  };
}

/**
 * Checks whether a scheduled item has been completed during the target week window.
 * Anchors `completedAt` to the EARLIEST qualifying completion in [weekStartMs, weekEndMs)
 * (so replaying Monday's completed quest on Saturday never shifts its completion date to Saturday
 * to farm an extra weekend Mission Chest).
 */
export function getScheduledItemCompletion(
  item: WeeklyScheduleItem,
  state: Pick<PlayerState, 'runHistory' | 'externalCourses' | 'delayedReviews'>,
  weekStartMs: number,
  weekEndMs: number,
): { done: boolean; assisted: boolean; completedAt?: string; exempt?: boolean } {
  // External video lesson completion is authoritative from externalCourses
  if (item.kind === 'external' && item.externalCourseId && item.externalLessonId) {
    const course = state.externalCourses?.find((c) => c.id === item.externalCourseId);
    const lesson = course?.lessons.find((l) => l.id === item.externalLessonId);
    if (lesson?.completedAt) {
      return { done: true, assisted: false, completedAt: lesson.completedAt };
    }
    if (lesson?.skipped || lesson?.priorCompleted) {
      return { done: true, assisted: false, completedAt: item.completedAt, exempt: true };
    }
  }

  // Delayed review completion is authoritative from delayedReviews for ALL 3 modes
  // (prevents Day 0 early runs or guided runs from prematurely completing a Day +3 check)
  if (item.kind === 'delayed-review' && item.delayedReviewId) {
    const rev = state.delayedReviews?.find((r) => r.id === item.delayedReviewId);
    if (rev?.completedAt) {
      return { done: true, assisted: false, completedAt: rev.completedAt };
    }
    if (rev) {
      return { done: false, assisted: false };
    }
  }

  // runHistory is stored newest-first; scan oldest-first so earliest valid completion anchors completedAt
  const matchingRuns = state.runHistory
    .filter((run) => {
      if (run.questSetId !== item.questSetId) return false;
      if (!isQualifyingMissionRun(run)) return false;
      const ts = Date.parse(run.completedAt);
      return Number.isFinite(ts) && ts >= weekStartMs && ts < weekEndMs;
    })
    .slice()
    .reverse();

  const itemStampTs = item.completedAt ? Date.parse(item.completedAt) : NaN;
  const hasValidItemStamp =
    Number.isFinite(itemStampTs) && itemStampTs >= weekStartMs && itemStampTs < weekEndMs;

  if (matchingRuns.length > 0) {
    const earliestRun = matchingRuns[0];
    const hasAnySoloRun = matchingRuns.some((r) => !r.assisted);
    const earliestTs = Date.parse(earliestRun.completedAt);
    const anchorIso =
      hasValidItemStamp && itemStampTs <= earliestTs ? item.completedAt : earliestRun.completedAt;
    return {
      done: true,
      assisted: !hasAnySoloRun,
      completedAt: anchorIso,
    };
  }
  if (hasValidItemStamp) {
    return {
      done: true,
      assisted: false,
      completedAt: item.completedAt,
    };
  }
  return { done: false, assisted: false };
}

/**
 * Stamps `completedAt` on the first uncompleted matching item in the current week's schedule
 * when a quest is finished (so rollover immediately clears and weekly progress ticks up).
 * Deliberately skips `delayed-review` items, which are governed solely by `markDelayedReviewCompleted`.
 */
export function markScheduledQuestCompleted(
  state: PlayerState,
  questSetId: string,
  nowIso: string = new Date().toISOString(),
): PlayerState {
  const nowDate = Number.isFinite(Date.parse(nowIso)) ? new Date(nowIso) : new Date();
  const weekKey = getIsoWeekKey(nowDate);
  const schedule = state.weeklySchedules?.[weekKey];
  if (!schedule || schedule.items.length === 0) return state;

  const idx = schedule.items.findIndex(
    (item) =>
      item.kind !== 'delayed-review' &&
      item.kind !== 'external' &&
      item.questSetId === questSetId &&
      !item.completedAt,
  );
  if (idx < 0) return state;

  const nextItems = schedule.items.map((item, i) =>
    i === idx ? { ...item, completedAt: nowIso } : item,
  );
  return {
    ...state,
    weeklySchedules: {
      ...state.weeklySchedules,
      [weekKey]: {
        ...schedule,
        updatedAt: nowIso,
        items: nextItems,
      },
    },
  };
}

/**
 * Marks the active week's scheduled Spelling Bee daily prep mission completed, handling:
 * 1) Explicit `preferredQuestSetId` (e.g., launched directly from a rolled-over or specific weekday card)
 * 2) Today's weekday slot (`spelling-exam-prep:d{effectiveDay}`)
 * 3) Earliest uncompleted `kind === 'spelling-prep'` slot with `dayIndex <= effectiveDay`
 *    (so 4-day schedules, weekday rollovers, and Sat–Sun weekend buffer cards tick off cleanly).
 */
export function markNextPendingSpellingPrepCompleted(
  state: PlayerState,
  preferredQuestSetId: string | undefined,
  nowIso: string = new Date().toISOString(),
): PlayerState {
  const nowDate = Number.isFinite(Date.parse(nowIso)) ? new Date(nowIso) : new Date();
  const weekKey = getIsoWeekKey(nowDate);
  const schedule = state.weeklySchedules?.[weekKey];
  if (!schedule || schedule.items.length === 0) return state;

  const weekday = getWeekdayIndex(nowDate);
  const effectiveDay: ScheduleDayIndex = weekday >= 6 ? 5 : (weekday as ScheduleDayIndex);

  let targetIdx = -1;
  if (preferredQuestSetId) {
    targetIdx = schedule.items.findIndex(
      (item) => item.questSetId === preferredQuestSetId && !item.completedAt,
    );
  }
  if (targetIdx < 0) {
    const todayQuestId = `spelling-exam-prep:d${effectiveDay}`;
    targetIdx = schedule.items.findIndex(
      (item) => item.questSetId === todayQuestId && !item.completedAt,
    );
  }
  if (targetIdx < 0) {
    let bestDay = 99;
    schedule.items.forEach((item, idx) => {
      if (item.kind === 'spelling-prep' && !item.completedAt && item.dayIndex <= effectiveDay) {
        if (item.dayIndex < bestDay) {
          bestDay = item.dayIndex;
          targetIdx = idx;
        }
      }
    });
  }
  if (targetIdx < 0) return state;

  const nextItems = schedule.items.map((item, i) =>
    i === targetIdx ? { ...item, completedAt: nowIso } : item,
  );
  return {
    ...state,
    weeklySchedules: {
      ...state.weeklySchedules,
      [weekKey]: {
        ...schedule,
        updatedAt: nowIso,
        items: nextItems,
      },
    },
  };
}

export type MissionRolloverReason = 'weekday-rollover' | 'weekend-buffer' | 'prior-week' | 'delayed-overdue';

export interface ResolvedTodayMission {
  item: WeeklyScheduleItem;
  isCarryover: boolean;
  done: boolean;
  assisted: boolean;
  /** True when marked done solely via parent priorCompleted/skipped (must not farm Daily Mission Chest alone) */
  exempt?: boolean;
  rolloverReason?: MissionRolloverReason;
  rolloverBadgeZh?: string;
}

export interface TodayMissionSnapshot {
  weekKey: string;
  todayKey: string;
  weekday: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  effectiveDay: ScheduleDayIndex;
  isWeekend: boolean;
  hasParentSchedule: boolean;
  pace: SchedulePaceId;
  rolloverPolicy: ScheduleRolloverPolicy;
  /** Number of unfinished weekday items parked in the Sat–Sun Weekend Buffer */
  weekendBufferCount: number;
  missions: ResolvedTodayMission[];
  carryoverCount: number;
  todayTotal: number;
  todayCompleted: number;
  weekTotal: number;
  weekCompleted: number;
  allTodayDone: boolean;
  chestClaimed: boolean;
  canClaimChest: boolean;
}

function getIsoWeekWindowMs(weekKey: string, fallbackNow: Date): { startMs: number; endMs: number } {
  const m = /^(\d{4})-W(\d{2})$/.exec(weekKey);
  if (!m) {
    return {
      startMs: getWeekStartTimestamp(fallbackNow),
      endMs: getNextWeekStartTimestamp(fallbackNow),
    };
  }
  const isoYear = Number(m[1]);
  const isoWeek = Number(m[2]);
  // ISO week 1 always contains January 4th
  const jan4 = new Date(isoYear, 0, 4, 0, 0, 0, 0);
  const jan4IsoDay = jan4.getDay() === 0 ? 7 : jan4.getDay();
  const week1Monday = new Date(isoYear, 0, 4 - (jan4IsoDay - 1), 0, 0, 0, 0);
  const targetMonday = new Date(
    week1Monday.getFullYear(),
    week1Monday.getMonth(),
    week1Monday.getDate() + (isoWeek - 1) * 7,
    0,
    0,
    0,
    0,
  );
  const nextMonday = new Date(
    targetMonday.getFullYear(),
    targetMonday.getMonth(),
    targetMonday.getDate() + 7,
    0,
    0,
    0,
    0,
  );
  return { startMs: targetMonday.getTime(), endMs: nextMonday.getTime() };
}

/**
 * Sets the parent's persistent rollover policy ('next-day' vs 'weekend-buffer') and keeps
 * both the current week and next week schedules in sync so the UI never appears stuck on
 * a stale policy when planning next week on Fri–Sun.
 */
export function setScheduleRolloverPolicy(
  state: PlayerState,
  policy: ScheduleRolloverPolicy,
  now: Date = new Date(),
  targetWeekKey?: string,
): PlayerState {
  const currentWeekKey = getIsoWeekKey(now);
  const nextWeekKey = getNextIsoWeekKey(now);
  const nowIso = now.toISOString();
  const keysToSync = new Set<string>([currentWeekKey, nextWeekKey]);
  if (targetWeekKey) keysToSync.add(targetWeekKey);

  let nextSchedules = state.weeklySchedules;
  if (state.weeklySchedules) {
    let touched = false;
    const updated = { ...state.weeklySchedules };
    for (const wk of keysToSync) {
      const existing = updated[wk];
      if (existing && existing.rolloverPolicy !== policy) {
        updated[wk] = { ...existing, rolloverPolicy: policy, updatedAt: nowIso };
        touched = true;
      }
    }
    if (touched) nextSchedules = updated;
  }

  return {
    ...state,
    scheduleRolloverPolicy: policy,
    ...(nextSchedules ? { weeklySchedules: nextSchedules } : {}),
  };
}

/**
 * Parks or restores an unfinished weekday schedule item in the Sat–Sun Weekend Buffer.
 * Guards against deferring items already completed in live `runHistory` / `externalCourses` /
 * `delayedReviews`, and clears stale `originalDayIndex` when un-deferring non-carryover items.
 */
export function toggleDeferScheduleItemToWeekend(
  state: PlayerState,
  weekKey: string,
  itemId: string,
  nowIso: string = new Date().toISOString(),
): PlayerState {
  const sched = state.weeklySchedules?.[weekKey];
  if (!sched) return state;
  const nowDate = Number.isFinite(Date.parse(nowIso)) ? new Date(nowIso) : new Date();
  const { startMs, endMs } = getIsoWeekWindowMs(weekKey, nowDate);
  let changed = false;
  const nextItems = sched.items.map((it) => {
    if (it.id !== itemId || it.completedAt) return it;
    if (getScheduledItemCompletion(it, state, startMs, endMs).done) return it;
    changed = true;
    const nextDeferred = !it.deferredToWeekend;
    const isPriorWeekCarryover = Boolean(it.carriedFromWeekKey || it.source === 'carryover');
    if (nextDeferred) {
      return {
        ...it,
        deferredToWeekend: true,
        ...(!it.originalDayIndex ? { originalDayIndex: it.dayIndex } : {}),
      };
    }
    const restored: WeeklyScheduleItem = { ...it };
    delete restored.deferredToWeekend;
    if (!isPriorWeekCarryover) {
      delete restored.originalDayIndex;
    }
    return restored;
  });
  if (!changed) return state;
  return {
    ...state,
    weeklySchedules: {
      ...state.weeklySchedules,
      [weekKey]: {
        ...sched,
        updatedAt: nowIso,
        items: nextItems,
      },
    },
  };
}

/**
 * Builds the explicit human-readable rollover badge for a mission card (single source of truth
 * shared by TodayMissionBoard and ParentWeeklyScheduleEditor).
 */
export function getRolloverProvenanceForItem(
  item: WeeklyScheduleItem,
  context: { isWeekend: boolean; effectiveDay: ScheduleDayIndex; done: boolean },
): { rolloverReason?: MissionRolloverReason; rolloverBadgeZh?: string } {
  const origDay = item.originalDayIndex ?? item.dayIndex;
  const origDayLabel = SCHEDULE_DAY_LABELS[origDay]?.shortZh ?? `週${origDay}`;

  if (context.isWeekend && !context.done) {
    if (item.carriedFromWeekKey || item.source === 'carryover') {
      return {
        rolloverReason: 'weekend-buffer',
        rolloverBadgeZh: `🌴 週末緩衝（上週${origDayLabel}順延）`,
      };
    }
    return {
      rolloverReason: 'weekend-buffer',
      rolloverBadgeZh: `🌴 週末緩衝（原訂${origDayLabel}）`,
    };
  }

  if (!context.isWeekend && item.dayIndex < context.effectiveDay) {
    if (item.carriedFromWeekKey || item.source === 'carryover') {
      return {
        rolloverReason: 'weekday-rollover',
        rolloverBadgeZh: `⏳ 上週順延・原訂${origDayLabel}`,
      };
    }
    return {
      rolloverReason: 'weekday-rollover',
      rolloverBadgeZh: `⏳ 原訂${origDayLabel}・已順延`,
    };
  }

  if (item.carriedFromWeekKey || item.source === 'carryover') {
    const wkTag = item.carriedFromWeekKey ? `${item.carriedFromWeekKey.slice(-3)} ` : '';
    return {
      rolloverReason: 'prior-week',
      rolloverBadgeZh: item.originalDayIndex
        ? `🔁 上週順延（原訂${wkTag}${origDayLabel}）`
        : '🔁 上週未完成順延',
    };
  }

  return {};
}

function buildAutoDelayedReviewMissions(
  state: Pick<PlayerState, 'delayedReviews'>,
  todayKey: string,
  effectiveDay: ScheduleDayIndex,
  existingMissions: ResolvedTodayMission[],
): ResolvedTodayMission[] {
  const reviews = state.delayedReviews ?? [];
  if (reviews.length === 0) return [];

  const existingReviewIds = new Set(
    existingMissions.map((m) => m.item.delayedReviewId).filter(Boolean),
  );
  const existingQuestIds = new Set(existingMissions.map((m) => m.item.questSetId));

  const out: ResolvedTodayMission[] = [];
  for (const rev of reviews) {
    const isDueNow = !rev.completedAt && rev.dueDate <= todayKey;
    const finishedToday = Boolean(
      rev.completedAt && getLocalDateKey(new Date(rev.completedAt)) === todayKey,
    );
    if (!isDueNow && !finishedToday) continue;
    if (existingReviewIds.has(rev.id)) continue;
    if (rev.mode === 'paired-quest' && existingQuestIds.has(rev.questSetId)) continue;

    const overdue = rev.dueDate < todayKey && !rev.completedAt;
    out.push({
      item: {
        id: `auto-dr-${rev.id}`,
        questSetId: rev.questSetId,
        subjectId: rev.subjectId,
        title: rev.title,
        tag:
          rev.mode === 'paired-quest'
            ? '3 天配對驗收'
            : rev.mode === 'custom-flashcards'
              ? '3 天自訂抽考'
              : '3 天盲考回想',
        dayIndex: effectiveDay,
        source: 'delayed-review',
        kind: 'delayed-review',
        externalCourseId: rev.sourceCourseId,
        externalLessonId: rev.sourceLessonId,
        delayedReviewId: rev.id,
        ...(rev.completedAt ? { completedAt: rev.completedAt } : {}),
      },
      isCarryover: overdue,
      done: Boolean(rev.completedAt),
      assisted: false,
      ...(overdue
        ? {
            rolloverReason: 'delayed-overdue' as const,
            rolloverBadgeZh: '⏳ 3 天驗收已到期・順延補考',
          }
        : {}),
    });
  }
  return out;
}

/**
 * Computes today's Mission Board state with explicit rollover provenance badges,
 * configurable Mon–Fri rollover vs Sat–Sun Weekend Buffer, and automatic surfacing
 * of due +3 day delayed verification checks from external video courses.
 */
export function computeTodayMissions(
  state: PlayerState,
  now: Date = new Date(),
  fallbackItems?: WeeklyScheduleItem[],
): TodayMissionSnapshot {
  const weekKey = getIsoWeekKey(now);
  const todayKey = getLocalDateKey(now);
  const weekday = getWeekdayIndex(now);
  const isWeekend = weekday >= 6;
  const effectiveDay: ScheduleDayIndex = (isWeekend ? 5 : weekday) as ScheduleDayIndex;
  const weekStartMs = getWeekStartTimestamp(now);
  const weekEndMs = getNextWeekStartTimestamp(now);

  const schedule = getWeeklyScheduleByKey(state, weekKey);
  const hasParentSchedule = Boolean(schedule && schedule.items.length > 0);
  const rolloverPolicy: ScheduleRolloverPolicy =
    schedule?.rolloverPolicy ?? state.scheduleRolloverPolicy ?? 'next-day';
  const chestClaimed = state.dailyMissionChestDate === todayKey;

  if (hasParentSchedule && schedule) {
    const carryover: ResolvedTodayMission[] = [];
    const scheduledToday: ResolvedTodayMission[] = [];
    let weekCompleted = 0;
    let weekendBufferCount = 0;

    for (const item of schedule.items) {
      const status = getScheduledItemCompletion(item, state, weekStartMs, weekEndMs);
      if (status.done) {
        weekCompleted += 1;
      }
      if (isWeekend) {
        const finishedToday =
          status.done && status.completedAt
            ? getLocalDateKey(new Date(status.completedAt)) === todayKey
            : false;
        if (!status.done) {
          const prov = getRolloverProvenanceForItem(item, {
            isWeekend: true,
            effectiveDay,
            done: false,
          });
          weekendBufferCount += 1;
          carryover.push({
            item,
            isCarryover: true,
            done: false,
            assisted: false,
            ...prov,
          });
        } else if (finishedToday) {
          scheduledToday.push({
            item,
            isCarryover: false,
            done: true,
            assisted: status.assisted,
          });
        }
      } else if (item.deferredToWeekend) {
        if (!status.done) {
          weekendBufferCount += 1;
        } else if (
          status.completedAt &&
          getLocalDateKey(new Date(status.completedAt)) === todayKey
        ) {
          scheduledToday.push({
            item,
            isCarryover: false,
            done: true,
            assisted: status.assisted,
          });
        }
      } else if (item.dayIndex < effectiveDay) {
        if (!status.done) {
          if (rolloverPolicy === 'weekend-buffer') {
            // Route unfinished earlier weekday task to Sat–Sun Weekend Buffer instead of piling onto today
            weekendBufferCount += 1;
          } else {
            const prov = getRolloverProvenanceForItem(item, {
              isWeekend: false,
              effectiveDay,
              done: false,
            });
            carryover.push({
              item,
              isCarryover: true,
              done: false,
              assisted: false,
              ...prov,
            });
          }
        } else if (
          status.completedAt &&
          getLocalDateKey(new Date(status.completedAt)) === todayKey
        ) {
          const prov = getRolloverProvenanceForItem(item, {
            isWeekend: false,
            effectiveDay,
            done: true,
          });
          carryover.push({
            item,
            isCarryover: true,
            done: true,
            assisted: status.assisted,
            ...prov,
          });
        }
      } else if (item.dayIndex === effectiveDay) {
        const prov = getRolloverProvenanceForItem(item, {
          isWeekend: false,
          effectiveDay,
          done: status.done,
        });
        scheduledToday.push({
          item,
          isCarryover: false,
          done: status.done,
          assisted: status.assisted,
          ...(status.exempt ? { exempt: true } : {}),
          ...prov,
        });
      }
    }

    const baseMissions = [...carryover, ...scheduledToday];
    const autoDelayed = buildAutoDelayedReviewMissions(state, todayKey, effectiveDay, baseMissions);
    const missions = [...autoDelayed, ...baseMissions];
    const todayTotal = missions.length;
    const todayCompleted = missions.filter((m) => m.done).length;
    const realDoneTodayCount = missions.filter((m) => m.done && !m.exempt).length;
    const allTodayDone = todayTotal > 0 && todayCompleted === todayTotal;

    return {
      weekKey,
      todayKey,
      weekday,
      effectiveDay,
      isWeekend,
      hasParentSchedule: true,
      pace: schedule.pace,
      rolloverPolicy,
      weekendBufferCount,
      missions,
      carryoverCount: missions.filter((m) => m.isCarryover && !m.done).length,
      todayTotal,
      todayCompleted,
      weekTotal: schedule.items.length,
      weekCompleted,
      allTodayDone,
      chestClaimed,
      canClaimChest: allTodayDone && realDoneTodayCount > 0 && !chestClaimed,
    };
  }

  // Fallback auto-path (when parent hasn't created a weekly schedule yet):
  const items = fallbackItems ?? [];
  const baseMissions: ResolvedTodayMission[] = items.map((item) => {
    if (item.kind === 'external' && item.externalCourseId && item.externalLessonId) {
      const course = state.externalCourses?.find((c) => c.id === item.externalCourseId);
      const lesson = course?.lessons.find((l) => l.id === item.externalLessonId);
      const genuineDone = Boolean(lesson?.completedAt);
      const exemptDone = !genuineDone && Boolean(lesson?.priorCompleted || lesson?.skipped);
      return {
        item,
        isCarryover: false,
        done: genuineDone || exemptDone,
        assisted: false,
        ...(exemptDone ? { exempt: true } : {}),
      };
    }
    if (item.kind === 'spelling-prep' && item.completedAt) {
      return {
        item,
        isCarryover: false,
        done: true,
        assisted: false,
      };
    }
    const todayRuns = state.runHistory.filter(
      (r) =>
        r.questSetId === item.questSetId &&
        isQualifyingMissionRun(r) &&
        getLocalDateKey(new Date(r.completedAt)) === todayKey,
    );
    const solo = todayRuns.find((r) => !r.assisted);
    const chosen = solo ?? todayRuns[0];
    return {
      item,
      isCarryover: false,
      done: Boolean(chosen),
      assisted: Boolean(chosen?.assisted),
    };
  });

  const autoDelayed = buildAutoDelayedReviewMissions(state, todayKey, effectiveDay, baseMissions);
  const missions = [...autoDelayed, ...baseMissions];

  const todayTotal = missions.length;
  const todayCompleted = missions.filter((m) => m.done).length;
  const realDoneTodayCount = missions.filter((m) => m.done && !m.exempt).length;
  const allTodayDone = todayTotal > 0 && todayCompleted === todayTotal;

  return {
    weekKey,
    todayKey,
    weekday,
    effectiveDay,
    isWeekend,
    hasParentSchedule: false,
    pace: 'steady',
    rolloverPolicy,
    weekendBufferCount: 0,
    missions,
    carryoverCount: missions.filter((m) => m.isCarryover && !m.done).length,
    todayTotal,
    todayCompleted,
    weekTotal: todayTotal,
    weekCompleted: todayCompleted,
    allTodayDone,
    chestClaimed,
    canClaimChest: allTodayDone && realDoneTodayCount > 0 && !chestClaimed,
  };
}

/**
 * Verifies independently against `state` whether the player is genuinely eligible
 * to claim today's Daily Mission Chest (prevents stale midnight UI clicks from claiming unearned chests).
 */
export function verifyDailyMissionChestEligibility(
  state: PlayerState,
  now: Date = new Date(),
): boolean {
  const todayKey = getLocalDateKey(now);
  if (state.dailyMissionChestDate === todayKey) return false;
  const activeSchedule = getActiveWeeklySchedule(state, now);
  if (activeSchedule && activeSchedule.items.length > 0) {
    return computeTodayMissions(state, now).canClaimChest;
  }
  // Any uncompleted due delayed review blocks chest until cleared
  const hasDueDelayed = (state.delayedReviews ?? []).some(
    (r) => !r.completedAt && r.dueDate <= todayKey,
  );
  if (hasDueDelayed) return false;

  // Auto-path eligibility: must have at least 1 qualifying non-arcade/non-warmup run today in each of EN, Math, ZH
  const subjectsClearedToday = new Set<SubjectId>();
  for (const run of state.runHistory) {
    if (
      run.questSetId.startsWith('arcade-') ||
      run.questSetId.startsWith('mixed-') ||
      run.questSetId.includes('-srs-review') ||
      run.questSetId.includes('-tricky-rematch') ||
      !isQualifyingMissionRun(run)
    ) {
      continue;
    }
    if (getLocalDateKey(new Date(run.completedAt)) === todayKey) {
      subjectsClearedToday.add(run.subjectId);
    }
  }
  return (
    subjectsClearedToday.has('english') &&
    subjectsClearedToday.has('math') &&
    subjectsClearedToday.has('chinese')
  );
}

export type ClaimDailyMissionChestResult =
  | { ok: true; state: PlayerState; bonusTokens: number }
  | { ok: false; reason: 'already_claimed' | 'not_ready' };

/**
 * Claims today's Mission Board completion chest (+35 Tokens).
 * Strictly idempotent: once per local calendar day (`dailyMissionChestDate`).
 */
export function claimDailyMissionChest(
  state: PlayerState,
  todayKey: string,
  allMissionsDone: boolean,
): ClaimDailyMissionChestResult {
  if (state.dailyMissionChestDate === todayKey) {
    return { ok: false, reason: 'already_claimed' };
  }
  if (!allMissionsDone) {
    return { ok: false, reason: 'not_ready' };
  }
  return {
    ok: true,
    bonusTokens: DAILY_MISSION_CHEST_BONUS,
    state: {
      ...state,
      tokens: state.tokens + DAILY_MISSION_CHEST_BONUS,
      dailyMissionChestDate: todayKey,
    },
  };
}

export function createScheduleItemId(weekKey: string, questSetId: string, seq: number): string {
  return `sch-${weekKey}-${questSetId.slice(0, 28)}-${seq}`;
}

function sanitizeSafeHttpUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return undefined;
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export function sanitizeScheduleItem(raw: unknown): WeeklyScheduleItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const questSetId =
    typeof obj.questSetId === 'string' && obj.questSetId.trim().length > 0
      ? obj.questSetId.trim().slice(0, 100)
      : '';
  if (!questSetId) return null;
  if (
    obj.subjectId !== 'english' &&
    obj.subjectId !== 'math' &&
    obj.subjectId !== 'chinese'
  ) {
    return null;
  }
  const dayRaw = obj.dayIndex;
  if (dayRaw !== 1 && dayRaw !== 2 && dayRaw !== 3 && dayRaw !== 4 && dayRaw !== 5) {
    return null;
  }
  const id =
    typeof obj.id === 'string' && obj.id.trim().length > 0
      ? obj.id.trim().slice(0, 120)
      : createScheduleItemId('item', questSetId, dayRaw);
  const title =
    typeof obj.title === 'string' && obj.title.trim().length > 0
      ? obj.title.trim().slice(0, 100)
      : questSetId;
  const tag =
    typeof obj.tag === 'string' && obj.tag.trim().length > 0
      ? obj.tag.trim().slice(0, 48)
      : undefined;
  const tier =
    obj.tier === 1 || obj.tier === 2 || obj.tier === 3 || obj.tier === 4 || obj.tier === 5
      ? (obj.tier as DifficultyTier)
      : undefined;
  const source: ScheduleItemSource =
    typeof obj.source === 'string' && VALID_SCHEDULE_SOURCES.has(obj.source)
      ? (obj.source as ScheduleItemSource)
      : 'parent';
  const completedAt =
    typeof obj.completedAt === 'string' && Number.isFinite(Date.parse(obj.completedAt))
      ? obj.completedAt
      : undefined;
  const originalDayIndex =
    obj.originalDayIndex === 1 ||
    obj.originalDayIndex === 2 ||
    obj.originalDayIndex === 3 ||
    obj.originalDayIndex === 4 ||
    obj.originalDayIndex === 5
      ? (obj.originalDayIndex as ScheduleDayIndex)
      : undefined;
  const carriedFromWeekKey =
    typeof obj.carriedFromWeekKey === 'string' && ISO_WEEK_KEY_RE.test(obj.carriedFromWeekKey.trim())
      ? obj.carriedFromWeekKey.trim()
      : undefined;
  const deferredToWeekend = obj.deferredToWeekend === true ? true : undefined;
  const kind =
    obj.kind === 'external' ||
    obj.kind === 'delayed-review' ||
    obj.kind === 'quest' ||
    obj.kind === 'spelling-prep'
      ? obj.kind
      : undefined;
  const externalCourseId =
    typeof obj.externalCourseId === 'string' && obj.externalCourseId.trim()
      ? obj.externalCourseId.trim().slice(0, 80)
      : undefined;
  const externalLessonId =
    typeof obj.externalLessonId === 'string' && obj.externalLessonId.trim()
      ? obj.externalLessonId.trim().slice(0, 80)
      : undefined;
  const externalPlatform =
    typeof obj.externalPlatform === 'string' && obj.externalPlatform.trim()
      ? obj.externalPlatform.trim().slice(0, 40)
      : undefined;
  const externalUrl = sanitizeSafeHttpUrl(obj.externalUrl);
  const pairedQuestSetId =
    typeof obj.pairedQuestSetId === 'string' && obj.pairedQuestSetId.trim()
      ? obj.pairedQuestSetId.trim().slice(0, 80)
      : undefined;
  const delayedReviewId =
    typeof obj.delayedReviewId === 'string' && obj.delayedReviewId.trim()
      ? obj.delayedReviewId.trim().slice(0, 100)
      : undefined;

  return {
    id,
    questSetId,
    subjectId: obj.subjectId,
    title,
    ...(tag ? { tag } : {}),
    ...(tier ? { tier } : {}),
    dayIndex: dayRaw,
    source,
    ...(completedAt ? { completedAt } : {}),
    ...(originalDayIndex ? { originalDayIndex } : {}),
    ...(carriedFromWeekKey ? { carriedFromWeekKey } : {}),
    ...(deferredToWeekend ? { deferredToWeekend } : {}),
    ...(kind ? { kind } : {}),
    ...(externalCourseId ? { externalCourseId } : {}),
    ...(externalLessonId ? { externalLessonId } : {}),
    ...(externalPlatform ? { externalPlatform } : {}),
    ...(externalUrl ? { externalUrl } : {}),
    ...(pairedQuestSetId ? { pairedQuestSetId } : {}),
    ...(delayedReviewId ? { delayedReviewId } : {}),
  };
}
