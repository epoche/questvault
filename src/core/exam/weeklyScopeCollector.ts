import {
  EXTERNAL_GRADE_LABELS,
  EXTERNAL_PUBLISHER_META,
  EXTERNAL_SUBJECT_META,
} from '../externalCourses';
import { getDueReviewItems, getTrickyWords } from '../mastery';
import {
  getIsoWeekKey,
  getNextWeekStartTimestamp,
  getWeekStartTimestamp,
  ISO_WEEK_KEY_RE,
} from '../playerHelpers';
import { listPendingSoloChecks } from '../soloCheck';
import { classifyHeatmapCell, getFactHeatmapKey } from '../../subjects/math/factFluencyEngine';
import type {
  DifficultyTier,
  ExternalCourseLesson,
  ExternalCourseTrack,
  PlayerState,
  RunSummary,
  SoloCheckEntry,
  SubjectId,
  WordMasteryRecord,
} from '../types';
import type {
  CustomExamQuestion,
  ExamBlindSpotLesson,
  ExamSubjectTag,
  WeeklyExamConfig,
  WeeklyMistakeEvent,
} from './examTypes';
import { resolveWeeklyExamConfig } from './weeklyExamLedger';

export interface ActiveOneStudyLessonScope {
  course: ExternalCourseTrack;
  lesson: ExternalCourseLesson;
  summary: ExamBlindSpotLesson;
  matchingCustomQuestions: CustomExamQuestion[];
  isWeakOrReview: boolean;
}

export interface WeeklyExamScope {
  weekKey: string;
  weekStartMs: number;
  weekEndMs: number;
  weekRuns: RunSummary[];
  learnedQuestIds: string[];
  scheduledQuestIds: string[];
  weeklyMistakeEvents: WeeklyMistakeEvent[];
  weeklyMissedMastery: WordMasteryRecord[];
  trickyMastery: WordMasteryRecord[];
  dueSrsMastery: WordMasteryRecord[];
  weakMathFacts: { a: number; b: number; severity: number }[];
  pendingSoloChecks: SoloCheckEntry[];
  spellingNeedReviewWords: string[];
  spellingSelfKnownWords: string[];
  oneStudyLessons: ActiveOneStudyLessonScope[];
  blindSpotLessons: ExamBlindSpotLesson[];
  customQuestionsForWeek: CustomExamQuestion[];
}

/**
 * Resolves exact local Mon 00:00 .. next Mon 00:00 timestamps for any valid ISO weekKey (`YYYY-Www`).
 */
export function getWeekWindowMsFromKey(
  weekKey: string,
  fallbackNow: Date = new Date(),
): { weekStartMs: number; weekEndMs: number } {
  if (!ISO_WEEK_KEY_RE.test(weekKey)) {
    return {
      weekStartMs: getWeekStartTimestamp(fallbackNow),
      weekEndMs: getNextWeekStartTimestamp(fallbackNow),
    };
  }
  const year = Number.parseInt(weekKey.slice(0, 4), 10);
  const week = Number.parseInt(weekKey.slice(6, 8), 10);
  // ISO week 1 always contains Jan 4; step from Jan 4 back to its Monday, then add (week - 1) * 7 days
  const jan4 = new Date(year, 0, 4, 0, 0, 0, 0);
  const jan4Day = jan4.getDay() || 7; // Mon=1..Sun=7
  const week1Mon = new Date(year, 0, 4 - (jan4Day - 1), 0, 0, 0, 0);
  const targetMon = new Date(
    week1Mon.getFullYear(),
    week1Mon.getMonth(),
    week1Mon.getDate() + (week - 1) * 7,
    0,
    0,
    0,
    0,
  );
  const nextMon = new Date(
    targetMon.getFullYear(),
    targetMon.getMonth(),
    targetMon.getDate() + 7,
    0,
    0,
    0,
    0,
  );
  return {
    weekStartMs: targetMon.getTime(),
    weekEndMs: nextMon.getTime(),
  };
}

function isNonExamPracticeRun(run: RunSummary): boolean {
  const q = run.questSetId.toLowerCase();
  return !q.startsWith('weekly-exam-') && !q.startsWith('mixed-');
}

function findMatchingCustomQuestions(
  allCustom: readonly CustomExamQuestion[],
  courseId: string,
  lessonId: string,
  lessonTitle: string,
): CustomExamQuestion[] {
  const normTitle = lessonTitle.trim().toLowerCase().replace(/臺/g, '台');
  return allCustom.filter((q) => {
    if (q.externalCourseId === courseId && q.externalLessonId === lessonId) return true;
    if (
      q.lessonTitle &&
      q.lessonTitle.trim().toLowerCase().replace(/臺/g, '台') === normTitle
    ) {
      return true;
    }
    return false;
  });
}

function collectWeakMathFacts(player: PlayerState): { a: number; b: number; severity: number }[] {
  const map = player.mathFactMastery;
  if (!map || typeof map !== 'object') return [];
  const results: { a: number; b: number; severity: number }[] = [];
  for (let a = 2; a <= 12; a += 1) {
    for (let b = 2; b <= 12; b += 1) {
      const entry = map[getFactHeatmapKey(a, b)];
      const status = classifyHeatmapCell(entry);
      if (status === 'needs-focus' || status === 'building') {
        const acc = entry && entry.attempts > 0 ? entry.correct / entry.attempts : 0;
        const severity = (status === 'needs-focus' ? 100 : 50) + Math.round((1 - acc) * 40);
        results.push({ a, b, severity });
      }
    }
  }
  return results.sort((x, y) => y.severity - x.severity);
}

/**
 * Pure weekly scope collector: gathers everything the child studied, missed, or still needs
 * solo verification on during `weekKey` — including OneStudy+ 3-tier blind-spot classification
 * while strictly excluding `priorCompleted` and `skipped` external lessons.
 */
export function collectWeeklyExamScope(
  player: PlayerState,
  weekKeyInput?: string,
  configOverride?: Partial<WeeklyExamConfig>,
  now: Date = new Date(),
): WeeklyExamScope {
  const weekKey = weekKeyInput && ISO_WEEK_KEY_RE.test(weekKeyInput)
    ? weekKeyInput
    : getIsoWeekKey(now);
  const config = resolveWeeklyExamConfig({
    weeklyExamConfig: {
      ...resolveWeeklyExamConfig(player),
      ...(configOverride ?? {}),
    },
  });
  const { weekStartMs, weekEndMs } = getWeekWindowMsFromKey(weekKey, now);

  // 1. Learning runs inside this week window
  const weekRuns = player.runHistory.filter((r) => {
    if (!isNonExamPracticeRun(r)) return false;
    const ts = Date.parse(r.completedAt);
    return Number.isFinite(ts) && ts >= weekStartMs && ts < weekEndMs;
  });

  const learnedQuestIds: string[] = [];
  const learnedSeen = new Set<string>();
  for (const r of weekRuns) {
    if (!learnedSeen.has(r.questSetId)) {
      learnedSeen.add(r.questSetId);
      learnedQuestIds.push(r.questSetId);
    }
  }

  // 2. Scheduled quests for this week
  const schedule = player.weeklySchedules?.[weekKey];
  const scheduledQuestIds: string[] = [];
  if (schedule) {
    for (const item of schedule.items) {
      if (item.kind === 'external' || item.kind === 'delayed-review') continue;
      if (!scheduledQuestIds.includes(item.questSetId)) {
        scheduledQuestIds.push(item.questSetId);
      }
      if (item.completedAt && !learnedSeen.has(item.questSetId)) {
        learnedSeen.add(item.questSetId);
        learnedQuestIds.push(item.questSetId);
      }
    }
  }

  // 3. Weekly fine-grained mistake events
  const weeklyMistakeEvents = (player.weeklyMistakeEvents ?? []).filter((ev) => {
    if (ev.weekKey === weekKey) return true;
    const ts = Date.parse(ev.missedAt);
    return Number.isFinite(ts) && ts >= weekStartMs && ts < weekEndMs;
  });

  // 4. wordMastery missed inside this week + overall tricky & due SRS
  const weeklyMissedMastery = Object.values(player.wordMastery)
    .filter((rec) => {
      if (!rec.lastMissedAt || rec.missed <= 0) return false;
      const ts = Date.parse(rec.lastMissedAt);
      return Number.isFinite(ts) && ts >= weekStartMs && ts < weekEndMs;
    })
    .sort((a, b) => b.missed - a.missed || a.correctFirstTry - b.correctFirstTry);

  const trickyMastery = getTrickyWords(player.wordMastery);
  const dueSrsMastery = getDueReviewItems(player.wordMastery, undefined, now.toISOString());
  const weakMathFacts = collectWeakMathFacts(player);

  // 5. Guided-mode solo verification blind spots
  const pendingSoloChecks = config.includeSoloChecks ? listPendingSoloChecks(player) : [];

  // 6. Spelling Bee flags: need-review & self-known blind spots
  const spellingNeedReviewWords: string[] = [];
  const spellingSelfKnownWords: string[] = [];
  if (player.spellingWordFlags) {
    for (const [word, flag] of Object.entries(player.spellingWordFlags)) {
      if (flag === 'need-review') {
        spellingNeedReviewWords.push(word);
      } else if (
        flag === 'self-known' &&
        config.includeSpellingSelfKnown &&
        !player.spellingVerifiedWords?.[word]?.verified
      ) {
        spellingSelfKnownWords.push(word);
      }
    }
  }

  // 7. Custom / AI-imported exam questions
  const allCustom = player.customExamQuestions ?? [];
  const customQuestionsForWeek = allCustom.filter(
    (q) => !q.weekKey || q.weekKey === weekKey,
  );

  // 8. OneStudy+ external courses: strictly exclude priorCompleted & skipped!
  const oneStudyLessons: ActiveOneStudyLessonScope[] = [];
  const blindSpotLessons: ExamBlindSpotLesson[] = [];

  if (config.includeOneStudy && Array.isArray(player.externalCourses)) {
    const weekDueDelayedByLesson = new Set<string>();
    const weekMissedDelayedByLesson = new Set<string>();
    for (const dr of player.delayedReviews ?? []) {
      const dueTs = Date.parse(`${dr.dueDate}T12:00:00`);
      const doneTs = dr.completedAt ? Date.parse(dr.completedAt) : NaN;
      const inWeek =
        (Number.isFinite(dueTs) && dueTs >= weekStartMs && dueTs < weekEndMs) ||
        (Number.isFinite(doneTs) && doneTs >= weekStartMs && doneTs < weekEndMs);
      if (inWeek) {
        const key = `${dr.sourceCourseId}:${dr.sourceLessonId}`;
        weekDueDelayedByLesson.add(key);
        if (typeof dr.flashcardScorePct === 'number' && dr.flashcardScorePct < 80) {
          weekMissedDelayedByLesson.add(key);
        }
      }
    }

    for (const course of player.externalCourses) {
      const pubMeta = EXTERNAL_PUBLISHER_META[course.publisher ?? 'generic'];
      const subjMeta = EXTERNAL_SUBJECT_META[course.subjectId];
      const gradeLabel = EXTERNAL_GRADE_LABELS[course.gradeLevel] ?? course.gradeLevel;

      for (const lesson of course.lessons) {
        // ZERO-POLLUTION IRON RULE: never pull priorCompleted or skipped lessons into Weekly Exams!
        if (lesson.priorCompleted || lesson.skipped) continue;

        const completedTs = lesson.completedAt ? Date.parse(lesson.completedAt) : NaN;
        const doneThisWeek =
          Number.isFinite(completedTs) &&
          completedTs >= weekStartMs &&
          completedTs < weekEndMs;
        const drKey = `${course.id}:${lesson.id}`;
        const isWeakOrReview =
          lesson.reviewStatus === 'needs-review' ||
          lesson.selfRating === 'fuzzy' ||
          lesson.selfRating === 'need-help' ||
          weekMissedDelayedByLesson.has(drKey);
        const activeThisWeek =
          doneThisWeek ||
          weekDueDelayedByLesson.has(drKey) ||
          (Boolean(lesson.completedAt) && isWeakOrReview);

        if (!activeThisWeek) continue;

        const matchingCustom = findMatchingCustomQuestions(
          customQuestionsForWeek,
          course.id,
          lesson.id,
          lesson.title,
        );
        const hasPaired = Boolean(lesson.pairedQuestSetId?.trim());
        const flashcardCount = lesson.customFlashcards?.length ?? 0;

        let coverageTier: ExamBlindSpotLesson['coverageTier'];
        if (matchingCustom.length > 0) {
          coverageTier = 'tier2-custom-json';
        } else if (hasPaired) {
          coverageTier = 'tier1-paired';
        } else if (flashcardCount > 0) {
          coverageTier = 'tier2-flashcard';
        } else {
          coverageTier = 'tier3-blind-spot';
        }

        const summary: ExamBlindSpotLesson = {
          courseId: course.id,
          courseTitle: course.title,
          publisherLabelZh: pubMeta.labelZh,
          gradeLabelZh: gradeLabel,
          subjectLabelZh: subjMeta.labelZh,
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          coverageTier,
          ...(lesson.pairedQuestTitle ? { pairedQuestTitle: lesson.pairedQuestTitle } : {}),
          flashcardCount,
          customQuestionCount: matchingCustom.length,
          needsReview: isWeakOrReview,
        };

        oneStudyLessons.push({
          course,
          lesson,
          summary,
          matchingCustomQuestions: matchingCustom,
          isWeakOrReview,
        });
        if (coverageTier === 'tier3-blind-spot') {
          blindSpotLessons.push(summary);
        }
      }
    }
  }

  return {
    weekKey,
    weekStartMs,
    weekEndMs,
    weekRuns,
    learnedQuestIds,
    scheduledQuestIds,
    weeklyMistakeEvents,
    weeklyMissedMastery,
    trickyMastery,
    dueSrsMastery,
    weakMathFacts,
    pendingSoloChecks,
    spellingNeedReviewWords,
    spellingSelfKnownWords,
    oneStudyLessons,
    blindSpotLessons,
    customQuestionsForWeek,
  };
}

export function inferSubjectTagForQuestId(
  questSetId: string,
  fallbackSubject?: SubjectId,
): ExamSubjectTag {
  const q = questSetId.toLowerCase();
  if (q.startsWith('sci-')) return 'science';
  if (q.startsWith('soc-')) return 'social';
  if (q.startsWith('logic-')) return 'logic';
  if (q.startsWith('en-spell') || q.startsWith('spelling-') || q.startsWith('spell-')) {
    return 'spelling';
  }
  if (q.startsWith('ext:') || q.startsWith('dr:')) return 'onestudy';
  if (q.startsWith('math-') || q.startsWith('bm-') || q.startsWith('clock-') || q.startsWith('measure-')) {
    return 'math';
  }
  if (q.startsWith('zh-')) return 'chinese';
  if (q.startsWith('en-')) return 'english';
  return fallbackSubject ?? 'english';
}

export function resolveTierForSubject(
  player: Pick<PlayerState, 'subjectBaselineTiers' | 'subjectTiers' | 'activeTier'>,
  subjectTag: ExamSubjectTag,
): DifficultyTier {
  const subj: SubjectId =
    subjectTag === 'math' || subjectTag === 'logic'
      ? 'math'
      : subjectTag === 'chinese' || subjectTag === 'science' || subjectTag === 'social' || subjectTag === 'onestudy'
        ? 'chinese'
        : 'english';
  return player.subjectBaselineTiers?.[subj] ?? player.subjectTiers?.[subj] ?? player.activeTier ?? 3;
}
