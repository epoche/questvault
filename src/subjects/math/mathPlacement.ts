import { estimatePlacementTier, stepAdaptiveTier } from '../../core/placementScoring';
import type { DifficultyTier } from '../../core/types';
import { hydrateDynamicMathSet } from './mathGenerator';
import type { MathQuestSet, MathSkillItem, MathStrand, MathVisualSpec } from './types';

export const MATH_PLACEMENT_QUESTION_COUNT = 8;
export const MATH_PLACEMENT_BONUS_TOKENS = 50;

export interface MathPlacementQuestion {
  index: number;
  tier: DifficultyTier;
  item: MathSkillItem;
  promptText: string;
  visual?: MathVisualSpec;
  correctAnswer: string;
  choices: string[];
  explanation: string;
}

export interface MathPlacementRecord {
  skillLabel: string;
  tier: DifficultyTier;
  correct: boolean;
}

interface PooledMathPlacementItem {
  item: MathSkillItem;
  strand: MathStrand;
}

export interface MathPlacementSession {
  totalQuestions: number;
  currentTier: DifficultyTier;
  consecutiveCorrect: number;
  consecutiveMissed: number;
  usedIds: string[];
  usedStrands: MathStrand[];
  history: MathPlacementRecord[];
  currentQuestion: MathPlacementQuestion | null;
  completed: boolean;
  recommendedTier: DifficultyTier;
  recommendationReason: string;
  poolByTier: Record<DifficultyTier, PooledMathPlacementItem[]>;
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

function buildNextQuestion(
  poolByTier: Record<DifficultyTier, PooledMathPlacementItem[]>,
  tier: DifficultyTier,
  usedIds: string[],
  usedStrands: MathStrand[],
  index: number,
  rng: () => number,
): { question: MathPlacementQuestion; strand: MathStrand } {
  const pool = poolByTier[tier];
  const unused = pool.filter((entry) => !usedIds.includes(entry.item.id));
  const baseCandidates = unused.length > 0 ? unused : pool;
  // Prefer self-contained items whose visuals are visible before answering, and balance strands
  const visiblePreferred = baseCandidates.filter((e) => !e.item.revealVisualOnFeedback);
  const pool1 = visiblePreferred.length > 0 ? visiblePreferred : baseCandidates;
  const freshStrand = pool1.filter((e) => !usedStrands.includes(e.strand));
  const candidates = freshStrand.length > 0 ? freshStrand : pool1;
  const picked = pickRandom(candidates, rng);
  const target = picked.item;

  return {
    strand: picked.strand,
    question: {
      index,
      tier,
      item: target,
      promptText: target.sprintPrompt,
      visual: target.revealVisualOnFeedback ? undefined : target.sprintVisual,
      correctAnswer: target.correctAnswer,
      choices: shuffle([target.correctAnswer, ...target.distractors], rng),
      explanation: target.explanation,
    },
  };
}

export function createMathPlacementSession(
  questSets: MathQuestSet[],
  rng: () => number = Math.random,
): MathPlacementSession {
  const poolByTier: Record<DifficultyTier, PooledMathPlacementItem[]> = {
    1: [],
    2: [],
    3: [],
    4: [],
    5: [],
  };
  for (const rawSet of questSets) {
    const hydrated = hydrateDynamicMathSet(rawSet, rng);
    for (const item of hydrated.items) {
      poolByTier[rawSet.tier].push({ item, strand: item.strand });
    }
  }

  const startTier: DifficultyTier = 2;
  const first = buildNextQuestion(poolByTier, startTier, [], [], 0, rng);

  return {
    totalQuestions: MATH_PLACEMENT_QUESTION_COUNT,
    currentTier: startTier,
    consecutiveCorrect: 0,
    consecutiveMissed: 0,
    usedIds: [first.question.item.id],
    usedStrands: [first.strand],
    history: [],
    currentQuestion: first.question,
    completed: false,
    recommendedTier: startTier,
    recommendationReason: '',
    poolByTier,
    rng,
  };
}

function computeRecommendation(
  history: MathPlacementRecord[],
  maxTier: DifficultyTier,
): { tier: DifficultyTier; reason: string } {
  const totalCorrect = history.filter((h) => h.correct).length;
  const recTier = estimatePlacementTier(history, maxTier);

  if (recTier === 5) {
    return {
      tier: 5,
      reason: `Incredible ${totalCorrect}/${history.length} math warm-up — ready for Grade 6 Pre-Algebra!`,
    };
  }
  if (recTier === 4) {
    return {
      tier: 4,
      reason: `Awesome ${totalCorrect}/${history.length} math warm-up — ready for Grade 5 Mastery!`,
    };
  }
  if (recTier === 3) {
    return {
      tier: 3,
      reason: `Strong ${totalCorrect}/${history.length} score — starting right at Grade 4 Core!`,
    };
  }
  if (recTier === 1) {
    return {
      tier: 1,
      reason: `Let’s build rock-solid Grade 2 Foundations first — you can jump up a grade anytime!`,
    };
  }
  return {
    tier: 2,
    reason: `Nice ${totalCorrect}/${history.length} warm-up — Grade 3 Core is a great launch pad!`,
  };
}

export function submitMathPlacementAnswer(
  session: MathPlacementSession,
  selectedAnswer: string,
): MathPlacementSession {
  if (session.completed || !session.currentQuestion) return session;

  const q = session.currentQuestion;
  const isCorrect = selectedAnswer === q.correctAnswer;
  const nextHistory: MathPlacementRecord[] = [
    ...session.history,
    { skillLabel: q.item.skillLabel, tier: q.tier, correct: isCorrect },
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

  const next = buildNextQuestion(
    session.poolByTier,
    nextTier,
    session.usedIds,
    session.usedStrands,
    nextHistory.length,
    session.rng,
  );

  return {
    ...session,
    currentTier: nextTier,
    consecutiveCorrect,
    consecutiveMissed,
    usedIds: [...session.usedIds, next.question.item.id],
    usedStrands: [...session.usedStrands, next.strand],
    history: nextHistory,
    currentQuestion: next.question,
    completed: false,
    recommendedTier: nextTier,
  };
}
