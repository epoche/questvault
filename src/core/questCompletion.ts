import { recordAdventureStamp } from './adventureMap';
import {
  applyQuestRewardMultiplier,
  getQuestRewardPolicy,
  getTodayTestOutAttempts,
  recordBelowGradeTokens,
  recordDailyQuestClaim,
  recordDailySubjectCompletion,
  recordMathReplayTokens,
  recordTestOutAttempt,
  TEST_OUT_MAX_ATTEMPTS_PER_DAY,
  TEST_OUT_PASS_TOKENS,
  type QuestRewardPolicy,
} from './economy';
import { appendRunsWithArchive } from './dailyLedger';
import { recordWordOutcome, type WordOutcomeInput } from './mastery';
import { MAX_RUN_HISTORY } from './repository';
import {
  addSoloCheckToPlayer,
  clearSoloCheckOnSoloPass,
  isSoloCheckableSubjectQuest,
  sanitizeDurationSec,
  sanitizeTier,
} from './soloCheck';
import { markDelayedReviewCompleted } from './externalCourses';
import {
  recordWeeklyMistakeEvents,
  type NewMistakeEventInput,
} from './exam/weeklyExamLedger';
import type { ExamSubjectTag } from './exam/examTypes';
import { markScheduledQuestCompleted } from './weeklySchedule';
import type { DifficultyTier, PlayerState, RunSummary, SubjectId, WritingEntry } from './types';

export type QuestCompletionListField =
  | 'completedQuestSetIds'
  | 'completedRadicalIds'
  | 'completedMeasureIds'
  | 'completedEnglishRootIds'
  | 'completedGrammarIds'
  | 'completedSpellingIds'
  | 'completedEnglishChapterIds'
  | 'completedBarModelIds'
  | 'completedClockMeasureIds'
  | 'completedSentencePatternIds'
  | 'completedLookAlikeIds'
  | 'completedTypoPunctuationIds'
  | 'completedChineseRhetoricIds'
  | 'completedShortEssayIds'
  | 'completedFigurativeIds'
  | 'completedChapterEpisodeIds';

export interface QuestCompletionInput {
  subjectId: SubjectId;
  questSetId: string;
  /** Optional parent-level series ID for weekly schedule privilege & completion stamping (e.g. Chapter Series ID) */
  scheduleQuestSetId?: string;
  questSetTitle: string;
  /** 'static' (default) or 'math' for dynamic math generators. */
  kind?: 'static' | 'math';
  /** Which PlayerState completed*Ids array should record questSetId (omit to skip). */
  completionField?: QuestCompletionListField;
  /** Raw un-multiplied tokens before Plan A replay policy. */
  rawTokensEarned: number;
  accuracyPct: number;
  maxCombo?: number;
  todayKey: string;
  nowIso?: string;
  /** Optional prefix for the generated RunSummary id (defaults to 'run'). */
  runIdPrefix?: string;
  /** Optional pre-built RunSummary (tokensEarned will be overwritten with awardedTokens). */
  existingSummary?: RunSummary;
  /** Optional word/skill mastery outcomes to record. */
  wordOutcomes?: WordOutcomeInput[];
  /** Optional word keys used by Plan A SRS-due 100% check. */
  wordsInSet?: string[];
  /** Optional pre-built WritingEntry to prepend (capped at 100). */
  writingEntry?: WritingEntry;
  /** If true, records today's Boss Rematch date for this subject. */
  isBossRematch?: boolean;
  /** If true, skips completionField recording. */
  skipCompletionRecord?: boolean;
  /** Defaults to true: applies Plan A replay policy and records daily quest claim. */
  applyPlanA?: boolean;
  /** Defaults to true: marks today's tri-subject quest + streak for subjectId. */
  markDailySubject?: boolean;
  /** True when completed together with a parent/adult (guided mode). */
  assisted?: boolean;
  /** Optional grade tier (1=G2..4=G5) for Parent Corner grade distribution analytics. */
  tier?: DifficultyTier;
  /** Optional total session duration in seconds. */
  durationSec?: number;
  /** Optional Chinese Zhuyin display state during this session. */
  zhuyinOn?: boolean;
  /** Optional fine-grained missed item keys for modules without wordOutcomes (e.g. reading/bar-model/sentence) */
  missedItemKeys?: string[];
  /** Suppress fallback weeklyMistakeEvent when a mode tracks mistakes in its own dedicated store (e.g. Chinese Listening) */
  suppressFallbackMistakeEvent?: boolean;
}

function inferExamSubjectTag(subjectId: SubjectId, questSetId: string): ExamSubjectTag {
  const q = questSetId.toLowerCase();
  if (q.startsWith('sci-')) return 'science';
  if (q.startsWith('soc-')) return 'social';
  if (q.startsWith('logic-')) return 'logic';
  if (q.startsWith('en-spell') || q.startsWith('spelling-') || q.startsWith('spell-')) {
    return 'spelling';
  }
  return subjectId;
}

export interface QuestCompletionResult {
  state: PlayerState;
  awardedTokens: number;
  policy: QuestRewardPolicy;
}

/**
 * Pure, deterministic quest completion pipeline shared across all QuestVault learning modes.
 * Single source of truth for grade-scaled anti-farming multiplier, SRS mastery updates,
 * guided-vs-solo verification tracking, weekly schedule completion stamping,
 * deduplicated completion tracking, bounded runHistory/writingLog, and daily streak sync.
 */
export function completeQuestRun(
  prev: PlayerState,
  input: QuestCompletionInput,
): QuestCompletionResult {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const safeRaw = Number.isFinite(input.rawTokensEarned)
    ? Math.max(0, Math.round(input.rawTokensEarned))
    : 0;
  const safeAcc = Number.isFinite(input.accuracyPct)
    ? Math.max(0, Math.min(100, Math.round(input.accuracyPct)))
    : 0;
  const safeCombo =
    typeof input.maxCombo === 'number' && Number.isFinite(input.maxCombo)
      ? Math.max(0, Math.floor(input.maxCombo))
      : 0;
  const assisted = Boolean(input.assisted || input.existingSummary?.assisted);
  const safeTier = sanitizeTier(input.tier ?? input.existingSummary?.tier ?? input.wordOutcomes?.[0]?.tier);
  const safeDuration = sanitizeDurationSec(input.durationSec ?? input.existingSummary?.durationSec);
  const zhuyinOn =
    input.subjectId === 'chinese'
      ? typeof input.zhuyinOn === 'boolean'
        ? input.zhuyinOn
        : typeof input.existingSummary?.zhuyinOn === 'boolean'
          ? input.existingSummary.zhuyinOn
          : undefined
      : undefined;

  const completedList = input.completionField ? (prev[input.completionField] ?? []) : undefined;
  const policy = getQuestRewardPolicy(prev, {
    questSetId: input.questSetId,
    ...(input.scheduleQuestSetId ? { scheduleQuestSetId: input.scheduleQuestSetId } : {}),
    kind: input.kind ?? 'static',
    subjectId: input.subjectId,
    todayKey: input.todayKey,
    ...(safeTier ? { questTier: safeTier } : {}),
    ...(completedList ? { completedIds: completedList } : {}),
    ...(input.wordsInSet ? { words: input.wordsInSet } : {}),
    nowIso,
  });

  const usePlanA = input.applyPlanA !== false;
  const awardedTokens = usePlanA
    ? applyQuestRewardMultiplier(safeRaw, policy.multiplier, policy.maxTokensCap)
    : safeRaw;

  let nextMastery = prev.wordMastery;
  const mistakeEvents: NewMistakeEventInput[] = [];
  const examTag = inferExamSubjectTag(input.subjectId, input.questSetId);
  if (input.wordOutcomes && input.wordOutcomes.length > 0) {
    for (const outcome of input.wordOutcomes) {
      nextMastery = recordWordOutcome(nextMastery, {
        ...outcome,
        subjectId: outcome.subjectId ?? input.subjectId,
        assisted: outcome.assisted ?? assisted,
        nowIso: outcome.nowIso ?? nowIso,
      });
      if (outcome.outcome === 'missed') {
        mistakeEvents.push({
          subjectTag: examTag,
          sourceQuestId: input.questSetId,
          itemKey: outcome.word,
          label: input.questSetTitle,
          tier: outcome.tier ?? safeTier,
        });
      }
    }
  }
  if (input.missedItemKeys && input.missedItemKeys.length > 0) {
    for (const key of input.missedItemKeys) {
      mistakeEvents.push({
        subjectTag: examTag,
        sourceQuestId: input.questSetId,
        itemKey: key,
        label: input.questSetTitle,
        tier: safeTier,
      });
    }
  } else if (
    !input.suppressFallbackMistakeEvent &&
    (!input.wordOutcomes || input.wordOutcomes.length === 0) &&
    safeAcc < 80
  ) {
    mistakeEvents.push({
      subjectTag: examTag,
      sourceQuestId: input.questSetId,
      itemKey: input.questSetId,
      label: input.questSetTitle,
      tier: safeTier,
    });
  }

  // Guided (parent-assisted) runs keep rewards & streaks but do NOT mark the quest as independently cleared.
  const nextFieldPatch: Partial<PlayerState> = {};
  if (input.completionField && !input.skipCompletionRecord && !assisted) {
    const existing = prev[input.completionField] ?? [];
    if (!existing.includes(input.questSetId)) {
      nextFieldPatch[input.completionField] = [...existing, input.questSetId];
    }
  }

  const telemetryPatch: Partial<RunSummary> = {
    ...(assisted ? { assisted: true } : {}),
    ...(safeTier ? { tier: safeTier } : {}),
    ...(safeDuration ? { durationSec: safeDuration } : {}),
    ...(typeof zhuyinOn === 'boolean' ? { zhuyinOn } : {}),
  };

  const runSummary: RunSummary = input.existingSummary
    ? { ...input.existingSummary, ...telemetryPatch, tokensEarned: awardedTokens }
    : {
        id: `${input.runIdPrefix ?? 'run'}-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        subjectId: input.subjectId,
        questSetId: input.questSetId,
        questSetTitle: input.questSetTitle,
        tokensEarned: awardedTokens,
        maxCombo: safeCombo,
        accuracyPct: safeAcc,
        completedAt: nowIso,
        ...telemetryPatch,
      };

  const nextWritingLog =
    input.writingEntry && input.writingEntry.sentence.trim().length > 0
      ? [input.writingEntry, ...prev.writingLog].slice(0, 100)
      : prev.writingLog;

  const runUpdate = appendRunsWithArchive(prev, [runSummary], MAX_RUN_HISTORY);
  let nextState: PlayerState = {
    ...prev,
    ...nextFieldPatch,
    tokens: prev.tokens + awardedTokens,
    wordMastery: nextMastery,
    runHistory: runUpdate.runHistory,
    ...(runUpdate.archivedDailyLog ? { archivedDailyLog: runUpdate.archivedDailyLog } : {}),
    writingLog: nextWritingLog,
    ...(input.isBossRematch
      ? {
          ...(input.subjectId === 'english' ? { lastBossRematchDate: input.todayKey } : {}),
          subjectBossRematchDate: {
            ...prev.subjectBossRematchDate,
            [input.subjectId]: input.todayKey,
          },
        }
      : {}),
  };

  const alreadyCompleted = Boolean(
    input.completionField && (prev[input.completionField] ?? []).includes(input.questSetId),
  );

  // Guided run queues this quest for future independent solo verification ONLY when not already solo-cleared
  if (
    assisted &&
    !alreadyCompleted &&
    isSoloCheckableSubjectQuest(input.questSetId, input.subjectId)
  ) {
    const words =
      input.wordsInSet ??
      (input.wordOutcomes ? Array.from(new Set(input.wordOutcomes.map((o) => o.word))) : undefined);
    nextState = addSoloCheckToPlayer(nextState, {
      questSetId: input.questSetId,
      subjectId: input.subjectId,
      title: input.questSetTitle,
      ...(safeTier ? { tier: safeTier } : {}),
      addedAt: nowIso,
      reason: 'guided',
      ...(words && words.length > 0 ? { words } : {}),
    });
  } else if (!assisted && input.accuracyPct >= 80) {
    nextState = clearSoloCheckOnSoloPass(nextState, input.questSetId, false);
  }

  if (usePlanA && (awardedTokens > 0 || assisted)) {
    nextState = recordDailyQuestClaim(nextState, input.questSetId, input.todayKey);
    if (policy.capBucket === 'below-grade' && awardedTokens > 0) {
      nextState = recordBelowGradeTokens(nextState, awardedTokens, input.todayKey);
    } else if (policy.capBucket === 'math-replay' && awardedTokens > 0) {
      nextState = recordMathReplayTokens(nextState, awardedTokens, input.todayKey);
    }
  }
  if (input.markDailySubject !== false) {
    nextState = recordDailySubjectCompletion(nextState, input.subjectId, input.todayKey);
    nextState = recordAdventureStamp(nextState, input.todayKey, input.subjectId);
  }
  nextState = markScheduledQuestCompleted(
    nextState,
    input.scheduleQuestSetId ?? input.questSetId,
    nowIso,
  );
  nextState = markDelayedReviewCompleted(
    nextState,
    input.scheduleQuestSetId ?? input.questSetId,
    Number.isFinite(Date.parse(nowIso)) ? new Date(nowIso) : new Date(),
    assisted,
  );
  if (mistakeEvents.length > 0) {
    nextState = recordWeeklyMistakeEvents(nextState, mistakeEvents, nowIso);
  }

  return {
    state: nextState,
    awardedTokens,
    policy,
  };
}

export interface TestOutOutcomeInput {
  questSetId: string;
  subjectId: SubjectId;
  title: string;
  tier: DifficultyTier;
  kind: 'static' | 'math';
  passed: boolean;
  correctCount: number;
  totalQuestions: number;
  wordsInSet?: string[];
  todayKey: string;
  nowIso?: string;
  /** True when TestOutModal already synchronously consumed the attempt on Q1 answer to prevent close-to-retry exploits */
  attemptAlreadyConsumed?: boolean;
}

export interface TestOutOutcomeResult {
  state: PlayerState;
  passed: boolean;
  awardedTokens: number;
  blockedByLimit?: boolean;
}

/**
 * Synchronously consumes 1 daily Test-Out attempt when the child answers Question 1,
 * closing the early-exit brute-force exploit.
 */
export function consumeTestOutAttempt(
  prev: PlayerState,
  questSetId: string,
  todayKey: string,
): { ok: boolean; state: PlayerState } {
  const attemptsToday = getTodayTestOutAttempts(prev, questSetId, todayKey);
  if (attemptsToday >= TEST_OUT_MAX_ATTEMPTS_PER_DAY) {
    return { ok: false, state: prev };
  }
  return {
    ok: true,
    state: recordTestOutAttempt(prev, questSetId, todayKey),
  };
}

/**
 * Pure reducer for the 3-question "Skip Ahead / Test-Out" fast mastery check.
 * - Enforces a daily 2-attempt cap per questSetId to prevent brute-force guessing.
 * - Requires 100% pass (all 3/3 right) to mark the quest mastered & award grade-scaled Test-Out tokens.
 * - Failed attempts record the attempt count without granting tokens or marking completion.
 */
export function applyTestOutOutcome(
  prev: PlayerState,
  input: TestOutOutcomeInput,
): TestOutOutcomeResult {
  const attemptsToday = getTodayTestOutAttempts(prev, input.questSetId, input.todayKey);
  if (
    (!input.attemptAlreadyConsumed && attemptsToday >= TEST_OUT_MAX_ATTEMPTS_PER_DAY) ||
    (input.attemptAlreadyConsumed && attemptsToday > TEST_OUT_MAX_ATTEMPTS_PER_DAY)
  ) {
    return {
      state: prev,
      passed: false,
      awardedTokens: 0,
      blockedByLimit: true,
    };
  }

  const withAttempt = input.attemptAlreadyConsumed
    ? prev
    : recordTestOutAttempt(prev, input.questSetId, input.todayKey);
  if (!input.passed) {
    return {
      state: withAttempt,
      passed: false,
      awardedTokens: 0,
    };
  }

  const nowIso = input.nowIso ?? new Date().toISOString();
  const wordOutcomes: WordOutcomeInput[] = (input.wordsInSet ?? []).map((w) => ({
    word: w,
    subjectId: input.subjectId,
    tier: input.tier,
    outcome: 'clean',
    nowIso,
  }));

  const completed = completeQuestRun(withAttempt, {
    subjectId: input.subjectId,
    questSetId: input.questSetId,
    questSetTitle: `⚡ 快考跳關：${input.title}`,
    kind: input.kind,
    completionField: 'completedQuestSetIds',
    rawTokensEarned: TEST_OUT_PASS_TOKENS,
    accuracyPct: 100,
    maxCombo: input.totalQuestions,
    todayKey: input.todayKey,
    nowIso,
    runIdPrefix: 'testout',
    wordOutcomes,
    wordsInSet: input.wordsInSet,
    tier: input.tier,
  });

  return {
    state: completed.state,
    passed: true,
    awardedTokens: completed.awardedTokens,
  };
}
