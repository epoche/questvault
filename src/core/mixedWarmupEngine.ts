import {
  buildChineseArcadeQuestion,
  buildEnglishArcadeQuestion,
  buildMathArcadeQuestion,
  type ArcadeQuestion,
} from './arcadeQuestions';
import { getLocalDateKey, isoToLocalDateKey } from './date';
import { getDueReviewItems, getTrickyWords } from './mastery';
import type { DifficultyTier, PlayerState, SubjectId } from './types';
import { customChineseRecordToWordSet } from '../subjects/chinese/chineseCustomParser';
import { BUILTIN_CHINESE_SETS } from '../subjects/chinese/wordSets';
import { BUILTIN_CHINESE_RHETORIC_SETS } from '../subjects/chinese/chineseRhetoricSets';
import { stripHanziSpoilerHint } from '../subjects/chinese/confusableDistractors';
import { BUILTIN_LOOK_ALIKE_SETS } from '../subjects/chinese/lookAlikeSets';
import { BUILTIN_MEASURE_IDIOM_SETS } from '../subjects/chinese/measureIdiomSets';
import { BUILTIN_RADICAL_FAMILIES } from '../subjects/chinese/radicalFamilies';
import { BUILTIN_SENTENCE_PATTERN_SETS } from '../subjects/chinese/sentencePatternSets';
import { BUILTIN_TYPO_PUNCTUATION_SETS } from '../subjects/chinese/typoPunctuationSets';
import type { ChineseTargetWord } from '../subjects/chinese/types';
import { customRecordToWordSet } from '../subjects/english/customParser';
import { BUILTIN_FIGURATIVE_SETS } from '../subjects/english/figurativeSets';
import { ENGLISH_GRAMMAR_SETS } from '../subjects/english/grammarSets';
import { ENGLISH_ROOT_FAMILIES } from '../subjects/english/rootFamilies';
import { BUILTIN_WORD_SETS } from '../subjects/english/wordSets';
import type { TargetWord } from '../subjects/english/types';
import { generateLogicReasoningQuestion } from '../subjects/logic/logicReasoningEngine';
import {
  ALL_LOGIC_MODULES,
  LOGIC_REASONING_MODULES,
  SPATIAL_MODULES,
  type LogicModuleId,
  type LogicQuestion,
  type LogicReasoningModuleId,
  type LogicVisualSpec,
  type SpatialModuleId,
} from '../subjects/logic/logicTypes';
import { generateSpatialQuestion } from '../subjects/logic/spatialEngine';
import {
  BAR_MODEL_UNITS,
  generateBarModelQuestion,
  type BarModelKind,
  type BarModelSpec,
} from '../subjects/math/barModelEngine';
import {
  generateClockMeasureQuestion,
  type ClockMeasureUnitId,
  type ClockMeasureVisualSpec,
} from '../subjects/math/clockMeasureEngine';
import {
  classifyHeatmapCell,
  getFactHeatmapKey,
  type FactHeatmapOp,
} from '../subjects/math/factFluencyEngine';
import { generateDynamicMathItem } from '../subjects/math/mathGenerator';
import { BUILTIN_MATH_SETS } from '../subjects/math/questSets';
import type { MathVisualSpec } from '../subjects/math/types';
import {
  EXPLORE_GRADE_META,
  type ExploreUnit,
  type ExploreVisualSpec,
} from '../subjects/explore/exploreTypes';
import { SCIENCE_EXPLORE_UNITS } from '../subjects/explore/scienceUnits';
import { SOCIAL_EXPLORE_UNITS } from '../subjects/explore/socialUnits';

export type { MixedWarmupMode } from './clinicCount';
export type MixedWarmupSubjectTag = 'english' | 'math' | 'chinese' | 'logic' | 'explore';
export type MistakeClinicSubjectFilter = 'all' | MixedWarmupSubjectTag;

export interface MistakeClinicOptions {
  subjectFilter?: MistakeClinicSubjectFilter;
  todayOnly?: boolean;
  todayKey?: string;
  /** Optional raw clinicKey or `explore:<unitId>` prefix to pin as Question #1 */
  prioritizeKey?: string;
  /** Optional exact clinicKey subset (e.g. "只重考剛答錯的 N 題") */
  onlyKeys?: readonly string[];
}

export interface ClinicPatientSummary {
  total: number;
  todayTotal: number;
  bySubject: Record<MixedWarmupSubjectTag, number>;
  todayBySubject: Record<MixedWarmupSubjectTag, number>;
}

export type MixedWarmupMasteryRef =
  | { kind: 'word'; word: string; subjectId: SubjectId; tier: DifficultyTier }
  | { kind: 'math-fact'; a: number; b: number; op?: FactHeatmapOp }
  | { kind: 'weekly-event'; questId: string };

export interface MixedWarmupChoice {
  id: string;
  label: string;
  zhuyin?: string;
  logicVisual?: LogicVisualSpec;
}

export interface MixedWarmupItem {
  id: string;
  subjectTag: MixedWarmupSubjectTag;
  /** Canonical clinic lookup key for Mistake Clinic filtering, pinning, and missed-item retest */
  clinicKey?: string;
  sourceLabelEn: string;
  sourceLabelZh: string;
  prompt: string;
  promptZhuyin?: string;
  subHint?: string;
  speakText?: string;
  speakLang?: 'en-US' | 'zh-TW';
  mathVisual?: MathVisualSpec;
  revealMathVisualOnFeedback?: boolean;
  clockMeasureVisual?: ClockMeasureVisualSpec;
  barModelVisual?: BarModelSpec;
  logicVisual?: LogicVisualSpec;
  logicFeedbackVisual?: LogicVisualSpec;
  exploreVisual?: ExploreVisualSpec;
  choices: MixedWarmupChoice[];
  correctIndex: number;
  explanation: string;
  masteryRef?: MixedWarmupMasteryRef;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ── Lookup Caches ──
let _enLookup: Map<string, { word: TargetWord; setWords: TargetWord[] }> | null = null;
function getEnglishLookup() {
  if (!_enLookup) {
    const map = new Map<string, { word: TargetWord; setWords: TargetWord[] }>();
    for (const set of BUILTIN_WORD_SETS) {
      for (const w of set.words) {
        map.set(w.word.toLowerCase(), { word: w, setWords: set.words });
      }
    }
    _enLookup = map;
  }
  return _enLookup;
}

let _zhLookup: Map<string, { word: ChineseTargetWord; setWords: ChineseTargetWord[] }> | null = null;
function getChineseLookup() {
  if (!_zhLookup) {
    const map = new Map<string, { word: ChineseTargetWord; setWords: ChineseTargetWord[] }>();
    for (const set of BUILTIN_CHINESE_SETS) {
      for (const w of set.words) {
        map.set(w.word, { word: w, setWords: set.words });
      }
    }
    _zhLookup = map;
  }
  return _zhLookup;
}

let _mathLookup: Map<
  string,
  { skill: (typeof BUILTIN_MATH_SETS)[number]['items'][number]; setTitle: string }
> | null = null;
function getMathLookup() {
  if (!_mathLookup) {
    const map = new Map<
      string,
      { skill: (typeof BUILTIN_MATH_SETS)[number]['items'][number]; setTitle: string }
    >();
    for (const set of BUILTIN_MATH_SETS) {
      for (const item of set.items) {
        map.set(item.skillLabel.toLowerCase(), { skill: item, setTitle: set.title });
      }
    }
    _mathLookup = map;
  }
  return _mathLookup;
}

function arcadeToMixedItem(
  aq: ArcadeQuestion,
  subjectTag: 'english' | 'math' | 'chinese',
  sourceLabelEn: string,
  sourceLabelZh: string,
  masteryRef?: MixedWarmupMasteryRef,
): MixedWarmupItem {
  const choices: MixedWarmupChoice[] = aq.choices.map((c, idx) => ({
    id: `${aq.id}-opt-${idx}`,
    label: c.label,
    zhuyin: c.zhuyin,
  }));
  const correctIndex = aq.choices.findIndex((c) => c.label === aq.correctAnswer);
  return {
    id: aq.id,
    subjectTag,
    sourceLabelEn,
    sourceLabelZh,
    prompt: aq.prompt,
    subHint: aq.subHint,
    speakText: aq.speakText,
    speakLang: aq.speakLang,
    mathVisual: aq.visual,
    revealMathVisualOnFeedback: aq.revealVisualOnFeedback,
    choices,
    correctIndex: correctIndex >= 0 ? correctIndex : 0,
    explanation: aq.explanation,
    masteryRef,
  };
}

function buildTargetedEnglishItem(
  target: TargetWord,
  setWords: TargetWord[],
  seq: number,
  sourceLabelEn: string,
  sourceLabelZh: string,
  rng: () => number,
): MixedWarmupItem {
  const allWords = BUILTIN_WORD_SETS.flatMap((s) => s.words);
  const picked: string[] = [];
  const tryPush = (pool: TargetWord[]) => {
    for (const w of shuffleWithRng(pool, rng)) {
      if (picked.length >= 3) break;
      if (w.word.toLowerCase() === target.word.toLowerCase()) continue;
      if (picked.some((p) => p.toLowerCase() === w.word.toLowerCase())) continue;
      picked.push(w.word);
    }
  };
  if (target.partOfSpeech === 'word') {
    tryPush(setWords);
  } else {
    tryPush(setWords.filter((w) => w.partOfSpeech === target.partOfSpeech));
    tryPush(
      allWords.filter(
        (w) => w.partOfSpeech === target.partOfSpeech && Math.abs(w.tier - target.tier) <= 1,
      ),
    );
    tryPush(allWords.filter((w) => w.partOfSpeech === target.partOfSpeech));
  }
  if (picked.length < 3) tryPush(allWords);

  const shuffled = shuffleWithRng([target.word, ...picked.slice(0, 3)], rng);
  const correctIndex = shuffled.indexOf(target.word);
  const promptText = target.sprintSentence ?? target.contextSentence;

  return {
    id: `mw-en-${seq}-${target.word}`,
    subjectTag: 'english',
    sourceLabelEn,
    sourceLabelZh,
    prompt: promptText,
    subHint: `Hint: ${target.plainBridge}`,
    speakText: promptText.replace(/___/g, 'blank'),
    speakLang: 'en-US',
    choices: shuffled.map((label, idx) => ({ id: `opt-${idx}`, label })),
    correctIndex,
    explanation: `"${target.word}" means ${target.plainBridge} (${target.definition}).`,
    masteryRef: { kind: 'word', word: target.word, subjectId: 'english', tier: target.tier },
  };
}

function buildTargetedChineseItem(
  target: ChineseTargetWord,
  setWords: ChineseTargetWord[],
  seq: number,
  sourceLabelEn: string,
  sourceLabelZh: string,
  rng: () => number,
): MixedWarmupItem {
  const allWords = BUILTIN_CHINESE_SETS.flatMap((s) => s.words);
  const picked: { label: string; zhuyin: string }[] = [];
  const tryPush = (pool: ChineseTargetWord[]) => {
    for (const w of shuffleWithRng(pool, rng)) {
      if (picked.length >= 3) break;
      if (w.word === target.word) continue;
      if (picked.some((p) => p.label === w.word)) continue;
      picked.push({ label: w.word, zhuyin: w.zhuyin });
    }
  };
  if (target.partOfSpeech === 'word') {
    tryPush(setWords);
  } else {
    tryPush(setWords.filter((w) => w.partOfSpeech === target.partOfSpeech));
    tryPush(
      allWords.filter(
        (w) => w.partOfSpeech === target.partOfSpeech && Math.abs(w.tier - target.tier) <= 1,
      ),
    );
    tryPush(allWords.filter((w) => w.partOfSpeech === target.partOfSpeech));
  }
  if (picked.length < 3) tryPush(allWords);

  const allChoices = shuffleWithRng(
    [{ label: target.word, zhuyin: target.zhuyin }, ...picked.slice(0, 3)],
    rng,
  );
  const correctIndex = allChoices.findIndex((c) => c.label === target.word);
  const safeBridge = stripHanziSpoilerHint(target.plainBridge, target.word);
  const subHint = safeBridge
    ? `${target.englishBridge} · ${safeBridge}`
    : target.englishBridge;

  return {
    id: `mw-zh-${seq}-${target.word}`,
    subjectTag: 'chinese',
    sourceLabelEn,
    sourceLabelZh,
    prompt: target.sprintSentence,
    subHint,
    speakText: target.sprintSentence.replace(/___/g, '什麼'),
    speakLang: 'zh-TW',
    choices: allChoices.map((c, idx) => ({ id: `opt-${idx}`, label: c.label, zhuyin: c.zhuyin })),
    correctIndex,
    explanation: `「${target.word}」＝ ${target.plainBridge}（${target.englishBridge}）`,
    masteryRef: { kind: 'word', word: target.word, subjectId: 'chinese', tier: target.tier },
  };
}

function buildMathFactItem(
  a: number,
  b: number,
  seq: number,
  sourceLabelEn: string,
  sourceLabelZh: string,
  rng: () => number,
  op: FactHeatmapOp = 'multiplication',
): MixedWarmupItem {
  const isDiv = op === 'division';
  const product = a * b;
  const answer = isDiv ? b : product;
  const candidates = shuffleWithRng(
    isDiv
      ? [b + 1, b - 1, b + 2, b - 2, a, b + 3]
      : [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, answer + 2, answer - 2, answer + 10],
    rng,
  );
  const distractors: number[] = [];
  for (const c of candidates) {
    if (distractors.length >= 3) break;
    if (Number.isInteger(c) && c > 0 && c !== answer && !distractors.includes(c)) {
      distractors.push(c);
    }
  }
  let delta = 1;
  while (distractors.length < 3) {
    if (!distractors.includes(answer + delta)) distractors.push(answer + delta);
    if (distractors.length < 3 && answer - delta > 0 && !distractors.includes(answer - delta)) {
      distractors.push(answer - delta);
    }
    delta += 1;
  }
  const all = shuffleWithRng([answer, ...distractors.slice(0, 3)], rng);
  const correctIndex = all.indexOf(answer);
  const itemId = `mw-fact-${op === 'division' ? 'div-' : ''}${seq}-${a}x${b}`;

  return {
    id: itemId,
    subjectTag: 'math',
    sourceLabelEn,
    sourceLabelZh,
    prompt: isDiv ? `${product} ÷ ${a} = ?` : `${a} × ${b} = ?`,
    subHint: isDiv
      ? `${sourceLabelEn} · ${sourceLabelZh} (${product} ÷ ${a})`
      : `${sourceLabelEn} · ${sourceLabelZh} (${a} × ${b})`,
    choices: all.map((v, idx) => ({ id: `${itemId}-opt-${idx}`, label: String(v) })),
    correctIndex,
    explanation: isDiv
      ? `${a} × ${b} = ${product}, so ${product} ÷ ${a} = ${b}!`
      : `${a} × ${b} = ${answer}! Great mental math focus!`,
    masteryRef: { kind: 'math-fact', a, b, op },
  };
}

function logicQuestionToMixedItem(lq: LogicQuestion, isZhPreferred: boolean): MixedWarmupItem {
  return {
    id: `mw-${lq.id}`,
    subjectTag: 'logic',
    sourceLabelEn: 'Logic & Spatial',
    sourceLabelZh: '邏輯與空間',
    prompt: isZhPreferred ? lq.promptZh : lq.promptEn,
    logicVisual: lq.promptVisual,
    logicFeedbackVisual: lq.feedbackVisual,
    choices: lq.choices.map((c, idx) => ({
      id: c.id || `opt-${idx}`,
      label: (isZhPreferred ? c.labelZh : c.labelEn) ?? '',
      logicVisual: c.visual,
    })),
    correctIndex: lq.correctIndex,
    explanation: isZhPreferred ? lq.explanationZh : lq.explanationEn,
  };
}

function getWeakMathFacts(
  player: PlayerState,
): { a: number; b: number; op: FactHeatmapOp; severity: number }[] {
  const map = player.mathFactMastery;
  if (!map || typeof map !== 'object') return [];
  const results: { a: number; b: number; op: FactHeatmapOp; severity: number }[] = [];
  for (const op of ['multiplication', 'division'] as const) {
    for (let a = 2; a <= 12; a += 1) {
      for (let b = 2; b <= 12; b += 1) {
        const entry = map[getFactHeatmapKey(a, b, op)];
        const status = classifyHeatmapCell(entry);
        if (status === 'needs-focus' || status === 'building') {
          const acc = entry && entry.attempts > 0 ? entry.correct / entry.attempts : 0;
          const severity = (status === 'needs-focus' ? 100 : 50) + Math.round((1 - acc) * 40);
          results.push({ a, b, op, severity });
        }
      }
    }
  }
  return results.sort((x, y) => y.severity - x.severity);
}

/**
 * Maps a Clock & Measure Lab `wordMastery` skillKey (e.g. "Clock: Read 3:15", "Ruler (in): Zero 3 1/2 in",
 * "Convert: 1 ft = 12 in") back to its ClockMeasureUnitId so Mistake Clinic and Daily Warmup can
 * dynamically generate matching visual review problems and heal the exact mastery entry.
 */
export function matchClockMeasureUnitFromSkillKey(skillKey: string): ClockMeasureUnitId | null {
  const s = skillKey.trim().toLowerCase();
  if (s.startsWith('clock 1-min:')) return 'clock-exact';
  if (s.startsWith('clock:')) return 'clock-basic';
  if (s.startsWith('elapsed:')) return 'clock-elapsed';
  if (s.startsWith('am/pm:')) return 'clock-schedule';
  if (s.startsWith('24h time:')) return 'clock-24h-duration';
  if (s.startsWith('g6 clock hand angle') || s.startsWith('g6 cross-midnight')) {
    return 'clock-g6-angles-midnight';
  }
  if (s.startsWith('ruler (')) return 'measure-ruler';
  if (s.startsWith('unit sense:')) return 'measure-unit-sense';
  if (s.startsWith('beaker (') || s.startsWith('scale (')) return 'measure-beaker-scale';
  if (s.startsWith('g5 convert:')) return 'measure-multi-step';
  if (s.startsWith('g6 tw large units:')) return 'measure-g6-tw-large-units';
  if (s.startsWith('g6 water displacement') || s.startsWith('g6 volume')) {
    return 'measure-g6-volume-displacement';
  }
  if (s.startsWith('convert:') || s.startsWith('convert small→big:')) return 'measure-conversions';
  return null;
}

function buildClockMeasureMixedItem(
  unitId: ClockMeasureUnitId,
  skillWord: string,
  tier: DifficultyTier,
  seq: number,
  sourceLabelEn: string,
  sourceLabelZh: string,
  rng: () => number,
  usedIds?: Set<string>,
): MixedWarmupItem {
  const effectiveSeq =
    unitId === 'measure-conversions' && skillWord.toLowerCase().includes('small→big')
      ? 3 + (seq % 2)
      : seq;
  const q = generateClockMeasureQuestion(unitId, effectiveSeq, rng, {
    allowInteractive: false,
    usedIds,
  });
  const itemId = `mw-cm-${seq}-${q.id}`;
  const correctIdx = q.choices.indexOf(q.correctChoice);
  const isSmallToBig =
    q.visual.kind === 'conversion-ladder' && q.visual.directionHint === 'small-to-big';
  return {
    id: itemId,
    subjectTag: 'math',
    sourceLabelEn,
    sourceLabelZh,
    prompt: q.prompt,
    subHint:
      unitId === 'measure-conversions' || unitId === 'measure-multi-step'
        ? isSmallToBig
          ? '小單位轉大單位用「除法」（先回想換算倍率再相除）！'
          : '大單位轉小單位用「乘法」（先回想換算倍率再相乘／相加）！'
        : q.zhHint,
    speakText: q.prompt,
    speakLang: 'en-US',
    clockMeasureVisual: q.visual,
    choices: q.choices.map((label, idx) => ({ id: `${itemId}-opt-${idx}`, label })),
    correctIndex: correctIdx >= 0 ? correctIdx : 0,
    explanation: `${q.explanation}（${q.zhExplanation}）`,
    masteryRef: { kind: 'word', word: skillWord, subjectId: 'math', tier },
  };
}

let _exploreLookup: Map<string, { unit: ExploreUnit; qIdx: number }> | null = null;
function getExploreLookup() {
  if (!_exploreLookup) {
    const map = new Map<string, { unit: ExploreUnit; qIdx: number }>();
    for (const unit of [...SCIENCE_EXPLORE_UNITS, ...SOCIAL_EXPLORE_UNITS]) {
      unit.questions.forEach((q, qIdx) => {
        map.set(`explore:${unit.id}:${q.id}`.toLowerCase(), { unit, qIdx });
      });
    }
    _exploreLookup = map;
  }
  return _exploreLookup;
}

const BAR_MODEL_ID_SET = new Set<string>(BAR_MODEL_UNITS.map((u) => u.id));
const SPATIAL_ID_SET = new Set<string>(SPATIAL_MODULES.map((m) => m.id));
const LOGIC_ID_SET = new Set<string>(ALL_LOGIC_MODULES.map((m) => m.id));

type ClinicBuilderFn = (seq: number, missed: number, rng: () => number) => MixedWarmupItem;

let _enExtraClinicLookup: Map<string, ClinicBuilderFn> | null = null;
function getEnglishExtraClinicLookup(): Map<string, ClinicBuilderFn> {
  if (!_enExtraClinicLookup) {
    const map = new Map<string, ClinicBuilderFn>();
    // English Root Families (keyed by item.word)
    for (const fam of ENGLISH_ROOT_FAMILIES) {
      for (const item of fam.items) {
        const k = item.word.toLowerCase();
        if (map.has(k)) continue;
        map.set(k, (seq, missed, rng) => {
          const peers = shuffleWithRng(
            fam.items.filter((x) => x.word.toLowerCase() !== k).map((x) => x.word),
            rng,
          ).slice(0, 3);
          const all = shuffleWithRng([item.word, ...peers], rng);
          return {
            id: `clinic-enroot-${seq}-${item.word}`,
            subjectTag: 'english',
            sourceLabelEn: `Clinic · Roots (${missed}×)`,
            sourceLabelZh: `字根急救 · 曾錯 ${missed} 次`,
            prompt: item.sprintSentence,
            subHint: fam.title,
            speakText: item.sprintSentence.replace(/___/g, 'blank'),
            speakLang: 'en-US',
            choices: all.map((label, i) => ({ id: `opt-${i}`, label })),
            correctIndex: Math.max(0, all.indexOf(item.word)),
            explanation: `${item.word} (${item.formula}) means ${item.meaning}.`,
            masteryRef: { kind: 'word', word: item.word, subjectId: 'english', tier: fam.tier },
          };
        });
      }
    }
    // English Grammar & Paragraph/Revision Lab (keyed by q.targetAnswer)
    for (const set of ENGLISH_GRAMMAR_SETS) {
      for (const q of set.questions) {
        const k = q.targetAnswer.toLowerCase();
        if (map.has(k)) continue;
        map.set(k, (seq, missed, rng) => {
          const perm = shuffleWithRng([0, 1, 2, 3], rng);
          return {
            id: `clinic-engram-${seq}-${q.id}`,
            subjectTag: 'english',
            sourceLabelEn: `Clinic · Grammar (${missed}×)`,
            sourceLabelZh: `文法修訂急救 · 曾錯 ${missed} 次`,
            prompt: q.promptSentence,
            subHint: set.title,
            speakText: q.promptSentence.replace(/___/g, 'blank'),
            speakLang: 'en-US',
            choices: perm.map((origIdx, i) => ({ id: `opt-${i}`, label: q.choices[origIdx] })),
            correctIndex: Math.max(0, perm.indexOf(q.correctIndex)),
            explanation: q.ruleTipZh ? `${q.ruleTip}（${q.ruleTipZh}）` : q.ruleTip,
            masteryRef: { kind: 'word', word: q.targetAnswer, subjectId: 'english', tier: set.tier },
          };
        });
      }
    }
    // English Figurative & Word Analogies (keyed by highlightPhrase || correctChoice)
    for (const set of BUILTIN_FIGURATIVE_SETS) {
      for (const q of set.questions) {
        const rawKey = q.highlightPhrase?.trim() || q.choices[q.correctIndex];
        const k = rawKey.toLowerCase();
        if (map.has(k)) continue;
        map.set(k, (seq, missed, rng) => {
          const perm = shuffleWithRng([0, 1, 2, 3], rng);
          return {
            id: `clinic-enfig-${seq}-${q.id}`,
            subjectTag: 'english',
            sourceLabelEn: `Clinic · ${set.categoryTag} (${missed}×)`,
            sourceLabelZh: `修辭類比急救 · 曾錯 ${missed} 次`,
            prompt: `${q.passage}\n${q.question}`,
            subHint: `${set.title} · ${set.categoryTag}`,
            speakText: q.spokenText,
            speakLang: 'en-US',
            choices: perm.map((origIdx, i) => ({ id: `opt-${i}`, label: q.choices[origIdx] })),
            correctIndex: Math.max(0, perm.indexOf(q.correctIndex)),
            explanation: `${q.explanationEn}（${q.explanationZh}）`,
            masteryRef: { kind: 'word', word: rawKey, subjectId: 'english', tier: set.tier },
          };
        });
      }
    }
    _enExtraClinicLookup = map;
  }
  return _enExtraClinicLookup;
}

let _zhExtraClinicLookup: Map<string, ClinicBuilderFn> | null = null;
function getChineseExtraClinicLookup(): Map<string, ClinicBuilderFn> {
  if (!_zhExtraClinicLookup) {
    const map = new Map<string, ClinicBuilderFn>();
    // Chinese Rhetoric (keyed by item.focusKey)
    for (const set of BUILTIN_CHINESE_RHETORIC_SETS) {
      for (const item of set.items) {
        if (map.has(item.focusKey)) continue;
        map.set(item.focusKey, (seq, missed, rng) => {
          const perm = shuffleWithRng([0, 1, 2, 3], rng);
          return {
            id: `clinic-zhrhet-${seq}-${item.id}`,
            subjectTag: 'chinese',
            sourceLabelEn: `Clinic · Rhetoric (${missed}×)`,
            sourceLabelZh: `修辭急救 · 曾錯 ${missed} 次`,
            prompt: `${item.prompt}\n「${item.passage}」`,
            subHint: set.title,
            speakText: item.passage,
            speakLang: 'zh-TW',
            choices: perm.map((origIdx, i) => ({ id: `opt-${i}`, label: item.choices[origIdx] })),
            correctIndex: Math.max(0, perm.indexOf(item.correctIndex)),
            explanation: item.explanation,
            masteryRef: { kind: 'word', word: item.focusKey, subjectId: 'chinese', tier: set.tier },
          };
        });
      }
    }
    // Chinese Typo & Punctuation (keyed by item.focusWord)
    for (const set of BUILTIN_TYPO_PUNCTUATION_SETS) {
      for (const item of set.items) {
        if (map.has(item.focusWord)) continue;
        map.set(item.focusWord, (seq, missed, rng) => {
          const shuffled = shuffleWithRng(item.choices, rng);
          return {
            id: `clinic-zhtp-${seq}-${item.id}`,
            subjectTag: 'chinese',
            sourceLabelEn: `Clinic · Typo/Punct (${missed}×)`,
            sourceLabelZh: `改錯標點急救 · 曾錯 ${missed} 次`,
            prompt: `${item.promptHint}\n「${item.rawSentence}」`,
            subHint: `${set.title} · 題型：${item.kind === 'typo' ? '改錯別字' : '標點符號'}`,
            speakText: item.rawSentence.replace(/\[[^\]]+\]|___/g, '空格'),
            speakLang: 'zh-TW',
            choices: shuffled.map((label, i) => ({ id: `opt-${i}`, label })),
            correctIndex: Math.max(0, shuffled.indexOf(item.correctAnswer)),
            explanation: item.explanation,
            masteryRef: { kind: 'word', word: item.focusWord, subjectId: 'chinese', tier: set.tier },
          };
        });
      }
    }
    // Chinese Look-Alike Hanzi (keyed by q.targetChar)
    for (const set of BUILTIN_LOOK_ALIKE_SETS) {
      for (const q of set.questions) {
        if (map.has(q.targetChar)) continue;
        map.set(q.targetChar, (seq, missed, rng) => {
          const shuffled = shuffleWithRng(q.choices, rng);
          return {
            id: `clinic-zhla-${seq}-${q.id}`,
            subjectTag: 'chinese',
            sourceLabelEn: `Clinic · Look-Alike (${missed}×)`,
            sourceLabelZh: `形近字急救 · 曾錯 ${missed} 次`,
            prompt: q.promptSentence,
            promptZhuyin: q.promptZhuyin,
            subHint: `${set.title} · ${q.englishBridge}`,
            speakText: q.promptSentence.replace(/___/g, '什麼'),
            speakLang: 'zh-TW',
            choices: shuffled.map((label, i) => ({ id: `opt-${i}`, label })),
            correctIndex: Math.max(0, shuffled.indexOf(q.targetChar)),
            explanation: `正確字為「${q.targetChar}」（${q.targetZhuyin}）：${q.spokenFullSentence}`,
            masteryRef: { kind: 'word', word: q.targetChar, subjectId: 'chinese', tier: set.tier },
          };
        });
      }
    }
    // Chinese Measure Words & Idioms (keyed by q.targetAnswer)
    for (const set of BUILTIN_MEASURE_IDIOM_SETS) {
      for (const q of set.questions) {
        if (map.has(q.targetAnswer)) continue;
        map.set(q.targetAnswer, (seq, missed, rng) => {
          const perm = shuffleWithRng([0, 1, 2, 3], rng);
          return {
            id: `clinic-zhmi-${seq}-${q.id}`,
            subjectTag: 'chinese',
            sourceLabelEn: `Clinic · Measure/Idiom (${missed}×)`,
            sourceLabelZh: `量詞成語急救 · 曾錯 ${missed} 次`,
            prompt: q.promptSentence,
            subHint: `${set.title} · ${q.englishBridge}`,
            speakText: q.promptSentence.replace(/___/g, '什麼'),
            speakLang: 'zh-TW',
            choices: perm.map((origIdx, i) => ({
              id: `opt-${i}`,
              label: q.choices[origIdx],
              zhuyin: q.choiceZhuyins[origIdx],
            })),
            correctIndex: Math.max(0, perm.indexOf(q.correctIndex)),
            explanation: `正解：「${q.targetAnswer}」（${q.englishBridge}）— ${q.spokenFullSentence}`,
            masteryRef: { kind: 'word', word: q.targetAnswer, subjectId: 'chinese', tier: set.tier },
          };
        });
      }
    }
    // Chinese Radicals (keyed by item.char)
    for (const fam of BUILTIN_RADICAL_FAMILIES) {
      for (const item of fam.items) {
        if (map.has(item.char)) continue;
        map.set(item.char, (seq, missed, rng) => {
          const peers = shuffleWithRng(
            fam.items.filter((x) => x.char !== item.char),
            rng,
          ).slice(0, 3);
          const all = shuffleWithRng([item, ...peers], rng);
          return {
            id: `clinic-zhrad-${seq}-${item.char}`,
            subjectTag: 'chinese',
            sourceLabelEn: `Clinic · Radical (${missed}×)`,
            sourceLabelZh: `部首急救 · 曾錯 ${missed} 次`,
            prompt: item.blankSentence,
            subHint: fam.title,
            speakText: item.blankSentence.replace(/___/g, '什麼'),
            speakLang: 'zh-TW',
            choices: all.map((c, i) => ({ id: `opt-${i}`, label: c.char, zhuyin: c.zhuyin })),
            correctIndex: Math.max(0, all.findIndex((c) => c.char === item.char)),
            explanation: `「${item.char}」（${item.zhuyin}）＝ ${item.radicalName}＋${item.component}（${item.sampleWord}）`,
            masteryRef: { kind: 'word', word: item.char, subjectId: 'chinese', tier: fam.tier },
          };
        });
      }
    }
    // Chinese Sentence Patterns (keyed by item.fillAnswer or set.id)
    for (const set of BUILTIN_SENTENCE_PATTERN_SETS) {
      for (const item of set.items) {
        const builder: ClinicBuilderFn = (seq, missed, rng) => {
          const shuffled = shuffleWithRng(item.fillChoices, rng);
          return {
            id: `clinic-zhsp-${seq}-${item.id}`,
            subjectTag: 'chinese',
            sourceLabelEn: `Clinic · Sentence (${missed}×)`,
            sourceLabelZh: `句型病句急救 · 曾錯 ${missed} 次`,
            prompt: item.fillPrompt,
            promptZhuyin: item.fillPromptZhuyin,
            subHint: set.title,
            speakText: item.fillPrompt.replace(/___/g, '什麼'),
            speakLang: 'zh-TW',
            choices: shuffled.map((label, i) => ({ id: `opt-${i}`, label })),
            correctIndex: Math.max(0, shuffled.indexOf(item.fillAnswer)),
            explanation: item.explanation,
            masteryRef: { kind: 'word', word: item.fillAnswer, subjectId: 'chinese', tier: set.tier },
          };
        };
        if (!map.has(item.fillAnswer)) map.set(item.fillAnswer, builder);
        if (!map.has(set.id)) map.set(set.id, builder);
      }
    }
    _zhExtraClinicLookup = map;
  }
  return _zhExtraClinicLookup;
}

function resolveLogicModuleIdFromKey(raw: string): LogicModuleId | null {
  const s = raw.trim().toLowerCase();
  const stripped = s.startsWith('logic-') ? s.slice(6) : s;
  return LOGIC_ID_SET.has(stripped) ? (stripped as LogicModuleId) : null;
}

interface WeeklyExtraClinicEvent {
  kind: 'bar-model' | 'logic' | 'sentence-pattern';
  questId: string;
  label: string;
  tier: DifficultyTier;
  isToday: boolean;
}

function collectWeeklyExtraClinicEvents(
  player: PlayerState,
  alreadyIncludedKeys?: ReadonlySet<string>,
  todayKey?: string,
): WeeklyExtraClinicEvent[] {
  const events = player.weeklyMistakeEvents ?? [];
  const skip = new Set<string>(alreadyIncludedKeys ? Array.from(alreadyIncludedKeys) : []);
  const byQuestId = new Map<string, WeeklyExtraClinicEvent>();
  for (const ev of events) {
    const qid = (ev.sourceQuestId || ev.itemKey || '').trim();
    if (!qid || skip.has(qid)) continue;
    const isToday = Boolean(todayKey && ev.dateKey === todayKey);
    const existing = byQuestId.get(qid);
    if (existing) {
      if (isToday) existing.isToday = true;
      continue;
    }
    if (BAR_MODEL_ID_SET.has(qid)) {
      byQuestId.set(qid, {
        kind: 'bar-model',
        questId: qid,
        label: ev.label || qid,
        tier: ev.tier ?? 3,
        isToday,
      });
    } else if (resolveLogicModuleIdFromKey(qid)) {
      byQuestId.set(qid, {
        kind: 'logic',
        questId: qid,
        label: ev.label || qid,
        tier: ev.tier ?? 3,
        isToday,
      });
    } else if (BUILTIN_SENTENCE_PATTERN_SETS.some((s) => s.id === qid)) {
      byQuestId.set(qid, {
        kind: 'sentence-pattern',
        questId: qid,
        label: ev.label || qid,
        tier: ev.tier ?? 3,
        isToday,
      });
    }
  }
  return Array.from(byQuestId.values());
}

interface MistakeClinicCandidate {
  subjectTag: MixedWarmupSubjectTag;
  clinicKey: string;
  isToday: boolean;
  priority: number;
  build: (seq: number, rng: () => number, seed: number, cmUsedIds: Set<string>) => MixedWarmupItem;
}

function getCustomWordLookups(player: PlayerState): {
  customEn: Map<string, { word: TargetWord; setWords: TargetWord[] }>;
  customZh: Map<string, { word: ChineseTargetWord; setWords: ChineseTargetWord[] }>;
} {
  const customEn = new Map<string, { word: TargetWord; setWords: TargetWord[] }>();
  const customZh = new Map<string, { word: ChineseTargetWord; setWords: ChineseTargetWord[] }>();
  for (const rec of player.customWordSets ?? []) {
    if (rec.subjectId === 'chinese') {
      const ws = customChineseRecordToWordSet(rec);
      for (const w of ws.words) {
        if (!customZh.has(w.word)) customZh.set(w.word, { word: w, setWords: ws.words });
      }
    } else {
      const ws = customRecordToWordSet(rec);
      for (const w of ws.words) {
        const k = w.word.toLowerCase();
        if (!customEn.has(k)) customEn.set(k, { word: w, setWords: ws.words });
      }
    }
  }
  return { customEn, customZh };
}

function collectMistakeClinicCandidates(
  player: PlayerState,
  todayKey: string = getLocalDateKey(),
): MistakeClinicCandidate[] {
  const enLookup = getEnglishLookup();
  const enExtra = getEnglishExtraClinicLookup();
  const zhLookup = getChineseLookup();
  const zhExtra = getChineseExtraClinicLookup();
  const mathLookup = getMathLookup();
  const exploreLookup = getExploreLookup();
  const { customEn, customZh } = getCustomWordLookups(player);

  const candidates: MistakeClinicCandidate[] = [];

  for (const rec of getTrickyWords(player.wordMastery, 'english')) {
    const keyLower = rec.word.toLowerCase();
    const isToday = Boolean(rec.lastMissedAt && isoToLocalDateKey(rec.lastMissedAt) === todayKey);
    const hit = enLookup.get(keyLower) ?? customEn.get(keyLower);
    if (hit) {
      candidates.push({
        subjectTag: 'english',
        clinicKey: rec.word,
        isToday,
        priority: rec.missed * 10 - rec.correctFirstTry,
        build: (seq, rng) =>
          buildTargetedEnglishItem(
            hit.word,
            hit.setWords,
            seq,
            `Clinic · Missed ${rec.missed}×`,
            `英文急救 · 曾錯 ${rec.missed} 次`,
            rng,
          ),
      });
      continue;
    }
    const extraBuilder = enExtra.get(keyLower);
    if (extraBuilder) {
      candidates.push({
        subjectTag: 'english',
        clinicKey: rec.word,
        isToday,
        priority: rec.missed * 10 - rec.correctFirstTry,
        build: (seq, rng) => extraBuilder(seq, rec.missed, rng),
      });
    }
  }

  for (const rec of getTrickyWords(player.wordMastery, 'chinese')) {
    const isToday = Boolean(rec.lastMissedAt && isoToLocalDateKey(rec.lastMissedAt) === todayKey);
    const expHit = exploreLookup.get(rec.word.toLowerCase());
    if (expHit) {
      const { unit, qIdx } = expHit;
      const q = unit.questions[qIdx];
      const domainLabel = unit.domain === 'science' ? '自然急救' : '社會急救';
      candidates.push({
        subjectTag: 'explore',
        clinicKey: rec.word,
        isToday,
        priority: rec.missed * 10 - rec.correctFirstTry,
        build: (seq, rng) => {
          const indices = shuffleWithRng([0, 1, 2, 3], rng);
          return {
            id: `clinic-explore-${seq}-${unit.id}-${q.id}`,
            subjectTag: 'explore',
            sourceLabelEn: `Clinic · Explore (${rec.missed}×)`,
            sourceLabelZh: `${domainLabel} · 曾錯 ${rec.missed} 次`,
            prompt: q.prompt,
            promptZhuyin: q.promptZhuyin,
            subHint: `${unit.emoji} ${unit.domain === 'science' ? '自然科學實驗室' : '台灣社會探索館'} · ${EXPLORE_GRADE_META[unit.tier].shortLabel}`,
            speakText: q.prompt,
            speakLang: 'zh-TW',
            exploreVisual: q.visual,
            choices: indices.map((origIdx, i) => ({
              id: `opt-${i}`,
              label: q.choices[origIdx],
            })),
            correctIndex: indices.indexOf(q.correctIndex),
            explanation: q.explanation,
            masteryRef: {
              kind: 'word',
              word: rec.word,
              subjectId: 'chinese',
              tier: unit.tier,
            },
          };
        },
      });
      continue;
    }

    const hit = zhLookup.get(rec.word) ?? customZh.get(rec.word);
    if (hit) {
      candidates.push({
        subjectTag: 'chinese',
        clinicKey: rec.word,
        isToday,
        priority: rec.missed * 10 - rec.correctFirstTry,
        build: (seq, rng) =>
          buildTargetedChineseItem(
            hit.word,
            hit.setWords,
            seq,
            `Clinic · Missed ${rec.missed}×`,
            `中文急救 · 曾錯 ${rec.missed} 次`,
            rng,
          ),
      });
      continue;
    }

    const extraBuilder = zhExtra.get(rec.word);
    if (extraBuilder) {
      candidates.push({
        subjectTag: 'chinese',
        clinicKey: rec.word,
        isToday,
        priority: rec.missed * 10 - rec.correctFirstTry,
        build: (seq, rng) => extraBuilder(seq, rec.missed, rng),
      });
    }
  }

  for (const rec of getTrickyWords(player.wordMastery, 'math')) {
    const isToday = Boolean(rec.lastMissedAt && isoToLocalDateKey(rec.lastMissedAt) === todayKey);
    const cmUnitId = matchClockMeasureUnitFromSkillKey(rec.word);
    if (cmUnitId) {
      candidates.push({
        subjectTag: 'math',
        clinicKey: rec.word,
        isToday,
        priority: rec.missed * 10 - rec.correctFirstTry,
        build: (seq, rng, _seed, cmUsedIds) =>
          buildClockMeasureMixedItem(
            cmUnitId,
            rec.word,
            rec.tier,
            seq,
            `Clinic · Clock & Measure (${rec.missed}×)`,
            `時鐘度量衡急救 · 曾錯 ${rec.missed} 次`,
            rng,
            cmUsedIds,
          ),
      });
      continue;
    }
    if (BAR_MODEL_ID_SET.has(rec.word)) {
      const bmKind = rec.word as BarModelKind;
      candidates.push({
        subjectTag: 'math',
        clinicKey: rec.word,
        isToday,
        priority: rec.missed * 10 - rec.correctFirstTry,
        build: (seq, rng) => {
          const bq = generateBarModelQuestion(bmKind, seq, rng);
          const shuffled = shuffleWithRng(bq.choices, rng);
          return {
            id: `clinic-bm-${seq}-${bq.id}`,
            subjectTag: 'math',
            sourceLabelEn: `Clinic · Bar Model (${rec.missed}×)`,
            sourceLabelZh: `線段圖急救 · 曾錯 ${rec.missed} 次`,
            prompt: bq.storyPrompt,
            subHint: bq.step1Question,
            barModelVisual: bq.visual,
            choices: shuffled.map((label, idx) => ({ id: `opt-${idx}`, label })),
            correctIndex: Math.max(0, shuffled.indexOf(bq.correctChoice)),
            explanation: bq.explanation,
            masteryRef: { kind: 'word', word: rec.word, subjectId: 'math', tier: rec.tier },
          };
        },
      });
      continue;
    }
    const hit = mathLookup.get(rec.word.toLowerCase());
    if (!hit) continue;
    candidates.push({
      subjectTag: 'math',
      clinicKey: rec.word,
      isToday,
      priority: rec.missed * 10 - rec.correctFirstTry,
      build: (seq, rng) => {
        const dynamic = generateDynamicMathItem(hit.skill, rng);
        const allChoices = shuffleWithRng([dynamic.correctAnswer, ...dynamic.distractors], rng);
        return {
          id: `clinic-math-${seq}-${dynamic.id}`,
          subjectTag: 'math',
          sourceLabelEn: `Clinic · Missed ${rec.missed}×`,
          sourceLabelZh: `數學急救 · 曾錯 ${rec.missed} 次`,
          prompt: dynamic.sprintPrompt,
          subHint: `${hit.setTitle} · Grade ${dynamic.tier + 1}`,
          mathVisual: dynamic.sprintVisual,
          revealMathVisualOnFeedback: dynamic.revealVisualOnFeedback,
          choices: allChoices.map((label, idx) => ({ id: `opt-${idx}`, label })),
          correctIndex: allChoices.indexOf(dynamic.correctAnswer),
          explanation: dynamic.explanation,
          masteryRef: {
            kind: 'word',
            word: hit.skill.skillLabel,
            subjectId: 'math',
            tier: hit.skill.tier,
          },
        };
      },
    });
  }

  for (const wf of getWeakMathFacts(player)) {
    if (wf.severity < 100) continue; // Only red 'needs-focus' facts in Mistake Clinic
    const factKey = getFactHeatmapKey(wf.a, wf.b, wf.op);
    candidates.push({
      subjectTag: 'math',
      clinicKey: `math-fact:${factKey}`,
      // FactMasteryEntry has no per-miss timestamp; keep honestly under "All" rather than fabricating today
      isToday: false,
      priority: wf.severity,
      build: (seq, rng) =>
        buildMathFactItem(
          wf.a,
          wf.b,
          seq,
          wf.op === 'division' ? 'Clinic · Division Fact Heal' : 'Clinic · Fact Heal',
          wf.op === 'division' ? '除法心算急救 · 弱點補強' : '乘法心算急救 · 弱點補強',
          rng,
          wf.op,
        ),
    });
  }

  // Wave 4: Route Bar Model, Logic Lab, and Sentence Pattern mistakes logged in weeklyMistakeEvents
  const alreadyIncludedKeys = new Set<string>([
    ...getTrickyWords(player.wordMastery, 'math').map((r) => r.word),
    ...getTrickyWords(player.wordMastery, 'chinese').map((r) => r.word),
  ]);
  for (const extra of collectWeeklyExtraClinicEvents(player, alreadyIncludedKeys, todayKey)) {
    if (extra.kind === 'bar-model') {
      const bmKind = extra.questId as BarModelKind;
      candidates.push({
        subjectTag: 'math',
        clinicKey: extra.questId,
        isToday: extra.isToday,
        priority: 25,
        build: (seq, rng) => {
          const bq = generateBarModelQuestion(bmKind, seq, rng);
          const shuffled = shuffleWithRng(bq.choices, rng);
          return {
            id: `clinic-bm-ev-${seq}-${bq.id}`,
            subjectTag: 'math',
            sourceLabelEn: 'Clinic · Bar Model',
            sourceLabelZh: '線段圖常錯急救',
            prompt: bq.storyPrompt,
            subHint: bq.step1Question,
            barModelVisual: bq.visual,
            choices: shuffled.map((label, idx) => ({ id: `opt-${idx}`, label })),
            correctIndex: Math.max(0, shuffled.indexOf(bq.correctChoice)),
            explanation: bq.explanation,
            masteryRef: { kind: 'weekly-event', questId: extra.questId },
          };
        },
      });
    } else if (extra.kind === 'logic') {
      const modId = resolveLogicModuleIdFromKey(extra.questId);
      if (modId) {
        candidates.push({
          subjectTag: 'logic',
          clinicKey: extra.questId,
          isToday: extra.isToday,
          priority: 25,
          build: (seq, _rng, seed) => {
            const qSeed = Math.abs(((seed || 54321) * 41 + seq * 89) | 0) + 1;
            const lq = SPATIAL_ID_SET.has(modId)
              ? generateSpatialQuestion(modId as SpatialModuleId, qSeed)
              : generateLogicReasoningQuestion(modId as LogicReasoningModuleId, qSeed);
            return {
              ...logicQuestionToMixedItem(lq, true),
              id: `clinic-logic-${seq}-${lq.id}`,
              sourceLabelEn: 'Clinic · Logic & Spatial',
              sourceLabelZh: '邏輯空間常錯急救',
              masteryRef: { kind: 'weekly-event', questId: extra.questId },
            };
          },
        });
      }
    } else if (extra.kind === 'sentence-pattern') {
      const spBuilder = zhExtra.get(extra.questId);
      if (spBuilder) {
        candidates.push({
          subjectTag: 'chinese',
          clinicKey: extra.questId,
          isToday: extra.isToday,
          priority: 25,
          build: (seq, rng) => ({
            ...spBuilder(seq, 1, rng),
            masteryRef: { kind: 'weekly-event', questId: extra.questId },
          }),
        });
      }
    }
  }

  return candidates;
}

/**
 * Counts how many active mistakes / weak spots are currently waiting in the Mistake Clinic.
 */
export function countClinicPatients(player: PlayerState): number {
  return collectMistakeClinicCandidates(player).length;
}

/**
 * Summarizes active Mistake Clinic patients per subject tag and today's misses,
 * backed by the exact same candidate collector as `buildMistakeClinicSession`.
 */
export function summarizeClinicPatients(
  player: PlayerState,
  todayKey: string = getLocalDateKey(),
): ClinicPatientSummary {
  const bySubject: Record<MixedWarmupSubjectTag, number> = {
    english: 0,
    math: 0,
    chinese: 0,
    explore: 0,
    logic: 0,
  };
  const todayBySubject: Record<MixedWarmupSubjectTag, number> = {
    english: 0,
    math: 0,
    chinese: 0,
    explore: 0,
    logic: 0,
  };
  const candidates = collectMistakeClinicCandidates(player, todayKey);
  let todayTotal = 0;
  for (const c of candidates) {
    bySubject[c.subjectTag] += 1;
    if (c.isToday) {
      todayBySubject[c.subjectTag] += 1;
      todayTotal += 1;
    }
  }
  return {
    total: candidates.length,
    todayTotal,
    bySubject,
    todayBySubject,
  };
}

/**
 * Builds an 8-question interleaved Daily 5-Min Mixed Warm-Up:
 * 2 English + 2 Math + 2 Chinese + 2 Logic & Spatial (prioritizing SRS due & weak spots).
 */
export function buildDailyMixedWarmup(
  player: PlayerState,
  seed: number,
  nowIso: string = new Date().toISOString(),
  isZhLogic = true,
): MixedWarmupItem[] {
  const rng = mulberry32(seed || 12345);
  const enLookup = getEnglishLookup();
  const zhLookup = getChineseLookup();
  const mathLookup = getMathLookup();

  const enTier: DifficultyTier = player.subjectTiers?.english ?? player.activeTier ?? 2;
  const mathTier: DifficultyTier = player.subjectTiers?.math ?? player.activeTier ?? 2;
  const zhTier: DifficultyTier = player.subjectTiers?.chinese ?? player.activeTier ?? 2;

  // 1. Pick 2 English items (SRS due -> tricky -> fresh arcade)
  const enItems: MixedWarmupItem[] = [];
  const usedEn = new Set<string>();
  const enPriority = [
    ...getDueReviewItems(player.wordMastery, 'english', nowIso),
    ...getTrickyWords(player.wordMastery, 'english'),
  ];
  for (const rec of enPriority) {
    if (enItems.length >= 2) break;
    const key = rec.word.toLowerCase();
    if (usedEn.has(key)) continue;
    const hit = enLookup.get(key);
    if (!hit) continue;
    usedEn.add(key);
    enItems.push(
      buildTargetedEnglishItem(
        hit.word,
        hit.setWords,
        enItems.length + 1,
        'English · SRS Review',
        '英文 · SRS 複習',
        rng,
      ),
    );
  }
  let guard = 0;
  while (enItems.length < 2 && guard < 30) {
    guard += 1;
    const aq = buildEnglishArcadeQuestion(enTier, enItems.length + guard, rng);
    const key = aq.correctAnswer.toLowerCase();
    if (usedEn.has(key)) continue;
    usedEn.add(key);
    const hit = enLookup.get(key);
    enItems.push(
      arcadeToMixedItem(
        aq,
        'english',
        'English · Warm-Up',
        '英文 · 暖身題',
        hit ? { kind: 'word', word: hit.word.word, subjectId: 'english', tier: hit.word.tier } : undefined,
      ),
    );
  }

  // 2. Pick 2 Math items (weak math facts -> tricky math skills -> fresh dynamic math)
  const mathItems: MixedWarmupItem[] = [];
  const usedMathKeys = new Set<string>();
  const weakFacts = getWeakMathFacts(player);
  if (weakFacts.length > 0) {
    const wf = weakFacts[0];
    usedMathKeys.add(`fact:${wf.op}:${wf.a}x${wf.b}`);
    mathItems.push(
      buildMathFactItem(wf.a, wf.b, 1, 'Math · Fact Focus', '數學 · 心算加強', rng, wf.op),
    );
  }
  const mathPriority = [
    ...getDueReviewItems(player.wordMastery, 'math', nowIso),
    ...getTrickyWords(player.wordMastery, 'math'),
  ];
  for (const rec of mathPriority) {
    if (mathItems.length >= 2) break;
    const key = rec.word.toLowerCase();
    if (usedMathKeys.has(key)) continue;
    const cmUnitId = matchClockMeasureUnitFromSkillKey(rec.word);
    if (cmUnitId) {
      usedMathKeys.add(key);
      mathItems.push(
        buildClockMeasureMixedItem(
          cmUnitId,
          rec.word,
          rec.tier,
          mathItems.length + 1,
          'Math · Clock & Measure Review',
          '數學 · 時鐘度量衡複習',
          rng,
        ),
      );
      continue;
    }
    const hit = mathLookup.get(key);
    if (!hit) continue;
    usedMathKeys.add(key);
    usedMathKeys.add(hit.skill.id.toLowerCase());
    const dynamic = generateDynamicMathItem(hit.skill, rng);
    const allChoices = shuffleWithRng([dynamic.correctAnswer, ...dynamic.distractors], rng);
    const itemId = `mw-math-${mathItems.length + 1}-${dynamic.id}`;
    mathItems.push({
      id: itemId,
      subjectTag: 'math',
      sourceLabelEn: 'Math · SRS Review',
      sourceLabelZh: '數學 · SRS 複習',
      prompt: dynamic.sprintPrompt,
      subHint: `${hit.setTitle} · Grade ${dynamic.tier + 1}`,
      mathVisual: dynamic.sprintVisual,
      revealMathVisualOnFeedback: dynamic.revealVisualOnFeedback,
      choices: allChoices.map((label, idx) => ({ id: `${itemId}-opt-${idx}`, label })),
      correctIndex: allChoices.indexOf(dynamic.correctAnswer),
      explanation: dynamic.explanation,
      masteryRef: { kind: 'word', word: hit.skill.skillLabel, subjectId: 'math', tier: hit.skill.tier },
    });
  }
  const preferredMathPool = BUILTIN_MATH_SETS.filter((s) => Math.abs(s.tier - mathTier) <= 1).flatMap(
    (s) => s.items.map((skill) => ({ skill, setTitle: s.title })),
  );
  const allMathPool = BUILTIN_MATH_SETS.flatMap((s) =>
    s.items.map((skill) => ({ skill, setTitle: s.title })),
  );
  const shuffledMathPool = shuffleWithRng(
    preferredMathPool.length >= 4 ? preferredMathPool : allMathPool,
    rng,
  );
  for (const entry of shuffledMathPool) {
    if (mathItems.length >= 2) break;
    const idKey = entry.skill.id.toLowerCase();
    const labelKey = entry.skill.skillLabel.toLowerCase();
    if (usedMathKeys.has(idKey) || usedMathKeys.has(labelKey)) continue;
    usedMathKeys.add(idKey);
    usedMathKeys.add(labelKey);
    const dynamic = generateDynamicMathItem(entry.skill, rng);
    const allChoices = shuffleWithRng([dynamic.correctAnswer, ...dynamic.distractors], rng);
    const itemId = `mw-math-${mathItems.length + 1}-${dynamic.id}`;
    mathItems.push({
      id: itemId,
      subjectTag: 'math',
      sourceLabelEn: 'Math · Warm-Up',
      sourceLabelZh: '數學 · 暖身題',
      prompt: dynamic.sprintPrompt,
      subHint: `${entry.setTitle} · Grade ${dynamic.tier + 1}`,
      mathVisual: dynamic.sprintVisual,
      revealMathVisualOnFeedback: dynamic.revealVisualOnFeedback,
      choices: allChoices.map((label, idx) => ({ id: `${itemId}-opt-${idx}`, label })),
      correctIndex: allChoices.indexOf(dynamic.correctAnswer),
      explanation: dynamic.explanation,
      masteryRef: {
        kind: 'word',
        word: entry.skill.skillLabel,
        subjectId: 'math',
        tier: entry.skill.tier,
      },
    });
  }
  let mathFallbackGuard = 0;
  while (mathItems.length < 2 && mathFallbackGuard < 10) {
    mathFallbackGuard += 1;
    const aq = buildMathArcadeQuestion(mathTier, mathItems.length + mathFallbackGuard, rng);
    mathItems.push(arcadeToMixedItem(aq, 'math', 'Math · Warm-Up', '數學 · 暖身題'));
  }

  // 3. Pick 2 Chinese items (SRS due -> tricky -> fresh arcade)
  const zhItems: MixedWarmupItem[] = [];
  const usedZh = new Set<string>();
  const zhPriority = [
    ...getDueReviewItems(player.wordMastery, 'chinese', nowIso),
    ...getTrickyWords(player.wordMastery, 'chinese'),
  ];
  for (const rec of zhPriority) {
    if (zhItems.length >= 2) break;
    if (usedZh.has(rec.word)) continue;
    const hit = zhLookup.get(rec.word);
    if (!hit) continue;
    usedZh.add(rec.word);
    zhItems.push(
      buildTargetedChineseItem(
        hit.word,
        hit.setWords,
        zhItems.length + 1,
        'Chinese · SRS Review',
        '中文 · SRS 複習',
        rng,
      ),
    );
  }
  guard = 0;
  while (zhItems.length < 2 && guard < 30) {
    guard += 1;
    const aq = buildChineseArcadeQuestion(zhTier, zhItems.length + guard, rng);
    if (usedZh.has(aq.correctAnswer)) continue;
    usedZh.add(aq.correctAnswer);
    const hit = zhLookup.get(aq.correctAnswer);
    zhItems.push(
      arcadeToMixedItem(
        aq,
        'chinese',
        'Chinese · Warm-Up',
        '中文 · 暖身題',
        hit ? { kind: 'word', word: hit.word.word, subjectId: 'chinese', tier: hit.word.tier } : undefined,
      ),
    );
  }

  // 4. Pick 2 Logic & Spatial items (1 Spatial + 1 Logic Reasoning)
  const spatialMod = SPATIAL_MODULES[Math.floor(rng() * SPATIAL_MODULES.length)].id as SpatialModuleId;
  const logicMod =
    LOGIC_REASONING_MODULES[Math.floor(rng() * LOGIC_REASONING_MODULES.length)]
      .id as LogicReasoningModuleId;
  const lq1 = generateSpatialQuestion(spatialMod, Math.abs((seed * 31 + 17) | 0) + 1);
  const lq2 = generateLogicReasoningQuestion(logicMod, Math.abs((seed * 73 + 29) | 0) + 1);
  const logicItems: MixedWarmupItem[] = [
    logicQuestionToMixedItem(lq1, isZhLogic),
    logicQuestionToMixedItem(lq2, isZhLogic),
  ];

  // Interleave cleanly: EN -> Math -> ZH -> Logic -> EN -> Math -> ZH -> Logic
  return [
    enItems[0],
    mathItems[0],
    zhItems[0],
    logicItems[0],
    enItems[1],
    mathItems[1],
    zhItems[1],
    logicItems[1],
  ].filter(Boolean);
}

/**
 * Builds up to `maxItems` (default 6) Mistake Clinic healing questions drawn exclusively
 * from the student's active tricky EN/ZH/Math words and red/needs-focus 2–12 math facts.
 * Returns an empty array when the student has zero active mistakes!
 */
function matchesClinicKey(candidateKey: string, targetKey: string): boolean {
  const cLower = candidateKey.trim().toLowerCase();
  const tLower = targetKey.trim().toLowerCase();
  if (!cLower || !tLower) return false;
  if (cLower === tLower) return true;
  // Support Explore unit-level pinning (e.g. `explore:sci-g4-1` matches `explore:sci-g4-1:q2`)
  if (tLower.startsWith('explore:') && cLower.startsWith(`${tLower}:`)) return true;
  // Support Logic module prefix tolerance (`logic-pattern-matrix` vs `pattern-matrix`)
  const cMod = resolveLogicModuleIdFromKey(cLower);
  const tMod = resolveLogicModuleIdFromKey(tLower);
  if (cMod && tMod && cMod === tMod) return true;
  return false;
}

/**
 * Builds up to `maxItems` (default 6) Mistake Clinic healing questions drawn exclusively
 * from the student's active tricky EN/ZH/Math/Explore/Logic mistakes and red 2–12 math facts.
 * Supports subject filtering, today-only filtering, pinning a target weak spot as Q1, and
 * retesting an exact subset of missed keys from the prior clinic round.
 */
export function buildMistakeClinicSession(
  player: PlayerState,
  seed: number,
  maxItems = 6,
  options?: MistakeClinicOptions,
): MixedWarmupItem[] {
  const rng = mulberry32(seed || 54321);
  const todayKey = options?.todayKey ?? getLocalDateKey();
  const subjectFilter = options?.subjectFilter ?? 'all';
  const todayOnly = Boolean(options?.todayOnly);
  const prioritizeKey = options?.prioritizeKey?.trim() || undefined;
  const onlyKeys =
    options?.onlyKeys && options.onlyKeys.length > 0 ? options.onlyKeys : undefined;

  let candidates = collectMistakeClinicCandidates(player, todayKey);

  if (onlyKeys) {
    candidates = candidates.filter((c) => onlyKeys.some((k) => matchesClinicKey(c.clinicKey, k)));
  } else {
    if (subjectFilter !== 'all') {
      candidates = candidates.filter((c) => c.subjectTag === subjectFilter);
    }
    if (todayOnly) {
      candidates = candidates.filter((c) => c.isToday);
    }
  }

  if (candidates.length === 0) return [];

  const ranked = candidates.map((c) => ({
    ...c,
    effectivePriority:
      prioritizeKey && matchesClinicKey(c.clinicKey, prioritizeKey)
        ? c.priority + 100_000
        : c.priority,
  }));
  ranked.sort((a, b) => b.effectivePriority - a.effectivePriority);

  const cmUsedIds = new Set<string>();
  const safeMax = Math.max(1, Math.floor(maxItems));
  return ranked.slice(0, safeMax).map((c, idx) => {
    const built = c.build(idx + 1, rng, seed, cmUsedIds);
    return {
      ...built,
      clinicKey: c.clinicKey,
    };
  });
}
