import { recordAdventureStamp } from './adventureMap';
import type { MixedWarmupMode } from './clinicCount';
import {
  awardExploreUnitRewards,
  awardLogicModuleRewards,
  awardMixedWarmupCompletion,
  getTodayQuestClaimCount,
  type MixedWarmupOutcomeInput,
  recordDailyQuestClaim,
  recordDailySubjectCompletion,
} from './economy';
import { appendRunsWithArchive } from './dailyLedger';
import { mergeCaughtFishIds } from './fishingEngine';
import { recordWordOutcome } from './mastery';
import { MAX_RUN_HISTORY } from './repository';
import {
  addSoloCheckToPlayer,
  clearSoloCheckOnSoloPass,
  sanitizeDurationSec,
} from './soloCheck';
import { markDelayedReviewCompleted } from './externalCourses';
import { recordWeeklyMistakeEvents, type NewMistakeEventInput } from './exam/weeklyExamLedger';
import { markScheduledQuestCompleted } from './weeklySchedule';
import type { DifficultyTier, PlayerState, SubjectId } from './types';
import type { ExploreDomain } from '../subjects/explore/exploreTypes';
import type { LogicModuleId } from '../subjects/logic/logicTypes';

export interface ArcadeWordOutcomeRecord {
  word: string;
  correct: boolean;
  tier: DifficultyTier;
}

export interface ArcadeClosedLoopInput {
  subjectId: SubjectId;
  questSetId: string;
  questSetTitle: string;
  correctCount: number;
  attemptsCount: number;
  bestStreak: number;
  tokensEarned: number;
  tier?: DifficultyTier;
  durationSec?: number;
  wordOutcomes?: ArcadeWordOutcomeRecord[];
  caughtSpeciesIds?: string[];
  nowIso?: string;
}

/**
 * Pure closed-loop finalizer shared across all 5 Arcades:
 * records wordMastery outcomes, appends runHistory (capped at MAX_RUN_HISTORY),
 * and optionally merges newly discovered Star Sea Aquarium fish species.
 */
export function applyArcadeClosedLoop(
  state: PlayerState,
  input: ArcadeClosedLoopInput,
): PlayerState {
  const nowIso = input.nowIso ?? new Date().toISOString();
  let nextMastery = state.wordMastery;
  const arcadeMistakes: NewMistakeEventInput[] = [];
  if (input.wordOutcomes && input.wordOutcomes.length > 0) {
    for (const o of input.wordOutcomes) {
      nextMastery = recordWordOutcome(nextMastery, {
        word: o.word,
        subjectId: input.subjectId,
        tier: o.tier,
        outcome: o.correct ? 'clean' : 'missed',
        nowIso,
      });
      if (!o.correct) {
        arcadeMistakes.push({
          subjectTag: input.subjectId,
          sourceQuestId: input.questSetId,
          itemKey: o.word,
          label: input.questSetTitle,
          tier: o.tier,
        });
      }
    }
  }
  const accuracyPct =
    input.attemptsCount > 0 ? Math.round((input.correctCount / input.attemptsCount) * 100) : 0;
  const inferredTier: DifficultyTier | undefined =
    input.tier ?? input.wordOutcomes?.[0]?.tier ?? state.subjectTiers?.[input.subjectId];
  const cleanDuration = sanitizeDurationSec(input.durationSec);
  const arcadeRunUpdate =
    input.attemptsCount > 0
      ? appendRunsWithArchive(
          state,
          [
            {
              id: `${input.questSetId}-${Date.now().toString(36)}`,
              subjectId: input.subjectId,
              questSetId: input.questSetId,
              questSetTitle: input.questSetTitle,
              tokensEarned: input.tokensEarned,
              maxCombo: input.bestStreak,
              accuracyPct,
              completedAt: nowIso,
              ...(inferredTier ? { tier: inferredTier } : {}),
              ...(cleanDuration !== undefined ? { durationSec: cleanDuration } : {}),
            },
          ],
          MAX_RUN_HISTORY,
        )
      : { runHistory: state.runHistory, archivedDailyLog: state.archivedDailyLog };

  let baseState: PlayerState = {
    ...state,
    wordMastery: nextMastery,
    runHistory: arcadeRunUpdate.runHistory,
    ...(arcadeRunUpdate.archivedDailyLog ? { archivedDailyLog: arcadeRunUpdate.archivedDailyLog } : {}),
  };
  if (arcadeMistakes.length > 0) {
    baseState = recordWeeklyMistakeEvents(baseState, arcadeMistakes, nowIso);
  }

  if (input.caughtSpeciesIds && input.caughtSpeciesIds.length > 0) {
    const { merged } = mergeCaughtFishIds(baseState.caughtFishIds, input.caughtSpeciesIds);
    return merged.length > 0 ? { ...baseState, caughtFishIds: merged } : baseState;
  }
  return baseState;
}

export interface LogicCompletionMeta {
  assisted?: boolean;
  durationSec?: number;
  tier?: DifficultyTier;
  zhTitle?: string;
  missedItemKeys?: string[];
}

/**
 * Pure completion reducer for Logic & Spatial Lab modules:
 * awards capped Tokens, appends `logic-<moduleId>` to runHistory, syncs pendingSoloChecks,
 * and stamps Adventure Map on pass (>= 60%).
 */
export function applyLogicModuleCompletion(
  state: PlayerState,
  moduleId: LogicModuleId,
  correctCount: number,
  totalQuestions: number,
  todayKey: string,
  nowIso: string = new Date().toISOString(),
  meta?: LogicCompletionMeta,
): { state: PlayerState; tokensAwarded: number; remainingDailyCap: number } {
  const assisted = Boolean(meta?.assisted);
  const safeDuration = sanitizeDurationSec(meta?.durationSec);
  const res = awardLogicModuleRewards(state, moduleId, correctCount, totalQuestions, todayKey);
  // If guided, keep rewards/stats but do not mark module as independently cleared if it was not already cleared.
  const prevCleared = state.completedLogicModuleIds ?? [];
  const alreadyCleared = prevCleared.includes(moduleId);
  const nextCompletedLogicIds =
    assisted && !alreadyCleared ? prevCleared : res.state.completedLogicModuleIds;
  const logicPassed = totalQuestions > 0 && correctCount / totalQuestions >= 0.6;
  const accuracyPct = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const displayTitle = meta?.zhTitle ? `邏輯與空間：${meta.zhTitle}` : `邏輯與空間：${moduleId}`;
  const logicRunUpdate = appendRunsWithArchive(
    res.state,
    [
      {
        id: `logic-${moduleId}-${Date.now().toString(36)}`,
        subjectId: 'math' as const,
        questSetId: `logic-${moduleId}`,
        questSetTitle: displayTitle,
        tokensEarned: res.tokensAwarded,
        maxCombo: correctCount,
        accuracyPct,
        completedAt: nowIso,
        ...(assisted ? { assisted: true } : {}),
        ...(meta?.tier ? { tier: meta.tier } : {}),
        ...(safeDuration ? { durationSec: safeDuration } : {}),
      },
    ],
    MAX_RUN_HISTORY,
  );
  let withHistory: PlayerState = {
    ...res.state,
    ...(nextCompletedLogicIds !== undefined
      ? { completedLogicModuleIds: nextCompletedLogicIds }
      : {}),
    runHistory: logicRunUpdate.runHistory,
    ...(logicRunUpdate.archivedDailyLog ? { archivedDailyLog: logicRunUpdate.archivedDailyLog } : {}),
  };
  if (assisted && !alreadyCleared) {
    withHistory = addSoloCheckToPlayer(withHistory, {
      questSetId: `logic-${moduleId}`,
      subjectId: 'math',
      title: displayTitle,
      ...(meta?.tier ? { tier: meta.tier } : {}),
      addedAt: nowIso,
      reason: 'guided',
    });
  } else if (!assisted && logicPassed) {
    withHistory = clearSoloCheckOnSoloPass(withHistory, `logic-${moduleId}`, false);
  }
  let nextState = logicPassed ? recordAdventureStamp(withHistory, todayKey, 'logic') : withHistory;
  if (logicPassed) {
    nextState = markScheduledQuestCompleted(nextState, `logic-${moduleId}`, nowIso);
    nextState = markDelayedReviewCompleted(
      nextState,
      `logic-${moduleId}`,
      Number.isFinite(Date.parse(nowIso)) ? new Date(nowIso) : new Date(),
      assisted,
    );
  }
  const logicMistakeKeys =
    meta?.missedItemKeys && meta.missedItemKeys.length > 0
      ? meta.missedItemKeys
      : correctCount < totalQuestions && (assisted || accuracyPct < 80)
        ? [moduleId]
        : [];
  if (!assisted && accuracyPct >= 80 && logicMistakeKeys.length === 0) {
    nextState = clearWeeklyMistakeEventsForQuest(nextState, [`logic-${moduleId}`, moduleId]);
  } else if (logicMistakeKeys.length > 0) {
    nextState = recordWeeklyMistakeEvents(
      nextState,
      logicMistakeKeys.map((k) => ({
        subjectTag: 'logic' as const,
        sourceQuestId: `logic-${moduleId}`,
        itemKey: k,
        label: displayTitle,
        tier: meta?.tier,
      })),
      nowIso,
    );
  }
  return {
    state: nextState,
    tokensAwarded: res.tokensAwarded,
    remainingDailyCap: res.remainingDailyCap,
  };
}

/**
 * Pure helper to clear resolved `weeklyMistakeEvents` for a given quest/unit/module ID
 * once the child independently passes the native workshop at >= 80% accuracy.
 */
export function clearWeeklyMistakeEventsForQuest(
  state: PlayerState,
  questIds: readonly string[],
): PlayerState {
  const existing = state.weeklyMistakeEvents;
  if (!existing || existing.length === 0 || questIds.length === 0) return state;
  const targets = new Set(questIds.map((id) => id.trim()).filter(Boolean));
  if (targets.size === 0) return state;
  const filtered = existing.filter((ev) => {
    const src = (ev.sourceQuestId || '').trim();
    const key = (ev.itemKey || '').trim();
    return !targets.has(src) && !targets.has(key);
  });
  if (filtered.length === existing.length) return state;
  return {
    ...state,
    weeklyMistakeEvents: filtered,
  };
}

export interface ExploreCompletionActionInput {
  unitId: string;
  unitTitle: string;
  domain: ExploreDomain;
  tier: DifficultyTier;
  firstTryCorrect: number;
  totalQuestions: number;
  outcomes: { questionId: string; correct: boolean }[];
  assisted?: boolean;
  durationSec?: number;
  zhuyinOn?: boolean;
}

/**
 * Pure completion reducer for Taiwan 108 Science & Social Explore Lab units:
 * awards Tokens, writes `explore:<unitId>:<questionId>` into wordMastery,
 * syncs pendingSoloChecks, appends runHistory, updates daily Chinese subject streak, and stamps Adventure Map.
 */
export function applyExploreUnitCompletion(
  state: PlayerState,
  input: ExploreCompletionActionInput,
  todayKey: string,
  nowIso: string = new Date().toISOString(),
): {
  state: PlayerState;
  tokensAwarded: number;
  isFirstClear: boolean;
  remainingDailyReplayCap: number;
} {
  const assisted = Boolean(input.assisted);
  const safeDuration = sanitizeDurationSec(input.durationSec);
  // Completing Stage 1 Mastery Queue guarantees all 4 sprint items are mastered (>= 50%).
  const masteredCount = Math.max(input.firstTryCorrect, Math.ceil(input.totalQuestions * 0.5));
  const prevExploreCleared = state.completedExploreUnitIds ?? [];
  const alreadyCleared = prevExploreCleared.includes(input.unitId);
  const alreadyPendingSolo = Boolean(state.pendingSoloChecks?.[input.unitId]);
  const todayClaims = getTodayQuestClaimCount(state, input.unitId, todayKey);

  // Anti-farming guard:
  // - Repeat guided runs on an already-queued/already-claimed unit route through the daily replay cap (+15, max 60/day)
  //   instead of granting uncapped +35 first-clear tokens repeatedly.
  // - Independent solo pass on a pending solo-check unit grants +35 once if todayClaims < 2, else capped replay.
  const forceCappedReplay =
    !alreadyCleared &&
    ((assisted && (alreadyPendingSolo || todayClaims >= 1)) ||
      (!assisted && alreadyPendingSolo && todayClaims >= 2));

  const stateForReward: PlayerState = forceCappedReplay
    ? { ...state, completedExploreUnitIds: [...prevExploreCleared, input.unitId] }
    : state;

  const res = awardExploreUnitRewards(
    stateForReward,
    input.unitId,
    masteredCount,
    input.totalQuestions,
    todayKey,
  );
  const nextCompletedExploreIds =
    assisted && !alreadyCleared
      ? prevExploreCleared
      : !alreadyCleared
        ? [...prevExploreCleared, input.unitId]
        : prevExploreCleared;

  let updatedMastery = res.state.wordMastery;
  const exploreWordKeys: string[] = [];
  const exploreMistakes: NewMistakeEventInput[] = [];
  const exploreTag = input.domain === 'science' ? ('science' as const) : ('social' as const);
  for (const outcome of input.outcomes) {
    const wordKey = `explore:${input.unitId}:${outcome.questionId}`;
    exploreWordKeys.push(wordKey);
    updatedMastery = recordWordOutcome(updatedMastery, {
      word: wordKey,
      subjectId: 'chinese',
      tier: input.tier,
      outcome: outcome.correct ? 'clean' : 'missed',
      assisted,
      nowIso,
    });
    if (!outcome.correct) {
      exploreMistakes.push({
        subjectTag: exploreTag,
        sourceQuestId: input.unitId,
        itemKey: wordKey,
        label: `${input.domain === 'science' ? '自然' : '社會'}：${input.unitTitle}`,
        tier: input.tier,
      });
    }
  }
  const accuracyPct = Math.round(
    (input.firstTryCorrect / Math.max(1, input.totalQuestions)) * 100,
  );
  const questTitle = `${input.domain === 'science' ? '自然' : '社會'}：${input.unitTitle}`;
  const exploreRunUpdate = appendRunsWithArchive(
    res.state,
    [
      {
        id: `explore-${Date.now().toString(36)}`,
        subjectId: 'chinese' as const,
        questSetId: input.unitId,
        questSetTitle: questTitle,
        tokensEarned: res.tokensAwarded,
        maxCombo: input.firstTryCorrect,
        accuracyPct,
        completedAt: nowIso,
        tier: input.tier,
        ...(assisted ? { assisted: true } : {}),
        ...(safeDuration ? { durationSec: safeDuration } : {}),
        ...(typeof input.zhuyinOn === 'boolean' ? { zhuyinOn: input.zhuyinOn } : {}),
      },
    ],
    MAX_RUN_HISTORY,
  );
  let withHistory: PlayerState = {
    ...res.state,
    completedExploreUnitIds: nextCompletedExploreIds,
    wordMastery: updatedMastery,
    runHistory: exploreRunUpdate.runHistory,
    ...(exploreRunUpdate.archivedDailyLog
      ? { archivedDailyLog: exploreRunUpdate.archivedDailyLog }
      : {}),
  };
  if (assisted && !alreadyCleared) {
    withHistory = addSoloCheckToPlayer(withHistory, {
      questSetId: input.unitId,
      subjectId: 'chinese',
      title: questTitle,
      tier: input.tier,
      addedAt: nowIso,
      reason: 'guided',
      words: exploreWordKeys,
    });
  } else if (!assisted) {
    withHistory = clearSoloCheckOnSoloPass(withHistory, input.unitId, false);
  }
  if (res.tokensAwarded > 0 || assisted) {
    withHistory = recordDailyQuestClaim(withHistory, input.unitId, todayKey);
  }
  const withDaily = recordDailySubjectCompletion(withHistory, 'chinese', todayKey);
  let stamped = markScheduledQuestCompleted(
    recordAdventureStamp(withDaily, todayKey, 'explore'),
    input.unitId,
    nowIso,
  );
  stamped = markDelayedReviewCompleted(
    stamped,
    input.unitId,
    Number.isFinite(Date.parse(nowIso)) ? new Date(nowIso) : new Date(),
    assisted,
  );
  if (exploreMistakes.length > 0) {
    stamped = recordWeeklyMistakeEvents(stamped, exploreMistakes, nowIso);
  }
  return {
    state: stamped,
    tokensAwarded: res.tokensAwarded,
    isFirstClear: !assisted && !alreadyCleared,
    remainingDailyReplayCap: res.remainingDailyReplayCap,
  };
}

/**
 * Pure completion reducer for 5-Min Daily Warm-Up & Mistake Clinic.
 */
export function applyMixedWarmupCompletion(
  state: PlayerState,
  mode: MixedWarmupMode,
  outcomes: MixedWarmupOutcomeInput[],
  activeSubjectId: SubjectId,
  todayKey: string,
  nowIso: string = new Date().toISOString(),
): {
  state: PlayerState;
  tokensAwarded: number;
  healedCount: number;
  alreadyClaimedToday: boolean;
  passed: boolean;
} {
  const res = awardMixedWarmupCompletion(state, mode, outcomes, todayKey);
  const correctCount = outcomes.filter((o) => o.correct).length;
  const accuracyPct = outcomes.length > 0 ? Math.round((correctCount / outcomes.length) * 100) : 0;
  let withHistory: PlayerState = res.state;
  if (outcomes.length > 0) {
    const mixedRunUpdate = appendRunsWithArchive(
      res.state,
      [
        {
          id: `mixed-${mode}-${Date.now().toString(36)}`,
          subjectId: activeSubjectId,
          questSetId: `mixed-${mode}`,
          questSetTitle: mode === 'mistake-clinic' ? 'Mistake Clinic' : '5-Min Daily Warm-Up',
          tokensEarned: res.tokensAwarded,
          maxCombo: correctCount,
          accuracyPct,
          completedAt: nowIso,
        },
      ],
      MAX_RUN_HISTORY,
    );
    withHistory = {
      ...res.state,
      runHistory: mixedRunUpdate.runHistory,
      ...(mixedRunUpdate.archivedDailyLog
        ? { archivedDailyLog: mixedRunUpdate.archivedDailyLog }
        : {}),
    };
  }
  const nextState = res.passed ? recordAdventureStamp(withHistory, todayKey, 'warmup') : withHistory;
  return {
    state: nextState,
    tokensAwarded: res.tokensAwarded,
    healedCount: res.healedCount,
    alreadyClaimedToday: res.alreadyClaimedToday,
    passed: res.passed,
  };
}

/**
 * Pure reducer for saving partial Mistake Clinic progress when the child switches subject/today
 * filters mid-round: heals mastery and awards daily-capped tokens without polluting `runHistory`.
 */
export function applyPartialClinicHealing(
  state: PlayerState,
  outcomes: readonly MixedWarmupOutcomeInput[],
  todayKey: string,
  nowIso: string = new Date().toISOString(),
): {
  state: PlayerState;
  tokensAwarded: number;
  healedCount: number;
} {
  if (outcomes.length === 0) {
    return { state, tokensAwarded: 0, healedCount: 0 };
  }
  const res = awardMixedWarmupCompletion(state, 'mistake-clinic', outcomes, todayKey, nowIso);
  return {
    state: res.state,
    tokensAwarded: res.tokensAwarded,
    healedCount: res.healedCount,
  };
}
