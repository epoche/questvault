import type {
  DifficultyTier,
  PlayerState,
  SubjectId,
  WordMasteryRecord,
} from './types';
import { BUILTIN_CHAPTER_SERIES, isSeriesFullyCompleted } from '../subjects/chinese/chapterStories';
import { BUILTIN_CHINESE_RHETORIC_SETS } from '../subjects/chinese/chineseRhetoricSets';
import { BUILTIN_LOOK_ALIKE_SETS } from '../subjects/chinese/lookAlikeSets';
import { BUILTIN_MEASURE_IDIOM_SETS } from '../subjects/chinese/measureIdiomSets';
import { BUILTIN_RADICAL_FAMILIES } from '../subjects/chinese/radicalFamilies';
import { CHINESE_READING_QUESTS } from '../subjects/chinese/readingQuests';
import { BUILTIN_SENTENCE_PATTERN_SETS } from '../subjects/chinese/sentencePatternSets';
import { BUILTIN_SHORT_ESSAY_PROMPTS } from '../subjects/chinese/shortEssayPrompts';
import { BUILTIN_TYPO_PUNCTUATION_SETS } from '../subjects/chinese/typoPunctuationSets';
import type { ChineseTargetWord, ChineseWordSet } from '../subjects/chinese/types';
import { BUILTIN_CHINESE_SETS } from '../subjects/chinese/wordSets';
import { BUILTIN_ENGLISH_CHAPTER_SERIES } from '../subjects/english/englishChapterStories';
import { BUILTIN_FIGURATIVE_SETS } from '../subjects/english/figurativeSets';
import { ENGLISH_GRAMMAR_SETS } from '../subjects/english/grammarSets';
import { ENGLISH_READING_QUESTS } from '../subjects/english/readingQuests';
import { ENGLISH_ROOT_FAMILIES } from '../subjects/english/rootFamilies';
import { ENGLISH_SPELLING_SETS } from '../subjects/english/spellingSets';
import type { TargetWord, WordSet } from '../subjects/english/types';
import { BUILTIN_WORD_SETS } from '../subjects/english/wordSets';
import {
  ALL_EXPLORE_UNIT_IDS,
  EXPLORE_UNIT_META_LIST,
  SCIENCE_EXPLORE_UNIT_IDS,
  SOCIAL_EXPLORE_UNIT_IDS,
} from '../subjects/explore/exploreTypes';
import {
  ALL_LOGIC_MODULES,
  LOGIC_REASONING_MODULES,
  SPATIAL_MODULES,
  type LogicModuleMeta,
} from '../subjects/logic/logicTypes';
import { BAR_MODEL_UNITS } from '../subjects/math/barModelEngine';
import { CLOCK_MEASURE_UNITS } from '../subjects/math/clockMeasureEngine';
import { BUILTIN_MATH_SETS } from '../subjects/math/questSets';
import { countTotalCompletedQuests } from './achievements';
import { getAdventureMapSnapshot } from './adventureMap';
import { isoToLocalDateKey } from './date';
import { classifyWordMastery } from './mastery';
import {
  hashParentRecoveryPhrase,
  isArcadeQuestSetId,
  PARENT_RECOVERY_HASH_RE,
  verifyParentRecoveryPhrase,
} from './playerHelpers';

export { hashParentRecoveryPhrase, PARENT_RECOVERY_HASH_RE, verifyParentRecoveryPhrase };

const VALID_EN_CORE_IDS = new Set<string>([
  ...BUILTIN_WORD_SETS.map((s) => s.id),
  ...ENGLISH_READING_QUESTS.map((r) => r.id),
]);
const VALID_EN_SPELLING_IDS = new Set<string>(ENGLISH_SPELLING_SETS.map((s) => s.id));
const VALID_EN_ROOT_IDS = new Set<string>(ENGLISH_ROOT_FAMILIES.map((r) => r.id));
const VALID_EN_GRAMMAR_IDS = new Set<string>(ENGLISH_GRAMMAR_SETS.map((g) => g.id));
const VALID_EN_FIGURATIVE_IDS = new Set<string>(BUILTIN_FIGURATIVE_SETS.map((f) => f.id));
const VALID_EN_CHAPTER_EP_IDS = new Set<string>(
  BUILTIN_ENGLISH_CHAPTER_SERIES.flatMap((sr) => sr.episodes.map((ep) => ep.id)),
);
const VALID_MATH_CORE_IDS = new Set<string>(BUILTIN_MATH_SETS.map((m) => m.id));
const VALID_MATH_BAR_IDS = new Set<string>(BAR_MODEL_UNITS.map((u) => u.id));
const VALID_MATH_CLOCK_IDS = new Set<string>(CLOCK_MEASURE_UNITS.map((u) => u.id));
const VALID_ZH_CORE_IDS = new Set<string>([
  ...BUILTIN_CHINESE_SETS.map((s) => s.id),
  ...CHINESE_READING_QUESTS.map((r) => r.id),
]);
const VALID_RADICAL_IDS = new Set<string>(BUILTIN_RADICAL_FAMILIES.map((r) => r.id));
const VALID_MEASURE_IDIOM_IDS = new Set<string>(BUILTIN_MEASURE_IDIOM_SETS.map((s) => s.id));
const VALID_SENTENCE_PATTERN_IDS = new Set<string>(BUILTIN_SENTENCE_PATTERN_SETS.map((s) => s.id));
const VALID_LOOK_ALIKE_IDS = new Set<string>(BUILTIN_LOOK_ALIKE_SETS.map((s) => s.id));
const VALID_TYPO_PUNCT_IDS = new Set<string>(BUILTIN_TYPO_PUNCTUATION_SETS.map((s) => s.id));
const VALID_CHINESE_RHETORIC_IDS = new Set<string>(BUILTIN_CHINESE_RHETORIC_SETS.map((s) => s.id));
const VALID_SHORT_ESSAY_IDS = new Set<string>(BUILTIN_SHORT_ESSAY_PROMPTS.map((p) => p.id));
const VALID_ZH_CHAPTER_EP_IDS = new Set<string>(
  BUILTIN_CHAPTER_SERIES.flatMap((sr) => sr.episodes.map((ep) => ep.id)),
);

export interface WeeklySnapshot {
  windowDays: number;
  totalRuns: number;
  arcadeRuns?: number;
  soloRuns: number;
  assistedRuns: number;
  runsBySubject: Record<SubjectId, number>;
  avgAccuracyPct: number;
  soloAvgAccuracyPct: number | null;
  pendingSoloCheckCount: number;
  tokensEarned: number;
  activeDays: number;
  streakDays: number;
  writingCountThisWeek: number;
  masteredWordsCount: number;
  practicedWordsCount: number;
  completedQuestsTotal: number;
  completedRadicalsCount: number;
  totalRadicalsCount: number;
  completedChapterEpisodesCount: number;
  totalChapterEpisodesCount: number;
  completedChapterSeriesCount: number;
  totalChapterSeriesCount: number;
}

export type WeakSpotRadarFilter = SubjectId | 'explore' | 'logic';

export type WeakSpotNativeLaunch =
  | { kind: 'bar-model'; unitId: string }
  | { kind: 'logic'; moduleId: LogicModuleMeta['id'] };

export interface WeakSpotItem {
  word: string;
  subjectId: SubjectId;
  /** Fine-grained radar bucket distinguishing 'explore' (Science/Social) and 'logic' from pure 'chinese'/'math' */
  radarGroup?: WeakSpotRadarFilter;
  /** Raw lookup key for pinning the exact item as Question #1 in Mistake Clinic */
  clinicKey?: string;
  /** True when missed on `todayKey` */
  missedToday?: boolean;
  /** Optional direct native-view launch target (Bar Model 2-step or Logic & Spatial module) */
  nativeLaunch?: WeakSpotNativeLaunch;
  tier: DifficultyTier;
  missed: number;
  seen: number;
  correctFirstTry: number;
  accuracyPct: number;
  srsLevel: number;
}

export interface ParentGateChallenge {
  categoryLabel: string;
  prompt: string;
  answer: number;
  choices: number[];
}

export {
  BACKUP_REMINDER_DAYS,
  BACKUP_REMINDER_MIN_RUNS,
  computeWeeklyGoalProgress,
  getIsoWeekKey,
  getNextWeekStartTimestamp,
  getWeekStartTimestamp,
  hashParentPin,
  ISO_WEEK_KEY_RE,
  isBackupOverdue,
  PARENT_PIN_HASH_RE,
  verifyParentPin,
  WEEKLY_REWARD_PRESETS,
  type WeeklyGoalProgress,
} from './playerHelpers';

function pickInt(min: number, max: number, rng: () => number): number {
  const clamped = Math.max(0, Math.min(0.999999, rng()));
  return min + Math.floor(clamped * (max - min + 1));
}

const EXPONENT_BANK: { prompt: string; answer: number }[] = [
  { prompt: '2⁵ − 13 = ?', answer: 19 },
  { prompt: '3⁴ − 26 = ?', answer: 55 },
  { prompt: '5³ − 48 = ?', answer: 77 },
  { prompt: '4³ + 19 = ?', answer: 83 },
  { prompt: '2⁶ − 17 = ?', answer: 47 },
  { prompt: '3³ × 2 − 15 = ?', answer: 39 },
  { prompt: '6² + 29 = ?', answer: 65 },
  { prompt: '7² − 18 = ?', answer: 31 },
];

const PERCENT_BANK: { prompt: string; answer: number }[] = [
  { prompt: '15% of 240 = ?', answer: 36 },
  { prompt: '25% of 184 = ?', answer: 46 },
  { prompt: '35% of 120 = ?', answer: 42 },
  { prompt: '15% of 160 = ?', answer: 24 },
  { prompt: '45% of 80 = ?', answer: 36 },
  { prompt: '30% of 140 = ?', answer: 42 },
  { prompt: '12% of 250 = ?', answer: 30 },
  { prompt: '18% of 150 = ?', answer: 27 },
];

export function createParentGateChallenge(rng: () => number = Math.random): ParentGateChallenge {
  const kind = pickInt(0, 4, rng);
  let categoryLabel = '一元一次方程式';
  let prompt = '';
  let answer = 12;

  if (kind === 0) {
    // Linear equation: a*x - b = c or a*x + b = c -> solve for x
    categoryLabel = '一元一次方程式';
    const a = pickInt(3, 7, rng);
    const x = pickInt(8, 19, rng);
    const b = pickInt(5, 19, rng);
    const subtract = pickInt(0, 1, rng) === 0;
    const c = subtract ? a * x - b : a * x + b;
    prompt = subtract ? `${a}x − ${b} = ${c}，求 x = ?` : `${a}x + ${b} = ${c}，求 x = ?`;
    answer = x;
  } else if (kind === 1) {
    // Exponents
    categoryLabel = '次方運算';
    const item = EXPONENT_BANK[pickInt(0, EXPONENT_BANK.length - 1, rng)];
    prompt = item.prompt;
    answer = item.answer;
  } else if (kind === 2) {
    // Square roots
    categoryLabel = '平方根運算';
    const root = pickInt(9, 16, rng);
    const sq = root * root;
    const extra = pickInt(13, 29, rng);
    prompt = `√${sq} + ${extra} = ?`;
    answer = root + extra;
  } else if (kind === 3) {
    // Percentages
    categoryLabel = '百分比計算';
    const item = PERCENT_BANK[pickInt(0, PERCENT_BANK.length - 1, rng)];
    prompt = item.prompt;
    answer = item.answer;
  } else {
    // Signed negative multiplication: (-a) * (-b) - k = ?
    categoryLabel = '負數運算';
    const a = pickInt(6, 12, rng);
    const b = pickInt(5, 9, rng);
    const k = pickInt(11, Math.min(27, a * b - 5), rng);
    prompt = `(−${a}) × (−${b}) − ${k} = ?`;
    answer = a * b - k;
  }

  const candidateOffsets = [-10, -4, 4, 6, 10, 12];
  const distractors: number[] = [];
  for (const off of candidateOffsets) {
    const val = answer + off;
    if (val > 0 && val !== answer && !distractors.includes(val)) {
      distractors.push(val);
    }
    if (distractors.length >= 3) break;
  }
  const choices = [answer, ...distractors];
  for (let i = choices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.max(0, Math.min(0.999999, rng())) * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return {
    categoryLabel,
    prompt,
    answer,
    choices,
  };
}

export function computeWeeklySnapshot(
  player: PlayerState,
  nowIso: string = new Date().toISOString(),
  windowDays = 7,
): WeeklySnapshot {
  const nowMs = Date.parse(nowIso);
  const cutoffMs = Number.isFinite(nowMs) ? nowMs - windowDays * 24 * 60 * 60 * 1000 : 0;

  const recentRuns = player.runHistory.filter((r) => {
    const t = Date.parse(r.completedAt);
    return Number.isFinite(t) && t >= cutoffMs && t <= nowMs + 60_000;
  });

  const runsBySubject: Record<SubjectId, number> = { english: 0, math: 0, chinese: 0 };
  let formalRuns = 0;
  let arcadeRuns = 0;
  let accSum = 0;
  let soloRuns = 0;
  let assistedRuns = 0;
  let soloAccSum = 0;
  let tokensEarned = 0;
  const daySet = new Set<string>();

  for (const r of recentRuns) {
    tokensEarned += r.tokensEarned;
    daySet.add(isoToLocalDateKey(r.completedAt));
    if (isArcadeQuestSetId(r.questSetId)) {
      arcadeRuns += 1;
      continue;
    }
    formalRuns += 1;
    runsBySubject[r.subjectId] = (runsBySubject[r.subjectId] ?? 0) + 1;
    accSum += r.accuracyPct;
    if (r.assisted) {
      assistedRuns += 1;
    } else {
      soloRuns += 1;
      soloAccSum += r.accuracyPct;
    }
  }

  const writingCountThisWeek = player.writingLog.filter((w) => {
    const t = Date.parse(w.createdAt);
    return Number.isFinite(t) && t >= cutoffMs && t <= nowMs + 60_000;
  }).length;

  const masteryValues = Object.values(player.wordMastery);
  const masteredWordsCount = masteryValues.filter(
    (rec) => classifyWordMastery(rec) === 'mastered',
  ).length;

  const radicalIdSet = new Set(BUILTIN_RADICAL_FAMILIES.map((f) => f.id));
  const completedRadicalsCount = (player.completedRadicalIds ?? []).filter((id) =>
    radicalIdSet.has(id),
  ).length;

  const allEpIds = new Set(
    BUILTIN_CHAPTER_SERIES.flatMap((s) => s.episodes.map((e) => e.id)),
  );
  const completedEpIds = player.completedChapterEpisodeIds ?? [];
  const completedChapterEpisodesCount = completedEpIds.filter((id) => allEpIds.has(id)).length;
  const completedChapterSeriesCount = BUILTIN_CHAPTER_SERIES.filter((s) =>
    isSeriesFullyCompleted(s, completedEpIds),
  ).length;
  const pendingSoloCheckCount = player.pendingSoloChecks
    ? Object.keys(player.pendingSoloChecks).length
    : 0;

  return {
    windowDays,
    totalRuns: formalRuns,
    arcadeRuns,
    soloRuns,
    assistedRuns,
    runsBySubject,
    avgAccuracyPct: formalRuns > 0 ? Math.round(accSum / formalRuns) : 0,
    soloAvgAccuracyPct: soloRuns > 0 ? Math.round(soloAccSum / soloRuns) : null,
    pendingSoloCheckCount,
    tokensEarned,
    activeDays: daySet.size,
    streakDays: player.streakDays ?? 0,
    writingCountThisWeek,
    masteredWordsCount,
    practicedWordsCount: masteryValues.length,
    completedQuestsTotal: countTotalCompletedQuests(player),
    completedRadicalsCount,
    totalRadicalsCount: BUILTIN_RADICAL_FAMILIES.length,
    completedChapterEpisodesCount,
    totalChapterEpisodesCount: allEpIds.size,
    completedChapterSeriesCount,
    totalChapterSeriesCount: BUILTIN_CHAPTER_SERIES.length,
  };
}

let _builtinEnWordSet: Set<string> | null = null;
function getBuiltinEnWordSet(): Set<string> {
  if (!_builtinEnWordSet) {
    const words = new Set<string>();
    for (const s of BUILTIN_WORD_SETS) {
      for (const w of s.words) {
        words.add(w.word.trim().toLowerCase());
      }
    }
    for (const fam of ENGLISH_ROOT_FAMILIES) {
      for (const it of fam.items) {
        words.add(it.word.trim().toLowerCase());
      }
    }
    for (const gs of ENGLISH_GRAMMAR_SETS) {
      for (const q of gs.questions) {
        words.add(q.targetAnswer.trim().toLowerCase());
      }
    }
    for (const fs of BUILTIN_FIGURATIVE_SETS) {
      for (const q of fs.questions) {
        const keyLabel = (q.highlightPhrase?.trim() || q.choices[q.correctIndex] || '')
          .trim()
          .toLowerCase();
        if (keyLabel) words.add(keyLabel);
      }
    }
    _builtinEnWordSet = words;
  }
  return _builtinEnWordSet;
}

export function getWeakSpotRadar(
  wordMastery: Record<string, WordMasteryRecord>,
  subjectFilter?: WeakSpotRadarFilter,
  limit = 10,
  includeExplore = true,
  excludeSpellingVerifiedWords?: Record<string, import('./types').SpellingVerifiedRecord>,
  customWordSets?: readonly import('./types').CustomWordSetRecord[],
  todayKey?: string,
  weeklyMistakeEvents?: readonly import('./exam/examTypes').WeeklyMistakeEvent[],
): WeakSpotItem[] {
  const rows: WeakSpotItem[] = [];
  const builtinEnWords = excludeSpellingVerifiedWords ? getBuiltinEnWordSet() : null;
  const customEnWords =
    excludeSpellingVerifiedWords && customWordSets && customWordSets.length > 0
      ? new Set(
          customWordSets
            .filter((s) => s.subjectId !== 'chinese')
            .flatMap((s) => s.words.map((w) => w.word.trim().toLowerCase())),
        )
      : null;
  const exploreBuckets = new Map<
    string,
    {
      word: string;
      unitId: string;
      subjectId: SubjectId;
      tier: DifficultyTier;
      missed: number;
      seen: number;
      correctFirstTry: number;
      srsLevel: number;
      missedToday: boolean;
    }
  >();

  if (subjectFilter !== 'logic') {
    for (const rec of Object.values(wordMastery)) {
      const isExploreKey = rec.word.trim().toLowerCase().startsWith('explore:');
      if (isExploreKey && !includeExplore && subjectFilter !== 'explore') continue;
      const recSubj: SubjectId = rec.subjectId ?? 'english';
      const group: WeakSpotRadarFilter = isExploreKey ? 'explore' : recSubj;
      const matchesFilter =
        !subjectFilter ||
        group === subjectFilter ||
        (subjectFilter === 'chinese' && isExploreKey && includeExplore);
      if (!matchesFilter) continue;
      if (rec.missed <= 0 && rec.correctFirstTry >= rec.seen) continue;
      if (
        recSubj === 'english' &&
        excludeSpellingVerifiedWords &&
        builtinEnWords
      ) {
        const lowerKey = rec.word
          .trim()
          .toLowerCase()
          .replace(/[’‘]/g, "'")
          .replace(/[–—]/g, '-')
          .replace(/\s+/g, ' ');
        const isNonSpellingEnglish =
          builtinEnWords.has(lowerKey) || (customEnWords ? customEnWords.has(lowerKey) : false);
        if (excludeSpellingVerifiedWords[lowerKey] && !isNonSpellingEnglish) {
          continue;
        }
      }

      const isMissedToday = Boolean(
        todayKey && rec.lastMissedAt && isoToLocalDateKey(rec.lastMissedAt) === todayKey,
      );

      if (isExploreKey) {
        const parts = rec.word.split(':');
        const unitId = (parts[1] ?? '').trim();
        const unitMeta = EXPLORE_UNIT_META_LIST.find((u) => u.id === unitId);
        const displayWord = unitMeta
          ? `${unitMeta.domain === 'science' ? '自然' : '社會'}·${unitMeta.title}`
          : `探索題·${unitId}`;
        const bucketKey = `${recSubj}|${displayWord}`;
        const existing = exploreBuckets.get(bucketKey);
        if (existing) {
          existing.missed += rec.missed;
          existing.seen += rec.seen;
          existing.correctFirstTry += rec.correctFirstTry;
          existing.srsLevel = Math.min(existing.srsLevel, rec.srsLevel ?? 0);
          existing.missedToday = existing.missedToday || isMissedToday;
          if (rec.tier > existing.tier) existing.tier = rec.tier;
        } else {
          exploreBuckets.set(bucketKey, {
            word: displayWord,
            unitId,
            subjectId: recSubj,
            tier: rec.tier,
            missed: rec.missed,
            seen: rec.seen,
            correctFirstTry: rec.correctFirstTry,
            srsLevel: rec.srsLevel ?? 0,
            missedToday: isMissedToday,
          });
        }
        continue;
      }

      const accuracyPct =
        rec.seen > 0 ? Math.round((rec.correctFirstTry / rec.seen) * 100) : 0;
      rows.push({
        word: rec.word,
        subjectId: recSubj,
        radarGroup: group,
        clinicKey: rec.word,
        ...(isMissedToday ? { missedToday: true } : {}),
        tier: rec.tier,
        missed: rec.missed,
        seen: rec.seen,
        correctFirstTry: rec.correctFirstTry,
        accuracyPct,
        srsLevel: rec.srsLevel ?? 0,
      });
    }

    for (const bucket of exploreBuckets.values()) {
      rows.push({
        word: bucket.word,
        subjectId: bucket.subjectId,
        radarGroup: 'explore',
        clinicKey: `explore:${bucket.unitId}`,
        ...(bucket.missedToday ? { missedToday: true } : {}),
        tier: bucket.tier,
        missed: bucket.missed,
        seen: bucket.seen,
        correctFirstTry: bucket.correctFirstTry,
        accuracyPct:
          bucket.seen > 0 ? Math.round((bucket.correctFirstTry / bucket.seen) * 100) : 0,
        srsLevel: bucket.srsLevel,
      });
    }
  }

  // Phase 3: Surface Bar Model (math) & Logic & Spatial (logic) weeklyMistakeEvents in Parent Weak-Spot Radar
  if (weeklyMistakeEvents && weeklyMistakeEvents.length > 0) {
    const barBuckets = new Map<
      string,
      { unitId: string; title: string; tier: DifficultyTier; missed: number; missedToday: boolean }
    >();
    const logicBuckets = new Map<
      LogicModuleMeta['id'],
      { moduleId: LogicModuleMeta['id']; title: string; tier: DifficultyTier; missed: number; missedToday: boolean }
    >();

    for (const ev of weeklyMistakeEvents) {
      const qid = (ev.sourceQuestId || ev.itemKey || '').trim();
      if (!qid) continue;
      const isToday = Boolean(todayKey && ev.dateKey === todayKey);

      const barUnit = BAR_MODEL_UNITS.find((u) => u.id === qid);
      if (barUnit) {
        if (subjectFilter && subjectFilter !== 'math') continue;
        const prev = barBuckets.get(barUnit.id);
        if (prev) {
          prev.missed += 1;
          prev.missedToday = prev.missedToday || isToday;
        } else {
          barBuckets.set(barUnit.id, {
            unitId: barUnit.id,
            title: `線段圖 · ${barUnit.title}`,
            tier: ev.tier ?? barUnit.tier,
            missed: 1,
            missedToday: isToday,
          });
        }
        continue;
      }

      const strippedLogic = qid.toLowerCase().startsWith('logic-')
        ? qid.toLowerCase().slice(6)
        : qid.toLowerCase();
      const logicMod = ALL_LOGIC_MODULES.find((m) => m.id === strippedLogic);
      if (logicMod) {
        if (subjectFilter && subjectFilter !== 'logic') continue;
        const prev = logicBuckets.get(logicMod.id);
        if (prev) {
          prev.missed += 1;
          prev.missedToday = prev.missedToday || isToday;
        } else {
          logicBuckets.set(logicMod.id, {
            moduleId: logicMod.id,
            title: `邏輯空間 · ${logicMod.zhTitle}`,
            tier: ev.tier ?? 3,
            missed: 1,
            missedToday: isToday,
          });
        }
      }
    }

    for (const bm of barBuckets.values()) {
      rows.push({
        word: bm.title,
        subjectId: 'math',
        radarGroup: 'math',
        clinicKey: bm.unitId,
        ...(bm.missedToday ? { missedToday: true } : {}),
        nativeLaunch: { kind: 'bar-model', unitId: bm.unitId },
        tier: bm.tier,
        missed: bm.missed,
        seen: bm.missed,
        correctFirstTry: 0,
        accuracyPct: 0,
        srsLevel: 0,
      });
    }

    for (const lm of logicBuckets.values()) {
      rows.push({
        word: lm.title,
        subjectId: 'math',
        radarGroup: 'logic',
        clinicKey: `logic-${lm.moduleId}`,
        ...(lm.missedToday ? { missedToday: true } : {}),
        nativeLaunch: { kind: 'logic', moduleId: lm.moduleId },
        tier: lm.tier,
        missed: lm.missed,
        seen: lm.missed,
        correctFirstTry: 0,
        accuracyPct: 0,
        srsLevel: 0,
      });
    }
  }

  return rows
    .sort((a, b) => {
      if (b.missed !== a.missed) return b.missed - a.missed;
      if (a.accuracyPct !== b.accuracyPct) return a.accuracyPct - b.accuracyPct;
      return a.word.localeCompare(b.word);
    })
    .slice(0, Math.max(1, limit));
}

export function buildWeeklyReviewEnglishSet(player: PlayerState): WordSet {
  const lookup = new Map<string, TargetWord>();
  for (const set of BUILTIN_WORD_SETS) {
    for (const w of set.words) {
      lookup.set(w.word.toLowerCase(), w);
    }
  }

  const picked: TargetWord[] = [];
  const seenKeys = new Set<string>();
  const addWord = (tw: TargetWord | undefined) => {
    if (!tw || picked.length >= 5) return;
    const k = tw.word.toLowerCase();
    if (seenKeys.has(k)) return;
    seenKeys.add(k);
    picked.push(tw);
  };

  // 1. Weak-spot missed words first
  for (const weak of getWeakSpotRadar(player.wordMastery, 'english', 15, false)) {
    addWord(lookup.get(weak.word.toLowerCase()));
  }

  // 2. Fallback: least-recently-seen English words in wordMastery
  if (picked.length < 5) {
    const enRecs = Object.values(player.wordMastery)
      .filter((r) => (r.subjectId ?? 'english') === 'english')
      .sort((a, b) => a.lastSeenAt.localeCompare(b.lastSeenAt));
    for (const rec of enRecs) {
      addWord(lookup.get(rec.word.toLowerCase()));
    }
  }

  // 3. Final fallback: player's active English tier words
  if (picked.length < 5) {
    const tier = player.subjectTiers?.english ?? player.activeTier ?? 2;
    const tierSets = BUILTIN_WORD_SETS.filter((s) => s.tier === tier);
    for (const s of tierSets) {
      for (const w of s.words) {
        addWord(w);
      }
    }
  }

  return {
    id: 'en-weekly-parent-review',
    subjectId: 'english',
    tier: picked[0]?.tier ?? 2,
    title: 'Weekly Review Spotlight',
    shortTag: 'Weekly 1.5×',
    accentHex: '#2563EB',
    bgHex: '#EFF6FF',
    emblemCollectibleId: 'fairytale-slipper-bunny',
    isRematch: true,
    tokenMultiplier: 1.5,
    forgeScenario: 'Show off your Weekly Review mastery! Write 1 vivid sentence using your focus words.',
    starterChips: ['This week I mastered how to ', 'During our weekend adventure, ', 'I felt proud when '],
    words: picked,
  };
}

export function buildWeeklyReviewChineseSet(player: PlayerState): ChineseWordSet {
  const lookup = new Map<string, ChineseTargetWord>();
  for (const set of BUILTIN_CHINESE_SETS) {
    for (const w of set.words) {
      lookup.set(w.word, w);
    }
  }

  const picked: ChineseTargetWord[] = [];
  const seenKeys = new Set<string>();
  const addWord = (tw: ChineseTargetWord | undefined) => {
    if (!tw || picked.length >= 5) return;
    if (seenKeys.has(tw.word)) return;
    seenKeys.add(tw.word);
    picked.push(tw);
  };

  // 1. Weak-spot missed Chinese words first
  for (const weak of getWeakSpotRadar(player.wordMastery, 'chinese', 15, false)) {
    addWord(lookup.get(weak.word));
  }

  // 2. Fallback: least-recently-seen Chinese words
  if (picked.length < 5) {
    const zhRecs = Object.values(player.wordMastery)
      .filter((r) => r.subjectId === 'chinese')
      .sort((a, b) => a.lastSeenAt.localeCompare(b.lastSeenAt));
    for (const rec of zhRecs) {
      addWord(lookup.get(rec.word));
    }
  }

  // 3. Final fallback: player's active Chinese tier words
  if (picked.length < 5) {
    const tier = player.subjectTiers?.chinese ?? 2;
    const tierSets = BUILTIN_CHINESE_SETS.filter((s) => s.tier === tier);
    for (const s of tierSets) {
      for (const w of s.words) {
        addWord(w);
      }
    }
  }

  return {
    id: 'zh-weekly-parent-review',
    subjectId: 'chinese',
    tier: picked[0]?.tier ?? 2,
    title: '每週錯題特訓關',
    shortTag: '每週 1.5×',
    accentHex: '#DB2777',
    bgHex: '#FDF2F8',
    emblemCollectibleId: 'lunar-hongbao-bunny',
    isRematch: true,
    tokenMultiplier: 1.5,
    forgeScenario: '把本週重點複習的中文詞語收進一句生動句子裡，拿下 1.5× 週複習獎勵！',
    starterChips: ['這星期我最拿手的詞語是', '週末和家人一起出門時，我', '經過這次複習，我終於學會'],
    words: picked,
  };
}

export interface LogicModuleOverviewItem {
  meta: LogicModuleMeta;
  cleared: boolean;
  runs: number;
  totalCorrect: number;
  totalQuestions: number;
  accuracyPct: number | null;
}

export interface LogicLabOverview {
  spatialCleared: number;
  spatialTotal: number;
  logicCleared: number;
  logicTotal: number;
  totalCleared: number;
  totalModules: number;
  totalRuns: number;
  totalCorrect: number;
  totalQuestions: number;
  avgAccuracyPct: number | null;
  modules: LogicModuleOverviewItem[];
}

export function computeLogicLabOverview(player: PlayerState): LogicLabOverview {
  const completedSet = new Set(
    Array.isArray(player.completedLogicModuleIds) ? player.completedLogicModuleIds : [],
  );
  const statsMap =
    player.logicStats && typeof player.logicStats === 'object' ? player.logicStats : {};

  let totalRuns = 0;
  let totalCorrect = 0;
  let totalQuestions = 0;

  const modules: LogicModuleOverviewItem[] = ALL_LOGIC_MODULES.map((meta) => {
    const stat = statsMap[meta.id];
    const runs = stat && Number.isFinite(stat.runs) ? Math.max(0, Math.floor(stat.runs)) : 0;
    const q =
      stat && Number.isFinite(stat.totalQuestions)
        ? Math.max(0, Math.floor(stat.totalQuestions))
        : 0;
    const c =
      stat && Number.isFinite(stat.totalCorrect)
        ? Math.max(0, Math.min(q, Math.floor(stat.totalCorrect)))
        : 0;
    totalRuns += runs;
    totalCorrect += c;
    totalQuestions += q;
    return {
      meta,
      cleared: completedSet.has(meta.id),
      runs,
      totalCorrect: c,
      totalQuestions: q,
      accuracyPct: q > 0 ? Math.round((c / q) * 100) : null,
    };
  });

  const spatialCleared = SPATIAL_MODULES.filter((m) => completedSet.has(m.id)).length;
  const logicCleared = LOGIC_REASONING_MODULES.filter((m) => completedSet.has(m.id)).length;

  return {
    spatialCleared,
    spatialTotal: SPATIAL_MODULES.length,
    logicCleared,
    logicTotal: LOGIC_REASONING_MODULES.length,
    totalCleared: spatialCleared + logicCleared,
    totalModules: ALL_LOGIC_MODULES.length,
    totalRuns,
    totalCorrect,
    totalQuestions,
    avgAccuracyPct: totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : null,
    modules,
  };
}

export interface ExploreLabOverview {
  scienceCleared: number;
  scienceTotal: number;
  socialCleared: number;
  socialTotal: number;
  totalCleared: number;
  totalUnits: number;
  units: {
    id: string;
    domain: 'science' | 'social';
    tier: DifficultyTier;
    title: string;
    emoji: string;
    cleared: boolean;
  }[];
}

export function computeExploreLabOverview(player: PlayerState): ExploreLabOverview {
  const validSciSet = new Set<string>(SCIENCE_EXPLORE_UNIT_IDS);
  const validSocSet = new Set<string>(SOCIAL_EXPLORE_UNIT_IDS);
  const completedSet = new Set(
    Array.isArray(player.completedExploreUnitIds) ? player.completedExploreUnitIds : [],
  );
  const scienceCleared = countUniqueIds(player.completedExploreUnitIds, validSciSet);
  const socialCleared = countUniqueIds(player.completedExploreUnitIds, validSocSet);
  return {
    scienceCleared,
    scienceTotal: SCIENCE_EXPLORE_UNIT_IDS.length,
    socialCleared,
    socialTotal: SOCIAL_EXPLORE_UNIT_IDS.length,
    totalCleared: scienceCleared + socialCleared,
    totalUnits: ALL_EXPLORE_UNIT_IDS.length,
    units: EXPLORE_UNIT_META_LIST.map((u) => ({
      id: u.id,
      domain: u.domain,
      tier: u.tier,
      title: u.title,
      emoji: u.domain === 'science' ? '🔬' : '🗺️',
      cleared: completedSet.has(u.id),
    })),
  };
}

export function formatWeeklyReportText(
  player: PlayerState,
  nowIso: string = new Date().toISOString(),
): string {
  const snap = computeWeeklySnapshot(player, nowIso);
  const logicOverview = computeLogicLabOverview(player);
  const exploreOverview = computeExploreLabOverview(player);
  const spellingCleared = countUniqueIds(player.completedSpellingIds, VALID_EN_SPELLING_IDS);
  const weakEn = getWeakSpotRadar(player.wordMastery, 'english', 5);
  const weakZh = getWeakSpotRadar(player.wordMastery, 'chinese', 5);
  const weakMath = getWeakSpotRadar(player.wordMastery, 'math', 5);
  const dateLabel = isoToLocalDateKey(nowIso);
  const adventure = getAdventureMapSnapshot(player, dateLabel);
  const clearedWeeks = player.adventureWeeksCleared ?? 0;

  const enGrade = (player.subjectTiers?.english ?? player.activeTier ?? 2) + 1;
  const mathGrade = (player.subjectTiers?.math ?? 2) + 1;
  const zhGrade = (player.subjectTiers?.chinese ?? 2) + 1;
  const zhGradeChar = ['二', '三', '四', '五', '六'][Math.max(0, Math.min(4, zhGrade - 2))];

  const pendingTitles = Object.values(player.pendingSoloChecks ?? {})
    .slice(0, 5)
    .map((p) => p.title);

  const lines: string[] = [
    `QuestVault 每週學習報告（${player.displayName}｜截至 ${dateLabel}）`,
    `========================================`,
    `目前各科年級：英文 Grade ${enGrade}｜數學 Grade ${mathGrade}｜中文 小${zhGradeChar} (G${zhGrade})`,
    `近 7 天完成關卡：${snap.totalRuns} 次（獨立 ${snap.soloRuns}｜親子共學 ${snap.assistedRuns}；英文 ${snap.runsBySubject.english}｜數學 ${snap.runsBySubject.math}｜中文 ${snap.runsBySubject.chinese}）`,
    `平均正確率：${snap.soloAvgAccuracyPct !== null ? `獨立 ${snap.soloAvgAccuracyPct}%` : snap.totalRuns > 0 ? `${snap.avgAccuracyPct}%` : '尚無本週紀錄'}${snap.pendingSoloCheckCount > 0 ? `｜待獨立複驗 ${snap.pendingSoloCheckCount} 關` : ''}`,
    `近 7 天活躍天數：${snap.activeDays} 天｜連續學習：${snap.streakDays} 天`,
    `本週 7 天尋寶地圖：${adventure.stampedCount} / 7 天（${adventure.weekKey}${clearedWeeks > 0 ? `｜累計全勤 ${clearedWeeks} 週` : ''}）`,
    `近 7 天賺取 Tokens：+${snap.tokensEarned}｜本週造句：${snap.writingCountThisWeek} 句`,
    `累積精熟詞彙／技能：${snap.masteredWordsCount} / ${snap.practicedWordsCount}`,
    `美式 Spelling Bee：過關 ${spellingCleared} / ${ENGLISH_SPELLING_SETS.length} 組（${spellingCleared * 5}/${ENGLISH_SPELLING_SETS.length * 5} 詞）｜90 秒 Spell-Off 最佳 ${player.bestSpellOffScore ?? 0} 詞`,
    `中文部首工廠：${snap.completedRadicalsCount} / ${snap.totalRadicalsCount} 家族｜章節微小說：${snap.completedChapterEpisodesCount} / ${snap.totalChapterEpisodesCount} 集（全系列過關 ${snap.completedChapterSeriesCount}/${snap.totalChapterSeriesCount}）`,
    `邏輯與空間思維館：過關 ${logicOverview.totalCleared} / ${logicOverview.totalModules} 模組（空間 ${logicOverview.spatialCleared}/${logicOverview.spatialTotal}｜邏輯運算 ${logicOverview.logicCleared}/${logicOverview.logicTotal}）｜累計 ${logicOverview.totalRuns} 回合${logicOverview.avgAccuracyPct !== null ? `（正確率 ${logicOverview.avgAccuracyPct}%）` : ''}`,
    `自然＆台灣社會探索館：過關 ${exploreOverview.totalCleared} / ${exploreOverview.totalUnits} 單元（自然 ${exploreOverview.scienceCleared}/${exploreOverview.scienceTotal}｜社會 ${exploreOverview.socialCleared}/${exploreOverview.socialTotal}）`,
    ...(pendingTitles.length > 0
      ? [`待獨立複驗關卡：${pendingTitles.join('、')}${snap.pendingSoloCheckCount > pendingTitles.length ? ' 等' : ''}`]
      : []),
    ``,
    `【待加強弱點雷達】`,
    `- 英文重點詞：${weakEn.length > 0 ? weakEn.map((w) => `${w.word}（錯 ${w.missed} 次）`).join('、') : '目前無常錯詞，表現很棒！'}`,
    `- 中文重點詞：${weakZh.length > 0 ? weakZh.map((w) => `${w.word}（錯 ${w.missed} 次）`).join('、') : '目前無常錯詞，表現很棒！'}`,
    `- 數學重點題：${weakMath.length > 0 ? weakMath.map((w) => `${w.word}（錯 ${w.missed} 次）`).join('、') : '目前無常錯題型，表現很棒！'}`,
  ];

  const recentWritings = player.writingLog.slice(0, 3);
  if (recentWritings.length > 0) {
    lines.push('', '【近期精選造句】');
    for (const w of recentWritings) {
      const tag = w.subjectId === 'chinese' ? '中文' : '英文';
      lines.push(`- [${tag}] ${w.sentence}`);
    }
  }

  return lines.join('\n');
}

export interface DailyTrendPoint {
  dateKey: string;
  shortLabel: string;
  runs: number;
  avgAccuracyPct: number | null;
  tokensEarned: number;
}

export interface LabCoverageItem {
  id: 'english' | 'math' | 'chinese' | 'logic' | 'explore';
  label: string;
  zhLabel: string;
  emoji: string;
  completed: number;
  total: number;
  pct: number;
  colorHex: string;
  bgHex: string;
}

export interface Learning14DayTrend {
  days: DailyTrendPoint[];
  totalRuns14d: number;
  activeDays14d: number;
  avgAccuracy14d: number | null;
  maxDailyRuns: number;
  labCoverage: LabCoverageItem[];
}

function parseDateKeyLocal(dateKey: string): { y: number; m: number; d: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (m) {
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const day = Number(m[3]);
    const dt = new Date(y, mo - 1, day);
    if (dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === day) {
      return { y, m: mo, d: day };
    }
  }
  const now = new Date();
  return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
}

function formatDateKeyYmd(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function countUniqueIds(ids?: string[], whitelist?: Set<string>): number {
  if (!Array.isArray(ids) || ids.length === 0) return 0;
  const unique = new Set<string>();
  for (const id of ids) {
    if (typeof id !== 'string' || id.length === 0) continue;
    if (whitelist && !whitelist.has(id)) continue;
    unique.add(id);
  }
  return unique.size;
}

/**
 * Pure 14-day learning trend + 4-Hall coverage breakdown for Parent Corner SVG charts.
 * Uses local calendar arithmetic so month/year boundaries (including leap years) stay exact.
 */
export function compute14DayTrend(
  player: PlayerState,
  todayKey: string,
): Learning14DayTrend {
  const { y, m, d } = parseDateKeyLocal(todayKey);
  const buckets = new Map<
    string,
    { runs: number; accSum: number; accCount: number; tokens: number }
  >();
  const orderedKeys: { dateKey: string; shortLabel: string }[] = [];

  for (let offset = 13; offset >= 0; offset -= 1) {
    const dt = new Date(y, m - 1, d - offset);
    const dk = formatDateKeyYmd(dt);
    const shortLabel = `${dt.getMonth() + 1}/${dt.getDate()}`;
    orderedKeys.push({ dateKey: dk, shortLabel });
    buckets.set(dk, { runs: 0, accSum: 0, accCount: 0, tokens: 0 });
  }

  for (const run of player.runHistory) {
    if (
      !run ||
      typeof run.completedAt !== 'string' ||
      !Number.isFinite(Date.parse(run.completedAt))
    ) {
      continue;
    }
    const dk = isoToLocalDateKey(run.completedAt);
    const bucket = buckets.get(dk);
    if (!bucket) continue;
    bucket.runs += 1;
    if (typeof run.accuracyPct === 'number' && Number.isFinite(run.accuracyPct)) {
      bucket.accSum += Math.max(0, Math.min(100, run.accuracyPct));
      bucket.accCount += 1;
    }
    if (typeof run.tokensEarned === 'number' && Number.isFinite(run.tokensEarned) && run.tokensEarned > 0) {
      bucket.tokens += Math.floor(run.tokensEarned);
    }
  }

  let totalRuns14d = 0;
  let activeDays14d = 0;
  let totalAccSum = 0;
  let totalAccCount = 0;
  let maxDailyRuns = 1;

  const days: DailyTrendPoint[] = orderedKeys.map(({ dateKey, shortLabel }) => {
    const b = buckets.get(dateKey)!;
    totalRuns14d += b.runs;
    if (b.runs > 0) activeDays14d += 1;
    if (b.runs > maxDailyRuns) maxDailyRuns = b.runs;
    totalAccSum += b.accSum;
    totalAccCount += b.accCount;
    return {
      dateKey,
      shortLabel,
      runs: b.runs,
      avgAccuracyPct: b.accCount > 0 ? Math.round(b.accSum / b.accCount) : null,
      tokensEarned: b.tokens,
    };
  });

  const completedEnCore = countUniqueIds(player.completedQuestSetIds, VALID_EN_CORE_IDS);
  const enDone =
    completedEnCore +
    countUniqueIds(player.completedEnglishRootIds, VALID_EN_ROOT_IDS) +
    countUniqueIds(player.completedGrammarIds, VALID_EN_GRAMMAR_IDS) +
    countUniqueIds(player.completedSpellingIds, VALID_EN_SPELLING_IDS) +
    countUniqueIds(player.completedFigurativeIds, VALID_EN_FIGURATIVE_IDS) +
    countUniqueIds(player.completedEnglishChapterIds, VALID_EN_CHAPTER_EP_IDS);
  // Fully dynamic English total derived from live catalogs (zero hardcoded magic numbers)
  const enTotal = Math.max(
    1,
    VALID_EN_CORE_IDS.size +
      VALID_EN_ROOT_IDS.size +
      VALID_EN_GRAMMAR_IDS.size +
      VALID_EN_SPELLING_IDS.size +
      VALID_EN_FIGURATIVE_IDS.size +
      VALID_EN_CHAPTER_EP_IDS.size,
  );

  const completedMathCore = countUniqueIds(player.completedQuestSetIds, VALID_MATH_CORE_IDS);
  const mathDone =
    completedMathCore +
    countUniqueIds(player.completedBarModelIds, VALID_MATH_BAR_IDS) +
    countUniqueIds(player.completedClockMeasureIds, VALID_MATH_CLOCK_IDS);
  // Fully dynamic Math total derived from live catalogs
  const mathTotal = Math.max(
    1,
    VALID_MATH_CORE_IDS.size + VALID_MATH_BAR_IDS.size + VALID_MATH_CLOCK_IDS.size,
  );

  const completedZhCore = countUniqueIds(player.completedQuestSetIds, VALID_ZH_CORE_IDS);
  const zhDone =
    completedZhCore +
    countUniqueIds(player.completedRadicalIds, VALID_RADICAL_IDS) +
    countUniqueIds(player.completedMeasureIds, VALID_MEASURE_IDIOM_IDS) +
    countUniqueIds(player.completedSentencePatternIds, VALID_SENTENCE_PATTERN_IDS) +
    countUniqueIds(player.completedLookAlikeIds, VALID_LOOK_ALIKE_IDS) +
    countUniqueIds(player.completedTypoPunctuationIds, VALID_TYPO_PUNCT_IDS) +
    countUniqueIds(player.completedChineseRhetoricIds, VALID_CHINESE_RHETORIC_IDS) +
    countUniqueIds(player.completedShortEssayIds, VALID_SHORT_ESSAY_IDS) +
    countUniqueIds(player.completedChapterEpisodeIds, VALID_ZH_CHAPTER_EP_IDS);
  // Fully dynamic Chinese total derived from live catalogs
  const zhTotal = Math.max(
    1,
    VALID_ZH_CORE_IDS.size +
      VALID_RADICAL_IDS.size +
      VALID_MEASURE_IDIOM_IDS.size +
      VALID_SENTENCE_PATTERN_IDS.size +
      VALID_LOOK_ALIKE_IDS.size +
      VALID_TYPO_PUNCT_IDS.size +
      VALID_CHINESE_RHETORIC_IDS.size +
      VALID_SHORT_ESSAY_IDS.size +
      VALID_ZH_CHAPTER_EP_IDS.size,
  );

  const logicOverview = computeLogicLabOverview(player);
  const validExploreSet = new Set<string>(ALL_EXPLORE_UNIT_IDS);
  const exploreDone = countUniqueIds(player.completedExploreUnitIds, validExploreSet);
  const exploreTotal = ALL_EXPLORE_UNIT_IDS.length;

  const mkCoverage = (
    id: LabCoverageItem['id'],
    label: string,
    zhLabel: string,
    emoji: string,
    completed: number,
    total: number,
    colorHex: string,
    bgHex: string,
  ): LabCoverageItem => {
    const safeTotal = Math.max(1, total);
    const safeCompleted = Math.max(0, Math.min(safeTotal, completed));
    return {
      id,
      label,
      zhLabel,
      emoji,
      completed: safeCompleted,
      total: safeTotal,
      pct: Math.min(100, Math.round((safeCompleted / safeTotal) * 100)),
      colorHex,
      bgHex,
    };
  };

  return {
    days,
    totalRuns14d,
    activeDays14d,
    avgAccuracy14d: totalAccCount > 0 ? Math.round(totalAccSum / totalAccCount) : null,
    maxDailyRuns,
    labCoverage: [
      mkCoverage('english', 'English ELA', '英文讀寫', '📘', enDone, enTotal, '#2563EB', '#EFF6FF'),
      mkCoverage('math', 'Math & Measure', '數學＆時鐘度量衡', '🧮', mathDone, mathTotal, '#059669', '#ECFDF5'),
      mkCoverage('chinese', 'Traditional Chinese', '繁體中文', '🏮', zhDone, zhTotal, '#DB2777', '#FDF2F8'),
      mkCoverage(
        'logic',
        'Logic & Spatial',
        '邏輯與空間',
        '🧠',
        logicOverview.totalCleared,
        logicOverview.totalModules,
        '#7C3AED',
        '#F5F3FF',
      ),
      mkCoverage(
        'explore',
        'Science & Taiwan Social',
        '自然＆台灣社會',
        '🔬',
        exploreDone,
        exploreTotal,
        '#0D9488',
        '#F0FDFA',
      ),
    ],
  };
}


