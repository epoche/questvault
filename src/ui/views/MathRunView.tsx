import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Coins,
  Flame,
  Languages,
  Lightbulb,
  RotateCcw,
  ShoppingBag,
  Volume2,
} from 'lucide-react';
import { audioService } from '../../core/audio';
import {
  applyQuestRewardMultiplier,
  calculateQuestionTokens,
  type QuestRewardPolicy,
} from '../../core/economy';
import type { WordOutcomeInput } from '../../core/mastery';
import { PACK_COST } from '../../core/packs';
import type { RunSummary } from '../../core/types';
import { buildMathCoachPlan } from '../../subjects/math/mathCoach';
import { buildMathRun } from '../../subjects/math/mathEngine';
import { getMathZhTerm } from '../../subjects/math/mathZhTerms';
import type { MathZhWordProblemBridge } from '../../subjects/math/mathZhWordProblems';
import type {
  MathChallengeQuestion,
  MathQuestSet,
  MathSprintQuestion,
  MathVisualSpec,
} from '../../subjects/math/types';
import { CollectibleArt } from '../artwork/CollectibleArt';
import { MathVisual } from '../artwork/MathVisual';
import { GuidedModeToggle } from '../components/GuidedModeToggle';
import { MathText } from '../components/MathText';
import { MathScratchpadOverlay } from '../components/MathScratchpadOverlay';
import { RewardPolicyBanner } from '../components/RewardPolicyBanner';
import { useGuidedTelemetry } from '../hooks/useGuidedTelemetry';
import { useSafeTimers } from '../hooks/useSafeTimers';
import { useChildLabels } from '../i18n/ChildLangContext';

type MathStage = 'concept' | 'sprint' | 'challenge' | 'complete';

export interface MathCompletionPayload {
  summary: RunSummary;
  wordOutcomes: WordOutcomeInput[];
  rawTokensEarned?: number;
}

interface MathRunViewProps {
  questSet: MathQuestSet;
  equippedCollectibleId: string;
  currentTotalTokens: number;
  rewardPolicy?: QuestRewardPolicy;
  onExit: () => void;
  onRecordPartialMastery?: (outcomes: WordOutcomeInput[]) => void;
  onCompleteRun: (payload: MathCompletionPayload) => void;
  onGoToMarket: () => void;
}

const CHOICE_KEYS = ['1', '2', '3', '4'];
const ARCADE_TILES = [
  { bg: '#2563EB', border: '#1E40AF' },
  { bg: '#0D9488', border: '#115E59' },
  { bg: '#EA580C', border: '#9A3412' },
  { bg: '#9333EA', border: '#6B21A8' },
];

export const MathRunView: React.FC<MathRunViewProps> = ({
  questSet,
  equippedCollectibleId,
  currentTotalTokens,
  rewardPolicy,
  onExit,
  onRecordPartialMastery,
  onCompleteRun,
  onGoToMarket,
}) => {
  const prefersReduced = Boolean(useReducedMotionConfig());
  const { isZh, t } = useChildLabels();
  const { assisted, assistedRef, toggleAssisted, getDurationSec } = useGuidedTelemetry();
  const { scheduleTimeout, clearAll: clearAllTimers, unmountedRef: isUnmountedRef } = useSafeTimers();
  const plan = useMemo(() => buildMathRun(questSet), [questSet]);
  const multiplier = questSet.tokenMultiplier ?? 1;
  const [lockedPolicy] = useState<QuestRewardPolicy | undefined>(() => rewardPolicy);
  const policyMult = lockedPolicy?.multiplier ?? 1;

  const [stage, setStage] = useState<MathStage>('concept');
  const [conceptIdx, setConceptIdx] = useState(0);
  const [showZhTermBridge, setShowZhTermBridge] = useState<boolean>(isZh);
  const supportsZhWordBridge = questSet.tier >= 3;
  const [showZhWordProblem, setShowZhWordProblem] = useState<boolean>(isZh && supportsZhWordBridge);
  const [zhBridgeBuilder, setZhBridgeBuilder] = useState<
    ((unitId: string, promptText: string) => MathZhWordProblemBridge) | null
  >(null);
  const awardedConceptRef = useRef<Set<number>>(new Set());
  const partialSavedRef = useRef(false);
  const completedRef = useRef(false);
  const answeringRef = useRef(false);

  // Auto-open Taiwan textbook glossary bridge when child switches to zh-TW immersion mode
  useEffect(() => {
    if (isZh) {
      setShowZhTermBridge(true);
      if (supportsZhWordBridge) setShowZhWordProblem(true);
    }
  }, [isZh, supportsZhWordBridge]);

  // Lazily load Wave 3 Taiwan Math-Zh word-problem translator only when needed (0 bytes in main index)
  useEffect(() => {
    if (!supportsZhWordBridge || !showZhWordProblem || zhBridgeBuilder) return;
    let active = true;
    void import('../../subjects/math/mathZhWordProblems')
      .then((mod) => {
        if (active) setZhBridgeBuilder(() => mod.buildMathZhWordProblemBridge);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [supportsZhWordBridge, showZhWordProblem, zhBridgeBuilder]);

  const [sprintQueue, setSprintQueue] = useState<
    { question: MathSprintQuestion; requeued: boolean }[]
  >(() => plan.sprintQuestions.map((question) => ({ question, requeued: false })));

  const [challengeQueue, setChallengeQueue] = useState<
    { question: MathChallengeQuestion; requeued: boolean }[]
  >(() => plan.challengeQuestions.map((question) => ({ question, requeued: false })));

  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [tokensEarned, setTokensEarned] = useState(0);
  const [cleanCount, setCleanCount] = useState(0);
  const [attemptCount, setAttemptCount] = useState(0);
  const [outcomes, setOutcomes] = useState<WordOutcomeInput[]>([]);
  const [chestTokens, setChestTokens] = useState(0);

  // Wave E2: 3-Stage Anti-Spoiler Step-by-Step Coach Ladder
  const [coachStep, setCoachStep] = useState<0 | 1 | 2>(0);
  const [eliminatedChoices, setEliminatedChoices] = useState<string[]>([]);
  const [missedCurrentOnce, setMissedCurrentOnce] = useState(false);
  const [scratchpadOpenSignal, setScratchpadOpenSignal] = useState(0);
  const [questionTurn, setQuestionTurn] = useState(0);

  const [feedback, setFeedback] = useState<{
    kind: 'correct' | 'requeue';
    stageKind: 'sprint' | 'challenge';
    answer: string;
    explanation: string;
    visual?: MathVisualSpec;
    gain: number;
    canContinue: boolean;
  } | null>(null);

  const currentConcept = plan.conceptItems[conceptIdx];
  const currentSprint = sprintQueue[0];
  const currentChallenge = challengeQueue[0];

  const resetCoachForNextQuestion = () => {
    setCoachStep(0);
    setEliminatedChoices([]);
    setMissedCurrentOnce(false);
    setScratchpadOpenSignal(0);
    setQuestionTurn((n) => n + 1);
  };

  const activeCoachPlan = useMemo(() => {
    if (stage === 'sprint' && currentSprint) {
      return buildMathCoachPlan({
        setId: questSet.id,
        setTitle: questSet.title,
        item: currentSprint.question.item,
        promptText: currentSprint.question.promptText,
        correctAnswer: currentSprint.question.correctAnswer,
        rawExplanation: currentSprint.question.explanation,
      });
    }
    if (stage === 'challenge' && currentChallenge) {
      return buildMathCoachPlan({
        setId: questSet.id,
        setTitle: questSet.title,
        item: currentChallenge.question.item,
        promptText: currentChallenge.question.promptText,
        correctAnswer: currentChallenge.question.correctAnswer,
        rawExplanation: currentChallenge.question.stepHint,
      });
    }
    return null;
  }, [stage, currentSprint, currentChallenge, questSet.id, questSet.title]);

  const handleRequestNextClue = () => {
    if (feedback) return;
    if (coachStep === 0) {
      setCoachStep(1);
    } else if (coachStep === 1) {
      setCoachStep(2);
      setScratchpadOpenSignal((n) => n + 1);
    }
  };

  const handleCoachRevealSolution = (stageKind: 'sprint' | 'challenge') => {
    if (feedback || answeringRef.current) return;
    const q = stageKind === 'sprint' ? currentSprint?.question : currentChallenge?.question;
    if (!q) return;
    answeringRef.current = true;
    setCombo(0);
    if (!missedCurrentOnce) {
      setMissedCurrentOnce(true);
      setAttemptCount((n) => n + 1);
      setOutcomes((prev) => [
        ...prev,
        {
          word: q.item.skillLabel,
          subjectId: 'math',
          tier: q.item.tier,
          outcome: 'missed',
        },
      ]);
    }
    audioService.playNudge();
    setFeedback({
      kind: 'requeue',
      stageKind,
      answer: q.correctAnswer,
      explanation: stageKind === 'sprint' ? (q as MathSprintQuestion).explanation : (q as MathChallengeQuestion).stepHint,
      visual: q.visual,
      gain: 0,
      canContinue: false,
    });
    scheduleTimeout(() => {
      setFeedback((cur) => (cur ? { ...cur, canContinue: true } : null));
    }, 550);
  };

  const handleExitWithMastery = () => {
    clearAllTimers();
    audioService.stopSpeech();
    if (stage !== 'complete' && outcomes.length > 0 && !partialSavedRef.current) {
      partialSavedRef.current = true;
      const tagged = assistedRef.current
        ? outcomes.map((o) => ({ ...o, assisted: true }))
        : outcomes;
      onRecordPartialMastery?.(tagged);
    }
    onExit();
  };

  const finishMathRun = (
    finalRunningTokens: number,
    finalMaxCombo: number,
    finalClean: number,
    finalAttempts: number,
    finalOutcomes: WordOutcomeInput[],
  ) => {
    if (completedRef.current || isUnmountedRef.current) return;
    completedRef.current = true;
    partialSavedRef.current = true;
    const bonus = Math.round(25 * multiplier);
    const rawTotal = finalRunningTokens + bonus;
    const awardedTotal = applyQuestRewardMultiplier(rawTotal, policyMult, lockedPolicy?.maxTokensCap);
    const awardedChest = applyQuestRewardMultiplier(bonus, policyMult, lockedPolicy?.maxTokensCap);
    const accuracyPct = finalAttempts > 0 ? Math.round((finalClean / finalAttempts) * 100) : 100;
    const nowIso = new Date().toISOString();

    setChestTokens(awardedChest);
    setTokensEarned(rawTotal);
    audioService.playChest();

    onCompleteRun({
      summary: {
        id: `mrun-${Date.now().toString(36)}`,
        subjectId: 'math',
        questSetId: questSet.id,
        questSetTitle: questSet.title,
        tokensEarned: awardedTotal,
        maxCombo: finalMaxCombo,
        accuracyPct,
        completedAt: nowIso,
        tier: questSet.tier,
        durationSec: getDurationSec(),
        ...(assistedRef.current ? { assisted: true } : {}),
      },
      wordOutcomes: assistedRef.current
        ? finalOutcomes.map((o) => ({ ...o, assisted: true }))
        : finalOutcomes,
      rawTokensEarned: rawTotal,
    });

    setStage('complete');
  };

  const handleConceptNext = (idx: number = conceptIdx) => {
    if (awardedConceptRef.current.has(idx)) return;
    awardedConceptRef.current.add(idx);
    audioService.playToken();
    setTokensEarned((tVal) => tVal + Math.round(1 * multiplier));
    if (idx + 1 < plan.conceptItems.length) {
      setConceptIdx(idx + 1);
    } else {
      resetCoachForNextQuestion();
      setStage('sprint');
    }
  };

  const handleAdvanceAfterMiss = () => {
    if (!feedback || feedback.kind !== 'requeue' || !feedback.canContinue || !answeringRef.current) return;
    const stageKind = feedback.stageKind;
    answeringRef.current = false;
    setFeedback(null);
    resetCoachForNextQuestion();
    if (stageKind === 'sprint') {
      setSprintQueue((prev) => {
        const [head, ...rest] = prev;
        if (!head) return prev;
        return [...rest, { question: head.question, requeued: true }];
      });
    } else {
      setChallengeQueue((prev) => {
        const [head, ...rest] = prev;
        if (!head) return prev;
        return [...rest, { question: head.question, requeued: true }];
      });
    }
  };

  const handleSprintPick = (choice: string) => {
    if (!currentSprint || feedback || answeringRef.current) return;
    if (eliminatedChoices.includes(choice)) return;
    const { question, requeued } = currentSprint;
    const isCorrect = choice === question.correctAnswer;
    const nextAttempts = attemptCount + 1;
    setAttemptCount(nextAttempts);

    if (isCorrect) {
      answeringRef.current = true;
      const hadPriorMiss = requeued || missedCurrentOnce;
      const nextCombo = hadPriorMiss ? 0 : combo + 1;
      const gain = Math.round(calculateQuestionTokens(hadPriorMiss ? 2 : 5, nextCombo) * multiplier);
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      setTokensEarned((tVal) => tVal + gain);
      if (!hadPriorMiss) {
        setCleanCount((n) => n + 1);
        setOutcomes((prev) => [
          ...prev,
          {
            word: question.item.skillLabel,
            subjectId: 'math',
            tier: question.item.tier,
            outcome: 'clean',
          },
        ]);
      }
      audioService.playCorrect(nextCombo);
      setFeedback({
        kind: 'correct',
        stageKind: 'sprint',
        answer: question.correctAnswer,
        explanation: question.explanation,
        gain,
        canContinue: false,
      });

      const isLastSprint = sprintQueue.length <= 1;
      scheduleTimeout(() => {
        answeringRef.current = false;
        setFeedback(null);
        resetCoachForNextQuestion();
        setSprintQueue((prev) => prev.slice(1));
        if (isLastSprint) setStage('challenge');
      }, 720);
    } else {
      setCombo(0);
      if (!missedCurrentOnce) {
        setMissedCurrentOnce(true);
        setOutcomes((prev) => [
          ...prev,
          {
            word: question.item.skillLabel,
            subjectId: 'math',
            tier: question.item.tier,
            outcome: 'missed',
          },
        ]);
      }
      audioService.playNudge();

      // Wave E2 Coach Ladder: 1st/2nd miss offers non-spoiler clue & lets child retry while >=2 choices remain
      const remainingChoicesAfterMiss =
        question.choices.length - (eliminatedChoices.includes(choice) ? eliminatedChoices.length : eliminatedChoices.length + 1);
      if (coachStep < 2 && remainingChoicesAfterMiss >= 2) {
        const nextStep: 1 | 2 = coachStep === 0 ? 1 : 2;
        setEliminatedChoices((prev) => (prev.includes(choice) ? prev : [...prev, choice]));
        setCoachStep(nextStep);
        if (nextStep === 2) {
          setScratchpadOpenSignal((n) => n + 1);
        }
        return;
      }

      // Already saw Clue 2 -> reveal full solution and re-queue for mastery
      answeringRef.current = true;
      setFeedback({
        kind: 'requeue',
        stageKind: 'sprint',
        answer: question.correctAnswer,
        explanation: question.explanation,
        visual: question.visual,
        gain: 0,
        canContinue: false,
      });

      scheduleTimeout(() => {
        setFeedback((cur) => (cur ? { ...cur, canContinue: true } : null));
      }, 800);
    }
  };

  const handleChallengePick = (choice: string) => {
    if (!currentChallenge || feedback || answeringRef.current) return;
    if (eliminatedChoices.includes(choice)) return;
    const { question, requeued } = currentChallenge;
    const isCorrect = choice === question.correctAnswer;
    const nextAttempts = attemptCount + 1;
    setAttemptCount(nextAttempts);

    if (isCorrect) {
      answeringRef.current = true;
      const hadPriorMiss = requeued || missedCurrentOnce;
      const nextCombo = hadPriorMiss ? 0 : combo + 1;
      const nextMaxCombo = Math.max(maxCombo, nextCombo);
      const gain = Math.round(calculateQuestionTokens(hadPriorMiss ? 3 : 6, nextCombo) * multiplier);
      const nextTokens = tokensEarned + gain;
      const nextClean = hadPriorMiss ? cleanCount : cleanCount + 1;
      const nextOutcomes: WordOutcomeInput[] = hadPriorMiss
        ? outcomes
        : [
            ...outcomes,
            {
              word: question.item.skillLabel,
              subjectId: 'math',
              tier: question.item.tier,
              outcome: 'clean',
            },
          ];

      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      setTokensEarned(nextTokens);
      setCleanCount(nextClean);
      setOutcomes(nextOutcomes);
      audioService.playCorrect(nextCombo);
      setFeedback({
        kind: 'correct',
        stageKind: 'challenge',
        answer: question.correctAnswer,
        explanation: question.stepHint,
        gain,
        canContinue: false,
      });

      const isLast = challengeQueue.length <= 1;
      scheduleTimeout(() => {
        if (isUnmountedRef.current) return;
        answeringRef.current = false;
        setFeedback(null);
        resetCoachForNextQuestion();
        if (isLast) {
          setChallengeQueue([]);
          finishMathRun(nextTokens, nextMaxCombo, nextClean, nextAttempts, nextOutcomes);
        } else {
          setChallengeQueue((prev) => prev.slice(1));
        }
      }, 800);
    } else {
      setCombo(0);
      if (!missedCurrentOnce) {
        setMissedCurrentOnce(true);
        setOutcomes((prev) => [
          ...prev,
          {
            word: question.item.skillLabel,
            subjectId: 'math',
            tier: question.item.tier,
            outcome: 'missed',
          },
        ]);
      }
      audioService.playNudge();

      // Wave E2 Coach Ladder: step through Clue 1 -> Clue 2 + Scratchpad while >=2 choices remain
      const remainingChoicesAfterMiss =
        question.choices.length - (eliminatedChoices.includes(choice) ? eliminatedChoices.length : eliminatedChoices.length + 1);
      if (coachStep < 2 && remainingChoicesAfterMiss >= 2) {
        const nextStep: 1 | 2 = coachStep === 0 ? 1 : 2;
        setEliminatedChoices((prev) => (prev.includes(choice) ? prev : [...prev, choice]));
        setCoachStep(nextStep);
        if (nextStep === 2) {
          setScratchpadOpenSignal((n) => n + 1);
        }
        return;
      }

      answeringRef.current = true;
      setFeedback({
        kind: 'requeue',
        stageKind: 'challenge',
        answer: question.correctAnswer,
        explanation: question.stepHint,
        visual: question.visual,
        gain: 0,
        canContinue: false,
      });

      scheduleTimeout(() => {
        setFeedback((cur) => (cur ? { ...cur, canContinue: true } : null));
      }, 800);
    }
  };

  const onKeyDownRef = useRef<(e: KeyboardEvent) => void>(() => {});
  onKeyDownRef.current = (e: KeyboardEvent) => {
    if (stage === 'complete') return;
    const tag = (document.activeElement as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (feedback?.kind === 'requeue' && feedback.canContinue && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      handleAdvanceAfterMiss();
      return;
    }

    if (feedback) return;

    if (stage === 'concept' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      handleConceptNext(conceptIdx);
      return;
    }

    const idx = CHOICE_KEYS.indexOf(e.key);
    if (idx === -1) return;

    if (stage === 'sprint' && currentSprint?.question.choices[idx]) {
      e.preventDefault();
      handleSprintPick(currentSprint.question.choices[idx]);
    } else if (stage === 'challenge' && currentChallenge?.question.choices[idx]) {
      e.preventDefault();
      handleChallengePick(currentChallenge.question.choices[idx]);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => onKeyDownRef.current(e);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const stageStep = stage === 'concept' ? 0 : stage === 'sprint' ? 1 : stage === 'challenge' ? 2 : 3;

  const renderCoachCard = (stageKind: 'sprint' | 'challenge') => {
    if (coachStep === 0 || feedback || !activeCoachPlan) return null;
    return (
      <div
        data-testid="math-coach-card"
        className="rounded-2xl border-2 border-[#F59E0B] bg-[#FFFBEB] p-3.5 sm:p-4 space-y-2.5 text-left"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#92400E]">
            <Lightbulb className="h-4 w-4 text-[#D97706]" />
            <span>
              {isZh
                ? coachStep === 1
                  ? '解題教練 · 線索 1（先抓關鍵條件）'
                  : '解題教練 · 線索 2（算式骨架＋計算紙已開啟）'
                : coachStep === 1
                  ? 'Math Coach · Clue 1 (Key Idea)'
                  : 'Math Coach · Clue 2 (Formula Skeleton + Scratchpad)'}
            </span>
          </div>
          {eliminatedChoices.length > 0 && (
            <span className="rounded-full bg-[#FEF3C7] border border-[#FCD34D] px-2.5 py-0.5 text-[11px] font-extrabold text-[#B45309]">
              {t('Try another choice!', '排除錯選項，再試一次！')}
            </span>
          )}
        </div>

        <p
          data-testid="math-coach-clue-1"
          className="text-xs sm:text-sm font-bold text-[#78350F] leading-relaxed"
        >
          💡 <MathText text={isZh ? activeCoachPlan.clue1Zh : activeCoachPlan.clue1En} />
        </p>

        {coachStep >= 2 && (
          <p
            data-testid="math-coach-clue-2"
            className="rounded-xl border border-[#FDE68A] bg-white px-3 py-2 text-xs sm:text-sm font-extrabold text-[#92400E] leading-relaxed"
          >
            📐 <MathText text={isZh ? activeCoachPlan.clue2Zh : activeCoachPlan.clue2En} />
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {coachStep === 1 && (
            <button
              type="button"
              data-testid="math-coach-step2-btn"
              onClick={handleRequestNextClue}
              className="qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#F59E0B] px-3 py-1.5 text-xs font-extrabold text-[#1C1917]"
            >
              <span>{t('Clue 2: Formula + Scratchpad', '看線索 2：算式骨架＋開計算紙')}</span>
            </button>
          )}
          <button
            type="button"
            data-testid="math-coach-reveal-btn"
            onClick={() => handleCoachRevealSolution(stageKind)}
            className="qv-btn inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#E5DFD3] bg-white px-3 py-1.5 text-xs font-extrabold text-[#57534E]"
          >
            <span>{t('Show Full Solution', '直接看完整解析')}</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Compact Arcade HUD */}
      <div className="qv-surface rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExitWithMastery}
            className="qv-btn inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-sm font-bold text-[#57534E] hover:bg-[#F3EFE7]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t('Exit', '離開')}</span>
          </button>
          {stage !== 'complete' && (
            <GuidedModeToggle assisted={assisted} onToggle={toggleAssisted} lang={isZh ? 'zh' : 'en'} />
          )}
          {stage !== 'complete' && (
            <button
              type="button"
              data-testid="math-zh-term-toggle"
              aria-pressed={showZhTermBridge}
              onClick={() => setShowZhTermBridge((v) => !v)}
              className={`qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-extrabold transition-colors ${
                showZhTermBridge
                  ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]'
                  : 'border-[#E5DFD3] bg-[#FAF7F2] text-[#57534E] hover:border-[#2563EB]'
              }`}
            >
              <span>📘 中文術語：{showZhTermBridge ? '開' : '關'}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 text-xs font-extrabold">
          {[
            { num: 0, label: t('Visuals', '圖像概念') },
            { num: 1, label: t('Sprint', '快答衝刺') },
            { num: 2, label: t('Word Probs', '應用挑戰') },
          ].map((s) => (
            <span
              key={s.num}
              className={`rounded-full px-2.5 py-1 transition-colors ${
                stageStep === s.num
                  ? 'bg-[#2563EB] text-white'
                  : stageStep > s.num
                    ? 'bg-[#ECFDF5] text-[#047857]'
                    : 'bg-[#F3EFE7] text-[#78716C]'
              }`}
            >
              {s.label}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2 tabular-nums">
          {multiplier > 1 && (
            <span className="rounded-full bg-[#E11D48] px-2 py-0.5 text-xs font-extrabold text-white">
              {multiplier}×
            </span>
          )}
          {combo >= 2 && (
            <motion.span
              key={combo}
              initial={prefersReduced ? false : { scale: 0.8 }}
              animate={{ scale: 1 }}
              className="inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] border border-[#F97316] px-2.5 py-1 text-xs font-extrabold text-[#C2410C]"
            >
              <Flame className="h-3.5 w-3.5 fill-current text-[#EA580C]" />
              {combo}×
            </motion.span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#1C1917] px-3 py-1 text-sm font-extrabold">
            <Coins className="h-3.5 w-3.5 text-[#D97706]" />
            +{applyQuestRewardMultiplier(tokensEarned, policyMult, lockedPolicy?.maxTokensCap)}
          </span>
        </div>
      </div>

      {showZhTermBridge && stage !== 'complete' && (
        <div
          data-testid="math-zh-bridge-banner"
          className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#1E40AF] space-y-1.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              📘 台灣 108 課本對照：{getMathZhTerm(questSet.id) ?? questSet.title}
            </span>
            <span className="text-[11px] font-semibold text-[#1D4ED8]">
              20% off＝打八折 · Perimeter＝周長 · Area＝面積
            </span>
          </div>
          {activeCoachPlan && activeCoachPlan.glossaryPairs.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {activeCoachPlan.glossaryPairs.map((pair) => (
                <span
                  key={pair.en}
                  className="rounded-full border border-[#93C5FD] bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#1E3A8A]"
                >
                  {pair.en} ＝ {pair.zh}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <RewardPolicyBanner policy={lockedPolicy} lang={isZh ? 'zh' : 'en'} />

      <AnimatePresence mode="wait">
        {/* STAGE 0: VISUAL CONCEPT CARD (TEACH FIRST) */}
        {stage === 'concept' && currentConcept && (
          <motion.section
            key={`mc-${conceptIdx}`}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -6 }}
            transition={{ duration: 0.12 }}
            className="qv-surface rounded-3xl p-6 sm:p-8 text-center space-y-5"
          >
            <div className="flex items-center justify-between text-xs font-extrabold text-[#57534E] tabular-nums">
              <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-[#1D4ED8]">
                {t('Visual Trick', '圖像秘訣')} · {conceptIdx + 1}/{plan.conceptItems.length}
              </span>
              <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-[#B45309]">
                +{Math.round(1 * multiplier)} {t('Token', '代幣')}
              </span>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
                  <MathText text={currentConcept.conceptTitle} />
                </h1>
                {(() => {
                  const zhTerm = getMathZhTerm(questSet.id, currentConcept.conceptTitle);
                  return zhTerm ? (
                    <p
                      data-testid="math-concept-zh-term"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#DBEAFE] bg-[#F8FAFC] px-3 py-0.5 text-xs sm:text-sm font-bold text-[#1E40AF]"
                    >
                      <span aria-hidden="true">📘</span>
                      <span>台灣課本對照：{zhTerm}</span>
                    </p>
                  ) : null;
                })()}
              </div>

              <div className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FAF7F2] p-4">
                <MathVisual spec={currentConcept.visual} revealed />
              </div>

              <span className="inline-block rounded-2xl bg-[#FEF3C7] border-2 border-[#F59E0B] px-5 py-2.5 font-display text-lg sm:text-xl font-extrabold text-[#92400E] tabular-nums">
                <MathText text={currentConcept.conceptFormula} />
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleConceptNext(conceptIdx)}
              className="qv-arcade-btn inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#059669] px-8 py-4 font-display text-lg font-extrabold text-white"
              style={{ borderBottomColor: '#065F46' }}
            >
              <span>
                {conceptIdx + 1 < plan.conceptItems.length
                  ? t('Got It! Next Trick', '看懂了！下一個秘訣')
                  : t('Ready! Start Sprint!', '準備好了！開始快答衝刺')}
              </span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </motion.section>
        )}

        {/* STAGE 1: MATH SPRINT */}
        {stage === 'sprint' && currentSprint && (
          <motion.section
            key={`${currentSprint.question.id}-${sprintQueue.length}-${currentSprint.requeued}-${questionTurn}`}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: -10 }}
            transition={{ duration: 0.12 }}
            className="qv-surface rounded-3xl p-5 sm:p-7 space-y-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={feedback?.kind === 'correct' ? 'qv-hop' : 'qv-float'}>
                  <CollectibleArt
                    id={equippedCollectibleId}
                    size={52}
                    className="border-2 border-[#1C1917]"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="font-display text-lg font-extrabold">
                      {t('Math Sprint', '數學快答衝刺')}
                    </h1>
                    {currentSprint.requeued && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-extrabold text-[#B45309]">
                        <RotateCcw className="h-3 w-3" />
                        {t('Retry', '再戰一題')}
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-[#57534E] tabular-nums">
                    {isZh ? `剩餘 ${sprintQueue.length} 題` : `${sprintQueue.length} left`}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {supportsZhWordBridge && (
                  <button
                    type="button"
                    data-testid="math-zh-toggle"
                    onClick={() => setShowZhWordProblem((v) => !v)}
                    className={`qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-full border-2 px-3 py-1.5 text-xs font-extrabold transition-colors ${
                      showZhWordProblem
                        ? 'border-[#1C1917] bg-[#FEF3C7] text-[#92400E]'
                        : 'border-[#E7E2D8] bg-[#FAF7F2] text-[#44403C]'
                    }`}
                  >
                    <Languages className="h-3.5 w-3.5" />
                    <span>{showZhWordProblem ? '🇺🇸 英文算理' : '🇹🇼 台灣月考中文題'}</span>
                  </button>
                )}
                {coachStep < 2 && !feedback && (
                  <button
                    type="button"
                    data-testid="math-coach-hint-btn"
                    onClick={handleRequestNextClue}
                    className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-full border border-[#F59E0B] bg-[#FFFBEB] px-3 py-1.5 text-xs font-extrabold text-[#B45309]"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>
                      {coachStep === 0
                        ? t('Clue 1', '提示線索 1')
                        : t('Clue 2', '提示線索 2')}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const zh =
                      showZhWordProblem && zhBridgeBuilder
                        ? zhBridgeBuilder(questSet.id, currentSprint.question.promptText).zhPrompt
                        : null;
                    if (zh) audioService.speak(zh, 'zh-TW');
                    else audioService.speak(currentSprint.question.promptText, 'en-US');
                  }}
                  aria-label="Read math problem aloud"
                  className="qv-btn inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#E7E2D8] bg-[#FAF7F2] text-[#2563EB]"
                >
                  <Volume2 className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-[#FAF7F2] border-2 border-[#E7E2D8] p-5 space-y-4">
              {supportsZhWordBridge && showZhWordProblem && zhBridgeBuilder ? (
                (() => {
                  const zhBridge = zhBridgeBuilder(questSet.id, currentSprint.question.promptText);
                  return (
                    <div
                      data-testid="math-zh-prompt-box"
                      className="rounded-2xl border-2 border-[#FDE68A] bg-[#FFFBEB] p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-2 py-0.5 text-[11px] font-extrabold text-[#92400E]">
                          🇹🇼 台灣月考中文題
                        </span>
                        {zhBridge.examKeywordsZh.map((kw) => (
                          <span
                            key={kw}
                            className="rounded-full bg-white border border-[#FDE68A] px-2 py-0.5 text-[11px] font-bold text-[#78350F]"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                      <p className="font-display text-lg sm:text-xl font-extrabold text-[#1C1917] leading-snug tabular-nums">
                        <MathText text={zhBridge.zhPrompt} />
                      </p>
                      <p className="text-xs font-bold text-[#92400E] leading-relaxed">
                        🧭 {zhBridge.examTipZh}
                      </p>
                      <p className="text-xs font-semibold text-[#78716C] border-t border-[#FDE68A] pt-1.5">
                        🇺🇸 <MathText text={currentSprint.question.promptText} />
                      </p>
                    </div>
                  );
                })()
              ) : (
                <p className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917] leading-snug tabular-nums">
                  <MathText text={currentSprint.question.promptText} />
                </p>
              )}

              {(() => {
                const sprintVisualToShow = feedback
                  ? currentSprint.question.visual
                  : currentSprint.question.revealVisualOnFeedback
                    ? undefined
                    : currentSprint.question.visual;
                if (!sprintVisualToShow) return null;
                return (
                  <div className="rounded-xl bg-white border border-[#E7E2D8] p-3">
                    <MathVisual spec={sprintVisualToShow} revealed={Boolean(feedback)} />
                  </div>
                );
              })()}

              {renderCoachCard('sprint')}

              <MathScratchpadOverlay
                resetKey={`sprint-${currentSprint.question.id}-${questionTurn}`}
                language={isZh ? 'zh' : 'en'}
                openSignal={scratchpadOpenSignal}
              />

              {feedback && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div
                    className={`inline-flex items-center gap-2 rounded-2xl px-3.5 py-1.5 text-sm font-extrabold tabular-nums ${
                      feedback.kind === 'correct'
                        ? 'bg-[#ECFDF5] text-[#047857]'
                        : 'bg-[#FFF1F2] text-[#BE123C]'
                    }`}
                  >
                    {feedback.kind === 'correct' ? (
                      isZh ? `+${feedback.gain} 代幣！` : `+${feedback.gain} Tokens!`
                    ) : (
                      <MathText text={`${feedback.answer} · ${feedback.explanation}`} />
                    )}
                  </div>

                  {feedback.kind === 'requeue' && (
                    <button
                      type="button"
                      disabled={!feedback.canContinue}
                      onClick={handleAdvanceAfterMiss}
                      className="qv-arcade-btn inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#1C1917] px-4 py-2 text-sm font-extrabold text-white disabled:opacity-45"
                    >
                      <span>{t('Got It, Next', '看懂了，下一題')}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {currentSprint.question.choices.map((choice, idx) => {
                const theme = ARCADE_TILES[idx % ARCADE_TILES.length];
                const isAnswer = feedback && choice === currentSprint.question.correctAnswer;
                const isEliminated = !feedback && eliminatedChoices.includes(choice);
                return (
                  <button
                    key={choice}
                    type="button"
                    disabled={Boolean(feedback) || isEliminated}
                    onClick={() => handleSprintPick(choice)}
                    className="qv-arcade-btn flex items-center justify-between gap-3 rounded-2xl border-2 border-[#1C1917] px-5 py-3.5 text-left font-display text-xl font-extrabold text-white tabular-nums disabled:cursor-default"
                    style={{
                      backgroundColor: isAnswer ? '#059669' : isEliminated ? '#94A3B8' : theme.bg,
                      borderBottomColor: isAnswer
                        ? '#065F46'
                        : isEliminated
                          ? '#64748B'
                          : theme.border,
                      opacity: (feedback && !isAnswer) || isEliminated ? 0.42 : 1,
                    }}
                  >
                    <span className={isEliminated ? 'line-through' : ''}>
                      <MathText text={choice} />
                    </span>
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-black/20 text-xs font-extrabold">
                      {CHOICE_KEYS[idx]}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.section>
        )}

        {/* STAGE 2: WORD PROBLEM CHALLENGE */}
        {stage === 'challenge' && currentChallenge && (
          <motion.section
            key={`${currentChallenge.question.id}-${challengeQueue.length}-${currentChallenge.requeued}-${questionTurn}`}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: -16 }}
            transition={{ duration: 0.18 }}
            className="qv-surface rounded-3xl p-5 sm:p-7 space-y-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={feedback?.kind === 'correct' ? 'qv-hop' : 'qv-float'}>
                  <CollectibleArt
                    id={equippedCollectibleId}
                    size={52}
                    className="border-2 border-[#1C1917]"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="font-display text-lg font-extrabold">
                      {t('Word Problem Boss!', '應用題大魔王！')}
                    </h1>
                    {currentChallenge.requeued && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-extrabold text-[#B45309]">
                        <RotateCcw className="h-3 w-3" />
                        {t('Retry', '再戰一題')}
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-[#57534E] tabular-nums">
                    {isZh
                      ? `剩餘 ${challengeQueue.length} 題 · 過關寶箱 +${Math.round(25 * multiplier)}`
                      : `${challengeQueue.length} left · +${Math.round(25 * multiplier)} Chest ahead`}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {supportsZhWordBridge && (
                  <button
                    type="button"
                    data-testid="math-zh-toggle"
                    onClick={() => setShowZhWordProblem((v) => !v)}
                    className={`qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-full border-2 px-3 py-1.5 text-xs font-extrabold transition-colors ${
                      showZhWordProblem
                        ? 'border-[#1C1917] bg-[#FEF3C7] text-[#92400E]'
                        : 'border-[#E7E2D8] bg-[#FAF7F2] text-[#44403C]'
                    }`}
                  >
                    <Languages className="h-3.5 w-3.5" />
                    <span>{showZhWordProblem ? '🇺🇸 英文算理' : '🇹🇼 台灣月考中文題'}</span>
                  </button>
                )}
                {coachStep < 2 && !feedback && (
                  <button
                    type="button"
                    data-testid="math-coach-hint-btn"
                    onClick={handleRequestNextClue}
                    className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-full border border-[#F59E0B] bg-[#FFFBEB] px-3 py-1.5 text-xs font-extrabold text-[#B45309]"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>
                      {coachStep === 0
                        ? t('Clue 1', '提示線索 1')
                        : t('Clue 2', '提示線索 2')}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const zh =
                      showZhWordProblem && zhBridgeBuilder
                        ? zhBridgeBuilder(questSet.id, currentChallenge.question.promptText).zhPrompt
                        : null;
                    if (zh) audioService.speak(zh, 'zh-TW');
                    else audioService.speak(currentChallenge.question.promptText, 'en-US');
                  }}
                  aria-label="Read word problem aloud"
                  className="qv-btn inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#E7E2D8] bg-[#FAF7F2] text-[#2563EB]"
                >
                  <Volume2 className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-[#EFF6FF] border-2 border-[#BFDBFE] p-5 space-y-4">
              {supportsZhWordBridge && showZhWordProblem && zhBridgeBuilder ? (
                (() => {
                  const zhBridge = zhBridgeBuilder(questSet.id, currentChallenge.question.promptText);
                  return (
                    <div
                      data-testid="math-zh-prompt-box"
                      className="rounded-2xl border-2 border-[#FDE68A] bg-[#FFFBEB] p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-2 py-0.5 text-[11px] font-extrabold text-[#92400E]">
                          🇹🇼 台灣月考中文題
                        </span>
                        {zhBridge.examKeywordsZh.map((kw) => (
                          <span
                            key={kw}
                            className="rounded-full bg-white border border-[#FDE68A] px-2 py-0.5 text-[11px] font-bold text-[#78350F]"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                      <p className="font-display text-lg sm:text-xl font-extrabold text-[#1C1917] leading-snug">
                        <MathText text={zhBridge.zhPrompt} />
                      </p>
                      <p className="text-xs font-bold text-[#92400E] leading-relaxed">
                        🧭 {zhBridge.examTipZh}
                      </p>
                      <p className="text-xs font-semibold text-[#57534E] border-t border-[#FDE68A] pt-1.5">
                        🇺🇸 <MathText text={currentChallenge.question.promptText} />
                      </p>
                    </div>
                  );
                })()
              ) : (
                <p className="font-display text-lg sm:text-xl font-extrabold text-[#1E3A8A] leading-snug">
                  <MathText text={currentChallenge.question.promptText} />
                </p>
              )}

              {renderCoachCard('challenge')}

              <MathScratchpadOverlay
                resetKey={`boss-${currentChallenge.question.id}-${questionTurn}`}
                language={isZh ? 'zh' : 'en'}
                openSignal={scratchpadOpenSignal}
              />

              {currentChallenge.question.visual && (
                <div className="rounded-xl bg-white border border-[#BFDBFE] p-3">
                  <MathVisual spec={currentChallenge.question.visual} revealed={Boolean(feedback)} />
                </div>
              )}

              {feedback && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div
                    className={`inline-flex items-center gap-2 rounded-2xl px-3.5 py-1.5 text-sm font-extrabold tabular-nums ${
                      feedback.kind === 'correct'
                        ? 'bg-[#ECFDF5] text-[#047857]'
                        : 'bg-[#FFF1F2] text-[#BE123C]'
                    }`}
                  >
                    {feedback.kind === 'correct' ? (
                      isZh ? `解出來了！+${feedback.gain} 代幣` : `Solved! +${feedback.gain} Tokens`
                    ) : (
                      <MathText text={`${feedback.answer} · ${feedback.explanation}`} />
                    )}
                  </div>

                  {feedback.kind === 'requeue' && (
                    <button
                      type="button"
                      disabled={!feedback.canContinue}
                      onClick={handleAdvanceAfterMiss}
                      className="qv-arcade-btn inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#1C1917] px-4 py-2 text-sm font-extrabold text-white disabled:opacity-45"
                    >
                      <span>{t('Got It, Next', '看懂了，下一題')}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {currentChallenge.question.choices.map((choice, idx) => {
                const theme = ARCADE_TILES[idx % ARCADE_TILES.length];
                const isAnswer = feedback && choice === currentChallenge.question.correctAnswer;
                const isEliminated = !feedback && eliminatedChoices.includes(choice);
                return (
                  <button
                    key={choice}
                    type="button"
                    disabled={Boolean(feedback) || isEliminated}
                    onClick={() => handleChallengePick(choice)}
                    className="qv-arcade-btn flex items-center justify-between gap-3 rounded-2xl border-2 border-[#1C1917] px-5 py-3.5 text-left font-display text-lg sm:text-xl font-extrabold text-white tabular-nums disabled:cursor-default"
                    style={{
                      backgroundColor: isAnswer ? '#059669' : isEliminated ? '#94A3B8' : theme.bg,
                      borderBottomColor: isAnswer
                        ? '#065F46'
                        : isEliminated
                          ? '#64748B'
                          : theme.border,
                      opacity: (feedback && !isAnswer) || isEliminated ? 0.42 : 1,
                    }}
                  >
                    <span className={isEliminated ? 'line-through' : ''}>
                      <MathText text={choice} />
                    </span>
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-black/20 text-xs font-extrabold">
                      {CHOICE_KEYS[idx]}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.section>
        )}

        {/* STAGE 3: RUN COMPLETE */}
        {stage === 'complete' && (
          <motion.section
            key="m-complete"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="qv-surface rounded-3xl p-6 sm:p-8 text-center space-y-6"
          >
            <div className="flex justify-center">
              <div className="qv-float rounded-3xl border-2 border-[#1C1917] bg-[#FEF3C7] p-2">
                <CollectibleArt id={equippedCollectibleId} size={112} />
              </div>
            </div>

            <div>
              <h1 className="font-display text-3xl font-extrabold">
                {t('Math Quest Complete!', '數學關卡挑戰成功！')}
              </h1>
              <p className="mt-1 text-base font-bold text-[#D97706] tabular-nums">
                {isZh
                  ? `+${chestTokens} 寶箱加成 · 共獲得 +${applyQuestRewardMultiplier(tokensEarned, policyMult, lockedPolicy?.maxTokensCap)} 代幣！`
                  : `+${chestTokens} Chest Bonus · +${applyQuestRewardMultiplier(tokensEarned, policyMult, lockedPolicy?.maxTokensCap)} Total Tokens!`}
              </p>
            </div>

            <div className="mx-auto grid max-w-md grid-cols-3 gap-3 tabular-nums">
              <div className="rounded-2xl bg-[#FEF3C7] p-3">
                <div className="text-xs font-bold text-[#92400E]">{t('Tokens', '獲得代幣')}</div>
                <div className="font-display text-2xl font-extrabold">
                  +{applyQuestRewardMultiplier(tokensEarned, policyMult, lockedPolicy?.maxTokensCap)}
                </div>
              </div>
              <div className="rounded-2xl bg-[#FFF7ED] p-3">
                <div className="text-xs font-bold text-[#9A3412]">{t('Max Combo', '最高連擊')}</div>
                <div className="font-display text-2xl font-extrabold">{maxCombo}×</div>
              </div>
              <div className="rounded-2xl bg-[#ECFDF5] p-3">
                <div className="text-xs font-bold text-[#065F46]">{t('Packs Ready', '可抽包數')}</div>
                <div className="font-display text-2xl font-extrabold">
                  {Math.floor(currentTotalTokens / PACK_COST)}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={onGoToMarket}
                className="qv-arcade-btn inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-6 py-3.5 font-display text-base font-extrabold text-white"
                style={{ borderBottomColor: '#1E3A8A' }}
              >
                <ShoppingBag className="h-5 w-5" />
                <span>{t('Open Packs!', '去抽盲盒！')}</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className="qv-btn w-full sm:w-auto rounded-2xl border-2 border-[#E7E2D8] bg-white px-5 py-3.5 text-sm font-extrabold text-[#57534E]"
              >
                {t('Back to Quests', '回任務主頁')}
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
};
