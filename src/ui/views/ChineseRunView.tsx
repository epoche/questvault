import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Coins,
  Flame,
  PenTool,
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
import type { RunSummary, WritingEntry } from '../../core/types';
import { buildChineseRun } from '../../subjects/chinese/chineseEngine';
import { evaluateChineseWriting } from '../../subjects/chinese/chineseWritingChecks';
import type {
  ChineseSprintQuestion,
  ChineseUpgradeQuestion,
  ChineseWordSet,
} from '../../subjects/chinese/types';
import { CollectibleArt } from '../artwork/CollectibleArt';
import { ChineseHandwritingPractice } from '../components/ChineseHandwritingPractice';
import { GuidedModeToggle } from '../components/GuidedModeToggle';
import { RewardPolicyBanner } from '../components/RewardPolicyBanner';
import { RubyWord } from '../components/RubyWord';
import {
  ScaffoldedSentenceStudio,
  type StudioSubmitPayload,
} from '../components/ScaffoldedSentenceStudio';
import { useGuidedTelemetry } from '../hooks/useGuidedTelemetry';
import { useKeyboardSafeArea } from '../hooks/useKeyboardSafeArea';

type ChineseStage = 'spotlight' | 'sprint' | 'upgrade' | 'forge' | 'complete';

export interface ChineseCompletionPayload {
  summary: RunSummary;
  writingEntry?: WritingEntry;
  wordOutcomes: WordOutcomeInput[];
  rawTokensEarned?: number;
}

interface ChineseRunViewProps {
  wordSet: ChineseWordSet;
  equippedCollectibleId: string;
  currentTotalTokens: number;
  showZhuyin: boolean;
  rewardPolicy?: QuestRewardPolicy;
  onToggleZhuyin: () => void;
  onExit: () => void;
  onRecordPartialMastery?: (outcomes: WordOutcomeInput[]) => void;
  onCompleteRun: (payload: ChineseCompletionPayload) => void;
  onGoToMarket: () => void;
  onSaveHandwritingRecord?: (record: import('../../core/types').HandwritingRecord) => void;
}

const CHOICE_KEYS = ['1', '2', '3', '4'];
const ARCADE_TILES = [
  { bg: '#2563EB', border: '#1E40AF' },
  { bg: '#0D9488', border: '#115E59' },
  { bg: '#EA580C', border: '#9A3412' },
  { bg: '#9333EA', border: '#6B21A8' },
];

export const ChineseRunView: React.FC<ChineseRunViewProps> = ({
  wordSet,
  equippedCollectibleId,
  currentTotalTokens,
  showZhuyin,
  rewardPolicy,
  onToggleZhuyin,
  onExit,
  onRecordPartialMastery,
  onCompleteRun,
  onGoToMarket,
  onSaveHandwritingRecord,
}) => {
  const prefersReduced = Boolean(useReducedMotionConfig());
  const { assisted, assistedRef, toggleAssisted, getDurationSec } = useGuidedTelemetry();
  const plan = useMemo(() => buildChineseRun(wordSet), [wordSet]);
  const multiplier = wordSet.tokenMultiplier ?? 1;
  const [lockedPolicy] = useState<QuestRewardPolicy | undefined>(() => rewardPolicy);
  const policyMult = lockedPolicy?.multiplier ?? 1;

  const [stage, setStage] = useState<ChineseStage>('spotlight');
  const [spotIdx, setSpotIdx] = useState(0);
  const awardedSpotRef = useRef<Set<number>>(new Set());
  const partialSavedRef = useRef(false);
  const completedRef = useRef(false);
  const answeringRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const unmountedRef = useRef(false);

  const scheduleTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      if (unmountedRef.current) return;
      fn();
    }, ms);
    timersRef.current.push(id);
  };

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
      audioService.stopSpeech();
    };
  }, []);

  const [sprintQueue, setSprintQueue] = useState<
    { question: ChineseSprintQuestion; requeued: boolean }[]
  >(() => plan.sprintQuestions.map((question) => ({ question, requeued: false })));

  const [upgradeQueue, setUpgradeQueue] = useState<
    { question: ChineseUpgradeQuestion; requeued: boolean }[]
  >(() => plan.upgradeQuestions.map((question) => ({ question, requeued: false })));

  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [tokensEarned, setTokensEarned] = useState(0);
  const [cleanCount, setCleanCount] = useState(0);
  const [attemptCount, setAttemptCount] = useState(0);
  const [outcomes, setOutcomes] = useState<WordOutcomeInput[]>([]);

  const [feedback, setFeedback] = useState<{
    kind: 'correct' | 'requeue';
    stageKind: 'sprint' | 'upgrade';
    word: string;
    zhuyin: string;
    bridge: string;
    gain: number;
    canContinue: boolean;
  } | null>(null);

  const [sentence, setSentence] = useState('');
  const [handwritingOpen, setHandwritingOpen] = useState(false);
  const [chestTokens, setChestTokens] = useState(0);
  const [finalSentence, setFinalSentence] = useState('');
  const forgeTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const {
    bottomPaddingPx: forgeBottomPad,
    handleFocus: handleForgeFocus,
    handleBlur: handleForgeBlur,
  } = useKeyboardSafeArea();

  const currentSpot = plan.spotlightWords[spotIdx];
  const currentSprintItem = sprintQueue[0];
  const currentUpgradeItem = upgradeQueue[0];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [stage]);

  const writingEval = useMemo(
    () =>
      evaluateChineseWriting(
        sentence,
        plan.forgePrompt.targetWords,
        plan.forgePrompt.scenario,
        plan.forgePrompt.starterChips,
      ),
    [
      sentence,
      plan.forgePrompt.targetWords,
      plan.forgePrompt.scenario,
      plan.forgePrompt.starterChips,
    ],
  );

  const handleExitWithMastery = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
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

  const handleSpotlightNext = (idx: number = spotIdx) => {
    if (awardedSpotRef.current.has(idx)) return;
    awardedSpotRef.current.add(idx);
    audioService.playToken();
    setTokensEarned((t) => t + Math.round(1 * multiplier));
    if (idx + 1 < plan.spotlightWords.length) {
      setSpotIdx(idx + 1);
    } else {
      setStage('sprint');
    }
  };

  const handleAdvanceAfterMiss = () => {
    if (!feedback || feedback.kind !== 'requeue' || !feedback.canContinue || !answeringRef.current) return;
    const stageKind = feedback.stageKind;
    answeringRef.current = false;
    setFeedback(null);
    if (stageKind === 'sprint') {
      setSprintQueue((prev) => {
        const [head, ...rest] = prev;
        if (!head) return prev;
        return [...rest, { question: head.question, requeued: true }];
      });
    } else {
      setUpgradeQueue((prev) => {
        const [head, ...rest] = prev;
        if (!head) return prev;
        return [...rest, { question: head.question, requeued: true }];
      });
    }
  };

  const handleSprintPick = (choiceWord: string) => {
    if (!currentSprintItem || feedback || answeringRef.current) return;
    answeringRef.current = true;
    const { question, requeued } = currentSprintItem;
    const isCorrect = choiceWord === question.correctWord;
    setAttemptCount((n) => n + 1);

    if (isCorrect) {
      const nextCombo = requeued ? 0 : combo + 1;
      const gain = Math.round(calculateQuestionTokens(requeued ? 2 : 4, nextCombo) * multiplier);
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      setTokensEarned((t) => t + gain);
      if (!requeued) {
        setCleanCount((n) => n + 1);
        setOutcomes((prev) => [
          ...prev,
          {
            word: question.correctWord,
            subjectId: 'chinese',
            tier: question.targetWord.tier,
            outcome: 'clean',
          },
        ]);
      }
      audioService.playCorrect(nextCombo);
      setFeedback({
        kind: 'correct',
        stageKind: 'sprint',
        word: question.correctWord,
        zhuyin: question.targetWord.zhuyin,
        bridge: `${question.targetWord.plainBridge} (${question.targetWord.englishBridge})`,
        gain,
        canContinue: false,
      });

      const isLastSprint = sprintQueue.length <= 1;
      scheduleTimeout(() => {
        answeringRef.current = false;
        setFeedback(null);
        setSprintQueue((prev) => prev.slice(1));
        if (isLastSprint) setStage('upgrade');
      }, 720);
    } else {
      setCombo(0);
      setOutcomes((prev) => [
        ...prev,
        {
          word: question.correctWord,
          subjectId: 'chinese',
          tier: question.targetWord.tier,
          outcome: 'missed',
        },
      ]);
      audioService.playNudge();
      setFeedback({
        kind: 'requeue',
        stageKind: 'sprint',
        word: question.correctWord,
        zhuyin: question.targetWord.zhuyin,
        bridge: `${question.targetWord.plainBridge} (${question.targetWord.englishBridge})`,
        gain: 0,
        canContinue: false,
      });

      scheduleTimeout(() => {
        setFeedback((cur) => (cur ? { ...cur, canContinue: true } : null));
      }, 800);
    }
  };

  const handleUpgradePick = (choiceWord: string) => {
    if (!currentUpgradeItem || feedback || answeringRef.current) return;
    answeringRef.current = true;
    const { question, requeued } = currentUpgradeItem;
    const isCorrect = choiceWord === question.correctWord;
    setAttemptCount((n) => n + 1);

    if (isCorrect) {
      const nextCombo = requeued ? 0 : combo + 1;
      const gain = Math.round(calculateQuestionTokens(requeued ? 2 : 5, nextCombo) * multiplier);
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      setTokensEarned((t) => t + gain);
      if (!requeued) {
        setCleanCount((n) => n + 1);
        setOutcomes((prev) => [
          ...prev,
          {
            word: question.correctWord,
            subjectId: 'chinese',
            tier: question.targetWord.tier,
            outcome: 'clean',
          },
        ]);
      }
      audioService.playCorrect(nextCombo);
      setFeedback({
        kind: 'correct',
        stageKind: 'upgrade',
        word: question.correctWord,
        zhuyin: question.targetWord.zhuyin,
        bridge: `${question.targetWord.plainBridge} (${question.targetWord.englishBridge})`,
        gain,
        canContinue: false,
      });

      const isLastUpgrade = upgradeQueue.length <= 1;
      scheduleTimeout(() => {
        answeringRef.current = false;
        setFeedback(null);
        setUpgradeQueue((prev) => prev.slice(1));
        if (isLastUpgrade) setStage('forge');
      }, 850);
    } else {
      setCombo(0);
      setOutcomes((prev) => [
        ...prev,
        {
          word: question.correctWord,
          subjectId: 'chinese',
          tier: question.targetWord.tier,
          outcome: 'missed',
        },
      ]);
      audioService.playNudge();
      setFeedback({
        kind: 'requeue',
        stageKind: 'upgrade',
        word: question.correctWord,
        zhuyin: question.targetWord.zhuyin,
        bridge: `${question.targetWord.plainBridge} (${question.targetWord.englishBridge})`,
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
    if (handwritingOpen || stage === 'forge' || stage === 'complete') return;
    const tag = (document.activeElement as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (feedback?.kind === 'requeue' && feedback.canContinue && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      handleAdvanceAfterMiss();
      return;
    }

    if (feedback) return;

    if (stage === 'spotlight' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      handleSpotlightNext(spotIdx);
      return;
    }

    const idx = CHOICE_KEYS.indexOf(e.key);
    if (idx === -1) return;

    if (stage === 'sprint' && currentSprintItem?.question.choices[idx]) {
      e.preventDefault();
      handleSprintPick(currentSprintItem.question.choices[idx].word);
    } else if (stage === 'upgrade' && currentUpgradeItem?.question.choices[idx]) {
      e.preventDefault();
      handleUpgradePick(currentUpgradeItem.question.choices[idx].word);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => onKeyDownRef.current(e);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleStudioSubmit = (payload: StudioSubmitPayload) => {
    if (completedRef.current) return;
    completedRef.current = true;
    partialSavedRef.current = true;

    const bonus = Math.max(0, Math.round(payload.bonusTokens));
    const rawTotalRunTokens = tokensEarned + bonus;
    const awardedRunTokens = applyQuestRewardMultiplier(rawTotalRunTokens, policyMult, lockedPolicy?.maxTokensCap);
    const awardedChestTokens = applyQuestRewardMultiplier(bonus, policyMult, lockedPolicy?.maxTokensCap);
    const accuracyPct =
      attemptCount > 0 ? Math.round((cleanCount / attemptCount) * 100) : 100;
    const nowIso = new Date().toISOString();

    const writingOutcomes: WordOutcomeInput[] = payload.matchedWords.map((w) => ({
      word: w,
      subjectId: 'chinese',
      tier: wordSet.tier,
      outcome: 'writing',
      nowIso,
    }));

    setChestTokens(awardedChestTokens);
    setTokensEarned(rawTotalRunTokens);
    setFinalSentence(payload.sentence);
    audioService.playChest();

    onCompleteRun({
      summary: {
        id: `zhrun-${Date.now().toString(36)}`,
        subjectId: 'chinese',
        questSetId: wordSet.id,
        questSetTitle: wordSet.title,
        tokensEarned: awardedRunTokens,
        maxCombo,
        accuracyPct,
        completedAt: nowIso,
        tier: wordSet.tier,
        durationSec: getDurationSec(),
        zhuyinOn: showZhuyin,
        ...(assistedRef.current ? { assisted: true } : {}),
      },
      writingEntry: {
        id: `zhwrite-${Date.now().toString(36)}`,
        subjectId: 'chinese',
        questSetId: wordSet.id,
        questSetTitle: wordSet.title,
        targetWords: payload.matchedWords,
        sentence: payload.sentence,
        ...(payload.voiceMemoId ? { voiceMemoId: payload.voiceMemoId } : {}),
        ...(payload.voiceDurationSec ? { voiceDurationSec: payload.voiceDurationSec } : {}),
        createdAt: nowIso,
      },
      wordOutcomes: assistedRef.current
        ? [...outcomes, ...writingOutcomes].map((o) => ({ ...o, assisted: true }))
        : [...outcomes, ...writingOutcomes],
      rawTokensEarned: rawTotalRunTokens,
    });

    setStage('complete');
  };

  const handleForgeSkipComplete = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    partialSavedRef.current = true;

    const rawTotalRunTokens = tokensEarned;
    const awardedRunTokens = applyQuestRewardMultiplier(rawTotalRunTokens, policyMult, lockedPolicy?.maxTokensCap);
    const accuracyPct =
      attemptCount > 0 ? Math.round((cleanCount / attemptCount) * 100) : 100;
    const nowIso = new Date().toISOString();

    setChestTokens(0);
    setFinalSentence('');
    audioService.playCorrect(Math.max(1, maxCombo));

    onCompleteRun({
      summary: {
        id: `zhrun-${Date.now().toString(36)}`,
        subjectId: 'chinese',
        questSetId: wordSet.id,
        questSetTitle: wordSet.title,
        tokensEarned: awardedRunTokens,
        maxCombo,
        accuracyPct,
        completedAt: nowIso,
        tier: wordSet.tier,
        durationSec: getDurationSec(),
        zhuyinOn: showZhuyin,
        ...(assistedRef.current ? { assisted: true } : {}),
      },
      wordOutcomes: assistedRef.current
        ? outcomes.map((o) => ({ ...o, assisted: true }))
        : [...outcomes],
      rawTokensEarned: rawTotalRunTokens,
    });

    setStage('complete');
  };

  const displayedTokens = applyQuestRewardMultiplier(tokensEarned, policyMult, lockedPolicy?.maxTokensCap);
  const stageStep =
    stage === 'spotlight' ? 0 : stage === 'sprint' ? 1 : stage === 'upgrade' ? 2 : stage === 'forge' ? 3 : 4;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Compact Arcade HUD + One-Tap Zhuyin Toggle */}
      <div className="qv-surface rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExitWithMastery}
            className="qv-btn inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-sm font-bold text-[#57534E] hover:bg-[#F3EFE7]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>離開</span>
          </button>

          <button
            type="button"
            onClick={onToggleZhuyin}
            className={`qv-btn rounded-full border-2 px-2.5 py-1 text-xs font-extrabold transition-colors ${
              showZhuyin
                ? 'border-[#1C1917] bg-[#FEF3C7] text-[#92400E]'
                : 'border-[#E7E2D8] bg-white text-[#57534E]'
            }`}
          >
            注音 {showZhuyin ? '開' : '關'}
          </button>

          {stage !== 'complete' && (
            <GuidedModeToggle assisted={assisted} onToggle={toggleAssisted} lang="zh" />
          )}
        </div>

        <div className="flex items-center gap-1 text-xs font-extrabold">
          {[
            { num: 0, label: '認詞' },
            { num: 1, label: '快選' },
            { num: 2, label: '升級' },
            { num: 3, label: '加分' },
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
            +{displayedTokens}
          </span>
        </div>
      </div>

      <RewardPolicyBanner policy={lockedPolicy} lang="zh" />

      <AnimatePresence mode="wait">
        {/* STAGE 0: WORD SPOTLIGHT (TEACH FIRST) */}
        {stage === 'spotlight' && currentSpot && (
          <motion.section
            key={`zhspot-${spotIdx}`}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -6 }}
            transition={{ duration: 0.12 }}
            className="qv-surface rounded-3xl p-6 sm:p-8 text-center space-y-5"
          >
            <div className="flex items-center justify-between text-xs font-extrabold text-[#57534E] tabular-nums">
              <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-[#1D4ED8]">
                先認詞再闖關 · {spotIdx + 1}/{plan.spotlightWords.length}
              </span>
              <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-[#B45309]">
                +{Math.round(1 * multiplier)} 代幣
              </span>
            </div>

            <div className="flex flex-col items-center gap-3 py-1">
              <div className="qv-float">
                <CollectibleArt
                  id={wordSet.emblemCollectibleId}
                  size={70}
                  className="border-2 border-[#1C1917]"
                />
              </div>

              <div className="flex items-center gap-3">
                <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[#1C1917]">
                  <RubyWord
                    word={currentSpot.word}
                    zhuyin={currentSpot.zhuyin}
                    showZhuyin={showZhuyin}
                    zhuyinClassName="text-[#2563EB]"
                  />
                </h1>
                <button
                  type="button"
                  onClick={() => audioService.speak(currentSpot.word, 'zh-TW')}
                  aria-label={`朗讀 ${currentSpot.word}`}
                  className="qv-btn inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#1C1917] bg-[#EFF6FF] text-[#2563EB]"
                >
                  <Volume2 className="h-6 w-6" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="inline-block rounded-2xl bg-[#FEF3C7] border-2 border-[#F59E0B] px-4 py-1.5 font-display text-lg font-extrabold text-[#92400E]">
                  = {currentSpot.plainBridge}
                </span>
                <span className="inline-block rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] px-3.5 py-1.5 text-sm font-extrabold text-[#1D4ED8]">
                  {currentSpot.englishBridge}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1 max-w-lg">
                <p className="text-base sm:text-lg font-semibold text-[#44403C] leading-relaxed">
                  「
                  {currentSpot.contextSentence.split('___').map((seg, i, arr) => (
                    <React.Fragment key={i}>
                      {seg}
                      {i < arr.length - 1 && (
                        <span className="mx-0.5 font-extrabold text-[#1D4ED8]">
                          <RubyWord
                            word={currentSpot.word}
                            zhuyin={currentSpot.zhuyin}
                            showZhuyin={showZhuyin}
                          />
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                  」
                </p>
                <button
                  type="button"
                  onClick={() =>
                    audioService.speak(
                      currentSpot.contextSentence.replace('___', currentSpot.word),
                      'zh-TW',
                    )
                  }
                  aria-label="朗讀例句"
                  className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-full border border-[#E7E2D8] bg-[#FAF7F2] px-3 py-1 text-xs font-extrabold text-[#2563EB]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>聽例句</span>
                </button>
                <button
                  type="button"
                  data-testid="spotlight-handwriting-btn"
                  onClick={() => setHandwritingOpen(true)}
                  className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-full border border-[#F59E0B] bg-[#FFFBEB] px-3 py-1 text-xs font-extrabold text-[#92400E]"
                >
                  <PenTool className="h-3.5 w-3.5" />
                  <span>描寫這個詞</span>
                </button>
              </div>
            </div>

            <ChineseHandwritingPractice
              open={handwritingOpen}
              title={`米字格描寫：${currentSpot.word}`}
              items={Array.from(currentSpot.word)
                .filter((ch) => /[\u4e00-\u9fff]/.test(ch))
                .map((ch) => ({
                  char: ch,
                  word: currentSpot.word,
                  wordZhuyin: currentSpot.zhuyin,
                  meaning: `${currentSpot.plainBridge}（${currentSpot.englishBridge}）`,
                }))}
              showZhuyin={showZhuyin}
              source={wordSet.id.startsWith('custom-') ? 'custom' : 'vocab'}
              onClose={() => setHandwritingOpen(false)}
              onSaveSnapshot={onSaveHandwritingRecord}
            />

            <button
              type="button"
              onClick={() => handleSpotlightNext(spotIdx)}
              className="qv-arcade-btn inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#059669] px-8 py-4 font-display text-lg font-extrabold text-white"
              style={{ borderBottomColor: '#065F46' }}
            >
              <span>
                {spotIdx + 1 < plan.spotlightWords.length ? '記住了！下一個詞' : '準備好了！開始快選！'}
              </span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </motion.section>
        )}

        {/* STAGE 1: SPRINT */}
        {stage === 'sprint' && currentSprintItem && (
          <motion.section
            key={`${currentSprintItem.question.id}-${sprintQueue.length}-${currentSprintItem.requeued}`}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: -10 }}
            transition={{ duration: 0.12 }}
            className="qv-surface rounded-3xl p-5 sm:p-8 space-y-5"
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
                    <h1 className="font-display text-lg font-extrabold">語境選詞快打</h1>
                    {currentSprintItem.requeued && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-extrabold text-[#B45309]">
                        <RotateCcw className="h-3 w-3" />
                        再試一次
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-[#57534E] tabular-nums">
                    剩餘 {sprintQueue.length} 題
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  audioService.speak(
                    currentSprintItem.question.promptText.includes('點右上角 🔊')
                      ? currentSprintItem.question.correctWord
                      : currentSprintItem.question.promptText.replace('___', '空格'),
                    'zh-TW',
                  )
                }
                aria-label="朗讀題目"
                className="qv-btn inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#E7E2D8] bg-[#FAF7F2] text-[#2563EB]"
              >
                <Volume2 className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#FAF7F2] border-2 border-[#E7E2D8] p-5 sm:p-6">
              <p className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917] leading-relaxed">
                {currentSprintItem.question.promptText.split('___').map((part, i, arr) => (
                  <React.Fragment key={i}>
                    {part}
                    {i < arr.length - 1 && (
                      <span
                        className={`mx-1.5 inline-block rounded-xl px-3 py-0.5 border-2 ${
                          feedback?.kind === 'correct'
                            ? 'border-[#059669] bg-[#ECFDF5] text-[#047857]'
                            : feedback?.kind === 'requeue'
                              ? 'border-[#F59E0B] bg-[#FEF3C7] text-[#92400E]'
                              : 'border-dashed border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]'
                        }`}
                      >
                        {feedback ? feedback.word : '_____'}
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </p>

              {feedback && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div
                    className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-sm font-extrabold tabular-nums ${
                      feedback.kind === 'correct'
                        ? 'bg-[#ECFDF5] text-[#047857]'
                        : 'bg-[#FFF1F2] text-[#BE123C]'
                    }`}
                  >
                    {feedback.kind === 'correct' ? (
                      <span>+{feedback.gain} 代幣！</span>
                    ) : (
                      <span>
                        {feedback.word} = {feedback.bridge} · 等一下再考一次！
                      </span>
                    )}
                  </div>

                  {feedback.kind === 'requeue' && (
                    <button
                      type="button"
                      disabled={!feedback.canContinue}
                      onClick={handleAdvanceAfterMiss}
                      className="qv-arcade-btn inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#1C1917] px-4 py-2 text-sm font-extrabold text-white disabled:opacity-45"
                    >
                      <span>懂了，下一題</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {currentSprintItem.question.choices.map((choice, idx) => {
                const theme = ARCADE_TILES[idx % ARCADE_TILES.length];
                const isAnswer = feedback && choice.word === currentSprintItem.question.correctWord;
                return (
                  <button
                    key={choice.word}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => handleSprintPick(choice.word)}
                    className="qv-arcade-btn flex items-center justify-between gap-3 rounded-2xl border-2 border-[#1C1917] px-5 py-4 text-left font-display text-xl font-extrabold text-white disabled:cursor-default"
                    style={{
                      backgroundColor: isAnswer ? '#059669' : theme.bg,
                      borderBottomColor: isAnswer ? '#065F46' : theme.border,
                      opacity: feedback && !isAnswer ? 0.45 : 1,
                    }}
                  >
                    <RubyWord
                      word={choice.word}
                      zhuyin={choice.zhuyin}
                      showZhuyin={showZhuyin}
                      zhuyinClassName="text-white/90"
                    />
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-black/20 text-xs font-extrabold tabular-nums">
                      {CHOICE_KEYS[idx]}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.section>
        )}

        {/* STAGE 2: WORD UPGRADE */}
        {stage === 'upgrade' && currentUpgradeItem && (
          <motion.section
            key={`${currentUpgradeItem.question.id}-${upgradeQueue.length}-${currentUpgradeItem.requeued}`}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: -10 }}
            transition={{ duration: 0.12 }}
            className="qv-surface rounded-3xl p-5 sm:p-8 space-y-5"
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
                  <h1 className="font-display text-lg font-extrabold">
                    {wordSet.shortTag === '易錯辨析'
                      ? '錯字抓抓樂！把框起來的錯字換成正確的字'
                      : '詞語升級！把口語變精彩'}
                  </h1>
                  <div className="text-xs font-bold text-[#57534E] tabular-nums">
                    剩餘 {upgradeQueue.length} 題
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  audioService.speak(
                    `${currentUpgradeItem.question.sentenceBefore}${currentUpgradeItem.question.plainSpan}${currentUpgradeItem.question.sentenceAfter}`,
                    'zh-TW',
                  )
                }
                aria-label="朗讀升級例句"
                className="qv-btn inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#E7E2D8] bg-[#FAF7F2] text-[#2563EB]"
              >
                <Volume2 className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#FAF7F2] border-2 border-[#E7E2D8] p-5 sm:p-6">
              <p className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917] leading-relaxed">
                {currentUpgradeItem.question.sentenceBefore}
                {feedback ? (
                  <span className="mx-1 inline-block rounded-xl border-2 border-[#059669] bg-[#ECFDF5] px-3 py-0.5 text-[#047857]">
                    {feedback.word}
                  </span>
                ) : (
                  <span className="mx-1 inline-block rounded-xl border-2 border-dashed border-[#D97706] bg-[#FEF3C7] px-3 py-0.5 text-[#92400E]">
                    {currentUpgradeItem.question.plainSpan}
                  </span>
                )}
                {currentUpgradeItem.question.sentenceAfter}
              </p>

              {feedback && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div
                    className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-sm font-extrabold tabular-nums ${
                      feedback.kind === 'correct'
                        ? 'bg-[#ECFDF5] text-[#047857]'
                        : 'bg-[#FFF1F2] text-[#BE123C]'
                    }`}
                  >
                    {feedback.kind === 'correct'
                      ? `升級成功！+${feedback.gain} 代幣`
                      : `${feedback.word} = ${feedback.bridge}`}
                  </div>

                  {feedback.kind === 'requeue' && (
                    <button
                      type="button"
                      disabled={!feedback.canContinue}
                      onClick={handleAdvanceAfterMiss}
                      className="qv-arcade-btn inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#1C1917] px-4 py-2 text-sm font-extrabold text-white disabled:opacity-45"
                    >
                      <span>懂了，下一題</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {currentUpgradeItem.question.hideChoiceZhuyin && !feedback && (
              <p className="text-xs font-extrabold text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-xl px-3 py-1.5 inline-flex items-center gap-1.5">
                🔍 火眼金睛模式：仔細觀察每個字的筆畫與部首，選出唯一正確的寫法！
              </p>
            )}

            <div
              className={`grid grid-cols-1 gap-3.5 ${
                currentUpgradeItem.question.choices.length >= 4 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
              }`}
            >
              {currentUpgradeItem.question.choices.map((choice, idx) => {
                const theme = ARCADE_TILES[idx % ARCADE_TILES.length];
                const isAnswer = feedback && choice.word === currentUpgradeItem.question.correctWord;
                const shouldShowChoiceZhuyin =
                  showZhuyin && (!currentUpgradeItem.question.hideChoiceZhuyin || Boolean(feedback));
                return (
                  <button
                    key={choice.word}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => handleUpgradePick(choice.word)}
                    className="qv-arcade-btn flex items-center justify-between gap-3 rounded-2xl border-2 border-[#1C1917] px-5 py-4 text-left font-display text-xl font-extrabold text-white disabled:cursor-default"
                    style={{
                      backgroundColor: isAnswer ? '#059669' : theme.bg,
                      borderBottomColor: isAnswer ? '#065F46' : theme.border,
                      opacity: feedback && !isAnswer ? 0.45 : 1,
                    }}
                  >
                    <RubyWord
                      word={choice.word}
                      zhuyin={choice.zhuyin}
                      showZhuyin={shouldShowChoiceZhuyin}
                      zhuyinClassName="text-white/90"
                    />
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-black/20 text-xs font-extrabold tabular-nums">
                      {CHOICE_KEYS[idx]}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.section>
        )}

        {/* STAGE 3: ZERO-FEAR 3-STEP CHINESE SENTENCE STUDIO (積木 -> 口說 -> 寬容打字) */}
        {stage === 'forge' && (
          <div
            key="zhforge-wrap"
            style={forgeBottomPad > 0 ? { paddingBottom: `${forgeBottomPad}px` } : undefined}
          >
            <motion.section
              key="zhforge"
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="qv-surface rounded-3xl p-4 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <CollectibleArt
                    id={equippedCollectibleId}
                    size={44}
                    className="border-2 border-[#4A3426] shrink-0"
                  />
                  <div>
                    <span className="inline-block rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-2.5 py-0.5 text-xs font-extrabold text-[#92400E] mb-0.5">
                      ⭐ 輕鬆加分造句工坊
                    </span>
                    <h1 className="font-display text-lg sm:text-2xl font-extrabold leading-tight text-[#4A3426]">
                      拼一句或說一句中文！
                    </h1>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-[#FEF3C7] border-2 border-[#4A3426] px-3 py-1 text-xs font-extrabold text-[#92400E] tabular-nums">
                  最高 +{Math.round(25 * multiplier)}
                </span>
              </div>

              <ScaffoldedSentenceStudio
                lang="zh"
                scenario={plan.forgePrompt.scenario}
                wordGlossary={plan.forgePrompt.wordGlossary}
                starterChips={plan.forgePrompt.starterChips}
                showZhuyin={showZhuyin}
                multiplier={multiplier}
                policyMult={policyMult}
                displayedBaseTokens={displayedTokens}
                sentence={sentence}
                onChangeSentence={setSentence}
                writingEval={writingEval}
                textareaTestId="zh-forge-textarea"
                encouragementTestId="zh-forge-encouragement"
                skipTestId="zh-forge-skip-complete"
                textareaRef={forgeTextareaRef}
                onFocusTextarea={handleForgeFocus}
                onBlurTextarea={handleForgeBlur}
                onSubmitStudio={handleStudioSubmit}
                onSkipComplete={handleForgeSkipComplete}
              />
            </motion.section>
          </div>
        )}

        {/* STAGE 4: COMPLETE */}
        {stage === 'complete' && (
          <motion.section
            key="zhcomplete"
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
              <h1 className="font-display text-3xl font-extrabold">中文關卡完成！</h1>
              <p className="mt-1 text-base font-bold text-[#D97706] tabular-nums">
                {policyMult === 0
                  ? '純練習模式完成！去挑戰還沒破的新關卡拿 100% 代幣吧！'
                  : chestTokens > 0
                    ? `+${chestTokens} 造句加分 · 共獲得 +${displayedTokens} 代幣！`
                    : `本關完成！共獲得 +${displayedTokens} 代幣！`}
              </p>
            </div>

            <div className="mx-auto grid max-w-md grid-cols-3 gap-3 tabular-nums">
              <div className="rounded-2xl bg-[#FEF3C7] p-3">
                <div className="text-xs font-bold text-[#92400E]">獲得代幣</div>
                <div className="font-display text-2xl font-extrabold">+{displayedTokens}</div>
              </div>
              <div className="rounded-2xl bg-[#FFF7ED] p-3">
                <div className="text-xs font-bold text-[#9A3412]">最高連擊</div>
                <div className="font-display text-2xl font-extrabold">{maxCombo}×</div>
              </div>
              <div className="rounded-2xl bg-[#ECFDF5] p-3">
                <div className="text-xs font-bold text-[#065F46]">可抽盲盒</div>
                <div className="font-display text-2xl font-extrabold">
                  {Math.floor(currentTotalTokens / PACK_COST)}
                </div>
              </div>
            </div>

            {finalSentence && (
              <div className="mx-auto max-w-lg rounded-2xl border border-[#E7E2D8] bg-[#FAF7F2] p-4 text-base font-semibold">
                「{finalSentence}」
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={onGoToMarket}
                className="qv-arcade-btn inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-6 py-3.5 font-display text-base font-extrabold text-white"
                style={{ borderBottomColor: '#1E3A8A' }}
              >
                <ShoppingBag className="h-5 w-5" />
                <span>去抽盲盒！</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className="qv-btn w-full sm:w-auto rounded-2xl border-2 border-[#E7E2D8] bg-white px-5 py-3.5 text-sm font-extrabold text-[#57534E]"
              >
                回到中文關卡
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
};
