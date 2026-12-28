import { recordAdventureStamp } from './adventureMap';
import {
  applyQuestRewardMultiplier,
  getQuestRewardPolicy,
  recordDailyQuestClaim,
  recordDailySubjectCompletion,
  type QuestRewardPolicy,
} from './economy';
import { recordWordOutcome, type WordOutcomeInput } from './mastery';
import { MAX_RUN_HISTORY } from './repository';
import {
  addSoloCheckToPlayer,
  clearSoloCheckOnSoloPass,
  isSoloCheckableSubjectQuest,
  sanitizeDurationSec,
  sanitizeTier,
} from './soloCheck';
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
  | 'completedFigurativeIds'
  | 'completedChapterEpisodeIds';

export interface QuestCompletionInput {
  subjectId: SubjectId;
  questSetId: string;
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
}

export interface QuestCompletionResult {
  state: PlayerState;
  awardedTokens: number;
  policy: QuestRewardPolicy;
}

/**
 * Pure, deterministic quest completion pipeline shared across all QuestVault learning modes.
 * Single source of truth for Plan A anti-farming multiplier, SRS mastery updates,
 * guided-vs-solo verification tracking, deduplicated completion tracking,
 * bounded runHistory/writingLog, and daily streak sync.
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
    kind: input.kind ?? 'static',
    subjectId: input.subjectId,
    todayKey: input.todayKey,
    ...(completedList ? { completedIds: completedList } : {}),
    ...(input.wordsInSet ? { words: input.wordsInSet } : {}),
  });

  const usePlanA = input.applyPlanA !== false;
  const awardedTokens = usePlanA
    ? applyQuestRewardMultiplier(safeRaw, policy.multiplier)
    : safeRaw;

  let nextMastery = prev.wordMastery;
  if (input.wordOutcomes && input.wordOutcomes.length > 0) {
    for (const outcome of input.wordOutcomes) {
      nextMastery = recordWordOutcome(nextMastery, {
        ...outcome,
        subjectId: outcome.subjectId ?? input.subjectId,
        assisted: outcome.assisted ?? assisted,
        nowIso: outcome.nowIso ?? nowIso,
      });
    }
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

  let nextState: PlayerState = {
    ...prev,
    ...nextFieldPatch,
    tokens: prev.tokens + awardedTokens,
    wordMastery: nextMastery,
    runHistory: [runSummary, ...prev.runHistory].slice(0, MAX_RUN_HISTORY),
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
  // (prevents bypassing Plan A replay caps by toggling guided mode on an already-mastered quest;
  // parents can still explicitly flag any historical run from Parent Corner).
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
  } else if (!assisted) {
    nextState = clearSoloCheckOnSoloPass(nextState, input.questSetId, false);
  }

  if (usePlanA && (awardedTokens > 0 || assisted)) {
    nextState = recordDailyQuestClaim(nextState, input.questSetId, input.todayKey);
  }
  if (input.markDailySubject !== false) {
    nextState = recordDailySubjectCompletion(nextState, input.subjectId, input.todayKey);
    nextState = recordAdventureStamp(nextState, input.todayKey, input.subjectId);
  }

  return {
    state: nextState,
    awardedTokens,
    policy,
  };
}
