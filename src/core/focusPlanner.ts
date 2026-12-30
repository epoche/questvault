import type { FocusTrackId, PlayerState, SubjectId } from './types';
import {
  FOCUS_TRACK_CATALOG,
  MAX_WEEKLY_FOCUS_TRACKS,
  sanitizeFocusTracks,
  VALID_FOCUS_TRACK_IDS,
  type FocusTrackMeta,
} from './focusTrackMeta';
import { BUILTIN_CHAPTER_SERIES } from '../subjects/chinese/chapterStories';
import type { ChapterSeries } from '../subjects/chinese/chapterTypes';
import { customChineseRecordToWordSet } from '../subjects/chinese/chineseCustomParser';
import { BUILTIN_CHINESE_RHETORIC_SETS } from '../subjects/chinese/chineseRhetoricSets';
import { BUILTIN_LOOK_ALIKE_SETS, type LookAlikeHanziSet } from '../subjects/chinese/lookAlikeSets';
import { BUILTIN_MEASURE_IDIOM_SETS, type MeasureIdiomSet } from '../subjects/chinese/measureIdiomSets';
import { BUILTIN_RADICAL_FAMILIES, type RadicalFamily } from '../subjects/chinese/radicalFamilies';
import { CHINESE_READING_QUESTS } from '../subjects/chinese/readingQuests';
import {
  BUILTIN_SENTENCE_PATTERN_SETS,
  type SentencePatternSet,
} from '../subjects/chinese/sentencePatternSets';
import { BUILTIN_SHORT_ESSAY_PROMPTS } from '../subjects/chinese/shortEssayPrompts';
import type {
  ChineseRhetoricSet,
  ShortEssayPrompt,
  TypoPunctuationSet,
} from '../subjects/chinese/twPracticalTypes';
import { BUILTIN_TYPO_PUNCTUATION_SETS } from '../subjects/chinese/typoPunctuationSets';
import type { ChineseWordSet } from '../subjects/chinese/types';
import { BUILTIN_CHINESE_SETS } from '../subjects/chinese/wordSets';
import { customRecordToWordSet } from '../subjects/english/customParser';
import { BUILTIN_ENGLISH_CHAPTER_SERIES } from '../subjects/english/englishChapterStories';
import type { EnglishChapterSeries } from '../subjects/english/englishChapterTypes';
import { BUILTIN_FIGURATIVE_SETS, type FigurativeQuestSet } from '../subjects/english/figurativeSets';
import { ENGLISH_GRAMMAR_SETS } from '../subjects/english/grammarSets';
import { ENGLISH_READING_QUESTS } from '../subjects/english/readingQuests';
import { ENGLISH_ROOT_FAMILIES } from '../subjects/english/rootFamilies';
import type { EnglishRootFamily, GrammarRepairSet } from '../subjects/english/rootsGrammarTypes';
import { ENGLISH_SPELLING_SETS, getSpellingItemLookup } from '../subjects/english/spellingSets';
import { customSpellingRecordToSet, type SpellingSet } from '../subjects/english/spellingTypes';
import { BUILTIN_WORD_SETS } from '../subjects/english/wordSets';
import type { WordSet } from '../subjects/english/types';
import {
  EXPLORE_UNIT_META_LIST,
  type ExploreDomain,
  type ExploreUnitId,
} from '../subjects/explore/exploreTypes';
import { ALL_LOGIC_MODULES, type LogicModuleId } from '../subjects/logic/logicTypes';
import { BAR_MODEL_UNITS, type BarModelUnitMeta } from '../subjects/math/barModelEngine';
import { CLOCK_MEASURE_UNITS, type ClockMeasureUnitMeta } from '../subjects/math/clockMeasureEngine';
import { BUILTIN_MATH_SETS } from '../subjects/math/questSets';
import type { MathQuestSet } from '../subjects/math/types';
import type { ReadingQuestSet } from './readingTypes';
import { listPendingSoloChecks } from './soloCheck';

export {
  FOCUS_TRACK_CATALOG,
  MAX_WEEKLY_FOCUS_TRACKS,
  sanitizeFocusTracks,
  VALID_FOCUS_TRACK_IDS,
  type FocusTrackMeta,
};

/**
 * Toggles a Weekly Focus track while strictly enforcing the max-2 limit.
 * Clicking a 3rd track replaces the oldest selection (sliding window of 2) for effortless parent UX.
 */
export function toggleFocusTrack(
  current: readonly FocusTrackId[] | undefined,
  trackId: FocusTrackId,
): FocusTrackId[] {
  const clean = sanitizeFocusTracks(current);
  if (!VALID_FOCUS_TRACK_IDS.has(trackId)) {
    return clean;
  }
  if (clean.includes(trackId)) {
    return clean.filter((id) => id !== trackId);
  }
  if (clean.length < MAX_WEEKLY_FOCUS_TRACKS) {
    return [...clean, trackId];
  }
  return [...clean.slice(1), trackId];
}

export type FocusRecommendationAction =
  | { kind: 'clock-measure'; unit: ClockMeasureUnitMeta }
  | { kind: 'bar-model'; unit: BarModelUnitMeta }
  | { kind: 'chinese-reading'; set: ReadingQuestSet }
  | { kind: 'english-reading'; set: ReadingQuestSet }
  | { kind: 'english-word'; set: WordSet }
  | { kind: 'chinese-word'; set: ChineseWordSet }
  | { kind: 'math-core'; set: MathQuestSet }
  | { kind: 'look-alike'; set: LookAlikeHanziSet }
  | { kind: 'typo-punctuation'; set: TypoPunctuationSet }
  | { kind: 'chinese-rhetoric'; set: ChineseRhetoricSet }
  | { kind: 'short-essay'; prompt: ShortEssayPrompt }
  | { kind: 'measure-idiom'; set: MeasureIdiomSet }
  | { kind: 'radical'; family: RadicalFamily }
  | { kind: 'sentence-pattern'; set: SentencePatternSet }
  | { kind: 'grammar'; set: GrammarRepairSet }
  | { kind: 'english-root'; family: EnglishRootFamily }
  | { kind: 'figurative'; set: FigurativeQuestSet }
  | { kind: 'spelling-set'; set: SpellingSet }
  | { kind: 'spelling-exam-daily-prep'; questSetId: string }
  | { kind: 'chinese-chapter'; series: ChapterSeries }
  | { kind: 'english-chapter'; series: EnglishChapterSeries }
  | { kind: 'logic-lab'; moduleId: LogicModuleId }
  | { kind: 'explore-lab'; domain: ExploreDomain; unitId: ExploreUnitId };

export interface FocusRecommendation {
  trackId: FocusTrackId | 'solo-check';
  isSoloCheck?: boolean;
  badgeEn: string;
  badgeZh: string;
  ctaTitleEn: string;
  ctaTitleZh: string;
  action: FocusRecommendationAction;
}

/**
 * Resolves a questSetId into a concrete launchable FocusRecommendationAction if supported.
 */
export function resolveQuestLaunchAction(
  questSetId: string,
  player?: Pick<PlayerState, 'customWordSets' | 'customSpellingSets'>,
): FocusRecommendationAction | null {
  if (
    questSetId === 'spelling-exam-prep' ||
    questSetId.startsWith('spelling-exam-prep:')
  ) {
    return { kind: 'spelling-exam-daily-prep', questSetId };
  }

  const enWord = BUILTIN_WORD_SETS.find((s) => s.id === questSetId);
  if (enWord) return { kind: 'english-word', set: enWord };

  const enRead = ENGLISH_READING_QUESTS.find((s) => s.id === questSetId);
  if (enRead) return { kind: 'english-reading', set: enRead };

  const enGram = ENGLISH_GRAMMAR_SETS.find((s) => s.id === questSetId);
  if (enGram) return { kind: 'grammar', set: enGram };

  const enRoot = ENGLISH_ROOT_FAMILIES.find((f) => f.id === questSetId);
  if (enRoot) return { kind: 'english-root', family: enRoot };

  const enFig = BUILTIN_FIGURATIVE_SETS.find((s) => s.id === questSetId);
  if (enFig) return { kind: 'figurative', set: enFig };

  const spelling = ENGLISH_SPELLING_SETS.find((s) => s.id === questSetId);
  if (spelling) return { kind: 'spelling-set', set: spelling };

  const enChapter = BUILTIN_ENGLISH_CHAPTER_SERIES.find(
    (s) => s.id === questSetId || s.episodes.some((ep) => ep.id === questSetId),
  );
  if (enChapter) return { kind: 'english-chapter', series: enChapter };

  const zhWord = BUILTIN_CHINESE_SETS.find((s) => s.id === questSetId);
  if (zhWord) return { kind: 'chinese-word', set: zhWord };

  const zhRead = CHINESE_READING_QUESTS.find((s) => s.id === questSetId);
  if (zhRead) return { kind: 'chinese-reading', set: zhRead };

  const zhChapter = BUILTIN_CHAPTER_SERIES.find(
    (s) => s.id === questSetId || s.episodes.some((ep) => ep.id === questSetId),
  );
  if (zhChapter) return { kind: 'chinese-chapter', series: zhChapter };

  const zhLook = BUILTIN_LOOK_ALIKE_SETS.find((s) => s.id === questSetId);
  if (zhLook) return { kind: 'look-alike', set: zhLook };

  const zhTypo = BUILTIN_TYPO_PUNCTUATION_SETS.find((s) => s.id === questSetId);
  if (zhTypo) return { kind: 'typo-punctuation', set: zhTypo };

  const zhRhetoric = BUILTIN_CHINESE_RHETORIC_SETS.find((s) => s.id === questSetId);
  if (zhRhetoric) return { kind: 'chinese-rhetoric', set: zhRhetoric };

  const zhEssay = BUILTIN_SHORT_ESSAY_PROMPTS.find((p) => p.id === questSetId);
  if (zhEssay) return { kind: 'short-essay', prompt: zhEssay };

  const zhMeasure = BUILTIN_MEASURE_IDIOM_SETS.find((s) => s.id === questSetId);
  if (zhMeasure) return { kind: 'measure-idiom', set: zhMeasure };

  const zhRad = BUILTIN_RADICAL_FAMILIES.find((f) => f.id === questSetId);
  if (zhRad) return { kind: 'radical', family: zhRad };

  const zhPat = BUILTIN_SENTENCE_PATTERN_SETS.find((s) => s.id === questSetId);
  if (zhPat) return { kind: 'sentence-pattern', set: zhPat };

  const mathCore = BUILTIN_MATH_SETS.find((m) => m.id === questSetId);
  if (mathCore) return { kind: 'math-core', set: mathCore };

  const bar = BAR_MODEL_UNITS.find((u) => u.id === questSetId);
  if (bar) return { kind: 'bar-model', unit: bar };

  const clock = CLOCK_MEASURE_UNITS.find((u) => u.id === questSetId);
  if (clock) return { kind: 'clock-measure', unit: clock };

  const logicRawId = questSetId.startsWith('logic-') ? questSetId.slice(6) : questSetId;
  const logicMod = ALL_LOGIC_MODULES.find((m) => m.id === logicRawId);
  if (logicMod) return { kind: 'logic-lab', moduleId: logicMod.id };

  const exploreUnit = EXPLORE_UNIT_META_LIST.find((u) => u.id === questSetId);
  if (exploreUnit) {
    return { kind: 'explore-lab', domain: exploreUnit.domain, unitId: exploreUnit.id };
  }

  // Player-created custom word & spelling lists
  const customWord = (player?.customWordSets ?? []).find((c) => c.id === questSetId);
  if (customWord) {
    if (customWord.subjectId === 'chinese') {
      return { kind: 'chinese-word', set: customChineseRecordToWordSet(customWord) };
    }
    return { kind: 'english-word', set: customRecordToWordSet(customWord) };
  }

  const customSpelling = (player?.customSpellingSets ?? []).find((c) => c.id === questSetId);
  if (customSpelling) {
    return {
      kind: 'spelling-set',
      set: customSpellingRecordToSet(customSpelling, getSpellingItemLookup()),
    };
  }

  return null;
}

/**
 * Picks a pending Solo Verification quest (previously completed with parent guidance)
 * to surface on HomeView's primary Hero CTA with a 100% reward encouragement badge.
 * Prefers entries matching the active subject tab, falling back to any pending entry.
 */
export function pickSoloCheckRecommendation(
  player: PlayerState,
  activeSubjectId: SubjectId,
): FocusRecommendation | null {
  const pending = listPendingSoloChecks(player);
  if (pending.length === 0) return null;

  const sameSubject = pending.filter((p) => p.subjectId === activeSubjectId);
  const ordered = [...sameSubject, ...pending.filter((p) => p.subjectId !== activeSubjectId)];

  for (const item of ordered) {
    const action = resolveQuestLaunchAction(item.questSetId, player);
    if (!action) continue;
    return {
      trackId: 'solo-check',
      isSoloCheck: true,
      badgeEn: '⭐ Solo Check · 100%',
      badgeZh: '⭐ 獨立挑戰 · 100%',
      ctaTitleEn: `Solo Retry: ${item.title}`,
      ctaTitleZh: `獨立挑戰：${item.title}`,
      action,
    };
  }
  return null;
}

function lastPlayedTimestamp(
  player: PlayerState,
  questSetId: string,
  idPrefix?: string,
): number {
  if (!Array.isArray(player.runHistory)) return -Infinity;
  const prefixed = idPrefix ? `${idPrefix}${questSetId}` : null;
  let latest = -Infinity;
  for (const run of player.runHistory) {
    if (!run || typeof run !== 'object') continue;
    if (run.questSetId !== questSetId && (!prefixed || run.questSetId !== prefixed)) continue;
    const ts = typeof run.completedAt === 'string' ? Date.parse(run.completedAt) : NaN;
    if (Number.isFinite(ts) && ts > latest) {
      latest = ts;
    }
  }
  return latest;
}

function lastPlayedForTrack(player: PlayerState, trackId: FocusTrackId): number {
  if (!Array.isArray(player.runHistory)) return -Infinity;
  let latest = -Infinity;
  for (const run of player.runHistory) {
    if (!run || typeof run !== 'object' || typeof run.questSetId !== 'string') continue;
    const qid = run.questSetId;
    const matches =
      (trackId === 'clock-measure' && CLOCK_MEASURE_UNITS.some((u) => u.id === qid)) ||
      (trackId === 'math-bar' && BAR_MODEL_UNITS.some((u) => u.id === qid)) ||
      (trackId === 'chinese-reading' && CHINESE_READING_QUESTS.some((s) => s.id === qid)) ||
      (trackId === 'english-ela' && BUILTIN_WORD_SETS.some((s) => s.id === qid)) ||
      (trackId === 'logic-spatial' &&
        (qid.startsWith('logic-') || ALL_LOGIC_MODULES.some((m) => m.id === qid))) ||
      (trackId === 'explore-tw' && EXPLORE_UNIT_META_LIST.some((u) => u.id === qid));
    if (!matches) continue;
    const ts = typeof run.completedAt === 'string' ? Date.parse(run.completedAt) : NaN;
    if (Number.isFinite(ts) && ts > latest) {
      latest = ts;
    }
  }
  return latest;
}

function pickLeastRecentlyPlayed<T extends { id: string }>(
  items: readonly T[],
  player: PlayerState,
  idPrefix?: string,
): T {
  let best = items[0];
  let bestTs = lastPlayedTimestamp(player, best.id, idPrefix);
  for (let i = 1; i < items.length; i += 1) {
    const ts = lastPlayedTimestamp(player, items[i].id, idPrefix);
    if (ts < bestTs) {
      best = items[i];
      bestTs = ts;
    }
  }
  return best;
}

function buildRecommendationForTrack(
  player: PlayerState,
  trackId: FocusTrackId,
): FocusRecommendation {
  const badgeEn = '🎯 Weekly Focus';
  const badgeZh = '🎯 本週重點';

  switch (trackId) {
    case 'clock-measure': {
      const done = new Set(player.completedClockMeasureIds ?? []);
      const next =
        CLOCK_MEASURE_UNITS.find((u) => !done.has(u.id)) ??
        pickLeastRecentlyPlayed(CLOCK_MEASURE_UNITS, player);
      return {
        trackId,
        badgeEn,
        badgeZh,
        ctaTitleEn: `Play ${next.title}`,
        ctaTitleZh: `開始 ${next.zhTitle}`,
        action: { kind: 'clock-measure', unit: next },
      };
    }

    case 'math-bar': {
      const done = new Set(player.completedBarModelIds ?? []);
      const next =
        BAR_MODEL_UNITS.find((u) => !done.has(u.id)) ??
        pickLeastRecentlyPlayed(BAR_MODEL_UNITS, player);
      return {
        trackId,
        badgeEn,
        badgeZh,
        ctaTitleEn: `Play ${next.title}`,
        ctaTitleZh: `畫圖解題 · ${next.title}`,
        action: { kind: 'bar-model', unit: next },
      };
    }

    case 'chinese-reading': {
      const done = new Set(player.completedQuestSetIds ?? []);
      const zhTier = player.subjectTiers?.chinese ?? player.activeTier ?? 1;
      const tierPreferred = CHINESE_READING_QUESTS.filter((s) => s.tier === zhTier);
      const next =
        tierPreferred.find((s) => !done.has(s.id)) ??
        CHINESE_READING_QUESTS.find((s) => !done.has(s.id)) ??
        pickLeastRecentlyPlayed(CHINESE_READING_QUESTS, player);
      return {
        trackId,
        badgeEn,
        badgeZh,
        ctaTitleEn: `Read ${next.title}`,
        ctaTitleZh: `閱讀 ${next.title}`,
        action: { kind: 'chinese-reading', set: next },
      };
    }

    case 'english-ela': {
      const done = new Set(player.completedQuestSetIds ?? []);
      const enTier = player.subjectTiers?.english ?? player.activeTier ?? 1;
      const tierPreferred = BUILTIN_WORD_SETS.filter((s) => s.tier === enTier);
      const next =
        tierPreferred.find((s) => !done.has(s.id)) ??
        BUILTIN_WORD_SETS.find((s) => !done.has(s.id)) ??
        pickLeastRecentlyPlayed(BUILTIN_WORD_SETS, player);
      return {
        trackId,
        badgeEn,
        badgeZh,
        ctaTitleEn: `Play ${next.title}`,
        ctaTitleZh: `開始 ${next.title}`,
        action: { kind: 'english-word', set: next },
      };
    }

    case 'logic-spatial': {
      const done = new Set(player.completedLogicModuleIds ?? []);
      const nextMod =
        ALL_LOGIC_MODULES.find((m) => !done.has(m.id)) ??
        pickLeastRecentlyPlayed(ALL_LOGIC_MODULES, player, 'logic-');
      return {
        trackId,
        badgeEn,
        badgeZh,
        ctaTitleEn: `Logic Lab · ${nextMod.enTitle}`,
        ctaTitleZh: `邏輯館 · ${nextMod.zhTitle}`,
        action: { kind: 'logic-lab', moduleId: nextMod.id },
      };
    }

    case 'explore-tw': {
      const done = new Set(player.completedExploreUnitIds ?? []);
      const prefTier = player.subjectTiers?.chinese ?? player.activeTier ?? 3;
      const tierUnits = EXPLORE_UNIT_META_LIST.filter((u) => u.tier === prefTier);
      const nextUnit =
        tierUnits.find((u) => !done.has(u.id)) ??
        EXPLORE_UNIT_META_LIST.find((u) => !done.has(u.id)) ??
        pickLeastRecentlyPlayed(EXPLORE_UNIT_META_LIST, player);
      const prefix = nextUnit.domain === 'science' ? '自然' : '社會';
      return {
        trackId,
        badgeEn,
        badgeZh,
        ctaTitleEn: `Explore · ${nextUnit.englishTag}`,
        ctaTitleZh: `${prefix}探索 · ${nextUnit.title}`,
        action: { kind: 'explore-lab', domain: nextUnit.domain, unitId: nextUnit.id },
      };
    }
  }
}

function trackMatchesSubject(trackId: FocusTrackId, subjectId: SubjectId): boolean {
  if (subjectId === 'math') {
    return trackId === 'clock-measure' || trackId === 'math-bar' || trackId === 'logic-spatial';
  }
  if (subjectId === 'chinese') {
    return trackId === 'chinese-reading' || trackId === 'explore-tw';
  }
  if (subjectId === 'english') {
    return trackId === 'english-ela';
  }
  return false;
}

/**
 * Pure recommendation engine for HomeView's HeroStage primary CTA.
 * Priority:
 * 1. Pending Solo Verification quests (guided-with-parent quests awaiting independent retry).
 * 2. Parent Weekly Focus tracks (1–2 auto-pilot tracks matching active tab or least recently played).
 * 3. Returns null when neither is active (preserving default subject flow).
 */
export function pickFocusRecommendation(
  player: PlayerState,
  activeSubjectId: SubjectId,
): FocusRecommendation | null {
  const soloRec = pickSoloCheckRecommendation(player, activeSubjectId);
  if (soloRec) return soloRec;

  const tracks = sanitizeFocusTracks(player.weeklyFocusTracks);
  if (tracks.length === 0) return null;

  const matched = tracks.filter((t) => trackMatchesSubject(t, activeSubjectId));
  const candidates = matched.length > 0 ? matched : tracks;
  let chosenTrack = candidates[0];
  let oldestTs = lastPlayedForTrack(player, chosenTrack);
  for (let i = 1; i < candidates.length; i += 1) {
    const ts = lastPlayedForTrack(player, candidates[i]);
    if (ts < oldestTs) {
      chosenTrack = candidates[i];
      oldestTs = ts;
    }
  }
  return buildRecommendationForTrack(player, chosenTrack);
}
