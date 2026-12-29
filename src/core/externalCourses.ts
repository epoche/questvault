import {
  foldDelayedReviewsIntoArchivedLog,
  foldExternalCourseIntoArchivedLog,
} from './dailyLedger';
import { getLocalDateKey } from './date';
import { recordWeeklyMistakeEvents } from './exam/weeklyExamLedger';
import { getIsoWeekKey } from './playerHelpers';
import { getBaselineTierForSubject } from './weeklySchedule';
import type {
  DelayedReviewItem,
  DelayedReviewMode,
  DifficultyTier,
  ExternalCourseLesson,
  ExternalCourseTrack,
  ExternalCustomFlashcard,
  ExternalGradeLevel,
  ExternalLessonReviewStatus,
  ExternalLessonSelfRating,
  ExternalPublisherId,
  ExternalSubjectId,
  PlayerState,
  ReturnTaiwanBlueprintConfig,
  ReturnTaiwanBlueprintSubject,
  ReturnTaiwanBufferPreset,
  SubjectId,
} from './types';

export const EXTERNAL_LESSON_CHECKIN_TOKENS = 25;
export const EXTERNAL_PARENT_VERIFY_BONUS = 15;
export const DELAYED_RECALL_TOKENS = 20;
export const EXTERNAL_DAILY_CHECKIN_CAP = 3;
export const DELAYED_REVIEW_OFFSET_DAYS = 3;
export const MAX_EXTERNAL_COURSES = 36;
export const MAX_LESSONS_PER_COURSE = 40;
export const MAX_FLASHCARDS_PER_LESSON = 8;
export const MAX_DELAYED_REVIEWS = 240;

export const VALID_EXTERNAL_SUBJECTS = new Set<string>([
  'chinese',
  'math',
  'science',
  'social',
  'life',
  'english',
]);

export const VALID_EXTERNAL_PUBLISHERS = new Set<string>([
  'nani',
  'kanghsuan',
  'hanlin',
  'generic',
]);

export const EXTERNAL_PUBLISHER_META: Record<
  ExternalPublisherId,
  { labelZh: string; shortZh: string; accentHex: string; bgHex: string; borderHex: string }
> = {
  nani: {
    labelZh: '南一版',
    shortZh: '南一',
    accentHex: '#1D4ED8',
    bgHex: '#EFF6FF',
    borderHex: '#BFDBFE',
  },
  kanghsuan: {
    labelZh: '康軒版',
    shortZh: '康軒',
    accentHex: '#047857',
    bgHex: '#ECFDF5',
    borderHex: '#A7F3D0',
  },
  hanlin: {
    labelZh: '翰林版',
    shortZh: '翰林',
    accentHex: '#B45309',
    bgHex: '#FFFBEB',
    borderHex: '#FDE68A',
  },
  generic: {
    labelZh: '108 課綱通用',
    shortZh: '通用',
    accentHex: '#6D28D9',
    bgHex: '#F5F3FF',
    borderHex: '#DDD6FE',
  },
};

export const ORDERED_EXTERNAL_GRADES: readonly Exclude<ExternalGradeLevel, 'custom'>[] = [
  'g2-1',
  'g2-2',
  'g3-1',
  'g3-2',
  'g4-1',
  'g4-2',
  'g5-1',
  'g5-2',
  'g6-1',
  'g6-2',
];

export const VALID_EXTERNAL_GRADES = new Set<string>([
  ...ORDERED_EXTERNAL_GRADES,
  'custom',
]);

export const VALID_BLUEPRINT_SUBJECTS: readonly ReturnTaiwanBlueprintSubject[] = [
  'chinese',
  'math',
  'science',
  'social',
];

export interface ReturnTaiwanBufferPresetMeta {
  id: ReturnTaiwanBufferPreset;
  effectiveRatio: number;
  approxWeeksPerYear: number;
  preMoveBufferWeeks: number;
  shortZh: string;
  labelZh: string;
  detailZh: string;
}

export const RETURN_TAIWAN_BUFFER_PRESETS: Record<
  ReturnTaiwanBufferPreset,
  ReturnTaiwanBufferPresetMeta
> = {
  relaxed: {
    id: 'relaxed',
    effectiveRatio: 0.7,
    approxWeeksPerYear: 36,
    preMoveBufferWeeks: 6,
    shortZh: '寬鬆 70%',
    labelZh: '寬鬆緩衝（70% · 約 36 週/年）',
    detailZh: '每年預留約 16 週旅遊／長假／生病空檔，且返台前最後 6 週不排新課（打包與總複習）',
  },
  standard: {
    id: 'standard',
    effectiveRatio: 0.8,
    approxWeeksPerYear: 42,
    preMoveBufferWeeks: 4,
    shortZh: '標準 80%',
    labelZh: '標準現實（80% · 約 42 週/年）',
    detailZh: '每年預留約 10 週旅遊／假期／生病空檔，且返台前最後 4 週不排新課（搬家與調時差）',
  },
  intensive: {
    id: 'intensive',
    effectiveRatio: 0.88,
    approxWeeksPerYear: 46,
    preMoveBufferWeeks: 2,
    shortZh: '積極 88%',
    labelZh: '積極推進（88% · 約 46 週/年）',
    detailZh: '每年預留約 6 週彈性空檔，返台前最後 2 週留作總複習緩衝',
  },
};

/**
 * Compact verified OneStudy+ 115 學年度 lesson-count lookup table (G2–G6 across 南一/康軒/翰林).
 * Kept lightweight inside `externalCourses.ts` so Overview & Schedule views can compute exact
 * 3-year transition blueprints without pulling `externalCourseTemplates.ts` into the entry bundle.
 * Invariant-verified against `TAIWAN_EXTERNAL_COURSE_TEMPLATES` in `tests/externalCourses.test.ts`.
 */
export const OFFICIAL_ONESTUDY_LESSON_COUNTS: Record<
  Exclude<ExternalPublisherId, 'generic'>,
  Record<Exclude<ExternalGradeLevel, 'custom'>, Partial<Record<ExternalSubjectId, number>>>
> = {
  nani: {
    'g2-1': { chinese: 12, math: 10, life: 6 },
    'g2-2': { chinese: 12, math: 10, life: 6 },
    'g3-1': { chinese: 12, math: 9, science: 4, social: 5 },
    'g3-2': { chinese: 12, math: 10, science: 4, social: 4 },
    'g4-1': { chinese: 12, math: 10, science: 4, social: 5 },
    'g4-2': { chinese: 12, math: 10, science: 4, social: 5 },
    'g5-1': { chinese: 12, math: 10, science: 4, social: 4 },
    'g5-2': { chinese: 12, math: 10, science: 4, social: 4 },
    'g6-1': { chinese: 12, math: 8, science: 4, social: 4 },
    'g6-2': { chinese: 9, math: 6, science: 3, social: 3 },
  },
  kanghsuan: {
    'g2-1': { chinese: 12, math: 10, life: 4 },
    'g2-2': { chinese: 12, math: 10, life: 6 },
    'g3-1': { chinese: 12, math: 9, science: 4, social: 5 },
    'g3-2': { chinese: 12, math: 9, science: 4, social: 7 },
    'g4-1': { chinese: 12, math: 10, science: 4, social: 5 },
    'g4-2': { chinese: 12, math: 10, science: 4, social: 5 },
    'g5-1': { chinese: 12, math: 10, science: 4, social: 5 },
    'g5-2': { chinese: 12, math: 10, science: 4, social: 5 },
    'g6-1': { chinese: 12, math: 9, science: 4, social: 5 },
    'g6-2': { chinese: 9, math: 6, science: 3, social: 3 },
  },
  hanlin: {
    'g2-1': { chinese: 12, math: 10, life: 3 },
    'g2-2': { chinese: 12, math: 10, life: 6 },
    'g3-1': { chinese: 12, math: 9, science: 4, social: 5 },
    'g3-2': { chinese: 12, math: 9, science: 4, social: 6 },
    'g4-1': { chinese: 12, math: 10, science: 4, social: 6 },
    'g4-2': { chinese: 12, math: 10, science: 4, social: 6 },
    'g5-1': { chinese: 12, math: 10, science: 4, social: 5 },
    'g5-2': { chinese: 12, math: 10, science: 4, social: 5 },
    'g6-1': { chinese: 12, math: 8, science: 4, social: 5 },
    'g6-2': { chinese: 9, math: 6, science: 3, social: 4 },
  },
};

export const VALID_EXTERNAL_REVIEW_STATUSES = new Set<string>([
  'pending-review',
  'verified-mastered',
  'needs-review',
]);

export const VALID_EXTERNAL_SELF_RATINGS = new Set<string>([
  'got-it',
  'fuzzy',
  'need-help',
]);

export const VALID_DELAYED_REVIEW_MODES = new Set<string>([
  'paired-quest',
  'custom-flashcards',
  'blind-recall',
]);

export const EXTERNAL_SUBJECT_META: Record<
  ExternalSubjectId,
  { labelZh: string; emoji: string; accentHex: string; bgHex: string; borderHex: string }
> = {
  chinese: {
    labelZh: '國語',
    emoji: '📖',
    accentHex: '#BE185D',
    bgHex: '#FDF2F8',
    borderHex: '#FBCFE8',
  },
  math: {
    labelZh: '數學',
    emoji: '🔢',
    accentHex: '#047857',
    bgHex: '#ECFDF5',
    borderHex: '#A7F3D0',
  },
  science: {
    labelZh: '自然',
    emoji: '🔬',
    accentHex: '#0369A1',
    bgHex: '#F0F9FF',
    borderHex: '#BAE6FD',
  },
  social: {
    labelZh: '社會',
    emoji: '🗺️',
    accentHex: '#B45309',
    bgHex: '#FFFBEB',
    borderHex: '#FDE68A',
  },
  life: {
    labelZh: '生活',
    emoji: '🌱',
    accentHex: '#15803D',
    bgHex: '#F0FDF4',
    borderHex: '#BBF7D0',
  },
  english: {
    labelZh: '英文',
    emoji: '🔤',
    accentHex: '#1D4ED8',
    bgHex: '#EFF6FF',
    borderHex: '#BFDBFE',
  },
};

export const EXTERNAL_GRADE_LABELS: Record<ExternalGradeLevel, string> = {
  'g2-1': '小二上',
  'g2-2': '小二下',
  'g3-1': '小三上',
  'g3-2': '小三下',
  'g4-1': '小四上',
  'g4-2': '小四下',
  'g5-1': '小五上',
  'g5-2': '小五下',
  'g6-1': '小六上',
  'g6-2': '小六下',
  custom: '自訂年級',
};

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidExternalDateKey(
  dk: unknown,
  opts: { minYear?: number; maxYear?: number } = {},
): dk is string {
  if (typeof dk !== 'string' || !DATE_KEY_RE.test(dk)) return false;
  const y = Number(dk.slice(0, 4));
  const m = Number(dk.slice(5, 7));
  const d = Number(dk.slice(8, 10));
  const curYear = new Date().getFullYear();
  const minYear = opts.minYear ?? 2020;
  const maxYear = opts.maxYear ?? curYear + 10;
  if (y < minYear || y > maxYear || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d, 12, 0, 0, 0);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/** Safe HTTP/HTTPS URL validator — blocks javascript:, data:, vbscript:, etc. */
export function sanitizeExternalUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return undefined;
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export function mapExternalSubjectToCoreSubject(subjectId: ExternalSubjectId): SubjectId {
  if (subjectId === 'math') return 'math';
  if (subjectId === 'english') return 'english';
  return 'chinese';
}

export function makeExternalScheduleQuestSetId(courseId: string, lessonId: string): string {
  return `ext:${courseId}:${lessonId}`;
}

export function makeDelayedReviewScheduleQuestSetId(reviewId: string): string {
  return `dr:${reviewId}`;
}

/**
 * Parses parent-entered quick flashcards/vocab text into structured Tier-2 recall cards.
 * Supports:
 *  - Q = A lines (using `=`, `＝`, or `：` / `:`): `{ prompt, answer, isVocab: false }`
 *  - Vocab list separated by commas / Chinese enumeration comma `、` / newlines:
 *    `{ prompt: word, answer: '正確唸出、解釋意思並口頭造一句話！', isVocab: true }`
 */
export function parseCustomFlashcardsText(raw: string): ExternalCustomFlashcard[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const cards: ExternalCustomFlashcard[] = [];
  const seen = new Set<string>();
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  for (const line of lines) {
    if (cards.length >= MAX_FLASHCARDS_PER_LESSON) break;
    const eqMatch = line.match(/^(.+?)\s*[=＝]\s*(.+)$/);
    if (eqMatch) {
      const prompt = eqMatch[1].trim().slice(0, 100);
      const answer = eqMatch[2].trim().slice(0, 160);
      if (prompt && answer && !seen.has(prompt)) {
        seen.add(prompt);
        cards.push({ prompt, answer, isVocab: false });
      }
      continue;
    }
    // Otherwise split vocab tokens by Chinese/English commas or spaces
    const tokens = line
      .split(/[、,，;；]+/)
      .map((t) => t.replace(/^[\d.)\-•·\s]+/, '').trim())
      .filter(Boolean);
    for (const token of tokens) {
      if (cards.length >= MAX_FLASHCARDS_PER_LESSON) break;
      const clean = token.slice(0, 40);
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        cards.push({
          prompt: clean,
          answer: '正確唸出這個詞彙、說出意思並口頭造一個句子！',
          isVocab: true,
        });
      }
    }
  }
  return cards;
}

export function resolveDelayedReviewModeForLesson(lesson: ExternalCourseLesson): DelayedReviewMode {
  if (lesson.pairedQuestSetId && lesson.pairedQuestSetId.trim()) {
    return 'paired-quest';
  }
  if (Array.isArray(lesson.customFlashcards) && lesson.customFlashcards.length > 0) {
    return 'custom-flashcards';
  }
  return 'blind-recall';
}

export function addDaysToDateKey(dateKey: string, offsetDays: number): string {
  if (!DATE_KEY_RE.test(dateKey)) return getLocalDateKey();
  const [y, m, d] = dateKey.split('-').map((n) => Number.parseInt(n, 10));
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + offsetDays);
  return getLocalDateKey(dt);
}

export function daysBetweenDateKeys(fromKey: string, toKey: string): number {
  if (!DATE_KEY_RE.test(fromKey) || !DATE_KEY_RE.test(toKey)) return 0;
  const [y1, m1, d1] = fromKey.split('-').map((n) => Number.parseInt(n, 10));
  const [y2, m2, d2] = toKey.split('-').map((n) => Number.parseInt(n, 10));
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86_400_000);
}

function sanitizeFlashcards(raw: unknown): ExternalCustomFlashcard[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: ExternalCustomFlashcard[] = [];
  for (const item of raw) {
    if (out.length >= MAX_FLASHCARDS_PER_LESSON) break;
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    if (typeof obj.prompt !== 'string' || !obj.prompt.trim()) continue;
    if (typeof obj.answer !== 'string' || !obj.answer.trim()) continue;
    out.push({
      prompt: obj.prompt.trim().slice(0, 100),
      answer: obj.answer.trim().slice(0, 160),
      ...(obj.isVocab === true ? { isVocab: true } : {}),
    });
  }
  return out.length > 0 ? out : undefined;
}

export function upsertExternalCourseTrack(
  state: PlayerState,
  track: ExternalCourseTrack,
): PlayerState {
  const existing = state.externalCourses ?? [];
  const cleanUrl = sanitizeExternalUrl(track.baseUrl);
  const cleanTrack: ExternalCourseTrack = {
    ...track,
    platformName: track.platformName.trim().slice(0, 40) || 'OneStudy+',
    title: track.title.trim().slice(0, 80) || '外部線上課程',
    ...(cleanUrl ? { baseUrl: cleanUrl } : { baseUrl: undefined }),
    lessonsPerWeek: Math.max(0.5, Math.min(7, Number(track.lessonsPerWeek) || 1)),
    lessons: track.lessons.slice(0, MAX_LESSONS_PER_COURSE).map((l) => {
      const lUrl = sanitizeExternalUrl(l.url);
      const cards = sanitizeFlashcards(l.customFlashcards);
      return {
        ...l,
        title: l.title.trim().slice(0, 100) || '未命名單元',
        ...(lUrl ? { url: lUrl } : { url: undefined }),
        ...(cards ? { customFlashcards: cards } : { customFlashcards: undefined }),
      };
    }),
  };

  const idx = existing.findIndex((c) => c.id === cleanTrack.id);
  let archivedDailyLog = state.archivedDailyLog;
  let next: ExternalCourseTrack[];
  if (idx >= 0) {
    const prevTrack = existing[idx];
    const keptLessonIds = new Set(cleanTrack.lessons.map((l) => l.id));
    const droppedCompleted = prevTrack.lessons.filter(
      (l) => Boolean(l.completedAt) && !keptLessonIds.has(l.id),
    );
    if (droppedCompleted.length > 0) {
      archivedDailyLog = foldExternalCourseIntoArchivedLog(archivedDailyLog, {
        ...prevTrack,
        lessons: droppedCompleted,
      });
    }
    next = existing.map((c, i) => (i === idx ? cleanTrack : c));
  } else {
    const combined = [...existing, cleanTrack];
    if (combined.length > MAX_EXTERNAL_COURSES) {
      for (const evictedCourse of combined.slice(MAX_EXTERNAL_COURSES)) {
        archivedDailyLog = foldExternalCourseIntoArchivedLog(archivedDailyLog, evictedCourse);
      }
    }
    next = combined.slice(0, MAX_EXTERNAL_COURSES);
  }
  return {
    ...state,
    externalCourses: next,
    ...(archivedDailyLog ? { archivedDailyLog } : {}),
  };
}

export function deleteExternalCourseTrack(state: PlayerState, courseId: string): PlayerState {
  const existing = state.externalCourses ?? [];
  const deletedCourse = existing.find((c) => c.id === courseId);
  const nextCourses = existing.filter((c) => c.id !== courseId);
  const removedReviews = (state.delayedReviews ?? []).filter((r) => r.sourceCourseId === courseId);
  const removedReviewIds = new Set(removedReviews.map((r) => r.id));
  const nextReviews = (state.delayedReviews ?? []).filter((r) => r.sourceCourseId !== courseId);

  let archivedDailyLog = state.archivedDailyLog;
  if (deletedCourse) {
    archivedDailyLog = foldExternalCourseIntoArchivedLog(archivedDailyLog, deletedCourse);
  }
  if (removedReviews.length > 0) {
    archivedDailyLog = foldDelayedReviewsIntoArchivedLog(archivedDailyLog, removedReviews);
  }

  let nextSchedules = state.weeklySchedules;
  if (state.weeklySchedules) {
    const cleaned: typeof state.weeklySchedules = {};
    for (const [wk, sched] of Object.entries(state.weeklySchedules)) {
      cleaned[wk] = {
        ...sched,
        items: sched.items.filter(
          (it) =>
            it.externalCourseId !== courseId &&
            (!it.delayedReviewId || !removedReviewIds.has(it.delayedReviewId)),
        ),
      };
    }
    nextSchedules = cleaned;
  }

  return {
    ...state,
    ...(nextCourses.length > 0 ? { externalCourses: nextCourses } : { externalCourses: undefined }),
    ...(nextReviews.length > 0 ? { delayedReviews: nextReviews } : { delayedReviews: undefined }),
    ...(nextSchedules ? { weeklySchedules: nextSchedules } : {}),
    ...(archivedDailyLog ? { archivedDailyLog } : {}),
  };
}

export function updateExternalCoursePace(
  state: PlayerState,
  courseId: string,
  lessonsPerWeek: number,
  nowIso: string = new Date().toISOString(),
): PlayerState {
  const existing = state.externalCourses ?? [];
  const clamped = Math.max(0.5, Math.min(7, lessonsPerWeek));
  return {
    ...state,
    externalCourses: existing.map((c) =>
      c.id === courseId ? { ...c, lessonsPerWeek: clamped, updatedAt: nowIso } : c,
    ),
  };
}

export function isExternalLessonDone(lesson: Pick<ExternalCourseLesson, 'completedAt' | 'priorCompleted'>): boolean {
  return Boolean(lesson.completedAt || lesson.priorCompleted);
}

export function toggleSkipExternalLesson(
  state: PlayerState,
  courseId: string,
  lessonId: string,
  nowIso: string = new Date().toISOString(),
): PlayerState {
  const existing = state.externalCourses ?? [];
  return {
    ...state,
    externalCourses: existing.map((c) => {
      if (c.id !== courseId) return c;
      return {
        ...c,
        updatedAt: nowIso,
        lessons: c.lessons.map((l) => {
          if (l.id !== lessonId || l.completedAt) return l;
          const nextSkipped = !l.skipped;
          const nextLesson: ExternalCourseLesson = { ...l, skipped: nextSkipped };
          if (nextSkipped) {
            delete nextLesson.priorCompleted;
          }
          return nextLesson;
        }),
      };
    }),
  };
}

/**
 * Toggles parent-declared "previously completed" (`priorCompleted`) on a single OneStudy+ lesson.
 * Never touches real kid check-ins (`completedAt`), never awards tokens, never triggers +3 day
 * delayed reviews, and never inflates weekly learning trends or recent pace.
 */
export function togglePriorCompletedExternalLesson(
  state: PlayerState,
  courseId: string,
  lessonId: string,
  nowIso: string = new Date().toISOString(),
): PlayerState {
  const existing = state.externalCourses ?? [];
  let changed = false;
  const nextCourses = existing.map((c) => {
    if (c.id !== courseId) return c;
    const nextLessons = c.lessons.map((l) => {
      if (l.id !== lessonId || l.completedAt) return l;
      changed = true;
      const nextPrior = !l.priorCompleted;
      const updated: ExternalCourseLesson = { ...l };
      if (nextPrior) {
        updated.priorCompleted = true;
        delete updated.skipped;
      } else {
        delete updated.priorCompleted;
      }
      return updated;
    });
    return changed ? { ...c, updatedAt: nowIso, lessons: nextLessons } : c;
  });
  return changed ? { ...state, externalCourses: nextCourses } : state;
}

/**
 * Batch-marks all lessons from #1 up through `lessonId` (inclusive) as `priorCompleted: true`
 * (skipping lessons already genuinely checked in by the child).
 */
export function markExternalLessonsPriorCompletedUpTo(
  state: PlayerState,
  courseId: string,
  lessonId: string,
  nowIso: string = new Date().toISOString(),
): PlayerState {
  const existing = state.externalCourses ?? [];
  let changed = false;
  const nextCourses = existing.map((c) => {
    if (c.id !== courseId) return c;
    const targetIdx = c.lessons.findIndex((l) => l.id === lessonId);
    if (targetIdx < 0) return c;
    let courseChanged = false;
    const nextLessons = c.lessons.map((l, idx) => {
      if (idx > targetIdx || l.completedAt || l.skipped) return l;
      if (l.priorCompleted) return l;
      courseChanged = true;
      changed = true;
      return { ...l, priorCompleted: true };
    });
    return courseChanged ? { ...c, updatedAt: nowIso, lessons: nextLessons } : c;
  });
  return changed ? { ...state, externalCourses: nextCourses } : state;
}

/**
 * Batch-marks an entire course track as `priorCompleted` (or clears `priorCompleted` flags),
 * preserving any lessons genuinely checked in by the child (`completedAt`) or explicitly `skipped`.
 */
export function setCourseAllPriorCompleted(
  state: PlayerState,
  courseId: string,
  markDone: boolean,
  nowIso: string = new Date().toISOString(),
): PlayerState {
  const existing = state.externalCourses ?? [];
  let changed = false;
  const nextCourses = existing.map((c) => {
    if (c.id !== courseId) return c;
    let courseChanged = false;
    const nextLessons = c.lessons.map((l) => {
      if (l.completedAt || l.skipped) return l;
      if (markDone) {
        if (l.priorCompleted) return l;
        courseChanged = true;
        changed = true;
        return { ...l, priorCompleted: true };
      }
      if (!l.priorCompleted) return l;
      courseChanged = true;
      changed = true;
      const updated: ExternalCourseLesson = { ...l };
      delete updated.priorCompleted;
      return updated;
    });
    return courseChanged ? { ...c, updatedAt: nowIso, lessons: nextLessons } : c;
  });
  return changed ? { ...state, externalCourses: nextCourses } : state;
}

export function removeLessonFromCourseTrack(
  state: PlayerState,
  courseId: string,
  lessonId: string,
  nowIso: string = new Date().toISOString(),
): PlayerState {
  const existing = state.externalCourses ?? [];
  const targetCourse = existing.find((c) => c.id === courseId);
  const removedLesson = targetCourse?.lessons.find((l) => l.id === lessonId);
  const nextCourses = existing.map((c) =>
    c.id === courseId
      ? { ...c, updatedAt: nowIso, lessons: c.lessons.filter((l) => l.id !== lessonId) }
      : c,
  );

  const removedReviews = (state.delayedReviews ?? []).filter(
    (r) => r.sourceCourseId === courseId && r.sourceLessonId === lessonId,
  );
  const removedReviewIds = new Set(removedReviews.map((r) => r.id));
  const nextReviews = (state.delayedReviews ?? []).filter(
    (r) => !(r.sourceCourseId === courseId && r.sourceLessonId === lessonId),
  );

  let archivedDailyLog = state.archivedDailyLog;
  if (targetCourse && removedLesson?.completedAt) {
    archivedDailyLog = foldExternalCourseIntoArchivedLog(archivedDailyLog, {
      ...targetCourse,
      lessons: [removedLesson],
    });
  }
  if (removedReviews.some((r) => Boolean(r.completedAt))) {
    archivedDailyLog = foldDelayedReviewsIntoArchivedLog(archivedDailyLog, removedReviews);
  }

  const extQuestId = makeExternalScheduleQuestSetId(courseId, lessonId);
  let nextSchedules = state.weeklySchedules;
  if (state.weeklySchedules) {
    const cleaned: typeof state.weeklySchedules = {};
    for (const [wk, sched] of Object.entries(state.weeklySchedules)) {
      cleaned[wk] = {
        ...sched,
        items: sched.items.filter(
          (it) =>
            !(it.externalCourseId === courseId && it.externalLessonId === lessonId) &&
            it.questSetId !== extQuestId &&
            (!it.delayedReviewId || !removedReviewIds.has(it.delayedReviewId)),
        ),
      };
    }
    nextSchedules = cleaned;
  }

  return {
    ...state,
    externalCourses: nextCourses,
    ...(nextReviews.length > 0 ? { delayedReviews: nextReviews } : { delayedReviews: undefined }),
    ...(nextSchedules ? { weeklySchedules: nextSchedules } : {}),
    ...(archivedDailyLog ? { archivedDailyLog } : {}),
  };
}

export function addLessonToCourseTrack(
  state: PlayerState,
  courseId: string,
  lesson: Pick<
    ExternalCourseLesson,
    'id' | 'title' | 'url' | 'pairedQuestSetId' | 'pairedQuestTitle' | 'customFlashcards'
  >,
  nowIso: string = new Date().toISOString(),
): PlayerState {
  const existing = state.externalCourses ?? [];
  const safeUrl = sanitizeExternalUrl(lesson.url);
  const cards = sanitizeFlashcards(lesson.customFlashcards);
  return {
    ...state,
    externalCourses: existing.map((c) => {
      if (c.id !== courseId || c.lessons.length >= MAX_LESSONS_PER_COURSE) return c;
      return {
        ...c,
        updatedAt: nowIso,
        lessons: [
          ...c.lessons,
          {
            id: lesson.id,
            title: lesson.title.trim().slice(0, 100) || '未命名單元',
            ...(safeUrl ? { url: safeUrl } : {}),
            ...(lesson.pairedQuestSetId ? { pairedQuestSetId: lesson.pairedQuestSetId } : {}),
            ...(lesson.pairedQuestTitle ? { pairedQuestTitle: lesson.pairedQuestTitle } : {}),
            ...(cards ? { customFlashcards: cards } : {}),
          },
        ],
      };
    }),
  };
}

export function updateExternalLessonVerification(
  state: PlayerState,
  courseId: string,
  lessonId: string,
  patch: {
    pairedQuestSetId?: string;
    pairedQuestTitle?: string;
    customFlashcards?: ExternalCustomFlashcard[];
  },
  nowIso: string = new Date().toISOString(),
): PlayerState {
  const existing = state.externalCourses ?? [];
  const cleanCards =
    patch.customFlashcards !== undefined ? sanitizeFlashcards(patch.customFlashcards) : undefined;
  return {
    ...state,
    externalCourses: existing.map((c) => {
      if (c.id !== courseId) return c;
      return {
        ...c,
        updatedAt: nowIso,
        lessons: c.lessons.map((l) => {
          if (l.id !== lessonId) return l;
          // When parent explicitly saves non-empty custom flashcards without specifying a paired quest,
          // clear any auto-matched pairedQuestSetId so Tier-2 flashcards actually take effect!
          const clearPairForCards =
            patch.pairedQuestSetId === undefined &&
            patch.customFlashcards !== undefined &&
            Boolean(cleanCards && cleanCards.length > 0);
          return {
            ...l,
            ...(patch.pairedQuestSetId !== undefined
              ? {
                  pairedQuestSetId: patch.pairedQuestSetId || undefined,
                  pairedQuestTitle: patch.pairedQuestSetId
                    ? patch.pairedQuestTitle || undefined
                    : undefined,
                }
              : clearPairForCards
                ? { pairedQuestSetId: undefined, pairedQuestTitle: undefined }
                : {}),
            ...(patch.customFlashcards !== undefined ? { customFlashcards: cleanCards } : {}),
          };
        }),
      };
    }),
  };
}

export function renameExternalLesson(
  state: PlayerState,
  courseId: string,
  lessonId: string,
  newTitle: string,
  nowIso: string = new Date().toISOString(),
): PlayerState {
  const cleanTitle = newTitle.trim().slice(0, 100);
  if (!cleanTitle) return state;
  const existing = state.externalCourses ?? [];
  let changed = false;
  let oldTitle = '';

  const nextCourses = existing.map((c) => {
    if (c.id !== courseId) return c;
    return {
      ...c,
      updatedAt: nowIso,
      lessons: c.lessons.map((l) => {
        if (l.id !== lessonId || l.title === cleanTitle) return l;
        changed = true;
        oldTitle = l.title;
        return { ...l, title: cleanTitle };
      }),
    };
  });

  if (!changed) return state;

  // Update matching delayed reviews (both sourceLessonTitle AND display title when derived from lesson title)
  const renamedReviewTitles = new Map<string, string>();
  let nextReviews = state.delayedReviews;
  if (state.delayedReviews && state.delayedReviews.length > 0) {
    let revChanged = false;
    const updatedReviews = state.delayedReviews.map((r) => {
      if (r.sourceCourseId === courseId && r.sourceLessonId === lessonId) {
        revChanged = true;
        let nextTitle = r.title;
        if (oldTitle && r.title.startsWith(oldTitle)) {
          nextTitle = `${cleanTitle}${r.title.slice(oldTitle.length)}`.slice(0, 100);
        } else if (r.mode === 'blind-recall') {
          nextTitle = `${cleanTitle} · 30 秒盲考回想`.slice(0, 100);
        } else if (r.mode === 'custom-flashcards') {
          nextTitle = `${cleanTitle} · 自訂抽考卡`.slice(0, 100);
        }
        if (nextTitle !== r.title) {
          renamedReviewTitles.set(r.id, nextTitle);
        }
        return { ...r, sourceLessonTitle: cleanTitle, title: nextTitle };
      }
      return r;
    });
    if (revChanged) nextReviews = updatedReviews;
  }

  // Keep matching weekly schedule items (both external lesson & delayed-review cards) in sync
  const extQuestId = makeExternalScheduleQuestSetId(courseId, lessonId);
  let nextSchedules = state.weeklySchedules;
  if (state.weeklySchedules) {
    let schedChanged = false;
    const updatedSchedules: typeof state.weeklySchedules = {};
    for (const [wk, sched] of Object.entries(state.weeklySchedules)) {
      let wkChanged = false;
      const items = sched.items.map((it) => {
        if (
          it.kind === 'external' &&
          (it.questSetId === extQuestId ||
            (it.externalCourseId === courseId && it.externalLessonId === lessonId))
        ) {
          wkChanged = true;
          return { ...it, title: cleanTitle };
        }
        if (
          it.kind === 'delayed-review' &&
          it.delayedReviewId &&
          renamedReviewTitles.has(it.delayedReviewId)
        ) {
          wkChanged = true;
          return { ...it, title: renamedReviewTitles.get(it.delayedReviewId)! };
        }
        return it;
      });
      if (wkChanged) {
        schedChanged = true;
        updatedSchedules[wk] = { ...sched, updatedAt: nowIso, items };
      } else {
        updatedSchedules[wk] = sched;
      }
    }
    if (schedChanged) nextSchedules = updatedSchedules;
  }

  return {
    ...state,
    externalCourses: nextCourses,
    ...(nextSchedules ? { weeklySchedules: nextSchedules } : {}),
    ...(nextReviews ? { delayedReviews: nextReviews } : {}),
  };
}

function inferEarliestExternalDateKey(
  courses: readonly ExternalCourseTrack[] | undefined,
  fallbackTodayKey: string,
): string {
  let earliest: string | null = null;
  for (const c of courses ?? []) {
    const candidates: (string | undefined)[] = [c.createdAt];
    for (const l of c.lessons) {
      if (l.completedAt) candidates.push(l.completedAt);
    }
    for (const iso of candidates) {
      if (!iso) continue;
      const ts = Date.parse(iso);
      if (!Number.isFinite(ts)) continue;
      const dk = getLocalDateKey(new Date(ts));
      if (!earliest || dk < earliest) earliest = dk;
    }
  }
  return earliest && earliest <= fallbackTodayKey ? earliest : fallbackTodayKey;
}

export function resolveReturnTaiwanBlueprint(
  state: Pick<PlayerState, 'externalCourses' | 'returnTaiwanBlueprint' | 'activeTier' | 'subjectBaselineTiers'>,
  todayKey: string = getLocalDateKey(),
): ReturnTaiwanBlueprintConfig {
  const saved = state.returnTaiwanBlueprint;
  const courses = state.externalCourses ?? [];

  // Infer publisher from first official imported course, defaulting to 'nani'
  const inferredPub =
    courses.find(
      (c): c is ExternalCourseTrack & { publisher: 'nani' | 'kanghsuan' | 'hanlin' } =>
        c.publisher === 'nani' || c.publisher === 'kanghsuan' || c.publisher === 'hanlin',
    )?.publisher ?? 'nani';

  // Infer starting grade from earliest imported official grade, or baseline tier
  let inferredStart: Exclude<ExternalGradeLevel, 'custom'> = 'g4-1';
  let minIdx = Number.POSITIVE_INFINITY;
  for (const c of courses) {
    if (c.gradeLevel === 'custom') continue;
    const idx = ORDERED_EXTERNAL_GRADES.indexOf(c.gradeLevel);
    if (idx >= 0 && idx < minIdx) {
      minIdx = idx;
      inferredStart = c.gradeLevel;
    }
  }
  if (!Number.isFinite(minIdx)) {
    const zhTier = state.subjectBaselineTiers?.chinese ?? state.activeTier ?? 3;
    inferredStart =
      zhTier <= 1
        ? 'g2-1'
        : zhTier === 2
          ? 'g3-1'
          : zhTier === 3
            ? 'g4-1'
            : zhTier === 4
              ? 'g5-1'
              : 'g6-1';
  }

  const startGrade = saved?.startGrade ?? inferredStart;
  const rawEnd = saved?.endGrade ?? 'g6-2';
  const startIdx = ORDERED_EXTERNAL_GRADES.indexOf(startGrade);
  const endIdx = ORDERED_EXTERNAL_GRADES.indexOf(rawEnd);
  const endGrade = endIdx >= startIdx ? rawEnd : startGrade;

  const subjects: ReturnTaiwanBlueprintSubject[] =
    saved?.subjects && saved.subjects.length > 0
      ? saved.subjects
      : ['chinese', 'math', 'science', 'social'];

  return {
    mode: saved?.mode ?? 'blueprint',
    publisher: saved?.publisher ?? inferredPub,
    startGrade,
    endGrade,
    subjects,
    bufferPreset: saved?.bufferPreset ?? 'standard',
    planStartDate:
      saved?.planStartDate && isValidExternalDateKey(saved.planStartDate, { maxYear: new Date().getFullYear() + 1 })
        ? saved.planStartDate
        : inferEarliestExternalDateKey(courses, todayKey),
  };
}

export function setReturnTaiwanTargetDate(
  state: PlayerState,
  targetDate: string | undefined,
  todayKey: string = getLocalDateKey(),
): PlayerState {
  if (!isValidExternalDateKey(targetDate)) {
    const { returnTaiwanTargetDate: _omit, ...rest } = state;
    return rest;
  }
  const resolved = resolveReturnTaiwanBlueprint(state, todayKey);
  return {
    ...state,
    returnTaiwanTargetDate: targetDate,
    returnTaiwanBlueprint: state.returnTaiwanBlueprint
      ? {
          ...resolved,
          planStartDate: state.returnTaiwanBlueprint.planStartDate ?? resolved.planStartDate,
        }
      : resolved,
  };
}

export function setReturnTaiwanBlueprint(
  state: PlayerState,
  patch: Partial<ReturnTaiwanBlueprintConfig>,
  todayKey: string = getLocalDateKey(),
): PlayerState {
  const current = resolveReturnTaiwanBlueprint(state, todayKey);
  const isOfficialGrade = (v: unknown): v is Exclude<ExternalGradeLevel, 'custom'> =>
    typeof v === 'string' && (ORDERED_EXTERNAL_GRADES as readonly string[]).includes(v);
  const nextStart: Exclude<ExternalGradeLevel, 'custom'> = isOfficialGrade(patch.startGrade)
    ? patch.startGrade
    : current.startGrade;
  const rawEnd: Exclude<ExternalGradeLevel, 'custom'> = isOfficialGrade(patch.endGrade)
    ? patch.endGrade
    : current.endGrade;
  const startIdx = ORDERED_EXTERNAL_GRADES.indexOf(nextStart);
  const endIdx = ORDERED_EXTERNAL_GRADES.indexOf(rawEnd);
  const nextEnd = endIdx >= startIdx ? rawEnd : nextStart;

  const nextSubjects =
    patch.subjects && patch.subjects.length > 0
      ? Array.from(
          new Set(
            patch.subjects.filter((s): s is ReturnTaiwanBlueprintSubject =>
              VALID_BLUEPRINT_SUBJECTS.includes(s),
            ),
          ),
        )
      : current.subjects;

  return {
    ...state,
    returnTaiwanBlueprint: {
      mode: patch.mode === 'imported-only' || patch.mode === 'blueprint' ? patch.mode : current.mode,
      publisher:
        patch.publisher === 'nani' || patch.publisher === 'kanghsuan' || patch.publisher === 'hanlin'
          ? patch.publisher
          : current.publisher,
      startGrade: nextStart,
      endGrade: nextEnd,
      subjects: nextSubjects.length > 0 ? nextSubjects : ['chinese'],
      bufferPreset:
        patch.bufferPreset && patch.bufferPreset in RETURN_TAIWAN_BUFFER_PRESETS
          ? patch.bufferPreset
          : current.bufferPreset,
      planStartDate:
        isValidExternalDateKey(patch.planStartDate, { maxYear: new Date().getFullYear() + 1 })
          ? patch.planStartDate
          : current.planStartDate,
    },
  };
}

/**
 * One-click helper: adjusts every active imported course's `lessonsPerWeek` (in 0.5-lesson steps,
 * clamped 0.5..5) to match the realistic effective-weeks recommended pace for its subject.
 */
export function applyRecommendedPacesToCourses(
  state: PlayerState,
  todayKey: string = getLocalDateKey(),
  nowIso: string = new Date().toISOString(),
): PlayerState {
  const courses = state.externalCourses ?? [];
  if (courses.length === 0) return state;
  const summary = computeReturnTaiwanProgress(state, todayKey);
  if (summary.effectiveStudyWeeks === null) return state;

  const recBySubj = new Map<ExternalSubjectId, number>();
  for (const s of summary.bySubject) {
    if (s.recommendedWeeklySlot > 0) {
      recBySubj.set(s.subjectId, s.recommendedWeeklySlot);
    }
  }
  if (recBySubj.size === 0) return state;

  let changed = false;
  const nextCourses = courses.map((c) => {
    const activeRemaining = c.lessons.filter((l) => !l.skipped && !isExternalLessonDone(l)).length;
    if (activeRemaining === 0) return c;
    const rec = recBySubj.get(c.subjectId);
    if (rec === undefined) return c;
    const clamped = Math.max(0.5, Math.min(5, rec));
    if (Math.abs(c.lessonsPerWeek - clamped) < 0.01) return c;
    changed = true;
    return { ...c, lessonsPerWeek: clamped, updatedAt: nowIso };
  });

  if (!changed) return state;
  return {
    ...state,
    externalCourses: nextCourses,
  };
}

function buildDelayedReviewForLesson(
  course: ExternalCourseTrack,
  lesson: ExternalCourseLesson,
  dueDate: string,
  nowIso: string,
  idPrefix: string = 'dr',
): DelayedReviewItem {
  const mode = resolveDelayedReviewModeForLesson(lesson);
  // Keep reviewId <= 96 chars so `dr:${reviewId}` never exceeds 100-char sanitization caps
  const rawId = `${idPrefix}-${course.id.slice(0, 32)}-${lesson.id.slice(0, 32)}-${dueDate}`;
  const reviewId = rawId.slice(0, 96);
  const questSetId =
    mode === 'paired-quest' && lesson.pairedQuestSetId
      ? lesson.pairedQuestSetId
      : makeDelayedReviewScheduleQuestSetId(reviewId);
  const title =
    mode === 'paired-quest'
      ? lesson.pairedQuestTitle || `${lesson.title} · 3 天驗收`
      : mode === 'custom-flashcards'
        ? `${lesson.title} · 自訂抽考卡`
        : `${lesson.title} · 30 秒盲考回想`;

  return {
    id: reviewId,
    mode,
    questSetId,
    subjectId: mapExternalSubjectToCoreSubject(course.subjectId),
    title,
    sourceCourseId: course.id,
    sourceCourseTitle: course.title,
    sourceLessonId: lesson.id,
    sourceLessonTitle: lesson.title,
    ...(mode === 'custom-flashcards' && lesson.customFlashcards
      ? { customFlashcards: lesson.customFlashcards }
      : {}),
    ...(lesson.voiceMemoId ? { day0VoiceMemoId: lesson.voiceMemoId } : {}),
    ...(lesson.teachBackNote ? { day0TeachBackNote: lesson.teachBackNote } : {}),
    dueDate,
    createdAt: nowIso,
  };
}

export interface ExternalLessonCheckInInput {
  courseId: string;
  lessonId: string;
  selfRating: ExternalLessonSelfRating;
  quizScore?: number;
  teachBackNote?: string;
  voiceMemoId?: string;
  voiceDurationSec?: number;
  now?: Date;
}

export interface ExternalLessonCheckInResult {
  state: PlayerState;
  awardedTokens: number;
  dailyCapReached: boolean;
  alreadyRewarded: boolean;
  scheduledDelayedReview: DelayedReviewItem | null;
}

/**
 * Completes an external video lesson after the child submits a 15–60s Little Teacher voice
 * teach-back (or reflection note). Enforces 1x reward per lesson and a 3-lesson daily cap,
 * marks any matching weekly schedule item completed, and ALWAYS queues a +3 day delayed
 * verification item using the 3-tier fallback:
 *  Tier 1: paired built-in QuestVault quest
 *  Tier 2: parent-supplied custom vocab/Q&A flashcards
 *  Tier 3: universal 30s no-peek blind recall voice check (with Day 0 comparison!)
 */
export function completeExternalLessonCheckIn(
  state: PlayerState,
  input: ExternalLessonCheckInInput,
): ExternalLessonCheckInResult {
  const now = input.now ?? new Date();
  const nowIso = now.toISOString();
  const todayKey = getLocalDateKey(now);

  const courses = state.externalCourses ?? [];
  const course = courses.find((c) => c.id === input.courseId);
  const lesson = course?.lessons.find((l) => l.id === input.lessonId);
  if (!course || !lesson) {
    return {
      state,
      awardedTokens: 0,
      dailyCapReached: false,
      alreadyRewarded: false,
      scheduledDelayedReview: null,
    };
  }

  const alreadyRewarded = Boolean(lesson.rewardGrantedAt);
  const prevDaily =
    state.externalDailyTokens?.dateKey === todayKey
      ? state.externalDailyTokens
      : { dateKey: todayKey, count: 0, earned: 0 };
  const dailyCapReached = !alreadyRewarded && prevDaily.count >= EXTERNAL_DAILY_CHECKIN_CAP;
  const awardedTokens = alreadyRewarded || dailyCapReached ? 0 : EXTERNAL_LESSON_CHECKIN_TOKENS;

  const cleanScore =
    typeof input.quizScore === 'number' && Number.isFinite(input.quizScore)
      ? Math.max(0, Math.min(100, Math.round(input.quizScore)))
      : undefined;
  const cleanNote = input.teachBackNote?.trim().slice(0, 300) || undefined;
  const cleanDuration =
    typeof input.voiceDurationSec === 'number' && Number.isFinite(input.voiceDurationSec)
      ? Math.max(1, Math.min(120, Math.round(input.voiceDurationSec)))
      : undefined;

  const updatedLesson: ExternalCourseLesson = {
    ...lesson,
    skipped: false,
    completedAt: lesson.completedAt ?? nowIso,
    reviewStatus:
      lesson.reviewStatus === 'verified-mastered' ? 'verified-mastered' : 'pending-review',
    selfRating: input.selfRating,
    ...(cleanScore !== undefined ? { quizScore: cleanScore } : {}),
    ...(cleanNote ? { teachBackNote: cleanNote } : {}),
    ...(input.voiceMemoId ? { voiceMemoId: input.voiceMemoId } : {}),
    ...(cleanDuration ? { voiceDurationSec: cleanDuration } : {}),
    rewardGrantedAt: lesson.rewardGrantedAt ?? (awardedTokens > 0 ? nowIso : undefined),
  };
  delete updatedLesson.priorCompleted;

  const nextCourses = courses.map((c) =>
    c.id === course.id
      ? {
          ...c,
          updatedAt: nowIso,
          lessons: c.lessons.map((l) => (l.id === lesson.id ? updatedLesson : l)),
        }
      : c,
  );

  // Mark matching weekly schedule item completed if present in current week
  const weekKey = getIsoWeekKey(now);
  let nextSchedules = state.weeklySchedules;
  const currentWeek = state.weeklySchedules?.[weekKey];
  if (currentWeek) {
    const extQuestId = makeExternalScheduleQuestSetId(course.id, lesson.id);
    let touched = false;
    const nextItems = currentWeek.items.map((it) => {
      if (
        (it.externalCourseId === course.id && it.externalLessonId === lesson.id) ||
        it.questSetId === extQuestId
      ) {
        touched = true;
        return { ...it, completedAt: it.completedAt ?? nowIso };
      }
      return it;
    });
    if (touched) {
      nextSchedules = {
        ...state.weeklySchedules,
        [weekKey]: {
          ...currentWeek,
          updatedAt: nowIso,
          items: nextItems,
        },
      };
    }
  }

  // ALWAYS schedule a +3 day delayed verification using the 3-tier strategy!
  let scheduledDelayedReview: DelayedReviewItem | null = null;
  let nextDelayedReviews = state.delayedReviews ?? [];
  let archivedDailyLog = state.archivedDailyLog;
  const alreadyPending = nextDelayedReviews.some(
    (r) => r.sourceLessonId === lesson.id && r.sourceCourseId === course.id && !r.completedAt,
  );
  if (!alreadyPending) {
    const dueDate = addDaysToDateKey(todayKey, DELAYED_REVIEW_OFFSET_DAYS);
    scheduledDelayedReview = buildDelayedReviewForLesson(course, updatedLesson, dueDate, nowIso);
    const combined = [scheduledDelayedReview, ...nextDelayedReviews];
    if (combined.length > MAX_DELAYED_REVIEWS) {
      archivedDailyLog = foldDelayedReviewsIntoArchivedLog(
        archivedDailyLog,
        combined.slice(MAX_DELAYED_REVIEWS),
      );
    }
    nextDelayedReviews = combined.slice(0, MAX_DELAYED_REVIEWS);
  }

  const nextState: PlayerState = {
    ...state,
    tokens: state.tokens + awardedTokens,
    externalCourses: nextCourses,
    ...(nextSchedules ? { weeklySchedules: nextSchedules } : {}),
    ...(nextDelayedReviews.length > 0 ? { delayedReviews: nextDelayedReviews } : {}),
    ...(archivedDailyLog ? { archivedDailyLog } : {}),
    externalDailyTokens:
      awardedTokens > 0
        ? {
            dateKey: todayKey,
            count: prevDaily.count + 1,
            earned: prevDaily.earned + awardedTokens,
          }
        : prevDaily,
  };

  return {
    state: nextState,
    awardedTokens,
    dailyCapReached,
    alreadyRewarded,
    scheduledDelayedReview,
  };
}

export interface CompleteDelayedRecallInput {
  reviewId: string;
  recallVoiceMemoId?: string;
  recallVoiceDurationSec?: number;
  recallNote?: string;
  flashcardScorePct?: number;
  now?: Date;
}

export interface CompleteDelayedRecallResult {
  state: PlayerState;
  awardedTokens: number;
  alreadyCompleted: boolean;
}

/**
 * Completes a Tier-2 ('custom-flashcards') or Tier-3 ('blind-recall') delayed verification item
 * once it is due. Grants one-time +20 memory-lock tokens (guarded by `rewardGrantedAt` and
 * `dueDate <= todayKey`), marks matching schedule items complete, and stores Day+3 recall memo.
 */
export function completeDelayedRecallReview(
  state: PlayerState,
  input: CompleteDelayedRecallInput,
): CompleteDelayedRecallResult {
  const now = input.now ?? new Date();
  const nowIso = now.toISOString();
  const todayKey = getLocalDateKey(now);

  const reviews = state.delayedReviews ?? [];
  const target = reviews.find((r) => r.id === input.reviewId);
  if (!target) {
    return { state, awardedTokens: 0, alreadyCompleted: false };
  }
  if (target.completedAt || target.rewardGrantedAt) {
    return { state, awardedTokens: 0, alreadyCompleted: true };
  }
  if (target.dueDate > todayKey) {
    return { state, awardedTokens: 0, alreadyCompleted: false };
  }

  const awardedTokens = DELAYED_RECALL_TOKENS;
  const cleanNote = input.recallNote?.trim().slice(0, 300) || undefined;
  const cleanDur =
    typeof input.recallVoiceDurationSec === 'number' && Number.isFinite(input.recallVoiceDurationSec)
      ? Math.max(1, Math.min(120, Math.round(input.recallVoiceDurationSec)))
      : undefined;
  const cleanPct =
    typeof input.flashcardScorePct === 'number' && Number.isFinite(input.flashcardScorePct)
      ? Math.max(0, Math.min(100, Math.round(input.flashcardScorePct)))
      : undefined;

  const nextReviews = reviews.map((r) =>
    r.id === target.id
      ? {
          ...r,
          completedAt: nowIso,
          rewardGrantedAt: nowIso,
          ...(input.recallVoiceMemoId ? { recallVoiceMemoId: input.recallVoiceMemoId } : {}),
          ...(cleanDur !== undefined ? { recallVoiceDurationSec: cleanDur } : {}),
          ...(cleanNote ? { recallNote: cleanNote } : {}),
          ...(cleanPct !== undefined ? { flashcardScorePct: cleanPct } : {}),
        }
      : r,
  );

  // Mark matching weekly schedule item completed if present
  const weekKey = getIsoWeekKey(now);
  let nextSchedules = state.weeklySchedules;
  const currentWeek = state.weeklySchedules?.[weekKey];
  if (currentWeek) {
    let touched = false;
    const nextItems = currentWeek.items.map((it) => {
      if (it.delayedReviewId === target.id || it.questSetId === target.questSetId) {
        touched = true;
        return { ...it, completedAt: it.completedAt ?? nowIso };
      }
      return it;
    });
    if (touched) {
      nextSchedules = {
        ...state.weeklySchedules,
        [weekKey]: {
          ...currentWeek,
          updatedAt: nowIso,
          items: nextItems,
        },
      };
    }
  }

  // If the source lesson was flagged 'needs-review' by the parent, surface it back in the
  // Parent Voice Review Inbox now that the child has completed the Day+3 recall!
  let nextCourses = state.externalCourses;
  if (nextCourses && target.sourceCourseId && target.sourceLessonId) {
    let courseTouched = false;
    const mapped = nextCourses.map((c) => {
      if (c.id !== target.sourceCourseId) return c;
      return {
        ...c,
        lessons: c.lessons.map((l) => {
          if (l.id === target.sourceLessonId && l.reviewStatus === 'needs-review') {
            courseTouched = true;
            return { ...l, reviewStatus: 'pending-review' as const };
          }
          return l;
        }),
      };
    });
    if (courseTouched) nextCourses = mapped;
  }

  let nextState: PlayerState = {
    ...state,
    tokens: state.tokens + awardedTokens,
    delayedReviews: nextReviews,
    ...(nextCourses ? { externalCourses: nextCourses } : {}),
    ...(nextSchedules ? { weeklySchedules: nextSchedules } : {}),
  };

  if (cleanPct !== undefined && cleanPct < 80) {
    nextState = recordWeeklyMistakeEvents(
      nextState,
      [
        {
          subjectTag: 'onestudy',
          sourceQuestId: makeExternalScheduleQuestSetId(
            target.sourceCourseId,
            target.sourceLessonId,
          ),
          itemKey: target.sourceLessonId,
          label: target.sourceLessonTitle,
        },
      ],
      nowIso,
    );
  }

  return {
    state: nextState,
    awardedTokens,
    alreadyCompleted: false,
  };
}

export interface ParentReviewExternalLessonResult {
  state: PlayerState;
  bonusTokens: number;
  queuedReinforcement: boolean;
}

/**
 * Parent listens to the child's 30–60s Little Teacher voice teach-back and marks it either:
 * - 'verified-mastered': grants one-time +15 bonus tokens + sets kid celebration banner
 * - 'needs-review': flags lesson for reinforcement and guarantees a +3 day delayed review
 */
export function reviewExternalLessonByParent(
  state: PlayerState,
  params: {
    courseId: string;
    lessonId: string;
    decision: 'verified-mastered' | 'needs-review';
    note?: string;
    now?: Date;
  },
): ParentReviewExternalLessonResult {
  const now = params.now ?? new Date();
  const nowIso = now.toISOString();
  const todayKey = getLocalDateKey(now);

  const courses = state.externalCourses ?? [];
  const course = courses.find((c) => c.id === params.courseId);
  const lesson = course?.lessons.find((l) => l.id === params.lessonId);
  if (!course || !lesson) {
    return { state, bonusTokens: 0, queuedReinforcement: false };
  }

  const cleanFeedback = params.note?.trim().slice(0, 240) || undefined;
  let bonusTokens = 0;
  let nextPendingBonus = state.pendingParentVerifiedBonus;
  let nextDelayedReviews = state.delayedReviews ?? [];
  let queuedReinforcement = false;

  const updatedLesson: ExternalCourseLesson = {
    ...lesson,
    reviewStatus: params.decision,
    ...(cleanFeedback ? { parentFeedbackNote: cleanFeedback } : {}),
  };

  if (params.decision === 'verified-mastered') {
    if (!lesson.parentVerifiedAt) {
      bonusTokens = EXTERNAL_PARENT_VERIFY_BONUS;
      updatedLesson.parentVerifiedAt = nowIso;
      const prevTitles = nextPendingBonus?.titles ?? [];
      nextPendingBonus = {
        count: (nextPendingBonus?.count ?? 0) + 1,
        tokens: (nextPendingBonus?.tokens ?? 0) + bonusTokens,
        titles: [...prevTitles, lesson.title].slice(-5),
      };
    }
  } else if (params.decision === 'needs-review') {
    const dueDate = addDaysToDateKey(todayKey, DELAYED_REVIEW_OFFSET_DAYS);
    const hasPending = nextDelayedReviews.some(
      (r) => r.sourceLessonId === lesson.id && r.sourceCourseId === course.id && !r.completedAt,
    );
    let archivedDailyLog = state.archivedDailyLog;
    if (!hasPending) {
      const reinforcement = buildDelayedReviewForLesson(
        course,
        updatedLesson,
        dueDate,
        nowIso,
        'dr-re',
      );
      const combined = [reinforcement, ...nextDelayedReviews];
      if (combined.length > MAX_DELAYED_REVIEWS) {
        archivedDailyLog = foldDelayedReviewsIntoArchivedLog(
          archivedDailyLog,
          combined.slice(MAX_DELAYED_REVIEWS),
        );
      }
      nextDelayedReviews = combined.slice(0, MAX_DELAYED_REVIEWS);
      queuedReinforcement = true;
    }
    state = archivedDailyLog ? { ...state, archivedDailyLog } : state;
  }

  const nextCourses = courses.map((c) =>
    c.id === course.id
      ? {
          ...c,
          updatedAt: nowIso,
          lessons: c.lessons.map((l) => (l.id === lesson.id ? updatedLesson : l)),
        }
      : c,
  );

  let nextState: PlayerState = {
    ...state,
    tokens: state.tokens + bonusTokens,
    externalCourses: nextCourses,
    ...(nextPendingBonus ? { pendingParentVerifiedBonus: nextPendingBonus } : {}),
    ...(nextDelayedReviews.length > 0 ? { delayedReviews: nextDelayedReviews } : {}),
  };

  if (params.decision === 'needs-review') {
    nextState = recordWeeklyMistakeEvents(
      nextState,
      [
        {
          subjectTag: 'onestudy',
          sourceQuestId: makeExternalScheduleQuestSetId(course.id, lesson.id),
          itemKey: lesson.id,
          label: lesson.title,
        },
      ],
      nowIso,
    );
  }

  return {
    state: nextState,
    bonusTokens,
    queuedReinforcement,
  };
}

export function acknowledgeParentVerifiedBonus(state: PlayerState): PlayerState {
  if (!state.pendingParentVerifiedBonus) return state;
  const { pendingParentVerifiedBonus: _omit, ...rest } = state;
  return rest;
}

/**
 * Marks any DUE Tier-1 ('paired-quest') delayed verification item for `questSetId` completed
 * when the child passes it independently. Intentionally ignores items whose `dueDate` is still
 * in the future so playing on Day 0 cannot clear a Day +3 spaced retrieval check early.
 */
export function markDelayedReviewCompleted(
  state: PlayerState,
  questSetId: string,
  now: Date = new Date(),
  assisted?: boolean,
): PlayerState {
  if (assisted) return state;
  const reviews = state.delayedReviews;
  if (!reviews || reviews.length === 0) return state;

  const todayKey = getLocalDateKey(now);
  const nowIso = now.toISOString();
  let changed = false;
  const completedItems: DelayedReviewItem[] = [];

  const next = reviews.map((r) => {
    if (
      !r.completedAt &&
      r.mode === 'paired-quest' &&
      r.questSetId === questSetId &&
      r.dueDate <= todayKey
    ) {
      changed = true;
      const doneItem = { ...r, completedAt: nowIso };
      completedItems.push(doneItem);
      return doneItem;
    }
    return r;
  });

  if (!changed) return state;

  // Stamp matching delayed-review items in active weekly schedule
  const completedIds = new Set(completedItems.map((r) => r.id));
  const weekKey = getIsoWeekKey(now);
  let nextSchedules = state.weeklySchedules;
  const currentWeek = state.weeklySchedules?.[weekKey];
  if (currentWeek) {
    let schedTouched = false;
    const nextItems = currentWeek.items.map((it) => {
      if (it.kind === 'delayed-review' && it.delayedReviewId && completedIds.has(it.delayedReviewId) && !it.completedAt) {
        schedTouched = true;
        return { ...it, completedAt: nowIso };
      }
      return it;
    });
    if (schedTouched) {
      nextSchedules = {
        ...state.weeklySchedules,
        [weekKey]: { ...currentWeek, updatedAt: nowIso, items: nextItems },
      };
    }
  }

  // Re-open any source lesson flagged 'needs-review' back to 'pending-review' so parent can verify
  let nextCourses = state.externalCourses;
  if (nextCourses && completedItems.length > 0) {
    const sourcePairs = new Set(
      completedItems.map((r) => `${r.sourceCourseId}:${r.sourceLessonId}`),
    );
    let courseTouched = false;
    const mapped = nextCourses.map((c) => ({
      ...c,
      lessons: c.lessons.map((l) => {
        if (sourcePairs.has(`${c.id}:${l.id}`) && l.reviewStatus === 'needs-review') {
          courseTouched = true;
          return { ...l, reviewStatus: 'pending-review' as const };
        }
        return l;
      }),
    }));
    if (courseTouched) nextCourses = mapped;
  }

  return {
    ...state,
    delayedReviews: next,
    ...(nextCourses ? { externalCourses: nextCourses } : {}),
    ...(nextSchedules ? { weeklySchedules: nextSchedules } : {}),
  };
}

export function getDueDelayedReviews(
  state: Pick<PlayerState, 'delayedReviews'>,
  todayKey: string = getLocalDateKey(),
): DelayedReviewItem[] {
  return (state.delayedReviews ?? [])
    .filter((r) => !r.completedAt && r.dueDate <= todayKey)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export interface PendingVoiceReviewEntry {
  courseId: string;
  courseTitle: string;
  platformName: string;
  subjectId: ExternalSubjectId;
  gradeLevel: ExternalGradeLevel;
  lesson: ExternalCourseLesson;
  /** Optional completed Day+3 blind-recall item for side-by-side parent listening */
  completedRecall?: DelayedReviewItem;
}

export function getPendingVoiceReviewLessons(
  state: Pick<PlayerState, 'externalCourses' | 'delayedReviews'>,
): PendingVoiceReviewEntry[] {
  const recalls = state.delayedReviews ?? [];
  const out: PendingVoiceReviewEntry[] = [];
  for (const course of state.externalCourses ?? []) {
    for (const lesson of course.lessons) {
      if (lesson.completedAt && lesson.reviewStatus === 'pending-review') {
        const completedRecall = recalls.find(
          (r) =>
            r.sourceCourseId === course.id &&
            r.sourceLessonId === lesson.id &&
            Boolean(r.completedAt) &&
            (Boolean(r.recallVoiceMemoId) || Boolean(r.recallNote) || r.flashcardScorePct !== undefined),
        );
        out.push({
          courseId: course.id,
          courseTitle: course.title,
          platformName: course.platformName,
          subjectId: course.subjectId,
          gradeLevel: course.gradeLevel,
          lesson,
          ...(completedRecall ? { completedRecall } : {}),
        });
      }
    }
  }
  return out.sort((a, b) => (b.lesson.completedAt ?? '').localeCompare(a.lesson.completedAt ?? ''));
}

export function getNextUncompletedLessonsForCourse(
  course: ExternalCourseTrack,
  limit: number = 3,
): ExternalCourseLesson[] {
  return course.lessons
    .filter((l) => !isExternalLessonDone(l) && !l.skipped)
    .slice(0, Math.max(0, limit));
}

export type SubjectPaceStatus = 'no-target' | 'completed' | 'ahead' | 'on-track' | 'behind';

export interface SubjectTransitionProgress {
  subjectId: ExternalSubjectId;
  labelZh: string;
  emoji: string;
  accentHex: string;
  completedLessons: number;
  importedTotalLessons: number;
  plannedFutureLessons: number;
  plannedFutureSemesters: number;
  totalLessons: number;
  verifiedCount: number;
  remainingLessons: number;
  pct: number;
  verifiedPct: number;
  /** Expected completion % today along the plan timeline (null when no target date is set) */
  expectedPctToday: number | null;
  /** Positive = ahead of schedule by N lessons; negative = behind schedule by N lessons */
  deltaLessonsVsSchedule: number | null;
  /** Current configured lessons/week across active courses in this subject */
  currentPacePerWeek: number;
  /** Actual average lessons completed per week over the past 8 weeks */
  actualRecentLessonsPerWeek: number;
  /** Exact required lessons per effective study week to finish before the pre-move buffer */
  requiredLessonsPerWeek: number | null;
  /** Recommended practical weekly slot (rounded up to 0.5-lesson steps, 0.5..5) */
  recommendedWeeklySlot: number;
  /** Needed active study weeks at current configured pace */
  estimatedWeeksLeft: number;
  /** Positive = weeks ahead of realistic effective study weeks; negative = weeks behind */
  weeksAheadOrBehind: number | null;
  status: SubjectPaceStatus;
}

export interface ReturnTaiwanProgressSummary {
  hasCourses: boolean;
  blueprint: ReturnTaiwanBlueprintConfig;
  bufferMeta: ReturnTaiwanBufferPresetMeta;
  targetDate?: string;
  daysUntilTarget: number | null;
  /** Raw calendar weeks until targetDate (rounded to 1 decimal) */
  calendarWeeksRemaining: number | null;
  /** Floor integer calendar weeks until targetDate (backward-compatible) */
  weeksUntilTarget: number | null;
  /** Realistic effective study weeks after deducting holiday/sick buffer & pre-move buffer */
  effectiveStudyWeeks: number | null;
  /** Total weeks reserved for vacations, sick days, and pre-move final buffer */
  bufferWeeksReserved: number | null;
  importedTotalLessons: number;
  plannedFutureLessons: number;
  plannedFutureSemesters: number;
  totalLessons: number;
  completedLessons: number;
  remainingLessons: number;
  verifiedLessons: number;
  pendingReviewCount: number;
  dueDelayedReviewCount: number;
  overallPct: number;
  verifiedPct: number;
  /** Expected overall completion % today along [planStartDate .. targetDate - preMoveBuffer] */
  expectedPctToday: number | null;
  /** Positive = ahead of schedule by N lessons; negative = behind by N lessons */
  deltaLessonsVsSchedule: number | null;
  /** Sum of required lessons/effective-week across all tracked subjects */
  totalRequiredLessonsPerWeek: number | null;
  /** Sum of practical recommended weekly slots (0.5 steps) across all tracked subjects */
  totalRecommendedWeeklySlots: number;
  /** Sum of currently configured lessonsPerWeek across subjects */
  totalConfiguredLessonsPerWeek: number;
  /** Actual average total lessons completed per week over the last 8 weeks */
  actualRecentTotalPerWeek: number;
  /** Needed active study weeks (bottleneck subject) at current configured pace */
  estimatedWeeksToFinish: number;
  /** Realistic calendar projected finish date (accounting for effectiveRatio) */
  projectedFinishDate: string | null;
  /** Positive = weeks ahead of effective study weeks; negative = weeks behind */
  weeksAheadOrBehind: number | null;
  paceStatus: 'no-target' | 'completed' | 'ahead' | 'on-track' | 'behind';
  bySubject: SubjectTransitionProgress[];
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function roundUpHalfStep(n: number): number {
  if (n <= 0) return 0;
  return Math.min(5, Math.max(0.5, Math.ceil(n * 2) / 2));
}

export function computeReturnTaiwanProgress(
  state: Pick<
    PlayerState,
    | 'externalCourses'
    | 'delayedReviews'
    | 'returnTaiwanTargetDate'
    | 'returnTaiwanBlueprint'
    | 'activeTier'
    | 'subjectBaselineTiers'
  >,
  todayKey: string = getLocalDateKey(),
): ReturnTaiwanProgressSummary {
  const courses = state.externalCourses ?? [];
  const blueprint = resolveReturnTaiwanBlueprint(state, todayKey);
  const bufferMeta = RETURN_TAIWAN_BUFFER_PRESETS[blueprint.bufferPreset];

  const targetDate = isValidExternalDateKey(state.returnTaiwanTargetDate)
    ? state.returnTaiwanTargetDate
    : undefined;
  const daysUntilTarget = targetDate ? daysBetweenDateKeys(todayKey, targetDate) : null;
  const calendarWeeksRemaining =
    daysUntilTarget !== null ? Math.max(0, round1(daysUntilTarget / 7)) : null;
  const weeksUntilTarget =
    daysUntilTarget !== null ? Math.max(0, Math.floor(daysUntilTarget / 7)) : null;

  // Deduct pre-move final buffer weeks FIRST, then apply realistic active-week ratio (e.g. 80%)
  const effectiveStudyWeeks =
    calendarWeeksRemaining !== null
      ? Math.max(
          0,
          round1(
            Math.max(0, calendarWeeksRemaining - bufferMeta.preMoveBufferWeeks) *
              bufferMeta.effectiveRatio,
          ),
        )
      : null;
  const bufferWeeksReserved =
    calendarWeeksRemaining !== null && effectiveStudyWeeks !== null
      ? Math.max(0, Math.round(calendarWeeksRemaining - effectiveStudyWeeks))
      : null;

  // Expected completion % today along [planStartDate .. studyDeadlineDate]
  let expectedPctToday: number | null = null;
  if (targetDate) {
    const planStart = blueprint.planStartDate ?? todayKey;
    const studyDeadline = addDaysToDateKey(targetDate, -bufferMeta.preMoveBufferWeeks * 7);
    const totalSpanDays = daysBetweenDateKeys(planStart, studyDeadline);
    if (totalSpanDays <= 0) {
      expectedPctToday = 100;
    } else {
      const elapsedDays = Math.max(0, Math.min(totalSpanDays, daysBetweenDateKeys(planStart, todayKey)));
      expectedPctToday = Math.round((elapsedDays / totalSpanDays) * 100);
    }
  }

  // Recent 8-week velocity window
  const recentWindowStart = addDaysToDateKey(todayKey, -55);
  const planAgeDays = blueprint.planStartDate
    ? Math.max(7, Math.min(56, daysBetweenDateKeys(blueprint.planStartDate, todayKey) + 1))
    : 56;
  const recentWeeksDivisor = Math.max(1, planAgeDays / 7);

  // Determine active grade range for blueprint future-semester projection
  const startIdx = Math.max(0, ORDERED_EXTERNAL_GRADES.indexOf(blueprint.startGrade));
  const endIdx = Math.max(startIdx, ORDERED_EXTERNAL_GRADES.indexOf(blueprint.endGrade));
  const blueprintGrades = ORDERED_EXTERNAL_GRADES.slice(startIdx, endIdx + 1);
  const blueprintSubjectSet = new Set<ExternalSubjectId>(blueprint.subjects);

  const allSubjects: ExternalSubjectId[] = ['chinese', 'math', 'science', 'social', 'life', 'english'];

  let importedTotalLessons = 0;
  let plannedFutureLessons = 0;
  let plannedFutureSemesters = 0;
  let totalLessons = 0;
  let completedLessons = 0;
  let verifiedLessons = 0;
  let maxWeeksNeeded = 0;
  let totalConfiguredLessonsPerWeek = 0;
  let totalRequiredRaw = 0;
  let totalRecommendedWeeklySlots = 0;
  let actualRecentTotalLessons = 0;

  const bySubject: SubjectTransitionProgress[] = [];

  for (const subj of allSubjects) {
    const subjCourses = courses.filter((c) => c.subjectId === subj);
    const includeFuture =
      blueprint.mode === 'blueprint' && blueprintSubjectSet.has(subj);
    if (subjCourses.length === 0 && !includeFuture) continue;

    let subImportedTotal = 0;
    let subDone = 0;
    let subVerified = 0;
    let subRecentDone = 0;
    let subConfiguredPace = 0;
    let subImportedRemaining = 0;
    const importedGradeSet = new Set<string>();

    for (const c of subjCourses) {
      if (c.gradeLevel !== 'custom') importedGradeSet.add(c.gradeLevel);
      const activeLessons = c.lessons.filter((l) => !l.skipped);
      const doneLessons = activeLessons.filter((l) => isExternalLessonDone(l));
      const done = doneLessons.length;
      const verified = activeLessons.filter(
        (l) => l.reviewStatus === 'verified-mastered' || l.priorCompleted === true,
      ).length;
      const remaining = Math.max(0, activeLessons.length - done);

      for (const l of doneLessons) {
        if (!l.completedAt || l.priorCompleted) continue;
        const ts = Date.parse(l.completedAt);
        if (Number.isFinite(ts)) {
          const dk = getLocalDateKey(new Date(ts));
          if (dk >= recentWindowStart && dk <= todayKey) {
            subRecentDone += 1;
          }
        }
      }

      subImportedTotal += activeLessons.length;
      subDone += done;
      subVerified += verified;
      subImportedRemaining += remaining;
      if (remaining > 0 && subConfiguredPace === 0) {
        subConfiguredPace = Math.max(0.5, c.lessonsPerWeek);
      }
    }

    // Fallback configured pace if all imported books are finished or none imported yet
    if (subConfiguredPace === 0) {
      const latestCourse = subjCourses[subjCourses.length - 1];
      subConfiguredPace = latestCourse
        ? Math.max(0.5, latestCourse.lessonsPerWeek)
        : subj === 'chinese' || subj === 'math'
          ? 2
          : 1;
    }

    let subFutureLessons = 0;
    let subFutureSemesters = 0;
    if (includeFuture) {
      const pubCounts = OFFICIAL_ONESTUDY_LESSON_COUNTS[blueprint.publisher];
      for (const gr of blueprintGrades) {
        if (importedGradeSet.has(gr)) continue;
        const cnt = pubCounts[gr]?.[subj] ?? 0;
        if (cnt > 0) {
          subFutureLessons += cnt;
          subFutureSemesters += 1;
        }
      }
    }

    const subTotal = subImportedTotal + subFutureLessons;
    if (subTotal === 0) continue;

    const subRemaining = Math.max(0, subImportedRemaining + subFutureLessons);
    const subWeeksNeeded =
      subRemaining > 0 ? Math.ceil(subRemaining / Math.max(0.5, subConfiguredPace)) : 0;
    const subPct = Math.round((subDone / subTotal) * 100);
    const subVerifiedPct = Math.round((subVerified / subTotal) * 100);
    const subRecentRate = round1(subRecentDone / recentWeeksDivisor);

    const subRequiredPace =
      effectiveStudyWeeks !== null
        ? subRemaining === 0
          ? 0
          : effectiveStudyWeeks > 0
            ? round1(subRemaining / effectiveStudyWeeks)
            : subRemaining
        : null;
    const subRecSlot = subRequiredPace !== null ? roundUpHalfStep(subRequiredPace) : 0;

    const subDeltaLessons =
      expectedPctToday !== null
        ? Math.round(subDone - subTotal * (expectedPctToday / 100))
        : null;

    const subWeeksDelta =
      effectiveStudyWeeks !== null
        ? round1(effectiveStudyWeeks - subWeeksNeeded)
        : null;

    let subStatus: SubjectPaceStatus = 'no-target';
    if (subRemaining === 0) {
      subStatus = 'completed';
    } else if (daysUntilTarget !== null && daysUntilTarget < 0) {
      subStatus = 'behind';
    } else if (effectiveStudyWeeks !== null && subWeeksDelta !== null) {
      const behindExpectedLine =
        expectedPctToday !== null && expectedPctToday >= 10 && subPct < expectedPctToday - 8;
      if (behindExpectedLine || subWeeksDelta < -1.5) {
        subStatus = 'behind';
      } else if (subWeeksDelta >= 3 && (expectedPctToday === null || subPct >= expectedPctToday - 2)) {
        subStatus = 'ahead';
      } else {
        subStatus = 'on-track';
      }
    }

    importedTotalLessons += subImportedTotal;
    plannedFutureLessons += subFutureLessons;
    plannedFutureSemesters += subFutureSemesters;
    totalLessons += subTotal;
    completedLessons += subDone;
    verifiedLessons += subVerified;
    actualRecentTotalLessons += subRecentDone;
    maxWeeksNeeded = Math.max(maxWeeksNeeded, subWeeksNeeded);
    if (subRemaining > 0) {
      totalConfiguredLessonsPerWeek += subConfiguredPace;
      if (subRequiredPace !== null) totalRequiredRaw += subRequiredPace;
      totalRecommendedWeeklySlots += subRecSlot;
    }

    const meta = EXTERNAL_SUBJECT_META[subj];
    bySubject.push({
      subjectId: subj,
      labelZh: meta.labelZh,
      emoji: meta.emoji,
      accentHex: meta.accentHex,
      completedLessons: subDone,
      importedTotalLessons: subImportedTotal,
      plannedFutureLessons: subFutureLessons,
      plannedFutureSemesters: subFutureSemesters,
      totalLessons: subTotal,
      verifiedCount: subVerified,
      remainingLessons: subRemaining,
      pct: subPct,
      verifiedPct: subVerifiedPct,
      expectedPctToday,
      deltaLessonsVsSchedule: subDeltaLessons,
      currentPacePerWeek: subConfiguredPace,
      actualRecentLessonsPerWeek: subRecentRate,
      requiredLessonsPerWeek: subRequiredPace,
      recommendedWeeklySlot: subRecSlot,
      estimatedWeeksLeft: subWeeksNeeded,
      weeksAheadOrBehind: subWeeksDelta,
      status: subStatus,
    });
  }

  const remainingLessons = Math.max(0, totalLessons - completedLessons);
  const overallPct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const verifiedPct = totalLessons > 0 ? Math.round((verifiedLessons / totalLessons) * 100) : 0;
  const pendingReviewCount = getPendingVoiceReviewLessons(state).length;
  const dueDelayedReviewCount = getDueDelayedReviews(state, todayKey).length;

  // Convert needed active study weeks to realistic calendar weeks using effectiveRatio
  const realisticCalendarWeeksToFinish =
    remainingLessons > 0
      ? Math.ceil(maxWeeksNeeded / Math.max(0.5, bufferMeta.effectiveRatio))
      : 0;
  const projectedFinishDate =
    totalLessons > 0
      ? remainingLessons > 0
        ? addDaysToDateKey(todayKey, realisticCalendarWeeksToFinish * 7)
        : todayKey
      : null;

  const deltaLessonsVsSchedule =
    expectedPctToday !== null && totalLessons > 0
      ? Math.round(completedLessons - totalLessons * (expectedPctToday / 100))
      : null;

  const weeksAheadOrBehind =
    effectiveStudyWeeks !== null && totalLessons > 0
      ? round1(effectiveStudyWeeks - maxWeeksNeeded)
      : null;

  let paceStatus: ReturnTaiwanProgressSummary['paceStatus'] = 'no-target';
  if (totalLessons === 0) {
    paceStatus = 'no-target';
  } else if (remainingLessons === 0) {
    paceStatus = 'completed';
  } else if (daysUntilTarget !== null && daysUntilTarget < 0) {
    paceStatus = 'behind';
  } else if (effectiveStudyWeeks !== null && weeksAheadOrBehind !== null) {
    const anySubjectBehind = bySubject.some((s) => s.status === 'behind');
    const behindExpectedLine =
      expectedPctToday !== null && expectedPctToday >= 10 && overallPct < expectedPctToday - 8;
    if (behindExpectedLine || anySubjectBehind || weeksAheadOrBehind < -1.5) {
      paceStatus = 'behind';
    } else if (
      weeksAheadOrBehind >= 3 &&
      (expectedPctToday === null || overallPct >= expectedPctToday - 2)
    ) {
      paceStatus = 'ahead';
    } else {
      paceStatus = 'on-track';
    }
  }

  return {
    hasCourses: courses.length > 0,
    blueprint,
    bufferMeta,
    ...(targetDate ? { targetDate } : {}),
    daysUntilTarget,
    calendarWeeksRemaining,
    weeksUntilTarget,
    effectiveStudyWeeks,
    bufferWeeksReserved,
    importedTotalLessons,
    plannedFutureLessons,
    plannedFutureSemesters,
    totalLessons,
    completedLessons,
    remainingLessons,
    verifiedLessons,
    pendingReviewCount,
    dueDelayedReviewCount,
    overallPct,
    verifiedPct,
    expectedPctToday,
    deltaLessonsVsSchedule,
    totalRequiredLessonsPerWeek:
      effectiveStudyWeeks !== null ? round1(totalRequiredRaw) : null,
    totalRecommendedWeeklySlots: round1(totalRecommendedWeeklySlots),
    totalConfiguredLessonsPerWeek: round1(totalConfiguredLessonsPerWeek),
    actualRecentTotalPerWeek: round1(actualRecentTotalLessons / recentWeeksDivisor),
    estimatedWeeksToFinish: maxWeeksNeeded,
    projectedFinishDate,
    weeksAheadOrBehind,
    paceStatus,
    bySubject,
  };
}

export interface StartGradeRecommendation {
  subjectId: SubjectId;
  placementDone: boolean;
  baselineTier: DifficultyTier;
  recommendedGradeLevel: ExternalGradeLevel;
  labelZh: string;
}

/**
 * Recommends a realistic OneStudy+ starting grade based on the child's actual placement check
 * or parent-set baseline tier (supports starting as early as 小二下 / 小三上 if needed!).
 */
export function getRecommendedStartGradeForSubject(
  state: Pick<
    PlayerState,
    'subjectPlacementCompleted' | 'placementCompleted' | 'subjectBaselineTiers' | 'subjectTiers' | 'activeTier'
  >,
  subjectId: SubjectId,
): StartGradeRecommendation {
  const placementDone = Boolean(
    state.subjectPlacementCompleted?.[subjectId] ??
      (subjectId === 'english' ? state.placementCompleted : false),
  );
  const baselineTier = getBaselineTierForSubject(state, subjectId);

  const mapTierToGrade: Record<DifficultyTier, ExternalGradeLevel> = {
    1: 'g2-2',
    2: 'g3-1',
    3: 'g4-1',
    4: 'g5-1',
    5: 'g6-1',
  };
  const recommendedGradeLevel = mapTierToGrade[baselineTier];
  return {
    subjectId,
    placementDone,
    baselineTier,
    recommendedGradeLevel,
    labelZh: EXTERNAL_GRADE_LABELS[recommendedGradeLevel],
  };
}

export function sanitizeExternalCourseTrack(raw: unknown): ExternalCourseTrack | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !obj.id.trim()) return null;
  if (typeof obj.subjectId !== 'string' || !VALID_EXTERNAL_SUBJECTS.has(obj.subjectId)) return null;
  if (typeof obj.title !== 'string' || !obj.title.trim()) return null;
  if (!Array.isArray(obj.lessons)) return null;

  const gradeLevel: ExternalGradeLevel =
    typeof obj.gradeLevel === 'string' && VALID_EXTERNAL_GRADES.has(obj.gradeLevel)
      ? (obj.gradeLevel as ExternalGradeLevel)
      : 'custom';
  const platformName =
    typeof obj.platformName === 'string' && obj.platformName.trim()
      ? obj.platformName.trim().slice(0, 40)
      : 'OneStudy+';
  const baseUrl = sanitizeExternalUrl(obj.baseUrl);
  const lessonsPerWeek =
    typeof obj.lessonsPerWeek === 'number' && Number.isFinite(obj.lessonsPerWeek)
      ? Math.max(0.5, Math.min(7, obj.lessonsPerWeek))
      : 1;
  const fallbackIso = new Date().toISOString();
  const createdAt =
    typeof obj.createdAt === 'string' && Number.isFinite(Date.parse(obj.createdAt))
      ? obj.createdAt
      : fallbackIso;
  const updatedAt =
    typeof obj.updatedAt === 'string' && Number.isFinite(Date.parse(obj.updatedAt))
      ? obj.updatedAt
      : createdAt;

  const seenIds = new Set<string>();
  const cleanLessons: ExternalCourseLesson[] = [];
  for (const rawL of obj.lessons) {
    if (cleanLessons.length >= MAX_LESSONS_PER_COURSE) break;
    if (!rawL || typeof rawL !== 'object') continue;
    const lo = rawL as Record<string, unknown>;
    const cleanLessonId = typeof lo.id === 'string' ? lo.id.trim().slice(0, 80) : '';
    if (!cleanLessonId || seenIds.has(cleanLessonId)) continue;
    if (typeof lo.title !== 'string' || !lo.title.trim()) continue;
    seenIds.add(cleanLessonId);

    const url = sanitizeExternalUrl(lo.url);
    const cards = sanitizeFlashcards(lo.customFlashcards);
    const reviewStatus =
      typeof lo.reviewStatus === 'string' && VALID_EXTERNAL_REVIEW_STATUSES.has(lo.reviewStatus)
        ? (lo.reviewStatus as ExternalLessonReviewStatus)
        : undefined;
    const selfRating =
      typeof lo.selfRating === 'string' && VALID_EXTERNAL_SELF_RATINGS.has(lo.selfRating)
        ? (lo.selfRating as ExternalLessonSelfRating)
        : undefined;
    const quizScore =
      typeof lo.quizScore === 'number' && Number.isFinite(lo.quizScore)
        ? Math.max(0, Math.min(100, Math.round(lo.quizScore)))
        : undefined;
    const voiceDurationSec =
      typeof lo.voiceDurationSec === 'number' && Number.isFinite(lo.voiceDurationSec)
        ? Math.max(1, Math.min(120, Math.round(lo.voiceDurationSec)))
        : undefined;

    const validCompletedAt =
      typeof lo.completedAt === 'string' && Number.isFinite(Date.parse(lo.completedAt))
        ? lo.completedAt
        : undefined;
    const isSkipped = !validCompletedAt && lo.skipped === true;
    const isPriorCompleted = !validCompletedAt && !isSkipped && lo.priorCompleted === true;

    cleanLessons.push({
      id: cleanLessonId,
      title: lo.title.trim().slice(0, 100),
      ...(url ? { url } : {}),
      ...(typeof lo.pairedQuestSetId === 'string' && lo.pairedQuestSetId.trim()
        ? { pairedQuestSetId: lo.pairedQuestSetId.trim().slice(0, 100) }
        : {}),
      ...(typeof lo.pairedQuestTitle === 'string' && lo.pairedQuestTitle.trim()
        ? { pairedQuestTitle: lo.pairedQuestTitle.trim().slice(0, 100) }
        : {}),
      ...(cards ? { customFlashcards: cards } : {}),
      ...(isSkipped ? { skipped: true } : {}),
      ...(isPriorCompleted ? { priorCompleted: true } : {}),
      ...(validCompletedAt ? { completedAt: validCompletedAt } : {}),
      ...(reviewStatus ? { reviewStatus } : {}),
      ...(selfRating ? { selfRating } : {}),
      ...(quizScore !== undefined ? { quizScore } : {}),
      ...(typeof lo.teachBackNote === 'string' && lo.teachBackNote.trim()
        ? { teachBackNote: lo.teachBackNote.trim().slice(0, 300) }
        : {}),
      ...(typeof lo.voiceMemoId === 'string' && lo.voiceMemoId.trim()
        ? { voiceMemoId: lo.voiceMemoId.trim().slice(0, 100) }
        : {}),
      ...(voiceDurationSec !== undefined ? { voiceDurationSec } : {}),
      ...(typeof lo.parentFeedbackNote === 'string' && lo.parentFeedbackNote.trim()
        ? { parentFeedbackNote: lo.parentFeedbackNote.trim().slice(0, 240) }
        : {}),
      ...(typeof lo.parentVerifiedAt === 'string' && Number.isFinite(Date.parse(lo.parentVerifiedAt))
        ? { parentVerifiedAt: lo.parentVerifiedAt }
        : {}),
      ...(typeof lo.rewardGrantedAt === 'string' && Number.isFinite(Date.parse(lo.rewardGrantedAt))
        ? { rewardGrantedAt: lo.rewardGrantedAt }
        : {}),
    });
  }

  const publisher =
    typeof obj.publisher === 'string' && VALID_EXTERNAL_PUBLISHERS.has(obj.publisher)
      ? (obj.publisher as ExternalPublisherId)
      : undefined;

  return {
    id: obj.id.trim().slice(0, 80),
    platformName,
    ...(publisher ? { publisher } : {}),
    subjectId: obj.subjectId as ExternalSubjectId,
    gradeLevel,
    title: obj.title.trim().slice(0, 80),
    ...(baseUrl ? { baseUrl } : {}),
    lessonsPerWeek,
    lessons: cleanLessons,
    createdAt,
    updatedAt,
  };
}

export function sanitizeDelayedReviewItem(raw: unknown): DelayedReviewItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !obj.id.trim()) return null;
  if (typeof obj.questSetId !== 'string' || !obj.questSetId.trim()) return null;
  if (obj.subjectId !== 'english' && obj.subjectId !== 'math' && obj.subjectId !== 'chinese') {
    return null;
  }
  if (typeof obj.title !== 'string' || !obj.title.trim()) return null;
  if (typeof obj.dueDate !== 'string' || !DATE_KEY_RE.test(obj.dueDate)) return null;

  const fallbackIso = new Date().toISOString();
  const createdAt =
    typeof obj.createdAt === 'string' && Number.isFinite(Date.parse(obj.createdAt))
      ? obj.createdAt
      : fallbackIso;
  const cards = sanitizeFlashcards(obj.customFlashcards);
  const mode: DelayedReviewMode =
    typeof obj.mode === 'string' && VALID_DELAYED_REVIEW_MODES.has(obj.mode)
      ? (obj.mode as DelayedReviewMode)
      : cards
        ? 'custom-flashcards'
        : obj.questSetId.startsWith('dr:')
          ? 'blind-recall'
          : 'paired-quest';
  const recallDur =
    typeof obj.recallVoiceDurationSec === 'number' && Number.isFinite(obj.recallVoiceDurationSec)
      ? Math.max(1, Math.min(120, Math.round(obj.recallVoiceDurationSec)))
      : undefined;
  const scorePct =
    typeof obj.flashcardScorePct === 'number' && Number.isFinite(obj.flashcardScorePct)
      ? Math.max(0, Math.min(100, Math.round(obj.flashcardScorePct)))
      : undefined;

  return {
    id: obj.id.trim().slice(0, 100),
    mode,
    questSetId: obj.questSetId.trim().slice(0, 100),
    subjectId: obj.subjectId,
    title: obj.title.trim().slice(0, 100),
    sourceCourseId: typeof obj.sourceCourseId === 'string' ? obj.sourceCourseId.slice(0, 80) : '',
    sourceCourseTitle:
      typeof obj.sourceCourseTitle === 'string' ? obj.sourceCourseTitle.slice(0, 80) : '',
    sourceLessonId: typeof obj.sourceLessonId === 'string' ? obj.sourceLessonId.slice(0, 80) : '',
    sourceLessonTitle:
      typeof obj.sourceLessonTitle === 'string' ? obj.sourceLessonTitle.slice(0, 100) : '',
    ...(cards ? { customFlashcards: cards } : {}),
    ...(typeof obj.day0VoiceMemoId === 'string' && obj.day0VoiceMemoId.trim()
      ? { day0VoiceMemoId: obj.day0VoiceMemoId.trim().slice(0, 100) }
      : {}),
    ...(typeof obj.day0TeachBackNote === 'string' && obj.day0TeachBackNote.trim()
      ? { day0TeachBackNote: obj.day0TeachBackNote.trim().slice(0, 300) }
      : {}),
    ...(typeof obj.recallVoiceMemoId === 'string' && obj.recallVoiceMemoId.trim()
      ? { recallVoiceMemoId: obj.recallVoiceMemoId.trim().slice(0, 100) }
      : {}),
    ...(recallDur !== undefined ? { recallVoiceDurationSec: recallDur } : {}),
    ...(typeof obj.recallNote === 'string' && obj.recallNote.trim()
      ? { recallNote: obj.recallNote.trim().slice(0, 300) }
      : {}),
    ...(scorePct !== undefined ? { flashcardScorePct: scorePct } : {}),
    dueDate: obj.dueDate,
    createdAt,
    ...(typeof obj.completedAt === 'string' && Number.isFinite(Date.parse(obj.completedAt))
      ? { completedAt: obj.completedAt }
      : {}),
    ...(typeof obj.rewardGrantedAt === 'string' && Number.isFinite(Date.parse(obj.rewardGrantedAt))
      ? { rewardGrantedAt: obj.rewardGrantedAt }
      : {}),
  };
}

export function sanitizeReturnTaiwanBlueprint(
  raw: unknown,
): ReturnTaiwanBlueprintConfig | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const mode = obj.mode === 'imported-only' ? 'imported-only' : 'blueprint';
  const publisher =
    obj.publisher === 'kanghsuan' || obj.publisher === 'hanlin' ? obj.publisher : 'nani';
  const isOfficialGrade = (v: unknown): v is Exclude<ExternalGradeLevel, 'custom'> =>
    typeof v === 'string' &&
    (ORDERED_EXTERNAL_GRADES as readonly string[]).includes(v);
  const startGrade: Exclude<ExternalGradeLevel, 'custom'> = isOfficialGrade(obj.startGrade)
    ? obj.startGrade
    : 'g4-1';
  const rawEnd: Exclude<ExternalGradeLevel, 'custom'> = isOfficialGrade(obj.endGrade)
    ? obj.endGrade
    : 'g6-2';
  const startIdx = ORDERED_EXTERNAL_GRADES.indexOf(startGrade);
  const endIdx = ORDERED_EXTERNAL_GRADES.indexOf(rawEnd);
  const endGrade = endIdx >= startIdx ? rawEnd : startGrade;

  const rawSubjects = Array.isArray(obj.subjects)
    ? Array.from(
        new Set(
          obj.subjects.filter(
            (s): s is ReturnTaiwanBlueprintSubject =>
              typeof s === 'string' &&
              (VALID_BLUEPRINT_SUBJECTS as readonly string[]).includes(s),
          ),
        ),
      )
    : [];
  const subjects: ReturnTaiwanBlueprintSubject[] =
    rawSubjects.length > 0 ? rawSubjects : ['chinese', 'math', 'science', 'social'];

  const bufferPreset: ReturnTaiwanBufferPreset =
    obj.bufferPreset === 'relaxed' || obj.bufferPreset === 'intensive'
      ? obj.bufferPreset
      : 'standard';

  const planStartDate = isValidExternalDateKey(obj.planStartDate, {
    maxYear: new Date().getFullYear() + 1,
  })
    ? obj.planStartDate
    : undefined;

  return {
    mode,
    publisher,
    startGrade,
    endGrade,
    subjects,
    bufferPreset,
    ...(planStartDate ? { planStartDate } : {}),
  };
}
