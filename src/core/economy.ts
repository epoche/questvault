import { STARTER_COLLECTIBLE_ID } from './packs';
import { getMasteryKey, isItemDueForReview, recordWordOutcome } from './mastery';
import { getFactHeatmapKey, recordFactAttempt } from '../subjects/math/factFluencyEngine';
import {
  getBaselineTierForSubject,
  isQuestInActiveWeeklySchedule,
} from './weeklySchedule';
import {
  BELOW_GRADE_1_MULTIPLIER,
  BELOW_GRADE_DAILY_TOKEN_CAP,
  getTodayBelowGradeTokensEarned,
  getTodayMathReplayTokensEarned,
  MATH_REPLAY_DAILY_TOKEN_CAP,
  MATH_REPLAY_MULTIPLIER,
} from './economyArcades';
import type {
  CustomSpellingSetRecord,
  DifficultyTier,
  PlayerState,
  SubjectId,
} from './types';

export * from './economyPacks';
export * from './economyRoom';
export * from './economyArcades';

export const STARTER_TOKENS = 25;
export const PLACEMENT_BONUS_TOKENS = 50;
export const CHAPTER_SERIES_CHEST_BONUS = 40;
export const EN_CHAPTER_SERIES_CHEST_BONUS = 40;
export const DAILY_TRI_SUBJECT_BONUS = 30;
export const DAILY_MIXED_WARMUP_BONUS = 25;
export const CLINIC_DAILY_TOKEN_CAP = 30;
export const STATIC_REVIEW_MULTIPLIER = 0.5;
export const MATH_FULL_REWARD_RUNS_PER_DAY = 2;
export const MATH_DIMINISHED_MULTIPLIER = 0.3;
export const STRETCH_GRADE_MULTIPLIER = 1.2;
const MAX_COMBO_BONUS = 5;

export function createInitialPlayerState(displayName = 'Player'): PlayerState {
  return {
    version: 1,
    displayName: displayName.trim() || 'Player',
    tokens: STARTER_TOKENS,
    starDust: 0,
    activeSubjectId: 'english',
    activeTier: 2,
    subjectTiers: { english: 2, math: 2, chinese: 2 },
    placementCompleted: false,
    subjectPlacementCompleted: { english: false, math: false, chinese: false },
    equippedCollectibleId: STARTER_COLLECTIBLE_ID,
    vault: {
      [STARTER_COLLECTIBLE_ID]: 1,
    },
    shinyVault: {},
    favoriteCollectibleIds: [STARTER_COLLECTIBLE_ID],
    wordMastery: {},
    completedQuestSetIds: [],
    runHistory: [],
    writingLog: [],
    customWordSets: [],
    subjectBossRematchDate: {},
    streakDays: 0,
    blitzHighScores: {},
    showZhuyin: true,
    muted: false,
  };
}

export function calculateQuestionTokens(baseTokens: number, comboCount: number): number {
  const safeBase = Math.max(1, Math.floor(baseTokens));
  const bonus = Math.min(MAX_COMBO_BONUS, Math.max(0, Math.floor(comboCount)));
  return safeBase + bonus;
}

export function calculateForgeChestTokens(passedChecks: number, totalChecks: number): number {
  if (totalChecks <= 0 || passedChecks <= 0) return 0;
  if (passedChecks >= totalChecks) return 25;
  const ratio = passedChecks / totalChecks;
  if (ratio >= 0.75) return 15;
  return 8;
}

function getPreviousDateKey(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return '';
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  dt.setDate(dt.getDate() - 1);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function recordDailySubjectCompletion(
  state: PlayerState,
  subjectId: 'english' | 'math' | 'chinese',
  todayKey: string,
): PlayerState {
  const prevDaily = state.dailyQuest?.dateKey === todayKey
    ? state.dailyQuest
    : { dateKey: todayKey, completedSubjects: [], rewardClaimed: false };

  const completedSubjects = prevDaily.completedSubjects.includes(subjectId)
    ? prevDaily.completedSubjects
    : [...prevDaily.completedSubjects, subjectId];

  let nextStreak = state.streakDays ?? 0;
  if (state.lastActiveDate !== todayKey) {
    const yesterday = getPreviousDateKey(todayKey);
    nextStreak = state.lastActiveDate === yesterday ? nextStreak + 1 : 1;
  }

  return {
    ...state,
    dailyQuest: {
      ...prevDaily,
      completedSubjects,
    },
    streakDays: nextStreak,
    lastActiveDate: todayKey,
  };
}

export function claimDailyTriSubjectReward(
  state: PlayerState,
  todayKey: string,
): { ok: true; state: PlayerState; bonusTokens: number } | { ok: false; reason: 'incomplete' | 'already_claimed' } {
  const daily = state.dailyQuest;
  if (!daily || daily.dateKey !== todayKey) {
    return { ok: false, reason: 'incomplete' };
  }
  if (daily.rewardClaimed) {
    return { ok: false, reason: 'already_claimed' };
  }
  const hasAllThree =
    daily.completedSubjects.includes('english') &&
    daily.completedSubjects.includes('math') &&
    daily.completedSubjects.includes('chinese');
  if (!hasAllThree) {
    return { ok: false, reason: 'incomplete' };
  }

  const streakBonus = Math.min(15, Math.max(0, ((state.streakDays ?? 1) - 1) * 3));
  const bonusTokens = DAILY_TRI_SUBJECT_BONUS + streakBonus;

  return {
    ok: true,
    bonusTokens,
    state: {
      ...state,
      tokens: state.tokens + bonusTokens,
      dailyQuest: {
        ...daily,
        rewardClaimed: true,
      },
    },
  };
}

export function saveCustomSpellingSet(
  state: PlayerState,
  record: CustomSpellingSetRecord,
): PlayerState {
  const prev = state.customSpellingSets ?? [];
  const filtered = prev.filter((item) => item.id !== record.id);
  return {
    ...state,
    customSpellingSets: [record, ...filtered].slice(0, 24),
  };
}

export function deleteCustomSpellingSet(state: PlayerState, setId: string): PlayerState {
  const prev = state.customSpellingSets ?? [];
  return {
    ...state,
    customSpellingSets: prev.filter((item) => item.id !== setId),
  };
}

export interface MixedWarmupOutcomeInput {
  correct: boolean;
  masteryRef?:
    | { kind: 'word'; word: string; subjectId: SubjectId; tier: DifficultyTier }
    | { kind: 'math-fact'; a: number; b: number; op?: 'multiplication' | 'division' }
    | { kind: 'weekly-event'; questId: string };
}

export function getTodayClinicTokensEarned(state: PlayerState, todayKey: string): number {
  return state.clinicDailyTokens?.dateKey === todayKey ? state.clinicDailyTokens.earned : 0;
}

export function awardMixedWarmupCompletion(
  state: PlayerState,
  mode: 'daily-warmup' | 'mistake-clinic',
  outcomes: readonly MixedWarmupOutcomeInput[],
  todayKey: string,
  nowIso: string = new Date().toISOString(),
): {
  state: PlayerState;
  tokensAwarded: number;
  healedCount: number;
  alreadyClaimedToday: boolean;
  passed: boolean;
} {
  const safeTotal = Math.max(1, outcomes.length);
  const correctCount = outcomes.filter((o) => o.correct).length;

  // Apply mastery healing / SRS updates for every linked word, math fact, or weekly mistake event
  let nextWordMastery = state.wordMastery;
  let nextMathFacts = state.mathFactMastery;
  let nextWeeklyEvents = state.weeklyMistakeEvents;
  let healedCount = 0;

  for (const out of outcomes) {
    if (!out.masteryRef) continue;
    if (out.masteryRef.kind === 'word') {
      nextWordMastery = recordWordOutcome(nextWordMastery, {
        word: out.masteryRef.word,
        subjectId: out.masteryRef.subjectId,
        tier: out.masteryRef.tier,
        outcome: out.correct ? 'clean' : 'missed',
        nowIso,
      });
      if (out.correct) {
        healedCount += 1;
        if (nextWeeklyEvents && nextWeeklyEvents.length > 0) {
          const targetWord = out.masteryRef.word;
          const filtered = nextWeeklyEvents.filter(
            (ev) => (ev.sourceQuestId || '').trim() !== targetWord && (ev.itemKey || '').trim() !== targetWord,
          );
          if (filtered.length !== nextWeeklyEvents.length) {
            nextWeeklyEvents = filtered;
          }
        }
      }
    } else if (out.masteryRef.kind === 'math-fact') {
      const key = getFactHeatmapKey(out.masteryRef.a, out.masteryRef.b, out.masteryRef.op);
      nextMathFacts = recordFactAttempt(nextMathFacts, key, out.correct, out.correct ? 2600 : 5000);
      if (out.correct) healedCount += 1;
    } else if (out.masteryRef.kind === 'weekly-event') {
      if (out.correct) {
        healedCount += 1;
        if (nextWeeklyEvents && nextWeeklyEvents.length > 0) {
          const targetQuest = out.masteryRef.questId;
          nextWeeklyEvents = nextWeeklyEvents.filter(
            (ev) => (ev.sourceQuestId || ev.itemKey || '').trim() !== targetQuest,
          );
        }
      }
    }
  }

  const passed =
    mode === 'mistake-clinic'
      ? healedCount > 0
      : outcomes.length > 0 && correctCount / safeTotal >= 0.6;

  // Update streak cleanly when completing a daily warmup pass or healing at least 1 mistake
  let nextStreak = state.streakDays ?? 0;
  let nextLastActive = state.lastActiveDate;
  if (passed && state.lastActiveDate !== todayKey) {
    const yesterday = getPreviousDateKey(todayKey);
    nextStreak = state.lastActiveDate === yesterday ? nextStreak + 1 : 1;
    nextLastActive = todayKey;
  }

  if (mode === 'daily-warmup') {
    const alreadyClaimedToday = state.dailyMixedWarmupDate === todayKey;
    const tokensAwarded = passed && !alreadyClaimedToday ? DAILY_MIXED_WARMUP_BONUS : 0;
    return {
      tokensAwarded,
      healedCount,
      alreadyClaimedToday,
      passed,
      state: {
        ...state,
        tokens: state.tokens + tokensAwarded,
        wordMastery: nextWordMastery,
        mathFactMastery: nextMathFacts,
        ...(nextWeeklyEvents !== state.weeklyMistakeEvents ? { weeklyMistakeEvents: nextWeeklyEvents } : {}),
        streakDays: nextStreak,
        lastActiveDate: nextLastActive,
        ...(passed ? { dailyMixedWarmupDate: todayKey } : {}),
      },
    };
  }

  // Mistake Clinic: +3 Tokens per healed mistake, capped at CLINIC_DAILY_TOKEN_CAP/day
  const prevClinicEarned = getTodayClinicTokensEarned(state, todayKey);
  const remainingClinicCap = Math.max(0, CLINIC_DAILY_TOKEN_CAP - prevClinicEarned);
  const rawClinicTokens = healedCount * 3;
  const tokensAwarded = Math.min(remainingClinicCap, rawClinicTokens);

  return {
    tokensAwarded,
    healedCount,
    alreadyClaimedToday: remainingClinicCap === 0 && rawClinicTokens > 0,
    passed,
    state: {
      ...state,
      tokens: state.tokens + tokensAwarded,
      wordMastery: nextWordMastery,
      mathFactMastery: nextMathFacts,
      ...(nextWeeklyEvents !== state.weeklyMistakeEvents ? { weeklyMistakeEvents: nextWeeklyEvents } : {}),
      streakDays: nextStreak,
      lastActiveDate: nextLastActive,
      clinicDailyTokens: {
        dateKey: todayKey,
        earned: prevClinicEarned + tokensAwarded,
      },
    },
  };
}

export function claimChapterSeriesChest(
  state: PlayerState,
  seriesId: string,
  requiredEpisodeIds: string[],
  bonusTokens = 40,
): { ok: true; state: PlayerState; bonusTokens: number } | { ok: false; reason: 'incomplete' | 'already_claimed' } {
  const claimed = state.claimedChapterSeriesIds ?? [];
  if (claimed.includes(seriesId)) {
    return { ok: false, reason: 'already_claimed' };
  }
  const completed = state.completedChapterEpisodeIds ?? [];
  const allDone =
    requiredEpisodeIds.length > 0 && requiredEpisodeIds.every((id) => completed.includes(id));
  if (!allDone) {
    return { ok: false, reason: 'incomplete' };
  }
  return {
    ok: true,
    bonusTokens,
    state: {
      ...state,
      tokens: state.tokens + bonusTokens,
      claimedChapterSeriesIds: [...claimed, seriesId],
    },
  };
}

export function claimEnglishChapterSeriesChest(
  state: PlayerState,
  seriesId: string,
  requiredEpisodeIds: string[],
  bonusTokens = 40,
):
  | { ok: true; state: PlayerState; bonusTokens: number }
  | { ok: false; reason: 'incomplete' | 'already_claimed' } {
  const claimed = state.claimedEnglishChapterSeriesIds ?? [];
  if (claimed.includes(seriesId)) {
    return { ok: false, reason: 'already_claimed' };
  }
  const completed = state.completedEnglishChapterIds ?? [];
  const allDone =
    requiredEpisodeIds.length > 0 && requiredEpisodeIds.every((id) => completed.includes(id));
  if (!allDone) {
    return { ok: false, reason: 'incomplete' };
  }
  return {
    ok: true,
    bonusTokens,
    state: {
      ...state,
      tokens: state.tokens + bonusTokens,
      claimedEnglishChapterSeriesIds: [...claimed, seriesId],
    },
  };
}

export type QuestRewardKind = 'static' | 'math';

export type QuestRewardTier =
  | 'full-new'
  | 'full-special'
  | 'full-solo-check'
  | 'full-scheduled'
  | 'full-stretch'
  | 'full-srs-due'
  | 'full-math'
  | 'review-50'
  | 'below-grade-30'
  | 'below-grade-0'
  | 'math-replay-20'
  | 'math-diminished'
  | 'practice-0';

export interface QuestRewardPolicy {
  multiplier: number;
  tier: QuestRewardTier;
  todayCount: number;
  isAlreadyCompleted: boolean;
  dueWordCount: number;
  /** Optional remaining daily cap for below-grade or mastered math replay buckets */
  maxTokensCap?: number;
  capBucket?: 'below-grade' | 'math-replay';
  badgeLabel: string;
  zhBadgeLabel: string;
}

export const CUSTOM_AND_WEEKLY_DAILY_FULL_RUNS = 2;

const EXEMPT_FULL_REWARD_IDS = new Set([
  'en-srs-review',
  'zh-srs-review',
  'math-srs-review',
  'en-tricky-rematch',
  'zh-tricky-rematch',
  'math-tricky-rematch',
]);

const CAPPED_SPECIAL_REVIEW_IDS = new Set([
  'en-weekly-parent-review',
  'zh-weekly-parent-review',
]);

export function isExemptFullRewardQuest(questSetId: string): boolean {
  return EXEMPT_FULL_REWARD_IDS.has(questSetId);
}

export function isCappedSpecialQuest(questSetId: string): boolean {
  return CAPPED_SPECIAL_REVIEW_IDS.has(questSetId) || questSetId.startsWith('custom-');
}

export function getTodayQuestClaimCount(
  state: PlayerState,
  questSetId: string,
  todayKey: string,
): number {
  const claims = state.dailyQuestClaims;
  if (!claims || claims.dateKey !== todayKey) return 0;
  return claims.counts[questSetId] ?? 0;
}

export interface QuestRewardPolicyInput {
  questSetId: string;
  /** Optional parent-level series ID for weekly schedule lookup (e.g., Chapter Series ID when playing an episode) */
  scheduleQuestSetId?: string;
  kind: QuestRewardKind;
  subjectId: SubjectId;
  todayKey: string;
  /** Optional grade tier (1=G2 .. 5=G6) of this quest for baseline grade anti-farming */
  questTier?: DifficultyTier;
  words?: string[];
  completedIds?: string[];
  nowIso?: string;
}

/**
 * Grade-scaled & schedule-aware anti-farming reward policy:
 * - SRS Warm-Up & Boss Rematch: always 100% (bounded by due items / daily rematch date).
 * - Custom Sets & Weekly Parent Review: up to 2 full-reward runs/day (3rd+ => 0% Practice Mode).
 * - Pending Solo Verification (`pendingSoloChecks`): 100% encouraging reward (bounded to todayCount < 2).
 * - Active Parent Weekly Schedule items: ALWAYS 100% until independently cleared this week (even if below baseline grade or math replay!).
 * - Grade Scaling (when `questTier` is known and not scheduled):
 *   - 2+ grades below baseline (e.g., G4 playing G2) => 0% warm-up practice.
 *   - 1 grade below baseline (e.g., G4 playing G3) => 30% warm-up capped at 25 Tokens/day shared across below-grade runs.
 *   - Above baseline on a brand-new quest => 120% Stretch Challenge bonus!
 * - Dynamic Math:
 *   - Brand-new (uncompleted) unit at/above baseline => 100% (120% stretch) up to 2 runs/day, 3rd+ => 30%.
 *   - Already-mastered math unit (non-scheduled, non-SRS) => 20% replay capped at 30 Tokens/day shared across math replays.
 * - Static quests: same-day repeat => 0%; new => 100% (120% stretch); earlier-day completed => 100% if SRS-due else 50%.
 */
export function getQuestRewardPolicy(
  state: PlayerState,
  input: QuestRewardPolicyInput,
): QuestRewardPolicy {
  const { questSetId, scheduleQuestSetId, kind, subjectId, todayKey, questTier, words, nowIso } = input;
  const todayCount = getTodayQuestClaimCount(state, questSetId, todayKey);
  const completedPool = input.completedIds ?? state.completedQuestSetIds;
  const isAlreadyCompleted = completedPool.includes(questSetId);
  const isPendingSoloCheck = Boolean(state.pendingSoloChecks?.[questSetId]);
  const refDate = nowIso && Number.isFinite(Date.parse(nowIso)) ? new Date(nowIso) : new Date();

  if (isExemptFullRewardQuest(questSetId)) {
    return {
      multiplier: 1,
      tier: 'full-special',
      todayCount,
      isAlreadyCompleted,
      dueWordCount: 0,
      badgeLabel: '100% Full Reward',
      zhBadgeLabel: '100% 全額獎勵',
    };
  }

  if (isCappedSpecialQuest(questSetId)) {
    if (todayCount < CUSTOM_AND_WEEKLY_DAILY_FULL_RUNS) {
      return {
        multiplier: 1,
        tier: 'full-special',
        todayCount,
        isAlreadyCompleted,
        dueWordCount: 0,
        badgeLabel: `100% Reward (${todayCount}/${CUSTOM_AND_WEEKLY_DAILY_FULL_RUNS} today)`,
        zhBadgeLabel: `100% 獎勵（今日 ${todayCount}/${CUSTOM_AND_WEEKLY_DAILY_FULL_RUNS}）`,
      };
    }
    return {
      multiplier: 0,
      tier: 'practice-0',
      todayCount,
      isAlreadyCompleted,
      dueWordCount: 0,
      badgeLabel: 'Daily Reward Limit · Practice (+0)',
      zhBadgeLabel: '今日已達上限 · 純練習 (+0)',
    };
  }

  // Pending Solo Verification (guided-with-parent quest awaiting independent retry):
  const soloEntry = state.pendingSoloChecks?.[questSetId];
  if (
    isPendingSoloCheck &&
    todayCount < 2 &&
    (!isAlreadyCompleted || soloEntry?.reason === 'parent-flagged')
  ) {
    return {
      multiplier: 1,
      tier: 'full-solo-check',
      todayCount,
      isAlreadyCompleted,
      dueWordCount: 0,
      badgeLabel: 'Solo Challenge · 100%',
      zhBadgeLabel: '⭐ 獨立挑戰 · 100%',
    };
  }

  // Parent Weekly Schedule privilege: always 100% until independently cleared this week
  const scheduleLookupId = scheduleQuestSetId ?? questSetId;
  const isScheduledThisWeek = isQuestInActiveWeeklySchedule(state, scheduleLookupId, refDate);
  if (isScheduledThisWeek && todayCount < 1) {
    return {
      multiplier: 1,
      tier: 'full-scheduled',
      todayCount,
      isAlreadyCompleted,
      dueWordCount: 0,
      badgeLabel: 'Scheduled · 100%',
      zhBadgeLabel: '📅 課表指定 · 100%',
    };
  }

  // Grade-scaled anti-farming guard (applies whenever questTier is provided)
  const baselineTier = getBaselineTierForSubject(state, subjectId);
  const gradeDiff = typeof questTier === 'number' ? questTier - baselineTier : 0;

  if (gradeDiff <= -2) {
    return {
      multiplier: 0,
      tier: 'below-grade-0',
      todayCount,
      isAlreadyCompleted,
      dueWordCount: 0,
      badgeLabel: 'Basic Warm-Up · Practice (+0)',
      zhBadgeLabel: '🌱 基礎熱身 · 純練習 (+0)',
    };
  }

  if (gradeDiff === -1) {
    if (kind !== 'math' && todayCount >= 1) {
      return {
        multiplier: 0,
        tier: 'practice-0',
        todayCount,
        isAlreadyCompleted,
        dueWordCount: 0,
        badgeLabel: 'Claimed Today · Practice (+0)',
        zhBadgeLabel: '今日已領獎 · 純練習 (+0)',
      };
    }
    const remainingBelow = Math.max(
      0,
      BELOW_GRADE_DAILY_TOKEN_CAP - getTodayBelowGradeTokensEarned(state, todayKey),
    );
    if (remainingBelow <= 0) {
      return {
        multiplier: 0,
        tier: 'below-grade-0',
        todayCount,
        isAlreadyCompleted,
        dueWordCount: 0,
        badgeLabel: 'Warm-Up Cap Full · Practice (+0)',
        zhBadgeLabel: '🌱 今日低年級暖身幣已滿 · 純練習 (+0)',
      };
    }
    return {
      multiplier: BELOW_GRADE_1_MULTIPLIER,
      tier: 'below-grade-30',
      todayCount,
      isAlreadyCompleted,
      dueWordCount: 0,
      maxTokensCap: remainingBelow,
      capBucket: 'below-grade',
      badgeLabel: 'Warm-Up · 30%',
      zhBadgeLabel: '🌱 低年級暖身 · 30%',
    };
  }

  if (kind === 'math') {
    if (!isAlreadyCompleted) {
      if (todayCount < MATH_FULL_REWARD_RUNS_PER_DAY) {
        if (gradeDiff > 0) {
          return {
            multiplier: STRETCH_GRADE_MULTIPLIER,
            tier: 'full-stretch',
            todayCount,
            isAlreadyCompleted: false,
            dueWordCount: 0,
            badgeLabel: 'Stretch Challenge · 120%',
            zhBadgeLabel: '🚀 跳級挑戰 · 120%',
          };
        }
        return {
          multiplier: 1,
          tier: 'full-math',
          todayCount,
          isAlreadyCompleted: false,
          dueWordCount: 0,
          badgeLabel: '100% Dynamic Math',
          zhBadgeLabel: '100% 動態出題獎勵',
        };
      }
      return {
        multiplier: MATH_DIMINISHED_MULTIPLIER,
        tier: 'math-diminished',
        todayCount,
        isAlreadyCompleted: false,
        dueWordCount: 0,
        badgeLabel: '30% Extra Practice',
        zhBadgeLabel: '今日第 3+ 次 · 30% 練習獎勵',
      };
    }

    // Already-mastered dynamic math unit: 20% replay capped by MATH_REPLAY_DAILY_TOKEN_CAP
    const remainingMathReplay = Math.max(
      0,
      MATH_REPLAY_DAILY_TOKEN_CAP - getTodayMathReplayTokensEarned(state, todayKey),
    );
    if (remainingMathReplay <= 0) {
      return {
        multiplier: 0,
        tier: 'practice-0',
        todayCount,
        isAlreadyCompleted: true,
        dueWordCount: 0,
        badgeLabel: 'Math Replay Cap · Practice (+0)',
        zhBadgeLabel: '今日數學重練已滿 · 純練習 (+0)',
      };
    }
    return {
      multiplier: MATH_REPLAY_MULTIPLIER,
      tier: 'math-replay-20',
      todayCount,
      isAlreadyCompleted: true,
      dueWordCount: 0,
      maxTokensCap: remainingMathReplay,
      capBucket: 'math-replay',
      badgeLabel: 'Mastered Replay · 20%',
      zhBadgeLabel: '🔁 已過關重練 · 20%',
    };
  }

  // Static quests: same-day repeat => 0% pure practice
  if (todayCount >= 1) {
    return {
      multiplier: 0,
      tier: 'practice-0',
      todayCount,
      isAlreadyCompleted,
      dueWordCount: 0,
      badgeLabel: 'Claimed Today · Practice (+0)',
      zhBadgeLabel: '今日已領獎 · 純練習 (+0)',
    };
  }

  if (!isAlreadyCompleted) {
    if (gradeDiff > 0) {
      return {
        multiplier: STRETCH_GRADE_MULTIPLIER,
        tier: 'full-stretch',
        todayCount,
        isAlreadyCompleted: false,
        dueWordCount: 0,
        badgeLabel: 'Stretch Challenge · 120%',
        zhBadgeLabel: '🚀 跳級挑戰 · 120%',
      };
    }
    return {
      multiplier: 1,
      tier: 'full-new',
      todayCount,
      isAlreadyCompleted: false,
      dueWordCount: 0,
      badgeLabel: '100% New Quest',
      zhBadgeLabel: '100% 新關卡首次過關',
    };
  }

  // Completed previously on an earlier day: reward 100% if SRS review is due!
  let dueWordCount = 0;
  if (words && words.length > 0) {
    const checkIso = nowIso ?? new Date().toISOString();
    for (const w of words) {
      const rec = state.wordMastery[getMasteryKey(w, subjectId)];
      if (rec && isItemDueForReview(rec, checkIso)) {
        dueWordCount += 1;
      }
    }
  }

  if (dueWordCount > 0) {
    return {
      multiplier: 1,
      tier: 'full-srs-due',
      todayCount,
      isAlreadyCompleted: true,
      dueWordCount,
      badgeLabel: 'SRS Review Due · 100%',
      zhBadgeLabel: '遺忘曲線到期複習 · 100%',
    };
  }

  return {
    multiplier: STATIC_REVIEW_MULTIPLIER,
    tier: 'review-50',
    todayCount,
    isAlreadyCompleted: true,
    dueWordCount: 0,
    badgeLabel: 'Review Mode · 50%',
    zhBadgeLabel: '複習模式 · 50% 代幣',
  };
}

export function applyQuestRewardMultiplier(
  rawTokens: number,
  multiplier: number,
  maxTokensCap?: number,
): number {
  if (!Number.isFinite(rawTokens) || !Number.isFinite(multiplier)) return 0;
  if (rawTokens <= 0 || multiplier <= 0) return 0;
  const scaled =
    multiplier === 1 ? Math.round(rawTokens) : Math.max(1, Math.round(rawTokens * multiplier));
  if (typeof maxTokensCap === 'number' && Number.isFinite(maxTokensCap)) {
    return Math.max(0, Math.min(Math.floor(maxTokensCap), scaled));
  }
  return scaled;
}

export function recordDailyQuestClaim(
  state: PlayerState,
  questSetId: string,
  todayKey: string,
): PlayerState {
  const prevCounts =
    state.dailyQuestClaims?.dateKey === todayKey ? state.dailyQuestClaims.counts : {};
  return {
    ...state,
    dailyQuestClaims: {
      dateKey: todayKey,
      counts: {
        ...prevCounts,
        [questSetId]: (prevCounts[questSetId] ?? 0) + 1,
      },
    },
  };
}
