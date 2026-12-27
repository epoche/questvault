import { recordAdventureStamp } from './adventureMap';
import type { MixedWarmupMode } from './clinicCount';
import {
  awardExploreUnitRewards,
  awardLogicModuleRewards,
  awardMixedWarmupCompletion,
  type MixedWarmupOutcomeInput,
  recordDailySubjectCompletion,
} from './economy';
import { mergeCaughtFishIds } from './fishingEngine';
import { recordWordOutcome } from './mastery';
import { MAX_RUN_HISTORY } from './repository';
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
  if (input.wordOutcomes && input.wordOutcomes.length > 0) {
    for (const o of input.wordOutcomes) {
      nextMastery = recordWordOutcome(nextMastery, {
        word: o.word,
        subjectId: input.subjectId,
        tier: o.tier,
        outcome: o.correct ? 'clean' : 'missed',
        nowIso,
      });
    }
  }
  const accuracyPct =
    input.attemptsCount > 0 ? Math.round((input.correctCount / input.attemptsCount) * 100) : 0;
  const nextHistory =
    input.attemptsCount > 0
      ? [
          {
            id: `${input.questSetId}-${Date.now().toString(36)}`,
            subjectId: input.subjectId,
            questSetId: input.questSetId,
            questSetTitle: input.questSetTitle,
            tokensEarned: input.tokensEarned,
            maxCombo: input.bestStreak,
            accuracyPct,
            completedAt: nowIso,
          },
          ...state.runHistory,
        ].slice(0, MAX_RUN_HISTORY)
      : state.runHistory;

  const baseState: PlayerState = {
    ...state,
    wordMastery: nextMastery,
    runHistory: nextHistory,
  };

  if (input.caughtSpeciesIds && input.caughtSpeciesIds.length > 0) {
    const { merged } = mergeCaughtFishIds(baseState.caughtFishIds, input.caughtSpeciesIds);
    return merged.length > 0 ? { ...baseState, caughtFishIds: merged } : baseState;
  }
  return baseState;
}

/**
 * Pure completion reducer for Logic & Spatial Lab modules:
 * awards capped Tokens, appends `logic-<moduleId>` to runHistory, and stamps Adventure Map on pass (>= 60%).
 */
export function applyLogicModuleCompletion(
  state: PlayerState,
  moduleId: LogicModuleId,
  correctCount: number,
  totalQuestions: number,
  todayKey: string,
  nowIso: string = new Date().toISOString(),
): { state: PlayerState; tokensAwarded: number; remainingDailyCap: number } {
  const res = awardLogicModuleRewards(state, moduleId, correctCount, totalQuestions, todayKey);
  const logicPassed = totalQuestions > 0 && correctCount / totalQuestions >= 0.6;
  const accuracyPct = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const withHistory: PlayerState = {
    ...res.state,
    runHistory: [
      {
        id: `logic-${moduleId}-${Date.now().toString(36)}`,
        subjectId: 'math' as const,
        questSetId: `logic-${moduleId}`,
        questSetTitle: `Logic & Spatial: ${moduleId}`,
        tokensEarned: res.tokensAwarded,
        maxCombo: correctCount,
        accuracyPct,
        completedAt: nowIso,
      },
      ...res.state.runHistory,
    ].slice(0, MAX_RUN_HISTORY),
  };
  const nextState = logicPassed ? recordAdventureStamp(withHistory, todayKey, 'logic') : withHistory;
  return {
    state: nextState,
    tokensAwarded: res.tokensAwarded,
    remainingDailyCap: res.remainingDailyCap,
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
}

/**
 * Pure completion reducer for Taiwan 108 Science & Social Explore Lab units:
 * awards Tokens, writes `explore:<unitId>:<questionId>` into wordMastery,
 * appends runHistory, updates daily Chinese subject streak, and stamps Adventure Map.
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
  // Completing Stage 1 Mastery Queue guarantees all 4 sprint items are mastered (>= 50%).
  const masteredCount = Math.max(input.firstTryCorrect, Math.ceil(input.totalQuestions * 0.5));
  const res = awardExploreUnitRewards(
    state,
    input.unitId,
    masteredCount,
    input.totalQuestions,
    todayKey,
  );
  let updatedMastery = res.state.wordMastery;
  for (const outcome of input.outcomes) {
    updatedMastery = recordWordOutcome(updatedMastery, {
      word: `explore:${input.unitId}:${outcome.questionId}`,
      subjectId: 'chinese',
      tier: input.tier,
      outcome: outcome.correct ? 'clean' : 'missed',
      nowIso,
    });
  }
  const accuracyPct = Math.round(
    (input.firstTryCorrect / Math.max(1, input.totalQuestions)) * 100,
  );
  const withHistory: PlayerState = {
    ...res.state,
    wordMastery: updatedMastery,
    runHistory: [
      {
        id: `explore-${Date.now().toString(36)}`,
        subjectId: 'chinese' as const,
        questSetId: input.unitId,
        questSetTitle: `${input.domain === 'science' ? '自然' : '社會'}：${input.unitTitle}`,
        tokensEarned: res.tokensAwarded,
        maxCombo: input.firstTryCorrect,
        accuracyPct,
        completedAt: nowIso,
      },
      ...res.state.runHistory,
    ].slice(0, MAX_RUN_HISTORY),
  };
  const withDaily = recordDailySubjectCompletion(withHistory, 'chinese', todayKey);
  const stamped = recordAdventureStamp(withDaily, todayKey, 'explore');
  return {
    state: stamped,
    tokensAwarded: res.tokensAwarded,
    isFirstClear: res.isFirstClear,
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
  const withHistory: PlayerState =
    outcomes.length > 0
      ? {
          ...res.state,
          runHistory: [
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
            ...res.state.runHistory,
          ].slice(0, MAX_RUN_HISTORY),
        }
      : res.state;
  const nextState = res.passed ? recordAdventureStamp(withHistory, todayKey, 'warmup') : withHistory;
  return {
    state: nextState,
    tokensAwarded: res.tokensAwarded,
    healedCount: res.healedCount,
    alreadyClaimedToday: res.alreadyClaimedToday,
    passed: res.passed,
  };
}
