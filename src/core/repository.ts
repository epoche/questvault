import { ALL_EXPLORE_UNIT_IDS } from '../subjects/explore/exploreTypes';
import { ALL_LOGIC_MODULES } from '../subjects/logic/logicTypes';
import { VALID_CLOCK_MEASURE_UNIT_IDS } from '../subjects/math/clockMeasureUnitIds';
import { ADVENTURE_REWARD_DECOR_IDS, DATE_KEY_RE } from './adventureMap';
import {
  foldDelayedReviewsIntoArchivedLog,
  foldExternalCourseIntoArchivedLog,
  foldRunsIntoArchivedLog,
  sanitizeArchivedDailyLog,
} from './dailyLedger';
import {
  hashParentPin,
  ISO_WEEK_KEY_RE,
  PARENT_PIN_HASH_RE,
  PARENT_RECOVERY_HASH_RE,
} from './playerHelpers';
import { createInitialPlayerState } from './economy';
import { getCollectibleById, getPackById, STARTER_COLLECTIBLE_ID } from './packs';
import {
  CRITTER_ROOM_MAX_DECOR,
  CRITTER_ROOM_THEMES,
  LOCKED_BY_DEFAULT_DECOR_IDS,
  VALID_CRITTER_ROOM_THEME_IDS,
  VALID_ROOM_DECOR_IDS,
} from './roomCatalog';
import { MAX_ROOM_PRESETS_PER_THEME } from './roomShop';
import {
  isValidExternalDateKey,
  MAX_DELAYED_REVIEWS,
  MAX_EXTERNAL_COURSES,
  sanitizeDelayedReviewItem,
  sanitizeExternalCourseTrack,
  sanitizeReturnTaiwanBlueprint,
} from './externalCourses';
import { sanitizeWeeklyReportEmailConfig } from './weeklyReportConfig';
import {
  sanitizeCustomExamQuestions,
  sanitizeSeenExamFingerprints,
  sanitizeWeeklyExamConfig,
  sanitizeWeeklyExamHistory,
  sanitizeWeeklyMistakeEvents,
} from './exam/weeklyExamLedger';
import {
  MAX_ITEMS_PER_WEEKLY_SCHEDULE,
  MAX_STORED_WEEKLY_SCHEDULES,
  sanitizeScheduleItem,
  VALID_SCHEDULE_PACES,
} from './weeklySchedule';
import {
  isValidSpellingDateKey,
  MAX_SPELLING_MOCK_HISTORY,
  normalizeSpellingWordKey,
} from '../subjects/english/spellingStateHelpers';
import {
  CUSTOM_SPELLING_WORD_RE,
  escapeSpellingRegExp,
  MAX_COMPETITION_SPELLING_WORDS,
  MAX_WEEKLY_SPELLING_WORDS,
  sanitizeCustomSyllables,
} from '../subjects/english/spellingTypes';
import type {
  AdventureMilestoneDays,
  CritterRoomLayout,
  CritterRoomThemeId,
  DifficultyTier,
  HandwritingRecord,
  HandwritingSource,
  PackId,
  PlayerState,
  RoomLayoutPreset,
  SchedulePaceId,
  ScheduleRolloverPolicy,
  SpellingExamMilestonePct,
  SpellingExamPlan,
  SpellingExamScopeMode,
  SpellingMockBeeResult,
  SpellingPronouncerAccentFilter,
  SpellingPronouncerVoicePref,
  SubjectId,
  WeeklySchedule,
} from './types';

export const STORAGE_KEY = 'questvault.player.v1';
export const ROLLBACK_STORAGE_KEY = 'questvault.player.backup.prev';
export const MAX_RUN_HISTORY = 400;
export const MAX_HANDWRITING_LOG = 80;
const VALID_HANDWRITING_SOURCES = new Set<string>(['vocab', 'look-alike', 'custom', 'practice-book']);

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export interface RepositoryLoadDiagnostics {
  recoveredFromRollback?: boolean;
  corruptRawBackup?: string;
}

export type SaveResult =
  | { ok: true; compacted?: boolean; compactedState?: PlayerState }
  | { ok: false; error: string };

export interface PlayerRepository {
  load(): PlayerState;
  save(state: PlayerState): SaveResult;
  getDiagnostics?(): RepositoryLoadDiagnostics;
  clearCorruptLock?(): void;
}

function sanitizePlayerState(raw: unknown): PlayerState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1 || typeof obj.tokens !== 'number' || !obj.vault || typeof obj.vault !== 'object') {
    return null;
  }

  const rawName = typeof obj.displayName === 'string' ? obj.displayName.trim().slice(0, 32) : '';
  const base = createInitialPlayerState(rawName || 'Player');

  const sanitizedVault: Record<string, number> = { [STARTER_COLLECTIBLE_ID]: 1 };
  for (const [id, count] of Object.entries(obj.vault as Record<string, unknown>)) {
    if (typeof count === 'number' && count > 0 && Number.isFinite(count) && getCollectibleById(id)) {
      sanitizedVault[id] = Math.floor(count);
    }
  }

  const equipped =
    typeof obj.equippedCollectibleId === 'string' && (sanitizedVault[obj.equippedCollectibleId] ?? 0) > 0
      ? obj.equippedCollectibleId
      : STARTER_COLLECTIBLE_ID;

  const safeTokens =
    Number.isFinite(obj.tokens) && obj.tokens >= 0 ? Math.floor(obj.tokens) : base.tokens;

  const isRecord = (v: unknown): v is Record<string, unknown> => Boolean(v && typeof v === 'object');
  const isValidTier = (v: unknown): v is DifficultyTier =>
    v === 1 || v === 2 || v === 3 || v === 4 || v === 5;
  const rawTier = obj.activeTier;
  const activeTier: DifficultyTier = isValidTier(rawTier) ? rawTier : base.activeTier;

  // Pre-sanitize runHistory, externalCourses, and delayedReviews up to safe upper bounds so
  // any overflow past MAX_* is folded into archivedDailyLog (preserving 2-year history).
  const allSanitizedRuns: PlayerState['runHistory'] = Array.isArray(obj.runHistory)
    ? (obj.runHistory
        .slice(0, 5000)
        .filter((r) => isRecord(r) && typeof r.id === 'string')
        .map((r) => {
          const subj: SubjectId =
            r.subjectId === 'english' || r.subjectId === 'math' || r.subjectId === 'chinese'
              ? r.subjectId
              : 'english';
          const acc =
            typeof r.accuracyPct === 'number' && Number.isFinite(r.accuracyPct)
              ? Math.max(0, Math.min(100, Math.round(r.accuracyPct)))
              : 0;
          const tok =
            typeof r.tokensEarned === 'number' && Number.isFinite(r.tokensEarned)
              ? Math.max(0, Math.floor(r.tokensEarned))
              : 0;
          const maxCombo =
            typeof r.maxCombo === 'number' && Number.isFinite(r.maxCombo)
              ? Math.max(0, Math.floor(r.maxCombo))
              : 0;
          const completedAt =
            typeof r.completedAt === 'string' && Number.isFinite(Date.parse(r.completedAt))
              ? r.completedAt
              : new Date(0).toISOString();
          const tier = isValidTier(r.tier) ? r.tier : undefined;
          const durationSec =
            typeof r.durationSec === 'number' && Number.isFinite(r.durationSec) && r.durationSec > 0
              ? Math.min(7200, Math.round(r.durationSec))
              : undefined;
          const assisted = r.assisted === true ? true : undefined;
          const zhuyinOn =
            subj === 'chinese' && typeof r.zhuyinOn === 'boolean' ? r.zhuyinOn : undefined;
          return {
            id: r.id as string,
            subjectId: subj,
            questSetId: typeof r.questSetId === 'string' ? r.questSetId : (r.id as string),
            questSetTitle: typeof r.questSetTitle === 'string' ? r.questSetTitle : 'Quest',
            tokensEarned: tok,
            maxCombo,
            accuracyPct: acc,
            completedAt,
            ...(assisted ? { assisted: true } : {}),
            ...(tier ? { tier } : {}),
            ...(durationSec ? { durationSec } : {}),
            ...(typeof zhuyinOn === 'boolean' ? { zhuyinOn } : {}),
          };
        }) as PlayerState['runHistory'])
    : [];
  const keptRunHistory = allSanitizedRuns.slice(0, MAX_RUN_HISTORY);
  const evictedRunHistory = allSanitizedRuns.slice(MAX_RUN_HISTORY);

  const allSanitizedExternalCourses: NonNullable<PlayerState['externalCourses']> = [];
  if (Array.isArray(obj.externalCourses)) {
    const seenCourseIds = new Set<string>();
    for (const rawC of obj.externalCourses.slice(0, 64)) {
      const track = sanitizeExternalCourseTrack(rawC);
      if (!track || seenCourseIds.has(track.id)) continue;
      seenCourseIds.add(track.id);
      allSanitizedExternalCourses.push(track);
    }
  }
  const keptExternalCourses = allSanitizedExternalCourses.slice(0, MAX_EXTERNAL_COURSES);
  const evictedExternalCourses = allSanitizedExternalCourses.slice(MAX_EXTERNAL_COURSES);

  const allSanitizedDelayedReviews: NonNullable<PlayerState['delayedReviews']> = [];
  if (Array.isArray(obj.delayedReviews)) {
    const seenRevIds = new Set<string>();
    for (const rawR of obj.delayedReviews.slice(0, 2000)) {
      const item = sanitizeDelayedReviewItem(rawR);
      if (!item || seenRevIds.has(item.id)) continue;
      seenRevIds.add(item.id);
      allSanitizedDelayedReviews.push(item);
    }
  }
  const keptDelayedReviews = allSanitizedDelayedReviews.slice(0, MAX_DELAYED_REVIEWS);
  const evictedDelayedReviews = allSanitizedDelayedReviews.slice(MAX_DELAYED_REVIEWS);

  let mergedArchivedDailyLog = sanitizeArchivedDailyLog(obj.archivedDailyLog);
  if (evictedRunHistory.length > 0) {
    mergedArchivedDailyLog = foldRunsIntoArchivedLog(mergedArchivedDailyLog, evictedRunHistory);
  }
  for (const evictedCourse of evictedExternalCourses) {
    mergedArchivedDailyLog = foldExternalCourseIntoArchivedLog(mergedArchivedDailyLog, evictedCourse);
  }
  if (evictedDelayedReviews.length > 0) {
    mergedArchivedDailyLog = foldDelayedReviewsIntoArchivedLog(
      mergedArchivedDailyLog,
      evictedDelayedReviews,
    );
  }

  const sanitizedMastery: PlayerState['wordMastery'] = {};
  if (isRecord(obj.wordMastery)) {
    for (const [k, v] of Object.entries(obj.wordMastery)) {
      if (
        isRecord(v) &&
        typeof v.word === 'string' &&
        typeof v.seen === 'number' &&
        typeof v.correctFirstTry === 'number' &&
        typeof v.missed === 'number'
      ) {
        const recTier: DifficultyTier = isValidTier(v.tier) ? v.tier : 2;
        const recSubject =
          v.subjectId === 'english' || v.subjectId === 'math' || v.subjectId === 'chinese'
            ? v.subjectId
            : 'english';
        sanitizedMastery[k] = {
          word: v.word,
          subjectId: recSubject,
          tier: recTier,
          seen: Math.max(0, Math.floor(v.seen)),
          correctFirstTry: Math.max(0, Math.floor(v.correctFirstTry)),
          missed: Math.max(0, Math.floor(v.missed)),
          usedInWriting: typeof v.usedInWriting === 'number' ? Math.max(0, Math.floor(v.usedInWriting)) : 0,
          lastSeenAt: typeof v.lastSeenAt === 'string' ? v.lastSeenAt : new Date().toISOString(),
          ...(typeof v.lastMissedAt === 'string' ? { lastMissedAt: v.lastMissedAt } : {}),
          ...(typeof v.srsLevel === 'number' && Number.isFinite(v.srsLevel)
            ? { srsLevel: Math.max(0, Math.min(4, Math.floor(v.srsLevel))) }
            : {}),
          ...(typeof v.nextReviewAt === 'string' ? { nextReviewAt: v.nextReviewAt } : {}),
        };
      }
    }
  }

  const sanitizedShinyVault: Record<string, boolean> = {};
  if (isRecord(obj.shinyVault)) {
    for (const [id, isShiny] of Object.entries(obj.shinyVault)) {
      if (isShiny === true && (sanitizedVault[id] ?? 0) > 0 && getCollectibleById(id)) {
        sanitizedShinyVault[id] = true;
      }
    }
  }

  let sanitizedDailyQuest: PlayerState['dailyQuest'] = undefined;
  if (isRecord(obj.dailyQuest) && typeof obj.dailyQuest.dateKey === 'string') {
    const rawSubs = Array.isArray(obj.dailyQuest.completedSubjects)
      ? obj.dailyQuest.completedSubjects.filter(
          (s): s is 'english' | 'math' | 'chinese' =>
            s === 'english' || s === 'math' || s === 'chinese',
        )
      : [];
    sanitizedDailyQuest = {
      dateKey: obj.dailyQuest.dateKey,
      completedSubjects: Array.from(new Set(rawSubs)),
      rewardClaimed: Boolean(obj.dailyQuest.rewardClaimed),
    };
  }

  const sanitizedBlitzHighScores: Partial<Record<'english' | 'math' | 'chinese', number>> = {};
  if (isRecord(obj.blitzHighScores)) {
    for (const subj of ['english', 'math', 'chinese'] as const) {
      const sc = obj.blitzHighScores[subj];
      if (typeof sc === 'number' && Number.isFinite(sc) && sc >= 0) {
        sanitizedBlitzHighScores[subj] = Math.floor(sc);
      }
    }
  }

  let sanitizedBlitzDailyTokens: PlayerState['blitzDailyTokens'] = undefined;
  if (
    isRecord(obj.blitzDailyTokens) &&
    typeof obj.blitzDailyTokens.dateKey === 'string' &&
    typeof obj.blitzDailyTokens.earned === 'number' &&
    Number.isFinite(obj.blitzDailyTokens.earned)
  ) {
    sanitizedBlitzDailyTokens = {
      dateKey: obj.blitzDailyTokens.dateKey,
      earned: Math.max(0, Math.floor(obj.blitzDailyTokens.earned)),
    };
  }

  const sanitizedCafeHighScores: Partial<Record<'english' | 'math' | 'chinese', number>> = {};
  if (isRecord(obj.cafeHighScores)) {
    for (const subj of ['english', 'math', 'chinese'] as const) {
      const sc = obj.cafeHighScores[subj];
      if (typeof sc === 'number' && Number.isFinite(sc) && sc >= 0) {
        sanitizedCafeHighScores[subj] = Math.floor(sc);
      }
    }
  }

  const sanitizedFishingHighScores: Partial<Record<'english' | 'math' | 'chinese', number>> = {};
  if (isRecord(obj.fishingHighScores)) {
    for (const subj of ['english', 'math', 'chinese'] as const) {
      const sc = obj.fishingHighScores[subj];
      if (typeof sc === 'number' && Number.isFinite(sc) && sc >= 0) {
        sanitizedFishingHighScores[subj] = Math.floor(sc);
      }
    }
  }

  const sanitizedBossHighScores: Partial<Record<'english' | 'math' | 'chinese', number>> = {};
  if (isRecord(obj.bossHighScores)) {
    for (const subj of ['english', 'math', 'chinese'] as const) {
      const sc = obj.bossHighScores[subj];
      if (typeof sc === 'number' && Number.isFinite(sc) && sc >= 0) {
        sanitizedBossHighScores[subj] = Math.floor(sc);
      }
    }
  }

  const sanitizedTowerHighScores: Partial<Record<'english' | 'math' | 'chinese', number>> = {};
  if (isRecord(obj.towerHighScores)) {
    for (const subj of ['english', 'math', 'chinese'] as const) {
      const sc = obj.towerHighScores[subj];
      if (typeof sc === 'number' && Number.isFinite(sc) && sc >= 0) {
        sanitizedTowerHighScores[subj] = Math.floor(sc);
      }
    }
  }

  let sanitizedArcadeDailyTokens: PlayerState['arcadeDailyTokens'] = undefined;
  if (
    isRecord(obj.arcadeDailyTokens) &&
    typeof obj.arcadeDailyTokens.dateKey === 'string' &&
    typeof obj.arcadeDailyTokens.earned === 'number' &&
    Number.isFinite(obj.arcadeDailyTokens.earned)
  ) {
    sanitizedArcadeDailyTokens = {
      dateKey: obj.arcadeDailyTokens.dateKey,
      earned: Math.max(0, Math.floor(obj.arcadeDailyTokens.earned)),
    };
  }

  let sanitizedDailyQuestClaims: PlayerState['dailyQuestClaims'] = undefined;
  if (
    isRecord(obj.dailyQuestClaims) &&
    typeof obj.dailyQuestClaims.dateKey === 'string' &&
    isRecord(obj.dailyQuestClaims.counts)
  ) {
    const counts: Record<string, number> = {};
    for (const [questId, rawCount] of Object.entries(obj.dailyQuestClaims.counts)) {
      if (typeof rawCount === 'number' && Number.isFinite(rawCount) && rawCount > 0) {
        counts[questId] = Math.floor(rawCount);
      }
    }
    sanitizedDailyQuestClaims = {
      dateKey: obj.dailyQuestClaims.dateKey,
      counts,
    };
  }

  const activeSubjectId =
    obj.activeSubjectId === 'english' ||
    obj.activeSubjectId === 'math' ||
    obj.activeSubjectId === 'chinese'
      ? obj.activeSubjectId
      : 'english';

  const sanitizeTier = (val: unknown, fallback: DifficultyTier): DifficultyTier =>
    isValidTier(val) ? val : fallback;

  const rawSubjTiers = isRecord(obj.subjectTiers) ? obj.subjectTiers : {};
  const subjectTiers = {
    english: sanitizeTier(rawSubjTiers.english, activeTier),
    math: sanitizeTier(rawSubjTiers.math, 2),
    chinese: sanitizeTier(rawSubjTiers.chinese, 2),
  };

  const rawSubjPlacement = isRecord(obj.subjectPlacementCompleted)
    ? obj.subjectPlacementCompleted
    : {};
  const subjectPlacementCompleted = {
    english:
      typeof rawSubjPlacement.english === 'boolean'
        ? rawSubjPlacement.english
        : Boolean(obj.placementCompleted),
    math: Boolean(rawSubjPlacement.math),
    chinese: Boolean(rawSubjPlacement.chinese),
  };

  const rawSubjBoss = isRecord(obj.subjectBossRematchDate) ? obj.subjectBossRematchDate : {};
  const subjectBossRematchDate: Partial<Record<'english' | 'math' | 'chinese', string>> = {};
  if (typeof rawSubjBoss.english === 'string') subjectBossRematchDate.english = rawSubjBoss.english;
  else if (typeof obj.lastBossRematchDate === 'string') {
    subjectBossRematchDate.english = obj.lastBossRematchDate;
  }
  if (typeof rawSubjBoss.math === 'string') subjectBossRematchDate.math = rawSubjBoss.math;
  if (typeof rawSubjBoss.chinese === 'string') subjectBossRematchDate.chinese = rawSubjBoss.chinese;

  const safeStarDust =
    typeof obj.starDust === 'number' && Number.isFinite(obj.starDust) && obj.starDust >= 0
      ? Math.floor(obj.starDust)
      : 0;

  const sanitizedFavorites: string[] = Array.isArray(obj.favoriteCollectibleIds)
    ? Array.from(
        new Set(
          obj.favoriteCollectibleIds.filter(
            (id): id is string =>
              typeof id === 'string' && (sanitizedVault[id] ?? 0) > 0 && Boolean(getCollectibleById(id)),
          ),
        ),
      ).slice(0, 6)
    : [];

  const rawUnlockedLockedDecor = Array.isArray(obj.unlockedRoomDecorIds)
    ? obj.unlockedRoomDecorIds.filter(
        (id): id is string =>
          typeof id === 'string' &&
          (LOCKED_BY_DEFAULT_DECOR_IDS.has(id) ||
            (ADVENTURE_REWARD_DECOR_IDS as readonly string[]).includes(id)),
      )
    : [];
  const unlockedExclusiveSet = new Set(rawUnlockedLockedDecor);

  let sanitizedCritterRoom: PlayerState['critterRoom'] = undefined;
  if (isRecord(obj.critterRoom)) {
    const rawTheme = obj.critterRoom.themeId;
    const themeId: CritterRoomThemeId =
      typeof rawTheme === 'string' &&
      VALID_CRITTER_ROOM_THEME_IDS.has(rawTheme as CritterRoomThemeId)
        ? (rawTheme as CritterRoomThemeId)
        : 'strawberry-cafe';

    const globallyUsedCritters = new Set<string>();

    const sanitizeLayout = (
      rawSlotsInput: unknown,
      rawDecorInput: unknown,
    ): CritterRoomLayout => {
      const rawSlots = Array.isArray(rawSlotsInput) ? rawSlotsInput : [];
      const slots: (string | null)[] = Array.from({ length: 8 }, (_, idx) => {
        const val = rawSlots[idx];
        if (
          typeof val === 'string' &&
          !globallyUsedCritters.has(val) &&
          (sanitizedVault[val] ?? 0) > 0 &&
          Boolean(getCollectibleById(val))
        ) {
          globallyUsedCritters.add(val);
          return val;
        }
        return null;
      });
      const rawDecorIds = Array.isArray(rawDecorInput) ? rawDecorInput : [];
      const decorIds = Array.from(
        new Set(
          rawDecorIds.filter(
            (id): id is string =>
              typeof id === 'string' &&
              VALID_ROOM_DECOR_IDS.has(id) &&
              (!LOCKED_BY_DEFAULT_DECOR_IDS.has(id) || unlockedExclusiveSet.has(id)),
          ),
        ),
      ).slice(0, CRITTER_ROOM_MAX_DECOR);
      return {
        slots,
        ...(decorIds.length > 0 ? { decorIds } : {}),
      };
    };

    const rawRooms = isRecord(obj.critterRoom.rooms)
      ? (obj.critterRoom.rooms as Record<string, unknown>)
      : null;
    const sanitizedRooms: Partial<Record<CritterRoomThemeId, CritterRoomLayout>> = {};

    // Sanitize active room FIRST so any pre-upgrade cross-room duplicates keep the currently viewed room intact
    const rawActiveRoom = rawRooms && isRecord(rawRooms[themeId]) ? rawRooms[themeId] : null;
    const activeLayout = rawActiveRoom
      ? sanitizeLayout(rawActiveRoom.slots, rawActiveRoom.decorIds)
      : sanitizeLayout(obj.critterRoom.slots, obj.critterRoom.decorIds);
    sanitizedRooms[themeId] = activeLayout;

    // Sanitize remaining rooms in deterministic canonical order, deduplicating critters globally across all 8 rooms
    if (rawRooms) {
      for (const theme of CRITTER_ROOM_THEMES) {
        if (theme.id === themeId) continue;
        const rVal = rawRooms[theme.id];
        if (isRecord(rVal)) {
          sanitizedRooms[theme.id] = sanitizeLayout(rVal.slots, rVal.decorIds);
        }
      }
    }

    sanitizedCritterRoom = {
      themeId,
      slots: [...activeLayout.slots],
      ...(activeLayout.decorIds && activeLayout.decorIds.length > 0
        ? { decorIds: [...activeLayout.decorIds] }
        : {}),
      rooms: sanitizedRooms,
    };
  }

  let sanitizedRoomPresets: PlayerState['roomPresets'] = undefined;
  if (isRecord(obj.roomPresets)) {
    const presetsOut: Partial<Record<CritterRoomThemeId, RoomLayoutPreset[]>> = {};
    for (const [themeKey, rawList] of Object.entries(obj.roomPresets)) {
      if (!VALID_CRITTER_ROOM_THEME_IDS.has(themeKey as CritterRoomThemeId) || !Array.isArray(rawList)) {
        continue;
      }
      const seenIds = new Set<string>();
      const validList: RoomLayoutPreset[] = [];
      for (const entry of rawList) {
        if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id.trim()) continue;
        const pid = entry.id.trim().slice(0, 64);
        if (seenIds.has(pid)) continue;
        seenIds.add(pid);
        const name =
          typeof entry.name === 'string' && entry.name.trim()
            ? entry.name.trim().slice(0, 24)
            : `佈置方案 #${validList.length + 1}`;
        const rawSlots = Array.isArray(entry.slots) ? entry.slots : [];
        const seenInPreset = new Set<string>();
        const slots: (string | null)[] = Array.from({ length: 8 }, (_, idx) => {
          const val = rawSlots[idx];
          if (
            typeof val === 'string' &&
            !seenInPreset.has(val) &&
            (sanitizedVault[val] ?? 0) > 0 &&
            Boolean(getCollectibleById(val))
          ) {
            seenInPreset.add(val);
            return val;
          }
          return null;
        });
        const rawDecors = Array.isArray(entry.decorIds) ? entry.decorIds : [];
        const decorIds = Array.from(
          new Set(
            rawDecors.filter(
              (id): id is string =>
                typeof id === 'string' &&
                VALID_ROOM_DECOR_IDS.has(id) &&
                (!LOCKED_BY_DEFAULT_DECOR_IDS.has(id) || unlockedExclusiveSet.has(id)),
            ),
          ),
        ).slice(0, CRITTER_ROOM_MAX_DECOR);
        const savedAt =
          typeof entry.savedAt === 'number' && Number.isFinite(entry.savedAt) && entry.savedAt > 0
            ? Math.floor(entry.savedAt)
            : 0;
        validList.push({
          id: pid,
          name,
          slots,
          decorIds,
          ...(typeof entry.cozyLights === 'boolean' ? { cozyLights: entry.cozyLights } : {}),
          savedAt,
        });
        if (validList.length >= MAX_ROOM_PRESETS_PER_THEME) break;
      }
      if (validList.length > 0) {
        presetsOut[themeKey as CritterRoomThemeId] = validList;
      }
    }
    if (Object.keys(presetsOut).length > 0) {
      sanitizedRoomPresets = presetsOut;
    }
  }

  const sanitizedDailyCritterQuestClaimDate =
    typeof obj.dailyCritterQuestClaimDate === 'string' &&
    DATE_KEY_RE.test(obj.dailyCritterQuestClaimDate)
      ? obj.dailyCritterQuestClaimDate
      : undefined;

  return {
    ...base,
    tokens: safeTokens,
    starDust: safeStarDust,
    activeSubjectId,
    activeTier: subjectTiers.english,
    subjectTiers,
    placementCompleted: subjectPlacementCompleted.english,
    subjectPlacementCompleted,
    equippedCollectibleId: equipped,
    vault: sanitizedVault,
    shinyVault: sanitizedShinyVault,
    favoriteCollectibleIds: sanitizedFavorites,
    ...(sanitizedCritterRoom ? { critterRoom: sanitizedCritterRoom } : {}),
    ...(sanitizedRoomPresets ? { roomPresets: sanitizedRoomPresets } : {}),
    ...(sanitizedDailyCritterQuestClaimDate
      ? { dailyCritterQuestClaimDate: sanitizedDailyCritterQuestClaimDate }
      : {}),
    wordMastery: sanitizedMastery,
    completedQuestSetIds: Array.isArray(obj.completedQuestSetIds)
      ? Array.from(
          new Set(obj.completedQuestSetIds.filter((id): id is string => typeof id === 'string')),
        )
      : [],
    completedRadicalIds: Array.isArray(obj.completedRadicalIds)
      ? Array.from(
          new Set(obj.completedRadicalIds.filter((id): id is string => typeof id === 'string')),
        )
      : [],
    completedMeasureIds: Array.isArray(obj.completedMeasureIds)
      ? Array.from(
          new Set(obj.completedMeasureIds.filter((id): id is string => typeof id === 'string')),
        )
      : [],
    completedEnglishRootIds: Array.isArray(obj.completedEnglishRootIds)
      ? Array.from(
          new Set(
            obj.completedEnglishRootIds.filter((id): id is string => typeof id === 'string'),
          ),
        )
      : [],
    completedGrammarIds: Array.isArray(obj.completedGrammarIds)
      ? Array.from(
          new Set(obj.completedGrammarIds.filter((id): id is string => typeof id === 'string')),
        )
      : [],
    completedSpellingIds: Array.isArray(obj.completedSpellingIds)
      ? Array.from(
          new Set(obj.completedSpellingIds.filter((id): id is string => typeof id === 'string')),
        )
      : [],
    completedEnglishChapterIds: Array.isArray(obj.completedEnglishChapterIds)
      ? Array.from(
          new Set(
            obj.completedEnglishChapterIds.filter((id): id is string => typeof id === 'string'),
          ),
        )
      : [],
    claimedEnglishChapterSeriesIds: Array.isArray(obj.claimedEnglishChapterSeriesIds)
      ? Array.from(
          new Set(
            obj.claimedEnglishChapterSeriesIds.filter(
              (id): id is string => typeof id === 'string',
            ),
          ),
        )
      : [],
    completedBarModelIds: Array.isArray(obj.completedBarModelIds)
      ? Array.from(
          new Set(obj.completedBarModelIds.filter((id): id is string => typeof id === 'string')),
        )
      : [],
    completedClockMeasureIds: Array.isArray(obj.completedClockMeasureIds)
      ? Array.from(
          new Set(
            obj.completedClockMeasureIds.filter(
              (id): id is string =>
                typeof id === 'string' && VALID_CLOCK_MEASURE_UNIT_IDS.has(id),
            ),
          ),
        )
      : [],
    completedSentencePatternIds: Array.isArray(obj.completedSentencePatternIds)
      ? Array.from(
          new Set(
            obj.completedSentencePatternIds.filter((id): id is string => typeof id === 'string'),
          ),
        )
      : [],
    completedLookAlikeIds: Array.isArray(obj.completedLookAlikeIds)
      ? Array.from(
          new Set(
            obj.completedLookAlikeIds.filter((id): id is string => typeof id === 'string'),
          ),
        )
      : [],
    completedTypoPunctuationIds: Array.isArray(obj.completedTypoPunctuationIds)
      ? Array.from(
          new Set(
            obj.completedTypoPunctuationIds.filter((id): id is string => typeof id === 'string'),
          ),
        )
      : [],
    completedChineseRhetoricIds: Array.isArray(obj.completedChineseRhetoricIds)
      ? Array.from(
          new Set(
            obj.completedChineseRhetoricIds.filter((id): id is string => typeof id === 'string'),
          ),
        )
      : [],
    completedShortEssayIds: Array.isArray(obj.completedShortEssayIds)
      ? Array.from(
          new Set(
            obj.completedShortEssayIds.filter((id): id is string => typeof id === 'string'),
          ),
        )
      : [],
    completedFigurativeIds: Array.isArray(obj.completedFigurativeIds)
      ? Array.from(
          new Set(
            obj.completedFigurativeIds.filter((id): id is string => typeof id === 'string'),
          ),
        )
      : [],
    ...(() => {
      const validLogicIds = new Set<string>(ALL_LOGIC_MODULES.map((m) => m.id));
      const completedLogicModuleIds = Array.isArray(obj.completedLogicModuleIds)
        ? Array.from(
            new Set(
              obj.completedLogicModuleIds.filter(
                (id): id is string => typeof id === 'string' && validLogicIds.has(id),
              ),
            ),
          )
        : [];
      const cleanedStats: NonNullable<PlayerState['logicStats']> = {};
      if (isRecord(obj.logicStats)) {
        for (const [k, v] of Object.entries(obj.logicStats)) {
          if (!validLogicIds.has(k) || !isRecord(v)) continue;
          if (
            typeof v.runs === 'number' &&
            typeof v.totalCorrect === 'number' &&
            typeof v.totalQuestions === 'number' &&
            Number.isFinite(v.runs) &&
            Number.isFinite(v.totalCorrect) &&
            Number.isFinite(v.totalQuestions) &&
            v.runs >= 0 &&
            v.totalQuestions >= 0
          ) {
            const totalQuestions = Math.floor(v.totalQuestions);
            cleanedStats[k] = {
              runs: Math.floor(v.runs),
              totalCorrect: Math.max(0, Math.min(totalQuestions, Math.floor(v.totalCorrect))),
              totalQuestions,
            };
          }
        }
      }
      const ldt = obj.logicDailyTokens;
      const sanitizedLogicDaily =
        isRecord(ldt) &&
        typeof ldt.dateKey === 'string' &&
        typeof ldt.earned === 'number' &&
        Number.isFinite(ldt.earned) &&
        ldt.earned >= 0
          ? { dateKey: ldt.dateKey, earned: Math.floor(ldt.earned) }
          : undefined;
      const dailyMixedWarmupDate =
        typeof obj.dailyMixedWarmupDate === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(obj.dailyMixedWarmupDate)
          ? obj.dailyMixedWarmupDate
          : undefined;
      const cdt = obj.clinicDailyTokens;
      const sanitizedClinicDaily =
        isRecord(cdt) &&
        typeof cdt.dateKey === 'string' &&
        typeof cdt.earned === 'number' &&
        Number.isFinite(cdt.earned) &&
        cdt.earned >= 0
          ? { dateKey: cdt.dateKey, earned: Math.floor(cdt.earned) }
          : undefined;
      const validExploreIds = new Set<string>(ALL_EXPLORE_UNIT_IDS);
      const completedExploreUnitIds = Array.isArray(obj.completedExploreUnitIds)
        ? Array.from(
            new Set(
              obj.completedExploreUnitIds.filter(
                (id): id is string => typeof id === 'string' && validExploreIds.has(id),
              ),
            ),
          )
        : [];
      const edt = obj.exploreDailyTokens;
      const sanitizedExploreDaily =
        isRecord(edt) &&
        typeof edt.dateKey === 'string' &&
        DATE_KEY_RE.test(edt.dateKey) &&
        typeof edt.earned === 'number' &&
        Number.isFinite(edt.earned) &&
        edt.earned >= 0
          ? { dateKey: edt.dateKey, earned: Math.floor(edt.earned) }
          : undefined;
      return {
        ...(completedLogicModuleIds.length > 0 ? { completedLogicModuleIds } : {}),
        ...(Object.keys(cleanedStats).length > 0 ? { logicStats: cleanedStats } : {}),
        ...(sanitizedLogicDaily ? { logicDailyTokens: sanitizedLogicDaily } : {}),
        ...(completedExploreUnitIds.length > 0 ? { completedExploreUnitIds } : {}),
        ...(sanitizedExploreDaily ? { exploreDailyTokens: sanitizedExploreDaily } : {}),
        ...(dailyMixedWarmupDate ? { dailyMixedWarmupDate } : {}),
        ...(sanitizedClinicDaily ? { clinicDailyTokens: sanitizedClinicDaily } : {}),
      };
    })(),
    ...(() => {
      if (!isRecord(obj.mathFactMastery)) return {};
      const cleaned: NonNullable<PlayerState['mathFactMastery']> = {};
      for (const [k, v] of Object.entries(obj.mathFactMastery)) {
        const m = k.match(/^(?:(div|mul):)?(\d{1,2})x(\d{1,2})$/);
        if (!m || !isRecord(v)) continue;
        const prefix = m[1];
        const fa = Number(m[2]);
        const fb = Number(m[3]);
        if (fa < 2 || fa > 12 || fb < 2 || fb > 12) continue;
        const normKey = prefix === 'div' ? `div:${fa}x${fb}` : `${fa}x${fb}`;
        if (
          typeof v.attempts === 'number' &&
          typeof v.correct === 'number' &&
          typeof v.avgMs === 'number' &&
          Number.isFinite(v.attempts) &&
          Number.isFinite(v.correct) &&
          Number.isFinite(v.avgMs) &&
          v.attempts >= 0
        ) {
          const attempts = Math.floor(v.attempts);
          cleaned[normKey] = {
            attempts,
            correct: Math.max(0, Math.min(attempts, Math.floor(v.correct))),
            avgMs: Math.max(200, Math.min(30_000, Math.round(v.avgMs))),
          };
        }
      }
      return { mathFactMastery: cleaned };
    })(),
    ...(() => {
      const mfd = obj.mathFluencyDailyTokens;
      if (
        isRecord(mfd) &&
        typeof mfd.dateKey === 'string' &&
        typeof mfd.earned === 'number' &&
        Number.isFinite(mfd.earned) &&
        mfd.earned >= 0
      ) {
        return {
          mathFluencyDailyTokens: {
            dateKey: mfd.dateKey,
            earned: Math.floor(mfd.earned),
          },
        };
      }
      return {};
    })(),
    completedChapterEpisodeIds: Array.isArray(obj.completedChapterEpisodeIds)
      ? Array.from(
          new Set(
            obj.completedChapterEpisodeIds.filter((id): id is string => typeof id === 'string'),
          ),
        )
      : [],
    claimedChapterSeriesIds: Array.isArray(obj.claimedChapterSeriesIds)
      ? Array.from(
          new Set(
            obj.claimedChapterSeriesIds.filter((id): id is string => typeof id === 'string'),
          ),
        )
      : [],
    claimedAchievementIds: Array.isArray(obj.claimedAchievementIds)
      ? Array.from(
          new Set(obj.claimedAchievementIds.filter((id): id is string => typeof id === 'string')),
        )
      : [],
    runHistory: keptRunHistory,
    writingLog: Array.isArray(obj.writingLog)
      ? (obj.writingLog
          .filter(
            (w) =>
              isRecord(w) &&
              typeof w.id === 'string' &&
              typeof w.sentence === 'string',
          )
          .map((w) => ({
            id: w.id as string,
            subjectId:
              w.subjectId === 'english' || w.subjectId === 'math' || w.subjectId === 'chinese'
                ? (w.subjectId as SubjectId)
                : 'english',
            questSetId: typeof w.questSetId === 'string' ? w.questSetId : '',
            questSetTitle: typeof w.questSetTitle === 'string' ? w.questSetTitle : 'Writing',
            targetWords: Array.isArray(w.targetWords)
              ? w.targetWords.filter((tw: unknown): tw is string => typeof tw === 'string')
              : [],
            sentence: (w.sentence as string).slice(0, 2000),
            ...(typeof w.voiceMemoId === 'string' && w.voiceMemoId.trim()
              ? { voiceMemoId: w.voiceMemoId.trim().slice(0, 120) }
              : {}),
            ...(typeof w.voiceDurationSec === 'number' &&
            Number.isFinite(w.voiceDurationSec) &&
            w.voiceDurationSec > 0
              ? { voiceDurationSec: Math.min(120, Math.round(w.voiceDurationSec)) }
              : {}),
            createdAt:
              typeof w.createdAt === 'string' && Number.isFinite(Date.parse(w.createdAt))
                ? w.createdAt
                : new Date(0).toISOString(),
          }))
          .slice(0, 100) as PlayerState['writingLog'])
      : [],
    ...(() => {
      if (!Array.isArray(obj.handwritingLog)) return {};
      const seenIds = new Set<string>();
      const cleaned: HandwritingRecord[] = [];
      for (const rawEntry of obj.handwritingLog) {
        if (cleaned.length >= MAX_HANDWRITING_LOG) break;
        if (
          !isRecord(rawEntry) ||
          typeof rawEntry.id !== 'string' ||
          !rawEntry.id.trim() ||
          typeof rawEntry.char !== 'string' ||
          !rawEntry.char.trim()
        ) {
          continue;
        }
        const cleanId = rawEntry.id.trim().slice(0, 80);
        if (seenIds.has(cleanId)) continue;
        seenIds.add(cleanId);
        const char = Array.from(rawEntry.char.trim()).slice(0, 2).join('');
        if (!char) continue;
        const compareChar =
          typeof rawEntry.compareChar === 'string' && rawEntry.compareChar.trim()
            ? Array.from(rawEntry.compareChar.trim()).slice(0, 2).join('')
            : undefined;
        const source: HandwritingSource =
          typeof rawEntry.source === 'string' && VALID_HANDWRITING_SOURCES.has(rawEntry.source)
            ? (rawEntry.source as HandwritingSource)
            : 'vocab';
        const strokeCount =
          typeof rawEntry.strokeCount === 'number' && Number.isFinite(rawEntry.strokeCount)
            ? Math.max(1, Math.min(60, Math.round(rawEntry.strokeCount)))
            : 1;
        cleaned.push({
          id: cleanId,
          char,
          word:
            typeof rawEntry.word === 'string' && rawEntry.word.trim()
              ? rawEntry.word.trim().slice(0, 24)
              : char,
          ...(typeof rawEntry.zhuyin === 'string' && rawEntry.zhuyin.trim()
            ? { zhuyin: rawEntry.zhuyin.trim().slice(0, 32) }
            : {}),
          ...(compareChar ? { compareChar } : {}),
          source,
          ...(typeof rawEntry.memoId === 'string' && rawEntry.memoId.trim()
            ? { memoId: rawEntry.memoId.trim().slice(0, 120) }
            : {}),
          strokeCount,
          createdAt:
            typeof rawEntry.createdAt === 'string' && Number.isFinite(Date.parse(rawEntry.createdAt))
              ? rawEntry.createdAt
              : new Date(0).toISOString(),
        });
      }
      return cleaned.length > 0 ? { handwritingLog: cleaned } : {};
    })(),
    customWordSets: (() => {
      const sanitizedSets: PlayerState['customWordSets'] = [];
      if (!Array.isArray(obj.customWordSets)) return sanitizedSets;
      const seenIds = new Set<string>();
      for (const rawSet of obj.customWordSets) {
        if (sanitizedSets.length >= 50) break;
        if (
          !isRecord(rawSet) ||
          typeof rawSet.id !== 'string' ||
          typeof rawSet.title !== 'string' ||
          !Array.isArray(rawSet.words) ||
          (rawSet.subjectId !== undefined &&
            rawSet.subjectId !== 'english' &&
            rawSet.subjectId !== 'chinese')
        ) {
          continue;
        }
        const cleanId = rawSet.id.trim().slice(0, 80);
        const cleanTitle = rawSet.title.trim().slice(0, 80);
        if (!cleanId || !cleanTitle || seenIds.has(cleanId)) continue;

        const cleanWords: PlayerState['customWordSets'][number]['words'] = [];
        for (const rawItem of rawSet.words) {
          if (cleanWords.length >= 50) break;
          if (!isRecord(rawItem) || typeof rawItem.word !== 'string') continue;
          const cleanWord = rawItem.word.trim().slice(0, 60);
          if (!cleanWord) continue;
          const cleanDef =
            typeof rawItem.definition === 'string'
              ? rawItem.definition.trim().slice(0, 200)
              : '';
          const entry: PlayerState['customWordSets'][number]['words'][number] = {
            word: cleanWord,
            definition: cleanDef || cleanWord,
          };
          if (typeof rawItem.zhuyin === 'string' && rawItem.zhuyin.trim()) {
            entry.zhuyin = rawItem.zhuyin.trim().slice(0, 120);
          }
          if (typeof rawItem.englishBridge === 'string' && rawItem.englishBridge.trim()) {
            entry.englishBridge = rawItem.englishBridge.trim().slice(0, 120);
          }
          if (typeof rawItem.partOfSpeech === 'string' && rawItem.partOfSpeech.trim()) {
            entry.partOfSpeech = rawItem.partOfSpeech.trim().slice(0, 32);
          }
          if (typeof rawItem.example === 'string' && rawItem.example.trim()) {
            entry.example = rawItem.example.trim().slice(0, 240);
          }
          cleanWords.push(entry);
        }
        if (cleanWords.length === 0) continue;

        seenIds.add(cleanId);
        sanitizedSets.push({
          id: cleanId,
          subjectId: rawSet.subjectId === 'chinese' ? 'chinese' : 'english',
          title: cleanTitle,
          createdAt:
            typeof rawSet.createdAt === 'string' && rawSet.createdAt.trim()
              ? rawSet.createdAt.trim().slice(0, 40)
              : new Date(0).toISOString(),
          words: cleanWords,
        });
      }
      return sanitizedSets;
    })(),
    ...(() => {
      const sanitizedCustomSpelling: NonNullable<PlayerState['customSpellingSets']> = [];
      if (Array.isArray(obj.customSpellingSets)) {
        const seenSetIds = new Set<string>();
        for (const rawSet of obj.customSpellingSets) {
          if (sanitizedCustomSpelling.length >= 24) break;
          if (
            !isRecord(rawSet) ||
            typeof rawSet.id !== 'string' ||
            typeof rawSet.title !== 'string' ||
            !Array.isArray(rawSet.words)
          ) {
            continue;
          }
          const cleanId = rawSet.id.trim().slice(0, 64);
          if (!cleanId || seenSetIds.has(cleanId)) {
            continue;
          }
          const kind = rawSet.kind === 'competition' ? 'competition' : 'weekly';
          const wordCap =
            kind === 'competition' ? MAX_COMPETITION_SPELLING_WORDS : MAX_WEEKLY_SPELLING_WORDS;
          const cleanWords: NonNullable<PlayerState['customSpellingSets']>[number]['words'] = [];
          const seenW = new Set<string>();
          for (const rawWord of rawSet.words) {
            if (cleanWords.length >= wordCap) break;
            if (!isRecord(rawWord) || typeof rawWord.word !== 'string') continue;
            const w = normalizeSpellingWordKey(rawWord.word);
            if (!CUSTOM_SPELLING_WORD_RE.test(w) || seenW.has(w)) continue;
            seenW.add(w);
            const def =
              typeof rawWord.definition === 'string' && rawWord.definition.trim()
                ? rawWord.definition.trim().slice(0, 160)
                : undefined;
            const zhMeaning =
              typeof rawWord.zhMeaning === 'string' && rawWord.zhMeaning.trim()
                ? rawWord.zhMeaning.trim().slice(0, 80)
                : undefined;
            const syllables =
              typeof rawWord.syllables === 'string'
                ? sanitizeCustomSyllables(w, rawWord.syllables)
                : undefined;
            const rawSent =
              typeof rawWord.contextSentence === 'string' && rawWord.contextSentence.trim()
                ? rawWord.contextSentence.trim().slice(0, 200)
                : undefined;
            const wordRe = new RegExp(`\\b${escapeSpellingRegExp(w)}\\b`, 'i');
            const contextSentence =
              rawSent && rawSent.includes('___') && !wordRe.test(rawSent)
                ? rawSent
                : undefined;
            cleanWords.push({
              word: w,
              ...(def ? { definition: def } : {}),
              ...(zhMeaning ? { zhMeaning } : {}),
              ...(syllables ? { syllables } : {}),
              ...(contextSentence ? { contextSentence } : {}),
            });
          }
          if (cleanWords.length >= 3) {
            seenSetIds.add(cleanId);
            sanitizedCustomSpelling.push({
              id: cleanId,
              title: rawSet.title.trim().slice(0, 60) || 'My Weekly Spelling List',
              createdAt:
                typeof rawSet.createdAt === 'string' && rawSet.createdAt.trim()
                  ? rawSet.createdAt
                  : new Date(0).toISOString(),
              ...(kind === 'competition' ? { kind: 'competition' } : {}),
              words: cleanWords,
            });
          }
        }
      }

      const sodt = obj.spellOffDailyTokens;
      const sanitizedSpellOffDaily =
        isRecord(sodt) &&
        typeof sodt.dateKey === 'string' &&
        DATE_KEY_RE.test(sodt.dateKey) &&
        typeof sodt.earned === 'number' &&
        Number.isFinite(sodt.earned) &&
        sodt.earned >= 0
          ? { dateKey: sodt.dateKey, earned: Math.floor(sodt.earned) }
          : undefined;

      const sanitizedBestSpellOff =
        typeof obj.bestSpellOffScore === 'number' &&
        Number.isFinite(obj.bestSpellOffScore) &&
        obj.bestSpellOffScore >= 0
          ? Math.floor(obj.bestSpellOffScore)
          : undefined;

      // Phase 14+: Spelling Bee self-marking flags, verified words (with Exam-Aware SRS), diagnostic records & exam plan
      const sanitizedWordFlags: Record<string, 'need-review' | 'self-known'> = {};
      if (isRecord(obj.spellingWordFlags)) {
        for (const [rawKey, rawFlag] of Object.entries(obj.spellingWordFlags)) {
          const cleanKey = normalizeSpellingWordKey(rawKey);
          if (
            CUSTOM_SPELLING_WORD_RE.test(cleanKey) &&
            (rawFlag === 'need-review' || rawFlag === 'self-known')
          ) {
            sanitizedWordFlags[cleanKey] = rawFlag;
          }
        }
      }

      const sanitizedVerifiedWords: NonNullable<PlayerState['spellingVerifiedWords']> = {};
      if (isRecord(obj.spellingVerifiedWords)) {
        for (const [rawKey, rawRec] of Object.entries(obj.spellingVerifiedWords)) {
          const cleanKey = normalizeSpellingWordKey(rawKey);
          if (!CUSTOM_SPELLING_WORD_RE.test(cleanKey) || !isRecord(rawRec)) continue;
          const attempts =
            typeof rawRec.attempts === 'number' && Number.isFinite(rawRec.attempts) && rawRec.attempts >= 0
              ? Math.floor(rawRec.attempts)
              : 0;
          const rawStreak =
            typeof rawRec.consecutiveCorrect === 'number' &&
            Number.isFinite(rawRec.consecutiveCorrect) &&
            rawRec.consecutiveCorrect >= 0
              ? Math.floor(rawRec.consecutiveCorrect)
              : 0;
          const isNeedReview = sanitizedWordFlags[cleanKey] === 'need-review';
          const verified = rawRec.verified === true && !isNeedReview;
          const consecutiveCorrect = isNeedReview
            ? rawRec.verified === true
              ? 0
              : Math.min(rawStreak, 1)
            : rawStreak;
          const lastTestedAt =
            typeof rawRec.lastTestedAt === 'string' && Number.isFinite(Date.parse(rawRec.lastTestedAt))
              ? rawRec.lastTestedAt
              : new Date(0).toISOString();
          const missedCount =
            typeof rawRec.missedCount === 'number' &&
            Number.isFinite(rawRec.missedCount) &&
            rawRec.missedCount > 0
              ? Math.min(999, Math.floor(rawRec.missedCount))
              : undefined;
          const lastMissedAt =
            typeof rawRec.lastMissedAt === 'string' && Number.isFinite(Date.parse(rawRec.lastMissedAt))
              ? rawRec.lastMissedAt
              : undefined;
          const srsLevel =
            typeof rawRec.srsLevel === 'number' &&
            Number.isFinite(rawRec.srsLevel) &&
            rawRec.srsLevel >= 0
              ? Math.min(4, Math.floor(rawRec.srsLevel))
              : undefined;
          const nextReviewDate =
            typeof rawRec.nextReviewDate === 'string' && isValidSpellingDateKey(rawRec.nextReviewDate)
              ? rawRec.nextReviewDate
              : undefined;
          const oralVerifiedCount =
            typeof rawRec.oralVerifiedCount === 'number' &&
            Number.isFinite(rawRec.oralVerifiedCount) &&
            rawRec.oralVerifiedCount > 0
              ? Math.min(999, Math.floor(rawRec.oralVerifiedCount))
              : undefined;
          const tileOnly =
            verified && rawRec.tileOnly === true && oralVerifiedCount === undefined
              ? true
              : undefined;
          if (attempts > 0 || verified) {
            sanitizedVerifiedWords[cleanKey] = {
              attempts: Math.max(attempts, verified ? 1 : 0),
              verified,
              consecutiveCorrect,
              lastTestedAt,
              ...(missedCount !== undefined ? { missedCount } : {}),
              ...(lastMissedAt ? { lastMissedAt } : {}),
              ...(srsLevel !== undefined ? { srsLevel: isNeedReview ? 0 : srsLevel } : {}),
              ...(nextReviewDate ? { nextReviewDate } : {}),
              ...(oralVerifiedCount !== undefined ? { oralVerifiedCount } : {}),
              ...(tileOnly ? { tileOnly: true } : {}),
            };
          }
        }
      }

      const VALID_BEE_LEVELS = ['one-bee', 'two-bee', 'three-bee'] as const;
      const sanitizedDiagnostics: NonNullable<PlayerState['spellingDiagnostics']> = {};
      if (isRecord(obj.spellingDiagnostics)) {
        for (const lvl of VALID_BEE_LEVELS) {
          const rawDiag = obj.spellingDiagnostics[lvl];
          if (!isRecord(rawDiag)) continue;
          const bestQuickPct =
            typeof rawDiag.bestQuickPct === 'number' && Number.isFinite(rawDiag.bestQuickPct)
              ? Math.max(0, Math.min(100, Math.round(rawDiag.bestQuickPct)))
              : 0;
          const quickAttempts =
            typeof rawDiag.quickAttempts === 'number' &&
            Number.isFinite(rawDiag.quickAttempts) &&
            rawDiag.quickAttempts >= 0
              ? Math.floor(rawDiag.quickAttempts)
              : 0;
          const claimedTier =
            rawDiag.claimedTier === 'trophy' || rawDiag.claimedTier === 'crown'
              ? rawDiag.claimedTier
              : undefined;
          const lastQuickAt =
            typeof rawDiag.lastQuickAt === 'string' && Number.isFinite(Date.parse(rawDiag.lastQuickAt))
              ? rawDiag.lastQuickAt
              : undefined;
          sanitizedDiagnostics[lvl] = {
            bestQuickPct,
            quickAttempts,
            ...(lastQuickAt ? { lastQuickAt } : {}),
            ...(claimedTier ? { claimedTier } : {}),
          };
        }
      }

      const sddt = obj.spellingDiagnosticDailyTokens;
      const sanitizedDiagDaily =
        isRecord(sddt) &&
        typeof sddt.dateKey === 'string' &&
        DATE_KEY_RE.test(sddt.dateKey) &&
        typeof sddt.earned === 'number' &&
        Number.isFinite(sddt.earned) &&
        sddt.earned >= 0
          ? { dateKey: sddt.dateKey, earned: Math.floor(sddt.earned) }
          : undefined;

      const rawPrefSize = obj.spellingPreferredSessionSize;
      const sanitizedPrefSize =
        rawPrefSize === 10 ||
        rawPrefSize === 15 ||
        rawPrefSize === 20 ||
        rawPrefSize === 25 ||
        rawPrefSize === 30
          ? rawPrefSize
          : undefined;

      let sanitizedExamPlan: SpellingExamPlan | undefined = undefined;
      if (isRecord(obj.spellingExamPlan) && isValidSpellingDateKey(obj.spellingExamPlan.examDate)) {
        const examDate: string = obj.spellingExamPlan.examDate;
        const ep = obj.spellingExamPlan;
        const VALID_SCOPES = new Set<string>([
          'one-bee',
          'one-two-bee',
          'all-builtin',
          'custom-list',
          'combined',
        ]);
        const scopeMode: SpellingExamScopeMode =
          typeof ep.scopeMode === 'string' && VALID_SCOPES.has(ep.scopeMode)
            ? (ep.scopeMode as SpellingExamScopeMode)
            : 'one-two-bee';
        const title =
          typeof ep.title === 'string' && ep.title.trim()
            ? ep.title.trim().slice(0, 60)
            : 'School Spelling Bee';
        const planStartDate: string = isValidSpellingDateKey(ep.planStartDate)
          ? ep.planStartDate
          : examDate;
        const builtInLevels = Array.isArray(ep.builtInLevels)
          ? Array.from(
              new Set(
                ep.builtInLevels.filter(
                  (l): l is 'one-bee' | 'two-bee' | 'three-bee' =>
                    l === 'one-bee' || l === 'two-bee' || l === 'three-bee',
                ),
              ),
            )
          : undefined;
        const customSetIds = Array.isArray(ep.customSetIds)
          ? Array.from(
              new Set(
                ep.customSetIds
                  .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
                  .map((id) => id.trim().slice(0, 64)),
              ),
            ).slice(0, 12)
          : undefined;
        const taperBufferDays =
          typeof ep.taperBufferDays === 'number' && Number.isFinite(ep.taperBufferDays)
            ? Math.max(0, Math.min(21, Math.floor(ep.taperBufferDays)))
            : 5;
        const studyDaysPerWeek: 4 | 5 | 6 =
          ep.studyDaysPerWeek === 4 || ep.studyDaysPerWeek === 6 ? ep.studyDaysPerWeek : 5;
        const dailyWordCap =
          typeof ep.dailyWordCap === 'number' && Number.isFinite(ep.dailyWordCap)
            ? Math.max(5, Math.min(60, Math.floor(ep.dailyWordCap)))
            : undefined;
        const autoScheduleInMissions =
          typeof ep.autoScheduleInMissions === 'boolean' ? ep.autoScheduleInMissions : undefined;

        let pronouncerVoicePref: SpellingPronouncerVoicePref | undefined = undefined;
        if (isRecord(ep.pronouncerVoicePref)) {
          const vp = ep.pronouncerVoicePref;
          if (vp.mode === 'auto' || vp.mode === 'parent-read') {
            pronouncerVoicePref = { mode: vp.mode };
          } else if (vp.mode === 'shuffle') {
            const VALID_ACCENTS = new Set<string>(['all', 'en-US', 'en-GB', 'en-AU', 'en-CA']);
            const accentFilter =
              typeof vp.accentFilter === 'string' && VALID_ACCENTS.has(vp.accentFilter)
                ? (vp.accentFilter as SpellingPronouncerAccentFilter)
                : undefined;
            pronouncerVoicePref = {
              mode: 'shuffle',
              ...(accentFilter ? { accentFilter } : {}),
            };
          } else if (
            vp.mode === 'fixed' &&
            typeof vp.voiceURI === 'string' &&
            vp.voiceURI.trim()
          ) {
            pronouncerVoicePref = {
              mode: 'fixed',
              voiceURI: vp.voiceURI.trim().slice(0, 160),
              voiceName:
                typeof vp.voiceName === 'string' && vp.voiceName.trim()
                  ? vp.voiceName.trim().slice(0, 80)
                  : vp.voiceURI.trim().slice(0, 80),
              lang:
                typeof vp.lang === 'string' && vp.lang.trim()
                  ? vp.lang.trim().slice(0, 24)
                  : 'en-US',
            };
          }
        }

        const claimedMilestones = Array.isArray(ep.claimedMilestones)
          ? (Array.from(
              new Set(
                ep.claimedMilestones.filter(
                  (m): m is SpellingExamMilestonePct =>
                    m === 25 || m === 50 || m === 75 || m === 100,
                ),
              ),
            ).sort((a, b) => a - b) as SpellingExamMilestonePct[])
          : undefined;

        const mockHistory: SpellingMockBeeResult[] = [];
        if (Array.isArray(ep.mockHistory)) {
          const seenMockIds = new Set<string>();
          for (const rawH of ep.mockHistory) {
            if (mockHistory.length >= MAX_SPELLING_MOCK_HISTORY) break;
            if (!isRecord(rawH) || typeof rawH.id !== 'string' || !rawH.id.trim()) continue;
            const cleanId = rawH.id.trim().slice(0, 80);
            if (seenMockIds.has(cleanId)) continue;
            const dateKey = isValidSpellingDateKey(rawH.dateKey) ? rawH.dateKey : undefined;
            const completedAt =
              typeof rawH.completedAt === 'string' && Number.isFinite(Date.parse(rawH.completedAt))
                ? rawH.completedAt
                : undefined;
            if (!dateKey || !completedAt) continue;
            const mode = rawH.mode === 'oral-pronouncer' ? 'oral-pronouncer' : 'mock-stage';
            const totalWords =
              typeof rawH.totalWords === 'number' && Number.isFinite(rawH.totalWords) && rawH.totalWords > 0
                ? Math.min(200, Math.floor(rawH.totalWords))
                : 0;
            if (totalWords <= 0) continue;
            const correctCount =
              typeof rawH.correctCount === 'number' && Number.isFinite(rawH.correctCount)
                ? Math.max(0, Math.min(totalWords, Math.floor(rawH.correctCount)))
                : 0;
            const accuracyPct = Math.round((correctCount / totalWords) * 100);
            const maxStreak =
              typeof rawH.maxStreak === 'number' && Number.isFinite(rawH.maxStreak)
                ? Math.max(0, Math.min(totalWords, Math.floor(rawH.maxStreak)))
                : 0;
            const readinessPctAtTime =
              typeof rawH.readinessPctAtTime === 'number' && Number.isFinite(rawH.readinessPctAtTime)
                ? Math.max(0, Math.min(100, Math.round(rawH.readinessPctAtTime)))
                : 0;
            const missedWords = Array.isArray(rawH.missedWords)
              ? Array.from(
                  new Set(
                    rawH.missedWords
                      .filter((w): w is string => typeof w === 'string')
                      .map((w) => normalizeSpellingWordKey(w))
                      .filter((w) => CUSTOM_SPELLING_WORD_RE.test(w)),
                  ),
                ).slice(0, 25)
              : [];
            seenMockIds.add(cleanId);
            mockHistory.push({
              id: cleanId,
              dateKey,
              completedAt,
              mode,
              totalWords,
              correctCount,
              accuracyPct,
              maxStreak,
              readinessPctAtTime,
              missedWords,
            });
          }
        }

        let dailyPrepTracker: SpellingExamPlan['dailyPrepTracker'] = undefined;
        if (isRecord(ep.dailyPrepTracker) && isValidSpellingDateKey(ep.dailyPrepTracker.dateKey)) {
          const dtDateKey: string = ep.dailyPrepTracker.dateKey;
          const dt = ep.dailyPrepTracker;
          const clampCnt = (v: unknown) =>
            typeof v === 'number' && Number.isFinite(v) && v >= 0
              ? Math.min(500, Math.floor(v))
              : 0;
          dailyPrepTracker = {
            dateKey: dtDateKey,
            wordsPracticed: clampCnt(dt.wordsPracticed),
            newWordsSwept: clampCnt(dt.newWordsSwept),
            reviewWordsDone: clampCnt(dt.reviewWordsDone),
            ...(dt.dailyBonusClaimed === true ? { dailyBonusClaimed: true } : {}),
          };
        }

        sanitizedExamPlan = {
          title,
          examDate,
          planStartDate,
          scopeMode,
          ...(builtInLevels && builtInLevels.length > 0 ? { builtInLevels } : {}),
          ...(customSetIds && customSetIds.length > 0 ? { customSetIds } : {}),
          taperBufferDays,
          studyDaysPerWeek,
          ...(dailyWordCap !== undefined ? { dailyWordCap } : {}),
          ...(autoScheduleInMissions !== undefined ? { autoScheduleInMissions } : {}),
          ...(pronouncerVoicePref ? { pronouncerVoicePref } : {}),
          ...(claimedMilestones && claimedMilestones.length > 0 ? { claimedMilestones } : {}),
          ...(mockHistory.length > 0 ? { mockHistory } : {}),
          ...(dailyPrepTracker ? { dailyPrepTracker } : {}),
        };
      }

      const sanitizedExamDailyBonusDateKey: string | undefined = isValidSpellingDateKey(
        obj.spellingExamDailyBonusDateKey,
      )
        ? obj.spellingExamDailyBonusDateKey
        : undefined;

      const sanitizedMilestoneDates: Partial<Record<SpellingExamMilestonePct, string>> = {};
      if (isRecord(obj.spellingExamMilestoneClaimedDates)) {
        const rawDates = obj.spellingExamMilestoneClaimedDates;
        for (const ms of [25, 50, 75, 100] as const) {
          const val = rawDates[String(ms)];
          if (isValidSpellingDateKey(val)) {
            sanitizedMilestoneDates[ms] = val;
          }
        }
      }

      const sanitizedListeningMistakes: NonNullable<PlayerState['chineseListeningMistakes']> = {};
      if (isRecord(obj.chineseListeningMistakes)) {
        let count = 0;
        for (const [rawKey, rawRec] of Object.entries(obj.chineseListeningMistakes)) {
          if (count >= 200) break;
          const cleanKey = rawKey.trim().slice(0, 48);
          if (!cleanKey || !isRecord(rawRec)) continue;
          const mode = rawRec.mode === 'phonetics' ? 'phonetics' : rawRec.mode === 'vocab' ? 'vocab' : null;
          if (!mode) continue;
          const missedCount =
            typeof rawRec.missedCount === 'number' &&
            Number.isFinite(rawRec.missedCount) &&
            rawRec.missedCount >= 1
              ? Math.min(999, Math.floor(rawRec.missedCount))
              : 1;
          const lastMissedAt =
            typeof rawRec.lastMissedAt === 'string' && Number.isFinite(Date.parse(rawRec.lastMissedAt))
              ? rawRec.lastMissedAt
              : new Date(0).toISOString();
          const lastClearedAt =
            typeof rawRec.lastClearedAt === 'string' && Number.isFinite(Date.parse(rawRec.lastClearedAt))
              ? rawRec.lastClearedAt
              : undefined;
          const itemId =
            typeof rawRec.itemId === 'string' && rawRec.itemId.trim()
              ? rawRec.itemId.trim().slice(0, 48)
              : undefined;
          const tier =
            rawRec.tier === 1 ||
            rawRec.tier === 2 ||
            rawRec.tier === 3 ||
            rawRec.tier === 4 ||
            rawRec.tier === 5
              ? rawRec.tier
              : undefined;
          sanitizedListeningMistakes[cleanKey] = {
            mode,
            missedCount,
            lastMissedAt,
            ...(lastClearedAt ? { lastClearedAt } : {}),
            ...(itemId ? { itemId } : {}),
            ...(tier ? { tier } : {}),
          };
          count += 1;
        }
      }

      return {
        ...(sanitizedCustomSpelling.length > 0
          ? { customSpellingSets: sanitizedCustomSpelling }
          : {}),
        ...(sanitizedSpellOffDaily ? { spellOffDailyTokens: sanitizedSpellOffDaily } : {}),
        ...(sanitizedBestSpellOff !== undefined
          ? { bestSpellOffScore: sanitizedBestSpellOff }
          : {}),
        ...(Object.keys(sanitizedWordFlags).length > 0
          ? { spellingWordFlags: sanitizedWordFlags }
          : {}),
        ...(Object.keys(sanitizedVerifiedWords).length > 0
          ? { spellingVerifiedWords: sanitizedVerifiedWords }
          : {}),
        ...(Object.keys(sanitizedListeningMistakes).length > 0
          ? { chineseListeningMistakes: sanitizedListeningMistakes }
          : {}),
        ...(Object.keys(sanitizedDiagnostics).length > 0
          ? { spellingDiagnostics: sanitizedDiagnostics }
          : {}),
        ...(sanitizedDiagDaily ? { spellingDiagnosticDailyTokens: sanitizedDiagDaily } : {}),
        ...(sanitizedPrefSize !== undefined
          ? { spellingPreferredSessionSize: sanitizedPrefSize }
          : {}),
        ...(sanitizedExamPlan ? { spellingExamPlan: sanitizedExamPlan } : {}),
        ...(sanitizedExamDailyBonusDateKey
          ? { spellingExamDailyBonusDateKey: sanitizedExamDailyBonusDateKey }
          : {}),
        ...(Object.keys(sanitizedMilestoneDates).length > 0
          ? { spellingExamMilestoneClaimedDates: sanitizedMilestoneDates }
          : {}),
      };
    })(),
    ...(typeof subjectBossRematchDate.english === 'string'
      ? { lastBossRematchDate: subjectBossRematchDate.english }
      : {}),
    subjectBossRematchDate,
    ...(sanitizedDailyQuest ? { dailyQuest: sanitizedDailyQuest } : {}),
    ...(sanitizedDailyQuestClaims ? { dailyQuestClaims: sanitizedDailyQuestClaims } : {}),
    streakDays:
      typeof obj.streakDays === 'number' && Number.isFinite(obj.streakDays) && obj.streakDays >= 0
        ? Math.floor(obj.streakDays)
        : 0,
    ...(typeof obj.lastActiveDate === 'string' ? { lastActiveDate: obj.lastActiveDate } : {}),
    blitzHighScores: sanitizedBlitzHighScores,
    ...(sanitizedBlitzDailyTokens ? { blitzDailyTokens: sanitizedBlitzDailyTokens } : {}),
    cafeHighScores: sanitizedCafeHighScores,
    fishingHighScores: sanitizedFishingHighScores,
    bossHighScores: sanitizedBossHighScores,
    towerHighScores: sanitizedTowerHighScores,
    ...(sanitizedArcadeDailyTokens ? { arcadeDailyTokens: sanitizedArcadeDailyTokens } : {}),
    ...(() => {
      if (!obj.weeklyGoal || typeof obj.weeklyGoal !== 'object' || Array.isArray(obj.weeklyGoal)) {
        return {};
      }
      const wg = obj.weeklyGoal as Record<string, unknown>;
      const clampTarget = (v: unknown) =>
        typeof v === 'number' && Number.isFinite(v)
          ? Math.max(0, Math.min(14, Math.floor(v)))
          : 0;
      const rewardText =
        typeof wg.rewardText === 'string' ? wg.rewardText.trim().slice(0, 80) : '';
      const redeemedWeekKey =
        typeof wg.redeemedWeekKey === 'string' && ISO_WEEK_KEY_RE.test(wg.redeemedWeekKey)
          ? wg.redeemedWeekKey
          : undefined;
      return {
        weeklyGoal: {
          enTarget: clampTarget(wg.enTarget),
          zhTarget: clampTarget(wg.zhTarget),
          mathTarget: clampTarget(wg.mathTarget),
          rewardText,
          ...(redeemedWeekKey ? { redeemedWeekKey } : {}),
        },
      };
    })(),
    ...(() => {
      const validRewardDecors = new Set<string>(ADVENTURE_REWARD_DECOR_IDS);
      const unlockedRoomDecorIds = Array.isArray(obj.unlockedRoomDecorIds)
        ? Array.from(
            new Set(
              obj.unlockedRoomDecorIds.filter(
                (id): id is string =>
                  typeof id === 'string' &&
                  (VALID_ROOM_DECOR_IDS.has(id) || validRewardDecors.has(id)),
              ),
            ),
          )
        : [];
      const adventureWeeksCleared =
        typeof obj.adventureWeeksCleared === 'number' &&
        Number.isFinite(obj.adventureWeeksCleared) &&
        obj.adventureWeeksCleared > 0
          ? Math.floor(obj.adventureWeeksCleared)
          : 0;

      let weeklyAdventure: PlayerState['weeklyAdventure'] = undefined;
      if (isRecord(obj.weeklyAdventure) && typeof obj.weeklyAdventure.weekKey === 'string' && ISO_WEEK_KEY_RE.test(obj.weeklyAdventure.weekKey)) {
        const stampedDates = Array.isArray(obj.weeklyAdventure.stampedDates)
          ? Array.from(
              new Set(
                obj.weeklyAdventure.stampedDates.filter(
                  (d): d is string => typeof d === 'string' && DATE_KEY_RE.test(d),
                ),
              ),
            ).slice(0, 7)
          : [];
        const claimedMilestones = Array.isArray(obj.weeklyAdventure.claimedMilestones)
          ? (Array.from(
              new Set(
                obj.weeklyAdventure.claimedMilestones.filter(
                  (m): m is AdventureMilestoneDays => m === 3 || m === 5 || m === 7,
                ),
              ),
            ).sort((a, b) => a - b) as AdventureMilestoneDays[])
          : [];
        const subjectsByDate: Record<string, string[]> = {};
        if (isRecord(obj.weeklyAdventure.subjectsByDate)) {
          for (const [dk, arr] of Object.entries(obj.weeklyAdventure.subjectsByDate)) {
            if (!DATE_KEY_RE.test(dk) || !Array.isArray(arr)) continue;
            const cleaned = Array.from(
              new Set(
                arr.filter((s): s is string => typeof s === 'string' && s.trim().length > 0 && s.length <= 24),
              ),
            ).slice(0, 8);
            if (cleaned.length > 0) subjectsByDate[dk] = cleaned;
          }
        }
        weeklyAdventure = {
          weekKey: obj.weeklyAdventure.weekKey,
          stampedDates,
          claimedMilestones,
          subjectsByDate,
          makeupUsed: Boolean(obj.weeklyAdventure.makeupUsed),
        };
      }

      const critterFriendship: PlayerState['critterFriendship'] = {};
      if (isRecord(obj.critterFriendship)) {
        for (const [id, rec] of Object.entries(obj.critterFriendship)) {
          if (
            (sanitizedVault[id] ?? 0) > 0 &&
            getCollectibleById(id) &&
            isRecord(rec) &&
            typeof rec.xp === 'number' &&
            Number.isFinite(rec.xp) &&
            rec.xp >= 0
          ) {
            critterFriendship[id] = {
              xp: Math.min(999, Math.floor(rec.xp)),
              ...(typeof rec.lastPetDate === 'string' && DATE_KEY_RE.test(rec.lastPetDate)
                ? { lastPetDate: rec.lastPetDate }
                : {}),
            };
          }
        }
      }

      let roomDailyActivity: PlayerState['roomDailyActivity'] = undefined;
      if (
        isRecord(obj.roomDailyActivity) &&
        typeof obj.roomDailyActivity.dateKey === 'string' &&
        DATE_KEY_RE.test(obj.roomDailyActivity.dateKey)
      ) {
        const treatsUsed =
          typeof obj.roomDailyActivity.treatsUsed === 'number' &&
          Number.isFinite(obj.roomDailyActivity.treatsUsed)
            ? Math.max(0, Math.min(3, Math.floor(obj.roomDailyActivity.treatsUsed)))
            : 0;
        const tokensEarned =
          typeof obj.roomDailyActivity.tokensEarned === 'number' &&
          Number.isFinite(obj.roomDailyActivity.tokensEarned)
            ? Math.max(0, Math.min(25, Math.floor(obj.roomDailyActivity.tokensEarned)))
            : 0;
        const quizzesCorrect =
          typeof obj.roomDailyActivity.quizzesCorrect === 'number' &&
          Number.isFinite(obj.roomDailyActivity.quizzesCorrect)
            ? Math.max(0, Math.min(10_000, Math.floor(obj.roomDailyActivity.quizzesCorrect)))
            : 0;
        const quizXpEarned =
          typeof obj.roomDailyActivity.quizXpEarned === 'number' &&
          Number.isFinite(obj.roomDailyActivity.quizXpEarned)
            ? Math.max(0, Math.min(12, Math.floor(obj.roomDailyActivity.quizXpEarned)))
            : undefined;
        roomDailyActivity = {
          dateKey: obj.roomDailyActivity.dateKey,
          treatsUsed,
          tokensEarned,
          quizzesCorrect,
          ...(quizXpEarned !== undefined ? { quizXpEarned } : {}),
        };
      }

      const totalRoomQuizzesCorrect =
        typeof obj.totalRoomQuizzesCorrect === 'number' &&
        Number.isFinite(obj.totalRoomQuizzesCorrect) &&
        obj.totalRoomQuizzesCorrect > 0
          ? Math.min(1_000_000, Math.floor(obj.totalRoomQuizzesCorrect))
          : 0;

      const VALID_FISH_SPECIES = new Set<string>([
        'star-clownfish',
        'boba-jelly',
        'mochi-puffer',
        'lantern-shrimp',
        'moon-seahorse',
        'coral-turtle',
        'crystal-octopus',
        'prism-ray',
        'aurora-dolphin',
        'comet-koi',
        'nebula-narwhal',
        'celestial-whale',
        'treasure-clam',
        'chroma-leviathan',
      ]);

      const packPityCounter =
        typeof obj.packPityCounter === 'number' &&
        Number.isFinite(obj.packPityCounter) &&
        obj.packPityCounter > 0
          ? Math.min(99, Math.floor(obj.packPityCounter))
          : undefined;

      const packLegendaryPityCounter =
        typeof obj.packLegendaryPityCounter === 'number' &&
        Number.isFinite(obj.packLegendaryPityCounter) &&
        obj.packLegendaryPityCounter > 0
          ? Math.min(99, Math.floor(obj.packLegendaryPityCounter))
          : undefined;

      const claimedPackCompletionIds = Array.isArray(obj.claimedPackCompletionIds)
        ? (Array.from(
            new Set(
              obj.claimedPackCompletionIds.filter(
                (id): id is PackId => typeof id === 'string' && Boolean(getPackById(id as PackId)),
              ),
            ),
          ) as PackId[])
        : [];

      const caughtFishIds = Array.isArray(obj.caughtFishIds)
        ? Array.from(
            new Set(
              obj.caughtFishIds.filter(
                (id): id is string => typeof id === 'string' && VALID_FISH_SPECIES.has(id),
              ),
            ),
          )
        : [];

      const claimedLv5BonusIds = Array.isArray(obj.claimedLv5BonusIds)
        ? Array.from(
            new Set(
              obj.claimedLv5BonusIds.filter(
                (id): id is string =>
                  typeof id === 'string' &&
                  (sanitizedVault[id] ?? 0) > 0 &&
                  Boolean(getCollectibleById(id)),
              ),
            ),
          )
        : [];

      const roomCozyLights = obj.roomCozyLights === true ? true : undefined;

      return {
        ...(unlockedRoomDecorIds.length > 0 ? { unlockedRoomDecorIds } : {}),
        ...(adventureWeeksCleared > 0 ? { adventureWeeksCleared } : {}),
        ...(weeklyAdventure ? { weeklyAdventure } : {}),
        ...(Object.keys(critterFriendship).length > 0 ? { critterFriendship } : {}),
        ...(roomDailyActivity ? { roomDailyActivity } : {}),
        ...(totalRoomQuizzesCorrect > 0 ? { totalRoomQuizzesCorrect } : {}),
        ...(packPityCounter !== undefined ? { packPityCounter } : {}),
        ...(packLegendaryPityCounter !== undefined ? { packLegendaryPityCounter } : {}),
        ...(claimedPackCompletionIds.length > 0 ? { claimedPackCompletionIds } : {}),
        ...(caughtFishIds.length > 0 ? { caughtFishIds } : {}),
        ...(claimedLv5BonusIds.length > 0 ? { claimedLv5BonusIds } : {}),
        ...(roomCozyLights ? { roomCozyLights } : {}),
      };
    })(),
    ...(typeof obj.pinnedWishlistPackId === 'string' &&
    getPackById(obj.pinnedWishlistPackId as PackId)
      ? { pinnedWishlistPackId: obj.pinnedWishlistPackId as PackId }
      : {}),
    ...(typeof obj.lastBackupAt === 'string' && Number.isFinite(Date.parse(obj.lastBackupAt))
      ? { lastBackupAt: obj.lastBackupAt }
      : {}),
    ...(typeof obj.parentPinHash === 'string' && PARENT_PIN_HASH_RE.test(obj.parentPinHash)
      ? { parentPinHash: obj.parentPinHash }
      : typeof obj.parentPin === 'string' && /^\d{4}$/.test(obj.parentPin)
        ? { parentPinHash: hashParentPin(obj.parentPin) }
        : {}),
    ...(typeof obj.parentRecoveryHash === 'string' &&
    PARENT_RECOVERY_HASH_RE.test(obj.parentRecoveryHash)
      ? { parentRecoveryHash: obj.parentRecoveryHash }
      : {}),
    ...(obj.childUiLanguage === 'en-bilingual' || obj.childUiLanguage === 'zh-TW'
      ? { childUiLanguage: obj.childUiLanguage }
      : {}),
    ...(() => {
      const rawMode =
        obj.zhuyinMode === 'full' || obj.zhuyinMode === 'hard-only' || obj.zhuyinMode === 'off'
          ? obj.zhuyinMode
          : undefined;
      const rawShow = Boolean(obj.showZhuyin);
      if (!rawShow || rawMode === 'off') {
        return {
          showZhuyin: false,
          ...(rawMode !== undefined ? { zhuyinMode: 'off' as const } : {}),
        };
      }
      return {
        showZhuyin: true,
        ...(rawMode !== undefined ? { zhuyinMode: rawMode } : {}),
      };
    })(),
    ...(obj.speechRateMode === 'slow' ? { speechRateMode: 'slow' as const } : {}),
    ...(() => {
      const validFocus = new Set<string>([
        'clock-measure',
        'math-bar',
        'chinese-reading',
        'english-ela',
        'logic-spatial',
        'explore-tw',
      ]);
      if (!Array.isArray(obj.weeklyFocusTracks)) return {};
      const cleaned: NonNullable<PlayerState['weeklyFocusTracks']> = [];
      for (const item of obj.weeklyFocusTracks) {
        if (typeof item !== 'string' || !validFocus.has(item)) continue;
        const id = item as NonNullable<PlayerState['weeklyFocusTracks']>[number];
        if (!cleaned.includes(id)) {
          cleaned.push(id);
          if (cleaned.length >= 2) break;
        }
      }
      return cleaned.length > 0 ? { weeklyFocusTracks: cleaned } : {};
    })(),
    ...(() => {
      if (!isRecord(obj.pendingSoloChecks)) return {};
      const cleaned: NonNullable<PlayerState['pendingSoloChecks']> = {};
      let count = 0;
      for (const rawVal of Object.values(obj.pendingSoloChecks)) {
        if (count >= 60) break;
        if (!isRecord(rawVal)) continue;
        const questSetId =
          typeof rawVal.questSetId === 'string' && rawVal.questSetId.trim().length > 0
            ? rawVal.questSetId.trim().slice(0, 100)
            : '';
        if (!questSetId || cleaned[questSetId]) continue;
        if (
          rawVal.subjectId !== 'english' &&
          rawVal.subjectId !== 'math' &&
          rawVal.subjectId !== 'chinese'
        ) {
          continue;
        }
        const subj: SubjectId = rawVal.subjectId;
        const title =
          typeof rawVal.title === 'string' && rawVal.title.trim().length > 0
            ? rawVal.title.trim().slice(0, 100)
            : questSetId;
        if (typeof rawVal.addedAt !== 'string' || !Number.isFinite(Date.parse(rawVal.addedAt))) {
          continue;
        }
        const addedAt = rawVal.addedAt;
        const reason = rawVal.reason === 'parent-flagged' ? 'parent-flagged' : 'guided';
        const tier = isValidTier(rawVal.tier) ? rawVal.tier : undefined;
        const words = Array.isArray(rawVal.words)
          ? Array.from(
              new Set(
                rawVal.words
                  .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
                  .map((w) => w.trim().slice(0, 80)),
              ),
            ).slice(0, 20)
          : undefined;
        cleaned[questSetId] = {
          questSetId,
          subjectId: subj,
          title,
          ...(tier ? { tier } : {}),
          addedAt,
          reason,
          ...(words && words.length > 0 ? { words } : {}),
        };
        count += 1;
      }
      return count > 0 ? { pendingSoloChecks: cleaned } : {};
    })(),
    ...(() => {
      if (!isRecord(obj.subjectBaselineTiers)) return {};
      const cleaned: Partial<Record<SubjectId, DifficultyTier>> = {};
      for (const subj of ['english', 'math', 'chinese'] as const) {
        const val = obj.subjectBaselineTiers[subj];
        if (isValidTier(val)) {
          cleaned[subj] = val;
        }
      }
      return Object.keys(cleaned).length > 0 ? { subjectBaselineTiers: cleaned } : {};
    })(),
    ...(() => {
      if (!isRecord(obj.weeklySchedules)) return {};
      const cleaned: Record<string, WeeklySchedule> = {};
      const weekKeys = Object.keys(obj.weeklySchedules)
        .filter((k) => ISO_WEEK_KEY_RE.test(k))
        .sort()
        .slice(-MAX_STORED_WEEKLY_SCHEDULES);
      for (const wk of weekKeys) {
        const rawSched = obj.weeklySchedules[wk];
        if (!isRecord(rawSched) || !Array.isArray(rawSched.items)) continue;
        const seenIds = new Set<string>();
        const seenQuestIds = new Set<string>();
        const cleanItems: WeeklySchedule['items'] = [];
        for (const rawItem of rawSched.items) {
          if (cleanItems.length >= MAX_ITEMS_PER_WEEKLY_SCHEDULE) break;
          const item = sanitizeScheduleItem(rawItem);
          if (!item || seenIds.has(item.id) || seenQuestIds.has(item.questSetId)) continue;
          seenIds.add(item.id);
          seenQuestIds.add(item.questSetId);
          cleanItems.push(item);
        }
        const pace: SchedulePaceId =
          typeof rawSched.pace === 'string' && VALID_SCHEDULE_PACES.has(rawSched.pace)
            ? (rawSched.pace as SchedulePaceId)
            : 'steady';
        const fallbackIso = new Date().toISOString();
        const createdAt =
          typeof rawSched.createdAt === 'string' && Number.isFinite(Date.parse(rawSched.createdAt))
            ? rawSched.createdAt
            : fallbackIso;
        const updatedAt =
          typeof rawSched.updatedAt === 'string' && Number.isFinite(Date.parse(rawSched.updatedAt))
            ? rawSched.updatedAt
            : createdAt;
        const rolloverPolicy: ScheduleRolloverPolicy | undefined =
          rawSched.rolloverPolicy === 'next-day' || rawSched.rolloverPolicy === 'weekend-buffer'
            ? rawSched.rolloverPolicy
            : undefined;
        cleaned[wk] = {
          weekKey: wk,
          pace,
          ...(rolloverPolicy ? { rolloverPolicy } : {}),
          createdAt,
          updatedAt,
          items: cleanItems,
        };
      }
      return Object.keys(cleaned).length > 0 ? { weeklySchedules: cleaned } : {};
    })(),
    ...(obj.scheduleRolloverPolicy === 'next-day' || obj.scheduleRolloverPolicy === 'weekend-buffer'
      ? { scheduleRolloverPolicy: obj.scheduleRolloverPolicy }
      : {}),
    ...(mergedArchivedDailyLog ? { archivedDailyLog: mergedArchivedDailyLog } : {}),
    ...(typeof obj.dailyMissionChestDate === 'string' && DATE_KEY_RE.test(obj.dailyMissionChestDate)
      ? { dailyMissionChestDate: obj.dailyMissionChestDate }
      : {}),
    ...(() => {
      if (
        isRecord(obj.belowGradeDailyTokens) &&
        typeof obj.belowGradeDailyTokens.dateKey === 'string' &&
        DATE_KEY_RE.test(obj.belowGradeDailyTokens.dateKey) &&
        typeof obj.belowGradeDailyTokens.earned === 'number' &&
        Number.isFinite(obj.belowGradeDailyTokens.earned)
      ) {
        return {
          belowGradeDailyTokens: {
            dateKey: obj.belowGradeDailyTokens.dateKey,
            earned: Math.max(0, Math.floor(obj.belowGradeDailyTokens.earned)),
          },
        };
      }
      return {};
    })(),
    ...(() => {
      if (
        isRecord(obj.mathReplayDailyTokens) &&
        typeof obj.mathReplayDailyTokens.dateKey === 'string' &&
        DATE_KEY_RE.test(obj.mathReplayDailyTokens.dateKey) &&
        typeof obj.mathReplayDailyTokens.earned === 'number' &&
        Number.isFinite(obj.mathReplayDailyTokens.earned)
      ) {
        return {
          mathReplayDailyTokens: {
            dateKey: obj.mathReplayDailyTokens.dateKey,
            earned: Math.max(0, Math.floor(obj.mathReplayDailyTokens.earned)),
          },
        };
      }
      return {};
    })(),
    ...(() => {
      if (
        isRecord(obj.testOutDailyAttempts) &&
        typeof obj.testOutDailyAttempts.dateKey === 'string' &&
        DATE_KEY_RE.test(obj.testOutDailyAttempts.dateKey) &&
        isRecord(obj.testOutDailyAttempts.counts)
      ) {
        const counts: Record<string, number> = {};
        for (const [qid, rawCnt] of Object.entries(obj.testOutDailyAttempts.counts)) {
          if (typeof rawCnt === 'number' && Number.isFinite(rawCnt) && rawCnt > 0) {
            counts[qid.slice(0, 100)] = Math.min(20, Math.floor(rawCnt));
          }
        }
        return {
          testOutDailyAttempts: {
            dateKey: obj.testOutDailyAttempts.dateKey,
            counts,
          },
        };
      }
      return {};
    })(),
    ...(keptExternalCourses.length > 0 ? { externalCourses: keptExternalCourses } : {}),
    ...(keptDelayedReviews.length > 0 ? { delayedReviews: keptDelayedReviews } : {}),
    ...(isValidExternalDateKey(obj.returnTaiwanTargetDate)
      ? { returnTaiwanTargetDate: obj.returnTaiwanTargetDate }
      : {}),
    ...(() => {
      const bp = sanitizeReturnTaiwanBlueprint(obj.returnTaiwanBlueprint);
      return bp ? { returnTaiwanBlueprint: bp } : {};
    })(),
    ...(() => {
      if (
        isRecord(obj.externalDailyTokens) &&
        typeof obj.externalDailyTokens.dateKey === 'string' &&
        DATE_KEY_RE.test(obj.externalDailyTokens.dateKey) &&
        typeof obj.externalDailyTokens.count === 'number' &&
        Number.isFinite(obj.externalDailyTokens.count) &&
        typeof obj.externalDailyTokens.earned === 'number' &&
        Number.isFinite(obj.externalDailyTokens.earned)
      ) {
        return {
          externalDailyTokens: {
            dateKey: obj.externalDailyTokens.dateKey,
            count: Math.max(0, Math.min(20, Math.floor(obj.externalDailyTokens.count))),
            earned: Math.max(0, Math.min(500, Math.floor(obj.externalDailyTokens.earned))),
          },
        };
      }
      return {};
    })(),
    ...(() => {
      if (
        isRecord(obj.pendingParentVerifiedBonus) &&
        typeof obj.pendingParentVerifiedBonus.count === 'number' &&
        Number.isFinite(obj.pendingParentVerifiedBonus.count) &&
        obj.pendingParentVerifiedBonus.count > 0 &&
        typeof obj.pendingParentVerifiedBonus.tokens === 'number' &&
        Number.isFinite(obj.pendingParentVerifiedBonus.tokens) &&
        obj.pendingParentVerifiedBonus.tokens > 0
      ) {
        const titles = Array.isArray(obj.pendingParentVerifiedBonus.titles)
          ? obj.pendingParentVerifiedBonus.titles
              .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
              .map((t) => t.trim().slice(0, 100))
              .slice(0, 5)
          : [];
        return {
          pendingParentVerifiedBonus: {
            count: Math.min(20, Math.floor(obj.pendingParentVerifiedBonus.count)),
            tokens: Math.min(500, Math.floor(obj.pendingParentVerifiedBonus.tokens)),
            titles,
          },
        };
      }
      return {};
    })(),
    ...(() => {
      const emailCfg = sanitizeWeeklyReportEmailConfig(obj.weeklyReportEmailConfig);
      const examCfg = sanitizeWeeklyExamConfig(obj.weeklyExamConfig);
      const examHist = sanitizeWeeklyExamHistory(obj.weeklyExamHistory);
      const customQs = sanitizeCustomExamQuestions(obj.customExamQuestions);
      const mistakes = sanitizeWeeklyMistakeEvents(obj.weeklyMistakeEvents);
      const seenFp = sanitizeSeenExamFingerprints(obj.seenExamQuestionFingerprints);
      const extra: Partial<PlayerState> = {};
      if (emailCfg) extra.weeklyReportEmailConfig = emailCfg;
      if (examCfg) extra.weeklyExamConfig = examCfg;
      if (examHist) extra.weeklyExamHistory = examHist;
      if (customQs) extra.customExamQuestions = customQs;
      if (mistakes) extra.weeklyMistakeEvents = mistakes;
      if (seenFp) extra.seenExamQuestionFingerprints = seenFp;
      return extra;
    })(),
    muted: Boolean(obj.muted),
  };
}

function stripLocalSecretsForExport(
  state: PlayerState,
): Omit<PlayerState, 'parentPinHash' | 'parentRecoveryHash'> {
  // Never include the parent PIN hash, recovery passphrase hash, or private Apps Script webhook in portable exports
  const {
    parentPinHash: _omittedPinHash,
    parentRecoveryHash: _omittedRecoveryHash,
    weeklyReportEmailConfig,
    ...rest
  } = state;
  void _omittedPinHash;
  void _omittedRecoveryHash;
  if (!weeklyReportEmailConfig) {
    return rest;
  }
  const cleanRecipients = weeklyReportEmailConfig.recipients;
  if (cleanRecipients.length === 0) {
    return rest;
  }
  return {
    ...rest,
    weeklyReportEmailConfig: { recipients: [...cleanRecipients] },
  };
}

export function exportPlayerStateJson(state: PlayerState): string {
  return JSON.stringify(stripLocalSecretsForExport(state), null, 2);
}

export function exportPlayerStateCompactJson(state: PlayerState): string {
  // Compact single-line export without PIN hash or private webhook URL for serverless QV1 sync codes
  return JSON.stringify(stripLocalSecretsForExport(state));
}

/**
 * Scrubs local device secrets (PIN hash, recovery hash, webhook URL & secret) from a raw
 * localStorage JSON string — including a regex fallback for partially corrupted JSON so
 * emergency rescue downloads never leak device credentials.
 */
export function scrubLocalSecretsFromRawJson(raw: string): string {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const safe = { ...(parsed as Record<string, unknown>) };
      delete safe.parentPinHash;
      delete safe.parentPin;
      delete safe.parentRecoveryHash;
      if (
        safe.weeklyReportEmailConfig &&
        typeof safe.weeklyReportEmailConfig === 'object' &&
        !Array.isArray(safe.weeklyReportEmailConfig)
      ) {
        const emailCfg = { ...(safe.weeklyReportEmailConfig as Record<string, unknown>) };
        delete emailCfg.webhookUrl;
        delete emailCfg.webhookSecret;
        if (Array.isArray(emailCfg.recipients) && emailCfg.recipients.length > 0) {
          safe.weeklyReportEmailConfig = emailCfg;
        } else {
          delete safe.weeklyReportEmailConfig;
        }
      }
      return JSON.stringify(safe, null, 2);
    }
  } catch {
    // Fall through to regex scrub for partially corrupt JSON
  }
  return raw
    .replace(/"parentPinHash"\s*:\s*"[^"]*"\s*,?/g, '')
    .replace(/"parentPin"\s*:\s*"[^"]*"\s*,?/g, '')
    .replace(/"parentRecoveryHash"\s*:\s*"[^"]*"\s*,?/g, '')
    .replace(/"webhookUrl"\s*:\s*"[^"]*"\s*,?/g, '')
    .replace(/"webhookSecret"\s*:\s*"[^"]*"\s*,?/g, '');
}

/**
 * Preserves the destination device's existing Parent PIN hash, recovery passphrase hash, and
 * private webhook URL when restoring a portable backup, sync code, or rollback snapshot — and
 * strips any untrusted secrets from incoming payloads so a restore can never overwrite or plant them.
 */
export function mergePreservedLocalSecurity(
  current: PlayerState,
  incoming: PlayerState,
): PlayerState {
  const {
    parentPinHash: _incomingPinHash,
    parentRecoveryHash: _incomingRecoveryHash,
    weeklyReportEmailConfig: incomingEmailCfg,
    ...restIncoming
  } = incoming;
  void _incomingPinHash;
  void _incomingRecoveryHash;
  const localWebhook = current.weeklyReportEmailConfig?.webhookUrl;
  const localWebhookSecret = current.weeklyReportEmailConfig?.webhookSecret;
  const incomingRecipients = incomingEmailCfg?.recipients ?? [];
  const mergedRecipients =
    incomingRecipients.length > 0
      ? [...incomingRecipients]
      : [...(current.weeklyReportEmailConfig?.recipients ?? [])];
  const mergedEmailCfg =
    mergedRecipients.length > 0 || localWebhook || localWebhookSecret
      ? {
          recipients: mergedRecipients,
          ...(localWebhook ? { webhookUrl: localWebhook } : {}),
          ...(localWebhookSecret ? { webhookSecret: localWebhookSecret } : {}),
        }
      : undefined;

  return {
    ...restIncoming,
    ...(current.parentPinHash ? { parentPinHash: current.parentPinHash } : {}),
    ...(current.parentRecoveryHash ? { parentRecoveryHash: current.parentRecoveryHash } : {}),
    ...(mergedEmailCfg ? { weeklyReportEmailConfig: mergedEmailCfg } : {}),
  };
}

export function importPlayerStateJson(
  rawJson: string,
): { ok: true; state: PlayerState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson);
    const state = sanitizePlayerState(parsed);
    if (!state) {
      return { ok: false, error: 'That file does not look like a valid QuestVault backup.' };
    }
    return { ok: true, state };
  } catch {
    return { ok: false, error: 'Could not read that JSON backup file.' };
  }
}

function resolveDefaultStorage(): KeyValueStorage | null {
  if (typeof window === 'undefined') return null;
  try {
    const ls = window.localStorage;
    if (!ls) return null;
    // Probe access in case iframe sandbox blocks storage reads/writes
    ls.getItem(STORAGE_KEY);
    return ls;
  } catch {
    return null;
  }
}

export function saveRollbackSnapshot(
  state: PlayerState,
  storage?: KeyValueStorage | null,
): boolean {
  const resolved = storage !== undefined ? storage : resolveDefaultStorage();
  if (!resolved) return false;
  try {
    resolved.setItem(ROLLBACK_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadRollbackSnapshot(
  storage?: KeyValueStorage | null,
): PlayerState | null {
  const resolved = storage !== undefined ? storage : resolveDefaultStorage();
  if (!resolved) return null;
  try {
    const raw = resolved.getItem(ROLLBACK_STORAGE_KEY);
    if (!raw) return null;
    const parsed = importPlayerStateJson(raw);
    return parsed.ok ? parsed.state : null;
  } catch {
    return null;
  }
}

export function createLocalStorageRepository(
  storage?: KeyValueStorage | null,
): PlayerRepository {
  const resolvedStorage: KeyValueStorage | null =
    storage !== undefined ? storage : resolveDefaultStorage();
  let memoryFallback: PlayerState | null = null;
  let corruptLock = false;
  let diagnostics: RepositoryLoadDiagnostics = {};

  return {
    getDiagnostics(): RepositoryLoadDiagnostics {
      return { ...diagnostics };
    },
    clearCorruptLock(): void {
      corruptLock = false;
      diagnostics = {};
    },
    load(): PlayerState {
      if (!resolvedStorage) return memoryFallback ?? createInitialPlayerState();
      try {
        const raw = resolvedStorage.getItem(STORAGE_KEY);
        if (!raw) return createInitialPlayerState();
        const imported = importPlayerStateJson(raw);
        if (imported.ok) {
          corruptLock = false;
          return imported.state;
        }
        // Corrupt primary save: try automatic rollback snapshot BEFORE falling back
        const rollback = loadRollbackSnapshot(resolvedStorage);
        if (rollback) {
          corruptLock = false;
          diagnostics = { recoveredFromRollback: true, corruptRawBackup: raw };
          return rollback;
        }
        // No valid rollback: lock writes so next UI click NEVER permanently wipes salvageable corrupt JSON
        corruptLock = true;
        diagnostics = { corruptRawBackup: raw };
        return createInitialPlayerState();
      } catch {
        return memoryFallback ?? createInitialPlayerState();
      }
    },
    save(state: PlayerState): SaveResult {
      memoryFallback = state;
      if (!resolvedStorage) {
        return {
          ok: false,
          error:
            '目前瀏覽器無法存取本機儲存空間（可能處於無痕或受限模式），進度僅暫存於記憶體，建議立即匯出備份檔。',
        };
      }
      if (corruptLock) {
        return {
          ok: false,
          error:
            '偵測到本機存檔格式異常，為避免覆蓋原始紀錄已暫停自動寫入；請先下載救援備份，再從家長室還原或重設。',
        };
      }
      const serialized = JSON.stringify(state);
      try {
        resolvedStorage.setItem(STORAGE_KEY, serialized);
        return { ok: true };
      } catch {
        // Step 1: if a rollback copy actually exists, try freeing it first before compacting primary history
        if (
          typeof resolvedStorage.removeItem === 'function' &&
          resolvedStorage.getItem(ROLLBACK_STORAGE_KEY) !== null
        ) {
          try {
            resolvedStorage.removeItem(ROLLBACK_STORAGE_KEY);
            resolvedStorage.setItem(STORAGE_KEY, serialized);
            return { ok: true };
          } catch {
            // Continue to history compaction fallback
          }
        }
        // Step 2: archive trimmed runs and retry once, returning compactedState so caller syncs memory
        try {
          const evictedRuns = state.runHistory.slice(20);
          const archivedDailyLog = foldRunsIntoArchivedLog(state.archivedDailyLog, evictedRuns);
          const compactRest = { ...state };
          delete compactRest.seenExamQuestionFingerprints;
          const compact: PlayerState = {
            ...compactRest,
            runHistory: state.runHistory.slice(0, 20),
            writingLog: state.writingLog.slice(0, 30),
            ...(state.handwritingLog && state.handwritingLog.length > 0
              ? { handwritingLog: state.handwritingLog.slice(0, 30) }
              : {}),
            ...(state.weeklyMistakeEvents && state.weeklyMistakeEvents.length > 0
              ? { weeklyMistakeEvents: state.weeklyMistakeEvents.slice(0, 40) }
              : {}),
            ...(archivedDailyLog ? { archivedDailyLog } : {}),
          };
          resolvedStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
          memoryFallback = compact;
          return { ok: true, compacted: true, compactedState: compact };
        } catch {
          return {
            ok: false,
            error:
              '瀏覽器儲存空間不足或處於無痕模式，目前進度尚未寫入本機，建議立即匯出備份檔。',
          };
        }
      }
    },
  };
}
