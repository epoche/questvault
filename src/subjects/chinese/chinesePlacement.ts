import { estimatePlacementTier, stepAdaptiveTier } from '../../core/placementScoring';
import type { DifficultyTier } from '../../core/types';
import type { ChineseTargetWord, ChineseWordSet } from './types';

export const CHINESE_PLACEMENT_QUESTION_COUNT = 8;
export const CHINESE_PLACEMENT_BONUS_TOKENS = 50;

export interface ChinesePlacementQuestion {
  index: number;
  tier: DifficultyTier;
  targetWord: ChineseTargetWord;
  promptText: string;
  correctWord: string;
  choices: { word: string; zhuyin: string }[];
}

export interface ChinesePlacementRecord {
  word: string;
  tier: DifficultyTier;
  correct: boolean;
}

export interface ChinesePlacementSession {
  totalQuestions: number;
  currentTier: DifficultyTier;
  consecutiveCorrect: number;
  consecutiveMissed: number;
  usedWords: string[];
  history: ChinesePlacementRecord[];
  currentQuestion: ChinesePlacementQuestion | null;
  completed: boolean;
  recommendedTier: DifficultyTier;
  recommendationReason: string;
  poolByTier: Record<DifficultyTier, ChineseTargetWord[]>;
  rng: () => number;
}

function pickRandom<T>(items: T[], rng: () => number): T {
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * items.length);
  return items[idx];
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.max(0, Math.min(0.999999, rng())) * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickSamePosDistractors(
  targetWord: ChineseTargetWord,
  poolByTier: Record<DifficultyTier, ChineseTargetWord[]>,
  tier: DifficultyTier,
  rng: () => number,
): { word: string; zhuyin: string }[] {
  const all = Object.values(poolByTier).flat();
  const picked: { word: string; zhuyin: string }[] = [];
  const targetLen = targetWord.word.length;
  const sameLen = (w: ChineseTargetWord) => w.word.length === targetLen;

  const addFrom = (list: ChineseTargetWord[]) => {
    for (const c of shuffle(list, rng)) {
      if (picked.length >= 3) break;
      if (c.word === targetWord.word || picked.some((p) => p.word === c.word)) continue;
      picked.push({ word: c.word, zhuyin: c.zhuyin });
    }
  };

  // Match exact character length first so generic 'word' POS never mixes 1-char particles with 4-char idioms
  addFrom(poolByTier[tier].filter((w) => w.partOfSpeech === targetWord.partOfSpeech && sameLen(w)));
  addFrom(
    all.filter(
      (w) =>
        w.partOfSpeech === targetWord.partOfSpeech && sameLen(w) && Math.abs(w.tier - tier) <= 1,
    ),
  );
  addFrom(poolByTier[tier].filter((w) => sameLen(w)));
  addFrom(all.filter((w) => w.partOfSpeech === targetWord.partOfSpeech && sameLen(w)));
  addFrom(all.filter((w) => w.partOfSpeech === targetWord.partOfSpeech));
  addFrom(poolByTier[tier]);

  return picked;
}

function buildSafePromptText(targetWord: ChineseTargetWord): string {
  if (targetWord.sprintSentence?.includes('___')) return targetWord.sprintSentence;
  if (targetWord.contextSentence.includes('___')) return targetWord.contextSentence;
  return `請選出最適合的詞語：___`;
}

function buildNextQuestion(
  poolByTier: Record<DifficultyTier, ChineseTargetWord[]>,
  tier: DifficultyTier,
  usedWords: string[],
  index: number,
  rng: () => number,
): ChinesePlacementQuestion {
  const pool = poolByTier[tier];
  const unused = pool.filter((w) => !usedWords.includes(w.word));
  const targetWord = pickRandom(unused.length > 0 ? unused : pool, rng);
  const distractors = pickSamePosDistractors(targetWord, poolByTier, tier, rng);
  const choices = shuffle(
    [{ word: targetWord.word, zhuyin: targetWord.zhuyin }, ...distractors],
    rng,
  );

  return {
    index,
    tier,
    targetWord,
    promptText: buildSafePromptText(targetWord),
    correctWord: targetWord.word,
    choices,
  };
}

export function createChinesePlacementSession(
  wordSets: ChineseWordSet[],
  rng: () => number = Math.random,
): ChinesePlacementSession {
  const poolByTier: Record<DifficultyTier, ChineseTargetWord[]> = { 1: [], 2: [], 3: [], 4: [], 5: [] };
  for (const set of wordSets) {
    for (const w of set.words) {
      poolByTier[set.tier].push(w);
    }
  }

  const startTier: DifficultyTier = 2;
  const first = buildNextQuestion(poolByTier, startTier, [], 0, rng);

  return {
    totalQuestions: CHINESE_PLACEMENT_QUESTION_COUNT,
    currentTier: startTier,
    consecutiveCorrect: 0,
    consecutiveMissed: 0,
    usedWords: [first.correctWord],
    history: [],
    currentQuestion: first,
    completed: false,
    recommendedTier: startTier,
    recommendationReason: '',
    poolByTier,
    rng,
  };
}

function computeRecommendation(
  history: ChinesePlacementRecord[],
  maxTier: DifficultyTier,
): { tier: DifficultyTier; reason: string } {
  const totalCorrect = history.filter((h) => h.correct).length;
  const recTier = estimatePlacementTier(history, maxTier);

  if (recTier === 5) {
    return {
      tier: 5,
      reason: `答對 ${totalCorrect}/${history.length} 題（含高年級銜接詞彙）——直接挑戰小六（G6）衝刺國一！`,
    };
  }
  if (recTier === 4) {
    return {
      tier: 4,
      reason: `答對 ${totalCorrect}/${history.length} 題（含進階詞彙）——直接挑戰小五（G5）進階思辨！`,
    };
  }
  if (recTier === 3) {
    return {
      tier: 3,
      reason: `答對 ${totalCorrect}/${history.length} 題——非常適合從小四（G4）閱讀表達開始！`,
    };
  }
  if (recTier === 1) {
    return {
      tier: 1,
      reason: `先從小二（G2）生活啟蒙字詞建立信心，隨時都能往上升年級！`,
    };
  }
  return {
    tier: 2,
    reason: `答對 ${totalCorrect}/${history.length} 題——推薦從小三（G3）故事核心出發！`,
  };
}

export function submitChinesePlacementAnswer(
  session: ChinesePlacementSession,
  selectedWord: string,
): ChinesePlacementSession {
  if (session.completed || !session.currentQuestion) return session;

  const q = session.currentQuestion;
  const isCorrect = selectedWord === q.correctWord;
  const nextHistory: ChinesePlacementRecord[] = [
    ...session.history,
    { word: q.correctWord, tier: q.tier, correct: isCorrect },
  ];

  const maxTier: DifficultyTier = session.poolByTier[5].length > 0 ? 5 : 4;
  const nextTier = stepAdaptiveTier(session.currentTier, isCorrect, maxTier);
  const consecutiveCorrect = isCorrect ? session.consecutiveCorrect + 1 : 0;
  const consecutiveMissed = isCorrect ? 0 : session.consecutiveMissed + 1;

  if (nextHistory.length >= session.totalQuestions) {
    const rec = computeRecommendation(nextHistory, maxTier);
    return {
      ...session,
      currentTier: nextTier,
      consecutiveCorrect,
      consecutiveMissed,
      history: nextHistory,
      currentQuestion: null,
      completed: true,
      recommendedTier: rec.tier,
      recommendationReason: rec.reason,
    };
  }

  const nextQ = buildNextQuestion(
    session.poolByTier,
    nextTier,
    session.usedWords,
    nextHistory.length,
    session.rng,
  );

  return {
    ...session,
    currentTier: nextTier,
    consecutiveCorrect,
    consecutiveMissed,
    usedWords: [...session.usedWords, nextQ.correctWord],
    history: nextHistory,
    currentQuestion: nextQ,
    completed: false,
    recommendedTier: nextTier,
  };
}
