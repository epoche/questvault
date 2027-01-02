import { getIsoWeekKey, ISO_WEEK_KEY_RE } from '../playerHelpers';
import type { DifficultyTier, PlayerState } from '../types';
import { BUILTIN_RADICAL_FAMILIES } from '../../subjects/chinese/radicalFamilies';
import { BUILTIN_CHINESE_SETS } from '../../subjects/chinese/wordSets';
import { ENGLISH_ROOT_FAMILIES } from '../../subjects/english/rootFamilies';
import { ENGLISH_SPELLING_SETS } from '../../subjects/english/spellingSets';
import { BUILTIN_WORD_SETS } from '../../subjects/english/wordSets';
import { ALL_LOGIC_MODULES, type LogicModuleId } from '../../subjects/logic/logicTypes';
import { BAR_MODEL_UNITS, type BarModelKind } from '../../subjects/math/barModelEngine';
import {
  CLOCK_MEASURE_UNITS,
  type ClockMeasureUnitId,
} from '../../subjects/math/clockMeasureEngine';
import { BUILTIN_MATH_SETS } from '../../subjects/math/questSets';
import { matchClockMeasureUnitFromSkillKey } from '../mixedWarmupEngine';
import type {
  ExamCoverageSummary,
  ExamMode,
  ExamQuestion,
  ExamQuestionSourceReason,
  ExamSubjectTag,
  GeneratedExamPaper,
  HeldOutExamQuestionSeed,
  WeeklyExamConfig,
} from './examTypes';
import {
  buildBarModelExamQuestion,
  buildChineseRadicalExamQuestion,
  buildChineseVocabExamQuestion,
  buildClockMeasureExamQuestion,
  buildCustomExamQuestionItem,
  buildDynamicMathExamQuestion,
  buildEnglishRootExamQuestion,
  buildEnglishVocabExamQuestion,
  buildHeldOutExamQuestion,
  buildLogicExamQuestion,
  buildMathFactExamQuestion,
  buildOneStudyFlashcardExamQuestion,
  buildOneStudyOralCheckpointQuestion,
  buildSpellingExamQuestion,
  findMathSetAndSkillsById,
  mulberry32,
  shuffleWithRng,
} from './examTransformers';
import { HELD_OUT_CHINESE_EXAM_BANK } from './heldOutBanks/chineseExamBank';
import { HELD_OUT_ENGLISH_EXAM_BANK } from './heldOutBanks/englishExamBank';
import { HELD_OUT_SCIENCE_EXAM_BANK } from './heldOutBanks/exploreScienceExamBank';
import { HELD_OUT_SOCIAL_EXAM_BANK } from './heldOutBanks/exploreSocialExamBank';
import { upgradeExamPaperFormats } from './examFormatUpgrades';
import { resolveWeeklyExamConfig, weekSeedFromKey } from './weeklyExamLedger';
import {
  collectWeeklyExamScope,
  resolveTierForSubject,
  type WeeklyExamScope,
} from './weeklyScopeCollector';

export const ALL_HELD_OUT_EXAM_BANK: readonly HeldOutExamQuestionSeed[] = [
  ...HELD_OUT_SCIENCE_EXAM_BANK,
  ...HELD_OUT_SOCIAL_EXAM_BANK,
  ...HELD_OUT_ENGLISH_EXAM_BANK,
  ...HELD_OUT_CHINESE_EXAM_BANK,
];

let _heldOutByUnit: Map<string, HeldOutExamQuestionSeed[]> | null = null;
function getHeldOutByUnit(): Map<string, HeldOutExamQuestionSeed[]> {
  if (!_heldOutByUnit) {
    const map = new Map<string, HeldOutExamQuestionSeed[]>();
    for (const item of ALL_HELD_OUT_EXAM_BANK) {
      const list = map.get(item.unitId) ?? [];
      list.push(item);
      map.set(item.unitId, list);
    }
    _heldOutByUnit = map;
  }
  return _heldOutByUnit;
}

const CLOCK_ID_SET = new Set<string>(CLOCK_MEASURE_UNITS.map((u) => u.id));
const BAR_MODEL_ID_SET = new Set<string>(BAR_MODEL_UNITS.map((u) => u.id));
const LOGIC_ID_SET = new Set<string>(ALL_LOGIC_MODULES.map((m) => m.id));

let _enWordMap: Map<string, { word: (typeof BUILTIN_WORD_SETS)[number]['words'][number]; setId: string; setWords: (typeof BUILTIN_WORD_SETS)[number]['words'] }> | null = null;
function getEnWordMap() {
  if (!_enWordMap) {
    const m = new Map<string, { word: (typeof BUILTIN_WORD_SETS)[number]['words'][number]; setId: string; setWords: (typeof BUILTIN_WORD_SETS)[number]['words'] }>();
    for (const s of BUILTIN_WORD_SETS) {
      for (const w of s.words) {
        m.set(w.word.toLowerCase(), { word: w, setId: s.id, setWords: s.words });
      }
    }
    _enWordMap = m;
  }
  return _enWordMap;
}

let _zhWordMap: Map<string, { word: (typeof BUILTIN_CHINESE_SETS)[number]['words'][number]; setId: string; setWords: (typeof BUILTIN_CHINESE_SETS)[number]['words'] }> | null = null;
function getZhWordMap() {
  if (!_zhWordMap) {
    const m = new Map<string, { word: (typeof BUILTIN_CHINESE_SETS)[number]['words'][number]; setId: string; setWords: (typeof BUILTIN_CHINESE_SETS)[number]['words'] }>();
    for (const s of BUILTIN_CHINESE_SETS) {
      for (const w of s.words) {
        m.set(w.word, { word: w, setId: s.id, setWords: s.words });
      }
    }
    _zhWordMap = m;
  }
  return _zhWordMap;
}

let _mathSkillMap: Map<string, { skill: (typeof BUILTIN_MATH_SETS)[number]['items'][number]; setId: string; setTitle: string }> | null = null;
function getMathSkillMap() {
  if (!_mathSkillMap) {
    const m = new Map<string, { skill: (typeof BUILTIN_MATH_SETS)[number]['items'][number]; setId: string; setTitle: string }>();
    for (const s of BUILTIN_MATH_SETS) {
      for (const it of s.items) {
        m.set(it.skillLabel.toLowerCase(), { skill: it, setId: s.id, setTitle: s.title });
      }
    }
    _mathSkillMap = m;
  }
  return _mathSkillMap;
}

function pickHeldOutSeedForUnit(
  unitId: string,
  preferredPool: 'A' | 'B',
  excludeFingerprints: ReadonlySet<string>,
  usedFingerprints: ReadonlySet<string>,
): HeldOutExamQuestionSeed | null {
  const candidates = getHeldOutByUnit().get(unitId);
  if (!candidates || candidates.length === 0) return null;
  const preferred = candidates.filter((c) => c.pool === preferredPool);
  const secondary = candidates.filter((c) => c.pool !== preferredPool);

  for (const list of [preferred, secondary]) {
    for (const c of list) {
      const dummy = buildHeldOutExamQuestion(c, 0, 'official', 'weekly-learned', '', () => 0.5);
      if (!excludeFingerprints.has(dummy.fingerprint) && !usedFingerprints.has(dummy.fingerprint)) {
        return c;
      }
    }
  }
  return null;
}

/**
 * Resolves ANY QuestVault questSetId (Math, Clock, BarModel, Logic, Science, Social,
 * English Vocab/Grammar/Figurative/Reading/Roots, Chinese Vocab/Sentence/Measure/Idiom/LookAlike/Radicals)
 * into a brand-new unseen ExamQuestion respecting Pool A/B separation and fingerprint exclusions.
 */
function buildQuestionFromQuestId(
  questSetId: string,
  seq: number,
  mode: ExamMode,
  sourceReason: ExamQuestionSourceReason,
  sourceBadgeZh: string,
  rng: () => number,
  seed: number,
  excludeFingerprints: ReadonlySet<string>,
  usedFingerprints: ReadonlySet<string>,
  externalLessonRef?: ExamQuestion['externalLessonRef'],
): ExamQuestion | null {
  const preferredPool: 'A' | 'B' = mode === 'review' ? 'A' : 'B';

  // 1. Direct Held-Out Exam Bank match (Science, Social, Grammar, Figurative, Reading, Sentence, Measure/Idiom, Look-Alike)
  const heldOut = pickHeldOutSeedForUnit(
    questSetId,
    preferredPool,
    excludeFingerprints,
    usedFingerprints,
  );
  if (heldOut) {
    return buildHeldOutExamQuestion(
      heldOut,
      seq,
      mode,
      sourceReason,
      sourceBadgeZh,
      rng,
      externalLessonRef,
    );
  }

  // 2. Dynamic Math sets (56 units / 224 skills)
  const mathSet = findMathSetAndSkillsById(questSetId);
  if (mathSet && mathSet.skills.length > 0) {
    const skill = shuffleWithRng(mathSet.skills, rng)[0];
    return buildDynamicMathExamQuestion(
      skill,
      questSetId,
      mathSet.setTitle,
      seq,
      mode,
      sourceReason,
      sourceBadgeZh,
      rng,
      new Set([...excludeFingerprints, ...usedFingerprints]),
      externalLessonRef,
    );
  }

  // 3. Dynamic Clock & Measure (13 units)
  if (CLOCK_ID_SET.has(questSetId)) {
    const unitMeta = CLOCK_MEASURE_UNITS.find((u) => u.id === questSetId);
    return buildClockMeasureExamQuestion(
      questSetId as ClockMeasureUnitId,
      unitMeta?.tier ?? 3,
      seq,
      mode,
      sourceReason,
      sourceBadgeZh,
      rng,
      new Set([...excludeFingerprints, ...usedFingerprints]),
      externalLessonRef,
    );
  }

  // 4. Dynamic Bar Model (8 units)
  if (BAR_MODEL_ID_SET.has(questSetId)) {
    return buildBarModelExamQuestion(
      questSetId as BarModelKind,
      seq,
      mode,
      sourceReason,
      sourceBadgeZh,
      rng,
      new Set([...excludeFingerprints, ...usedFingerprints]),
      externalLessonRef,
    );
  }

  // 5. Dynamic Logic & Spatial (8 modules, questSetId may be `logic-<moduleId>` or `<moduleId>`)
  const strippedLogic = questSetId.startsWith('logic-') ? questSetId.slice(6) : questSetId;
  if (LOGIC_ID_SET.has(strippedLogic)) {
    return buildLogicExamQuestion(
      strippedLogic as LogicModuleId,
      seq,
      mode,
      sourceReason,
      sourceBadgeZh,
      seed,
      true,
    );
  }

  // 6. English Vocab Set
  const enSet = BUILTIN_WORD_SETS.find((s) => s.id === questSetId);
  if (enSet && enSet.words.length > 0) {
    for (const w of shuffleWithRng(enSet.words, rng)) {
      const q = buildEnglishVocabExamQuestion(
        w,
        enSet.id,
        enSet.words,
        seq,
        mode,
        sourceReason,
        sourceBadgeZh,
        rng,
      );
      if (!excludeFingerprints.has(q.fingerprint) && !usedFingerprints.has(q.fingerprint)) {
        return q;
      }
    }
    return buildEnglishVocabExamQuestion(
      enSet.words[0],
      enSet.id,
      enSet.words,
      seq,
      mode,
      sourceReason,
      sourceBadgeZh,
      rng,
    );
  }

  // 7. Chinese Vocab Set
  const zhSet = BUILTIN_CHINESE_SETS.find((s) => s.id === questSetId);
  if (zhSet && zhSet.words.length > 0) {
    for (const w of shuffleWithRng(zhSet.words, rng)) {
      const q = buildChineseVocabExamQuestion(
        w,
        zhSet.id,
        zhSet.words,
        seq,
        mode,
        sourceReason,
        sourceBadgeZh,
        rng,
      );
      if (!excludeFingerprints.has(q.fingerprint) && !usedFingerprints.has(q.fingerprint)) {
        return q;
      }
    }
    return buildChineseVocabExamQuestion(
      zhSet.words[0],
      zhSet.id,
      zhSet.words,
      seq,
      mode,
      sourceReason,
      sourceBadgeZh,
      rng,
    );
  }

  // 8. English Root Family
  const rootFam = ENGLISH_ROOT_FAMILIES.find((f) => f.id === questSetId);
  if (rootFam && rootFam.items.length > 0) {
    const item = shuffleWithRng(rootFam.items, rng)[0];
    return buildEnglishRootExamQuestion(rootFam, item, seq, mode, sourceReason, sourceBadgeZh, rng);
  }

  // 9. Chinese Radical Family
  const radFam = BUILTIN_RADICAL_FAMILIES.find((f) => f.id === questSetId);
  if (radFam && radFam.items.length > 0) {
    const item = shuffleWithRng(radFam.items, rng)[0];
    return buildChineseRadicalExamQuestion(radFam, item, seq, mode, sourceReason, sourceBadgeZh, rng);
  }

  // 10. English Spelling Bee Set (92 built-in sets)
  const spSet = ENGLISH_SPELLING_SETS.find((s) => s.id === questSetId);
  if (spSet && spSet.items.length > 0) {
    for (const item of shuffleWithRng(spSet.items, rng)) {
      const q = buildSpellingExamQuestion(item.word, seq, mode, sourceReason, sourceBadgeZh);
      if (q && !excludeFingerprints.has(q.fingerprint) && !usedFingerprints.has(q.fingerprint)) {
        return q;
      }
    }
    return buildSpellingExamQuestion(spSet.items[0].word, seq, mode, sourceReason, sourceBadgeZh);
  }

  return null;
}

function buildQuestionFromMasteryKey(
  itemKey: string,
  sourceQuestId: string,
  subjectHint: ExamSubjectTag,
  seq: number,
  mode: ExamMode,
  sourceReason: ExamQuestionSourceReason,
  sourceBadgeZh: string,
  rng: () => number,
  seed: number,
  excludeFingerprints: ReadonlySet<string>,
  usedFingerprints: ReadonlySet<string>,
): ExamQuestion | null {
  // Explore key: explore:<unitId>:<qId>
  if (itemKey.toLowerCase().startsWith('explore:')) {
    const unitId = itemKey.split(':')[1]?.trim();
    if (unitId) {
      return buildQuestionFromQuestId(
        unitId,
        seq,
        mode,
        sourceReason,
        sourceBadgeZh,
        rng,
        seed,
        excludeFingerprints,
        usedFingerprints,
      );
    }
  }

  // Spelling word
  if (subjectHint === 'spelling') {
    return buildSpellingExamQuestion(itemKey, seq, mode, sourceReason, sourceBadgeZh);
  }

  // Clock & Measure mastery key
  const cmUnit = matchClockMeasureUnitFromSkillKey(itemKey);
  if (cmUnit) {
    const meta = CLOCK_MEASURE_UNITS.find((u) => u.id === cmUnit);
    return buildClockMeasureExamQuestion(
      cmUnit,
      meta?.tier ?? 3,
      seq,
      mode,
      sourceReason,
      sourceBadgeZh,
      rng,
      new Set([...excludeFingerprints, ...usedFingerprints]),
    );
  }

  // Math skill label
  const mathHit = getMathSkillMap().get(itemKey.toLowerCase());
  if (mathHit) {
    return buildDynamicMathExamQuestion(
      mathHit.skill,
      mathHit.setId,
      mathHit.setTitle,
      seq,
      mode,
      sourceReason,
      sourceBadgeZh,
      rng,
      new Set([...excludeFingerprints, ...usedFingerprints]),
    );
  }

  // English vocab word
  const enHit = getEnWordMap().get(itemKey.toLowerCase());
  if (enHit) {
    return buildEnglishVocabExamQuestion(
      enHit.word,
      enHit.setId,
      enHit.setWords,
      seq,
      mode,
      sourceReason,
      sourceBadgeZh,
      rng,
    );
  }

  // Chinese vocab word
  const zhHit = getZhWordMap().get(itemKey);
  if (zhHit) {
    return buildChineseVocabExamQuestion(
      zhHit.word,
      zhHit.setId,
      zhHit.setWords,
      seq,
      mode,
      sourceReason,
      sourceBadgeZh,
      rng,
    );
  }

  // Fall back to resolving the source quest ID (covers Grammar, Figurative, SentencePattern, LookAlike, Measure, BarModel, Logic, Reading)
  if (sourceQuestId) {
    return buildQuestionFromQuestId(
      sourceQuestId,
      seq,
      mode,
      sourceReason,
      sourceBadgeZh,
      rng,
      seed,
      excludeFingerprints,
      usedFingerprints,
    );
  }
  return null;
}

function summarizeBySubject(questions: readonly ExamQuestion[]): Partial<Record<ExamSubjectTag, number>> {
  const bySubject: Partial<Record<ExamSubjectTag, number>> = {};
  for (const q of questions) {
    bySubject[q.subjectTag] = (bySubject[q.subjectTag] ?? 0) + 1;
  }
  return bySubject;
}

function buildCoverageSummary(
  scope: WeeklyExamScope,
  questions: readonly ExamQuestion[],
  usedFallbackFill: boolean,
  fallbackNoticeZh?: string,
): ExamCoverageSummary {
  return {
    weekKey: scope.weekKey,
    weeklyRunsCount: scope.weekRuns.length,
    weeklyMistakeCount:
      scope.weeklyMistakeEvents.length +
      scope.weeklyMissedMastery.length +
      scope.spellingNeedReviewWords.length,
    pendingSoloCheckCount: scope.pendingSoloChecks.length,
    spellingSelfKnownCount: scope.spellingSelfKnownWords.length,
    oneStudyLessonsThisWeek: scope.oneStudyLessons.map((x) => x.summary),
    blindSpotLessons: scope.blindSpotLessons,
    bySubject: summarizeBySubject(questions),
    usedFallbackFill,
    ...(fallbackNoticeZh ? { fallbackNoticeZh } : {}),
  };
}

/**
 * Fast preview of this week's coverage & OneStudy+ blind spots for Lobby & Parent Panel.
 */
export function previewWeeklyExamCoverage(
  player: PlayerState,
  weekKey?: string,
  configOverride?: Partial<WeeklyExamConfig>,
  now: Date = new Date(),
): ExamCoverageSummary {
  const scope = collectWeeklyExamScope(player, weekKey, configOverride, now);
  const isSparse =
    scope.weekRuns.length === 0 &&
    scope.oneStudyLessons.length === 0 &&
    scope.weeklyMistakeEvents.length === 0 &&
    scope.pendingSoloChecks.length === 0;
  return buildCoverageSummary(
    scope,
    [],
    isSparse,
    isSparse
      ? '這週剛開始尚未累積足夠關卡，生成考卷時將自動依基準年級與本週課表補足全新題目。'
      : undefined,
  );
}

/**
 * Generates a Pre-Exam Targeted Review Paper (`mode: 'review'`, Pool A) focused exclusively
 * on this week's mistakes, weak items, guided solo-checks, and fuzzy OneStudy+ lessons.
 * Includes scaffolding hints and records fingerprints so Official Exam avoids all Pool A items.
 */
export function generatePreExamReviewPaper(
  player: PlayerState,
  options: {
    weekKey?: string;
    seed?: number;
    maxQuestions?: number;
    now?: Date;
  } = {},
): GeneratedExamPaper {
  const now = options.now ?? new Date();
  const weekKey =
    options.weekKey && ISO_WEEK_KEY_RE.test(options.weekKey)
      ? options.weekKey
      : getIsoWeekKey(now);
  const config = resolveWeeklyExamConfig(player);
  const targetCount = Math.max(6, Math.min(15, options.maxQuestions ?? 10));
  const seed = (options.seed ?? weekSeedFromKey(weekKey) ^ 0x5a5a5a5a) >>> 0;
  const rng = mulberry32(seed);
  const scope = collectWeeklyExamScope(player, weekKey, config, now);

  const questions: ExamQuestion[] = [];
  const usedFp = new Set<string>();
  const emptyExcl = new Set<string>();
  let seq = 1;

  const tryPush = (q: ExamQuestion | null): boolean => {
    if (!q || questions.length >= targetCount) return false;
    if (usedFp.has(q.fingerprint)) return false;
    usedFp.add(q.fingerprint);
    questions.push(q);
    seq += 1;
    return true;
  };

  // 1. Fine-grained weekly mistake events (highest priority!)
  for (const ev of scope.weeklyMistakeEvents) {
    if (questions.length >= targetCount) break;
    tryPush(
      buildQuestionFromMasteryKey(
        ev.itemKey,
        ev.sourceQuestId,
        ev.subjectTag,
        seq,
        'review',
        'weekly-mistake',
        `本週常錯複習 · ${ev.label?.slice(0, 14) || ev.subjectTag}`,
        rng,
        seed,
        emptyExcl,
        usedFp,
      ),
    );
  }

  // 2. Spelling Bee need-review words
  for (const word of shuffleWithRng(scope.spellingNeedReviewWords, rng)) {
    if (questions.length >= targetCount) break;
    tryPush(
      buildSpellingExamQuestion(word, seq, 'review', 'weekly-mistake', 'Spelling 不熟特訓'),
    );
  }

  // 3. Weekly missed & active tricky mastery items
  const combinedMastery = [...scope.weeklyMissedMastery, ...scope.trickyMastery];
  for (const rec of combinedMastery) {
    if (questions.length >= targetCount) break;
    const tag: ExamSubjectTag = rec.word.toLowerCase().startsWith('explore:sci-')
      ? 'science'
      : rec.word.toLowerCase().startsWith('explore:soc-')
        ? 'social'
        : (rec.subjectId ?? 'english');
    tryPush(
      buildQuestionFromMasteryKey(
        rec.word,
        '',
        tag,
        seq,
        'review',
        'weekly-mistake',
        `常錯急救 · 曾錯 ${rec.missed} 次`,
        rng,
        seed,
        emptyExcl,
        usedFp,
      ),
    );
  }

  // 4. Weak 2–12 math facts
  for (const wf of scope.weakMathFacts.slice(0, 2)) {
    if (questions.length >= targetCount) break;
    tryPush(
      buildMathFactExamQuestion(wf.a, wf.b, seq, 'review', 'weekly-mistake', '心算弱點特訓', rng),
    );
  }

  // 5. Guided pendingSoloChecks (practice before official solo gatekeeper)
  for (const sc of scope.pendingSoloChecks) {
    if (questions.length >= targetCount) break;
    tryPush(
      buildQuestionFromQuestId(
        sc.questSetId,
        seq,
        'review',
        'solo-check',
        `陪練轉獨立預習 · ${sc.title.slice(0, 12)}`,
        rng,
        seed,
        emptyExcl,
        usedFp,
      ),
    );
  }

  // 6. OneStudy+ lessons flagged fuzzy / needs-review
  for (const os of scope.oneStudyLessons.filter((x) => x.isWeakOrReview)) {
    if (questions.length >= targetCount) break;
    if (os.matchingCustomQuestions.length > 0) {
      tryPush(buildCustomExamQuestionItem(os.matchingCustomQuestions[0], seq, 'review', rng));
    } else if (os.lesson.pairedQuestSetId) {
      tryPush(
        buildQuestionFromQuestId(
          os.lesson.pairedQuestSetId,
          seq,
          'review',
          'onestudy-paired',
          `OneStudy+ 補強 · ${os.lesson.title.slice(0, 12)}`,
          rng,
          seed,
          emptyExcl,
          usedFp,
          { courseId: os.course.id, lessonId: os.lesson.id, lessonTitle: os.lesson.title },
        ),
      );
    } else if (os.lesson.customFlashcards && os.lesson.customFlashcards.length > 0) {
      const siblingCards = os.course.lessons.flatMap((l) => l.customFlashcards ?? []);
      tryPush(
        buildOneStudyFlashcardExamQuestion(
          os.course,
          os.lesson,
          os.lesson.customFlashcards[0],
          siblingCards,
          seq,
          'review',
          rng,
        ),
      );
    }
  }

  // 7. Gentle fallback if child has zero/very few mistakes this week: warm up from learned quests & SRS
  let usedFallbackFill = false;
  let fallbackNoticeZh: string | undefined;
  if (questions.length < 6) {
    usedFallbackFill = true;
    const initialCount = questions.length;
    const fallbackQuestIds = Array.from(
      new Set([...scope.learnedQuestIds, ...scope.scheduledQuestIds]),
    );
    for (const qid of shuffleWithRng(fallbackQuestIds, rng)) {
      if (questions.length >= Math.min(8, targetCount)) break;
      tryPush(
        buildQuestionFromQuestId(
          qid,
          seq,
          'review',
          'weekly-learned',
          '本週重點考前暖身',
          rng,
          seed,
          emptyExcl,
          usedFp,
        ),
      );
    }
    // Fill remaining from grade-matched Pool A held-out + dynamic math so review paper is never empty
    const enTier = resolveTierForSubject(player, 'english');
    const mathTier = resolveTierForSubject(player, 'math');
    const zhTier = resolveTierForSubject(player, 'chinese');
    const poolA = shuffleWithRng(
      ALL_HELD_OUT_EXAM_BANK.filter(
        (h) =>
          h.pool === 'A' &&
          Math.abs(h.tier - (h.subjectTag === 'english' ? enTier : zhTier)) <= 1,
      ),
      rng,
    );
    for (const h of poolA) {
      if (questions.length >= Math.min(8, targetCount)) break;
      tryPush(buildHeldOutExamQuestion(h, seq, 'review', 'srs-fill', '同年級考前暖身', rng));
    }
    const mathSets = shuffleWithRng(
      BUILTIN_MATH_SETS.filter((s) => Math.abs(s.tier - mathTier) <= 1),
      rng,
    );
    for (const ms of mathSets) {
      if (questions.length >= Math.min(8, targetCount)) break;
      tryPush(
        buildQuestionFromQuestId(
          ms.id,
          seq,
          'review',
          'srs-fill',
          '數學觀念暖身',
          rng,
          seed,
          emptyExcl,
          usedFp,
        ),
      );
    }
    fallbackNoticeZh =
      initialCount === 0
        ? '太棒了！這週幾乎沒有錯題，已為你挑選出考前重點暖身卷！'
        : `這週記錄到 ${initialCount} 題弱點，已搭配本週與同年級重點補足為 ${questions.length} 題考前複習卷。`;
  }

  const upgradedQuestions = upgradeExamPaperFormats(
    questions,
    'review',
    resolveTierForSubject(player, 'chinese'),
    rng,
    emptyExcl,
  );

  return {
    paperId: `rev-${weekKey}-${seed}`,
    weekKey,
    mode: 'review',
    seed,
    createdAt: now.toISOString(),
    config,
    questions: upgradedQuestions,
    coverage: buildCoverageSummary(scope, upgradedQuestions, usedFallbackFill, fallbackNoticeZh),
  };
}

/**
 * Generates an Official Timed Weekly Gatekeeper Exam (`mode: 'official'`, Pool B):
 * - Strictly avoids fingerprints already seen in Pre-Exam Review Paper or earlier official attempts
 * - Balances: ~50% learned this week + ~35% weekly mistakes & blind-spot solo checks + ~15% OneStudy+
 * - Places Tier-3 OneStudy+ oral checkpoints cleanly at the end so timed MCQ/Spelling stays smooth
 */
export function generateWeeklyOfficialExam(
  player: PlayerState,
  options: {
    weekKey?: string;
    seed?: number;
    configOverride?: Partial<WeeklyExamConfig>;
    now?: Date;
  } = {},
): GeneratedExamPaper {
  const now = options.now ?? new Date();
  const weekKey =
    options.weekKey && ISO_WEEK_KEY_RE.test(options.weekKey)
      ? options.weekKey
      : getIsoWeekKey(now);
  const config = resolveWeeklyExamConfig({
    weeklyExamConfig: {
      ...resolveWeeklyExamConfig(player),
      ...(options.configOverride ?? {}),
    },
  });
  const storedRec = player.weeklyExamHistory?.[weekKey];
  const seed = (options.seed ?? storedRec?.seed ?? weekSeedFromKey(weekKey)) >>> 0;
  const rng = mulberry32(seed);
  const scope = collectWeeklyExamScope(player, weekKey, config, now);

  const excludeFp = new Set<string>(player.seenExamQuestionFingerprints?.[weekKey] ?? []);
  const usedFp = new Set<string>();
  const autoQuestions: ExamQuestion[] = [];
  const oralQuestions: ExamQuestion[] = [];
  let seq = 1;

  const targetTotal = config.questionCount;
  // Reserve at most 2 slots for Tier-3 OneStudy+ oral checkpoints when blind-spot lessons exist
  const plannedOralCount = config.includeOneStudy
    ? Math.min(2, scope.blindSpotLessons.length)
    : 0;
  const targetAutoCount = Math.max(8, targetTotal - plannedOralCount);

  const tryPushAuto = (
    q: ExamQuestion | null,
    maxLimit = targetAutoCount,
    allowExcluded = false,
  ): boolean => {
    if (!q || autoQuestions.length >= maxLimit) return false;
    if (usedFp.has(q.fingerprint)) return false;
    if (!allowExcluded && excludeFp.has(q.fingerprint)) return false;
    usedFp.add(q.fingerprint);
    autoQuestions.push(q);
    seq += 1;
    return true;
  };

  // ── Bucket 1: OneStudy+ Active Lessons & Parent/AI Custom Questions (~20% cap) ──
  const oneStudyBudget = Math.max(3, Math.round(targetAutoCount * 0.22));
  let oneStudyAdded = 0;

  // 1a. Parent / AI JSON custom questions first
  for (const cxq of shuffleWithRng(scope.customQuestionsForWeek, rng)) {
    if (oneStudyAdded >= oneStudyBudget || autoQuestions.length >= targetAutoCount) break;
    const item = buildCustomExamQuestionItem(cxq, seq, 'official', rng);
    if (!excludeFp.has(item.fingerprint) && tryPushAuto(item)) {
      oneStudyAdded += 1;
    }
  }

  // 1b. OneStudy+ Tier 1 (Paired QuestVault -> Pool B unseen) & Tier 2 (Flashcard-to-MCQ)
  const sortedOneStudy = [...scope.oneStudyLessons].sort(
    (a, b) => Number(b.isWeakOrReview) - Number(a.isWeakOrReview),
  );
  for (const os of sortedOneStudy) {
    if (oneStudyAdded >= oneStudyBudget || autoQuestions.length >= targetAutoCount) break;
    if (os.lesson.pairedQuestSetId) {
      const q = buildQuestionFromQuestId(
        os.lesson.pairedQuestSetId,
        seq,
        'official',
        'onestudy-paired',
        `OneStudy+ 把關 · ${os.lesson.title.slice(0, 12)}`,
        rng,
        seed,
        excludeFp,
        usedFp,
        { courseId: os.course.id, lessonId: os.lesson.id, lessonTitle: os.lesson.title },
      );
      if (tryPushAuto(q)) oneStudyAdded += 1;
    } else if (os.lesson.customFlashcards && os.lesson.customFlashcards.length > 0) {
      const siblingCards = os.course.lessons.flatMap((l) => l.customFlashcards ?? []);
      const card = shuffleWithRng(os.lesson.customFlashcards, rng)[0];
      const q = buildOneStudyFlashcardExamQuestion(
        os.course,
        os.lesson,
        card,
        siblingCards,
        seq,
        'official',
        rng,
      );
      if (tryPushAuto(q)) oneStudyAdded += 1;
    }
  }

  // 1c. OneStudy+ Tier 3 blind-spot oral checkpoints (placed at end of exam)
  if (plannedOralCount > 0) {
    const tier3List = scope.oneStudyLessons.filter(
      (x) => x.summary.coverageTier === 'tier3-blind-spot',
    );
    for (const os of tier3List.slice(0, plannedOralCount)) {
      const q = buildOneStudyOralCheckpointQuestion(os.course, os.lesson, seq);
      if (!usedFp.has(q.fingerprint)) {
        usedFp.add(q.fingerprint);
        oralQuestions.push(q);
        seq += 1;
      }
    }
  }

  // ── Bucket 2: Blind-Spot Solo Checks + Weekly Mistakes (~35% budget) ──────────
  const verifyTarget = Math.min(
    targetAutoCount,
    autoQuestions.length + Math.max(4, Math.round(targetAutoCount * 0.35)),
  );

  // 2a. Guided pendingSoloChecks (quietly verify parent-assisted quests independently!)
  for (const sc of shuffleWithRng(scope.pendingSoloChecks, rng)) {
    if (autoQuestions.length >= verifyTarget) break;
    tryPushAuto(
      buildQuestionFromQuestId(
        sc.questSetId,
        seq,
        'official',
        'solo-check',
        `獨立把關複驗 · ${sc.title.slice(0, 12)}`,
        rng,
        seed,
        excludeFp,
        usedFp,
      ),
      verifyTarget,
    );
  }

  // 2b. Spelling Bee "self-known" trap check (up to 2 words)
  let selfKnownAdded = 0;
  for (const w of shuffleWithRng(scope.spellingSelfKnownWords, rng)) {
    if (selfKnownAdded >= 2 || autoQuestions.length >= verifyTarget) break;
    const q = buildSpellingExamQuestion(
      w,
      seq,
      'official',
      'spelling-self-known',
      'Spelling 抽查（「我會了」）',
    );
    if (q && !excludeFp.has(q.fingerprint) && tryPushAuto(q, verifyTarget)) {
      selfKnownAdded += 1;
    }
  }

  // 2c. Weekly fine-grained mistakes & missed mastery (always using unseen Pool B / transformed framing!)
  for (const ev of shuffleWithRng(scope.weeklyMistakeEvents, rng)) {
    if (autoQuestions.length >= verifyTarget) break;
    const q = buildQuestionFromMasteryKey(
      ev.itemKey,
      ev.sourceQuestId,
      ev.subjectTag,
      seq,
      'official',
      'weekly-mistake',
      `本週弱點把關 · ${ev.label?.slice(0, 12) || ev.subjectTag}`,
      rng,
      seed,
      excludeFp,
      usedFp,
    );
    if (q && !excludeFp.has(q.fingerprint)) {
      tryPushAuto(q, verifyTarget);
    }
  }

  for (const rec of scope.weeklyMissedMastery) {
    if (autoQuestions.length >= verifyTarget) break;
    const tag: ExamSubjectTag = rec.word.toLowerCase().startsWith('explore:sci-')
      ? 'science'
      : rec.word.toLowerCase().startsWith('explore:soc-')
        ? 'social'
        : (rec.subjectId ?? 'english');
    const q = buildQuestionFromMasteryKey(
      rec.word,
      '',
      tag,
      seq,
      'official',
      'weekly-mistake',
      '本週常錯變題把關',
      rng,
      seed,
      excludeFp,
      usedFp,
    );
    if (q && !excludeFp.has(q.fingerprint)) {
      tryPushAuto(q, verifyTarget);
    }
  }

  for (const wf of scope.weakMathFacts.slice(0, 1)) {
    if (autoQuestions.length >= verifyTarget) break;
    tryPushAuto(
      buildMathFactExamQuestion(wf.a, wf.b, seq, 'official', 'weekly-mistake', '乘除反推把關', rng),
      verifyTarget,
    );
  }

  // ── Bucket 3: This Week's Newly Learned Quests (fills up to targetAutoCount) ──
  const learnedOrder = shuffleWithRng(scope.learnedQuestIds, rng);
  for (const qid of learnedOrder) {
    if (autoQuestions.length >= targetAutoCount) break;
    tryPushAuto(
      buildQuestionFromQuestId(
        qid,
        seq,
        'official',
        'weekly-learned',
        '本週新學總驗收',
        rng,
        seed,
        excludeFp,
        usedFp,
      ),
    );
  }
  // Allow a second distinct fresh question from dynamic/multi-item learned quests if still under cap
  for (const qid of learnedOrder) {
    if (autoQuestions.length >= targetAutoCount) break;
    tryPushAuto(
      buildQuestionFromQuestId(
        qid,
        seq,
        'official',
        'weekly-learned',
        '本週進階變式題',
        rng,
        seed + 997,
        excludeFp,
        usedFp,
      ),
    );
  }

  // ── Bucket 4: Graceful Early-Week Fallback (Schedule → SRS → Grade-Matched Pool B) ──
  let usedFallbackFill = false;
  let fallbackNoticeZh: string | undefined;
  const fromRealWeeklyCount = autoQuestions.length + oralQuestions.length;

  if (autoQuestions.length < targetAutoCount) {
    usedFallbackFill = true;

    // 4a. Uncompleted quests from this week's schedule
    for (const qid of shuffleWithRng(scope.scheduledQuestIds, rng)) {
      if (autoQuestions.length >= targetAutoCount) break;
      tryPushAuto(
        buildQuestionFromQuestId(
          qid,
          seq,
          'official',
          'srs-fill',
          '本週課表範圍預檢',
          rng,
          seed,
          excludeFp,
          usedFp,
        ),
      );
    }

    // 4b. Due SRS items
    for (const rec of scope.dueSrsMastery) {
      if (autoQuestions.length >= targetAutoCount) break;
      const tag: ExamSubjectTag = rec.word.toLowerCase().startsWith('explore:sci-')
        ? 'science'
        : rec.word.toLowerCase().startsWith('explore:soc-')
          ? 'social'
          : (rec.subjectId ?? 'english');
      const q = buildQuestionFromMasteryKey(
        rec.word,
        '',
        tag,
        seq,
        'official',
        'srs-fill',
        '記憶曲線鞏固題',
        rng,
        seed,
        excludeFp,
        usedFp,
      );
      if (q && !excludeFp.has(q.fingerprint)) {
        tryPushAuto(q);
      }
    }

    // 4c. Grade-matched balanced fill across Math, English, Chinese, Science, Social, Logic (Pool B!)
    const mathTier: DifficultyTier = resolveTierForSubject(player, 'math');
    const enTier: DifficultyTier = resolveTierForSubject(player, 'english');
    const zhTier: DifficultyTier = resolveTierForSubject(player, 'chinese');

    const mathFillPool = shuffleWithRng(
      BUILTIN_MATH_SETS.filter((s) => Math.abs(s.tier - mathTier) <= 1),
      rng,
    );
    const heldOutFillPool = shuffleWithRng(
      ALL_HELD_OUT_EXAM_BANK.filter((h) => {
        const refTier = h.subjectTag === 'english' ? enTier : zhTier;
        return h.pool === 'B' && Math.abs(h.tier - refTier) <= 1;
      }),
      rng,
    );
    const logicFillPool = shuffleWithRng(ALL_LOGIC_MODULES, rng);

    let mIdx = 0;
    let hIdx = 0;
    let lIdx = 0;
    let guard = 0;
    while (autoQuestions.length < targetAutoCount && guard < 120) {
      guard += 1;
      const slot = guard % 4;
      if (slot === 0 && mIdx < mathFillPool.length) {
        const ms = mathFillPool[mIdx++];
        tryPushAuto(
          buildQuestionFromQuestId(
            ms.id,
            seq,
            'official',
            'srs-fill',
            `同年級精選數學 · G${ms.tier + 1}`,
            rng,
            seed + guard * 17,
            excludeFp,
            usedFp,
          ),
        );
      } else if ((slot === 1 || slot === 2) && hIdx < heldOutFillPool.length) {
        const h = heldOutFillPool[hIdx++];
        const q = buildHeldOutExamQuestion(
          h,
          seq,
          'official',
          'srs-fill',
          `同年級精選新題 · G${h.tier + 1}`,
          rng,
        );
        if (!excludeFp.has(q.fingerprint)) tryPushAuto(q);
      } else if (slot === 3 && lIdx < logicFillPool.length) {
        const lm = logicFillPool[lIdx++];
        tryPushAuto(
          buildLogicExamQuestion(
            lm.id,
            seq,
            'official',
            'srs-fill',
            '邏輯空間挑戰題',
            seed + guard * 31,
            true,
          ),
        );
      } else {
        // Fallback through any remaining Pool B or Pool A held-out items not yet in this paper
        const anyRemaining = ALL_HELD_OUT_EXAM_BANK.find((h) => {
          const probe = buildHeldOutExamQuestion(h, 0, 'official', 'srs-fill', '', () => 0.5);
          return !usedFp.has(probe.fingerprint) && !excludeFp.has(probe.fingerprint);
        });
        if (anyRemaining) {
          tryPushAuto(
            buildHeldOutExamQuestion(anyRemaining, seq, 'official', 'srs-fill', '跨科綜合挑戰題', rng),
          );
        } else {
          const fallbackMath = BUILTIN_MATH_SETS[guard % BUILTIN_MATH_SETS.length];
          tryPushAuto(
            buildQuestionFromQuestId(
              fallbackMath.id,
              seq,
              'official',
              'srs-fill',
              '綜合數學挑戰題',
              rng,
              seed + guard * 53,
              new Set(),
              usedFp,
            ),
          );
        }
      }
    }

    fallbackNoticeZh =
      fromRealWeeklyCount === 0
        ? `這週剛開始尚未累積足夠關卡，已依孩子基準年級與本週課表自動補足 ${targetTotal} 題全新測驗卷！`
        : `本週已納入 ${fromRealWeeklyCount} 題實學／弱點／OneStudy+ 題目，其餘由本週課表與同年級全新保留題補足至 ${autoQuestions.length + oralQuestions.length} 題。`;
  }

  // Upgrade formats for DOK 2-3 variety (numeric-input, multi-select, ordering, inline-typo) and <= 65% MCQ
  const upgradedAuto = upgradeExamPaperFormats(
    autoQuestions,
    'official',
    resolveTierForSubject(player, 'chinese'),
    rng,
    excludeFp,
  );

  // Interleave auto-graded questions cleanly across subjects, then append Tier-3 oral checkpoints at the end
  const finalQuestions = [...shuffleWithRng(upgradedAuto, rng), ...oralQuestions];

  return {
    paperId: `exam-${weekKey}-${seed}`,
    weekKey,
    mode: 'official',
    seed,
    createdAt: now.toISOString(),
    config,
    questions: finalQuestions,
    coverage: buildCoverageSummary(scope, finalQuestions, usedFallbackFill, fallbackNoticeZh),
  };
}
