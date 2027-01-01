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
import { stripHanziSpoilerHint } from '../subjects/chinese/confusableDistractors';
import { BUILTIN_ENGLISH_CHAPTER_SERIES } from '../subjects/english/englishChapterStories';
import { BUILTIN_FIGURATIVE_SETS } from '../subjects/english/figurativeSets';
import { ENGLISH_GRAMMAR_SETS } from '../subjects/english/grammarSets';
import { ENGLISH_READING_QUESTS } from '../subjects/english/readingQuests';
import { ENGLISH_ROOT_FAMILIES } from '../subjects/english/rootFamilies';
import { ENGLISH_SPELLING_SETS } from '../subjects/english/spellingSets';
import { computeSpellingExamSnapshot } from '../subjects/english/spellingExamEngine';
import { makeSpellingExamPrepQuestId } from '../subjects/english/spellingStateHelpers';
import { BUILTIN_WORD_SETS } from '../subjects/english/wordSets';
import { EXPLORE_UNIT_META_LIST } from '../subjects/explore/exploreTypes';
import { ALL_LOGIC_MODULES } from '../subjects/logic/logicTypes';
import { BAR_MODEL_UNITS } from '../subjects/math/barModelEngine';
import { CLOCK_MEASURE_UNITS } from '../subjects/math/clockMeasureEngine';
import { buildMathRun } from '../subjects/math/mathEngine';
import { BUILTIN_MATH_SETS } from '../subjects/math/questSets';
import type { MathVisualSpec } from '../subjects/math/types';
import { getLocalDateKey } from './date';
import {
  EXTERNAL_SUBJECT_META,
  getDueDelayedReviews,
  getNextUncompletedLessonsForCourse,
  makeExternalScheduleQuestSetId,
  mapExternalSubjectToCoreSubject,
} from './externalCourses';
import {
  getIsoWeekKey,
  getNextWeekStartTimestamp,
  getWeekStartTimestamp,
} from './playerHelpers';
import { listPendingSoloChecks } from './soloCheck';
import type {
  DifficultyTier,
  PlayerState,
  ScheduleDayIndex,
  ScheduleItemSource,
  SchedulePaceId,
  SubjectId,
  WeeklySchedule,
  WeeklyScheduleItem,
} from './types';
import {
  createScheduleItemId,
  getBaselineTierForSubject,
  getNextIsoWeekKey,
  getPreviousIsoWeekKey,
  getScheduledItemCompletion,
  getWeekdayIndex,
  getWeeklyScheduleByKey,
  isQualifyingMissionRun,
  MAX_ITEMS_PER_WEEKLY_SCHEDULE,
  SCHEDULE_DAYS,
  SCHEDULE_PACE_CATALOG,
} from './weeklySchedule';

export interface SchedulableQuestOption {
  questSetId: string;
  subjectId: SubjectId;
  title: string;
  categoryZh: string;
  tier: DifficultyTier;
  completed: boolean;
  isCustom?: boolean;
  supportsTestOut: boolean;
}

const GRADE_LABEL: Record<DifficultyTier, string> = {
  1: 'G2',
  2: 'G3',
  3: 'G4',
  4: 'G5',
  5: 'G6',
};

/**
 * Lists every built-in and parent-created quest that can be scheduled into a WeeklySchedule
 * and launched directly from Today's Mission Board via `resolveQuestLaunchAction`.
 */
export function listAllSchedulableQuests(player: PlayerState): SchedulableQuestOption[] {
  const doneQuest = new Set(player.completedQuestSetIds);
  const doneGram = new Set(player.completedGrammarIds ?? []);
  const doneRoot = new Set(player.completedEnglishRootIds ?? []);
  const doneFig = new Set(player.completedFigurativeIds ?? []);
  const doneSpell = new Set(player.completedSpellingIds ?? []);
  const doneEnChap = new Set(player.completedEnglishChapterIds ?? []);
  const doneBar = new Set(player.completedBarModelIds ?? []);
  const doneClock = new Set(player.completedClockMeasureIds ?? []);
  const doneLogic = new Set(player.completedLogicModuleIds ?? []);
  const doneZhChap = new Set(player.completedChapterEpisodeIds ?? []);
  const doneLook = new Set(player.completedLookAlikeIds ?? []);
  const doneTypo = new Set(player.completedTypoPunctuationIds ?? []);
  const doneRhetoric = new Set(player.completedChineseRhetoricIds ?? []);
  const doneEssay = new Set(player.completedShortEssayIds ?? []);
  const doneMeas = new Set(player.completedMeasureIds ?? []);
  const doneRad = new Set(player.completedRadicalIds ?? []);
  const donePat = new Set(player.completedSentencePatternIds ?? []);
  const doneExplore = new Set(player.completedExploreUnitIds ?? []);

  const options: SchedulableQuestOption[] = [];

  // Parent custom word & spelling sets first so they are easy to schedule
  for (const cw of player.customWordSets) {
    options.push({
      questSetId: cw.id,
      subjectId: cw.subjectId,
      title: `📝 ${cw.title}`,
      categoryZh: cw.subjectId === 'chinese' ? '自訂中文生字' : '自訂英文單字',
      tier: getBaselineTierForSubject(player, cw.subjectId),
      completed: doneQuest.has(cw.id),
      isCustom: true,
      supportsTestOut: false,
    });
  }
  for (const cs of player.customSpellingSets ?? []) {
    options.push({
      questSetId: cs.id,
      subjectId: 'english',
      title: `🐝 ${cs.title}`,
      categoryZh: '自訂每週考單',
      tier: getBaselineTierForSubject(player, 'english'),
      completed: doneSpell.has(cs.id),
      isCustom: true,
      supportsTestOut: false,
    });
  }

  // English catalog
  for (const s of BUILTIN_WORD_SETS) {
    options.push({
      questSetId: s.id,
      subjectId: 'english',
      title: s.title,
      categoryZh: `${GRADE_LABEL[s.tier]} 英文單字`,
      tier: s.tier,
      completed: doneQuest.has(s.id),
      supportsTestOut: true,
    });
  }
  for (const s of ENGLISH_GRAMMAR_SETS) {
    options.push({
      questSetId: s.id,
      subjectId: 'english',
      title: s.title,
      categoryZh: `${GRADE_LABEL[s.tier]} 英文文法`,
      tier: s.tier,
      completed: doneGram.has(s.id),
      supportsTestOut: false,
    });
  }
  for (const f of ENGLISH_ROOT_FAMILIES) {
    options.push({
      questSetId: f.id,
      subjectId: 'english',
      title: f.title,
      categoryZh: `${GRADE_LABEL[f.tier]} 字根字首`,
      tier: f.tier,
      completed: doneRoot.has(f.id),
      supportsTestOut: false,
    });
  }
  for (const s of BUILTIN_FIGURATIVE_SETS) {
    options.push({
      questSetId: s.id,
      subjectId: 'english',
      title: s.title,
      categoryZh: `${GRADE_LABEL[s.tier]} 英文修辭`,
      tier: s.tier,
      completed: doneFig.has(s.id),
      supportsTestOut: false,
    });
  }
  for (const r of ENGLISH_READING_QUESTS) {
    options.push({
      questSetId: r.id,
      subjectId: 'english',
      title: r.title,
      categoryZh: `${GRADE_LABEL[r.tier]} 英文閱讀`,
      tier: r.tier,
      completed: doneQuest.has(r.id),
      supportsTestOut: false,
    });
  }
  for (const ch of BUILTIN_ENGLISH_CHAPTER_SERIES) {
    const allEpDone = ch.episodes.every((ep) => doneEnChap.has(ep.id));
    options.push({
      questSetId: ch.id,
      subjectId: 'english',
      title: ch.title,
      categoryZh: `${GRADE_LABEL[ch.tier]} 英文小說`,
      tier: ch.tier,
      completed: allEpDone,
      supportsTestOut: false,
    });
  }
  for (const sp of ENGLISH_SPELLING_SETS) {
    options.push({
      questSetId: sp.id,
      subjectId: 'english',
      title: `🐝 ${sp.title}`,
      categoryZh: `${GRADE_LABEL[sp.tier]} Spelling Bee`,
      tier: sp.tier,
      completed: doneSpell.has(sp.id),
      supportsTestOut: false,
    });
  }

  // Math catalog
  for (const m of BUILTIN_MATH_SETS) {
    options.push({
      questSetId: m.id,
      subjectId: 'math',
      title: m.title,
      categoryZh: `${GRADE_LABEL[m.tier]} 數學核心`,
      tier: m.tier,
      completed: doneQuest.has(m.id),
      supportsTestOut: true,
    });
  }
  for (const b of BAR_MODEL_UNITS) {
    options.push({
      questSetId: b.id,
      subjectId: 'math',
      title: `📊 ${b.title}`,
      categoryZh: `${GRADE_LABEL[b.tier]} 線段圖應用題`,
      tier: b.tier,
      completed: doneBar.has(b.id),
      supportsTestOut: false,
    });
  }
  for (const c of CLOCK_MEASURE_UNITS) {
    options.push({
      questSetId: c.id,
      subjectId: 'math',
      title: `${c.emoji} ${c.title}`,
      categoryZh: `${GRADE_LABEL[c.tier]} 時鐘與度量衡`,
      tier: c.tier,
      completed: doneClock.has(c.id),
      supportsTestOut: false,
    });
  }
  for (const l of ALL_LOGIC_MODULES) {
    options.push({
      questSetId: `logic-${l.id}`,
      subjectId: 'math',
      title: `🧠 ${l.zhTitle}`,
      categoryZh: '邏輯與空間',
      tier: 3,
      completed: doneLogic.has(l.id),
      supportsTestOut: false,
    });
  }

  // Chinese catalog
  for (const s of BUILTIN_CHINESE_SETS) {
    options.push({
      questSetId: s.id,
      subjectId: 'chinese',
      title: s.title,
      categoryZh: `${GRADE_LABEL[s.tier]} 中文詞彙`,
      tier: s.tier,
      completed: doneQuest.has(s.id),
      supportsTestOut: true,
    });
  }
  for (const l of BUILTIN_LOOK_ALIKE_SETS) {
    options.push({
      questSetId: l.id,
      subjectId: 'chinese',
      title: `🔍 ${l.title}`,
      categoryZh: `${GRADE_LABEL[l.tier]} 形近字／改錯字`,
      tier: l.tier,
      completed: doneLook.has(l.id),
      supportsTestOut: false,
    });
  }
  for (const tp of BUILTIN_TYPO_PUNCTUATION_SETS) {
    options.push({
      questSetId: tp.id,
      subjectId: 'chinese',
      title: `✏️ ${tp.title}`,
      categoryZh: `${GRADE_LABEL[tp.tier]} 改錯與標點診所`,
      tier: tp.tier,
      completed: doneTypo.has(tp.id),
      supportsTestOut: false,
    });
  }
  for (const rh of BUILTIN_CHINESE_RHETORIC_SETS) {
    options.push({
      questSetId: rh.id,
      subjectId: 'chinese',
      title: `🎨 ${rh.title}`,
      categoryZh: `${GRADE_LABEL[rh.tier]} 中文修辭實驗室`,
      tier: rh.tier,
      completed: doneRhetoric.has(rh.id),
      supportsTestOut: false,
    });
  }
  for (const ep of BUILTIN_SHORT_ESSAY_PROMPTS) {
    options.push({
      questSetId: ep.id,
      subjectId: 'chinese',
      title: `📝 ${ep.title}`,
      categoryZh: `${GRADE_LABEL[ep.tier]} 三段式小短文`,
      tier: ep.tier,
      completed: doneEssay.has(ep.id),
      supportsTestOut: false,
    });
  }
  for (const r of BUILTIN_RADICAL_FAMILIES) {
    options.push({
      questSetId: r.id,
      subjectId: 'chinese',
      title: r.title,
      categoryZh: `${GRADE_LABEL[r.tier]} 部首拆字`,
      tier: r.tier,
      completed: doneRad.has(r.id),
      supportsTestOut: false,
    });
  }
  for (const m of BUILTIN_MEASURE_IDIOM_SETS) {
    options.push({
      questSetId: m.id,
      subjectId: 'chinese',
      title: m.title,
      categoryZh: `${GRADE_LABEL[m.tier]} 量詞與成語`,
      tier: m.tier,
      completed: doneMeas.has(m.id),
      supportsTestOut: false,
    });
  }
  for (const p of BUILTIN_SENTENCE_PATTERN_SETS) {
    options.push({
      questSetId: p.id,
      subjectId: 'chinese',
      title: p.title,
      categoryZh: `${GRADE_LABEL[p.tier]} 句型工坊`,
      tier: p.tier,
      completed: donePat.has(p.id),
      supportsTestOut: false,
    });
  }
  for (const r of CHINESE_READING_QUESTS) {
    options.push({
      questSetId: r.id,
      subjectId: 'chinese',
      title: r.title,
      categoryZh: `${GRADE_LABEL[r.tier]} 中文閱讀`,
      tier: r.tier,
      completed: doneQuest.has(r.id),
      supportsTestOut: false,
    });
  }
  for (const ch of BUILTIN_CHAPTER_SERIES) {
    const allEpDone = ch.episodes.every((ep) => doneZhChap.has(ep.id));
    options.push({
      questSetId: ch.id,
      subjectId: 'chinese',
      title: ch.title,
      categoryZh: `${GRADE_LABEL[ch.tier]} 中文故事`,
      tier: ch.tier,
      completed: allEpDone,
      supportsTestOut: false,
    });
  }
  for (const ex of EXPLORE_UNIT_META_LIST) {
    options.push({
      questSetId: ex.id,
      subjectId: 'chinese',
      title: `${ex.domain === 'science' ? '🔬' : '🗺️'} ${ex.title}`,
      categoryZh: `${GRADE_LABEL[ex.tier]} ${ex.domain === 'science' ? '自然探索' : '台灣社會'}`,
      tier: ex.tier,
      completed: doneExplore.has(ex.id),
      supportsTestOut: false,
    });
  }

  return options;
}

/**
 * Checks whether a questSetId supports the 3-question "Skip Ahead / Test-Out" fast mastery check.
 */
export function supportsTestOutQuest(questSetId: string): boolean {
  return (
    BUILTIN_WORD_SETS.some((s) => s.id === questSetId) ||
    BUILTIN_CHINESE_SETS.some((s) => s.id === questSetId) ||
    BUILTIN_MATH_SETS.some((m) => m.id === questSetId)
  );
}

interface CandidateQuest {
  questSetId: string;
  subjectId: SubjectId;
  title: string;
  tag: string;
  tier: DifficultyTier;
  source: ScheduleItemSource;
  originalDayIndex?: ScheduleDayIndex;
  carriedFromWeekKey?: string;
  kind?: 'quest' | 'external' | 'delayed-review' | 'spelling-prep';
  externalCourseId?: string;
  externalLessonId?: string;
  externalPlatform?: string;
  externalUrl?: string;
  pairedQuestSetId?: string;
  delayedReviewId?: string;
}

/**
 * Builds a sequential spiral queue of uncompleted quests for one subject at the child's baseline grade
 * (falling forward to next grade if the baseline grade is already 100% finished).
 * Order enforces genuine pedagogy: Core Concepts -> Applied Practice -> Reading / Extension.
 */
function buildSubjectSpiralQueue(
  player: PlayerState,
  subjectId: SubjectId,
  pace: SchedulePaceId,
  usedIds: Set<string>,
): CandidateQuest[] {
  const baseline = getBaselineTierForSubject(player, subjectId);
  const tierOrder: DifficultyTier[] = [
    baseline,
    ...(baseline < 5 ? [((baseline + 1) as DifficultyTier)] : []),
    ...(baseline > 1 ? [((baseline - 1) as DifficultyTier)] : []),
  ];
  const allOptions = listAllSchedulableQuests(player);
  const out: CandidateQuest[] = [];
  const pushOption = (opt: SchedulableQuestOption | undefined, source: ScheduleItemSource = 'auto') => {
    if (!opt || usedIds.has(opt.questSetId)) return;
    usedIds.add(opt.questSetId);
    out.push({
      questSetId: opt.questSetId,
      subjectId: opt.subjectId,
      title: opt.title,
      tag: opt.categoryZh,
      tier: opt.tier,
      source,
    });
  };

  for (const tier of tierOrder) {
    if (subjectId === 'english') {
      const vocab = allOptions.filter(
        (o) => !o.completed && o.subjectId === 'english' && o.tier === tier && o.categoryZh.includes('英文單字'),
      );
      const grammarOrRoot = allOptions.filter(
        (o) =>
          !o.completed &&
          o.subjectId === 'english' &&
          o.tier === tier &&
          (o.categoryZh.includes('文法') || o.categoryZh.includes('字根')),
      );
      const readingOrFig = allOptions.filter(
        (o) =>
          !o.completed &&
          o.subjectId === 'english' &&
          o.tier === tier &&
          (o.categoryZh.includes('閱讀') || o.categoryZh.includes('修辭') || o.categoryZh.includes('小說')),
      );
      const spelling = allOptions.filter(
        (o) => !o.completed && o.subjectId === 'english' && o.tier === tier && o.categoryZh.includes('Spelling'),
      );
      // Interleave pedagogically: Vocab -> Grammar/Root -> Vocab -> Reading -> Spelling
      const maxLen = Math.max(vocab.length, grammarOrRoot.length, readingOrFig.length, spelling.length, 1);
      for (let i = 0; i < maxLen && out.length < 10; i++) {
        pushOption(vocab[i * 2]);
        pushOption(grammarOrRoot[i]);
        if (pace === 'sprint') pushOption(spelling[i]);
        pushOption(vocab[i * 2 + 1]);
        pushOption(readingOrFig[i]);
        if (pace !== 'sprint') pushOption(spelling[i]);
      }
    } else if (subjectId === 'math') {
      const core = allOptions.filter(
        (o) => !o.completed && o.subjectId === 'math' && o.tier === tier && o.categoryZh.includes('數學核心'),
      );
      const applied = allOptions.filter(
        (o) =>
          !o.completed &&
          o.subjectId === 'math' &&
          o.tier === tier &&
          (o.categoryZh.includes('線段圖') || o.categoryZh.includes('時鐘')),
      );
      const logic = allOptions.filter(
        (o) => !o.completed && o.subjectId === 'math' && o.categoryZh.includes('邏輯'),
      );
      const maxLen = Math.max(core.length, applied.length, logic.length, 1);
      for (let i = 0; i < maxLen && out.length < 10; i++) {
        pushOption(core[i * 2]);
        pushOption(core[i * 2 + 1]);
        pushOption(applied[i]);
        if (pace === 'sprint' || i % 2 === 1) pushOption(logic[i]);
      }
    } else {
      const vocab = allOptions.filter(
        (o) => !o.completed && o.subjectId === 'chinese' && o.tier === tier && o.categoryZh.includes('中文詞彙'),
      );
      const craft = allOptions.filter(
        (o) =>
          !o.completed &&
          o.subjectId === 'chinese' &&
          o.tier === tier &&
          (o.categoryZh.includes('改錯字') ||
            o.categoryZh.includes('改錯與標點') ||
            o.categoryZh.includes('修辭') ||
            o.categoryZh.includes('部首') ||
            o.categoryZh.includes('量詞') ||
            o.categoryZh.includes('句型')),
      );
      const reading = allOptions.filter(
        (o) =>
          !o.completed &&
          o.subjectId === 'chinese' &&
          o.tier === tier &&
          (o.categoryZh.includes('閱讀') ||
            o.categoryZh.includes('故事') ||
            o.categoryZh.includes('小短文')),
      );
      const explore = allOptions.filter(
        (o) =>
          !o.completed &&
          o.subjectId === 'chinese' &&
          o.tier === tier &&
          (o.categoryZh.includes('自然') || o.categoryZh.includes('社會')),
      );
      const maxLen = Math.max(vocab.length, craft.length, reading.length, explore.length, 1);
      for (let i = 0; i < maxLen && out.length < 10; i++) {
        pushOption(vocab[i * 2]);
        pushOption(craft[i]);
        pushOption(reading[i]);
        if (pace === 'sprint' || i % 2 === 0) pushOption(explore[i]);
        pushOption(vocab[i * 2 + 1]);
      }
    }
    if (out.length >= 8) break;
  }

  return out;
}

export interface WeakQuestCandidate {
  questSetId: string;
  subjectId: SubjectId;
  title: string;
  accuracyPct: number;
  tier?: DifficultyTier;
}

export interface WeeklyScheduleRecap {
  hasData: boolean;
  weekKey: string;
  isLastWeek: boolean;
  totalItems: number;
  completedItems: number;
  pct: number;
  onTimeCount: number;
  carryoverDoneCount: number;
  unfinishedItems: WeeklyScheduleItem[];
  weakestQuests: WeakQuestCandidate[];
}

/**
 * Bonus Idea B: Sunday Evening Weekly Schedule Recap.
 * - When planning next week (`forTargetWeekKey === nextWeekKey`) OR on Fri–Sun, recaps `currentWeekKey`
 *   (the week just finishing!) if it has a schedule, falling back to `prevWeekKey`.
 * - On Mon–Thu (or when planning `currentWeekKey`), recaps `prevWeekKey` if it has a schedule,
 *   falling back to `currentWeekKey`.
 */
export function computeWeeklyScheduleRecap(
  player: PlayerState,
  now: Date = new Date(),
  forTargetWeekKey?: string,
): WeeklyScheduleRecap {
  const currentWeekKey = getIsoWeekKey(now);
  const nextWeekKey = getNextIsoWeekKey(now);
  const prevWeekKey = getPreviousIsoWeekKey(now);
  const prevSched = getWeeklyScheduleByKey(player, prevWeekKey);
  const curSched = getWeeklyScheduleByKey(player, currentWeekKey);
  const hasCur = Boolean(curSched && curSched.items.length > 0);
  const hasPrev = Boolean(prevSched && prevSched.items.length > 0);
  const preferCurrent =
    forTargetWeekKey === nextWeekKey || (!forTargetWeekKey && getWeekdayIndex(now) >= 5);

  const useLastWeek = preferCurrent ? !hasCur && hasPrev : hasPrev;
  const targetSched = useLastWeek ? prevSched : curSched;
  const targetWeekKey = useLastWeek ? prevWeekKey : currentWeekKey;

  const curStartMs = getWeekStartTimestamp(now);
  const prevStartDate = new Date(curStartMs);
  prevStartDate.setDate(prevStartDate.getDate() - 7);
  const windowStartMs = useLastWeek ? prevStartDate.getTime() : curStartMs;
  const windowEndMs = useLastWeek ? curStartMs : getNextWeekStartTimestamp(now);

  // Find up to 2 weakest recent quests (< 85% accuracy in last 7 days, excluding arcades/warmups)
  const sevenDaysAgoMs = now.getTime() - 7 * 86_400_000;
  const worstByQuest = new Map<string, WeakQuestCandidate>();
  for (const run of player.runHistory) {
    if (
      run.questSetId.startsWith('arcade-') ||
      run.questSetId.startsWith('mixed-') ||
      run.questSetId.includes('-srs-review') ||
      run.questSetId.includes('-tricky-rematch') ||
      run.questSetId === 'spelling-mock-stage' ||
      run.questSetId === 'spelling-oral-pronouncer' ||
      run.questSetId.startsWith('spelling-diag-') ||
      run.questSetId.startsWith('spell-off-') ||
      run.questSetId.startsWith('spelling-exam-prep')
    ) {
      continue;
    }
    const ts = Date.parse(run.completedAt);
    if (!Number.isFinite(ts) || ts < sevenDaysAgoMs) continue;
    if (run.accuracyPct >= 85) continue;
    const prevWorst = worstByQuest.get(run.questSetId);
    if (!prevWorst || run.accuracyPct < prevWorst.accuracyPct) {
      worstByQuest.set(run.questSetId, {
        questSetId: run.questSetId,
        subjectId: run.subjectId,
        title: run.questSetTitle.replace(/^⚡ 快考跳關：/, ''),
        accuracyPct: run.accuracyPct,
        tier: run.tier,
      });
    }
  }

  if (!targetSched || targetSched.items.length === 0) {
    const weakestQuests = Array.from(worstByQuest.values())
      .sort((a, b) => a.accuracyPct - b.accuracyPct)
      .slice(0, 2);
    return {
      hasData: weakestQuests.length > 0,
      weekKey: targetWeekKey,
      isLastWeek: useLastWeek,
      totalItems: 0,
      completedItems: 0,
      pct: 0,
      onTimeCount: 0,
      carryoverDoneCount: 0,
      unfinishedItems: [],
      weakestQuests,
    };
  }

  const unfinishedItems: WeeklyScheduleItem[] = [];
  let completedItems = 0;
  let onTimeCount = 0;
  let carryoverDoneCount = 0;

  for (const item of targetSched.items) {
    const status = getScheduledItemCompletion(item, player, windowStartMs, windowEndMs);
    if (status.done) {
      completedItems += 1;
      if (status.completedAt) {
        const compDate = new Date(status.completedAt);
        const compDay = compDate.getDay() === 0 ? 7 : compDate.getDay();
        if (compDay <= item.dayIndex) {
          onTimeCount += 1;
        } else {
          carryoverDoneCount += 1;
        }
      } else {
        onTimeCount += 1;
      }
    } else {
      unfinishedItems.push(item);
    }
  }

  const unfinishedIds = new Set(unfinishedItems.map((i) => i.questSetId));
  const weakestQuests = Array.from(worstByQuest.values())
    .filter((w) => !unfinishedIds.has(w.questSetId))
    .sort((a, b) => a.accuracyPct - b.accuracyPct)
    .slice(0, 2);

  const totalItems = targetSched.items.length;
  return {
    hasData: true,
    weekKey: targetWeekKey,
    isLastWeek: useLastWeek,
    totalItems,
    completedItems,
    pct: totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0,
    onTimeCount,
    carryoverDoneCount,
    unfinishedItems,
    weakestQuests,
  };
}

export interface GenerateSmartScheduleOptions {
  targetWeekKey: string;
  pace: SchedulePaceId;
  includeCarryoverAndWeaknesses?: boolean;
  now?: Date;
}

/**
 * Generates a balanced, pedagogically ordered Mon–Fri WeeklySchedule in one click:
 * 1. Priority slots (Mon–Tue): Pending Solo Checks -> Unfinished Carryover -> Weakest Recent Quests -> Custom Lists.
 * 2. Sequential Spiral slots (Mon–Fri): English, Math, and Chinese baseline-grade progression interleaved evenly.
 */
export function generateSmartWeeklySchedule(
  player: PlayerState,
  options: GenerateSmartScheduleOptions,
): WeeklySchedule {
  const now = options.now ?? new Date();
  const nowIso = now.toISOString();
  const paceMeta =
    SCHEDULE_PACE_CATALOG.find((p) => p.id === options.pace) ?? SCHEDULE_PACE_CATALOG[1];
  const perDay = paceMeta.itemsPerDay;
  const totalSlots = Math.min(MAX_ITEMS_PER_WEEKLY_SCHEDULE, perDay * 5);

  const usedIds = new Set<string>();
  const priorityQueue: CandidateQuest[] = [];
  const externalVideoQueue: CandidateQuest[] = [];
  const todayKey = getLocalDateKey(now);

  // 0. Due +3 day delayed verification items (up to 2)
  for (const dr of getDueDelayedReviews(player, todayKey).slice(0, 2)) {
    if (usedIds.has(dr.questSetId)) continue;
    usedIds.add(dr.questSetId);
    priorityQueue.push({
      questSetId: dr.questSetId,
      subjectId: dr.subjectId,
      title: dr.title,
      tag:
        dr.mode === 'paired-quest'
          ? '3 天配對驗收'
          : dr.mode === 'custom-flashcards'
            ? '3 天自訂抽考'
            : '3 天盲考回想',
      tier: getBaselineTierForSubject(player, dr.subjectId),
      source: 'delayed-review',
      kind: 'delayed-review',
      externalCourseId: dr.sourceCourseId,
      externalLessonId: dr.sourceLessonId,
      delayedReviewId: dr.id,
    });
  }

  // 0.5. Active External Course tracks (OneStudy+ Syllabus Autopilot — Chinese primary, other subjects rotated)
  const extCourses = (player.externalCourses ?? []).slice().sort((a, b) => {
    const order: Record<string, number> = {
      chinese: 0,
      math: 1,
      science: 2,
      social: 3,
      life: 4,
      english: 5,
    };
    return (order[a.subjectId] ?? 6) - (order[b.subjectId] ?? 6);
  });
  for (const course of extCourses) {
    const weeklyQuota = Math.max(1, Math.min(3, Math.round(course.lessonsPerWeek)));
    const nextLessons = getNextUncompletedLessonsForCourse(course, weeklyQuota);
    const subjMeta = EXTERNAL_SUBJECT_META[course.subjectId];
    const coreSubj = mapExternalSubjectToCoreSubject(course.subjectId);
    for (const lesson of nextLessons) {
      const extId = makeExternalScheduleQuestSetId(course.id, lesson.id);
      if (usedIds.has(extId)) continue;
      usedIds.add(extId);
      externalVideoQueue.push({
        questSetId: extId,
        subjectId: coreSubj,
        title: lesson.title,
        tag: `${course.platformName} · ${subjMeta.labelZh}`,
        tier: getBaselineTierForSubject(player, coreSubj),
        source: 'external-course',
        kind: 'external',
        externalCourseId: course.id,
        externalLessonId: lesson.id,
        externalPlatform: course.platformName,
        externalUrl: lesson.url ?? course.baseUrl,
        ...(lesson.pairedQuestSetId ? { pairedQuestSetId: lesson.pairedQuestSetId } : {}),
      });
    }
  }

  // 1. Pending Solo Verification items (up to 2)
  for (const sc of listPendingSoloChecks(player).slice(0, 2)) {
    if (usedIds.has(sc.questSetId)) continue;
    usedIds.add(sc.questSetId);
    priorityQueue.push({
      questSetId: sc.questSetId,
      subjectId: sc.subjectId,
      title: sc.title,
      tag: '⭐ 獨立複查',
      tier: sc.tier ?? getBaselineTierForSubject(player, sc.subjectId),
      source: 'solo-check',
    });
  }

  // 2. Carryover + Weaknesses from Weekly Recap (when enabled)
  if (options.includeCarryoverAndWeaknesses !== false) {
    const recap = computeWeeklyScheduleRecap(player, now, options.targetWeekKey);
    for (const item of recap.unfinishedItems.slice(0, 3)) {
      if (item.kind === 'spelling-prep' || item.questSetId.startsWith('spelling-exam-prep')) {
        continue;
      }
      if (usedIds.has(item.questSetId)) continue;
      usedIds.add(item.questSetId);
      priorityQueue.push({
        questSetId: item.questSetId,
        subjectId: item.subjectId,
        title: item.title,
        tag: item.tag ?? '↪️ 上週順延',
        tier: item.tier ?? getBaselineTierForSubject(player, item.subjectId),
        source: 'carryover',
        originalDayIndex: item.originalDayIndex ?? item.dayIndex,
        carriedFromWeekKey: item.carriedFromWeekKey ?? recap.weekKey,
        ...(item.kind ? { kind: item.kind } : {}),
        ...(item.externalCourseId ? { externalCourseId: item.externalCourseId } : {}),
        ...(item.externalLessonId ? { externalLessonId: item.externalLessonId } : {}),
        ...(item.externalPlatform ? { externalPlatform: item.externalPlatform } : {}),
        ...(item.externalUrl ? { externalUrl: item.externalUrl } : {}),
        ...(item.pairedQuestSetId ? { pairedQuestSetId: item.pairedQuestSetId } : {}),
        ...(item.delayedReviewId ? { delayedReviewId: item.delayedReviewId } : {}),
      });
    }
    for (const weak of recap.weakestQuests.slice(0, 2)) {
      if (usedIds.has(weak.questSetId)) continue;
      usedIds.add(weak.questSetId);
      priorityQueue.push({
        questSetId: weak.questSetId,
        subjectId: weak.subjectId,
        title: weak.title,
        tag: `🩺 弱項補強 (${weak.accuracyPct}%)`,
        tier: weak.tier ?? getBaselineTierForSubject(player, weak.subjectId),
        source: 'weakness',
      });
    }
  }

  // 3. Parent custom word/spelling lists (up to 2)
  for (const cw of player.customWordSets.slice(0, 1)) {
    if (usedIds.has(cw.id)) continue;
    usedIds.add(cw.id);
    priorityQueue.push({
      questSetId: cw.id,
      subjectId: cw.subjectId,
      title: `📝 ${cw.title}`,
      tag: '每週自訂生字',
      tier: getBaselineTierForSubject(player, cw.subjectId),
      source: 'parent',
    });
  }
  for (const cs of (player.customSpellingSets ?? []).slice(0, 1)) {
    if (usedIds.has(cs.id)) continue;
    usedIds.add(cs.id);
    priorityQueue.push({
      questSetId: cs.id,
      subjectId: 'english',
      title: `🐝 ${cs.title}`,
      tag: '每週考單',
      tier: getBaselineTierForSubject(player, 'english'),
      source: 'parent',
    });
  }

  // 4. Sequential subject spiral queues (English, Math, Chinese)
  const queues: Record<SubjectId, CandidateQuest[]> = {
    english: buildSubjectSpiralQueue(player, 'english', options.pace, usedIds),
    math: buildSubjectSpiralQueue(player, 'math', options.pace, usedIds),
    chinese: buildSubjectSpiralQueue(player, 'chinese', options.pace, usedIds),
  };

  // Fill Mon..Fri buckets cleanly, balancing subjects per day
  const dayBuckets: Record<ScheduleDayIndex, CandidateQuest[]> = {
    1: [],
    2: [],
    3: [],
    4: [],
    5: [],
  };

  // Pre-slot daily Spelling Bee Exam Prep when an active countdown plan enables autoScheduleInMissions
  const spellingExamSnap = computeSpellingExamSnapshot(player, todayKey);
  if (
    spellingExamSnap &&
    spellingExamSnap.plan.autoScheduleInMissions !== false &&
    spellingExamSnap.daysUntilExam >= 0
  ) {
    const prepDays: ScheduleDayIndex[] =
      spellingExamSnap.plan.studyDaysPerWeek === 4 ? [1, 2, 4, 5] : [1, 2, 3, 4, 5];
    const countdownTag =
      spellingExamSnap.daysUntilExam === 0
        ? `🌟 比賽日暖身 · ${spellingExamSnap.dailyQuota.totalTarget} 詞`
        : `倒數 ${spellingExamSnap.daysUntilExam} 天 · 約 ${spellingExamSnap.dailyQuota.totalTarget} 詞`;
    for (const day of prepDays) {
      const prepId = makeSpellingExamPrepQuestId(day);
      if (usedIds.has(prepId) || dayBuckets[day].length >= perDay) continue;
      usedIds.add(prepId);
      dayBuckets[day].push({
        questSetId: prepId,
        subjectId: 'english',
        title: `🐝 ${spellingExamSnap.plan.title} 每日備賽`,
        tag: countdownTag,
        tier: getBaselineTierForSubject(player, 'english'),
        source: 'spelling-prep',
        kind: 'spelling-prep',
      });
    }
  }

  // Spread external video lessons cleanly across Mon–Fri (at most 1 video per day first, up to 5/week)
  const videoDayOrder: ScheduleDayIndex[] = [1, 3, 2, 4, 5];
  let vidCursor = 0;
  for (const vid of externalVideoQueue.slice(0, Math.min(5, totalSlots))) {
    const preferred = videoDayOrder.find(
      (d) =>
        dayBuckets[d].length < perDay && !dayBuckets[d].some((existing) => existing.kind === 'external'),
    );
    const chosenDay =
      preferred ?? SCHEDULE_DAYS[(vidCursor++) % 5];
    if (dayBuckets[chosenDay].length < perDay) {
      dayBuckets[chosenDay].push(vid);
    }
  }

  // Place priority items into Mon..Fri (preferring days without the same subject)
  let prioDayCursor = 0;
  for (const pItem of priorityQueue) {
    if (Object.values(dayBuckets).reduce((s, arr) => s + arr.length, 0) >= totalSlots) break;
    let chosenDay: ScheduleDayIndex | null = null;
    for (let offset = 0; offset < 5; offset++) {
      const day = SCHEDULE_DAYS[(prioDayCursor + offset) % 5];
      if (
        dayBuckets[day].length < perDay &&
        !dayBuckets[day].some((x) => x.subjectId === pItem.subjectId)
      ) {
        chosenDay = day;
        prioDayCursor = (prioDayCursor + offset + 1) % 5;
        break;
      }
    }
    if (!chosenDay) {
      chosenDay = SCHEDULE_DAYS.find((d) => dayBuckets[d].length < perDay) ?? null;
    }
    if (chosenDay) {
      dayBuckets[chosenDay].push(pItem);
    }
  }

  // Fill remaining slots per day with balanced English / Math / Chinese progression
  const subjectRotation: SubjectId[] = ['english', 'math', 'chinese'];
  let rotOffset = 0;
  for (const day of SCHEDULE_DAYS) {
    let guard = 0;
    while (dayBuckets[day].length < perDay && guard < 12) {
      guard += 1;
      const existingSubjects = new Set(dayBuckets[day].map((x) => x.subjectId));
      const nextSubj =
        subjectRotation.find((s) => !existingSubjects.has(s) && queues[s].length > 0) ??
        subjectRotation[(rotOffset++) % 3];
      const candidate =
        queues[nextSubj].shift() ??
        queues.english.shift() ??
        queues.math.shift() ??
        queues.chinese.shift();
      if (!candidate) break;
      dayBuckets[day].push(candidate);
    }
  }

  const items: WeeklyScheduleItem[] = [];
  let seq = 1;
  for (const day of SCHEDULE_DAYS) {
    for (const c of dayBuckets[day]) {
      items.push({
        id: createScheduleItemId(options.targetWeekKey, c.questSetId, seq++),
        questSetId: c.questSetId,
        subjectId: c.subjectId,
        title: c.title,
        tag: c.tag,
        tier: c.tier,
        dayIndex: day,
        source: c.source,
        ...(c.originalDayIndex ? { originalDayIndex: c.originalDayIndex } : {}),
        ...(c.carriedFromWeekKey ? { carriedFromWeekKey: c.carriedFromWeekKey } : {}),
        ...(c.kind ? { kind: c.kind } : {}),
        ...(c.externalCourseId ? { externalCourseId: c.externalCourseId } : {}),
        ...(c.externalLessonId ? { externalLessonId: c.externalLessonId } : {}),
        ...(c.externalPlatform ? { externalPlatform: c.externalPlatform } : {}),
        ...(c.externalUrl ? { externalUrl: c.externalUrl } : {}),
        ...(c.pairedQuestSetId ? { pairedQuestSetId: c.pairedQuestSetId } : {}),
        ...(c.delayedReviewId ? { delayedReviewId: c.delayedReviewId } : {}),
      });
    }
  }

  return {
    weekKey: options.targetWeekKey,
    pace: options.pace,
    ...(player.scheduleRolloverPolicy ? { rolloverPolicy: player.scheduleRolloverPolicy } : {}),
    createdAt: nowIso,
    updatedAt: nowIso,
    items,
  };
}

/**
 * Generates 3 clean sequential fallback missions for Today's Mission Board
 * when the parent hasn't created a custom WeeklySchedule for the current week yet.
 * Pins any qualifying quest already completed TODAY for a subject so progress reliably
 * advances 1/3 -> 2/3 -> 3/3 and unlocks the Daily Mission Chest (+35 Tokens).
 */
export function buildDefaultTodayAutoMissions(
  player: PlayerState,
  now: Date = new Date(),
): WeeklyScheduleItem[] {
  const weekKey = getIsoWeekKey(now);
  const todayKey = getLocalDateKey(now);
  const usedIds = new Set<string>();
  const items: WeeklyScheduleItem[] = [];
  let seq = 1;

  // Scan today's qualifying completed runs oldest-first so the first completed quest per subject stays pinned all day
  const completedTodayBySubject = new Map<
    SubjectId,
    PlayerState['runHistory'][number]
  >();
  for (let i = player.runHistory.length - 1; i >= 0; i--) {
    const run = player.runHistory[i];
    if (
      completedTodayBySubject.has(run.subjectId) ||
      run.questSetId.startsWith('arcade-') ||
      run.questSetId.startsWith('mixed-') ||
      run.questSetId.includes('-srs-review') ||
      run.questSetId.includes('-tricky-rematch') ||
      !isQualifyingMissionRun(run)
    ) {
      continue;
    }
    if (getLocalDateKey(new Date(run.completedAt)) === todayKey) {
      completedTodayBySubject.set(run.subjectId, run);
    }
  }

  // Surface at most 1 pending solo check first for subjects not yet cleared today
  const soloList = listPendingSoloChecks(player);
  const soloBySubject = new Map<SubjectId, (typeof soloList)[number]>();
  for (const sc of soloList) {
    if (!soloBySubject.has(sc.subjectId)) {
      soloBySubject.set(sc.subjectId, sc);
    }
  }

  for (const subjectId of ['english', 'math', 'chinese'] as const) {
    const clearedToday = completedTodayBySubject.get(subjectId);
    if (clearedToday && !usedIds.has(clearedToday.questSetId)) {
      usedIds.add(clearedToday.questSetId);
      items.push({
        id: createScheduleItemId(weekKey, clearedToday.questSetId, seq++),
        questSetId: clearedToday.questSetId,
        subjectId,
        title: clearedToday.questSetTitle.replace(/^⚡ 快考跳關：/, ''),
        tag: '✅ 今日已完成',
        tier: clearedToday.tier ?? getBaselineTierForSubject(player, subjectId),
        dayIndex: 1,
        source: 'auto',
        completedAt: clearedToday.completedAt,
      });
      continue;
    }

    const solo = soloBySubject.get(subjectId);
    if (solo && !usedIds.has(solo.questSetId)) {
      usedIds.add(solo.questSetId);
      items.push({
        id: createScheduleItemId(weekKey, solo.questSetId, seq++),
        questSetId: solo.questSetId,
        subjectId,
        title: solo.title,
        tag: '⭐ 獨立驗證',
        tier: solo.tier ?? getBaselineTierForSubject(player, subjectId),
        dayIndex: 1,
        source: 'solo-check',
      });
      continue;
    }

    const q = buildSubjectSpiralQueue(player, subjectId, 'steady', usedIds)[0];
    if (q) {
      items.push({
        id: createScheduleItemId(weekKey, q.questSetId, seq++),
        questSetId: q.questSetId,
        subjectId,
        title: q.title,
        tag: q.tag,
        tier: q.tier,
        dayIndex: 1,
        source: 'auto',
      });
    }
  }

  // Zero-maintenance OneStudy+ Autopilot: if active external courses exist and parent hasn't created
  // a weekly schedule this week, pin today's completed external check-in OR auto-slot the next unfinished lesson.
  const extCourses = (player.externalCourses ?? []).slice().sort((a, b) => {
    const order: Record<string, number> = {
      chinese: 0,
      math: 1,
      science: 2,
      social: 3,
      life: 4,
      english: 5,
    };
    return (order[a.subjectId] ?? 6) - (order[b.subjectId] ?? 6);
  });
  let slottedExternal = false;
  for (const course of extCourses) {
    const doneToday = course.lessons.find(
      (l) => l.completedAt && getLocalDateKey(new Date(l.completedAt)) === todayKey,
    );
    if (!doneToday) continue;
    const extId = makeExternalScheduleQuestSetId(course.id, doneToday.id);
    if (usedIds.has(extId)) continue;
    usedIds.add(extId);
    const coreSubj = mapExternalSubjectToCoreSubject(course.subjectId);
    items.push({
      id: createScheduleItemId(weekKey, extId, seq++),
      questSetId: extId,
      subjectId: coreSubj,
      title: doneToday.title,
      tag: `✅ ${course.platformName} 今日已完成`,
      tier: getBaselineTierForSubject(player, coreSubj),
      dayIndex: 1,
      source: 'external-course',
      kind: 'external',
      externalCourseId: course.id,
      externalLessonId: doneToday.id,
      externalPlatform: course.platformName,
      externalUrl: doneToday.url ?? course.baseUrl,
      completedAt: doneToday.completedAt,
      ...(doneToday.pairedQuestSetId ? { pairedQuestSetId: doneToday.pairedQuestSetId } : {}),
    });
    slottedExternal = true;
    break;
  }
  if (!slottedExternal) {
    for (const course of extCourses) {
      const nextLesson = getNextUncompletedLessonsForCourse(course, 1)[0];
      if (!nextLesson) continue;
      const extId = makeExternalScheduleQuestSetId(course.id, nextLesson.id);
      if (usedIds.has(extId)) continue;
      usedIds.add(extId);
      const subjMeta = EXTERNAL_SUBJECT_META[course.subjectId];
      const coreSubj = mapExternalSubjectToCoreSubject(course.subjectId);
      items.push({
        id: createScheduleItemId(weekKey, extId, seq++),
        questSetId: extId,
        subjectId: coreSubj,
        title: nextLesson.title,
        tag: `${course.platformName} · ${subjMeta.labelZh}`,
        tier: getBaselineTierForSubject(player, coreSubj),
        dayIndex: 1,
        source: 'external-course',
        kind: 'external',
        externalCourseId: course.id,
        externalLessonId: nextLesson.id,
        externalPlatform: course.platformName,
        externalUrl: nextLesson.url ?? course.baseUrl,
        ...(nextLesson.pairedQuestSetId ? { pairedQuestSetId: nextLesson.pairedQuestSetId } : {}),
      });
      break;
    }
  }

  // Spelling Bee Exam Countdown Autopilot: when a date-bound plan is active without a custom weekly schedule,
  // include today's Spelling Bee prep slot so the child sees it right inside Today's Mission Board.
  const spellingSnapToday = computeSpellingExamSnapshot(player, todayKey);
  if (
    spellingSnapToday &&
    spellingSnapToday.plan.autoScheduleInMissions !== false &&
    spellingSnapToday.daysUntilExam >= 0
  ) {
    const weekday = getWeekdayIndex(now);
    const effectiveDay = (weekday >= 6 ? 5 : weekday) as ScheduleDayIndex;
    const prepId = makeSpellingExamPrepQuestId(effectiveDay);
    if (!usedIds.has(prepId)) {
      usedIds.add(prepId);
      const donePrepRun = player.runHistory.find(
        (r) =>
          r.questSetId === prepId &&
          getLocalDateKey(new Date(r.completedAt)) === todayKey,
      );
      const isPrepDoneToday = Boolean(donePrepRun) || spellingSnapToday.todayProgress.goalMet;
      const doneTimestamp =
        donePrepRun?.completedAt ?? (isPrepDoneToday ? now.toISOString() : undefined);
      items.push({
        id: createScheduleItemId(weekKey, prepId, seq++),
        questSetId: prepId,
        subjectId: 'english',
        title: `🐝 ${spellingSnapToday.plan.title} 每日備賽`,
        tag: isPrepDoneToday
          ? '✅ 今日備賽已完成'
          : spellingSnapToday.daysUntilExam === 0
            ? `🌟 比賽日暖身 · ${spellingSnapToday.dailyQuota.totalTarget} 詞`
            : `倒數 ${spellingSnapToday.daysUntilExam} 天 · ${spellingSnapToday.dailyQuota.totalTarget} 詞`,
        tier: getBaselineTierForSubject(player, 'english'),
        dayIndex: effectiveDay,
        source: 'spelling-prep',
        kind: 'spelling-prep',
        ...(doneTimestamp ? { completedAt: doneTimestamp } : {}),
      });
    }
  }

  return items;
}

export interface TestOutQuestion {
  id: string;
  prompt: string;
  subHint?: string;
  visual?: MathVisualSpec;
  choices: string[];
  correctAnswer: string;
}

export interface TestOutQuizSpec {
  questSetId: string;
  subjectId: SubjectId;
  title: string;
  tier: DifficultyTier;
  kind: 'static' | 'math';
  wordsInSet: string[];
  questions: TestOutQuestion[];
}

function shuffleArray<T>(arr: readonly T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Bonus Idea A: Builds a 3-question no-hint Skip Ahead / Test-Out mastery quiz
 * for English Word Sets, Chinese Word Sets, or Core Math Units.
 * Must score 3/3 (100%) to test out and immediately advance to newer lessons.
 */
export function buildTestOutQuiz(
  questSetId: string,
  rng: () => number = Math.random,
): TestOutQuizSpec | null {
  // 1. English Word Set
  const enSet = BUILTIN_WORD_SETS.find((s) => s.id === questSetId);
  if (enSet && enSet.words.length >= 3) {
    const tierWords = BUILTIN_WORD_SETS.filter((s) => s.tier === enSet.tier).flatMap((s) => s.words);
    const allWords = BUILTIN_WORD_SETS.flatMap((s) => s.words);
    const chosen = shuffleArray(enSet.words, rng).slice(0, 3);
    const questions: TestOutQuestion[] = chosen.map((w, idx) => {
      const targetMulti = w.word.trim().includes(' ');
      const picked: string[] = [];
      const addFrom = (list: typeof allWords) => {
        for (const cand of shuffleArray(list, rng)) {
          if (picked.length >= 3) break;
          if (
            cand.word.toLowerCase() === w.word.toLowerCase() ||
            picked.some((p) => p.toLowerCase() === cand.word.toLowerCase())
          ) {
            continue;
          }
          picked.push(cand.word);
        }
      };
      addFrom(
        tierWords.filter(
          (c) => c.partOfSpeech === w.partOfSpeech && c.word.trim().includes(' ') === targetMulti,
        ),
      );
      addFrom(
        allWords.filter(
          (c) => c.partOfSpeech === w.partOfSpeech && c.word.trim().includes(' ') === targetMulti,
        ),
      );
      addFrom(tierWords);
      return {
        id: `to-en-${idx}-${w.word}`,
        prompt: `Which word matches: "${w.definition}"?`,
        subHint: w.partOfSpeech && w.partOfSpeech !== 'word' ? `Part of speech: ${w.partOfSpeech}` : undefined,
        choices: shuffleArray([w.word, ...picked], rng),
        correctAnswer: w.word,
      };
    });
    return {
      questSetId: enSet.id,
      subjectId: 'english',
      title: enSet.title,
      tier: enSet.tier,
      kind: 'static',
      wordsInSet: enSet.words.map((w) => w.word),
      questions,
    };
  }

  // 2. Chinese Word Set
  const zhSet = BUILTIN_CHINESE_SETS.find((s) => s.id === questSetId);
  if (zhSet && zhSet.words.length >= 3) {
    const tierWords = BUILTIN_CHINESE_SETS.filter((s) => s.tier === zhSet.tier).flatMap((s) => s.words);
    const allWords = BUILTIN_CHINESE_SETS.flatMap((s) => s.words);
    const chosen = shuffleArray(zhSet.words, rng).slice(0, 3);
    const questions: TestOutQuestion[] = chosen.map((w, idx) => {
      const picked: string[] = [];
      const addFrom = (list: typeof allWords) => {
        for (const cand of shuffleArray(list, rng)) {
          if (picked.length >= 3) break;
          if (cand.word === w.word || picked.includes(cand.word)) continue;
          picked.push(cand.word);
        }
      };
      addFrom(
        tierWords.filter((c) => c.partOfSpeech === w.partOfSpeech && c.word.length === w.word.length),
      );
      addFrom(
        allWords.filter((c) => c.partOfSpeech === w.partOfSpeech && c.word.length === w.word.length),
      );
      addFrom(tierWords.filter((c) => c.word.length === w.word.length));
      addFrom(tierWords);
      const safeBridge = stripHanziSpoilerHint(w.plainBridge, w.word);
      const prompt = safeBridge
        ? `哪個詞語的意思是：「${safeBridge}」？`
        : w.sprintSentence?.includes('___')
          ? w.sprintSentence
          : w.contextSentence.replace(w.word, '___');
      return {
        id: `to-zh-${idx}-${w.word}`,
        prompt,
        choices: shuffleArray([w.word, ...picked], rng),
        correctAnswer: w.word,
      };
    });
    return {
      questSetId: zhSet.id,
      subjectId: 'chinese',
      title: zhSet.title,
      tier: zhSet.tier,
      kind: 'static',
      wordsInSet: zhSet.words.map((w) => w.word),
      questions,
    };
  }

  // 3. Core Math Unit (dynamic fresh numbers + visuals!)
  const mathSet = BUILTIN_MATH_SETS.find((m) => m.id === questSetId);
  if (mathSet) {
    const plan = buildMathRun(mathSet, rng);
    const combined = [...plan.sprintQuestions.slice(0, 2), ...plan.challengeQuestions.slice(0, 1)];
    const selected =
      combined.length >= 3 ? combined.slice(0, 3) : plan.sprintQuestions.slice(0, 3);
    if (selected.length < 3) return null;
    const questions: TestOutQuestion[] = selected.map((q, idx) => ({
      id: `to-math-${idx}-${q.id}`,
      prompt: q.promptText,
      visual:
        ('revealVisualOnFeedback' in q && q.revealVisualOnFeedback) ||
        q.item.revealVisualOnFeedback
          ? undefined
          : q.visual,
      choices: q.choices,
      correctAnswer: q.correctAnswer,
    }));
    return {
      questSetId: mathSet.id,
      subjectId: 'math',
      title: mathSet.title,
      tier: mathSet.tier,
      kind: 'math',
      wordsInSet: mathSet.items.map((it) => it.skillLabel),
      questions,
    };
  }

  return null;
}
