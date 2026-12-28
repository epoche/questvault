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
  SubjectId,
  WeeklySchedule,
  WeeklyScheduleItem,
} from './types';

export const DAILY_MISSION_CHEST_BONUS = 35;
export const MAX_STORED_WEEKLY_SCHEDULES = 8;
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
  const explicit = state.subjectBaselineTiers?.[subjectId];
  if (explicit === 1 || explicit === 2 || explicit === 3 || explicit === 4) {
    return explicit;
  }
  const current = state.subjectTiers?.[subjectId];
  if (current === 1 || current === 2 || current === 3 || current === 4) {
    return current;
  }
  return state.activeTier === 1 || state.activeTier === 2 || state.activeTier === 3 || state.activeTier === 4
    ? state.activeTier
    : 2;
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
): { done: boolean; assisted: boolean; completedAt?: string } {
  // External video lesson completion is authoritative from externalCourses
  if (item.kind === 'external' && item.externalCourseId && item.externalLessonId) {
    const course = state.externalCourses?.find((c) => c.id === item.externalCourseId);
    const lesson = course?.lessons.find((l) => l.id === item.externalLessonId);
    if (lesson?.completedAt) {
      return { done: true, assisted: false, completedAt: lesson.completedAt };
    }
    if (lesson?.skipped) {
      return { done: true, assisted: false, completedAt: item.completedAt };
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

export interface ResolvedTodayMission {
  item: WeeklyScheduleItem;
  isCarryover: boolean;
  done: boolean;
  assisted: boolean;
}

export interface TodayMissionSnapshot {
  weekKey: string;
  todayKey: string;
  weekday: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  effectiveDay: ScheduleDayIndex;
  isWeekend: boolean;
  hasParentSchedule: boolean;
  pace: SchedulePaceId;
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
      isCarryover: rev.dueDate < todayKey && !rev.completedAt,
      done: Boolean(rev.completedAt),
      assisted: false,
    });
  }
  return out;
}

/**
 * Computes today's Mission Board state with automatic Mon–Fri rollover and automatic
 * surfacing of due +3 day delayed verification checks from external video courses.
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
  const chestClaimed = state.dailyMissionChestDate === todayKey;

  if (hasParentSchedule && schedule) {
    const carryover: ResolvedTodayMission[] = [];
    const scheduledToday: ResolvedTodayMission[] = [];
    let weekCompleted = 0;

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
          carryover.push({ item, isCarryover: true, done: false, assisted: false });
        } else if (finishedToday) {
          scheduledToday.push({
            item,
            isCarryover: false,
            done: true,
            assisted: status.assisted,
          });
        }
      } else if (item.dayIndex < effectiveDay) {
        if (!status.done) {
          carryover.push({ item, isCarryover: true, done: false, assisted: false });
        } else if (
          status.completedAt &&
          getLocalDateKey(new Date(status.completedAt)) === todayKey
        ) {
          carryover.push({
            item,
            isCarryover: true,
            done: true,
            assisted: status.assisted,
          });
        }
      } else if (item.dayIndex === effectiveDay) {
        scheduledToday.push({
          item,
          isCarryover: false,
          done: status.done,
          assisted: status.assisted,
        });
      }
    }

    const baseMissions = [...carryover, ...scheduledToday];
    const autoDelayed = buildAutoDelayedReviewMissions(state, todayKey, effectiveDay, baseMissions);
    const missions = [...autoDelayed, ...baseMissions];
    const todayTotal = missions.length;
    const todayCompleted = missions.filter((m) => m.done).length;
    const allTodayDone = todayTotal > 0 && todayCompleted === todayTotal;

    return {
      weekKey,
      todayKey,
      weekday,
      effectiveDay,
      isWeekend,
      hasParentSchedule: true,
      pace: schedule.pace,
      missions,
      carryoverCount: missions.filter((m) => m.isCarryover && !m.done).length,
      todayTotal,
      todayCompleted,
      weekTotal: schedule.items.length,
      weekCompleted,
      allTodayDone,
      chestClaimed,
      canClaimChest: allTodayDone && !chestClaimed,
    };
  }

  // Fallback auto-path (when parent hasn't created a weekly schedule yet):
  const items = fallbackItems ?? [];
  const baseMissions: ResolvedTodayMission[] = items.map((item) => {
    if (item.kind === 'external' && item.externalCourseId && item.externalLessonId) {
      const course = state.externalCourses?.find((c) => c.id === item.externalCourseId);
      const lesson = course?.lessons.find((l) => l.id === item.externalLessonId);
      const done = Boolean(lesson?.completedAt || lesson?.skipped);
      return { item, isCarryover: false, done, assisted: false };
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
  const allTodayDone = todayTotal > 0 && todayCompleted === todayTotal;

  return {
    weekKey,
    todayKey,
    weekday,
    effectiveDay,
    isWeekend,
    hasParentSchedule: false,
    pace: 'steady',
    missions,
    carryoverCount: missions.filter((m) => m.isCarryover && !m.done).length,
    todayTotal,
    todayCompleted,
    weekTotal: todayTotal,
    weekCompleted: todayCompleted,
    allTodayDone,
    chestClaimed,
    canClaimChest: allTodayDone && !chestClaimed,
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
    obj.tier === 1 || obj.tier === 2 || obj.tier === 3 || obj.tier === 4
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
  const kind =
    obj.kind === 'external' || obj.kind === 'delayed-review' || obj.kind === 'quest'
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
    ...(kind ? { kind } : {}),
    ...(externalCourseId ? { externalCourseId } : {}),
    ...(externalLessonId ? { externalLessonId } : {}),
    ...(externalPlatform ? { externalPlatform } : {}),
    ...(externalUrl ? { externalUrl } : {}),
    ...(pairedQuestSetId ? { pairedQuestSetId } : {}),
    ...(delayedReviewId ? { delayedReviewId } : {}),
  };
}
