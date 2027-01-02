import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  Flame,
  Headphones,
  Lightbulb,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { audioService } from '../../core/audio';
import { getLocalDateKey } from '../../core/date';
import { applyQuestRewardMultiplier, type QuestRewardPolicy } from '../../core/economy';
import type { ChineseListeningMistakeRecord, DifficultyTier } from '../../core/types';
import {
  buildChineseListeningSession,
  buildChineseListeningVocabRetestQuestions,
  type ChineseListeningChoice,
  type ChineseListeningQuestion,
} from '../../subjects/chinese/listeningEngine';
import {
  buildHeritagePhoneticQuestionById,
  buildHeritagePhoneticSession,
  type HeritagePhoneticCategory,
  type HeritagePhoneticQuestion,
} from '../../subjects/chinese/heritagePhoneticsLab';
import {
  getChineseListeningMistakeStats,
  type ChineseListeningOutcomeInput,
} from '../../subjects/chinese/listeningMistakeHelpers';
import { CHINESE_TIER_META } from '../../subjects/chinese/wordSets';
import { RewardPolicyBanner } from '../components/RewardPolicyBanner';
import { RubyWord } from '../components/RubyWord';

export interface ChineseListeningCompletionPayload {
  tier: DifficultyTier;
  correctCount: number;
  totalCount: number;
  tokensEarned: number;
  rawTokensEarned: number;
  wordOutcomes: { word: string; correct: boolean }[];
  /** Dedicated audio-first listening outcomes (both vocab & phonetics) stored in `chineseListeningMistakes` */
  listeningOutcomes?: ChineseListeningOutcomeInput[];
  /** True when user stays inside ChineseListeningView to immediately retest missed items */
  keepOpen?: boolean;
}

interface ChineseListeningViewProps {
  tier: DifficultyTier;
  showZhuyin: boolean;
  rewardPolicy?: QuestRewardPolicy;
  listeningMistakes?: Record<string, ChineseListeningMistakeRecord>;
  initialMode?: 'vocab' | 'phonetics' | 'mistake-retest';
  initialRetestScope?: 'today' | 'all';
  returnLabel?: string;
  onToggleZhuyin: () => void;
  onExit: () => void;
  onComplete: (payload: ChineseListeningCompletionPayload) => void;
}

const CHOICE_KEYS = ['1', '2', '3', '4'];

const BLOO_COLORS = [
  { bg: '#2563EB', border: '#1E40AF' },
  { bg: '#0D9488', border: '#115E59' },
  { bg: '#EA580C', border: '#9A3412' },
  { bg: '#9333EA', border: '#6B21A8' },
];

export function calculateListeningTokens(correctCount: number, totalCount: number): {
  base: number;
  perCorrect: number;
  perfectBonus: number;
  total: number;
} {
  if (correctCount <= 0 || totalCount <= 0) {
    return { base: 0, perCorrect: 0, perfectBonus: 0, total: 0 };
  }
  const passThreshold = Math.ceil(totalCount / 2);
  const base = correctCount >= passThreshold ? 8 : 0;
  const perCorrect = correctCount * 2;
  const perfectBonus = correctCount === totalCount ? 4 : 0;
  return {
    base,
    perCorrect,
    perfectBonus,
    total: base + perCorrect + perfectBonus,
  };
}

interface ActiveListeningQuestion extends ChineseListeningQuestion {
  sourceMode: 'vocab' | 'phonetics';
  mistakeKey: string;
  phoneticItemId?: string;
  phoneticBadge?: string;
  phoneticCategoryLabel?: string;
  phoneticTip?: string;
}

function heritageQuestionToActive(
  hq: HeritagePhoneticQuestion,
  tier: DifficultyTier,
): ActiveListeningQuestion {
  return {
    id: hq.id,
    sourceMode: 'phonetics',
    mistakeKey: `hp:${hq.item.id}`,
    phoneticItemId: hq.item.id,
    spokenText: hq.item.targetWord,
    choices: hq.choices,
    phoneticBadge: hq.item.contrastBadge,
    phoneticCategoryLabel: hq.item.categoryLabel,
    phoneticTip: hq.item.coachingTip,
    targetWord: {
      word: hq.item.targetWord,
      zhuyin: hq.item.targetZhuyin,
      tier,
      partOfSpeech: 'noun',
      englishBridge: hq.item.englishMeaning,
      plainBridge: hq.item.coachingTip,
      contextSentence: hq.item.contextSentence,
      sprintSentence: hq.item.contextSentence,
      upgradeBefore: '',
      upgradePlainSpan: '',
      upgradeAfter: '',
    },
  };
}

export const ChineseListeningView: React.FC<ChineseListeningViewProps> = ({
  tier,
  showZhuyin,
  rewardPolicy,
  listeningMistakes,
  initialMode = 'vocab',
  initialRetestScope = 'today',
  returnLabel = '離開',
  onToggleZhuyin,
  onExit,
  onComplete,
}) => {
  const prefersReduced = Boolean(useReducedMotionConfig());
  const todayKey = getLocalDateKey();
  const [lockedPolicy, setLockedPolicy] = useState<QuestRewardPolicy | undefined>(
    () => rewardPolicy,
  );
  const [labMode, setLabMode] = useState<'vocab' | 'phonetics' | 'mistake-retest'>(initialMode);
  const [phoneticCat, setPhoneticCat] = useState<HeritagePhoneticCategory>('all');
  const [retestScope, setRetestScope] = useState<'today' | 'all'>(initialRetestScope);
  const [roundNonce, setRoundNonce] = useState(0);
  const [explicitRetestQuestions, setExplicitRetestQuestions] = useState<
    ActiveListeningQuestion[] | null
  >(null);

  const mistakeStats = useMemo(
    () => getChineseListeningMistakeStats({ chineseListeningMistakes: listeningMistakes }, todayKey),
    [listeningMistakes, todayKey],
  );

  const vocabSession = useMemo(() => buildChineseListeningSession(tier), [tier]);

  const savedRetestQuestions = useMemo<ActiveListeningQuestion[]>(() => {
    const entries =
      retestScope === 'today' && mistakeStats.todayEntries.length > 0
        ? mistakeStats.todayEntries
        : mistakeStats.allEntries;
    if (entries.length === 0) return [];
    const vocabKeys = entries
      .filter((e) => e.record.mode === 'vocab')
      .map((e) => e.key);
    const vocabQs = buildChineseListeningVocabRetestQuestions(vocabKeys);
    const vocabByWord = new Map(vocabQs.map((q) => [q.targetWord.word, q]));

    const out: ActiveListeningQuestion[] = [];
    entries.slice(0, 12).forEach((entry, idx) => {
      if (entry.record.mode === 'phonetics') {
        const hq = buildHeritagePhoneticQuestionById(
          entry.record.itemId ?? entry.key.replace(/^hp:/, ''),
          2027 + roundNonce * 31 + idx * 17,
        );
        if (hq) {
          out.push(heritageQuestionToActive(hq, entry.record.tier ?? tier));
        }
      } else {
        const vq = vocabByWord.get(entry.key);
        if (vq) {
          out.push({
            ...vq,
            id: `${vq.id}-${roundNonce}`,
            sourceMode: 'vocab',
            mistakeKey: entry.key,
          });
        }
      }
    });
    return out;
  }, [mistakeStats, retestScope, roundNonce, tier]);

  const questions = useMemo<ActiveListeningQuestion[]>(() => {
    if (explicitRetestQuestions && explicitRetestQuestions.length > 0) {
      return explicitRetestQuestions;
    }
    if (labMode === 'mistake-retest') {
      return savedRetestQuestions;
    }
    if (labMode === 'vocab') {
      return vocabSession.questions.map((q) => ({
        ...q,
        sourceMode: 'vocab',
        mistakeKey: q.targetWord.word,
      }));
    }
    return buildHeritagePhoneticSession(phoneticCat, 2027 + tier * 17 + roundNonce * 29).map((hq) =>
      heritageQuestionToActive(hq, tier),
    );
  }, [
    explicitRetestQuestions,
    labMode,
    phoneticCat,
    roundNonce,
    savedRetestQuestions,
    tier,
    vocabSession.questions,
  ]);
  const tierMeta = CHINESE_TIER_META[tier];

  const [phase, setPhase] = useState<'review' | 'playing' | 'summary'>(() =>
    initialMode === 'mistake-retest' ? 'review' : 'playing',
  );
  const [questionIdx, setQuestionIdx] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [wordOutcomes, setWordOutcomes] = useState<
    {
      word: string;
      correct: boolean;
      mistakeKey: string;
      sourceMode: 'vocab' | 'phonetics';
      phoneticItemId?: string;
    }[]
  >([]);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    pickedWord: string;
  } | null>(null);
  const [claimed, setClaimed] = useState(false);

  // Synchronous anti-cheat re-entry locks
  const answeringRef = useRef(false);
  const advancingRef = useRef(false);
  const completedRef = useRef(false);

  const totalCount = questions.length;
  const currentQuestion = questions[questionIdx];

  const switchMode = (
    nextMode: 'vocab' | 'phonetics' | 'mistake-retest',
    nextCat: HeritagePhoneticCategory = phoneticCat,
  ) => {
    if (completedRef.current || phase === 'summary') return;
    if (
      nextMode === labMode &&
      (nextMode !== 'phonetics' || nextCat === phoneticCat) &&
      questionIdx === 0 &&
      !feedback &&
      !explicitRetestQuestions
    ) {
      return;
    }
    audioService.stopSpeech();
    answeringRef.current = false;
    advancingRef.current = false;
    setLockedPolicy(rewardPolicy);
    setExplicitRetestQuestions(null);
    setLabMode(nextMode);
    setPhoneticCat(nextCat);
    setPhase(nextMode === 'mistake-retest' ? 'review' : 'playing');
    setQuestionIdx(0);
    setShowHint(false);
    setCombo(0);
    setMaxCombo(0);
    setWordOutcomes([]);
    setFeedback(null);
  };
  const correctCount = wordOutcomes.filter((item) => item.correct).length;
  const rawReward = calculateListeningTokens(correctCount, totalCount);
  const finalTokens = lockedPolicy
    ? applyQuestRewardMultiplier(rawReward.total, lockedPolicy.multiplier, lockedPolicy.maxTokensCap)
    : rawReward.total;
  const reward = { ...rawReward, total: finalTokens };

  // Refresh lockedPolicy whenever resting in the pre-round review phase (e.g. after keepOpen Round 1 claim)
  useEffect(() => {
    if (phase === 'review') {
      setLockedPolicy(rewardPolicy);
    }
  }, [phase, rewardPolicy]);

  // Reset locks cleanly whenever question or phase transitions (completedRef resets only after leaving summary)
  useEffect(() => {
    answeringRef.current = false;
    advancingRef.current = false;
    if (phase === 'review') {
      completedRef.current = false;
    }
  }, [questionIdx, phase]);

  // Auto-speak the target word whenever a new question appears in playing phase
  useEffect(() => {
    if (phase !== 'playing' || !currentQuestion) return;
    audioService.speak(currentQuestion.targetWord.word, 'zh-TW', 0.92);
  }, [phase, questionIdx, currentQuestion]);

  // Cancel any ongoing speech synthesis when leaving the view
  useEffect(() => {
    return () => {
      audioService.stopSpeech();
    };
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        window.scrollTo({ top: 0, behavior: 'auto' });
      } catch {
        // Ignore in restricted environments
      }
    }
  }, [phase]);

  const speakNormal = () => {
    if (!currentQuestion) return;
    audioService.speak(currentQuestion.targetWord.word, 'zh-TW', 0.92);
  };

  const speakSlow = () => {
    if (!currentQuestion) return;
    audioService.speak(currentQuestion.targetWord.word, 'zh-TW', 0.65);
  };

  const speakContextSentence = () => {
    if (!currentQuestion) return;
    const fullSentence = currentQuestion.targetWord.contextSentence.replace(
      '___',
      currentQuestion.targetWord.word,
    );
    audioService.speak(fullSentence, 'zh-TW', 0.88);
  };

  const handleExit = () => {
    audioService.stopSpeech();
    onExit();
  };

  const handlePickChoice = (choice: ChineseListeningChoice) => {
    if (phase !== 'playing' || !currentQuestion || feedback || answeringRef.current || completedRef.current) {
      return;
    }
    answeringRef.current = true;

    const isCorrect = choice.isTarget;
    if (isCorrect) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setMaxCombo((prev) => Math.max(prev, nextCombo));
      audioService.playCorrect(nextCombo);
    } else {
      setCombo(0);
      audioService.playNudge();
    }

    setWordOutcomes((prev) => [
      ...prev,
      {
        word: currentQuestion.targetWord.word,
        correct: isCorrect,
        mistakeKey: currentQuestion.mistakeKey,
        sourceMode: currentQuestion.sourceMode,
        phoneticItemId: currentQuestion.phoneticItemId,
      },
    ]);
    setFeedback({
      isCorrect,
      pickedWord: choice.word,
    });
  };

  const handleNextQuestion = () => {
    if (phase !== 'playing' || !feedback || advancingRef.current || completedRef.current) return;
    advancingRef.current = true;
    audioService.stopSpeech();

    setFeedback(null);
    setShowHint(false);

    if (questionIdx + 1 < totalCount) {
      setQuestionIdx((idx) => idx + 1);
    } else {
      setPhase('summary');
      audioService.playChest();
    }
  };

  const emitCompletion = (keepOpen: boolean) => {
    if (completedRef.current) return;
    completedRef.current = true;
    setClaimed(true);
    audioService.stopSpeech();
    audioService.playToken();

    const listeningOutcomes: ChineseListeningOutcomeInput[] = wordOutcomes.map((o) => ({
      key: o.mistakeKey,
      mode: o.sourceMode,
      correct: o.correct,
      ...(o.phoneticItemId ? { itemId: o.phoneticItemId } : {}),
      tier,
    }));

    onComplete({
      tier,
      correctCount,
      totalCount,
      tokensEarned: reward.total,
      rawTokensEarned: rawReward.total,
      // Keep universal reading `wordMastery` clean of audio-first listening / heritage phonetic misses
      wordOutcomes: [],
      listeningOutcomes,
      keepOpen,
    });
  };

  const handleClaimReward = () => {
    emitCompletion(false);
  };

  const handleStartSessionMissedRetest = () => {
    if (phase !== 'summary' || advancingRef.current) return;
    const missedQuestions = questions.filter((_, idx) => wordOutcomes[idx] && !wordOutcomes[idx].correct);
    if (missedQuestions.length === 0) return;
    advancingRef.current = true;
    // Save & claim current round results without closing the view
    if (!completedRef.current) {
      emitCompletion(true);
    }
    const nextNonce = roundNonce + 1;
    setRoundNonce(nextNonce);
    // Re-shuffle choices on each missed question for honest audio-first retest
    const rebuilt: ActiveListeningQuestion[] = missedQuestions.map((q, idx) => {
      if (q.sourceMode === 'phonetics' && q.phoneticItemId) {
        const hq = buildHeritagePhoneticQuestionById(q.phoneticItemId, 3037 + nextNonce * 41 + idx * 13);
        if (hq) return heritageQuestionToActive(hq, tier);
      }
      const vocabRebuilt = buildChineseListeningVocabRetestQuestions([q.targetWord.word])[0];
      if (vocabRebuilt) {
        return {
          ...vocabRebuilt,
          id: `${vocabRebuilt.id}-session-${nextNonce}-${idx}`,
          sourceMode: 'vocab',
          mistakeKey: q.mistakeKey,
        };
      }
      return { ...q, id: `${q.id}-retest-${nextNonce}-${idx}` };
    });

    setClaimed(false);
    setExplicitRetestQuestions(rebuilt);
    setLabMode('mistake-retest');
    setQuestionIdx(0);
    setShowHint(false);
    setCombo(0);
    setMaxCombo(0);
    setWordOutcomes([]);
    setFeedback(null);
    setPhase('review');
  };

  // Keyboard shortcuts (1-4 to pick, Enter/Space to advance, R to replay)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase !== 'playing' || !currentQuestion) return;
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (feedback) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleNextQuestion();
        }
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        speakNormal();
        return;
      }

      const idx = CHOICE_KEYS.indexOf(e.key);
      if (idx !== -1 && currentQuestion.choices[idx]) {
        e.preventDefault();
        handlePickChoice(currentQuestion.choices[idx]);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const progressPct =
    phase === 'summary'
      ? 100
      : totalCount > 0
        ? Math.round(((questionIdx + (feedback ? 1 : 0)) / totalCount) * 100)
        : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {lockedPolicy && <RewardPolicyBanner policy={lockedPolicy} lang="zh" />}
      {/* Top Arcade HUD */}
      <div className="qv-surface rounded-2xl px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExit}
              className="qv-btn inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-sm font-bold text-[#57534E] hover:bg-[#F3EFE7]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{returnLabel}</span>
            </button>

            <span
              className="rounded-full px-2.5 py-1 text-xs font-extrabold"
              style={{ backgroundColor: tierMeta.bgHex, color: tierMeta.colorHex }}
            >
              {tierMeta.shortLabel}
            </span>

            <span className="rounded-full bg-[#F3EFE7] px-2.5 py-1 text-xs font-extrabold text-[#1C1917] tabular-nums">
              {phase === 'review'
                ? `複習 ${totalCount} 題`
                : phase === 'summary'
                  ? `完成 ${totalCount} / ${totalCount} 題`
                  : `第 ${questionIdx + 1} / ${totalCount} 題`}
            </span>
          </div>

          <div className="flex items-center gap-2 tabular-nums">
            {combo >= 2 && phase === 'playing' && (
              <motion.span
                key={combo}
                initial={prefersReduced ? false : { scale: 0.8 }}
                animate={{ scale: 1 }}
                className="inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] border border-[#F97316] px-2.5 py-1 text-xs font-extrabold text-[#C2410C]"
              >
                <Flame className="h-3.5 w-3.5 fill-current text-[#EA580C]" />
                {combo}× 連擊
              </motion.span>
            )}

            <button
              type="button"
              onClick={onToggleZhuyin}
              className={`qv-btn rounded-full border-2 px-2.5 py-1 text-xs font-extrabold transition-colors ${
                showZhuyin
                  ? 'border-[#1C1917] bg-[#FEF3C7] text-[#92400E]'
                  : 'border-[#E7E2D8] bg-white text-[#57534E]'
              }`}
            >
              注音：{showZhuyin ? '開' : '關'}
            </button>
          </div>
        </div>

        {/* Mode Switcher: Standard Vocab vs. Heritage Phonetics vs. Saved Listening Mistakes */}
        {phase !== 'summary' && !claimed && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              data-testid="listening-mode-vocab"
              onClick={() => switchMode('vocab')}
              className={`qv-btn rounded-full border-2 px-3 py-1 text-xs font-extrabold transition-colors ${
                labMode === 'vocab'
                  ? 'border-[#1C1917] bg-[#2563EB] text-white'
                  : 'border-[#E7E2D8] bg-white text-[#57534E]'
              }`}
            >
              👂 詞彙聽辨
            </button>
            <button
              type="button"
              data-testid="listening-mode-phonetics"
              onClick={() => switchMode('phonetics')}
              className={`qv-btn rounded-full border-2 px-3 py-1 text-xs font-extrabold transition-colors ${
                labMode === 'phonetics'
                  ? 'border-[#1C1917] bg-[#0D9488] text-white'
                  : 'border-[#E7E2D8] bg-white text-[#57534E]'
              }`}
            >
              🎯 華裔注音辨音專訓
            </button>
            {(mistakeStats.totalCount > 0 || labMode === 'mistake-retest') && (
              <button
                type="button"
                data-testid="listening-mode-mistake-retest"
                onClick={() => switchMode('mistake-retest')}
                className={`qv-btn rounded-full border-2 px-3 py-1 text-xs font-extrabold tabular-nums transition-colors ${
                  labMode === 'mistake-retest'
                    ? 'border-[#1C1917] bg-[#EA580C] text-white'
                    : 'border-[#FED7AA] bg-[#FFF7ED] text-[#9A3412]'
                }`}
              >
                🎧 待重聽錯題 ({explicitRetestQuestions ? explicitRetestQuestions.length : mistakeStats.totalCount})
              </button>
            )}

            {labMode === 'phonetics' && (
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: '全部綜合' },
                    { id: 'retroflex', label: '平捲舌 ㄓ/ㄗ' },
                    { id: 'nasal', label: '前後鼻音 ㄣ/ㄥ' },
                    { id: 'tone23', label: '二三聲 ˊ/ˇ' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => switchMode('phonetics', cat.id)}
                    className={`qv-btn rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold transition-colors ${
                      phoneticCat === cat.id
                        ? 'border-[#0F766E] bg-[#CCFBF1] text-[#0F766E]'
                        : 'border-[#E7E2D8] bg-[#FAF7F2] text-[#57534E]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Progress Bar */}
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3EFE7] border border-[#E7E2D8]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#2563EB] via-[#0D9488] to-[#059669] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

        {/* PRE-RETEST PHONETIC & VOCAB REVIEW DECK */}
        {phase === 'review' && (
          <section
            data-testid="listening-mistake-review"
            className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4"
          >
            {totalCount === 0 ? (
              <div className="text-center py-6 space-y-3">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl border-2 border-[#1C1917] bg-[#ECFDF5] text-3xl">
                  🎉
                </div>
                <h1 className="font-display text-2xl font-extrabold text-[#1C1917]">
                  中文聽音辨字錯題全數清空！
                </h1>
                <p className="text-sm font-semibold text-[#57534E]">
                  目前沒有待重聽的字詞或注音辨音題，可以挑一組新挑戰繼續練習耳朵喔！
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => switchMode('vocab')}
                    className="qv-btn min-h-[42px] rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-2 text-xs sm:text-sm font-extrabold text-white"
                  >
                    👂 開始詞彙聽辨
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('phonetics')}
                    className="qv-btn min-h-[42px] rounded-2xl border-2 border-[#1C1917] bg-[#0D9488] px-4 py-2 text-xs sm:text-sm font-extrabold text-white"
                  >
                    🎯 開始華裔注音辨音
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-2.5">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3 py-0.5 text-xs font-extrabold text-[#C2410C]">
                      🎧 Step 1 / 2 · 先複習發音秘訣，再用純聽音重考
                    </span>
                    <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
                      聽錯字詞複習小卡（{totalCount} 題）
                    </h1>
                  </div>
                  {!explicitRetestQuestions && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        data-testid="listening-retest-scope-today"
                        disabled={mistakeStats.todayCount === 0}
                        aria-pressed={retestScope === 'today' && mistakeStats.todayCount > 0}
                        onClick={() => setRetestScope('today')}
                        className={`qv-btn min-h-[34px] rounded-full border-2 px-3 py-1 text-xs font-extrabold tabular-nums disabled:opacity-45 ${
                          retestScope === 'today' && mistakeStats.todayCount > 0
                            ? 'border-[#1C1917] bg-[#EA580C] text-white'
                            : 'border-[#FED7AA] bg-white text-[#9A3412]'
                        }`}
                      >
                        🔥 今日剛錯 ({mistakeStats.todayCount})
                      </button>
                      <button
                        type="button"
                        data-testid="listening-retest-scope-all"
                        aria-pressed={retestScope === 'all' || mistakeStats.todayCount === 0}
                        onClick={() => setRetestScope('all')}
                        className={`qv-btn min-h-[34px] rounded-full border-2 px-3 py-1 text-xs font-extrabold tabular-nums ${
                          retestScope === 'all' || mistakeStats.todayCount === 0
                            ? 'border-[#1C1917] bg-[#EA580C] text-white'
                            : 'border-[#FED7AA] bg-white text-[#9A3412]'
                        }`}
                      >
                        🟠 全部待補考 ({mistakeStats.totalCount})
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[52vh] overflow-y-auto pr-1">
                  {questions.map((q) => (
                    <div
                      key={q.id}
                      data-testid={`listening-review-card-${q.mistakeKey}`}
                      className="rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF8F4] p-3.5 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-display text-xl font-extrabold text-[#1C1917]">
                            <RubyWord
                              word={q.targetWord.word}
                              zhuyin={q.targetWord.zhuyin}
                              showZhuyin={true}
                              zhuyinClassName="text-[#2563EB]"
                            />
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            {q.phoneticBadge && (
                              <span className="rounded-full bg-[#F0FDFA] border border-[#5EEAD4] px-2 py-0.5 text-[10px] font-extrabold text-[#0F766E]">
                                🎯 {q.phoneticBadge}
                              </span>
                            )}
                            <span className="text-[11px] font-bold text-[#1D4ED8]">
                              {q.targetWord.englishBridge}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => audioService.speak(q.targetWord.word, 'zh-TW', 0.85)}
                          aria-label={`朗讀 ${q.targetWord.word}`}
                          className="qv-btn inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#BFDBFE] bg-white text-[#2563EB]"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-xs font-semibold text-[#57534E] leading-snug">
                        {q.phoneticTip
                          ? `💡 ${q.phoneticTip}`
                          : `意思：${q.targetWord.plainBridge}`}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <p className="text-xs font-bold text-[#78716C]">
                    💡 純聽音重考答對 1 次即移出待重聽清單！
                  </p>
                  <button
                    type="button"
                    data-testid="listening-start-retest-btn"
                    onClick={() => {
                      if (questions.length === 0) return;
                      audioService.stopSpeech();
                      completedRef.current = false;
                      answeringRef.current = false;
                      advancingRef.current = false;
                      setQuestionIdx(0);
                      setShowHint(false);
                      setCombo(0);
                      setMaxCombo(0);
                      setWordOutcomes([]);
                      setFeedback(null);
                      setClaimed(false);
                      setPhase('playing');
                    }}
                    className="qv-arcade-btn inline-flex min-h-[48px] items-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#059669] px-6 py-2.5 font-display text-sm sm:text-base font-extrabold text-white"
                    style={{ borderBottomColor: '#065F46' }}
                  >
                    <Headphones className="h-5 w-5" />
                    <span>我聽熟了！開始純聽音重考 ({totalCount} 題)</span>
                  </button>
                </div>
              </>
            )}
          </section>
        )}

        {/* PLAYING PHASE */}
        {phase === 'playing' && currentQuestion && (
          <motion.section
            key={currentQuestion.id}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.14 }}
            className="qv-surface rounded-3xl p-5 sm:p-8 space-y-5"
          >
            {/* Central Earphone & Audio Controls */}
            <div className="rounded-3xl bg-gradient-to-b from-[#EFF6FF] to-[#FAF7F2] border-2 border-[#BFDBFE] p-5 sm:p-6 text-center space-y-4">
              <div className="flex flex-col items-center gap-2">
                <div className="inline-flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#1C1917] bg-[#2563EB] text-white shadow-sm">
                  <Headphones className="h-8 w-8" />
                </div>
                {currentQuestion.phoneticCategoryLabel && (
                  <span
                    data-testid="heritage-phonetic-badge"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#5EEAD4] bg-[#F0FDFA] px-3 py-0.5 text-xs font-extrabold text-[#0F766E]"
                  >
                    <span>🎯 {currentQuestion.phoneticCategoryLabel}</span>
                    <span>·</span>
                    <span>{currentQuestion.phoneticBadge}</span>
                  </span>
                )}
                <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
                  {labMode === 'phonetics' ? '🎯 華裔注音辨音專訓' : '👂 聽音辨字特訓'}
                </h1>
                <p className="text-sm font-bold text-[#44403C]">
                  {labMode === 'phonetics'
                    ? '仔細分辨平捲舌、前後鼻音或二三聲，選出正確字詞！'
                    : '先聽聲音，選出正確的繁體字詞！'}
                </p>
              </div>

              {/* Primary + Secondary Speech Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={speakNormal}
                  className="qv-arcade-btn inline-flex items-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-6 py-3.5 font-display text-base sm:text-lg font-extrabold text-white"
                  style={{ borderBottomColor: '#1E3A8A' }}
                >
                  <Volume2 className="h-5 w-5" />
                  <span>重聽詞語</span>
                </button>

                <button
                  type="button"
                  onClick={speakSlow}
                  className="qv-btn inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#FEF3C7] px-4 py-3 text-sm font-extrabold text-[#92400E]"
                >
                  <span>🐢 慢速朗讀</span>
                </button>

                <button
                  type="button"
                  onClick={speakContextSentence}
                  className="qv-btn inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#ECFDF5] px-4 py-3 text-sm font-extrabold text-[#065F46]"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>聽例句</span>
                </button>
              </div>

              {/* Optional English Hint Toggle */}
              <div className="pt-1 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowHint((prev) => !prev)}
                  className={`qv-btn inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition-colors ${
                    showHint
                      ? 'border-[#F59E0B] bg-[#FFFBEB] text-[#92400E]'
                      : 'border-[#D8D0C1] bg-white text-[#57534E]'
                  }`}
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  <span>{showHint ? '收合英文提示' : '英文提示'}</span>
                </button>

                {showHint && (
                  <div className="w-full max-w-md rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-2.5 text-sm font-bold text-[#78350F]">
                    <div className="text-[#1D4ED8] font-extrabold">
                      English Meaning: {currentQuestion.targetWord.englishBridge}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 4 Blooket-Style Choice Tiles (Zhuyin intentionally hidden before answering) */}
            <div className="space-y-2">
              {!feedback && (
                <div className="flex items-center justify-between px-1 text-xs font-bold text-[#78716C]">
                  <span>點選正確的繁體字詞（或按鍵盤 1–4）</span>
                  {showZhuyin && <span>作答後會在解析卡顯示完整注音</span>}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {currentQuestion.choices.map((choice, idx) => {
                  const palette = BLOO_COLORS[idx % BLOO_COLORS.length];
                  const isCorrectChoice = Boolean(feedback && choice.isTarget);
                  const isWrongPicked = Boolean(
                    feedback && !feedback.isCorrect && feedback.pickedWord === choice.word,
                  );

                  let bgColor = palette.bg;
                  let borderBottomColor = palette.border;
                  let opacity = 1;

                  if (feedback) {
                    if (isCorrectChoice) {
                      bgColor = '#059669';
                      borderBottomColor = '#065F46';
                    } else if (isWrongPicked) {
                      bgColor = '#E11D48';
                      borderBottomColor = '#9F1239';
                    } else {
                      opacity = 0.42;
                    }
                  }

                  return (
                    <button
                      key={choice.word}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => handlePickChoice(choice)}
                      className="qv-arcade-btn flex items-center justify-between gap-3 rounded-2xl border-2 border-[#1C1917] px-5 py-4 text-left font-display text-2xl font-extrabold text-white disabled:cursor-default transition-opacity"
                      style={{
                        backgroundColor: bgColor,
                        borderBottomColor,
                        opacity,
                      }}
                    >
                      <span className="flex items-center gap-2">
                        {feedback ? (
                          <RubyWord
                            word={choice.word}
                            zhuyin={choice.zhuyin}
                            showZhuyin={showZhuyin && Boolean(choice.zhuyin)}
                            zhuyinClassName="text-white/90"
                          />
                        ) : (
                          <span>{choice.word}</span>
                        )}
                        {feedback && !choice.zhuyin && !choice.isTarget && (
                          <span className="rounded-full bg-black/25 px-2 py-0.5 text-[11px] font-bold">
                            常見錯字
                          </span>
                        )}
                      </span>

                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-black/20 text-xs font-extrabold tabular-nums">
                        {CHOICE_KEYS[idx]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Post-Answer Teaching & Explanation Card */}
            {feedback && (
              <motion.div
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`rounded-3xl border-2 p-5 space-y-4 ${
                  feedback.isCorrect
                    ? 'border-[#059669] bg-[#ECFDF5]'
                    : 'border-[#F59E0B] bg-[#FFFBEB]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {feedback.isCorrect ? (
                      <CheckCircle2 className="h-6 w-6 text-[#059669] shrink-0" />
                    ) : (
                      <XCircle className="h-6 w-6 text-[#E11D48] shrink-0" />
                    )}
                    <span
                      className={`font-display text-lg font-extrabold ${
                        feedback.isCorrect ? 'text-[#065F46]' : 'text-[#92400E]'
                      }`}
                    >
                      {feedback.isCorrect
                        ? '太棒了！聽得超準！'
                        : '差一點點！一起看清楚字形和讀音吧！'}
                    </span>
                  </div>

                  {!feedback.isCorrect && (
                    <span className="rounded-full bg-[#FFF1F2] border border-[#FECDD3] px-3 py-1 text-xs font-extrabold text-[#BE123C]">
                      你選了：{feedback.pickedWord}
                    </span>
                  )}
                </div>

                {/* Correct Word with Full MOE Zhuyin + Bridges */}
                <div className="rounded-2xl bg-white border border-[#E7E2D8] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="font-display text-3xl font-extrabold text-[#1C1917]">
                        <RubyWord
                          word={currentQuestion.targetWord.word}
                          zhuyin={currentQuestion.targetWord.zhuyin}
                          showZhuyin={true}
                          zhuyinClassName="text-[#2563EB]"
                        />
                      </div>
                      <span className="rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-3 py-1 text-xs sm:text-sm font-extrabold text-[#1D4ED8]">
                        {currentQuestion.targetWord.englishBridge}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={speakNormal}
                      aria-label={`重聽 ${currentQuestion.targetWord.word}`}
                      className="qv-btn inline-flex items-center gap-1 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 text-xs font-extrabold text-[#1D4ED8]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>再聽一次</span>
                    </button>
                  </div>

                  <p className="text-sm font-bold text-[#44403C]">
                    {currentQuestion.phoneticTip
                      ? `發音秘訣：${currentQuestion.phoneticTip}`
                      : `意思：${currentQuestion.targetWord.plainBridge}`}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF7F2] px-3.5 py-2.5">
                    <p className="text-sm sm:text-base font-semibold text-[#1C1917] leading-relaxed">
                      例句：「
                      {currentQuestion.targetWord.contextSentence.split('___').map((part, i, arr) => (
                        <React.Fragment key={i}>
                          {part}
                          {i < arr.length - 1 && (
                            <span className="mx-0.5 rounded-md bg-[#FEF3C7] px-1.5 py-0.5 font-extrabold text-[#92400E]">
                              {currentQuestion.targetWord.word}
                            </span>
                          )}
                        </React.Fragment>
                      ))}
                      」
                    </p>
                    <button
                      type="button"
                      onClick={speakContextSentence}
                      className="qv-btn inline-flex items-center gap-1 rounded-full border border-[#E7E2D8] bg-white px-2.5 py-1 text-xs font-extrabold text-[#2563EB] shrink-0"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>朗讀例句</span>
                    </button>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="qv-arcade-btn inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#1C1917] px-6 py-3 font-display text-base font-extrabold text-white"
                    style={{ borderBottomColor: '#000000' }}
                  >
                    <span>{questionIdx + 1 < totalCount ? '下一題' : '開啟成績寶箱'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </motion.section>
        )}

        {/* SUMMARY / CHEST REWARD PHASE */}
        {phase === 'summary' && (
          <motion.section
            key="listening-summary"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="qv-surface rounded-3xl p-6 sm:p-8 text-center space-y-6"
          >
            <div className="flex flex-col items-center gap-3">
              <div className="qv-float inline-flex h-20 w-20 items-center justify-center rounded-3xl border-2 border-[#1C1917] bg-[#FEF3C7] text-[#D97706]">
                <Trophy className="h-11 w-11" />
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
                🏆 聽音辨字大成功！
              </h1>
              <p className="text-sm sm:text-base font-bold text-[#57534E]">
                基礎 +{reward.base} · 答對 +{reward.perCorrect}
                {reward.perfectBonus > 0 ? ` · 🌟 完美全對 +${reward.perfectBonus}` : ''}
              </p>
            </div>

            <div className="mx-auto grid max-w-md grid-cols-3 gap-3 tabular-nums">
              <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-3">
                <div className="text-xs font-bold text-[#065F46]">答對題數</div>
                <div className="font-display text-2xl font-extrabold text-[#047857]">
                  {correctCount} / {totalCount}
                </div>
              </div>
              <div className="rounded-2xl bg-[#FFF7ED] border border-[#FED7AA] p-3">
                <div className="text-xs font-bold text-[#9A3412]">最高連擊</div>
                <div className="font-display text-2xl font-extrabold text-[#C2410C]">
                  {maxCombo}×
                </div>
              </div>
              <div className="rounded-2xl bg-[#FEF3C7] border border-[#FDE68A] p-3">
                <div className="text-xs font-bold text-[#92400E]">寶箱代幣</div>
                <div className="font-display text-2xl font-extrabold text-[#B45309]">
                  +{reward.total}
                </div>
              </div>
            </div>

            {/* Learned Words List */}
            <div className="text-left space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-extrabold text-[#1C1917]">
                  本次特訓詞語清單（點喇叭可再複習發音）
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {questions.map((q, idx) => {
                  const outcome = wordOutcomes[idx];
                  const isCorrect = outcome?.correct ?? false;
                  return (
                    <div
                      key={q.id}
                      className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 ${
                        isCorrect
                          ? 'border-[#A7F3D0] bg-[#ECFDF5]/60'
                          : 'border-[#FECDD3] bg-[#FFF1F2]/70'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {isCorrect ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0 text-[#E11D48]" />
                        )}
                        <div className="min-w-0">
                          <div className="font-display text-lg font-extrabold text-[#1C1917]">
                            <RubyWord
                              word={q.targetWord.word}
                              zhuyin={q.targetWord.zhuyin}
                              showZhuyin={showZhuyin}
                              zhuyinClassName="text-[#2563EB]"
                            />
                          </div>
                          <div className="truncate text-xs font-semibold text-[#57534E]">
                            {q.targetWord.englishBridge}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => audioService.speak(q.targetWord.word, 'zh-TW', 0.92)}
                        aria-label={`朗讀 ${q.targetWord.word}`}
                        className="qv-btn inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E7E2D8] bg-white text-[#2563EB]"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
              {wordOutcomes.some((o) => !o.correct) && (
                <button
                  type="button"
                  data-testid="listening-retest-missed-btn"
                  onClick={handleStartSessionMissedRetest}
                  className="qv-arcade-btn inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#EA580C] px-6 py-4 font-display text-base sm:text-lg font-extrabold text-white"
                  style={{ borderBottomColor: '#9A3412' }}
                >
                  <Headphones className="h-5 w-5" />
                  <span>
                    🔁 先複習發音 → 重聽剛錯的 {wordOutcomes.filter((o) => !o.correct).length} 題
                  </span>
                </button>
              )}
              <button
                type="button"
                disabled={claimed}
                onClick={handleClaimReward}
                className="qv-arcade-btn inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-8 py-4 font-display text-lg font-extrabold text-[#1C1917] tabular-nums disabled:opacity-50"
                style={{ borderBottomColor: '#B45309' }}
              >
                <Sparkles className="h-5 w-5" />
                <Coins className="h-5 w-5" />
                <span>{claimed ? '已領取獎勵！' : `領取 +${reward.total} 代幣`}</span>
              </button>
            </div>
          </motion.section>
        )}
    </div>
  );
};
