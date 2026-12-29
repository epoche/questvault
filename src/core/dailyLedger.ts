/**
 * Pure, zero-heavy-import 2-year Daily Learning Ledger (`archivedDailyLog`).
 *
 * Design invariant (Zero Double-Counting):
 * - Live `runHistory`, live `externalCourses`, and live `delayedReviews` are always authoritative.
 * - `archivedDailyLog` ONLY accumulates metrics for records evicted past retention limits
 *   (e.g., runs evicted beyond MAX_RUN_HISTORY, deleted finished external course tracks, or
 *   delayed reviews evicted beyond MAX_DELAYED_REVIEWS).
 * - `buildEffectiveDailyLog(state)` merges `archivedDailyLog` + live records into a unified
 *   per-day map covering up to 730 days (2 full years), so flexible quarter/half-year/custom
 *   date-range reviews never lose historical data and never double-count edits to live records.
 */

import { getLocalDateKey } from './date';
import type {
  DailyLearningLogEntry,
  DelayedReviewItem,
  ExternalCourseTrack,
  ExternalSubjectId,
  PlayerState,
  RunSummary,
  SubjectId,
} from './types';

export const MAX_DAILY_LEARNING_LOG_DAYS = 730;

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_CORE_SUBJECTS = new Set<string>(['english', 'math', 'chinese']);
const VALID_EXT_SUBJECTS = new Set<string>(['chinese', 'math', 'science', 'social', 'life', 'english']);

function emptyEntry(): DailyLearningLogEntry {
  return {
    runs: 0,
    soloRuns: 0,
    assistedRuns: 0,
    accuracySum: 0,
    accuracyCount: 0,
    tokensEarned: 0,
  };
}

function cloneEntry(src?: DailyLearningLogEntry): DailyLearningLogEntry {
  if (!src) return emptyEntry();
  return {
    runs: src.runs,
    soloRuns: src.soloRuns,
    assistedRuns: src.assistedRuns,
    accuracySum: src.accuracySum,
    accuracyCount: src.accuracyCount,
    tokensEarned: src.tokensEarned,
    ...(src.bySubject ? { bySubject: { ...src.bySubject } } : {}),
    ...(src.extLessonsDone ? { extLessonsDone: src.extLessonsDone } : {}),
    ...(src.extVerified ? { extVerified: src.extVerified } : {}),
    ...(src.extDelayedDone ? { extDelayedDone: src.extDelayedDone } : {}),
    ...(src.extQuizScoreSum ? { extQuizScoreSum: src.extQuizScoreSum } : {}),
    ...(src.extQuizScoreCount ? { extQuizScoreCount: src.extQuizScoreCount } : {}),
    ...(src.extBySubject ? { extBySubject: { ...src.extBySubject } } : {}),
  };
}

function isoToDateKeySafe(iso?: string): string | null {
  if (!iso) return null;
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return null;
  return getLocalDateKey(new Date(ts));
}

function addRunToEntry(target: DailyLearningLogEntry, run: RunSummary): void {
  target.runs += 1;
  if (run.assisted) {
    target.assistedRuns += 1;
  } else {
    target.soloRuns += 1;
  }
  if (Number.isFinite(run.accuracyPct)) {
    target.accuracySum += Math.max(0, Math.min(100, Math.round(run.accuracyPct)));
    target.accuracyCount += 1;
  }
  if (Number.isFinite(run.tokensEarned)) {
    target.tokensEarned += Math.max(0, Math.round(run.tokensEarned));
  }
  if (VALID_CORE_SUBJECTS.has(run.subjectId)) {
    const bySubject = target.bySubject ? { ...target.bySubject } : {};
    bySubject[run.subjectId] = (bySubject[run.subjectId] ?? 0) + 1;
    target.bySubject = bySubject;
  }
}

function addExternalLessonToEntry(
  target: DailyLearningLogEntry,
  subjectId: ExternalSubjectId,
  opts: { verified?: boolean; quizScore?: number },
): void {
  target.extLessonsDone = (target.extLessonsDone ?? 0) + 1;
  if (opts.verified) {
    target.extVerified = (target.extVerified ?? 0) + 1;
  }
  if (typeof opts.quizScore === 'number' && Number.isFinite(opts.quizScore)) {
    target.extQuizScoreSum =
      (target.extQuizScoreSum ?? 0) + Math.max(0, Math.min(100, Math.round(opts.quizScore)));
    target.extQuizScoreCount = (target.extQuizScoreCount ?? 0) + 1;
  }
  if (VALID_EXT_SUBJECTS.has(subjectId)) {
    const extBySubject = target.extBySubject ? { ...target.extBySubject } : {};
    extBySubject[subjectId] = (extBySubject[subjectId] ?? 0) + 1;
    target.extBySubject = extBySubject;
  }
}

function addDelayedReviewToEntry(target: DailyLearningLogEntry, rev: DelayedReviewItem): void {
  target.extDelayedDone = (target.extDelayedDone ?? 0) + 1;
  if (typeof rev.flashcardScorePct === 'number' && Number.isFinite(rev.flashcardScorePct)) {
    target.extQuizScoreSum =
      (target.extQuizScoreSum ?? 0) + Math.max(0, Math.min(100, Math.round(rev.flashcardScorePct)));
    target.extQuizScoreCount = (target.extQuizScoreCount ?? 0) + 1;
  }
}

function pruneArchivedLog(
  log: Record<string, DailyLearningLogEntry>,
): Record<string, DailyLearningLogEntry> {
  const keys = Object.keys(log).sort();
  if (keys.length <= MAX_DAILY_LEARNING_LOG_DAYS) return log;
  const keep = keys.slice(-MAX_DAILY_LEARNING_LOG_DAYS);
  const pruned: Record<string, DailyLearningLogEntry> = {};
  for (const k of keep) {
    pruned[k] = log[k];
  }
  return pruned;
}

/**
 * Folds evicted QuestVault runs (dropped past MAX_RUN_HISTORY) into `archivedDailyLog`.
 */
export function foldRunsIntoArchivedLog(
  existing: Record<string, DailyLearningLogEntry> | undefined,
  evictedRuns: readonly RunSummary[],
): Record<string, DailyLearningLogEntry> | undefined {
  if (evictedRuns.length === 0) return existing;
  const next: Record<string, DailyLearningLogEntry> = { ...(existing ?? {}) };
  let touched = false;
  for (const run of evictedRuns) {
    const dk = isoToDateKeySafe(run.completedAt);
    if (!dk) continue;
    const entry = cloneEntry(next[dk]);
    addRunToEntry(entry, run);
    next[dk] = entry;
    touched = true;
  }
  return touched ? pruneArchivedLog(next) : existing;
}

/**
 * Folds completed lessons of a deleted external course track into `archivedDailyLog`
 * so long-term OneStudy+ trend charts preserve historical progress even if old semesters are tidied up.
 */
export function foldExternalCourseIntoArchivedLog(
  existing: Record<string, DailyLearningLogEntry> | undefined,
  course: ExternalCourseTrack,
): Record<string, DailyLearningLogEntry> | undefined {
  const completedLessons = course.lessons.filter(
    (l) => Boolean(l.completedAt) && !l.skipped && !l.priorCompleted,
  );
  if (completedLessons.length === 0) return existing;
  const next: Record<string, DailyLearningLogEntry> = { ...(existing ?? {}) };
  let touched = false;
  for (const lesson of completedLessons) {
    const dk = isoToDateKeySafe(lesson.completedAt);
    if (!dk) continue;
    const entry = cloneEntry(next[dk]);
    addExternalLessonToEntry(entry, course.subjectId, {
      verified: lesson.reviewStatus === 'verified-mastered',
      quizScore: lesson.quizScore,
    });
    next[dk] = entry;
    touched = true;
  }
  return touched ? pruneArchivedLog(next) : existing;
}

/**
 * Folds completed delayed verification reviews evicted past MAX_DELAYED_REVIEWS (or removed with a course)
 * into `archivedDailyLog`.
 */
export function foldDelayedReviewsIntoArchivedLog(
  existing: Record<string, DailyLearningLogEntry> | undefined,
  evictedReviews: readonly DelayedReviewItem[],
): Record<string, DailyLearningLogEntry> | undefined {
  const completed = evictedReviews.filter((r) => Boolean(r.completedAt));
  if (completed.length === 0) return existing;
  const next: Record<string, DailyLearningLogEntry> = { ...(existing ?? {}) };
  let touched = false;
  for (const rev of completed) {
    const dk = isoToDateKeySafe(rev.completedAt);
    if (!dk) continue;
    const entry = cloneEntry(next[dk]);
    addDelayedReviewToEntry(entry, rev);
    next[dk] = entry;
    touched = true;
  }
  return touched ? pruneArchivedLog(next) : existing;
}

/**
 * Appends one or more runs to `runHistory`, capping at `maxRunHistory` and folding
 * any evicted runs into `archivedDailyLog` so 2 years of trend data are never lost.
 */
export function appendRunsWithArchive(
  state: Pick<PlayerState, 'runHistory' | 'archivedDailyLog'>,
  newRuns: readonly RunSummary[],
  maxRunHistory: number,
): { runHistory: RunSummary[]; archivedDailyLog?: Record<string, DailyLearningLogEntry> } {
  const combined = [...newRuns, ...state.runHistory];
  if (combined.length <= maxRunHistory) {
    return {
      runHistory: combined,
      ...(state.archivedDailyLog ? { archivedDailyLog: state.archivedDailyLog } : {}),
    };
  }
  const kept = combined.slice(0, maxRunHistory);
  const evicted = combined.slice(maxRunHistory);
  const archivedDailyLog = foldRunsIntoArchivedLog(state.archivedDailyLog, evicted);
  return {
    runHistory: kept,
    ...(archivedDailyLog ? { archivedDailyLog } : {}),
  };
}

function isValidCalendarDateKey(dk: string): boolean {
  if (!DATE_KEY_RE.test(dk)) return false;
  const y = Number(dk.slice(0, 4));
  const m = Number(dk.slice(5, 7));
  const d = Number(dk.slice(8, 10));
  const maxYear = new Date().getFullYear() + 1;
  if (y < 2020 || y > maxYear || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d, 12, 0, 0, 0);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/**
 * Combines `archivedDailyLog` (evicted history) + live `runHistory` + live `externalCourses`
 * + live `delayedReviews` into a unified per-day map (zero double-counting).
 */
export function buildEffectiveDailyLog(
  state: Pick<PlayerState, 'runHistory' | 'archivedDailyLog' | 'externalCourses' | 'delayedReviews'>,
): Map<string, DailyLearningLogEntry> {
  const byDay = new Map<string, DailyLearningLogEntry>();

  // 1) Archived daily aggregates (already evicted from live lists)
  if (state.archivedDailyLog) {
    for (const [dk, entry] of Object.entries(state.archivedDailyLog)) {
      if (!isValidCalendarDateKey(dk)) continue;
      byDay.set(dk, cloneEntry(entry));
    }
  }

  // 2) Live QuestVault runs
  for (const run of state.runHistory) {
    const dk = isoToDateKeySafe(run.completedAt);
    if (!dk) continue;
    const entry = byDay.get(dk) ?? emptyEntry();
    addRunToEntry(entry, run);
    byDay.set(dk, entry);
  }

  // 3) Live External / OneStudy+ completed lessons (never count parent-marked priorCompleted lessons)
  for (const course of state.externalCourses ?? []) {
    for (const lesson of course.lessons) {
      if (!lesson.completedAt || lesson.skipped || lesson.priorCompleted) continue;
      const dk = isoToDateKeySafe(lesson.completedAt);
      if (!dk) continue;
      const entry = byDay.get(dk) ?? emptyEntry();
      addExternalLessonToEntry(entry, course.subjectId, {
        verified: lesson.reviewStatus === 'verified-mastered',
        quizScore: lesson.quizScore,
      });
      byDay.set(dk, entry);
    }
  }

  // 4) Live completed +3 day delayed verification checks
  for (const rev of state.delayedReviews ?? []) {
    if (!rev.completedAt) continue;
    const dk = isoToDateKeySafe(rev.completedAt);
    if (!dk) continue;
    const entry = byDay.get(dk) ?? emptyEntry();
    addDelayedReviewToEntry(entry, rev);
    byDay.set(dk, entry);
  }

  return byDay;
}

/**
 * Strict whitelist sanitizer for `PlayerState.archivedDailyLog` during JSON/storage import.
 */
export function sanitizeArchivedDailyLog(
  raw: unknown,
): Record<string, DailyLearningLogEntry> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => isValidCalendarDateKey(k))
    .sort()
    .slice(-MAX_DAILY_LEARNING_LOG_DAYS);

  const clampInt = (v: unknown, max: number): number =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;

  const cleaned: Record<string, DailyLearningLogEntry> = {};
  for (const dk of keys) {
    const row = obj[dk];
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const r = row as Record<string, unknown>;
    const runs = clampInt(r.runs, 500);
    const soloRuns = Math.min(runs, clampInt(r.soloRuns, 500));
    const assistedRuns = Math.min(runs - soloRuns, clampInt(r.assistedRuns, 500));
    const accuracyCount = Math.min(runs, clampInt(r.accuracyCount, 500));
    const accuracySum = Math.min(accuracyCount * 100, clampInt(r.accuracySum, 50_000));
    const tokensEarned = clampInt(r.tokensEarned, 50_000);
    const extLessonsDone = clampInt(r.extLessonsDone, 100);
    const extVerified = Math.min(extLessonsDone, clampInt(r.extVerified, 100));
    const extDelayedDone = clampInt(r.extDelayedDone, 100);
    const extQuizScoreCount = Math.min(
      extLessonsDone + extDelayedDone,
      clampInt(r.extQuizScoreCount, 200),
    );
    const extQuizScoreSum = Math.min(extQuizScoreCount * 100, clampInt(r.extQuizScoreSum, 20_000));

    let bySubject: Partial<Record<SubjectId, number>> | undefined;
    if (r.bySubject && typeof r.bySubject === 'object' && !Array.isArray(r.bySubject)) {
      const subObj: Partial<Record<SubjectId, number>> = {};
      for (const [k, v] of Object.entries(r.bySubject as Record<string, unknown>)) {
        if (VALID_CORE_SUBJECTS.has(k)) {
          const n = clampInt(v, 500);
          if (n > 0) subObj[k as SubjectId] = n;
        }
      }
      if (Object.keys(subObj).length > 0) bySubject = subObj;
    }

    let extBySubject: Partial<Record<ExternalSubjectId, number>> | undefined;
    if (r.extBySubject && typeof r.extBySubject === 'object' && !Array.isArray(r.extBySubject)) {
      const extObj: Partial<Record<ExternalSubjectId, number>> = {};
      for (const [k, v] of Object.entries(r.extBySubject as Record<string, unknown>)) {
        if (VALID_EXT_SUBJECTS.has(k)) {
          const n = clampInt(v, 100);
          if (n > 0) extObj[k as ExternalSubjectId] = n;
        }
      }
      if (Object.keys(extObj).length > 0) extBySubject = extObj;
    }

    if (runs === 0 && extLessonsDone === 0 && extDelayedDone === 0 && tokensEarned === 0) {
      continue;
    }

    cleaned[dk] = {
      runs,
      soloRuns,
      assistedRuns,
      accuracySum,
      accuracyCount,
      tokensEarned,
      ...(bySubject ? { bySubject } : {}),
      ...(extLessonsDone > 0 ? { extLessonsDone } : {}),
      ...(extVerified > 0 ? { extVerified } : {}),
      ...(extDelayedDone > 0 ? { extDelayedDone } : {}),
      ...(extQuizScoreCount > 0 ? { extQuizScoreSum, extQuizScoreCount } : {}),
      ...(extBySubject ? { extBySubject } : {}),
    };
  }

  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}
