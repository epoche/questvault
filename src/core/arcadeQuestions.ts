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

export const MAX_MATH_ARCADE_PROMPT_CHARS = 70;

function isTierAllowedInArcade(itemTier: DifficultyTier, activeTier: DifficultyTier): boolean {
  const minTier = Math.max(1, activeTier - 1);
  return itemTier >= minTier && itemTier <= activeTier;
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

  // ~35% chance to inject an unseen SRS due/tricky English word within grade guard when available
  if (options?.wordMastery && rng() < 0.36) {
    const srsCandidates = collectSrsPriorityKeys('english', options).filter((k) => {
      const entry = enMap.get(k);
      return (
        entry &&
        isTierAllowedInArcade(entry.word.tier, activeTier) &&
        (!seenKeys || !seenKeys.has(`en:${k}`))
      );
    });
    if (srsCandidates.length > 0) {
      const pickedKey = srsCandidates[Math.min(srsCandidates.length - 1, Math.floor(rng() * Math.min(6, srsCandidates.length)))];
      const entry = enMap.get(pickedKey)!;
      target = entry.word;
      chosenSetWords = entry.setWords;
      isSrsBoosted = true;
    }
  }

  if (!target) {
    const gradeSets = allSets.filter((s) => isTierAllowedInArcade(s.tier, activeTier));
    const poolSets = gradeSets.length > 0 ? gradeSets : allSets;
    for (let attempt = 0; attempt < 16; attempt += 1) {
      const chosenSet = pickRandom(poolSets, rng);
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

  let chosenSkill: (typeof BUILTIN_MATH_SETS)[number]['items'][number] | null = null;
  let chosenDynamic: ReturnType<typeof generateDynamicMathItem> | null = null;
  let chosenTitle = '';
  let isSrsBoosted = false;

  // ~35% chance to target a weak/due math skill that fits timed-arcade brevity (<= 70 chars) and grade guard
  if (options?.wordMastery && rng() < 0.36) {
    const srsCandidates = collectSrsPriorityKeys('math', options).filter((k) => {
      const entry = mathMap.get(k);
      return (
        entry &&
        isTierAllowedInArcade(entry.skill.tier, activeTier) &&
        (!seenKeys || !seenKeys.has(`math:${k}`))
      );
    });
    for (const pickedKey of srsCandidates.slice(0, 6)) {
      const entry = mathMap.get(pickedKey)!;
      const probe = generateDynamicMathItem(entry.skill, rng);
      if (probe.sprintPrompt.length <= MAX_MATH_ARCADE_PROMPT_CHARS) {
        chosenSkill = entry.skill;
        chosenDynamic = probe;
        chosenTitle = entry.setTitle;
        isSrsBoosted = true;
        break;
      }
    }
  }

  if (!chosenSkill || !chosenDynamic) {
    const gradeSets = BUILTIN_MATH_SETS.filter((s) => isTierAllowedInArcade(s.tier, activeTier));
    const poolSets = gradeSets.length > 0 ? gradeSets : BUILTIN_MATH_SETS;
    // Build flat pool of grade-matched skills for guaranteed <= 70-char selection
    const flatPool = poolSets.flatMap((s) => s.items.map((skill) => ({ skill, setTitle: s.title })));
    let fallbackEntry: { skill: (typeof BUILTIN_MATH_SETS)[number]['items'][number]; dynamic: ReturnType<typeof generateDynamicMathItem>; setTitle: string } | null = null;

    for (let attempt = 0; attempt < 28; attempt += 1) {
      const candidate = pickRandom(flatPool, rng);
      const dyn = generateDynamicMathItem(candidate.skill, rng);
      if (dyn.sprintPrompt.length > MAX_MATH_ARCADE_PROMPT_CHARS) continue;
      const key = `math:${candidate.skill.skillLabel.toLowerCase()}`;
      if (!fallbackEntry) {
        fallbackEntry = { skill: candidate.skill, dynamic: dyn, setTitle: candidate.setTitle };
      }
      if (!seenKeys || !seenKeys.has(key)) {
        chosenSkill = candidate.skill;
        chosenDynamic = dyn;
        chosenTitle = candidate.setTitle;
        break;
      }
    }

    if (!chosenSkill || !chosenDynamic) {
      if (fallbackEntry) {
        chosenSkill = fallbackEntry.skill;
        chosenDynamic = fallbackEntry.dynamic;
        chosenTitle = fallbackEntry.setTitle;
      } else {
        // Deterministic scan across grade-locked sets for a short <= 70-char skill
        for (const entry of flatPool) {
          const dyn = generateDynamicMathItem(entry.skill, rng);
          if (dyn.sprintPrompt.length <= MAX_MATH_ARCADE_PROMPT_CHARS) {
            chosenSkill = entry.skill;
            chosenDynamic = dyn;
            chosenTitle = entry.setTitle;
            break;
          }
        }
      }
    }
  }

  const finalSkill = chosenSkill ?? BUILTIN_MATH_SETS[0].items[0];
  const dynamic = chosenDynamic ?? generateDynamicMathItem(finalSkill, rng);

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
    const srsCandidates = collectSrsPriorityKeys('chinese', options).filter((k) => {
      const entry = zhMap.get(k);
      return (
        entry &&
        isTierAllowedInArcade(entry.word.tier, activeTier) &&
        (!seenKeys || !seenKeys.has(`zh:${k}`))
      );
    });
    if (srsCandidates.length > 0) {
      const pickedKey = srsCandidates[Math.min(srsCandidates.length - 1, Math.floor(rng() * Math.min(6, srsCandidates.length)))];
      const entry = zhMap.get(pickedKey)!;
      target = entry.word;
      chosenSetWords = entry.setWords;
      isSrsBoosted = true;
    }
  }

  if (!target) {
    const gradeSets = BUILTIN_CHINESE_SETS.filter((s) => isTierAllowedInArcade(s.tier, activeTier));
    const poolSets = gradeSets.length > 0 ? gradeSets : BUILTIN_CHINESE_SETS;
    for (let attempt = 0; attempt < 16; attempt += 1) {
      const chosenSet = pickRandom(poolSets, rng);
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
