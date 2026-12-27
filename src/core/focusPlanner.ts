import type { FocusTrackId, PlayerState, SubjectId } from './types';
import {
  FOCUS_TRACK_CATALOG,
  MAX_WEEKLY_FOCUS_TRACKS,
  sanitizeFocusTracks,
  VALID_FOCUS_TRACK_IDS,
  type FocusTrackMeta,
} from './focusTrackMeta';
import { CHINESE_READING_QUESTS } from '../subjects/chinese/readingQuests';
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
import type { ReadingQuestSet } from './readingTypes';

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
  | { kind: 'english-word'; set: WordSet }
  | { kind: 'logic-lab'; moduleId: LogicModuleId }
  | { kind: 'explore-lab'; domain: ExploreDomain; unitId: ExploreUnitId };

export interface FocusRecommendation {
  trackId: FocusTrackId;
  badgeEn: string;
  badgeZh: string;
  ctaTitleEn: string;
  ctaTitleZh: string;
  action: FocusRecommendationAction;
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
 * Returns null when no Weekly Focus tracks are enabled (preserving default subject flow).
 * When 1–2 focus tracks are enabled:
 * - Prefers tracks matching the currently viewed subject tab (`explore-tw` matches Chinese,
 *   `logic-spatial` matches Math so cross-subject labs are never permanently shadowed!).
 * - When multiple candidate tracks qualify (or none match the current tab), picks whichever
 *   configured focus track was played least recently so both tracks alternate fairly.
 */
export function pickFocusRecommendation(
  player: PlayerState,
  activeSubjectId: SubjectId,
): FocusRecommendation | null {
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
