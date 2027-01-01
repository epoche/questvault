import { BUILTIN_CHAPTER_SERIES } from '../subjects/chinese/chapterStories';
import { BUILTIN_CHINESE_RHETORIC_SETS } from '../subjects/chinese/chineseRhetoricSets';
import { BUILTIN_LOOK_ALIKE_SETS } from '../subjects/chinese/lookAlikeSets';
import { BUILTIN_MEASURE_IDIOM_SETS } from '../subjects/chinese/measureIdiomSets';
import { BUILTIN_RADICAL_FAMILIES } from '../subjects/chinese/radicalFamilies';
import { CHINESE_READING_QUESTS } from '../subjects/chinese/readingQuests';
import { BUILTIN_SENTENCE_PATTERN_SETS } from '../subjects/chinese/sentencePatternSets';
import { BUILTIN_SHORT_ESSAY_PROMPTS } from '../subjects/chinese/shortEssayPrompts';
import { BUILTIN_TYPO_PUNCTUATION_SETS } from '../subjects/chinese/typoPunctuationSets';
import { BUILTIN_CHINESE_SETS } from '../subjects/chinese/wordSets';
import { BUILTIN_ENGLISH_CHAPTER_SERIES } from '../subjects/english/englishChapterStories';
import { BUILTIN_FIGURATIVE_SETS } from '../subjects/english/figurativeSets';
import { ENGLISH_GRAMMAR_SETS } from '../subjects/english/grammarSets';
import { ENGLISH_READING_QUESTS } from '../subjects/english/readingQuests';
import { ENGLISH_ROOT_FAMILIES } from '../subjects/english/rootFamilies';
import { ENGLISH_SPELLING_SETS } from '../subjects/english/spellingSets';
import { BUILTIN_WORD_SETS } from '../subjects/english/wordSets';
import { EXPLORE_UNIT_META_LIST } from '../subjects/explore/exploreTypes';
import { ALL_LOGIC_MODULES } from '../subjects/logic/logicTypes';
import { BAR_MODEL_UNITS } from '../subjects/math/barModelEngine';
import { CLOCK_MEASURE_UNITS } from '../subjects/math/clockMeasureEngine';
import { BUILTIN_MATH_SETS } from '../subjects/math/questSets';
import { getWeakSpotRadar } from './analytics';
import { getLocalDateKey } from './date';
import {
  computeReturnTaiwanProgress,
  EXTERNAL_GRADE_LABELS,
  getPendingVoiceReviewLessons,
} from './externalCourses';
import { resetWordsToDue } from './mastery';
import { isBackupOverdue } from './playerHelpers';
import {
  addSoloCheckToPlayer,
  isSoloCheckableSubjectQuest,
  listPendingSoloChecks,
  removeSoloCheckFromPlayer,
} from './soloCheck';
import type { DifficultyTier, PlayerState, SubjectId } from './types';

export type AnyCompletionListField =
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
  | 'completedChapterEpisodeIds'
  | 'completedExploreUnitIds'
  | 'completedLogicModuleIds';

export interface QuestCatalogLookupMeta {
  questSetId: string;
  /** The exact ID stored inside completionField (e.g. logic moduleId without 'logic-' prefix) */
  completionId: string;
  completionField?: AnyCompletionListField;
  subjectId: SubjectId;
  tier?: DifficultyTier;
  title?: string;
  words?: string[];
}

/**
 * Resolves live catalog metadata for any questSetId (used lazily inside Parent Corner / actions
 * so HomeView entry bundle never imports heavy subject catalogs eagerly).
 */
export function resolveQuestCatalogMeta(
  questSetId: string,
  fallbackSubject: SubjectId = 'english',
): QuestCatalogLookupMeta {
  const enWord = BUILTIN_WORD_SETS.find((s) => s.id === questSetId);
  if (enWord) {
    return {
      questSetId,
      completionId: enWord.id,
      completionField: 'completedQuestSetIds',
      subjectId: 'english',
      tier: enWord.tier,
      title: enWord.title,
      words: enWord.words.map((w) => w.word),
    };
  }
  const enRead = ENGLISH_READING_QUESTS.find((s) => s.id === questSetId);
  if (enRead) {
    return {
      questSetId,
      completionId: enRead.id,
      completionField: 'completedQuestSetIds',
      subjectId: 'english',
      tier: enRead.tier,
      title: enRead.title,
    };
  }
  const enRoot = ENGLISH_ROOT_FAMILIES.find((f) => f.id === questSetId);
  if (enRoot) {
    return {
      questSetId,
      completionId: enRoot.id,
      completionField: 'completedEnglishRootIds',
      subjectId: 'english',
      tier: enRoot.tier,
      title: enRoot.title,
      words: enRoot.items.map((m) => m.word),
    };
  }
  const enGram = ENGLISH_GRAMMAR_SETS.find((g) => g.id === questSetId);
  if (enGram) {
    return {
      questSetId,
      completionId: enGram.id,
      completionField: 'completedGrammarIds',
      subjectId: 'english',
      tier: enGram.tier,
      title: enGram.title,
    };
  }
  const enSpell = ENGLISH_SPELLING_SETS.find((s) => s.id === questSetId);
  if (enSpell) {
    return {
      questSetId,
      completionId: enSpell.id,
      completionField: 'completedSpellingIds',
      subjectId: 'english',
      tier: enSpell.tier,
      title: enSpell.title,
      words: enSpell.items.map((i) => i.word),
    };
  }
  const enFig = BUILTIN_FIGURATIVE_SETS.find((f) => f.id === questSetId);
  if (enFig) {
    return {
      questSetId,
      completionId: enFig.id,
      completionField: 'completedFigurativeIds',
      subjectId: 'english',
      tier: enFig.tier,
      title: enFig.title,
    };
  }
  for (const series of BUILTIN_ENGLISH_CHAPTER_SERIES) {
    const ep = series.episodes.find((e) => e.id === questSetId);
    if (ep) {
      return {
        questSetId,
        completionId: ep.id,
        completionField: 'completedEnglishChapterIds',
        subjectId: 'english',
        tier: series.tier,
        title: ep.title,
      };
    }
  }

  const mathCore = BUILTIN_MATH_SETS.find((m) => m.id === questSetId);
  if (mathCore) {
    return {
      questSetId,
      completionId: mathCore.id,
      completionField: 'completedQuestSetIds',
      subjectId: 'math',
      tier: mathCore.tier,
      title: mathCore.title,
      words: mathCore.items.map((it) => it.skillLabel),
    };
  }
  const barUnit = BAR_MODEL_UNITS.find((u) => u.id === questSetId);
  if (barUnit) {
    return {
      questSetId,
      completionId: barUnit.id,
      completionField: 'completedBarModelIds',
      subjectId: 'math',
      tier: barUnit.tier,
      title: barUnit.title,
    };
  }
  const clockUnit = CLOCK_MEASURE_UNITS.find((u) => u.id === questSetId);
  if (clockUnit) {
    return {
      questSetId,
      completionId: clockUnit.id,
      completionField: 'completedClockMeasureIds',
      subjectId: 'math',
      tier: clockUnit.tier,
      title: clockUnit.zhTitle,
    };
  }
  const logicRawId = questSetId.startsWith('logic-') ? questSetId.slice(6) : questSetId;
  const logicMod = ALL_LOGIC_MODULES.find((m) => m.id === logicRawId);
  if (logicMod) {
    return {
      questSetId: `logic-${logicMod.id}`,
      completionId: logicMod.id,
      completionField: 'completedLogicModuleIds',
      subjectId: 'math',
      tier: 3,
      title: `邏輯與空間：${logicMod.zhTitle}`,
    };
  }

  const zhWord = BUILTIN_CHINESE_SETS.find((s) => s.id === questSetId);
  if (zhWord) {
    return {
      questSetId,
      completionId: zhWord.id,
      completionField: 'completedQuestSetIds',
      subjectId: 'chinese',
      tier: zhWord.tier,
      title: zhWord.title,
      words: zhWord.words.map((w) => w.word),
    };
  }
  const zhRead = CHINESE_READING_QUESTS.find((r) => r.id === questSetId);
  if (zhRead) {
    return {
      questSetId,
      completionId: zhRead.id,
      completionField: 'completedQuestSetIds',
      subjectId: 'chinese',
      tier: zhRead.tier,
      title: zhRead.title,
    };
  }
  const zhRad = BUILTIN_RADICAL_FAMILIES.find((r) => r.id === questSetId);
  if (zhRad) {
    return {
      questSetId,
      completionId: zhRad.id,
      completionField: 'completedRadicalIds',
      subjectId: 'chinese',
      tier: zhRad.tier,
      title: zhRad.title,
      words: zhRad.items.map((m) => m.char),
    };
  }
  const zhMeasure = BUILTIN_MEASURE_IDIOM_SETS.find((s) => s.id === questSetId);
  if (zhMeasure) {
    return {
      questSetId,
      completionId: zhMeasure.id,
      completionField: 'completedMeasureIds',
      subjectId: 'chinese',
      tier: zhMeasure.tier,
      title: zhMeasure.title,
      words: zhMeasure.questions.map((q) => q.targetAnswer),
    };
  }
  const zhPattern = BUILTIN_SENTENCE_PATTERN_SETS.find((s) => s.id === questSetId);
  if (zhPattern) {
    return {
      questSetId,
      completionId: zhPattern.id,
      completionField: 'completedSentencePatternIds',
      subjectId: 'chinese',
      tier: zhPattern.tier,
      title: zhPattern.title,
    };
  }
  const zhLookAlike = BUILTIN_LOOK_ALIKE_SETS.find((s) => s.id === questSetId);
  if (zhLookAlike) {
    return {
      questSetId,
      completionId: zhLookAlike.id,
      completionField: 'completedLookAlikeIds',
      subjectId: 'chinese',
      tier: zhLookAlike.tier,
      title: zhLookAlike.title,
      words: zhLookAlike.questions.map((q) => q.targetChar),
    };
  }
  const zhTypo = BUILTIN_TYPO_PUNCTUATION_SETS.find((s) => s.id === questSetId);
  if (zhTypo) {
    return {
      questSetId,
      completionId: zhTypo.id,
      completionField: 'completedTypoPunctuationIds',
      subjectId: 'chinese',
      tier: zhTypo.tier,
      title: zhTypo.title,
      words: zhTypo.items.map((it) => it.focusWord),
    };
  }
  const zhRhetoric = BUILTIN_CHINESE_RHETORIC_SETS.find((s) => s.id === questSetId);
  if (zhRhetoric) {
    return {
      questSetId,
      completionId: zhRhetoric.id,
      completionField: 'completedChineseRhetoricIds',
      subjectId: 'chinese',
      tier: zhRhetoric.tier,
      title: zhRhetoric.title,
      words: zhRhetoric.items.map((it) => it.focusKey),
    };
  }
  const zhEssay = BUILTIN_SHORT_ESSAY_PROMPTS.find((p) => p.id === questSetId);
  if (zhEssay) {
    return {
      questSetId,
      completionId: zhEssay.id,
      completionField: 'completedShortEssayIds',
      subjectId: 'chinese',
      tier: zhEssay.tier,
      title: zhEssay.title,
    };
  }
  for (const series of BUILTIN_CHAPTER_SERIES) {
    const ep = series.episodes.find((e) => e.id === questSetId);
    if (ep) {
      return {
        questSetId,
        completionId: ep.id,
        completionField: 'completedChapterEpisodeIds',
        subjectId: 'chinese',
        tier: series.tier,
        title: ep.title,
      };
    }
  }
  const exploreUnit = EXPLORE_UNIT_META_LIST.find((u) => u.id === questSetId);
  if (exploreUnit) {
    return {
      questSetId,
      completionId: exploreUnit.id,
      completionField: 'completedExploreUnitIds',
      subjectId: 'chinese',
      tier: exploreUnit.tier,
      title: `${exploreUnit.domain === 'science' ? '自然' : '社會'}：${exploreUnit.title}`,
    };
  }

  return {
    questSetId,
    completionId: questSetId,
    subjectId: fallbackSubject,
  };
}

/**
 * Retroactively toggles a runHistory entry between Guided (parent-assisted) and Independent (solo):
 * - NEVER deducts earned tokens or streak days.
 * - Marking as guided adds the quest to `pendingSoloChecks`, removes it from `completed*Ids`,
 *   and resets SRS for words in that quest so it surfaces for independent re-verification.
 * - Unmarking restores `completed*Ids` and removes `pendingSoloChecks` if no newer guided run remains.
 */
export function toggleRunGuidedStatus(
  state: PlayerState,
  runId: string,
  nowIso: string = new Date().toISOString(),
): PlayerState {
  const idx = state.runHistory.findIndex((r) => r.id === runId);
  if (idx < 0) return state;

  const targetRun = state.runHistory[idx];
  const nextAssisted = !Boolean(targetRun.assisted);

  const nextRunHistory = state.runHistory.map((r, i) => {
    if (i !== idx) return r;
    if (nextAssisted) {
      return { ...r, assisted: true };
    }
    const copy = { ...r };
    delete copy.assisted;
    return copy;
  });

  const meta = resolveQuestCatalogMeta(targetRun.questSetId, targetRun.subjectId);
  let nextState: PlayerState = {
    ...state,
    runHistory: nextRunHistory,
  };

  const questRuns = nextRunHistory.filter((r) => r.questSetId === targetRun.questSetId);
  const targetIdxInQuest = questRuns.findIndex((r) => r.id === runId);
  const latestForQuest = questRuns[0];
  const isPassingSoloRun = (r: (typeof questRuns)[number]) =>
    !r.assisted && (meta.completionField !== 'completedLogicModuleIds' || r.accuracyPct >= 60);
  const hasNewerPassingSolo =
    targetIdxInQuest > 0 && questRuns.slice(0, targetIdxInQuest).some(isPassingSoloRun);

  if (nextAssisted) {
    // Only revoke completion / reset SRS / queue solo-check when there is no newer passing solo run.
    // Older runs can still be marked assisted for accurate analytics without clobbering a later independent clear.
    if (!hasNewerPassingSolo) {
      // 1. Remove from completed*Ids so Home cards & focus planner no longer treat it as solo-mastered
      if (meta.completionField) {
        const existingList = nextState[meta.completionField] ?? [];
        if (existingList.includes(meta.completionId)) {
          nextState = {
            ...nextState,
            [meta.completionField]: existingList.filter((id) => id !== meta.completionId),
          };
        }
      }
      // 2. Reset SRS for known words in this quest (plus any explore:<unitId>:* keys)
      const wordsToReset = [...(meta.words ?? [])];
      if (meta.completionField === 'completedExploreUnitIds') {
        const prefix = `explore:${meta.completionId}:`;
        for (const rec of Object.values(nextState.wordMastery)) {
          if (rec.word.startsWith(prefix)) {
            wordsToReset.push(rec.word);
          }
        }
      }
      if (wordsToReset.length > 0) {
        nextState = {
          ...nextState,
          wordMastery: resetWordsToDue(nextState.wordMastery, wordsToReset, meta.subjectId, nowIso),
        };
      }
      // 3. Queue into pendingSoloChecks (if it's a checkable learning quest)
      if (isSoloCheckableSubjectQuest(targetRun.questSetId, targetRun.subjectId)) {
        nextState = addSoloCheckToPlayer(nextState, {
          questSetId: meta.questSetId,
          subjectId: meta.subjectId,
          title: targetRun.questSetTitle || meta.title || meta.questSetId,
          ...(targetRun.tier ?? meta.tier ? { tier: targetRun.tier ?? meta.tier } : {}),
          addedAt: nowIso,
          reason: 'parent-flagged',
          ...(wordsToReset.length > 0 ? { words: wordsToReset } : {}),
        });
      }
    }
  } else {
    // Unmarked back to solo: clear solo-check only when the latest run is no longer guided,
    // and only restore completed*Ids if at least one passing solo run exists (respecting Logic >=60% threshold).
    const stillGuided = Boolean(latestForQuest?.assisted);
    if (!stillGuided) {
      nextState = removeSoloCheckFromPlayer(nextState, meta.questSetId);
      if (meta.completionField && questRuns.some(isPassingSoloRun)) {
        const existingList = nextState[meta.completionField] ?? [];
        if (!existingList.includes(meta.completionId)) {
          nextState = {
            ...nextState,
            [meta.completionField]: [...existingList, meta.completionId],
          };
        }
      }
    }
  }

  return nextState;
}

export interface GradeDistributionRow {
  tier: DifficultyTier;
  gradeLabel: string;
  zhLabel: string;
  runs: number;
  pct: number;
}

export interface WeeklyGradeDistribution {
  windowDays: number;
  totalTaggedRuns: number;
  rows: GradeDistributionRow[];
  targetGrade: number;
  belowTargetRuns: number;
  belowTargetPct: number;
  mostlyBelowTarget: boolean;
}

/**
 * Computes G2–G5 grade distribution across recent runs (resolving legacy runs without `.tier`
 * via live catalog lookup so historical data is immediately insightful).
 */
export function computeWeeklyGradeDistribution(
  player: PlayerState,
  nowIso: string = new Date().toISOString(),
  windowDays = 7,
): WeeklyGradeDistribution {
  const nowMs = Date.parse(nowIso);
  const cutoffMs = Number.isFinite(nowMs) ? nowMs - windowDays * 24 * 60 * 60 * 1000 : 0;

  const counts: Record<DifficultyTier, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let totalTaggedRuns = 0;
  let belowTargetRuns = 0;

  const targetTierBySubject: Record<SubjectId, DifficultyTier> = {
    english: player.subjectTiers?.english ?? player.activeTier ?? 3,
    math: player.subjectTiers?.math ?? player.activeTier ?? 3,
    chinese: player.subjectTiers?.chinese ?? player.activeTier ?? 3,
  };

  for (const run of player.runHistory) {
    const ts = Date.parse(run.completedAt);
    if (!Number.isFinite(ts) || ts < cutoffMs || ts > nowMs + 60_000) continue;
    const tier = run.tier ?? resolveQuestCatalogMeta(run.questSetId, run.subjectId).tier;
    if (!tier) continue;
    counts[tier] += 1;
    totalTaggedRuns += 1;
    if (tier < targetTierBySubject[run.subjectId]) {
      belowTargetRuns += 1;
    }
  }

  const metaLabels: Record<DifficultyTier, { gradeLabel: string; zhLabel: string }> = {
    1: { gradeLabel: 'G2', zhLabel: '小二' },
    2: { gradeLabel: 'G3', zhLabel: '小三' },
    3: { gradeLabel: 'G4', zhLabel: '小四' },
    4: { gradeLabel: 'G5', zhLabel: '小五' },
    5: { gradeLabel: 'G6', zhLabel: '小六' },
  };

  const rows: GradeDistributionRow[] = ([1, 2, 3, 4, 5] as const).map((tier) => ({
    tier,
    gradeLabel: metaLabels[tier].gradeLabel,
    zhLabel: metaLabels[tier].zhLabel,
    runs: counts[tier],
    pct: totalTaggedRuns > 0 ? Math.round((counts[tier] / totalTaggedRuns) * 100) : 0,
  }));

  const avgTargetTier = Math.round(
    (targetTierBySubject.english + targetTierBySubject.math + targetTierBySubject.chinese) / 3,
  );
  const belowTargetPct =
    totalTaggedRuns > 0 ? Math.round((belowTargetRuns / totalTaggedRuns) * 100) : 0;
  const mostlyBelowTarget = totalTaggedRuns >= 4 && belowTargetPct >= 60;

  return {
    windowDays,
    totalTaggedRuns,
    rows,
    targetGrade: avgTargetTier + 1,
    belowTargetRuns,
    belowTargetPct,
    mostlyBelowTarget,
  };
}

export interface ParentActionAlert {
  id: string;
  tone: 'amber' | 'rose' | 'blue' | 'emerald';
  emoji: string;
  title: string;
  detail: string;
  actionTab: 'activity' | 'onestudy' | 'planner' | 'settings';
  actionLabel: string;
}

/**
 * Generates up to 4 high-signal actionable alerts for Parent Corner's Overview tab.
 */
export function buildParentActionAlerts(
  player: PlayerState,
  nowIso: string = new Date().toISOString(),
): ParentActionAlert[] {
  const alerts: ParentActionAlert[] = [];

  if (player.returnTaiwanTargetDate) {
    const parsedNow = Date.parse(nowIso);
    const todayKey = getLocalDateKey(new Date(Number.isFinite(parsedNow) ? parsedNow : Date.now()));
    const rt = computeReturnTaiwanProgress(player, todayKey);
    if (rt.remainingLessons > 0 && rt.effectiveStudyWeeks !== null) {
      const behindSubjects = rt.bySubject.filter((s) => s.status === 'behind');
      const perSubjSummary = rt.bySubject
        .filter((s) => s.remainingLessons > 0 && s.requiredLessonsPerWeek !== null)
        .slice(0, 4)
        .map((s) => `${s.labelZh} ${s.recommendedWeeklySlot} 堂`)
        .join('、');
      if (rt.paceStatus === 'behind') {
        const lagText =
          rt.weeksAheadOrBehind !== null && rt.weeksAheadOrBehind < 0
            ? `目前排課速度約落後 ${Math.abs(Math.round(rt.weeksAheadOrBehind))} 週`
            : '進度落後於返台基準線';
        const scopeLabel =
          rt.blueprint.mode === 'imported-only'
            ? '僅計目前已匯入清單'
            : `含規劃至${EXTERNAL_GRADE_LABELS[rt.blueprint.endGrade]}`;
        alerts.push({
          id: 'return-taiwan-behind',
          tone: 'rose',
          emoji: '🚨',
          title: `返台倒數警示：有效排課剩 ${rt.effectiveStudyWeeks} 週，${lagText}`,
          detail: `剩餘 ${rt.remainingLessons} 堂（${scopeLabel}），建議每週共排 ${rt.totalRecommendedWeeklySlots} 堂（${perSubjSummary}）${
            behindSubjects.length > 0
              ? `；優先補強：${behindSubjects.map((s) => s.labelZh).join('、')}`
              : ''
          }。`,
          actionTab: 'onestudy',
          actionLabel: '調整返台排課節奏',
        });
      } else if (rt.paceStatus === 'on-track' || rt.paceStatus === 'ahead') {
        alerts.push({
          id: 'return-taiwan-pace',
          tone: rt.paceStatus === 'ahead' ? 'emerald' : 'blue',
          emoji: rt.paceStatus === 'ahead' ? '🚀' : '🎯',
          title: `返台目標進度 ${rt.overallPct}%（有效排課剩 ${rt.effectiveStudyWeeks} 週，${
            rt.paceStatus === 'ahead' ? '進度超前' : '符合節奏'
          }）`,
          detail: `扣除假期與返台前 ${rt.bufferMeta.preMoveBufferWeeks} 週緩衝後，建議每週排約 ${rt.totalRecommendedWeeklySlots} 堂（${perSubjSummary}）。`,
          actionTab: 'onestudy',
          actionLabel: '查看返台總控台',
        });
      }
    }
  }

  const pendingVoices = getPendingVoiceReviewLessons(player);
  if (pendingVoices.length > 0) {
    alerts.push({
      id: 'external-voice-reviews',
      tone: 'blue',
      emoji: '🎙️',
      title: `有 ${pendingVoices.length} 則 OneStudy+「小老師語音」待抽聽`,
      detail: `最近回報：${pendingVoices
        .slice(0, 2)
        .map((p) => p.lesson.title)
        .join('、')}${pendingVoices.length > 2 ? ' 等' : ''}。花 30 秒聽聽孩子講解就能驗收真懂／假懂。`,
      actionTab: 'onestudy',
      actionLabel: '前往抽聽驗收',
    });
  }

  const pending = listPendingSoloChecks(player);
  if (pending.length > 0) {
    alerts.push({
      id: 'solo-checks',
      tone: 'amber',
      emoji: '🤝',
      title: `有 ${pending.length} 個關卡待孩子「獨立複驗」`,
      detail: `最近待複驗：${pending
        .slice(0, 2)
        .map((p) => p.title)
        .join('、')}${pending.length > 2 ? ' 等' : ''}。首頁已自動排上「⭐ 獨立挑戰 · 100%」。`,
      actionTab: 'activity',
      actionLabel: '查看複驗清單',
    });
  }

  const gradeDist = computeWeeklyGradeDistribution(player, nowIso);
  if (gradeDist.mostlyBelowTarget) {
    alerts.push({
      id: 'low-grade-bias',
      tone: 'blue',
      emoji: '📊',
      title: `本週有 ${gradeDist.belowTargetPct}% 關卡低於目前設定年級`,
      detail: `近 7 天有 ${gradeDist.belowTargetRuns}/${gradeDist.totalTaggedRuns} 關選了較低年級題目，可在排課頁勾選「本週重點」溫和引導。`,
      actionTab: 'planner',
      actionLabel: '調整本週重點',
    });
  }

  const weakCount = getWeakSpotRadar(player.wordMastery, undefined, 10).length;
  if (weakCount >= 3) {
    alerts.push({
      id: 'weak-spots',
      tone: 'rose',
      emoji: '🩺',
      title: `弱點雷達累積 ${weakCount} 個常錯詞彙／題目`,
      detail: '可直接點選「學習紀錄與複驗」一鍵啟動 1.5× 每週錯題複習考。',
      actionTab: 'activity',
      actionLabel: '去開錯題複習考',
    });
  }

  const nowMs = Date.parse(nowIso);
  const backup = isBackupOverdue(player, Number.isFinite(nowMs) ? nowMs : Date.now());
  if (backup.overdue) {
    alerts.push({
      id: 'backup-overdue',
      tone: 'amber',
      emoji: '💾',
      title:
        backup.daysSinceBackup === null
          ? '尚未建立本機 JSON 備份檔'
          : `已超過 ${backup.daysSinceBackup} 天未備份進度`,
      detail: '建議每週匯出一次 JSON 或產生 QV1 同步碼，避免瀏覽器清快取遺失進度。',
      actionTab: 'settings',
      actionLabel: '前往備份設定',
    });
  }

  return alerts.slice(0, 4);
}
