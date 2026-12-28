import { getDueReviewItems, getTrickyWords } from './mastery';
import type { DifficultyTier, SubjectId, WordMasteryRecord } from './types';
import { stripHanziSpoilerHint } from '../subjects/chinese/confusableDistractors';
import type { ChineseTargetWord } from '../subjects/chinese/types';
import { BUILTIN_CHINESE_SETS } from '../subjects/chinese/wordSets';
import type { TargetWord } from '../subjects/english/types';
import { BUILTIN_WORD_SETS } from '../subjects/english/wordSets';
import { generateDynamicMathItem } from '../subjects/math/mathGenerator';
import { BUILTIN_MATH_SETS } from '../subjects/math/questSets';
import type { MathVisualSpec } from '../subjects/math/types';

export interface ArcadeQuestion {
  id: string;
  /** Stable key used for in-session deduplication (e.g. `en:explore`, `zh:勇敢`, `math:skillId`) */
  dedupKey?: string;
  prompt: string;
  subHint?: string;
  /** Optional tap-to-peek English translation for Chinese arcades (hidden by default so kids read Hanzi first!) */
  englishPeek?: string;
  speakText?: string;
  speakLang?: 'en-US' | 'zh-TW';
  visual?: MathVisualSpec;
  revealVisualOnFeedback?: boolean;
  correctAnswer: string;
  choices: { label: string; zhuyin?: string }[];
  explanation: string;
  /** Metadata for writing arcade quiz outcomes back into PlayerState.wordMastery */
  masteryWord?: string;
  masteryTier?: DifficultyTier;
  isSrsBoosted?: boolean;
}

export interface ArcadeQuestionOptions {
  /** Set of already-shown `dedupKey` values in the current session to avoid repeats */
  seenKeys?: ReadonlySet<string>;
  /** Player's wordMastery map for 35% SRS due/weak review injection */
  wordMastery?: Record<string, WordMasteryRecord>;
  nowIso?: string;
}

function shuffleWithRng<T>(arr: readonly T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.max(0, Math.min(0.999999, rng())) * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickRandom<T>(arr: readonly T[], rng: () => number): T {
  const idx = Math.min(arr.length - 1, Math.floor(Math.max(0, Math.min(0.999999, rng())) * arr.length));
  return arr[idx];
}

let _enWordMap: Map<string, { word: TargetWord; setWords: TargetWord[] }> | null = null;
function getEnWordMap() {
  if (!_enWordMap) {
    const map = new Map<string, { word: TargetWord; setWords: TargetWord[] }>();
    for (const set of BUILTIN_WORD_SETS) {
      for (const w of set.words) {
        map.set(w.word.toLowerCase(), { word: w, setWords: set.words });
      }
    }
    _enWordMap = map;
  }
  return _enWordMap;
}

let _zhWordMap: Map<string, { word: ChineseTargetWord; setWords: ChineseTargetWord[] }> | null = null;
function getZhWordMap() {
  if (!_zhWordMap) {
    const map = new Map<string, { word: ChineseTargetWord; setWords: ChineseTargetWord[] }>();
    for (const set of BUILTIN_CHINESE_SETS) {
      for (const w of set.words) {
        map.set(w.word, { word: w, setWords: set.words });
      }
    }
    _zhWordMap = map;
  }
  return _zhWordMap;
}

let _mathSkillMap: Map<
  string,
  { skill: (typeof BUILTIN_MATH_SETS)[number]['items'][number]; setTitle: string }
> | null = null;
function getMathSkillMap() {
  if (!_mathSkillMap) {
    const map = new Map<
      string,
      { skill: (typeof BUILTIN_MATH_SETS)[number]['items'][number]; setTitle: string }
    >();
    for (const set of BUILTIN_MATH_SETS) {
      for (const item of set.items) {
        map.set(item.skillLabel.toLowerCase(), { skill: item, setTitle: set.title });
      }
    }
    _mathSkillMap = map;
  }
  return _mathSkillMap;
}

function collectSrsPriorityKeys(
  subjectId: SubjectId,
  options?: ArcadeQuestionOptions,
): string[] {
  if (!options?.wordMastery) return [];
  const tricky = getTrickyWords(options.wordMastery, subjectId);
  const due = getDueReviewItems(options.wordMastery, subjectId, options.nowIso);
  const out: string[] = [];
  const seen = new Set<string>();
  for (const rec of [...tricky, ...due]) {
    const raw = rec.word.trim();
    if (!raw || raw.toLowerCase().startsWith('explore:')) continue;
    const norm = subjectId === 'chinese' ? raw : raw.toLowerCase();
    if (!seen.has(norm)) {
      seen.add(norm);
      out.push(norm);
    }
  }
  return out;
}

export function buildEnglishArcadeQuestion(
  activeTier: DifficultyTier,
  seq: number,
  rng: () => number = Math.random,
  options?: ArcadeQuestionOptions,
): ArcadeQuestion {
  const allSets = BUILTIN_WORD_SETS;
  const allWords = allSets.flatMap((s) => s.words);
  const enMap = getEnWordMap();
  const seenKeys = options?.seenKeys;

  let target: TargetWord | null = null;
  let chosenSetWords: TargetWord[] = [];
  let isSrsBoosted = false;

  // ~35% chance to inject an unseen SRS due/tricky English word when available
  if (options?.wordMastery && rng() < 0.36) {
    const srsCandidates = collectSrsPriorityKeys('english', options)
      .filter((k) => enMap.has(k) && (!seenKeys || !seenKeys.has(`en:${k}`)));
    if (srsCandidates.length > 0) {
      const pickedKey = srsCandidates[Math.min(srsCandidates.length - 1, Math.floor(rng() * Math.min(6, srsCandidates.length)))];
      const entry = enMap.get(pickedKey)!;
      target = entry.word;
      chosenSetWords = entry.setWords;
      isSrsBoosted = true;
    }
  }

  if (!target) {
    const preferredSets = allSets.filter((s) => Math.abs(s.tier - activeTier) <= 1);
    for (let attempt = 0; attempt < 16; attempt += 1) {
      const chosenSet =
        preferredSets.length > 0 && rng() < 0.78
          ? pickRandom(preferredSets, rng)
          : pickRandom(allSets, rng);
      const candidate = pickRandom(chosenSet.words, rng);
      const key = `en:${candidate.word.toLowerCase()}`;
      target = candidate;
      chosenSetWords = chosenSet.words;
      if (!seenKeys || !seenKeys.has(key)) break;
    }
  }

  const finalTarget = target ?? allSets[0].words[0];
  const picked: string[] = [];
  const tryPush = (pool: TargetWord[]) => {
    for (const w of shuffleWithRng(pool, rng)) {
      if (picked.length >= 3) break;
      if (w.word.toLowerCase() === finalTarget.word.toLowerCase()) continue;
      if (picked.some((p) => p.toLowerCase() === w.word.toLowerCase())) continue;
      picked.push(w.word);
    }
  };

  if (finalTarget.partOfSpeech === 'word') {
    tryPush(chosenSetWords);
  } else {
    tryPush(chosenSetWords.filter((w) => w.partOfSpeech === finalTarget.partOfSpeech));
    tryPush(
      allWords.filter(
        (w) => w.partOfSpeech === finalTarget.partOfSpeech && Math.abs(w.tier - finalTarget.tier) <= 1,
      ),
    );
    tryPush(allWords.filter((w) => w.partOfSpeech === finalTarget.partOfSpeech));
  }
  if (picked.length < 3) tryPush(allWords);

  const promptText = finalTarget.sprintSentence ?? finalTarget.contextSentence;
  return {
    id: `en-arcade-${seq}-${finalTarget.word}`,
    dedupKey: `en:${finalTarget.word.toLowerCase()}`,
    prompt: promptText,
    subHint: `${isSrsBoosted ? '🎯 Review Boost · ' : ''}Hint: ${finalTarget.plainBridge}`,
    speakText: promptText.replace(/___/g, 'blank'),
    speakLang: 'en-US',
    correctAnswer: finalTarget.word,
    choices: shuffleWithRng([finalTarget.word, ...picked], rng).map((w) => ({ label: w })),
    explanation: `"${finalTarget.word}" means ${finalTarget.plainBridge} (${finalTarget.definition}).`,
    masteryWord: finalTarget.word,
    masteryTier: finalTarget.tier,
    isSrsBoosted,
  };
}

export function buildMathArcadeQuestion(
  activeTier: DifficultyTier,
  seq: number,
  rng: () => number = Math.random,
  options?: ArcadeQuestionOptions,
): ArcadeQuestion {
  const seenKeys = options?.seenKeys;
  const mathMap = getMathSkillMap();

  let baseSkill: (typeof BUILTIN_MATH_SETS)[number]['items'][number] | null = null;
  let chosenTitle = '';
  let isSrsBoosted = false;

  // ~35% chance to target a weak/due math skill from wordMastery
  if (options?.wordMastery && rng() < 0.36) {
    const srsCandidates = collectSrsPriorityKeys('math', options)
      .filter((k) => mathMap.has(k) && (!seenKeys || !seenKeys.has(`math:${k}`)));
    if (srsCandidates.length > 0) {
      const pickedKey = srsCandidates[Math.min(srsCandidates.length - 1, Math.floor(rng() * Math.min(6, srsCandidates.length)))];
      const entry = mathMap.get(pickedKey)!;
      baseSkill = entry.skill;
      chosenTitle = entry.setTitle;
      isSrsBoosted = true;
    }
  }

  if (!baseSkill) {
    const preferredSets = BUILTIN_MATH_SETS.filter((s) => Math.abs(s.tier - activeTier) <= 1);
    for (let attempt = 0; attempt < 16; attempt += 1) {
      const chosenSet =
        preferredSets.length > 0 && rng() < 0.8
          ? pickRandom(preferredSets, rng)
          : pickRandom(BUILTIN_MATH_SETS, rng);
      const candidate = pickRandom(chosenSet.items, rng);
      baseSkill = candidate;
      chosenTitle = chosenSet.title;
      const key = `math:${candidate.skillLabel.toLowerCase()}`;
      if (!seenKeys || !seenKeys.has(key)) break;
    }
  }

  const finalSkill = baseSkill ?? BUILTIN_MATH_SETS[0].items[0];
  const dynamic = generateDynamicMathItem(finalSkill, rng);

  return {
    id: `math-arcade-${seq}-${dynamic.id}`,
    dedupKey: `math:${finalSkill.skillLabel.toLowerCase()}`,
    prompt: dynamic.sprintPrompt,
    subHint: `${isSrsBoosted ? '🎯 Review Boost · ' : ''}${chosenTitle || 'Math'} · Grade ${dynamic.tier + 1}`,
    visual: dynamic.sprintVisual,
    revealVisualOnFeedback: dynamic.revealVisualOnFeedback,
    correctAnswer: dynamic.correctAnswer,
    choices: shuffleWithRng([dynamic.correctAnswer, ...dynamic.distractors], rng).map((c) => ({
      label: c,
    })),
    explanation: dynamic.explanation,
    masteryWord: finalSkill.skillLabel,
    masteryTier: dynamic.tier,
    isSrsBoosted,
  };
}

export function buildChineseArcadeQuestion(
  activeTier: DifficultyTier,
  seq: number,
  rng: () => number = Math.random,
  options?: ArcadeQuestionOptions,
): ArcadeQuestion {
  const allWords = BUILTIN_CHINESE_SETS.flatMap((s) => s.words);
  const zhMap = getZhWordMap();
  const seenKeys = options?.seenKeys;

  let target: ChineseTargetWord | null = null;
  let chosenSetWords: ChineseTargetWord[] = [];
  let isSrsBoosted = false;

  if (options?.wordMastery && rng() < 0.36) {
    const srsCandidates = collectSrsPriorityKeys('chinese', options)
      .filter((k) => zhMap.has(k) && (!seenKeys || !seenKeys.has(`zh:${k}`)));
    if (srsCandidates.length > 0) {
      const pickedKey = srsCandidates[Math.min(srsCandidates.length - 1, Math.floor(rng() * Math.min(6, srsCandidates.length)))];
      const entry = zhMap.get(pickedKey)!;
      target = entry.word;
      chosenSetWords = entry.setWords;
      isSrsBoosted = true;
    }
  }

  if (!target) {
    const preferredSets = BUILTIN_CHINESE_SETS.filter((s) => Math.abs(s.tier - activeTier) <= 1);
    for (let attempt = 0; attempt < 16; attempt += 1) {
      const chosenSet =
        preferredSets.length > 0 && rng() < 0.78
          ? pickRandom(preferredSets, rng)
          : pickRandom(BUILTIN_CHINESE_SETS, rng);
      const candidate = pickRandom(chosenSet.words, rng);
      target = candidate;
      chosenSetWords = chosenSet.words;
      if (!seenKeys || !seenKeys.has(`zh:${candidate.word}`)) break;
    }
  }

  const finalTarget = target ?? BUILTIN_CHINESE_SETS[0].words[0];
  const picked: { label: string; zhuyin: string }[] = [];
  const tryPush = (pool: ChineseTargetWord[]) => {
    for (const w of shuffleWithRng(pool, rng)) {
      if (picked.length >= 3) break;
      if (w.word === finalTarget.word) continue;
      if (picked.some((p) => p.label === w.word)) continue;
      picked.push({ label: w.word, zhuyin: w.zhuyin });
    }
  };

  if (finalTarget.partOfSpeech === 'word') {
    tryPush(chosenSetWords);
  } else {
    tryPush(chosenSetWords.filter((w) => w.partOfSpeech === finalTarget.partOfSpeech));
    tryPush(
      allWords.filter(
        (w) => w.partOfSpeech === finalTarget.partOfSpeech && Math.abs(w.tier - finalTarget.tier) <= 1,
      ),
    );
    tryPush(allWords.filter((w) => w.partOfSpeech === finalTarget.partOfSpeech));
  }
  if (picked.length < 3) tryPush(allWords);

  // Keep Chinese arcades focused on reading Hanzi: show plain Chinese clue when spoiler-free,
  // stripping any parenthetical character-shape notes (e.g., 用「因」不是「應」),
  // and place English translation inside tap-to-peek `englishPeek` instead of printing it automatically.
  const safeBridge = stripHanziSpoilerHint(finalTarget.plainBridge, finalTarget.word);
  const zhClue = safeBridge ? `提示：${safeBridge}` : undefined;
  const subHint = isSrsBoosted
    ? zhClue
      ? `🎯 複習加強 · ${zhClue}`
      : '🎯 複習加強題'
    : zhClue;

  return {
    id: `zh-arcade-${seq}-${finalTarget.word}`,
    dedupKey: `zh:${finalTarget.word}`,
    prompt: finalTarget.sprintSentence,
    subHint,
    englishPeek: finalTarget.englishBridge,
    speakText: finalTarget.sprintSentence.replace(/___/g, '什麼'),
    speakLang: 'zh-TW',
    correctAnswer: finalTarget.word,
    choices: shuffleWithRng([{ label: finalTarget.word, zhuyin: finalTarget.zhuyin }, ...picked], rng),
    explanation: `「${finalTarget.word}」＝ ${finalTarget.plainBridge}（${finalTarget.englishBridge}）`,
    masteryWord: finalTarget.word,
    masteryTier: finalTarget.tier,
    isSrsBoosted,
  };
}

export function generateArcadeQuestion(
  subjectId: SubjectId,
  activeTier: DifficultyTier,
  seq: number,
  rng: () => number = Math.random,
  options?: ArcadeQuestionOptions,
): ArcadeQuestion {
  if (subjectId === 'math') return buildMathArcadeQuestion(activeTier, seq, rng, options);
  if (subjectId === 'chinese') return buildChineseArcadeQuestion(activeTier, seq, rng, options);
  return buildEnglishArcadeQuestion(activeTier, seq, rng, options);
}
