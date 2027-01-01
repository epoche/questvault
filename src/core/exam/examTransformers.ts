import { EXTERNAL_SUBJECT_META } from '../externalCourses';
import type {
  DifficultyTier,
  ExternalCourseLesson,
  ExternalCourseTrack,
  ExternalCustomFlashcard,
} from '../types';
import { stripHanziSpoilerHint } from '../../subjects/chinese/confusableDistractors';
import { BUILTIN_RADICAL_FAMILIES } from '../../subjects/chinese/radicalFamilies';
import type { RadicalCharItem, RadicalFamily } from '../../subjects/chinese/radicalTypes';
import type { ChineseTargetWord } from '../../subjects/chinese/types';
import { BUILTIN_CHINESE_SETS } from '../../subjects/chinese/wordSets';
import { ENGLISH_ROOT_FAMILIES } from '../../subjects/english/rootFamilies';
import type { EnglishRootFamily, EnglishRootItem } from '../../subjects/english/rootsGrammarTypes';
import { ENGLISH_SPELLING_SETS, getSpellingItemLookup } from '../../subjects/english/spellingSets';
import type { SpellingItem } from '../../subjects/english/spellingTypes';
import { getSpellingZhMeaning } from '../../subjects/english/spellingZhMeanings';
import type { TargetWord } from '../../subjects/english/types';
import { BUILTIN_WORD_SETS } from '../../subjects/english/wordSets';
import { generateLogicReasoningQuestion } from '../../subjects/logic/logicReasoningEngine';
import {
  LOGIC_REASONING_MODULES,
  SPATIAL_MODULES,
  type LogicModuleId,
  type LogicReasoningModuleId,
  type SpatialModuleId,
} from '../../subjects/logic/logicTypes';
import { generateSpatialQuestion } from '../../subjects/logic/spatialEngine';
import {
  BAR_MODEL_UNITS,
  generateBarModelQuestion,
  type BarModelKind,
} from '../../subjects/math/barModelEngine';
import {
  generateClockMeasureQuestion,
  type ClockMeasureUnitId,
} from '../../subjects/math/clockMeasureEngine';
import { generateDynamicMathItem } from '../../subjects/math/mathGenerator';
import { BUILTIN_MATH_SETS } from '../../subjects/math/questSets';
import type { MathSkillItem } from '../../subjects/math/types';
import type {
  CustomExamQuestion,
  ExamChoice,
  ExamMode,
  ExamQuestion,
  ExamQuestionSourceReason,
  HeldOutExamQuestionSeed,
} from './examTypes';
import { computeExamFingerprint } from './weeklyExamLedger';

export function mulberry32(seed: number): () => number {
  let a = (seed >>> 0) || 1234567;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const SPATIAL_ID_SET = new Set<string>(SPATIAL_MODULES.map((m) => m.id));
const REASONING_ID_SET = new Set<string>(LOGIC_REASONING_MODULES.map((m) => m.id));

let _allEnWords: TargetWord[] | null = null;
function getAllEnWords(): TargetWord[] {
  if (!_allEnWords) _allEnWords = BUILTIN_WORD_SETS.flatMap((s) => s.words);
  return _allEnWords;
}

let _allZhWords: ChineseTargetWord[] | null = null;
function getAllZhWords(): ChineseTargetWord[] {
  if (!_allZhWords) _allZhWords = BUILTIN_CHINESE_SETS.flatMap((s) => s.words);
  return _allZhWords;
}

/**
 * Converts a Held-Out Exam Bank seed into a live ExamQuestion with shuffled choices and
 * mode-appropriate scaffolding (hints stripped in Official Exam mode).
 */
export function buildHeldOutExamQuestion(
  seedItem: HeldOutExamQuestionSeed,
  seq: number,
  mode: ExamMode,
  sourceReason: ExamQuestionSourceReason,
  sourceBadgeZh: string,
  rng: () => number,
  externalLessonRef?: ExamQuestion['externalLessonRef'],
): ExamQuestion {
  const perm = shuffleWithRng([0, 1, 2, 3], rng);
  const choices: ExamChoice[] = perm.map((origIdx, i) => ({
    id: `ho-${seedItem.id}-${seq}-opt-${i}`,
    label: seedItem.choices[origIdx],
    ...(seedItem.choiceZhuyin ? { zhuyin: seedItem.choiceZhuyin[origIdx] } : {}),
  }));
  const correctIndex = perm.indexOf(seedItem.correctIndex);

  return {
    id: `exam-ho-${seedItem.id}-${seq}`,
    fingerprint: computeExamFingerprint(seedItem.unitId, seedItem.prompt),
    subjectTag: seedItem.subjectTag,
    format: 'mcq',
    tier: seedItem.tier,
    sourceReason,
    sourceBadgeZh,
    sourceQuestId: seedItem.unitId,
    ...(externalLessonRef ? { externalLessonRef } : {}),
    ...(seedItem.passageTitle ? { passageTitle: seedItem.passageTitle } : {}),
    ...(seedItem.passageText ? { passageText: seedItem.passageText } : {}),
    prompt: seedItem.prompt,
    ...(seedItem.promptZhuyin ? { promptZhuyin: seedItem.promptZhuyin } : {}),
    ...(mode === 'review' && seedItem.reviewHint ? { reviewHint: seedItem.reviewHint } : {}),
    ...(seedItem.speakText ? { speakText: seedItem.speakText } : {}),
    ...(seedItem.speakLang ? { speakLang: seedItem.speakLang } : {}),
    ...(seedItem.hideChoiceZhuyin ? { hideChoiceZhuyin: true } : {}),
    ...(seedItem.exploreVisual ? { exploreVisual: seedItem.exploreVisual } : {}),
    choices,
    correctIndex: correctIndex >= 0 ? correctIndex : 0,
    explanation: seedItem.explanation,
    ...(seedItem.explanationZhuyin ? { explanationZhuyin: seedItem.explanationZhuyin } : {}),
  };
}

/**
 * Dynamic Math generator: produces brand-new numbers on every exam seed, elevates Official Exam
 * questions to contextual word problems (`wordProblemPrompt`), and retries against `excludeFingerprints`.
 */
export function buildDynamicMathExamQuestion(
  skill: MathSkillItem,
  setId: string,
  setTitle: string,
  seq: number,
  mode: ExamMode,
  sourceReason: ExamQuestionSourceReason,
  sourceBadgeZh: string,
  rng: () => number,
  excludeFingerprints: ReadonlySet<string>,
  externalLessonRef?: ExamQuestion['externalLessonRef'],
): ExamQuestion {
  let chosen = generateDynamicMathItem(skill, rng);
  const useWordProblem = mode === 'official' && Boolean(chosen.wordProblemPrompt);
  let prompt = useWordProblem ? chosen.wordProblemPrompt : chosen.sprintPrompt;
  let fp = computeExamFingerprint(skill.skillLabel, prompt);

  for (let retry = 0; retry < 6 && excludeFingerprints.has(fp); retry += 1) {
    chosen = generateDynamicMathItem(skill, rng);
    prompt = useWordProblem ? chosen.wordProblemPrompt : chosen.sprintPrompt;
    fp = computeExamFingerprint(skill.skillLabel, prompt);
  }

  const answer = useWordProblem ? chosen.wordProblemAnswer : chosen.correctAnswer;
  const rawDistractors = useWordProblem ? chosen.wordProblemDistractors : chosen.distractors;
  const uniqueChoices = Array.from(new Set([answer, ...rawDistractors])).slice(0, 4);
  const shuffled = shuffleWithRng(uniqueChoices, rng);

  return {
    id: `exam-math-${setId}-${seq}-${fp}`,
    fingerprint: fp,
    subjectTag: 'math',
    format: 'mcq',
    tier: chosen.tier,
    sourceReason,
    sourceBadgeZh,
    sourceQuestId: setId,
    ...(externalLessonRef ? { externalLessonRef } : {}),
    prompt,
    ...(mode === 'review' ? { reviewHint: `${setTitle} · ${chosen.conceptFormula}` } : {}),
    mathVisual: useWordProblem ? chosen.wordProblemVisual : chosen.sprintVisual,
    revealMathVisualOnFeedback: useWordProblem ? false : chosen.revealVisualOnFeedback,
    choices: shuffled.map((label, i) => ({ id: `m-${seq}-opt-${i}`, label })),
    correctIndex: Math.max(0, shuffled.indexOf(answer)),
    explanation: useWordProblem
      ? chosen.wordProblemStepHint || chosen.conceptFormula
      : chosen.explanation,
    masteryRef: {
      kind: 'word',
      word: skill.skillLabel,
      subjectId: 'math',
      tier: skill.tier,
    },
  };
}

export function buildClockMeasureExamQuestion(
  unitId: ClockMeasureUnitId,
  tier: DifficultyTier,
  seq: number,
  mode: ExamMode,
  sourceReason: ExamQuestionSourceReason,
  sourceBadgeZh: string,
  rng: () => number,
  excludeFingerprints: ReadonlySet<string>,
  externalLessonRef?: ExamQuestion['externalLessonRef'],
): ExamQuestion {
  let q = generateClockMeasureQuestion(unitId, seq, rng, { allowInteractive: false });
  let fp = computeExamFingerprint(unitId, q.prompt);
  for (let retry = 0; retry < 6 && excludeFingerprints.has(fp); retry += 1) {
    q = generateClockMeasureQuestion(unitId, seq + retry * 13, rng, { allowInteractive: false });
    fp = computeExamFingerprint(unitId, q.prompt);
  }
  const shuffled = shuffleWithRng(q.choices, rng);
  return {
    id: `exam-cm-${unitId}-${seq}-${fp}`,
    fingerprint: fp,
    subjectTag: 'math',
    format: 'mcq',
    tier,
    sourceReason,
    sourceBadgeZh,
    sourceQuestId: unitId,
    ...(externalLessonRef ? { externalLessonRef } : {}),
    prompt: q.prompt,
    ...(mode === 'review' ? { reviewHint: `時鐘與度量衡：${q.skillKey}` } : {}),
    clockMeasureVisual: q.visual,
    choices: shuffled.map((label, i) => ({ id: `cm-${seq}-opt-${i}`, label })),
    correctIndex: Math.max(0, shuffled.indexOf(q.correctChoice)),
    explanation: q.explanation,
    masteryRef: { kind: 'word', word: q.skillKey, subjectId: 'math', tier },
  };
}

export function buildBarModelExamQuestion(
  modelId: BarModelKind,
  seq: number,
  mode: ExamMode,
  sourceReason: ExamQuestionSourceReason,
  sourceBadgeZh: string,
  rng: () => number,
  excludeFingerprints: ReadonlySet<string>,
  externalLessonRef?: ExamQuestion['externalLessonRef'],
): ExamQuestion {
  const unitMeta = BAR_MODEL_UNITS.find((u) => u.id === modelId);
  let q = generateBarModelQuestion(modelId, seq, rng);
  let fp = computeExamFingerprint(modelId, q.storyPrompt);
  for (let retry = 0; retry < 6 && excludeFingerprints.has(fp); retry += 1) {
    q = generateBarModelQuestion(modelId, seq + retry * 11, rng);
    fp = computeExamFingerprint(modelId, q.storyPrompt);
  }
  const shuffled = shuffleWithRng(q.choices, rng);
  return {
    id: `exam-bm-${modelId}-${seq}-${fp}`,
    fingerprint: fp,
    subjectTag: 'math',
    format: 'mcq',
    tier: unitMeta?.tier ?? q.tier,
    sourceReason,
    sourceBadgeZh,
    sourceQuestId: modelId,
    ...(externalLessonRef ? { externalLessonRef } : {}),
    prompt: q.storyPrompt,
    ...(mode === 'review' ? { reviewHint: `${q.step1Question}` } : {}),
    barModelVisual: q.visual,
    choices: shuffled.map((label, i) => ({ id: `bm-${seq}-opt-${i}`, label })),
    correctIndex: Math.max(0, shuffled.indexOf(q.correctChoice)),
    explanation: q.explanation,
  };
}

export function buildMathFactExamQuestion(
  a: number,
  b: number,
  seq: number,
  mode: ExamMode,
  sourceReason: ExamQuestionSourceReason,
  sourceBadgeZh: string,
  rng: () => number,
): ExamQuestion {
  const product = a * b;
  // In Official Exam mode, test inverse missing-factor reasoning (`a × ? = product` or `product ÷ a = ?`)
  const isInverse = mode === 'official';
  const answer = isInverse ? b : product;
  const prompt = isInverse ? `${a} × ___ = ${product}（填入正確數字）` : `${a} × ${b} = ?`;

  const candidateOffsets = isInverse
    ? [b + 1, b - 1, b + 2, b - 2, a, b + 3]
    : [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, product + 2, product + 10];
  const distractors: number[] = [];
  for (const c of shuffleWithRng(candidateOffsets, rng)) {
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
  const fp = computeExamFingerprint(`fact-${a}x${b}-${mode}`, prompt);
  return {
    id: `exam-fact-${seq}-${a}x${b}-${fp}`,
    fingerprint: fp,
    subjectTag: 'math',
    format: 'mcq',
    tier: 2,
    sourceReason,
    sourceBadgeZh,
    sourceQuestId: 'math-fact-fluency',
    prompt,
    ...(mode === 'review' ? { reviewHint: `想想看：${a} 的乘法表（${a} × ${b}）` } : {}),
    choices: all.map((v, i) => ({ id: `fact-${seq}-opt-${i}`, label: String(v) })),
    correctIndex: all.indexOf(answer),
    explanation: `${a} × ${b} = ${product}，所以 ${product} ÷ ${a} = ${b}！`,
    masteryRef: { kind: 'math-fact', a, b },
  };
}

export function buildLogicExamQuestion(
  moduleId: LogicModuleId,
  seq: number,
  mode: ExamMode,
  sourceReason: ExamQuestionSourceReason,
  sourceBadgeZh: string,
  seed: number,
  isZhPreferred: boolean,
): ExamQuestion {
  const qSeed = Math.abs((seed * 37 + seq * 97 + (mode === 'official' ? 7919 : 313)) | 0) + 1;
  const lq = SPATIAL_ID_SET.has(moduleId)
    ? generateSpatialQuestion(moduleId as SpatialModuleId, qSeed)
    : generateLogicReasoningQuestion(
        (REASONING_ID_SET.has(moduleId) ? moduleId : 'logic-sequence') as LogicReasoningModuleId,
        qSeed,
      );
  const prompt = isZhPreferred ? lq.promptZh : lq.promptEn;
  const fp = computeExamFingerprint(moduleId, `${lq.id}-${prompt}`);
  return {
    id: `exam-logic-${moduleId}-${seq}-${fp}`,
    fingerprint: fp,
    subjectTag: 'logic',
    format: 'mcq',
    tier: 3,
    sourceReason,
    sourceBadgeZh,
    sourceQuestId: `logic-${moduleId}`,
    prompt,
    ...(mode === 'review'
      ? { reviewHint: isZhPreferred ? '仔細觀察圖形或數列的變化規律！' : 'Look carefully at the pattern step by step!' }
      : {}),
    logicVisual: lq.promptVisual,
    logicFeedbackVisual: lq.feedbackVisual,
    choices: lq.choices.map((c, idx) => ({
      id: `lg-${seq}-opt-${idx}`,
      label: (isZhPreferred ? c.labelZh : c.labelEn) ?? '',
      logicVisual: c.visual,
    })),
    correctIndex: lq.correctIndex,
    explanation: isZhPreferred ? lq.explanationZh : lq.explanationEn,
  };
}

/**
 * Cross-dimension isomorphic English Vocab transformer:
 * - Pool A (Review): context cloze WITH plainBridge scaffolding hint.
 * - Pool B (Official Exam): either Upgrade-phrase replacement OR pure definition-to-word match
 *   (ZERO plainBridge hint, same partOfSpeech high-confusion distractors).
 */
export function buildEnglishVocabExamQuestion(
  target: TargetWord,
  setId: string,
  setWords: readonly TargetWord[],
  seq: number,
  mode: ExamMode,
  sourceReason: ExamQuestionSourceReason,
  sourceBadgeZh: string,
  rng: () => number,
): ExamQuestion {
  const allWords = getAllEnWords();
  const picked: string[] = [];
  const tryPush = (pool: readonly TargetWord[]) => {
    for (const w of shuffleWithRng(pool, rng)) {
      if (picked.length >= 3) break;
      if (w.word.toLowerCase() === target.word.toLowerCase()) continue;
      if (picked.some((p) => p.toLowerCase() === w.word.toLowerCase())) continue;
      picked.push(w.word);
    }
  };
  if (target.partOfSpeech !== 'word') {
    tryPush(setWords.filter((w) => w.partOfSpeech === target.partOfSpeech));
    tryPush(
      allWords.filter(
        (w) => w.partOfSpeech === target.partOfSpeech && Math.abs(w.tier - target.tier) <= 1,
      ),
    );
    tryPush(allWords.filter((w) => w.partOfSpeech === target.partOfSpeech));
  } else {
    tryPush(setWords);
  }
  if (picked.length < 3) tryPush(allWords);

  const shuffled = shuffleWithRng([target.word, ...picked.slice(0, 3)], rng);
  const correctIndex = shuffled.indexOf(target.word);

  let prompt: string;
  let speakText: string;
  if (mode === 'official') {
    if (target.upgradeBefore && target.upgradePlainSpan && target.upgradeAfter) {
      prompt = `Upgrade the quoted phrase with the sharpest word: "${target.upgradeBefore}[${target.upgradePlainSpan}]${target.upgradeAfter}"`;
      speakText = `${target.upgradeBefore} ${target.upgradePlainSpan} ${target.upgradeAfter}`;
    } else {
      prompt = `Which word best matches this definition? "${target.definition}"`;
      speakText = target.definition;
    }
  } else {
    prompt = target.sprintSentence ?? target.contextSentence;
    speakText = prompt.replace(/___/g, 'blank');
  }

  const fp = computeExamFingerprint(`en-vocab-${target.word}-${mode}`, prompt);
  return {
    id: `exam-en-${seq}-${target.word}-${fp}`,
    fingerprint: fp,
    subjectTag: 'english',
    format: 'mcq',
    tier: target.tier,
    sourceReason,
    sourceBadgeZh,
    sourceQuestId: setId,
    prompt,
    ...(mode === 'review' ? { reviewHint: `Hint: ${target.plainBridge}` } : {}),
    speakText,
    speakLang: 'en-US',
    choices: shuffled.map((label, i) => ({ id: `en-${seq}-opt-${i}`, label })),
    correctIndex: Math.max(0, correctIndex),
    explanation: `"${target.word}" means ${target.plainBridge} (${target.definition}).`,
    masteryRef: { kind: 'word', word: target.word, subjectId: 'english', tier: target.tier },
  };
}

/**
 * Cross-dimension Spelling Bee transformer:
 * Produces an audio dictation + masked-sentence `spelling-input` question.
 * In Official Exam mode, strips Zhuyin/syllable hints to truly verify spelling mastery
 * (especially for `self-known` spot-checks!).
 */
let _spellingSetByWord: Map<string, { id: string; tier: DifficultyTier }> | null = null;
function getSpellingSetMetaByWord(wordLower: string): { id: string; tier: DifficultyTier } | undefined {
  if (!_spellingSetByWord) {
    _spellingSetByWord = new Map();
    for (const set of ENGLISH_SPELLING_SETS) {
      for (const it of set.items) {
        _spellingSetByWord.set(it.word.toLowerCase(), { id: set.id, tier: set.tier });
      }
    }
  }
  return _spellingSetByWord.get(wordLower);
}

export function buildSpellingExamQuestion(
  wordKey: string,
  seq: number,
  mode: ExamMode,
  sourceReason: ExamQuestionSourceReason,
  sourceBadgeZh: string,
): ExamQuestion | null {
  const lookup = getSpellingItemLookup();
  const normalizedKey = wordKey.trim().toLowerCase();
  const item: SpellingItem | undefined = lookup.get(normalizedKey);
  if (!item) return null;
  const setMeta = getSpellingSetMetaByWord(normalizedKey);
  const zhMeaning = getSpellingZhMeaning(item.word);
  const escapedWord = item.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const maskedSentence = item.contextSentence.replace(new RegExp(`\\b${escapedWord}\\b`, 'gi'), '___');
  const prompt =
    mode === 'official'
      ? `聽音拼字：${item.definition}\n例句：${maskedSentence}`
      : `考前拼字複習：${item.definition}${zhMeaning ? `（${zhMeaning}）` : ''}\n例句：${maskedSentence}`;
  const fp = computeExamFingerprint(`spelling-${item.word}-${mode}`, prompt);
  return {
    id: `exam-spell-${seq}-${item.word}-${fp}`,
    fingerprint: fp,
    subjectTag: 'spelling',
    format: 'spelling-input',
    tier: setMeta?.tier ?? 3,
    sourceReason,
    sourceBadgeZh,
    ...(setMeta ? { sourceQuestId: setMeta.id } : {}),
    prompt,
    ...(mode === 'review'
      ? {
          reviewHint: [
            item.syllables ? `音節提示：${item.syllables}` : '',
            item.memoryTip ? `記憶技巧：${item.memoryTip}` : '',
            zhMeaning ? `中文意思：${zhMeaning}` : '',
          ]
            .filter(Boolean)
            .join(' · '),
        }
      : {}),
    speakText: item.word,
    speakLang: 'en-US',
    expectedSpelling: item.word.toLowerCase(),
    explanation: `正確拼法：${item.word}（${item.definition}${zhMeaning ? ` · ${zhMeaning}` : ''}）`,
    masteryRef: { kind: 'spelling', word: item.word.toLowerCase() },
  };
}

/**
 * Cross-dimension Chinese Vocab transformer:
 * - Pool A (Review): context cloze WITH English/plain bridge hint.
 * - Pool B (Official Exam): either Upgrade-phrase replacement OR pure meaning-to-word Hanzi
 *   discrimination (`hideChoiceZhuyin: true`, zero English bridge hint!).
 */
export function buildChineseVocabExamQuestion(
  target: ChineseTargetWord,
  setId: string,
  setWords: readonly ChineseTargetWord[],
  seq: number,
  mode: ExamMode,
  sourceReason: ExamQuestionSourceReason,
  sourceBadgeZh: string,
  rng: () => number,
): ExamQuestion {
  const allWords = getAllZhWords();
  const picked: { label: string; zhuyin: string }[] = [];
  const tryPush = (pool: readonly ChineseTargetWord[]) => {
    for (const w of shuffleWithRng(pool, rng)) {
      if (picked.length >= 3) break;
      if (w.word === target.word) continue;
      if (picked.some((p) => p.label === w.word)) continue;
      picked.push({ label: w.word, zhuyin: w.zhuyin });
    }
  };
  if (target.partOfSpeech !== 'word') {
    tryPush(setWords.filter((w) => w.partOfSpeech === target.partOfSpeech));
    tryPush(
      allWords.filter(
        (w) => w.partOfSpeech === target.partOfSpeech && Math.abs(w.tier - target.tier) <= 1,
      ),
    );
    tryPush(allWords.filter((w) => w.partOfSpeech === target.partOfSpeech));
  } else {
    tryPush(setWords);
  }
  if (picked.length < 3) tryPush(allWords);

  const allChoices = shuffleWithRng(
    [{ label: target.word, zhuyin: target.zhuyin }, ...picked.slice(0, 3)],
    rng,
  );
  const correctIndex = allChoices.findIndex((c) => c.label === target.word);
  const safeBridge = stripHanziSpoilerHint(target.plainBridge, target.word);

  let prompt: string;
  let speakText: string;
  if (mode === 'official') {
    if (target.upgradeBefore && target.upgradePlainSpan && target.upgradeAfter) {
      prompt = `請將句中「${target.upgradePlainSpan}」換成最精準的詞彙：${target.upgradeBefore}【${target.upgradePlainSpan}】${target.upgradeAfter}`;
      speakText = `${target.upgradeBefore}${target.upgradePlainSpan}${target.upgradeAfter}`;
    } else if (safeBridge) {
      prompt = `下列哪一個詞彙的意思最符合「${safeBridge}」？`;
      speakText = safeBridge;
    } else {
      prompt = target.contextSentence.replace(target.word, '___');
      speakText = prompt.replace(/___/g, '什麼');
    }
  } else {
    prompt = target.sprintSentence;
    speakText = target.sprintSentence.replace(/___/g, '什麼');
  }

  const fp = computeExamFingerprint(`zh-vocab-${target.word}-${mode}`, prompt);
  return {
    id: `exam-zh-${seq}-${target.word}-${fp}`,
    fingerprint: fp,
    subjectTag: 'chinese',
    format: 'mcq',
    tier: target.tier,
    sourceReason,
    sourceBadgeZh,
    sourceQuestId: setId,
    prompt,
    ...(mode === 'review'
      ? { reviewHint: safeBridge ? `${target.englishBridge} · ${safeBridge}` : target.englishBridge }
      : {}),
    speakText,
    speakLang: 'zh-TW',
    hideChoiceZhuyin: mode === 'official',
    choices: allChoices.map((c, i) => ({
      id: `zh-${seq}-opt-${i}`,
      label: c.label,
      zhuyin: c.zhuyin,
    })),
    correctIndex: Math.max(0, correctIndex),
    explanation: `「${target.word}」＝ ${target.plainBridge}（${target.englishBridge}）`,
    masteryRef: { kind: 'word', word: target.word, subjectId: 'chinese', tier: target.tier },
  };
}

export function buildEnglishRootExamQuestion(
  family: EnglishRootFamily,
  item: EnglishRootItem,
  seq: number,
  mode: ExamMode,
  sourceReason: ExamQuestionSourceReason,
  sourceBadgeZh: string,
  rng: () => number,
): ExamQuestion {
  const sameFamilyCandidates = shuffleWithRng(family.items, rng);
  const crossFamilyCandidates = shuffleWithRng(
    ENGLISH_ROOT_FAMILIES.filter((f) => f.id !== family.id).flatMap((f) => f.items),
    rng,
  );
  const distractors: string[] = [];
  for (const cand of [...sameFamilyCandidates, ...crossFamilyCandidates]) {
    if (distractors.length >= 3) break;
    if (cand.word.toLowerCase() === item.word.toLowerCase()) continue;
    if (distractors.includes(cand.word)) continue;
    distractors.push(cand.word);
  }
  const choices = shuffleWithRng([item.word, ...distractors], rng);
  const prompt =
    mode === 'official'
      ? `Using the ${family.kind} "${family.morpheme}" (${family.morphemeMeaning}), which word means "${item.meaning}"?`
      : item.sprintSentence;
  const fp = computeExamFingerprint(`en-root-${item.word}-${mode}`, prompt);
  return {
    id: `exam-enroot-${seq}-${item.word}-${fp}`,
    fingerprint: fp,
    subjectTag: 'english',
    format: 'mcq',
    tier: family.tier,
    sourceReason,
    sourceBadgeZh,
    sourceQuestId: family.id,
    prompt,
    ...(mode === 'review' ? { reviewHint: `Word math: ${item.formula}` } : {}),
    speakText: prompt.replace(/___/g, 'blank'),
    speakLang: 'en-US',
    choices: choices.map((label, i) => ({ id: `er-${seq}-opt-${i}`, label })),
    correctIndex: Math.max(0, choices.indexOf(item.word)),
    explanation: `${item.word} (${item.formula}) means ${item.meaning}.`,
    masteryRef: { kind: 'word', word: item.word, subjectId: 'english', tier: family.tier },
  };
}

export function buildChineseRadicalExamQuestion(
  family: RadicalFamily,
  item: RadicalCharItem,
  seq: number,
  mode: ExamMode,
  sourceReason: ExamQuestionSourceReason,
  sourceBadgeZh: string,
  rng: () => number,
): ExamQuestion {
  const sameFamilyCandidates = shuffleWithRng(family.items, rng);
  const crossFamilyCandidates = shuffleWithRng(
    BUILTIN_RADICAL_FAMILIES.filter((f) => f.id !== family.id).flatMap((f) => f.items),
    rng,
  );
  const distractors: { char: string; zhuyin: string }[] = [];
  for (const cand of [...sameFamilyCandidates, ...crossFamilyCandidates]) {
    if (distractors.length >= 3) break;
    if (cand.char === item.char || distractors.some((d) => d.char === cand.char)) continue;
    distractors.push({ char: cand.char, zhuyin: cand.zhuyin });
  }
  const allChoices = shuffleWithRng(
    [{ char: item.char, zhuyin: item.zhuyin }, ...distractors],
    rng,
  );
  const maskedSampleWord = item.sampleWord.split(item.char).join('□');
  const prompt =
    mode === 'official'
      ? `請依部首線索選出正確的字：「${item.radicalName}（${item.radicalMeaning}）」配上「${item.component}」，常見詞「${maskedSampleWord}」的空格是哪一個字？`
      : item.blankSentence;
  const fp = computeExamFingerprint(`zh-rad-${item.char}-${mode}`, prompt);
  return {
    id: `exam-zhrad-${seq}-${item.char}-${fp}`,
    fingerprint: fp,
    subjectTag: 'chinese',
    format: 'mcq',
    tier: family.tier,
    sourceReason,
    sourceBadgeZh,
    sourceQuestId: family.id,
    prompt,
    ...(mode === 'review' ? { reviewHint: `${item.memoryTip}（${item.englishMeaning}）` } : {}),
    speakText:
      mode === 'official'
        ? prompt.replace(/□/g, '什麼')
        : item.blankSentence.replace(/___/g, '什麼'),
    speakLang: 'zh-TW',
    hideChoiceZhuyin: mode === 'official',
    choices: allChoices.map((c, i) => ({
      id: `zr-${seq}-opt-${i}`,
      label: c.char,
      zhuyin: c.zhuyin,
    })),
    correctIndex: Math.max(0, allChoices.findIndex((c) => c.char === item.char)),
    explanation: `「${item.char}」（${item.zhuyin}）＝ ${item.radicalName}＋${item.component}，詞彙：${item.sampleWord}（${item.memoryTip}）。`,
    masteryRef: { kind: 'word', word: item.char, subjectId: 'chinese', tier: family.tier },
  };
}

/**
 * Tier-2 OneStudy+ Flashcard-to-MCQ Auto-Converter:
 * Converts parent-entered or starter Q=A / vocab flashcards into unambiguous 4-choice questions:
 * - For `isVocab` cards matching built-in Chinese/English catalogs, delegates to isomorphic vocab questions.
 * - For remaining `isVocab` cards, strictly excludes ALL other vocab words from the SAME lesson
 *   so only 1 choice belongs to `lesson.title`, and never leaks the answer word via `speakText`.
 */
export function buildOneStudyFlashcardExamQuestion(
  course: ExternalCourseTrack,
  lesson: ExternalCourseLesson,
  card: ExternalCustomFlashcard,
  siblingCards: readonly ExternalCustomFlashcard[],
  seq: number,
  mode: ExamMode,
  rng: () => number,
): ExamQuestion {
  const subjMeta = EXTERNAL_SUBJECT_META[course.subjectId];
  const isVocab = Boolean(card.isVocab);
  const targetPrompt = card.prompt.trim();
  const targetAnswer = card.answer.trim();
  const externalLessonRef = {
    courseId: course.id,
    lessonId: lesson.id,
    lessonTitle: lesson.title,
  };

  // Delegate vocab flashcards that exist in built-in Chinese / English catalogs for rich meaning-based testing
  if (isVocab && targetPrompt) {
    const zhSetMatch = BUILTIN_CHINESE_SETS.find((s) =>
      s.words.some((w) => w.word === targetPrompt),
    );
    const zhWordMatch = zhSetMatch?.words.find((w) => w.word === targetPrompt);
    if (zhSetMatch && zhWordMatch) {
      const built = buildChineseVocabExamQuestion(
        zhWordMatch,
        zhSetMatch.id,
        zhSetMatch.words,
        seq,
        mode,
        'onestudy-flashcard',
        `OneStudy+ 詞彙把關 · ${lesson.title.slice(0, 12)}`,
        rng,
      );
      return {
        ...built,
        subjectTag: 'onestudy',
        sourceQuestId: `ext:${course.id}:${lesson.id}`,
        externalLessonRef,
      };
    }

    const enSetMatch = BUILTIN_WORD_SETS.find((s) =>
      s.words.some((w) => w.word.toLowerCase() === targetPrompt.toLowerCase()),
    );
    const enWordMatch = enSetMatch?.words.find(
      (w) => w.word.toLowerCase() === targetPrompt.toLowerCase(),
    );
    if (enSetMatch && enWordMatch) {
      const built = buildEnglishVocabExamQuestion(
        enWordMatch,
        enSetMatch.id,
        enSetMatch.words,
        seq,
        mode,
        'onestudy-flashcard',
        `OneStudy+ 詞彙把關 · ${lesson.title.slice(0, 12)}`,
        rng,
      );
      return {
        ...built,
        subjectTag: 'onestudy',
        sourceQuestId: `ext:${course.id}:${lesson.id}`,
        externalLessonRef,
      };
    }
  }

  // Strictly exclude sibling words from the SAME lesson so there is always exactly ONE correct choice!
  const BOILERPLATE_VOCAB_ANSWER_RE = /本課核心詞彙|唸出|口頭造|造一句話|造一個句子/;
  const lessonCards = lesson.customFlashcards ?? [];
  const sameLessonWords = new Set<string>(
    lessonCards.map((c) => c.prompt.trim()).filter(Boolean),
  );
  const duplicateAnswerInLesson = lessonCards.some(
    (c) => c.prompt.trim() !== targetPrompt && c.answer.trim() === targetAnswer,
  );
  const hasDistinctVocabDefinition =
    isVocab &&
    targetAnswer.length >= 2 &&
    targetAnswer !== targetPrompt &&
    !BOILERPLATE_VOCAB_ANSWER_RE.test(targetAnswer) &&
    !duplicateAnswerInLesson;

  const correctLabel = isVocab ? targetPrompt : targetAnswer;
  const distractors: string[] = [];
  for (const sib of shuffleWithRng(siblingCards, rng)) {
    if (distractors.length >= 3) break;
    const candidate = (isVocab ? sib.prompt : sib.answer).trim();
    if (!candidate || candidate === correctLabel || distractors.includes(candidate)) continue;
    if (isVocab && !hasDistinctVocabDefinition && sameLessonWords.has(candidate)) continue;
    distractors.push(candidate);
  }

  // Fallback distractors if this course has fewer than 4 distinct flashcards
  const fallbackPool = isVocab
    ? shuffleWithRng(
        (course.subjectId === 'english' ? getAllEnWords() : getAllZhWords()).map((w) => w.word),
        rng,
      )
    : shuffleWithRng(
        [
          '需要再重看一次重點影片確認觀念',
          '以上選項與本課重點無關',
          '這個說法與課本實驗結果剛好相反',
          '此條件不足，無法套用本單元公式',
          '屬於不同朝代或不同單元的現象',
        ],
        rng,
      );
  for (const fb of fallbackPool) {
    if (distractors.length >= 3) break;
    if (fb === correctLabel || distractors.includes(fb)) continue;
    if (isVocab && !hasDistinctVocabDefinition && sameLessonWords.has(fb)) continue;
    distractors.push(fb);
  }

  const allChoices = shuffleWithRng([correctLabel, ...distractors.slice(0, 3)], rng);
  const prompt = isVocab
    ? hasDistinctVocabDefinition
      ? `【${lesson.title}】根據解釋「${targetAnswer}」，對應的本課詞彙是哪一個？`
      : `【${lesson.title}】以下四個詞語中，哪一個是本課重點詞彙？`
    : `【${lesson.title}】${targetPrompt}`;
  const fp = computeExamFingerprint(`os-fc-${course.id}-${lesson.id}-${targetPrompt}`, prompt);

  return {
    id: `exam-osfc-${seq}-${fp}`,
    fingerprint: fp,
    subjectTag: 'onestudy',
    format: 'mcq',
    sourceReason: 'onestudy-flashcard',
    sourceBadgeZh: `OneStudy+ 抽考卡 · ${subjMeta.labelZh}`,
    sourceQuestId: `ext:${course.id}:${lesson.id}`,
    externalLessonRef,
    prompt,
    ...(mode === 'review' ? { reviewHint: `回想《${course.title}》的「${lesson.title}」重點！` } : {}),
    speakText: isVocab ? prompt : `${lesson.title}。${targetPrompt}`,
    speakLang: course.subjectId === 'english' ? 'en-US' : 'zh-TW',
    choices: allChoices.map((label, i) => ({ id: `osfc-${seq}-opt-${i}`, label })),
    correctIndex: Math.max(0, allChoices.indexOf(correctLabel)),
    explanation: `《${lesson.title}》重點解答：${targetPrompt}${targetAnswer && targetAnswer !== targetPrompt ? ` → ${targetAnswer}` : ''}`,
  };
}

export function buildCustomExamQuestionItem(
  customQ: CustomExamQuestion,
  seq: number,
  mode: ExamMode,
  rng: () => number,
): ExamQuestion {
  const perm = shuffleWithRng([0, 1, 2, 3], rng);
  const choices: ExamChoice[] = perm.map((origIdx, i) => ({
    id: `cxq-${customQ.id}-${seq}-opt-${i}`,
    label: customQ.choices[origIdx],
  }));
  const correctIndex = perm.indexOf(customQ.correctIndex);
  const fp = computeExamFingerprint(`custom-${customQ.id}`, customQ.prompt);
  return {
    id: `exam-cxq-${customQ.id}-${seq}`,
    fingerprint: fp,
    subjectTag: customQ.subjectTag,
    format: 'mcq',
    ...(customQ.tier ? { tier: customQ.tier } : {}),
    sourceReason: 'onestudy-custom',
    sourceBadgeZh: customQ.lessonTitle
      ? `OneStudy+ 客製題 · ${customQ.lessonTitle.slice(0, 14)}`
      : '家長匯入考題',
    ...(customQ.externalCourseId && customQ.externalLessonId
      ? {
          sourceQuestId: `ext:${customQ.externalCourseId}:${customQ.externalLessonId}`,
          externalLessonRef: {
            courseId: customQ.externalCourseId,
            lessonId: customQ.externalLessonId,
            lessonTitle: customQ.lessonTitle ?? '自訂單元',
          },
        }
      : {}),
    prompt: customQ.prompt,
    ...(customQ.promptZhuyin ? { promptZhuyin: customQ.promptZhuyin } : {}),
    ...(mode === 'review' && customQ.lessonTitle
      ? { reviewHint: `來自本週重點：${customQ.lessonTitle}` }
      : {}),
    speakText: customQ.prompt,
    speakLang: customQ.subjectTag === 'english' || customQ.subjectTag === 'spelling' ? 'en-US' : 'zh-TW',
    choices,
    correctIndex: Math.max(0, correctIndex),
    explanation: customQ.explanation,
  };
}

export function buildOneStudyOralCheckpointQuestion(
  course: ExternalCourseTrack,
  lesson: ExternalCourseLesson,
  seq: number,
): ExamQuestion {
  const subjMeta = EXTERNAL_SUBJECT_META[course.subjectId];
  const prompt = `【小老師口述／紙本檢核】請不看課本，向爸媽說出或寫下《${lesson.title}》的 2 個核心重點（交卷後由爸媽一鍵評分 ⭕／🔺／❌）。`;
  const fp = computeExamFingerprint(`os-oral-${course.id}-${lesson.id}`, prompt);
  return {
    id: `exam-oral-${course.id}-${lesson.id}-${seq}`,
    fingerprint: fp,
    subjectTag: 'onestudy',
    format: 'oral-rubric',
    sourceReason: 'onestudy-oral',
    sourceBadgeZh: `OneStudy+ 口述檢核 · ${subjMeta.labelZh}`,
    sourceQuestId: `ext:${course.id}:${lesson.id}`,
    externalLessonRef: {
      courseId: course.id,
      lessonId: lesson.id,
      lessonTitle: lesson.title,
    },
    prompt,
    speakText: `請向爸媽介紹${lesson.title}的重點`,
    speakLang: 'zh-TW',
    oralGuide: {
      courseId: course.id,
      lessonId: lesson.id,
      courseTitle: course.title,
      lessonTitle: lesson.title,
      subjectLabelZh: subjMeta.labelZh,
      keyPoints: [
        `能用自己的話講出《${lesson.title}》的核心概念或故事大意`,
        '能舉出至少一個例子、算式或關鍵詞彙',
        '若爸媽追問一個延伸問題，能合理回答',
      ],
      ...(lesson.voiceMemoId ? { day0VoiceMemoId: lesson.voiceMemoId } : {}),
      ...(lesson.teachBackNote ? { teachBackNote: lesson.teachBackNote } : {}),
    },
    explanation: `本題為 OneStudy+ 無內建題庫單元之把關檢核：爸媽可依孩子口述或紙本答題表現評定 ⭕（100%）／🔺（50%）／❌（0%），分數將自動併入本週考卷總分。`,
  };
}

export function findMathSetAndSkillsById(
  questSetId: string,
): { setTitle: string; skills: MathSkillItem[] } | null {
  const found = BUILTIN_MATH_SETS.find((s) => s.id === questSetId);
  if (!found) return null;
  return { setTitle: found.title, skills: found.items };
}
