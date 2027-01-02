import { foldRunsIntoArchivedLog } from './dailyLedger';
import { getLocalDateKey } from './date';
import {
  CRITTER_ROOM_SLOT_COUNT,
  getCritterRoomLayoutForTheme,
  MAX_FAVORITE_COLLECTIBLES,
  normalizeAndDedupeCritterRoom,
} from './economy';
import { MAX_DELAYED_REVIEWS, MAX_EXTERNAL_COURSES } from './externalCourses';
import {
  MAX_ATTEMPTS_PER_WEEK,
  MAX_CUSTOM_EXAM_QUESTIONS,
  MAX_FINGERPRINTS_PER_WEEK,
  MAX_WEEKLY_EXAM_WEEKS,
  MAX_WEEKLY_MISTAKE_EVENTS,
} from './exam/examTypes';
import { getCollectibleById, STARTER_COLLECTIBLE_ID } from './packs';
import {
  MAX_HANDWRITING_LOG,
  MAX_RUN_HISTORY,
  mergePreservedLocalSecurity,
} from './repository';
import {
  CRITTER_ROOM_MAX_DECOR,
  CRITTER_ROOM_THEMES,
  LOCKED_BY_DEFAULT_DECOR_IDS,
  VALID_CRITTER_ROOM_THEME_IDS,
  VALID_ROOM_DECOR_IDS,
} from './roomCatalog';
import { MAX_ROOM_PRESETS_PER_THEME } from './roomShop';
import { MAX_SPELLING_MOCK_HISTORY } from '../subjects/english/spellingStateHelpers';
import { MAX_STORED_WEEKLY_SCHEDULES } from './weeklySchedule';
import type {
  AdventureMilestoneDays,
  BlitzDailyTokens,
  CritterFriendshipRecord,
  CritterRoomLayout,
  CritterRoomState,
  CritterRoomThemeId,
  CustomSpellingSetRecord,
  CustomWordSetRecord,
  DailyLearningLogEntry,
  DailyQuestClaims,
  DailyQuestProgress,
  DelayedReviewItem,
  DifficultyTier,
  ExternalCourseLesson,
  ExternalCourseTrack,
  ExternalCustomFlashcard,
  ExternalDailyCheckInTracker,
  FactMasteryEntry,
  HandwritingRecord,
  PackId,
  PlayerState,
  RoomDailyActivity,
  RoomLayoutPreset,
  RunSummary,
  SoloCheckEntry,
  SpellingDiagnosticRecord,
  SpellingExamMilestonePct,
  SpellingExamPlan,
  SpellingMockBeeResult,
  SpellingVerifiedRecord,
  SpellingWordFlag,
  SubjectId,
  WeeklyAdventureState,
  WeeklySchedule,
  WordMasteryRecord,
  WritingEntry,
} from './types';
import type {
  CustomExamQuestion,
  OralGradeValue,
  WeeklyExamAttemptSummary,
  WeeklyExamRecord,
  WeeklyMistakeEvent,
} from './exam/examTypes';

export interface StateMergeSummary {
  newCollectiblesCount: number;
  newShinyCount: number;
  newCompletedQuestsCount: number;
  mergedExternalLessonsCount: number;
  mergedSchedulesCount: number;
  mergedCustomSetsCount: number;
  tokensBefore: number;
  tokensAfter: number;
  starDustBefore: number;
  starDustAfter: number;
  conflictsResolved: string[];
}

export interface StateMergeResult {
  merged: PlayerState;
  summary: StateMergeSummary;
}

function parseIsoMs(iso?: string): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function maxDateKey(a?: string, b?: string): string | undefined {
  if (!a) return b;
  if (!b) return a;
  return a >= b ? a : b;
}

function unionStrings(a?: readonly string[], b?: readonly string[]): string[] {
  const set = new Set<string>();
  if (a) {
    for (const item of a) set.add(item);
  }
  if (b) {
    for (const item of b) set.add(item);
  }
  return Array.from(set);
}

function mergeOptionalUnion(
  a?: readonly string[],
  b?: readonly string[],
): string[] | undefined {
  const merged = unionStrings(a, b);
  return merged.length > 0 ? merged : undefined;
}

function mergeDailyTokens(
  a?: BlitzDailyTokens,
  b?: BlitzDailyTokens,
): BlitzDailyTokens | undefined {
  if (!a) return b ? { ...b } : undefined;
  if (!b) return { ...a };
  if (a.dateKey === b.dateKey) {
    return { dateKey: a.dateKey, earned: Math.max(a.earned, b.earned) };
  }
  return a.dateKey > b.dateKey ? { ...a } : { ...b };
}

function mergeDailyQuestClaims(
  a?: DailyQuestClaims,
  b?: DailyQuestClaims,
): DailyQuestClaims | undefined {
  if (!a) return b ? { dateKey: b.dateKey, counts: { ...b.counts } } : undefined;
  if (!b) return { dateKey: a.dateKey, counts: { ...a.counts } };
  if (a.dateKey !== b.dateKey) {
    return a.dateKey > b.dateKey
      ? { dateKey: a.dateKey, counts: { ...a.counts } }
      : { dateKey: b.dateKey, counts: { ...b.counts } };
  }
  const counts: Record<string, number> = { ...a.counts };
  for (const [k, v] of Object.entries(b.counts)) {
    counts[k] = Math.max(counts[k] ?? 0, v);
  }
  return { dateKey: a.dateKey, counts };
}

function mergeDailyQuest(
  a?: DailyQuestProgress,
  b?: DailyQuestProgress,
): DailyQuestProgress | undefined {
  if (!a) return b ? { ...b, completedSubjects: [...b.completedSubjects] } : undefined;
  if (!b) return { ...a, completedSubjects: [...a.completedSubjects] };
  if (a.dateKey !== b.dateKey) {
    return a.dateKey > b.dateKey
      ? { ...a, completedSubjects: [...a.completedSubjects] }
      : { ...b, completedSubjects: [...b.completedSubjects] };
  }
  return {
    dateKey: a.dateKey,
    completedSubjects: unionStrings(a.completedSubjects, b.completedSubjects) as SubjectId[],
    rewardClaimed: Boolean(a.rewardClaimed || b.rewardClaimed),
  };
}

function mergeHighScores(
  a?: Partial<Record<SubjectId, number>>,
  b?: Partial<Record<SubjectId, number>>,
): Partial<Record<SubjectId, number>> | undefined {
  if (!a && !b) return undefined;
  const out: Partial<Record<SubjectId, number>> = {};
  for (const subj of ['english', 'math', 'chinese'] as const) {
    const va = a?.[subj];
    const vb = b?.[subj];
    if (va !== undefined || vb !== undefined) {
      out[subj] = Math.max(va ?? 0, vb ?? 0);
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function mergeWordMastery(
  local: Record<string, WordMasteryRecord>,
  incoming: Record<string, WordMasteryRecord>,
): Record<string, WordMasteryRecord> {
  const out: Record<string, WordMasteryRecord> = {};
  const keys = new Set([...Object.keys(local), ...Object.keys(incoming)]);
  for (const key of keys) {
    const a = local[key];
    const b = incoming[key];
    if (!a) {
      out[key] = { ...b };
      continue;
    }
    if (!b) {
      out[key] = { ...a };
      continue;
    }
    const aTs = parseIsoMs(a.lastSeenAt);
    const bTs = parseIsoMs(b.lastSeenAt);
    const newer = bTs > aTs ? b : a;
    const older = bTs > aTs ? a : b;
    const lastMissedAt =
      parseIsoMs(b.lastMissedAt) > parseIsoMs(a.lastMissedAt) ? b.lastMissedAt : a.lastMissedAt;
    out[key] = {
      ...older,
      ...newer,
      seen: Math.max(a.seen, b.seen),
      correctFirstTry: Math.max(a.correctFirstTry, b.correctFirstTry),
      missed: Math.max(a.missed, b.missed),
      usedInWriting: Math.max(a.usedInWriting, b.usedInWriting),
      ...(lastMissedAt ? { lastMissedAt } : {}),
    };
  }
  return out;
}

function mergeMathFactMastery(
  a?: Record<string, FactMasteryEntry>,
  b?: Record<string, FactMasteryEntry>,
): Record<string, FactMasteryEntry> | undefined {
  if (!a && !b) return undefined;
  const out: Record<string, FactMasteryEntry> = {};
  const keys = new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})]);
  for (const key of keys) {
    const va = a?.[key];
    const vb = b?.[key];
    if (!va) {
      if (vb) out[key] = { ...vb };
      continue;
    }
    if (!vb) {
      out[key] = { ...va };
      continue;
    }
    const pick =
      vb.attempts > va.attempts || (vb.attempts === va.attempts && vb.correct > va.correct)
        ? vb
        : va;
    out[key] = { ...pick };
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function mergeLogicStats(
  a?: PlayerState['logicStats'],
  b?: PlayerState['logicStats'],
): PlayerState['logicStats'] {
  if (!a && !b) return undefined;
  const out: NonNullable<PlayerState['logicStats']> = {};
  const keys = new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})]);
  for (const key of keys) {
    const va = a?.[key];
    const vb = b?.[key];
    if (!va) {
      if (vb) out[key] = { ...vb };
      continue;
    }
    if (!vb) {
      out[key] = { ...va };
      continue;
    }
    const pick =
      vb.runs > va.runs || (vb.runs === va.runs && vb.totalCorrect > va.totalCorrect) ? vb : va;
    out[key] = { ...pick };
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function isoToLocalDateKey(iso?: string): string | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  return getLocalDateKey(new Date(ms));
}

function groupRunsByLocalDate(runs: readonly RunSummary[]): Map<string, RunSummary[]> {
  const map = new Map<string, RunSummary[]>();
  for (const run of runs) {
    const dk = isoToLocalDateKey(run.completedAt);
    if (!dk) continue;
    const list = map.get(dk);
    if (list) list.push(run);
    else map.set(dk, [run]);
  }
  return map;
}

function subtractOverlappingRuns(
  entry: DailyLearningLogEntry,
  overlappingRuns: readonly RunSummary[],
): DailyLearningLogEntry {
  let runs = entry.runs;
  let soloRuns = entry.soloRuns;
  let assistedRuns = entry.assistedRuns;
  let accuracySum = entry.accuracySum;
  let accuracyCount = entry.accuracyCount;
  let tokensEarned = entry.tokensEarned;
  const bySubject: Partial<Record<SubjectId, number>> | undefined = entry.bySubject
    ? { ...entry.bySubject }
    : undefined;

  for (const run of overlappingRuns) {
    if (runs <= 0) break;
    runs -= 1;
    if (run.assisted) {
      assistedRuns = Math.max(0, assistedRuns - 1);
    } else {
      soloRuns = Math.max(0, soloRuns - 1);
    }
    if (Number.isFinite(run.accuracyPct) && accuracyCount > 0) {
      accuracySum = Math.max(0, accuracySum - Math.max(0, Math.min(100, Math.round(run.accuracyPct))));
      accuracyCount -= 1;
    }
    if (Number.isFinite(run.tokensEarned)) {
      tokensEarned = Math.max(0, tokensEarned - Math.max(0, Math.round(run.tokensEarned)));
    }
    if (bySubject && bySubject[run.subjectId] !== undefined) {
      const nextSub = Math.max(0, (bySubject[run.subjectId] ?? 0) - 1);
      if (nextSub > 0) bySubject[run.subjectId] = nextSub;
      else delete bySubject[run.subjectId];
    }
  }

  return {
    runs,
    soloRuns,
    assistedRuns,
    accuracySum,
    accuracyCount,
    tokensEarned,
    ...(bySubject && Object.keys(bySubject).length > 0 ? { bySubject } : {}),
  };
}

function getOldestValidLiveMs(runs: readonly RunSummary[]): number {
  let minMs = Number.POSITIVE_INFINITY;
  for (const run of runs) {
    const ms = parseIsoMs(run.completedAt);
    if (ms > 0 && ms < minMs) minMs = ms;
  }
  return Number.isFinite(minMs) ? minMs : 0;
}

function mergeArchivedDailyLog(
  a?: Record<string, DailyLearningLogEntry>,
  b?: Record<string, DailyLearningLogEntry>,
  localRuns: readonly RunSummary[] = [],
  incomingRuns: readonly RunSummary[] = [],
  allMergedRuns: readonly RunSummary[] = [],
): Record<string, DailyLearningLogEntry> | undefined {
  if (!a && !b) return undefined;
  const mergedByDay = groupRunsByLocalDate(allMergedRuns);
  const localIds = new Set(localRuns.map((r) => r.id));
  const incomingIds = new Set(incomingRuns.map((r) => r.id));
  const localOldestMs = getOldestValidLiveMs(localRuns);
  const incomingOldestMs = getOldestValidLiveMs(incomingRuns);

  const out: Record<string, DailyLearningLogEntry> = {};
  const dates = new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})]);

  for (const dateKey of dates) {
    const va = a?.[dateKey];
    const vb = b?.[dateKey];
    const mergedOnDay = mergedByDay.get(dateKey) ?? [];

    // 1. Quest portion: only runs strictly at/before a side's oldest retained live run
    //    could have been folded into that side's archivedDailyLog (e.g., via compact sync or eviction).
    const localArchRuns = va?.runs ?? 0;
    const incomingArchRuns = vb?.runs ?? 0;
    const localCandidates =
      localArchRuns > 0 && localOldestMs > 0
        ? mergedOnDay.filter((r) => {
            if (localIds.has(r.id)) return false;
            const ms = parseIsoMs(r.completedAt);
            return ms > 0 && ms <= localOldestMs;
          })
        : [];
    const incomingCandidates =
      incomingArchRuns > 0 && incomingOldestMs > 0
        ? mergedOnDay.filter((r) => {
            if (incomingIds.has(r.id)) return false;
            const ms = parseIsoMs(r.completedAt);
            return ms > 0 && ms <= incomingOldestMs;
          })
        : [];

    const localRem = localArchRuns > 0 ? Math.max(0, localArchRuns - localCandidates.length) : 0;
    const incomingRem =
      incomingArchRuns > 0 ? Math.max(0, incomingArchRuns - incomingCandidates.length) : 0;

    let questPart: DailyLearningLogEntry = {
      runs: 0,
      soloRuns: 0,
      assistedRuns: 0,
      accuracySum: 0,
      accuracyCount: 0,
      tokensEarned: 0,
    };

    if (localRem > 0 || incomingRem > 0) {
      const useIncoming =
        incomingRem > localRem ||
        (incomingRem === localRem && (vb?.tokensEarned ?? 0) > (va?.tokensEarned ?? 0));
      const src = useIncoming ? vb! : va!;
      const candidates = useIncoming ? incomingCandidates : localCandidates;
      if (candidates.length === 0) {
        questPart = {
          runs: src.runs,
          soloRuns: src.soloRuns,
          assistedRuns: src.assistedRuns,
          accuracySum: src.accuracySum,
          accuracyCount: src.accuracyCount,
          tokensEarned: src.tokensEarned,
          ...(src.bySubject ? { bySubject: { ...src.bySubject } } : {}),
        };
      } else {
        questPart = subtractOverlappingRuns(src, candidates);
      }
    }

    // 2. External (OneStudy+) archived portion: preserve EVERY non-undefined metric across both sides
    const hasExtLessons = va?.extLessonsDone !== undefined || vb?.extLessonsDone !== undefined;
    const extLessonsDone = hasExtLessons
      ? Math.max(va?.extLessonsDone ?? 0, vb?.extLessonsDone ?? 0)
      : undefined;
    const hasExtVerified = va?.extVerified !== undefined || vb?.extVerified !== undefined;
    const extVerified = hasExtVerified
      ? Math.max(va?.extVerified ?? 0, vb?.extVerified ?? 0)
      : undefined;
    const hasExtDelayed = va?.extDelayedDone !== undefined || vb?.extDelayedDone !== undefined;
    const extDelayedDone = hasExtDelayed
      ? Math.max(va?.extDelayedDone ?? 0, vb?.extDelayedDone ?? 0)
      : undefined;

    const hasExtQuiz =
      va?.extQuizScoreSum !== undefined ||
      vb?.extQuizScoreSum !== undefined ||
      va?.extQuizScoreCount !== undefined ||
      vb?.extQuizScoreCount !== undefined;
    let extQuizScoreSum: number | undefined;
    let extQuizScoreCount: number | undefined;
    if (hasExtQuiz) {
      const aCount = va?.extQuizScoreCount ?? 0;
      const bCount = vb?.extQuizScoreCount ?? 0;
      const pickB =
        bCount > aCount || (bCount === aCount && (vb?.extQuizScoreSum ?? 0) > (va?.extQuizScoreSum ?? 0));
      const quizSrc = pickB ? vb : va;
      extQuizScoreSum = quizSrc?.extQuizScoreSum ?? 0;
      extQuizScoreCount = quizSrc?.extQuizScoreCount ?? 0;
    }

    let extBySubject: DailyLearningLogEntry['extBySubject'];
    if (va?.extBySubject || vb?.extBySubject) {
      const mergedExtSub: NonNullable<DailyLearningLogEntry['extBySubject']> = {};
      for (const k of unionStrings(
        Object.keys(va?.extBySubject ?? {}),
        Object.keys(vb?.extBySubject ?? {}),
      )) {
        const sk = k as keyof NonNullable<DailyLearningLogEntry['extBySubject']>;
        const val = Math.max(va?.extBySubject?.[sk] ?? 0, vb?.extBySubject?.[sk] ?? 0);
        if (val > 0) mergedExtSub[sk] = val;
      }
      if (Object.keys(mergedExtSub).length > 0) extBySubject = mergedExtSub;
    }

    const hasAnyContent =
      questPart.runs > 0 ||
      (extLessonsDone ?? 0) > 0 ||
      (extVerified ?? 0) > 0 ||
      (extDelayedDone ?? 0) > 0 ||
      (extQuizScoreCount ?? 0) > 0;
    if (!hasAnyContent) continue;

    out[dateKey] = {
      ...questPart,
      ...(extLessonsDone !== undefined ? { extLessonsDone } : {}),
      ...(extVerified !== undefined ? { extVerified } : {}),
      ...(extDelayedDone !== undefined ? { extDelayedDone } : {}),
      ...(extQuizScoreSum !== undefined ? { extQuizScoreSum } : {}),
      ...(extQuizScoreCount !== undefined ? { extQuizScoreCount } : {}),
      ...(extBySubject ? { extBySubject } : {}),
    };
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function mergeExternalFlashcards(
  a?: ExternalCustomFlashcard[],
  b?: ExternalCustomFlashcard[],
): ExternalCustomFlashcard[] | undefined {
  if (!a && !b) return undefined;
  const seen = new Set<string>();
  const out: ExternalCustomFlashcard[] = [];
  for (const card of [...(a ?? []), ...(b ?? [])]) {
    const key = `${card.prompt.trim().toLowerCase()}||${card.answer.trim().toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...card });
  }
  return out.length > 0 ? out : undefined;
}

function mergeExternalLesson(
  local: ExternalCourseLesson,
  incoming: ExternalCourseLesson,
  incomingNewer: boolean,
): ExternalCourseLesson {
  // Genuine child check-in (`completedAt`) strictly takes priority over `priorCompleted` or `skipped`
  const incomingCompletionNewer = parseIsoMs(incoming.completedAt) > parseIsoMs(local.completedAt);
  const completedAt = incomingCompletionNewer
    ? incoming.completedAt
    : local.completedAt ?? incoming.completedAt;
  const hasRealCompletion = Boolean(completedAt);

  // Pick higher review fidelity: verified-mastered > needs-review > pending-review
  const reviewRank = (s?: ExternalCourseLesson['reviewStatus']) =>
    s === 'verified-mastered' ? 3 : s === 'needs-review' ? 2 : s === 'pending-review' ? 1 : 0;
  const useIncomingReview = reviewRank(incoming.reviewStatus) > reviewRank(local.reviewStatus);
  const reviewStatus = useIncomingReview ? incoming.reviewStatus : local.reviewStatus ?? incoming.reviewStatus;
  const parentVerifiedAt =
    parseIsoMs(incoming.parentVerifiedAt) > parseIsoMs(local.parentVerifiedAt)
      ? incoming.parentVerifiedAt
      : local.parentVerifiedAt ?? incoming.parentVerifiedAt;
  const rewardGrantedAt = local.rewardGrantedAt ?? incoming.rewardGrantedAt;

  // Prefer local IndexedDB voiceMemoId when present (media Blobs live per-device)
  const voiceMemoId = local.voiceMemoId ?? incoming.voiceMemoId;
  const voiceDurationSec = local.voiceMemoId
    ? local.voiceDurationSec
    : incoming.voiceDurationSec ?? local.voiceDurationSec;

  const customFlashcards = mergeExternalFlashcards(local.customFlashcards, incoming.customFlashcards);
  const mergedQuizScore =
    local.quizScore !== undefined || incoming.quizScore !== undefined
      ? Math.max(local.quizScore ?? 0, incoming.quizScore ?? 0)
      : undefined;

  const mergedTitle = incomingNewer
    ? incoming.title.trim()
      ? incoming.title
      : local.title
    : local.title.trim()
      ? local.title
      : incoming.title;
  const mergedUrl = incomingNewer ? incoming.url ?? local.url : local.url ?? incoming.url;
  const mergedSelfRating = incomingCompletionNewer
    ? incoming.selfRating ?? local.selfRating
    : local.selfRating ?? incoming.selfRating;
  const mergedFeedbackNote = useIncomingReview
    ? incoming.parentFeedbackNote ?? local.parentFeedbackNote
    : local.parentFeedbackNote ?? incoming.parentFeedbackNote;

  return {
    id: local.id,
    title: mergedTitle,
    ...(mergedUrl ? { url: mergedUrl } : {}),
    ...(local.pairedQuestSetId ?? incoming.pairedQuestSetId
      ? { pairedQuestSetId: local.pairedQuestSetId ?? incoming.pairedQuestSetId }
      : {}),
    ...(local.pairedQuestTitle ?? incoming.pairedQuestTitle
      ? { pairedQuestTitle: local.pairedQuestTitle ?? incoming.pairedQuestTitle }
      : {}),
    ...(customFlashcards ? { customFlashcards } : {}),
    ...(hasRealCompletion
      ? { completedAt }
      : local.skipped || incoming.skipped
        ? { skipped: true }
        : local.priorCompleted || incoming.priorCompleted
          ? { priorCompleted: true }
          : {}),
    ...(reviewStatus ? { reviewStatus } : {}),
    ...(mergedSelfRating ? { selfRating: mergedSelfRating } : {}),
    ...(mergedQuizScore !== undefined ? { quizScore: mergedQuizScore } : {}),
    ...(local.teachBackNote ?? incoming.teachBackNote
      ? { teachBackNote: local.teachBackNote || incoming.teachBackNote }
      : {}),
    ...(voiceMemoId ? { voiceMemoId } : {}),
    ...(voiceDurationSec !== undefined ? { voiceDurationSec } : {}),
    ...(mergedFeedbackNote ? { parentFeedbackNote: mergedFeedbackNote } : {}),
    ...(parentVerifiedAt ? { parentVerifiedAt } : {}),
    ...(rewardGrantedAt ? { rewardGrantedAt } : {}),
  };
}

function mergeExternalCourses(
  local: ExternalCourseTrack[] | undefined,
  incoming: ExternalCourseTrack[] | undefined,
): { merged?: ExternalCourseTrack[]; addedLessonsCount: number } {
  if (!local && !incoming) return { merged: undefined, addedLessonsCount: 0 };
  const localById = new Map((local ?? []).map((c) => [c.id, c]));
  const incomingById = new Map((incoming ?? []).map((c) => [c.id, c]));
  const orderedIds = unionStrings(
    (local ?? []).map((c) => c.id),
    (incoming ?? []).map((c) => c.id),
  );
  let addedLessonsCount = 0;
  const out: ExternalCourseTrack[] = [];

  for (const id of orderedIds) {
    if (out.length >= MAX_EXTERNAL_COURSES) break;
    const lc = localById.get(id);
    const ic = incomingById.get(id);
    if (!lc && ic) {
      out.push({ ...ic, lessons: ic.lessons.map((l) => ({ ...l })) });
      addedLessonsCount += ic.lessons.filter((l) => l.completedAt || l.priorCompleted).length;
      continue;
    }
    if (lc && !ic) {
      out.push({ ...lc, lessons: lc.lessons.map((l) => ({ ...l })) });
      continue;
    }
    if (lc && ic) {
      const incomingNewer = parseIsoMs(ic.updatedAt) > parseIsoMs(lc.updatedAt);
      const primary = incomingNewer ? ic : lc;
      const lcLessonMap = new Map(lc.lessons.map((l) => [l.id, l]));
      const icLessonMap = new Map(ic.lessons.map((l) => [l.id, l]));
      const lessonIds = unionStrings(
        primary.lessons.map((l) => l.id),
        (incomingNewer ? lc : ic).lessons.map((l) => l.id),
      );
      const mergedLessons: ExternalCourseLesson[] = [];
      for (const lid of lessonIds) {
        const ll = lcLessonMap.get(lid);
        const il = icLessonMap.get(lid);
        if (ll && il) {
          const m = mergeExternalLesson(ll, il, incomingNewer);
          if (!ll.completedAt && !ll.priorCompleted && (m.completedAt || m.priorCompleted)) {
            addedLessonsCount += 1;
          }
          mergedLessons.push(m);
        } else if (ll) {
          mergedLessons.push({ ...ll });
        } else if (il) {
          mergedLessons.push({ ...il });
          if (il.completedAt || il.priorCompleted) addedLessonsCount += 1;
        }
      }
      out.push({
        ...primary,
        lessons: mergedLessons,
        updatedAt: incomingNewer ? ic.updatedAt : lc.updatedAt,
      });
    }
  }

  return { merged: out.length > 0 ? out : undefined, addedLessonsCount };
}

function mergeDelayedReviews(
  local: DelayedReviewItem[] | undefined,
  incoming: DelayedReviewItem[] | undefined,
): DelayedReviewItem[] | undefined {
  if (!local && !incoming) return undefined;
  const map = new Map<string, DelayedReviewItem>();
  for (const item of local ?? []) {
    map.set(item.id, { ...item });
  }
  for (const item of incoming ?? []) {
    const prev = map.get(item.id);
    if (!prev) {
      map.set(item.id, { ...item });
      continue;
    }
    const completedAt =
      parseIsoMs(item.completedAt) > parseIsoMs(prev.completedAt)
        ? item.completedAt
        : prev.completedAt ?? item.completedAt;
    map.set(item.id, {
      ...prev,
      ...item,
      day0VoiceMemoId: prev.day0VoiceMemoId ?? item.day0VoiceMemoId,
      recallVoiceMemoId: prev.recallVoiceMemoId ?? item.recallVoiceMemoId,
      recallVoiceDurationSec: prev.recallVoiceMemoId
        ? prev.recallVoiceDurationSec
        : item.recallVoiceDurationSec ?? prev.recallVoiceDurationSec,
      ...(completedAt ? { completedAt } : {}),
      ...(prev.rewardGrantedAt ?? item.rewardGrantedAt
        ? { rewardGrantedAt: prev.rewardGrantedAt ?? item.rewardGrantedAt }
        : {}),
      ...(prev.flashcardScorePct !== undefined || item.flashcardScorePct !== undefined
        ? { flashcardScorePct: Math.max(prev.flashcardScorePct ?? 0, item.flashcardScorePct ?? 0) }
        : {}),
    });
  }
  const merged = Array.from(map.values())
    .sort((a, b) => parseIsoMs(b.createdAt) - parseIsoMs(a.createdAt))
    .slice(0, MAX_DELAYED_REVIEWS);
  return merged.length > 0 ? merged : undefined;
}

function mergeWeeklySchedules(
  local: Record<string, WeeklySchedule> | undefined,
  incoming: Record<string, WeeklySchedule> | undefined,
): { merged?: Record<string, WeeklySchedule>; updatedWeeksCount: number } {
  if (!local && !incoming) return { merged: undefined, updatedWeeksCount: 0 };
  const weekKeys = unionStrings(Object.keys(local ?? {}), Object.keys(incoming ?? {}))
    .sort()
    .slice(-MAX_STORED_WEEKLY_SCHEDULES);
  const out: Record<string, WeeklySchedule> = {};
  let updatedWeeksCount = 0;

  for (const wk of weekKeys) {
    const ls = local?.[wk];
    const is = incoming?.[wk];
    if (!ls && is) {
      out[wk] = { ...is, items: is.items.map((it) => ({ ...it })) };
      updatedWeeksCount += 1;
      continue;
    }
    if (ls && !is) {
      out[wk] = { ...ls, items: ls.items.map((it) => ({ ...it })) };
      continue;
    }
    if (ls && is) {
      const incomingNewer = parseIsoMs(is.updatedAt) > parseIsoMs(ls.updatedAt);
      const base = incomingNewer ? is : ls;
      const other = incomingNewer ? ls : is;
      if (incomingNewer) updatedWeeksCount += 1;
      const otherCompletedByQuest = new Map<string, string>();
      for (const item of other.items) {
        if (item.completedAt) {
          otherCompletedByQuest.set(item.questSetId, item.completedAt);
        }
      }
      const mergedItems = base.items.map((item) => {
        const otherDone = otherCompletedByQuest.get(item.questSetId);
        if (!item.completedAt && otherDone) {
          return { ...item, completedAt: otherDone };
        }
        return { ...item };
      });
      out[wk] = {
        ...base,
        items: mergedItems,
      };
    }
  }

  return { merged: Object.keys(out).length > 0 ? out : undefined, updatedWeeksCount };
}

function minIsoTimestamp(a?: string, b?: string): string | undefined {
  if (!a) return b;
  if (!b) return a;
  return parseIsoMs(a) <= parseIsoMs(b) ? a : b;
}

function maxIsoTimestamp(a?: string, b?: string): string | undefined {
  if (!a) return b;
  if (!b) return a;
  return parseIsoMs(a) >= parseIsoMs(b) ? a : b;
}

function mergeWeeklyExamHistory(
  local: Record<string, WeeklyExamRecord> | undefined,
  incoming: Record<string, WeeklyExamRecord> | undefined,
  incomingIsNewer: boolean,
): Record<string, WeeklyExamRecord> | undefined {
  if (!local && !incoming) return undefined;
  const weekKeys = unionStrings(Object.keys(local ?? {}), Object.keys(incoming ?? {}))
    .sort()
    .slice(-MAX_WEEKLY_EXAM_WEEKS);
  const out: Record<string, WeeklyExamRecord> = {};
  for (const wk of weekKeys) {
    const lr = local?.[wk];
    const ir = incoming?.[wk];
    if (!lr && ir) {
      out[wk] = {
        ...ir,
        config: { ...ir.config },
        attempts: ir.attempts.map((a) => ({ ...a })),
        ...(ir.retakeTracker ? { retakeTracker: { ...ir.retakeTracker } } : {}),
        ...(ir.oralCheckGrades ? { oralCheckGrades: { ...ir.oralCheckGrades } } : {}),
      };
      continue;
    }
    if (lr && !ir) {
      out[wk] = {
        ...lr,
        config: { ...lr.config },
        attempts: lr.attempts.map((a) => ({ ...a })),
        ...(lr.retakeTracker ? { retakeTracker: { ...lr.retakeTracker } } : {}),
        ...(lr.oralCheckGrades ? { oralCheckGrades: { ...lr.oralCheckGrades } } : {}),
      };
      continue;
    }
    if (lr && ir) {
      const byId = new Map<string, WeeklyExamAttemptSummary>();
      for (const att of [...lr.attempts, ...ir.attempts]) {
        const prev = byId.get(att.id);
        if (!prev) {
          byId.set(att.id, { ...att });
        } else {
          // Prefer attempt where parent oral grading has populated oralPoints, then higher score
          const prevGraded = prev.oralPoints !== undefined ? 1 : 0;
          const nextGraded = att.oralPoints !== undefined ? 1 : 0;
          if (
            nextGraded > prevGraded ||
            (nextGraded === prevGraded && att.scorePct > prev.scorePct)
          ) {
            byId.set(att.id, { ...att });
          }
        }
      }
      const mergedAttempts = Array.from(byId.values())
        .sort((a, b) => parseIsoMs(b.completedAt) - parseIsoMs(a.completedAt))
        .slice(0, MAX_ATTEMPTS_PER_WEEK);

      let mergedRetake: { dateKey: string; count: number } | undefined;
      if (lr.retakeTracker && ir.retakeTracker) {
        if (lr.retakeTracker.dateKey === ir.retakeTracker.dateKey) {
          mergedRetake = {
            dateKey: lr.retakeTracker.dateKey,
            count: Math.max(lr.retakeTracker.count, ir.retakeTracker.count),
          };
        } else {
          mergedRetake =
            lr.retakeTracker.dateKey > ir.retakeTracker.dateKey
              ? { ...lr.retakeTracker }
              : { ...ir.retakeTracker };
        }
      } else if (lr.retakeTracker || ir.retakeTracker) {
        const src = lr.retakeTracker ?? ir.retakeTracker;
        if (src) mergedRetake = { ...src };
      }

      let mergedOralGrades: Record<string, OralGradeValue> | undefined;
      if (lr.oralCheckGrades || ir.oralCheckGrades) {
        mergedOralGrades = incomingIsNewer
          ? { ...(lr.oralCheckGrades ?? {}), ...(ir.oralCheckGrades ?? {}) }
          : { ...(ir.oralCheckGrades ?? {}), ...(lr.oralCheckGrades ?? {}) };
      }

      const passedAt = minIsoTimestamp(lr.passedAt, ir.passedAt);
      const crownAt = minIsoTimestamp(lr.crownAt, ir.crownAt);
      const effortRewardClaimedAt = minIsoTimestamp(
        lr.effortRewardClaimedAt,
        ir.effortRewardClaimedAt,
      );
      const rewardClaimedAt = minIsoTimestamp(lr.rewardClaimedAt, ir.rewardClaimedAt);
      const crownBonusClaimedAt = minIsoTimestamp(lr.crownBonusClaimedAt, ir.crownBonusClaimedAt);
      const lastRemedialReviewAt = maxIsoTimestamp(lr.lastRemedialReviewAt, ir.lastRemedialReviewAt);

      out[wk] = {
        weekKey: wk,
        seed: incomingIsNewer && lr.attempts.length === 0 ? ir.seed : lr.seed,
        config: incomingIsNewer ? { ...ir.config } : { ...lr.config },
        attempts: mergedAttempts,
        bestScorePct: Math.max(lr.bestScorePct, ir.bestScorePct),
        ...(passedAt ? { passedAt } : {}),
        ...(crownAt ? { crownAt } : {}),
        ...(effortRewardClaimedAt ? { effortRewardClaimedAt } : {}),
        ...(rewardClaimedAt ? { rewardClaimedAt } : {}),
        ...(crownBonusClaimedAt ? { crownBonusClaimedAt } : {}),
        ...(mergedRetake ? { retakeTracker: mergedRetake } : {}),
        ...(lastRemedialReviewAt ? { lastRemedialReviewAt } : {}),
        ...(mergedOralGrades && Object.keys(mergedOralGrades).length > 0
          ? { oralCheckGrades: mergedOralGrades }
          : {}),
      };
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function mergeCritterRooms(
  localRoom: CritterRoomState | undefined,
  incomingRoom: CritterRoomState | undefined,
  mergedVault: Record<string, number>,
  mergedUnlockedDecor: string[] | undefined,
  incomingIsNewer: boolean,
): CritterRoomState | undefined {
  if (!localRoom && !incomingRoom) return undefined;
  const primary = incomingIsNewer ? incomingRoom ?? localRoom : localRoom ?? incomingRoom;
  const secondary = incomingIsNewer ? localRoom : incomingRoom;
  if (!primary) return undefined;

  const activeTheme: CritterRoomThemeId = VALID_CRITTER_ROOM_THEME_IDS.has(primary.themeId)
    ? primary.themeId
    : 'strawberry-cafe';
  const combinedRooms: Partial<Record<CritterRoomThemeId, CritterRoomLayout>> = {};

  for (const theme of CRITTER_ROOM_THEMES) {
    const pLayout = getCritterRoomLayoutForTheme(primary, theme.id);
    const sLayout = secondary ? getCritterRoomLayoutForTheme(secondary, theme.id) : null;
    const pCount = pLayout.slots.filter(Boolean).length;
    const sCount = sLayout ? sLayout.slots.filter(Boolean).length : 0;
    const chosenSlots =
      pCount > 0
        ? [...pLayout.slots]
        : sCount > 0 && sLayout
          ? [...sLayout.slots]
          : Array<string | null>(CRITTER_ROOM_SLOT_COUNT).fill(null);
    const mergedDecor = unionStrings(pLayout.decorIds, sLayout?.decorIds);
    combinedRooms[theme.id] = {
      slots: chosenSlots,
      ...(mergedDecor.length > 0 ? { decorIds: mergedDecor } : {}),
    };
  }

  const draft: CritterRoomState = {
    themeId: activeTheme,
    slots: combinedRooms[activeTheme]?.slots ?? Array<string | null>(CRITTER_ROOM_SLOT_COUNT).fill(null),
    ...(combinedRooms[activeTheme]?.decorIds ? { decorIds: combinedRooms[activeTheme]?.decorIds } : {}),
    rooms: combinedRooms,
  };
  return normalizeAndDedupeCritterRoom(draft, mergedVault, mergedUnlockedDecor);
}

function mergeWeeklyAdventure(
  a?: WeeklyAdventureState,
  b?: WeeklyAdventureState,
): WeeklyAdventureState | undefined {
  if (!a) return b ? { ...b, stampedDates: [...b.stampedDates], claimedMilestones: [...b.claimedMilestones] } : undefined;
  if (!b) return { ...a, stampedDates: [...a.stampedDates], claimedMilestones: [...a.claimedMilestones] };
  if (a.weekKey !== b.weekKey) {
    const pick = a.weekKey > b.weekKey ? a : b;
    return {
      ...pick,
      stampedDates: [...pick.stampedDates],
      claimedMilestones: [...pick.claimedMilestones],
      ...(pick.subjectsByDate ? { subjectsByDate: { ...pick.subjectsByDate } } : {}),
    };
  }
  const subjectsByDate: Record<string, string[]> = {};
  for (const dateKey of unionStrings(
    Object.keys(a.subjectsByDate ?? {}),
    Object.keys(b.subjectsByDate ?? {}),
  )) {
    subjectsByDate[dateKey] = unionStrings(a.subjectsByDate?.[dateKey], b.subjectsByDate?.[dateKey]);
  }
  const milestones = Array.from(
    new Set<AdventureMilestoneDays>([...a.claimedMilestones, ...b.claimedMilestones]),
  ).sort((x, y) => x - y);
  return {
    weekKey: a.weekKey,
    stampedDates: unionStrings(a.stampedDates, b.stampedDates).sort(),
    claimedMilestones: milestones,
    ...(Object.keys(subjectsByDate).length > 0 ? { subjectsByDate } : {}),
    ...(a.makeupUsed || b.makeupUsed ? { makeupUsed: true } : {}),
  };
}

function mergeRoomDailyActivity(
  a?: RoomDailyActivity,
  b?: RoomDailyActivity,
): RoomDailyActivity | undefined {
  if (!a) return b ? { ...b } : undefined;
  if (!b) return { ...a };
  if (a.dateKey !== b.dateKey) {
    return a.dateKey > b.dateKey ? { ...a } : { ...b };
  }
  return {
    dateKey: a.dateKey,
    treatsUsed: Math.max(a.treatsUsed, b.treatsUsed),
    tokensEarned: Math.max(a.tokensEarned, b.tokensEarned),
    quizzesCorrect: Math.max(a.quizzesCorrect, b.quizzesCorrect),
    ...(a.quizXpEarned !== undefined || b.quizXpEarned !== undefined
      ? { quizXpEarned: Math.max(a.quizXpEarned ?? 0, b.quizXpEarned ?? 0) }
      : {}),
  };
}

function mergeExternalDailyTokens(
  a?: ExternalDailyCheckInTracker,
  b?: ExternalDailyCheckInTracker,
): ExternalDailyCheckInTracker | undefined {
  if (!a) return b ? { ...b } : undefined;
  if (!b) return { ...a };
  if (a.dateKey !== b.dateKey) {
    return a.dateKey > b.dateKey ? { ...a } : { ...b };
  }
  return {
    dateKey: a.dateKey,
    count: Math.max(a.count, b.count),
    earned: Math.max(a.earned, b.earned),
  };
}

function getLatestActivityMs(state: PlayerState): number {
  let maxMs = state.lastActiveDate ? parseIsoMs(`${state.lastActiveDate}T00:00:00Z`) : 0;
  const bump = (iso?: string) => {
    const ms = parseIsoMs(iso);
    if (ms > maxMs) maxMs = ms;
  };
  for (const r of state.runHistory) bump(r.completedAt);
  for (const w of state.writingLog) bump(w.createdAt);
  for (const h of state.handwritingLog ?? []) bump(h.createdAt);
  for (const cs of state.customWordSets) bump(cs.createdAt);
  for (const ss of state.customSpellingSets ?? []) bump(ss.createdAt);
  if (state.spellingExamPlan) {
    if (state.spellingExamPlan.dailyPrepTracker?.dateKey) {
      bump(`${state.spellingExamPlan.dailyPrepTracker.dateKey}T00:00:00Z`);
    }
    for (const mh of state.spellingExamPlan.mockHistory ?? []) {
      bump(mh.completedAt);
    }
  }
  for (const eq of state.customExamQuestions ?? []) bump(eq.createdAt);
  for (const sched of Object.values(state.weeklySchedules ?? {})) {
    bump(sched.updatedAt);
    bump(sched.createdAt);
  }
  for (const course of state.externalCourses ?? []) {
    bump(course.updatedAt);
    bump(course.createdAt);
    for (const l of course.lessons) {
      bump(l.completedAt);
      bump(l.parentVerifiedAt);
    }
  }
  for (const rev of state.delayedReviews ?? []) {
    bump(rev.completedAt);
    bump(rev.createdAt);
  }
  for (const exam of Object.values(state.weeklyExamHistory ?? {})) {
    bump(exam.passedAt);
    bump(exam.crownAt);
    bump(exam.lastRemedialReviewAt);
    for (const att of exam.attempts) bump(att.completedAt);
  }
  return maxMs;
}

function mergeWeeklyGoal(
  local: PlayerState['weeklyGoal'],
  incoming: PlayerState['weeklyGoal'],
  incomingIsNewer: boolean,
): PlayerState['weeklyGoal'] {
  if (!local && !incoming) return undefined;
  const base = incomingIsNewer ? (incoming ?? local)! : (local ?? incoming)!;
  const redeemedWeekKey = maxDateKey(local?.redeemedWeekKey, incoming?.redeemedWeekKey);
  return {
    ...base,
    ...(redeemedWeekKey ? { redeemedWeekKey } : {}),
  };
}

export interface StateMergeOptions {
  /**
   * - 'max' (default): Conservative manual-backup merge taking Math.max(local, incoming).
   * - 'delta-over-incoming': Cloud optimistic-lock conflict mode taking incoming (cloud) balance
   *   plus exact net local deltas accumulated since baseRev (prevents token refund inflation).
   */
  economyMode?: 'max' | 'delta-over-incoming';
  localTokenDelta?: number;
  localStarDustDelta?: number;
  /**
   * When true (e.g., parent-remote edited schedule/courses without touching vault or room),
   * trust incoming vault/shinyVault/room/pity verbatim so child's duplicate melts & fusions
   * are never resurrected by a stale parent device cache.
   */
  trustIncomingVaultAndRoom?: boolean;
}

/**
 * Pure two-way Smart Merge for serverless & cloud cross-device sync (e.g., parent phone <-> child computer).
 * - Preserves all unique collectibles, shiny unlocks, completed quests, OneStudy+ lessons, schedules, and custom sets from both sides.
 * - Uses monotonic max for Tokens & Star Dust by default (or exact PN-Counter delta in cloud conflict mode).
 * - Enforces global Critter Room uniqueness and strictly preserves local device security credentials.
 */
export function mergePlayerStates(
  local: PlayerState,
  incoming: PlayerState,
  options?: StateMergeOptions,
): StateMergeResult {
  const conflictsResolved: string[] = [];
  const incomingIsNewer = getLatestActivityMs(incoming) > getLatestActivityMs(local);
  const trustIncomingVaultAndRoom = Boolean(options?.trustIncomingVaultAndRoom);

  // 1. Vault & Shiny Vault
  const mergedVault: Record<string, number> = {};
  let newCollectiblesCount = 0;
  if (trustIncomingVaultAndRoom) {
    for (const [id, rawCount] of Object.entries(incoming.vault)) {
      const ic = Math.max(0, Math.floor(rawCount ?? 0));
      if (ic > 0) {
        mergedVault[id] = ic;
        if ((local.vault[id] ?? 0) === 0) newCollectiblesCount += 1;
      }
    }
  } else {
    for (const id of unionStrings(Object.keys(local.vault), Object.keys(incoming.vault))) {
      const lc = Math.max(0, Math.floor(local.vault[id] ?? 0));
      const ic = Math.max(0, Math.floor(incoming.vault[id] ?? 0));
      const next = Math.max(lc, ic);
      if (next > 0) {
        mergedVault[id] = next;
        if (lc === 0 && ic > 0) newCollectiblesCount += 1;
      }
    }
  }
  if (Object.keys(mergedVault).length === 0) {
    mergedVault[STARTER_COLLECTIBLE_ID] = 1;
  }

  const mergedShinyVault: Record<string, boolean> = {};
  let newShinyCount = 0;
  if (trustIncomingVaultAndRoom) {
    for (const [id, flag] of Object.entries(incoming.shinyVault ?? {})) {
      if (Boolean(flag) && (mergedVault[id] ?? 0) > 0) {
        mergedShinyVault[id] = true;
        if (!local.shinyVault?.[id]) newShinyCount += 1;
      }
    }
  } else {
    for (const id of unionStrings(
      Object.keys(local.shinyVault ?? {}),
      Object.keys(incoming.shinyVault ?? {}),
    )) {
      const ls = Boolean(local.shinyVault?.[id]);
      const is = Boolean(incoming.shinyVault?.[id]);
      if ((ls || is) && (mergedVault[id] ?? 0) > 0) {
        mergedShinyVault[id] = true;
        if (!ls && is) newShinyCount += 1;
      }
    }
  }

  // 2. Tokens & Star Dust (conservative max for manual backups, or exact PN-Counter delta for cloud conflicts)
  const tokensBefore = local.tokens;
  const starDustBefore = local.starDust ?? 0;
  let tokensAfter: number;
  let starDustAfter: number;
  if (options?.economyMode === 'delta-over-incoming') {
    const tokenDelta = Number.isFinite(options.localTokenDelta) ? Math.trunc(options.localTokenDelta!) : 0;
    const dustDelta = Number.isFinite(options.localStarDustDelta)
      ? Math.trunc(options.localStarDustDelta!)
      : 0;
    tokensAfter = Math.max(0, Math.floor(incoming.tokens + tokenDelta));
    starDustAfter = Math.max(0, Math.floor((incoming.starDust ?? 0) + dustDelta));
    if (local.tokens !== tokensAfter || incoming.tokens !== tokensAfter) {
      conflictsResolved.push(
        `代幣採雲端淨變動精確合併（雲端 ${incoming.tokens} ${tokenDelta >= 0 ? '+' : ''}${tokenDelta} → ${tokensAfter}）`,
      );
    }
  } else {
    tokensAfter = Math.max(local.tokens, incoming.tokens);
    starDustAfter = Math.max(local.starDust ?? 0, incoming.starDust ?? 0);
    if (local.tokens !== incoming.tokens) {
      conflictsResolved.push(
        `代幣採較高餘額防重複計算（本機 ${local.tokens} / 匯入 ${incoming.tokens} → ${tokensAfter}）`,
      );
    }
  }

  // 3. Completed quest arrays (union all 14 progress lists)
  const countAdded = (a?: readonly string[], b?: readonly string[]) => {
    const aSet = new Set(a ?? []);
    return (b ?? []).filter((id) => !aSet.has(id)).length;
  };
  const completedQuestSetIds = unionStrings(local.completedQuestSetIds, incoming.completedQuestSetIds);
  const completedRadicalIds = mergeOptionalUnion(local.completedRadicalIds, incoming.completedRadicalIds);
  const completedMeasureIds = mergeOptionalUnion(local.completedMeasureIds, incoming.completedMeasureIds);
  const completedEnglishRootIds = mergeOptionalUnion(
    local.completedEnglishRootIds,
    incoming.completedEnglishRootIds,
  );
  const completedGrammarIds = mergeOptionalUnion(local.completedGrammarIds, incoming.completedGrammarIds);
  const completedSpellingIds = mergeOptionalUnion(local.completedSpellingIds, incoming.completedSpellingIds);
  const completedEnglishChapterIds = mergeOptionalUnion(
    local.completedEnglishChapterIds,
    incoming.completedEnglishChapterIds,
  );
  const claimedEnglishChapterSeriesIds = mergeOptionalUnion(
    local.claimedEnglishChapterSeriesIds,
    incoming.claimedEnglishChapterSeriesIds,
  );
  const completedBarModelIds = mergeOptionalUnion(local.completedBarModelIds, incoming.completedBarModelIds);
  const completedClockMeasureIds = mergeOptionalUnion(
    local.completedClockMeasureIds,
    incoming.completedClockMeasureIds,
  );
  const completedSentencePatternIds = mergeOptionalUnion(
    local.completedSentencePatternIds,
    incoming.completedSentencePatternIds,
  );
  const completedLookAlikeIds = mergeOptionalUnion(local.completedLookAlikeIds, incoming.completedLookAlikeIds);
  const completedTypoPunctuationIds = mergeOptionalUnion(
    local.completedTypoPunctuationIds,
    incoming.completedTypoPunctuationIds,
  );
  const completedChineseRhetoricIds = mergeOptionalUnion(
    local.completedChineseRhetoricIds,
    incoming.completedChineseRhetoricIds,
  );
  const completedShortEssayIds = mergeOptionalUnion(
    local.completedShortEssayIds,
    incoming.completedShortEssayIds,
  );
  const completedFigurativeIds = mergeOptionalUnion(local.completedFigurativeIds, incoming.completedFigurativeIds);
  const completedLogicModuleIds = mergeOptionalUnion(
    local.completedLogicModuleIds,
    incoming.completedLogicModuleIds,
  );
  const completedExploreUnitIds = mergeOptionalUnion(
    local.completedExploreUnitIds,
    incoming.completedExploreUnitIds,
  );
  const completedChapterEpisodeIds = mergeOptionalUnion(
    local.completedChapterEpisodeIds,
    incoming.completedChapterEpisodeIds,
  );
  const claimedChapterSeriesIds = mergeOptionalUnion(
    local.claimedChapterSeriesIds,
    incoming.claimedChapterSeriesIds,
  );

  const newCompletedQuestsCount =
    countAdded(local.completedQuestSetIds, incoming.completedQuestSetIds) +
    countAdded(local.completedRadicalIds, incoming.completedRadicalIds) +
    countAdded(local.completedMeasureIds, incoming.completedMeasureIds) +
    countAdded(local.completedEnglishRootIds, incoming.completedEnglishRootIds) +
    countAdded(local.completedGrammarIds, incoming.completedGrammarIds) +
    countAdded(local.completedSpellingIds, incoming.completedSpellingIds) +
    countAdded(local.completedEnglishChapterIds, incoming.completedEnglishChapterIds) +
    countAdded(local.completedBarModelIds, incoming.completedBarModelIds) +
    countAdded(local.completedClockMeasureIds, incoming.completedClockMeasureIds) +
    countAdded(local.completedSentencePatternIds, incoming.completedSentencePatternIds) +
    countAdded(local.completedLookAlikeIds, incoming.completedLookAlikeIds) +
    countAdded(local.completedTypoPunctuationIds, incoming.completedTypoPunctuationIds) +
    countAdded(local.completedChineseRhetoricIds, incoming.completedChineseRhetoricIds) +
    countAdded(local.completedShortEssayIds, incoming.completedShortEssayIds) +
    countAdded(local.completedFigurativeIds, incoming.completedFigurativeIds) +
    countAdded(local.completedLogicModuleIds, incoming.completedLogicModuleIds) +
    countAdded(local.completedExploreUnitIds, incoming.completedExploreUnitIds) +
    countAdded(local.completedChapterEpisodeIds, incoming.completedChapterEpisodeIds);

  // 4. Collectibles meta, friendship, room
  const claimedPackCompletionIds = mergeOptionalUnion(
    local.claimedPackCompletionIds,
    incoming.claimedPackCompletionIds,
  ) as PackId[] | undefined;
  const claimedAchievementIds = mergeOptionalUnion(
    local.claimedAchievementIds,
    incoming.claimedAchievementIds,
  );
  const caughtFishIds = mergeOptionalUnion(local.caughtFishIds, incoming.caughtFishIds);
  const rawUnlockedDecor = mergeOptionalUnion(
    local.unlockedRoomDecorIds,
    incoming.unlockedRoomDecorIds,
  );
  const filteredUnlockedDecor = rawUnlockedDecor?.filter((id) => VALID_ROOM_DECOR_IDS.has(id));
  const unlockedRoomDecorIds =
    filteredUnlockedDecor && filteredUnlockedDecor.length > 0 ? filteredUnlockedDecor : undefined;
  const claimedLv5BonusIds = mergeOptionalUnion(local.claimedLv5BonusIds, incoming.claimedLv5BonusIds);

  const mergedFavorites = (
    trustIncomingVaultAndRoom
      ? [...(incoming.favoriteCollectibleIds ?? [])]
      : unionStrings(local.favoriteCollectibleIds, incoming.favoriteCollectibleIds)
  )
    .filter((id) => (mergedVault[id] ?? 0) > 0 && Boolean(getCollectibleById(id)))
    .slice(0, MAX_FAVORITE_COLLECTIBLES);

  const mergedFriendship: Record<string, CritterFriendshipRecord> = {};
  for (const id of unionStrings(
    Object.keys(local.critterFriendship ?? {}),
    Object.keys(incoming.critterFriendship ?? {}),
  )) {
    const lf = local.critterFriendship?.[id];
    const inf = incoming.critterFriendship?.[id];
    if (!lf && inf) {
      mergedFriendship[id] = { ...inf };
    } else if (lf && !inf) {
      mergedFriendship[id] = { ...lf };
    } else if (lf && inf) {
      const lastPet = maxDateKey(lf.lastPetDate, inf.lastPetDate);
      mergedFriendship[id] = {
        xp: Math.max(lf.xp, inf.xp),
        ...(lastPet ? { lastPetDate: lastPet } : {}),
      };
    }
  }

  const mergedCritterRoom = mergeCritterRooms(
    local.critterRoom,
    incoming.critterRoom,
    mergedVault,
    unlockedRoomDecorIds,
    incomingIsNewer || trustIncomingVaultAndRoom,
  );

  // 5. Run history + Archived daily log (dedupe by ID, fold evicted runs into 2-year ledger)
  const runById = new Map<string, RunSummary>();
  for (const run of local.runHistory) {
    runById.set(run.id, { ...run });
  }
  for (const run of incoming.runHistory) {
    const prev = runById.get(run.id);
    if (!prev) {
      runById.set(run.id, { ...run });
    } else if (run.assisted !== prev.assisted && incomingIsNewer) {
      runById.set(run.id, { ...prev, assisted: run.assisted });
    }
  }
  const sortedRuns = Array.from(runById.values()).sort(
    (a, b) => parseIsoMs(b.completedAt) - parseIsoMs(a.completedAt),
  );
  const keptRuns = sortedRuns.slice(0, MAX_RUN_HISTORY);
  const evictedRuns = sortedRuns.slice(MAX_RUN_HISTORY);
  let mergedArchivedDailyLog = mergeArchivedDailyLog(
    local.archivedDailyLog,
    incoming.archivedDailyLog,
    local.runHistory,
    incoming.runHistory,
    sortedRuns,
  );
  if (evictedRuns.length > 0) {
    mergedArchivedDailyLog = foldRunsIntoArchivedLog(mergedArchivedDailyLog, evictedRuns);
  }

  // 6. Writing log & Handwriting log (preserve local device media memoIds)
  const writingById = new Map<string, WritingEntry>();
  for (const w of local.writingLog) writingById.set(w.id, { ...w });
  for (const w of incoming.writingLog) {
    if (!writingById.has(w.id)) writingById.set(w.id, { ...w });
  }
  const mergedWritingLog = Array.from(writingById.values())
    .sort((a, b) => parseIsoMs(b.createdAt) - parseIsoMs(a.createdAt))
    .slice(0, 100);

  const handwritingById = new Map<string, HandwritingRecord>();
  for (const h of local.handwritingLog ?? []) handwritingById.set(h.id, { ...h });
  for (const h of incoming.handwritingLog ?? []) {
    if (!handwritingById.has(h.id)) handwritingById.set(h.id, { ...h });
  }
  const mergedHandwritingLog = Array.from(handwritingById.values())
    .sort((a, b) => parseIsoMs(b.createdAt) - parseIsoMs(a.createdAt))
    .slice(0, MAX_HANDWRITING_LOG);

  // 7. Custom sets & exam custom questions
  const mergeById = <T extends { id: string; createdAt?: string }>(
    a: readonly T[] | undefined,
    b: readonly T[] | undefined,
    limit: number,
  ): { items: T[]; added: number } => {
    const map = new Map<string, T>();
    for (const item of a ?? []) map.set(item.id, { ...item });
    let added = 0;
    for (const item of b ?? []) {
      if (!map.has(item.id)) {
        map.set(item.id, { ...item });
        added += 1;
      }
    }
    const items = Array.from(map.values())
      .sort((x, y) => parseIsoMs(y.createdAt) - parseIsoMs(x.createdAt))
      .slice(0, limit);
    return { items, added };
  };

  const customWordsRes = mergeById<CustomWordSetRecord>(
    local.customWordSets,
    incoming.customWordSets,
    50,
  );
  const customSpellingRes = mergeById<CustomSpellingSetRecord>(
    local.customSpellingSets,
    incoming.customSpellingSets,
    24,
  );
  const customExamQsRes = mergeById<CustomExamQuestion>(
    local.customExamQuestions,
    incoming.customExamQuestions,
    MAX_CUSTOM_EXAM_QUESTIONS,
  );
  const mergedCustomSetsCount =
    customWordsRes.added + customSpellingRes.added + customExamQsRes.added;

  // 8. Spelling Bee 4-state mastery, Exam-Aware SRS, diagnostics & exam countdown plan
  const mergedSpellingVerified: Record<string, SpellingVerifiedRecord> = {};
  for (const w of unionStrings(
    Object.keys(local.spellingVerifiedWords ?? {}),
    Object.keys(incoming.spellingVerifiedWords ?? {}),
  )) {
    const lv = local.spellingVerifiedWords?.[w];
    const iv = incoming.spellingVerifiedWords?.[w];
    if (!lv && iv) {
      mergedSpellingVerified[w] = { ...iv };
    } else if (lv && !iv) {
      mergedSpellingVerified[w] = { ...lv };
    } else if (lv && iv) {
      const ivNewer = parseIsoMs(iv.lastTestedAt) > parseIsoMs(lv.lastTestedAt);
      const newer = ivNewer ? iv : lv;
      const older = ivNewer ? lv : iv;
      const missedCount = Math.max(lv.missedCount ?? 0, iv.missedCount ?? 0);
      const lastMissedAt =
        parseIsoMs(iv.lastMissedAt) > parseIsoMs(lv.lastMissedAt)
          ? iv.lastMissedAt
          : lv.lastMissedAt ?? iv.lastMissedAt;
      const oralVerifiedCount = Math.max(lv.oralVerifiedCount ?? 0, iv.oralVerifiedCount ?? 0);
      const mergedVerified = Boolean(lv.verified || iv.verified);
      const rawSrs = newer.srsLevel ?? older.srsLevel;
      const srsLevel =
        rawSrs !== undefined ? (mergedVerified ? Math.max(1, rawSrs) : 0) : undefined;
      const nextReviewDate = newer.nextReviewDate ?? older.nextReviewDate;
      const hasFullVerify =
        oralVerifiedCount > 0 ||
        (lv.verified && !lv.tileOnly) ||
        (iv.verified && !iv.tileOnly);
      const mergedTileOnly = mergedVerified && !hasFullVerify ? true : undefined;
      mergedSpellingVerified[w] = {
        attempts: Math.max(lv.attempts, iv.attempts),
        verified: mergedVerified,
        consecutiveCorrect: Math.max(lv.consecutiveCorrect, iv.consecutiveCorrect),
        lastTestedAt: newer.lastTestedAt,
        ...(missedCount > 0 ? { missedCount } : {}),
        ...(lastMissedAt ? { lastMissedAt } : {}),
        ...(srsLevel !== undefined ? { srsLevel } : {}),
        ...(nextReviewDate ? { nextReviewDate } : {}),
        ...(oralVerifiedCount > 0 ? { oralVerifiedCount } : {}),
        ...(mergedTileOnly ? { tileOnly: true } : {}),
      };
    }
  }

  const cloneSpellingExamPlan = (plan: SpellingExamPlan): SpellingExamPlan => ({
    ...plan,
    ...(plan.builtInLevels ? { builtInLevels: [...plan.builtInLevels] } : {}),
    ...(plan.customSetIds ? { customSetIds: [...plan.customSetIds] } : {}),
    ...(plan.pronouncerVoicePref ? { pronouncerVoicePref: { ...plan.pronouncerVoicePref } } : {}),
    ...(plan.claimedMilestones ? { claimedMilestones: [...plan.claimedMilestones] } : {}),
    ...(plan.mockHistory
      ? {
          mockHistory: plan.mockHistory.map((h) => ({
            ...h,
            missedWords: [...h.missedWords],
          })),
        }
      : {}),
    ...(plan.dailyPrepTracker ? { dailyPrepTracker: { ...plan.dailyPrepTracker } } : {}),
  });

  const mergedSpellingExamDailyBonusDateKey = maxDateKey(
    maxDateKey(
      local.spellingExamDailyBonusDateKey,
      incoming.spellingExamDailyBonusDateKey,
    ),
    maxDateKey(
      local.spellingExamPlan?.dailyPrepTracker?.dailyBonusClaimed
        ? local.spellingExamPlan.dailyPrepTracker.dateKey
        : undefined,
      incoming.spellingExamPlan?.dailyPrepTracker?.dailyBonusClaimed
        ? incoming.spellingExamPlan.dailyPrepTracker.dateKey
        : undefined,
    ),
  );

  const mergedSpellingExamMilestoneDates: Partial<Record<SpellingExamMilestonePct, string>> = {};
  for (const ms of [25, 50, 75, 100] as const) {
    const newest = maxDateKey(
      local.spellingExamMilestoneClaimedDates?.[ms],
      incoming.spellingExamMilestoneClaimedDates?.[ms],
    );
    if (newest) {
      mergedSpellingExamMilestoneDates[ms] = newest;
    }
  }

  const mergedSpellingExamPlan: SpellingExamPlan | undefined = (() => {
    const lp = local.spellingExamPlan;
    const ip = incoming.spellingExamPlan;
    if (!lp && !ip) return undefined;
    if (!lp && ip) return cloneSpellingExamPlan(ip);
    if (lp && !ip) return cloneSpellingExamPlan(lp);
    const primary = incomingIsNewer ? ip! : lp!;
    const secondary = incomingIsNewer ? lp! : ip!;

    const sameExamEvent =
      primary.examDate === secondary.examDate &&
      primary.title.trim().toLowerCase() === secondary.title.trim().toLowerCase();

    const claimedMilestones = sameExamEvent
      ? (Array.from(
          new Set<SpellingExamMilestonePct>([
            ...(primary.claimedMilestones ?? []),
            ...(secondary.claimedMilestones ?? []),
          ]),
        ).sort((a, b) => a - b) as SpellingExamMilestonePct[])
      : [...(primary.claimedMilestones ?? [])];

    const mockById = new Map<string, SpellingMockBeeResult>();
    for (const h of [...(primary.mockHistory ?? []), ...(sameExamEvent ? secondary.mockHistory ?? [] : [])]) {
      const existing = mockById.get(h.id);
      if (!existing || parseIsoMs(h.completedAt) > parseIsoMs(existing.completedAt)) {
        mockById.set(h.id, { ...h, missedWords: [...h.missedWords] });
      }
    }
    const mergedMockHistory = Array.from(mockById.values())
      .sort((a, b) => parseIsoMs(b.completedAt) - parseIsoMs(a.completedAt))
      .slice(0, MAX_SPELLING_MOCK_HISTORY);

    const pt = primary.dailyPrepTracker;
    const st = secondary.dailyPrepTracker;
    let mergedTracker: SpellingExamPlan['dailyPrepTracker'] = undefined;
    if (pt && st && pt.dateKey === st.dateKey) {
      const claimedSameDay =
        Boolean(pt.dailyBonusClaimed) ||
        Boolean(st.dailyBonusClaimed) ||
        mergedSpellingExamDailyBonusDateKey === pt.dateKey;
      mergedTracker = {
        dateKey: pt.dateKey,
        wordsPracticed: sameExamEvent
          ? Math.max(pt.wordsPracticed, st.wordsPracticed)
          : pt.wordsPracticed,
        newWordsSwept: sameExamEvent
          ? Math.max(pt.newWordsSwept, st.newWordsSwept)
          : pt.newWordsSwept,
        reviewWordsDone: sameExamEvent
          ? Math.max(pt.reviewWordsDone, st.reviewWordsDone)
          : pt.reviewWordsDone,
        ...(claimedSameDay ? { dailyBonusClaimed: true } : {}),
      };
    } else if (pt && st && sameExamEvent) {
      const chosen = pt.dateKey > st.dateKey ? { ...pt } : { ...st };
      if (mergedSpellingExamDailyBonusDateKey === chosen.dateKey) {
        chosen.dailyBonusClaimed = true;
      }
      mergedTracker = chosen;
    } else if (pt) {
      mergedTracker = {
        ...pt,
        ...(pt.dailyBonusClaimed || mergedSpellingExamDailyBonusDateKey === pt.dateKey
          ? { dailyBonusClaimed: true }
          : {}),
      };
    } else if (st && sameExamEvent) {
      mergedTracker = {
        ...st,
        ...(st.dailyBonusClaimed || mergedSpellingExamDailyBonusDateKey === st.dateKey
          ? { dailyBonusClaimed: true }
          : {}),
      };
    }

    return {
      ...cloneSpellingExamPlan(primary),
      ...(claimedMilestones.length > 0 ? { claimedMilestones } : { claimedMilestones: undefined }),
      ...(mergedMockHistory.length > 0 ? { mockHistory: mergedMockHistory } : { mockHistory: undefined }),
      ...(mergedTracker ? { dailyPrepTracker: mergedTracker } : { dailyPrepTracker: undefined }),
    };
  })();

  const mergedSpellingFlags: Record<string, SpellingWordFlag> = {};
  for (const w of unionStrings(
    Object.keys(local.spellingWordFlags ?? {}),
    Object.keys(incoming.spellingWordFlags ?? {}),
  )) {
    if (mergedSpellingVerified[w]?.verified) continue;
    const lf = local.spellingWordFlags?.[w];
    const inf = incoming.spellingWordFlags?.[w];
    if (lf === 'need-review' || inf === 'need-review') {
      mergedSpellingFlags[w] = 'need-review';
    } else if (lf === 'self-known' || inf === 'self-known') {
      mergedSpellingFlags[w] = 'self-known';
    }
  }

  const rawMergedChineseListeningMistakes: NonNullable<PlayerState['chineseListeningMistakes']> = {};
  const safeMissedCount = (n: unknown): number =>
    typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  for (const k of unionStrings(
    Object.keys(local.chineseListeningMistakes ?? {}),
    Object.keys(incoming.chineseListeningMistakes ?? {}),
  )) {
    const lm = local.chineseListeningMistakes?.[k];
    const im = incoming.chineseListeningMistakes?.[k];
    if (!lm && im) {
      const imCount = safeMissedCount(im.missedCount);
      if (imCount <= 0) continue;
      const imClear = parseIsoMs(im.lastClearedAt);
      rawMergedChineseListeningMistakes[k] = {
        mode: im.mode,
        missedCount: imCount,
        lastMissedAt: im.lastMissedAt,
        ...(imClear > 0 && im.lastClearedAt ? { lastClearedAt: im.lastClearedAt } : {}),
        ...(im.itemId ? { itemId: im.itemId } : {}),
        ...(im.tier ? { tier: im.tier } : {}),
      };
      continue;
    }
    if (lm && !im) {
      const lmCount = safeMissedCount(lm.missedCount);
      if (lmCount <= 0) continue;
      const lmClear = parseIsoMs(lm.lastClearedAt);
      rawMergedChineseListeningMistakes[k] = {
        mode: lm.mode,
        missedCount: lmCount,
        lastMissedAt: lm.lastMissedAt,
        ...(lmClear > 0 && lm.lastClearedAt ? { lastClearedAt: lm.lastClearedAt } : {}),
        ...(lm.itemId ? { itemId: lm.itemId } : {}),
        ...(lm.tier ? { tier: lm.tier } : {}),
      };
      continue;
    }
    if (lm && im) {
      const mergedCount = Math.max(safeMissedCount(lm.missedCount), safeMissedCount(im.missedCount));
      if (mergedCount <= 0) continue;
      const lmMiss = parseIsoMs(lm.lastMissedAt);
      const imMiss = parseIsoMs(im.lastMissedAt);
      const lastMissedAt = imMiss > lmMiss ? im.lastMissedAt : lm.lastMissedAt;
      const lmClear = parseIsoMs(lm.lastClearedAt);
      const imClear = parseIsoMs(im.lastClearedAt);
      const lastClearedAt =
        imClear > lmClear && imClear > 0
          ? im.lastClearedAt
          : lmClear > 0
            ? lm.lastClearedAt
            : undefined;
      const newest = imMiss > lmMiss ? im : lm;
      rawMergedChineseListeningMistakes[k] = {
        mode: newest.mode,
        missedCount: mergedCount,
        lastMissedAt,
        ...(lastClearedAt ? { lastClearedAt } : {}),
        ...(newest.itemId ?? lm.itemId ?? im.itemId
          ? { itemId: newest.itemId ?? lm.itemId ?? im.itemId }
          : {}),
        ...(newest.tier ?? lm.tier ?? im.tier
          ? { tier: newest.tier ?? lm.tier ?? im.tier }
          : {}),
      };
    }
  }
  const mergedListeningEntries = Object.entries(rawMergedChineseListeningMistakes);
  let mergedChineseListeningMistakes = rawMergedChineseListeningMistakes;
  if (mergedListeningEntries.length > 200) {
    mergedListeningEntries.sort(([, a], [, b]) => {
      const aMiss = parseIsoMs(a.lastMissedAt);
      const aClear = parseIsoMs(a.lastClearedAt);
      const bMiss = parseIsoMs(b.lastMissedAt);
      const bClear = parseIsoMs(b.lastClearedAt);
      const activeA = a.missedCount > 0 && (aClear <= 0 || aMiss > aClear) ? 1 : 0;
      const activeB = b.missedCount > 0 && (bClear <= 0 || bMiss > bClear) ? 1 : 0;
      if (activeB !== activeA) return activeB - activeA;
      return Math.max(bMiss, bClear) - Math.max(aMiss, aClear);
    });
    mergedChineseListeningMistakes = Object.fromEntries(mergedListeningEntries.slice(0, 200));
  }

  const mergedSpellingDiag: PlayerState['spellingDiagnostics'] = {};
  for (const level of ['one-bee', 'two-bee', 'three-bee'] as const) {
    const ld = local.spellingDiagnostics?.[level];
    const id = incoming.spellingDiagnostics?.[level];
    if (!ld && !id) continue;
    if (!ld && id) {
      mergedSpellingDiag[level] = { ...id };
      continue;
    }
    if (ld && !id) {
      mergedSpellingDiag[level] = { ...ld };
      continue;
    }
    if (ld && id) {
      const tierRank = (t?: SpellingDiagnosticRecord['claimedTier']) =>
        t === 'crown' ? 2 : t === 'trophy' ? 1 : 0;
      const claimedTier =
        tierRank(id.claimedTier) > tierRank(ld.claimedTier) ? id.claimedTier : ld.claimedTier;
      const lastQuickAt =
        parseIsoMs(id.lastQuickAt) > parseIsoMs(ld.lastQuickAt) ? id.lastQuickAt : ld.lastQuickAt;
      mergedSpellingDiag[level] = {
        bestQuickPct: Math.max(ld.bestQuickPct, id.bestQuickPct),
        quickAttempts: Math.max(ld.quickAttempts, id.quickAttempts),
        ...(lastQuickAt ? { lastQuickAt } : {}),
        ...(claimedTier ? { claimedTier } : {}),
      };
    }
  }

  // 9. OneStudy+ courses, delayed reviews, weekly schedules & weekly exams
  const extRes = mergeExternalCourses(local.externalCourses, incoming.externalCourses);
  const mergedDelayedReviews = mergeDelayedReviews(local.delayedReviews, incoming.delayedReviews);
  const schedRes = mergeWeeklySchedules(local.weeklySchedules, incoming.weeklySchedules);
  const mergedExamHistory = mergeWeeklyExamHistory(
    local.weeklyExamHistory,
    incoming.weeklyExamHistory,
    incomingIsNewer,
  );

  // 10. Pending solo checks (auto-clear any entry satisfied by a newer solo run in merged runHistory)
  const latestSoloRunByQuest = new Map<string, number>();
  for (const run of keptRuns) {
    if (run.assisted) continue;
    const ms = parseIsoMs(run.completedAt);
    const prev = latestSoloRunByQuest.get(run.questSetId) ?? 0;
    if (ms > prev) latestSoloRunByQuest.set(run.questSetId, ms);
  }
  const mergedSoloChecks: Record<string, SoloCheckEntry> = {};
  for (const qid of unionStrings(
    Object.keys(local.pendingSoloChecks ?? {}),
    Object.keys(incoming.pendingSoloChecks ?? {}),
  )) {
    const ls = local.pendingSoloChecks?.[qid];
    const is = incoming.pendingSoloChecks?.[qid];
    const entry = ls && is ? (parseIsoMs(is.addedAt) > parseIsoMs(ls.addedAt) ? is : ls) : (ls ?? is);
    if (!entry) continue;
    const soloClearedAt = latestSoloRunByQuest.get(qid) ?? 0;
    if (soloClearedAt > parseIsoMs(entry.addedAt)) continue;
    mergedSoloChecks[qid] = { ...entry };
  }

  // 11. Weekly mistake events & seen exam fingerprints
  const mistakeMap = new Map<string, WeeklyMistakeEvent>();
  for (const ev of [...(local.weeklyMistakeEvents ?? []), ...(incoming.weeklyMistakeEvents ?? [])]) {
    const key = `${ev.missedAt}|${ev.sourceQuestId}|${ev.itemKey}`;
    if (!mistakeMap.has(key)) mistakeMap.set(key, { ...ev });
  }
  const mergedMistakes = Array.from(mistakeMap.values())
    .sort((a, b) => parseIsoMs(b.missedAt) - parseIsoMs(a.missedAt))
    .slice(0, MAX_WEEKLY_MISTAKE_EVENTS);

  const mergedSeenFp: Record<string, string[]> = {};
  for (const wk of unionStrings(
    Object.keys(local.seenExamQuestionFingerprints ?? {}),
    Object.keys(incoming.seenExamQuestionFingerprints ?? {}),
  )
    .sort()
    .slice(-4)) {
    mergedSeenFp[wk] = unionStrings(
      local.seenExamQuestionFingerprints?.[wk],
      incoming.seenExamQuestionFingerprints?.[wk],
    ).slice(0, MAX_FINGERPRINTS_PER_WEEK);
  }

  // 12. Subject tiers, placement, streaks & preferences
  const mergedSubjectTiers: Record<SubjectId, DifficultyTier> = {
    english: Math.max(
      local.subjectTiers?.english ?? local.activeTier,
      incoming.subjectTiers?.english ?? incoming.activeTier,
    ) as DifficultyTier,
    math: Math.max(local.subjectTiers?.math ?? 2, incoming.subjectTiers?.math ?? 2) as DifficultyTier,
    chinese: Math.max(
      local.subjectTiers?.chinese ?? 2,
      incoming.subjectTiers?.chinese ?? 2,
    ) as DifficultyTier,
  };
  const mergedSubjectPlacement: Record<SubjectId, boolean> = {
    english: Boolean(
      (local.subjectPlacementCompleted?.english ?? local.placementCompleted) ||
        (incoming.subjectPlacementCompleted?.english ?? incoming.placementCompleted),
    ),
    math: Boolean(local.subjectPlacementCompleted?.math || incoming.subjectPlacementCompleted?.math),
    chinese: Boolean(
      local.subjectPlacementCompleted?.chinese || incoming.subjectPlacementCompleted?.chinese,
    ),
  };

  const mergedBaselineTiers: Partial<Record<SubjectId, DifficultyTier>> = {};
  for (const subj of ['english', 'math', 'chinese'] as const) {
    const lb = local.subjectBaselineTiers?.[subj];
    const ib = incoming.subjectBaselineTiers?.[subj];
    if (lb !== undefined || ib !== undefined) {
      mergedBaselineTiers[subj] = (incomingIsNewer ? ib ?? lb : lb ?? ib) as DifficultyTier;
    }
  }

  const equippedCollectibleId = trustIncomingVaultAndRoom
    ? (mergedVault[incoming.equippedCollectibleId] ?? 0) > 0
      ? incoming.equippedCollectibleId
      : (mergedVault[local.equippedCollectibleId] ?? 0) > 0
        ? local.equippedCollectibleId
        : STARTER_COLLECTIBLE_ID
    : (mergedVault[local.equippedCollectibleId] ?? 0) > 0
      ? local.equippedCollectibleId
      : (mergedVault[incoming.equippedCollectibleId] ?? 0) > 0
        ? incoming.equippedCollectibleId
        : STARTER_COLLECTIBLE_ID;

  const mergedSubjectRematch: Partial<Record<SubjectId, string>> = {};
  for (const subj of ['english', 'math', 'chinese'] as const) {
    const d = maxDateKey(local.subjectBossRematchDate?.[subj], incoming.subjectBossRematchDate?.[subj]);
    if (d) mergedSubjectRematch[subj] = d;
  }

  const mergedLastActive = maxDateKey(local.lastActiveDate, incoming.lastActiveDate);
  const mergedStreak =
    local.lastActiveDate === incoming.lastActiveDate
      ? Math.max(local.streakDays ?? 0, incoming.streakDays ?? 0)
      : incomingIsNewer
        ? Math.max(incoming.streakDays ?? 0, local.streakDays ?? 0)
        : Math.max(local.streakDays ?? 0, incoming.streakDays ?? 0);

  const mergedDisplayName =
    local.displayName && local.displayName !== 'Player'
      ? local.displayName
      : incoming.displayName || local.displayName;

  const preferIncomingEconomy = incomingIsNewer || trustIncomingVaultAndRoom;
  const resolvedCozyLights = trustIncomingVaultAndRoom
    ? incoming.roomCozyLights ?? local.roomCozyLights
    : local.roomCozyLights ?? incoming.roomCozyLights;

  const rawMerged: PlayerState = {
    version: 1,
    displayName: mergedDisplayName,
    tokens: tokensAfter,
    starDust: starDustAfter,
    packPityCounter: preferIncomingEconomy
      ? incoming.packPityCounter ?? local.packPityCounter ?? 0
      : local.packPityCounter ?? incoming.packPityCounter ?? 0,
    packLegendaryPityCounter: preferIncomingEconomy
      ? incoming.packLegendaryPityCounter ?? local.packLegendaryPityCounter ?? 0
      : local.packLegendaryPityCounter ?? incoming.packLegendaryPityCounter ?? 0,
    ...(claimedPackCompletionIds ? { claimedPackCompletionIds } : {}),
    ...(caughtFishIds ? { caughtFishIds } : {}),
    ...(resolvedCozyLights !== undefined ? { roomCozyLights: resolvedCozyLights } : {}),
    ...(claimedLv5BonusIds ? { claimedLv5BonusIds } : {}),
    activeSubjectId: local.activeSubjectId ?? incoming.activeSubjectId ?? 'english',
    activeTier: mergedSubjectTiers.english,
    subjectTiers: mergedSubjectTiers,
    ...(Object.keys(mergedBaselineTiers).length > 0 ? { subjectBaselineTiers: mergedBaselineTiers } : {}),
    placementCompleted: mergedSubjectPlacement.english,
    subjectPlacementCompleted: mergedSubjectPlacement,
    equippedCollectibleId,
    vault: mergedVault,
    shinyVault: mergedShinyVault,
    favoriteCollectibleIds: mergedFavorites,
    ...(mergedCritterRoom ? { critterRoom: mergedCritterRoom } : {}),
    ...(() => {
      const unlockedSet = new Set(unlockedRoomDecorIds ?? []);
      const sanitizeMergedPreset = (
        p: RoomLayoutPreset,
        fallbackIdx: number,
      ): RoomLayoutPreset | null => {
        if (!p || typeof p.id !== 'string' || !p.id.trim()) return null;
        const pid = p.id.trim().slice(0, 64);
        const name =
          typeof p.name === 'string' && p.name.trim()
            ? p.name.trim().slice(0, 24)
            : `佈置方案 #${fallbackIdx + 1}`;
        const rawSlots = Array.isArray(p.slots) ? p.slots : [];
        const seenInPreset = new Set<string>();
        const slots: (string | null)[] = Array.from({ length: CRITTER_ROOM_SLOT_COUNT }, (_, idx) => {
          const val = rawSlots[idx];
          if (
            typeof val === 'string' &&
            !seenInPreset.has(val) &&
            (mergedVault[val] ?? 0) > 0 &&
            Boolean(getCollectibleById(val))
          ) {
            seenInPreset.add(val);
            return val;
          }
          return null;
        });
        const rawDecors = Array.isArray(p.decorIds) ? p.decorIds : [];
        const decorIds = Array.from(
          new Set(
            rawDecors.filter(
              (id): id is string =>
                typeof id === 'string' &&
                VALID_ROOM_DECOR_IDS.has(id) &&
                (!LOCKED_BY_DEFAULT_DECOR_IDS.has(id) || unlockedSet.has(id)),
            ),
          ),
        ).slice(0, CRITTER_ROOM_MAX_DECOR);
        const savedAt =
          typeof p.savedAt === 'number' && Number.isFinite(p.savedAt) && p.savedAt > 0
            ? Math.floor(p.savedAt)
            : 0;
        return {
          id: pid,
          name,
          slots,
          decorIds,
          cozyLights: Boolean(p.cozyLights),
          savedAt,
        };
      };

      const mergedPresets: Partial<Record<CritterRoomThemeId, RoomLayoutPreset[]>> = {};
      for (const theme of CRITTER_ROOM_THEMES) {
        const localList =
          !trustIncomingVaultAndRoom && Array.isArray(local.roomPresets?.[theme.id])
            ? local.roomPresets![theme.id]!
            : [];
        const incList = Array.isArray(incoming.roomPresets?.[theme.id])
          ? incoming.roomPresets![theme.id]!
          : [];
        if (localList.length === 0 && incList.length === 0) continue;
        const byId = new Map<string, RoomLayoutPreset>();
        localList.forEach((raw, idx) => {
          const clean = sanitizeMergedPreset(raw, idx);
          if (clean) byId.set(clean.id, clean);
        });
        incList.forEach((raw, idx) => {
          const clean = sanitizeMergedPreset(raw, idx);
          if (!clean) return;
          const prev = byId.get(clean.id);
          if (!prev || clean.savedAt >= prev.savedAt) byId.set(clean.id, clean);
        });
        const sorted = Array.from(byId.values())
          .sort((a, b) => b.savedAt - a.savedAt)
          .slice(0, MAX_ROOM_PRESETS_PER_THEME);
        if (sorted.length > 0) mergedPresets[theme.id] = sorted;
      }
      return Object.keys(mergedPresets).length > 0 ? { roomPresets: mergedPresets } : {};
    })(),
    ...(Object.keys(mergedFriendship).length > 0 ? { critterFriendship: mergedFriendship } : {}),
    ...(mergeRoomDailyActivity(local.roomDailyActivity, incoming.roomDailyActivity)
      ? { roomDailyActivity: mergeRoomDailyActivity(local.roomDailyActivity, incoming.roomDailyActivity) }
      : {}),
    ...(local.totalRoomQuizzesCorrect !== undefined || incoming.totalRoomQuizzesCorrect !== undefined
      ? {
          totalRoomQuizzesCorrect: Math.max(
            local.totalRoomQuizzesCorrect ?? 0,
            incoming.totalRoomQuizzesCorrect ?? 0,
          ),
        }
      : {}),
    ...(() => {
      const d = maxDateKey(local.dailyCritterQuestClaimDate, incoming.dailyCritterQuestClaimDate);
      return d ? { dailyCritterQuestClaimDate: d } : {};
    })(),
    ...(unlockedRoomDecorIds ? { unlockedRoomDecorIds } : {}),
    ...(mergeWeeklyAdventure(local.weeklyAdventure, incoming.weeklyAdventure)
      ? { weeklyAdventure: mergeWeeklyAdventure(local.weeklyAdventure, incoming.weeklyAdventure) }
      : {}),
    ...(local.adventureWeeksCleared !== undefined || incoming.adventureWeeksCleared !== undefined
      ? {
          adventureWeeksCleared: Math.max(
            local.adventureWeeksCleared ?? 0,
            incoming.adventureWeeksCleared ?? 0,
          ),
        }
      : {}),
    wordMastery: mergeWordMastery(local.wordMastery, incoming.wordMastery),
    completedQuestSetIds,
    ...(completedRadicalIds ? { completedRadicalIds } : {}),
    ...(completedMeasureIds ? { completedMeasureIds } : {}),
    ...(completedEnglishRootIds ? { completedEnglishRootIds } : {}),
    ...(completedGrammarIds ? { completedGrammarIds } : {}),
    ...(completedSpellingIds ? { completedSpellingIds } : {}),
    ...(completedEnglishChapterIds ? { completedEnglishChapterIds } : {}),
    ...(claimedEnglishChapterSeriesIds ? { claimedEnglishChapterSeriesIds } : {}),
    ...(completedBarModelIds ? { completedBarModelIds } : {}),
    ...(completedClockMeasureIds ? { completedClockMeasureIds } : {}),
    ...(completedSentencePatternIds ? { completedSentencePatternIds } : {}),
    ...(completedLookAlikeIds ? { completedLookAlikeIds } : {}),
    ...(completedTypoPunctuationIds ? { completedTypoPunctuationIds } : {}),
    ...(completedChineseRhetoricIds ? { completedChineseRhetoricIds } : {}),
    ...(completedShortEssayIds ? { completedShortEssayIds } : {}),
    ...(completedFigurativeIds ? { completedFigurativeIds } : {}),
    ...(completedLogicModuleIds ? { completedLogicModuleIds } : {}),
    ...(mergeDailyTokens(local.logicDailyTokens, incoming.logicDailyTokens)
      ? { logicDailyTokens: mergeDailyTokens(local.logicDailyTokens, incoming.logicDailyTokens) }
      : {}),
    ...(mergeLogicStats(local.logicStats, incoming.logicStats)
      ? { logicStats: mergeLogicStats(local.logicStats, incoming.logicStats) }
      : {}),
    ...(completedExploreUnitIds ? { completedExploreUnitIds } : {}),
    ...(mergeDailyTokens(local.exploreDailyTokens, incoming.exploreDailyTokens)
      ? { exploreDailyTokens: mergeDailyTokens(local.exploreDailyTokens, incoming.exploreDailyTokens) }
      : {}),
    ...(maxDateKey(local.dailyMixedWarmupDate, incoming.dailyMixedWarmupDate)
      ? { dailyMixedWarmupDate: maxDateKey(local.dailyMixedWarmupDate, incoming.dailyMixedWarmupDate) }
      : {}),
    ...(mergeDailyTokens(local.clinicDailyTokens, incoming.clinicDailyTokens)
      ? { clinicDailyTokens: mergeDailyTokens(local.clinicDailyTokens, incoming.clinicDailyTokens) }
      : {}),
    ...(completedChapterEpisodeIds ? { completedChapterEpisodeIds } : {}),
    ...(claimedChapterSeriesIds ? { claimedChapterSeriesIds } : {}),
    ...(claimedAchievementIds ? { claimedAchievementIds } : {}),
    ...(mergeMathFactMastery(local.mathFactMastery, incoming.mathFactMastery)
      ? { mathFactMastery: mergeMathFactMastery(local.mathFactMastery, incoming.mathFactMastery) }
      : {}),
    ...(mergeDailyTokens(local.mathFluencyDailyTokens, incoming.mathFluencyDailyTokens)
      ? {
          mathFluencyDailyTokens: mergeDailyTokens(
            local.mathFluencyDailyTokens,
            incoming.mathFluencyDailyTokens,
          ),
        }
      : {}),
    runHistory: keptRuns,
    writingLog: mergedWritingLog,
    ...(mergedHandwritingLog.length > 0 ? { handwritingLog: mergedHandwritingLog } : {}),
    customWordSets: customWordsRes.items,
    ...(customSpellingRes.items.length > 0
      ? {
          customSpellingSets: customSpellingRes.items.map((s) => ({
            ...s,
            words: s.words.map((w) => ({ ...w })),
          })),
        }
      : {}),
    ...(mergeDailyTokens(local.spellOffDailyTokens, incoming.spellOffDailyTokens)
      ? {
          spellOffDailyTokens: mergeDailyTokens(
            local.spellOffDailyTokens,
            incoming.spellOffDailyTokens,
          ),
        }
      : {}),
    ...(local.bestSpellOffScore !== undefined || incoming.bestSpellOffScore !== undefined
      ? { bestSpellOffScore: Math.max(local.bestSpellOffScore ?? 0, incoming.bestSpellOffScore ?? 0) }
      : {}),
    ...(Object.keys(mergedSpellingFlags).length > 0 ? { spellingWordFlags: mergedSpellingFlags } : {}),
    ...(Object.keys(mergedSpellingVerified).length > 0
      ? { spellingVerifiedWords: mergedSpellingVerified }
      : {}),
    ...(Object.keys(mergedChineseListeningMistakes).length > 0
      ? { chineseListeningMistakes: mergedChineseListeningMistakes }
      : {}),
    ...(Object.keys(mergedSpellingDiag).length > 0 ? { spellingDiagnostics: mergedSpellingDiag } : {}),
    ...(mergeDailyTokens(
      local.spellingDiagnosticDailyTokens,
      incoming.spellingDiagnosticDailyTokens,
    )
      ? {
          spellingDiagnosticDailyTokens: mergeDailyTokens(
            local.spellingDiagnosticDailyTokens,
            incoming.spellingDiagnosticDailyTokens,
          ),
        }
      : {}),
    ...(local.spellingPreferredSessionSize ?? incoming.spellingPreferredSessionSize
      ? {
          spellingPreferredSessionSize:
            local.spellingPreferredSessionSize ?? incoming.spellingPreferredSessionSize,
        }
      : {}),
    ...(mergedSpellingExamPlan ? { spellingExamPlan: mergedSpellingExamPlan } : {}),
    ...(mergedSpellingExamDailyBonusDateKey
      ? { spellingExamDailyBonusDateKey: mergedSpellingExamDailyBonusDateKey }
      : {}),
    ...(Object.keys(mergedSpellingExamMilestoneDates).length > 0
      ? { spellingExamMilestoneClaimedDates: mergedSpellingExamMilestoneDates }
      : {}),
    ...(maxDateKey(local.lastBossRematchDate, incoming.lastBossRematchDate)
      ? { lastBossRematchDate: maxDateKey(local.lastBossRematchDate, incoming.lastBossRematchDate) }
      : {}),
    ...(Object.keys(mergedSubjectRematch).length > 0
      ? { subjectBossRematchDate: mergedSubjectRematch }
      : {}),
    ...(mergeDailyQuest(local.dailyQuest, incoming.dailyQuest)
      ? { dailyQuest: mergeDailyQuest(local.dailyQuest, incoming.dailyQuest) }
      : {}),
    ...(mergeDailyQuestClaims(local.dailyQuestClaims, incoming.dailyQuestClaims)
      ? { dailyQuestClaims: mergeDailyQuestClaims(local.dailyQuestClaims, incoming.dailyQuestClaims) }
      : {}),
    streakDays: mergedStreak,
    ...(mergedLastActive ? { lastActiveDate: mergedLastActive } : {}),
    ...(mergeHighScores(local.blitzHighScores, incoming.blitzHighScores)
      ? { blitzHighScores: mergeHighScores(local.blitzHighScores, incoming.blitzHighScores) }
      : {}),
    ...(mergeDailyTokens(local.blitzDailyTokens, incoming.blitzDailyTokens)
      ? { blitzDailyTokens: mergeDailyTokens(local.blitzDailyTokens, incoming.blitzDailyTokens) }
      : {}),
    ...(mergeHighScores(local.cafeHighScores, incoming.cafeHighScores)
      ? { cafeHighScores: mergeHighScores(local.cafeHighScores, incoming.cafeHighScores) }
      : {}),
    ...(mergeHighScores(local.fishingHighScores, incoming.fishingHighScores)
      ? { fishingHighScores: mergeHighScores(local.fishingHighScores, incoming.fishingHighScores) }
      : {}),
    ...(mergeHighScores(local.bossHighScores, incoming.bossHighScores)
      ? { bossHighScores: mergeHighScores(local.bossHighScores, incoming.bossHighScores) }
      : {}),
    ...(mergeHighScores(local.towerHighScores, incoming.towerHighScores)
      ? { towerHighScores: mergeHighScores(local.towerHighScores, incoming.towerHighScores) }
      : {}),
    ...(mergeDailyTokens(local.arcadeDailyTokens, incoming.arcadeDailyTokens)
      ? { arcadeDailyTokens: mergeDailyTokens(local.arcadeDailyTokens, incoming.arcadeDailyTokens) }
      : {}),
    ...(mergeWeeklyGoal(local.weeklyGoal, incoming.weeklyGoal, incomingIsNewer)
      ? { weeklyGoal: mergeWeeklyGoal(local.weeklyGoal, incoming.weeklyGoal, incomingIsNewer) }
      : {}),
    ...(incomingIsNewer
      ? incoming.weeklyFocusTracks ?? local.weeklyFocusTracks
        ? { weeklyFocusTracks: incoming.weeklyFocusTracks ?? local.weeklyFocusTracks }
        : {}
      : local.weeklyFocusTracks ?? incoming.weeklyFocusTracks
        ? { weeklyFocusTracks: local.weeklyFocusTracks ?? incoming.weeklyFocusTracks }
        : {}),
    ...(schedRes.merged ? { weeklySchedules: schedRes.merged } : {}),
    ...(incomingIsNewer
      ? incoming.scheduleRolloverPolicy ?? local.scheduleRolloverPolicy
        ? { scheduleRolloverPolicy: incoming.scheduleRolloverPolicy ?? local.scheduleRolloverPolicy }
        : {}
      : local.scheduleRolloverPolicy ?? incoming.scheduleRolloverPolicy
        ? { scheduleRolloverPolicy: local.scheduleRolloverPolicy ?? incoming.scheduleRolloverPolicy }
        : {}),
    ...(mergedArchivedDailyLog ? { archivedDailyLog: mergedArchivedDailyLog } : {}),
    ...(maxDateKey(local.dailyMissionChestDate, incoming.dailyMissionChestDate)
      ? { dailyMissionChestDate: maxDateKey(local.dailyMissionChestDate, incoming.dailyMissionChestDate) }
      : {}),
    ...(mergeDailyTokens(local.belowGradeDailyTokens, incoming.belowGradeDailyTokens)
      ? {
          belowGradeDailyTokens: mergeDailyTokens(
            local.belowGradeDailyTokens,
            incoming.belowGradeDailyTokens,
          ),
        }
      : {}),
    ...(mergeDailyTokens(local.mathReplayDailyTokens, incoming.mathReplayDailyTokens)
      ? {
          mathReplayDailyTokens: mergeDailyTokens(
            local.mathReplayDailyTokens,
            incoming.mathReplayDailyTokens,
          ),
        }
      : {}),
    ...(mergeDailyQuestClaims(local.testOutDailyAttempts, incoming.testOutDailyAttempts)
      ? {
          testOutDailyAttempts: mergeDailyQuestClaims(
            local.testOutDailyAttempts,
            incoming.testOutDailyAttempts,
          ),
        }
      : {}),
    ...(Object.keys(mergedSoloChecks).length > 0 ? { pendingSoloChecks: mergedSoloChecks } : {}),
    ...(extRes.merged ? { externalCourses: extRes.merged } : {}),
    ...(mergedDelayedReviews ? { delayedReviews: mergedDelayedReviews } : {}),
    ...(incomingIsNewer
      ? incoming.returnTaiwanTargetDate ?? local.returnTaiwanTargetDate
        ? { returnTaiwanTargetDate: incoming.returnTaiwanTargetDate ?? local.returnTaiwanTargetDate }
        : {}
      : local.returnTaiwanTargetDate ?? incoming.returnTaiwanTargetDate
        ? { returnTaiwanTargetDate: local.returnTaiwanTargetDate ?? incoming.returnTaiwanTargetDate }
        : {}),
    ...(incomingIsNewer
      ? incoming.returnTaiwanBlueprint ?? local.returnTaiwanBlueprint
        ? { returnTaiwanBlueprint: incoming.returnTaiwanBlueprint ?? local.returnTaiwanBlueprint }
        : {}
      : local.returnTaiwanBlueprint ?? incoming.returnTaiwanBlueprint
        ? { returnTaiwanBlueprint: local.returnTaiwanBlueprint ?? incoming.returnTaiwanBlueprint }
        : {}),
    ...(incomingIsNewer
      ? incoming.weeklyExamConfig ?? local.weeklyExamConfig
        ? { weeklyExamConfig: incoming.weeklyExamConfig ?? local.weeklyExamConfig }
        : {}
      : local.weeklyExamConfig ?? incoming.weeklyExamConfig
        ? { weeklyExamConfig: local.weeklyExamConfig ?? incoming.weeklyExamConfig }
        : {}),
    ...(mergedExamHistory ? { weeklyExamHistory: mergedExamHistory } : {}),
    ...(customExamQsRes.items.length > 0 ? { customExamQuestions: customExamQsRes.items } : {}),
    ...(mergedMistakes.length > 0 ? { weeklyMistakeEvents: mergedMistakes } : {}),
    ...(Object.keys(mergedSeenFp).length > 0 ? { seenExamQuestionFingerprints: mergedSeenFp } : {}),
    ...(mergeExternalDailyTokens(local.externalDailyTokens, incoming.externalDailyTokens)
      ? {
          externalDailyTokens: mergeExternalDailyTokens(
            local.externalDailyTokens,
            incoming.externalDailyTokens,
          ),
        }
      : {}),
    ...(local.pendingParentVerifiedBonus ?? incoming.pendingParentVerifiedBonus
      ? {
          pendingParentVerifiedBonus:
            local.pendingParentVerifiedBonus ?? incoming.pendingParentVerifiedBonus,
        }
      : {}),
    ...(local.pinnedWishlistPackId ?? incoming.pinnedWishlistPackId
      ? { pinnedWishlistPackId: local.pinnedWishlistPackId ?? incoming.pinnedWishlistPackId }
      : {}),
    ...(parseIsoMs(incoming.lastBackupAt) > parseIsoMs(local.lastBackupAt)
      ? { lastBackupAt: incoming.lastBackupAt }
      : local.lastBackupAt
        ? { lastBackupAt: local.lastBackupAt }
        : {}),
    ...(incoming.weeklyReportEmailConfig ? { weeklyReportEmailConfig: incoming.weeklyReportEmailConfig } : {}),
    ...(local.childUiLanguage ?? incoming.childUiLanguage
      ? { childUiLanguage: local.childUiLanguage ?? incoming.childUiLanguage }
      : {}),
    ...(() => {
      const mergedShow = local.showZhuyin ?? incoming.showZhuyin ?? true;
      const mergedMode = local.zhuyinMode ?? incoming.zhuyinMode;
      if (!mergedShow || mergedMode === 'off') {
        return {
          showZhuyin: false,
          ...(mergedMode !== undefined ? { zhuyinMode: 'off' as const } : {}),
        };
      }
      return {
        showZhuyin: true,
        ...(mergedMode !== undefined ? { zhuyinMode: mergedMode } : {}),
      };
    })(),
    ...(local.speechRateMode ?? incoming.speechRateMode
      ? { speechRateMode: local.speechRateMode ?? incoming.speechRateMode }
      : {}),
    muted: local.muted,
  };

  // Always preserve local device PIN, recovery passphrase, and private webhook credentials
  const merged = mergePreservedLocalSecurity(local, rawMerged);

  return {
    merged,
    summary: {
      newCollectiblesCount,
      newShinyCount,
      newCompletedQuestsCount,
      mergedExternalLessonsCount: extRes.addedLessonsCount,
      mergedSchedulesCount: schedRes.updatedWeeksCount,
      mergedCustomSetsCount,
      tokensBefore,
      tokensAfter,
      starDustBefore,
      starDustAfter,
      conflictsResolved,
    },
  };
}
