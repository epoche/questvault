import { estimatePlacementTier, stepAdaptiveTier } from '../../core/placementScoring';
import type { DifficultyTier } from '../../core/types';
import type { TargetWord, WordSet } from './types';

export const PLACEMENT_QUESTION_COUNT = 8;
export const PLACEMENT_BONUS_TOKENS = 50;

export interface PlacementQuestion {
  index: number;
  tier: DifficultyTier;
  targetWord: TargetWord;
  promptText: string;
  correctWord: string;
  choices: string[];
}

export interface PlacementRecord {
  word: string;
  tier: DifficultyTier;
  correct: boolean;
}

export interface PlacementSession {
  totalQuestions: number;
  currentTier: DifficultyTier;
  consecutiveCorrect: number;
  consecutiveMissed: number;
  usedWords: string[];
  history: PlacementRecord[];
  currentQuestion: PlacementQuestion | null;
  completed: boolean;
  recommendedTier: DifficultyTier;
  recommendationReason: string;
  poolByTier: Record<DifficultyTier, TargetWord[]>;
  rng: () => number;
}

function isPastTenseVerb(w: TargetWord): boolean {
  return w.partOfSpeech === 'verb' && w.word.toLowerCase().endsWith('ed');
}

function isMultiWordPhrase(w: TargetWord): boolean {
  return w.word.trim().includes(' ');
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
  targetWord: TargetWord,
  poolByTier: Record<DifficultyTier, TargetWord[]>,
  tier: DifficultyTier,
  rng: () => number,
): string[] {
  const allWords = Object.values(poolByTier).flat();
  const targetLower = targetWord.word.toLowerCase();
  const targetPast = isPastTenseVerb(targetWord);
  const targetMulti = isMultiWordPhrase(targetWord);
  const picked: string[] = [];

  const addFrom = (list: TargetWord[]) => {
    for (const candidate of shuffle(list, rng)) {
      if (picked.length >= 3) break;
      const lower = candidate.word.toLowerCase();
      if (lower === targetLower || picked.some((p) => p.toLowerCase() === lower)) continue;
      picked.push(candidate.word);
    }
  };

  // 1. Same tier + same POS + same phrase shape (single word vs multi-word idiom) + same verb tense
  addFrom(
    poolByTier[tier].filter(
      (w) =>
        w.partOfSpeech === targetWord.partOfSpeech &&
        isMultiWordPhrase(w) === targetMulti &&
        isPastTenseVerb(w) === targetPast,
    ),
  );
  // 2. Adjacent tiers + same POS + same phrase shape + same verb tense
  addFrom(
    allWords.filter(
      (w) =>
        w.partOfSpeech === targetWord.partOfSpeech &&
        isMultiWordPhrase(w) === targetMulti &&
        isPastTenseVerb(w) === targetPast &&
        Math.abs(w.tier - tier) <= 1,
    ),
  );
  // 3. Any tier + same POS + same phrase shape + same verb tense
  addFrom(
    allWords.filter(
      (w) =>
        w.partOfSpeech === targetWord.partOfSpeech &&
        isMultiWordPhrase(w) === targetMulti &&
        isPastTenseVerb(w) === targetPast,
    ),
  );
  // 4. Any tier + same phrase shape + same POS
  addFrom(
    allWords.filter(
      (w) => w.partOfSpeech === targetWord.partOfSpeech && isMultiWordPhrase(w) === targetMulti,
    ),
  );
  // 5. Any tier + same phrase shape
  addFrom(allWords.filter((w) => isMultiWordPhrase(w) === targetMulti));
  // 6. Fallback to same tier
  addFrom(poolByTier[tier]);

  return picked;
}

function buildSafePromptText(targetWord: TargetWord): string {
  if (targetWord.sprintSentence?.includes('___')) return targetWord.sprintSentence;
  if (targetWord.contextSentence.includes('___')) return targetWord.contextSentence;
  return `Which word means: "${targetWord.definition}"? (___)`;
}

function buildNextQuestion(
  poolByTier: Record<DifficultyTier, TargetWord[]>,
  tier: DifficultyTier,
  usedWords: string[],
  index: number,
  rng: () => number,
): PlacementQuestion {
  const tierPool = poolByTier[tier];
  const unused = tierPool.filter((w) => !usedWords.includes(w.word.toLowerCase()));
  const candidates = unused.length > 0 ? unused : tierPool;
  const targetWord = pickRandom(candidates, rng);

  const distractors = pickSamePosDistractors(targetWord, poolByTier, tier, rng);
  const choices = shuffle([targetWord.word, ...distractors], rng);

  return {
    index,
    tier,
    targetWord,
    promptText: buildSafePromptText(targetWord),
    correctWord: targetWord.word,
    choices,
  };
}

export function createPlacementSession(
  wordSets: WordSet[],
  rng: () => number = Math.random,
): PlacementSession {
  const poolByTier: Record<DifficultyTier, TargetWord[]> = { 1: [], 2: [], 3: [], 4: [], 5: [] };
  for (const set of wordSets) {
    for (const w of set.words) {
      poolByTier[set.tier].push(w);
    }
  }

  const startTier: DifficultyTier = 2;
  const firstQuestion = buildNextQuestion(poolByTier, startTier, [], 0, rng);

  return {
    totalQuestions: PLACEMENT_QUESTION_COUNT,
    currentTier: startTier,
    consecutiveCorrect: 0,
    consecutiveMissed: 0,
    usedWords: [firstQuestion.correctWord.toLowerCase()],
    history: [],
    currentQuestion: firstQuestion,
    completed: false,
    recommendedTier: startTier,
    recommendationReason: '',
    poolByTier,
    rng,
  };
}

function computeRecommendation(
  history: PlacementRecord[],
  maxTier: DifficultyTier,
): { tier: DifficultyTier; reason: string } {
  const totalCorrect = history.filter((h) => h.correct).length;
  const recTier = estimatePlacementTier(history, maxTier);

  if (recTier === 5) {
    return {
      tier: 5,
      reason: `Outstanding ${totalCorrect}/${history.length} — ready for Grade 6 Middle School Bridge!`,
    };
  }
  if (recTier === 4) {
    return {
      tier: 4,
      reason: `You nailed ${totalCorrect}/${history.length} including Challenge words — starting at Grade 5!`,
    };
  }
  if (recTier === 3) {
    return {
      tier: 3,
      reason: `Strong ${totalCorrect}/${history.length} warm-up — you’re ready for Grade 4 Core!`,
    };
  }
  if (recTier === 1) {
    return {
      tier: 1,
      reason: `Let’s build fast wins with fun Grade 2 Early Reader words first — you can switch grades anytime!`,
    };
  }
  return {
    tier: 2,
    reason: `Nice ${totalCorrect}/${history.length} warm-up — Grade 3 Core is a great launching pad!`,
  };
}

export function submitPlacementAnswer(
  session: PlacementSession,
  selectedWord: string,
): PlacementSession {
  if (session.completed || !session.currentQuestion) return session;

  const q = session.currentQuestion;
  const isCorrect = selectedWord.toLowerCase() === q.correctWord.toLowerCase();
  const nextHistory: PlacementRecord[] = [
    ...session.history,
    { word: q.correctWord, tier: q.tier, correct: isCorrect },
  ];

  const maxTier: DifficultyTier = session.poolByTier[5].length > 0 ? 5 : 4;
  const nextTier = stepAdaptiveTier(session.currentTier, isCorrect, maxTier);
  const consecutiveCorrect = isCorrect ? session.consecutiveCorrect + 1 : 0;
  const consecutiveMissed = isCorrect ? 0 : session.consecutiveMissed + 1;

  const done = nextHistory.length >= session.totalQuestions;
  if (done) {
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

  const nextQuestion = buildNextQuestion(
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
    usedWords: [...session.usedWords, nextQuestion.correctWord.toLowerCase()],
    history: nextHistory,
    currentQuestion: nextQuestion,
    completed: false,
    recommendedTier: nextTier,
  };
}
