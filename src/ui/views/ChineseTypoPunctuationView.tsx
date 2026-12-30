import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Coins,
  Lightbulb,
  RotateCcw,
  Search,
  ShoppingBag,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { audioService } from '../../core/audio';
import { applyQuestRewardMultiplier, type QuestRewardPolicy } from '../../core/economy';
import type { WordOutcomeInput } from '../../core/mastery';
import {
  TYPO_PUNCTUATION_BASE_TOKENS,
  TYPO_PUNCTUATION_PERFECT_BONUS,
  type TypoPunctuationSet,
} from '../../subjects/chinese/twPracticalTypes';
import { CollectibleArt } from '../artwork/CollectibleArt';
import { GuidedModeToggle } from '../components/GuidedModeToggle';
import { RewardPolicyBanner } from '../components/RewardPolicyBanner';
import { RubySentence } from '../components/RubySentence';
import { RubyWord } from '../components/RubyWord';
import { useGuidedTelemetry } from '../hooks/useGuidedTelemetry';
import { BLOOKET_CHOICE_PALETTE as CHOICE_STYLES } from '../theme/choicePalette';

export interface TypoPunctuationCompletionPayload {
  setId: string;
  setTitle: string;
  tier: TypoPunctuationSet['tier'];
  tokensEarned: number;
  rawTokensEarned: number;
  accuracyPct: number;
  maxCombo: number;
  assisted?: boolean;
  durationSec?: number;
  zhuyinOn?: boolean;
  wordOutcomes: WordOutcomeInput[];
}

interface ChineseTypoPunctuationViewProps {
  questSet: TypoPunctuationSet;
  equippedCollectibleId: string;
  isAvatarShiny?: boolean;
  showZhuyin: boolean;
  rewardPolicy?: QuestRewardPolicy;
  onToggleZhuyin: () => void;
  onComplete: (payload: TypoPunctuationCompletionPayload) => void;
  onExit: () => void;
  onGoToMarket: () => void;
}

function deterministicShuffle(choices: readonly string[], seedStr: string): string[] {
  const arr = [...choices];
  let s = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    s ^= seedStr.charCodeAt(i);
    s = Math.imul(s, 16777619);
  }
  for (let i = arr.length - 1; i > 0; i -= 1) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const ChineseTypoPunctuationView: React.FC<ChineseTypoPunctuationViewProps> = ({
  questSet,
  equippedCollectibleId,
  isAvatarShiny = false,
  showZhuyin,
  rewardPolicy,
  onToggleZhuyin,
  onComplete,
  onExit,
  onGoToMarket,
}) => {
  const { assisted, assistedRef, toggleAssisted, resetTelemetry, getDurationSec } =
    useGuidedTelemetry();
  const [lockedPolicy, setLockedPolicy] = useState<QuestRewardPolicy | undefined>(() => rewardPolicy);
  const policyMult = lockedPolicy?.multiplier ?? 1;

  const [qIndex, setQIndex] = useState(0);
  // For typo questions, child taps the wrong char first to spotlight it
  const [spottedTypo, setSpottedTypo] = useState(false);
  const [spotWrongTaps, setSpotWrongTaps] = useState<number[]>([]);
  const [spotHintActive, setSpotHintActive] = useState(false);

  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [done, setDone] = useState(false);
  const [finalAwarded, setFinalAwarded] = useState(0);

  const answeringRef = useRef(false);
  const settledRef = useRef(false);
  const correctCountRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const outcomesRef = useRef<WordOutcomeInput[]>([]);

  useEffect(() => () => audioService.stopSpeech(), []);

  const item = questSet.items[qIndex];
  const shuffledChoices = useMemo(
    () => (item ? deterministicShuffle(item.choices, `${questSet.id}-${item.id}`) : []),
    [item, questSet.id],
  );
  const sentenceChars = useMemo(
    () => (item ? Array.from(item.rawSentence) : []),
    [item],
  );

  const resetQuestionState = () => {
    answeringRef.current = false;
    setSelectedChoice(null);
    setSpottedTypo(false);
    setSpotWrongTaps([]);
    setSpotHintActive(false);
  };

  const handleRestart = () => {
    audioService.stopSpeech();
    setLockedPolicy(rewardPolicy);
    resetTelemetry();
    settledRef.current = false;
    correctCountRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    outcomesRef.current = [];
    setQIndex(0);
    setCorrectCount(0);
    setMaxCombo(0);
    setDone(false);
    setFinalAwarded(0);
    resetQuestionState();
  };

  const handleTapChar = (charIdx: number) => {
    if (!item || item.kind !== 'typo' || spottedTypo || selectedChoice !== null) return;
    if (charIdx === item.wrongCharIndex) {
      setSpottedTypo(true);
      audioService.playToken();
    } else {
      audioService.playNudge();
      const nextTaps = spotWrongTaps.includes(charIdx)
        ? spotWrongTaps
        : [...spotWrongTaps, charIdx];
      setSpotWrongTaps(nextTaps);
      if (nextTaps.length >= 2) {
        setSpotHintActive(true);
      }
    }
  };

  const handlePickChoice = (choice: string) => {
    if (!item || answeringRef.current || selectedChoice !== null) return;
    if (item.kind === 'typo' && !spottedTypo) return;
    answeringRef.current = true;
    setSelectedChoice(choice);

    const isRight = choice === item.correctAnswer;
    const nextCorrect = isRight ? correctCountRef.current + 1 : correctCountRef.current;
    const nextCombo = isRight ? comboRef.current + 1 : 0;
    const nextMax = Math.max(maxComboRef.current, nextCombo);

    correctCountRef.current = nextCorrect;
    comboRef.current = nextCombo;
    maxComboRef.current = nextMax;

    setCorrectCount(nextCorrect);
    setMaxCombo(nextMax);

    outcomesRef.current = [
      ...outcomesRef.current,
      {
        word: item.focusWord,
        subjectId: 'chinese',
        tier: questSet.tier,
        outcome: isRight ? 'clean' : 'missed',
        ...(assistedRef.current ? { assisted: true } : {}),
      },
    ];

    if (isRight) {
      audioService.playCorrect(nextCombo);
    } else {
      audioService.playNudge();
    }
  };

  const handleNext = () => {
    if (!answeringRef.current) return;
    audioService.stopSpeech();
    if (qIndex + 1 < questSet.items.length) {
      resetQuestionState();
      setQIndex(qIndex + 1);
      return;
    }

    if (settledRef.current) return;
    answeringRef.current = false;
    settledRef.current = true;

    const total = questSet.items.length;
    const accuracyPct = total > 0 ? Math.round((correctCountRef.current / total) * 100) : 100;
    const isPerfect = correctCountRef.current === total;
    const rawTokensEarned =
      TYPO_PUNCTUATION_BASE_TOKENS + (isPerfect ? TYPO_PUNCTUATION_PERFECT_BONUS : 0);
    const tokensEarned = applyQuestRewardMultiplier(
      rawTokensEarned,
      policyMult,
      lockedPolicy?.maxTokensCap,
    );
    setFinalAwarded(tokensEarned);
    setDone(true);
    audioService.playChest();

    onComplete({
      setId: questSet.id,
      setTitle: questSet.title,
      tier: questSet.tier,
      tokensEarned,
      rawTokensEarned,
      accuracyPct,
      maxCombo: maxComboRef.current,
      assisted: assistedRef.current || undefined,
      durationSec: getDurationSec(),
      zhuyinOn: showZhuyin,
      wordOutcomes: outcomesRef.current,
    });
  };

  if (done) {
    const total = questSet.items.length;
    const accuracyPct = total > 0 ? Math.round((correctCount / total) * 100) : 100;
    return (
      <div className="mx-auto max-w-xl" data-testid="typo-punctuation-summary">
        <div className="qv-surface rounded-3xl p-6 sm:p-8 text-center space-y-5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-3.5 py-1 text-xs font-extrabold text-[#B45309]">
            <Trophy className="h-4 w-4" />
            <span>火眼金睛診所過關！</span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <CollectibleArt
              id={equippedCollectibleId}
              size={84}
              shiny={isAvatarShiny}
              className="border-2 border-[#4A3426]"
            />
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
              {questSet.title}
            </h1>
            <p className="text-sm font-bold text-[#57534E]">
              答對 {correctCount} / {total} 題（正確率 {accuracyPct}% · 最高連擊 {maxCombo}×）
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-2xl border-2 border-[#4A3426] bg-[#FEF3C7] px-5 py-2.5 font-display text-xl font-extrabold text-[#92400E] tabular-nums">
            <Coins className="h-5 w-5 text-[#D97706]" />
            <span>+{finalAwarded} 代幣！</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleRestart}
              className="qv-btn min-h-[48px] rounded-2xl border-2 border-[#4A3426] bg-white px-4 py-2.5 font-display text-sm font-extrabold text-[#4A3426] inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="h-4 w-4" />
              <span>再挑戰一次</span>
            </button>
            <button
              type="button"
              onClick={onGoToMarket}
              className="qv-btn min-h-[48px] rounded-2xl border-2 border-[#4A3426] bg-[#F59E0B] px-4 py-2.5 font-display text-sm font-extrabold text-[#1C1917] inline-flex items-center justify-center gap-1.5"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>去開盲盒</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="qv-btn min-h-[48px] rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2] px-4 py-2.5 font-display text-sm font-extrabold text-[#44403C]"
            >
              返回首頁
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!item) return null;

  const isTypo = item.kind === 'typo';
  const showChoices = !isTypo || spottedTypo || selectedChoice !== null;
  const punctParts = !isTypo ? item.rawSentence.split('□') : [];

  return (
    <div className="mx-auto max-w-3xl space-y-4" data-testid="typo-punctuation-view">
      {/* Top HUD */}
      <div className="qv-surface rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              audioService.stopSpeech();
              onExit();
            }}
            className="qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 py-1.5 text-sm font-bold text-[#57534E] hover:bg-[#F3EFE7]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>離開</span>
          </button>
          <GuidedModeToggle assisted={assisted} onToggle={toggleAssisted} lang="zh" />
          <button
            type="button"
            onClick={onToggleZhuyin}
            className={`qv-btn min-h-[44px] rounded-full border-2 px-3.5 py-1 text-xs font-extrabold transition-colors ${
              showZhuyin
                ? 'border-[#0D9488] bg-[#F0FDFA] text-[#0F766E]'
                : 'border-[#E5DFD3] bg-white text-[#57534E]'
            }`}
          >
            注音：{showZhuyin ? '開' : '關'}
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs font-extrabold tabular-nums">
          <span
            className="rounded-full px-3 py-1 text-white"
            style={{ backgroundColor: questSet.accentHex }}
          >
            {questSet.shortTag} · {qIndex + 1}/{questSet.items.length}
          </span>
        </div>
      </div>

      <RewardPolicyBanner policy={lockedPolicy} lang="zh" />

      {/* Main Question Card */}
      <section className="qv-surface rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1F2] border border-[#FECDD3] px-3 py-0.5 text-xs font-extrabold text-[#BE123C]">
              <Search className="h-3.5 w-3.5" />
              <span>{isTypo ? '🔍 改錯字診所' : '✏️ 標點符號診所'}</span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
              {questSet.title}
            </h1>
            <p className="text-xs sm:text-sm font-bold text-[#57534E]">{item.promptHint}</p>
          </div>
          <button
            type="button"
            onClick={() => audioService.speak(item.correctedSentence, 'zh-TW')}
            aria-label="朗讀句子"
            className="qv-btn shrink-0 inline-flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2] text-[#2563EB]"
          >
            <Volume2 className="h-5 w-5" />
          </button>
        </div>

        {/* Interactive Sentence Stage */}
        <div className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FAF7F2] p-4 sm:p-5 space-y-3">
          {selectedChoice !== null ? (
            <div className="space-y-2 text-center">
              <div className="text-xs font-extrabold text-[#047857]">✅ 正確完整句子：</div>
              <div className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917] leading-loose">
                <RubySentence
                  text={item.correctedSentence}
                  zhuyin={item.sentenceZhuyin}
                  showZhuyin={showZhuyin}
                />
              </div>
            </div>
          ) : isTypo ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-center gap-1.5" role="group" aria-label="點選句中的錯別字">
                {sentenceChars.map((ch, idx) => {
                  const isCjk = /[\u4e00-\u9fff]/.test(ch);
                  const isTarget = idx === item.wrongCharIndex;
                  const wasWrongTap = spotWrongTaps.includes(idx);
                  if (!isCjk) {
                    return (
                      <span
                        key={`${item.id}-${idx}`}
                        className="inline-flex items-center justify-center px-0.5 font-display text-xl sm:text-2xl font-extrabold text-[#57534E]"
                      >
                        {ch}
                      </span>
                    );
                  }
                  return (
                    <button
                      key={`${item.id}-${idx}`}
                      type="button"
                      data-testid={`typo-char-btn-${idx}`}
                      disabled={spottedTypo}
                      onClick={() => handleTapChar(idx)}
                      className={`qv-btn inline-flex min-h-[44px] min-w-[40px] items-center justify-center rounded-xl border-2 px-1.5 font-display text-xl sm:text-2xl font-extrabold transition-all ${
                        spottedTypo && isTarget
                          ? 'border-[#E11D48] bg-[#FFE4E6] text-[#BE123C] scale-110 shadow-[0_3px_0_#E11D48]'
                          : spotHintActive && isTarget
                            ? 'border-[#F59E0B] bg-[#FEF3C7] text-[#92400E] ring-2 ring-[#F59E0B]'
                            : wasWrongTap
                              ? 'border-[#D6D3D1] bg-[#F5F5F4] text-[#A8A29E]'
                              : 'border-[#E5DFD3] bg-white text-[#1C1917] hover:border-[#E11D48] hover:bg-[#FFF1F2]'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>

              {!spottedTypo && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-xs font-bold text-[#78716C]">
                    {spotHintActive
                      ? '💡 小提示：仔細看發亮黃框的那個字，點它就能改錯字！'
                      : '👆 直接點選句子裡長得怪怪的「錯別字」方塊！'}
                  </span>
                  {!spotHintActive && (
                    <button
                      type="button"
                      data-testid="typo-spot-hint-btn"
                      onClick={() => setSpotHintActive(true)}
                      className="qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[#F59E0B] bg-[#FFFBEB] px-3.5 py-1.5 text-xs font-extrabold text-[#B45309]"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      <span>幫我提示位置</span>
                    </button>
                  )}
                </div>
              )}

              {spottedTypo && (
                <div
                  data-testid="typo-spotted-banner"
                  className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-3.5 py-2 text-center text-sm font-extrabold text-[#BE123C]"
                >
                  🔍 抓到錯字「{item.wrongChar}」了！請從下方選出正確的國字：
                </div>
              )}
            </div>
          ) : (
            <div className="text-center font-display text-xl sm:text-2xl font-extrabold text-[#1C1917] leading-loose">
              <span>{punctParts[0] ?? ''}</span>
              <span
                data-testid="punctuation-slot-box"
                className="mx-1 inline-flex min-w-[44px] items-center justify-center rounded-xl border-2 border-dashed border-[#0D9488] bg-[#CCFBF1] px-2.5 py-0.5 text-[#0F766E]"
              >
                □
              </span>
              <span>{punctParts.slice(1).join('□')}</span>
            </div>
          )}
        </div>

        {/* 4 Blooket-style Choices */}
        {showChoices && (
          <div className="grid grid-cols-2 gap-3">
            {shuffledChoices.map((choice, idx) => {
              const st = CHOICE_STYLES[idx % CHOICE_STYLES.length];
              const isCorrectChoice = choice === item.correctAnswer;
              const isPicked = selectedChoice === choice;
              const dimmed = selectedChoice !== null && !isCorrectChoice && !isPicked;
              return (
                <button
                  key={`${item.id}-${choice}`}
                  type="button"
                  data-testid={`tp-choice-${idx}`}
                  disabled={selectedChoice !== null}
                  onClick={() => handlePickChoice(choice)}
                  className={`qv-arcade-btn min-h-[60px] rounded-2xl border-2 border-[#1C1917] px-4 py-3 text-white font-display text-xl sm:text-2xl font-extrabold flex items-center justify-between gap-2 transition-opacity ${
                    dimmed ? 'opacity-40' : ''
                  } ${
                    selectedChoice !== null && isCorrectChoice
                      ? 'ring-4 ring-[#10B981] ring-offset-2'
                      : isPicked && !isCorrectChoice
                        ? 'ring-4 ring-[#E11D48] ring-offset-2'
                        : ''
                  }`}
                  style={{
                    backgroundColor:
                      selectedChoice !== null && isCorrectChoice ? '#059669' : st.bg,
                    borderBottomColor:
                      selectedChoice !== null && isCorrectChoice ? '#065F46' : st.border,
                  }}
                >
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-black/20 text-xs">
                    {st.shape}
                  </span>
                  <span className="flex-1 text-center">{choice}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Feedback & Explanation */}
        {selectedChoice !== null && (
          <div
            data-testid="tp-feedback-card"
            className={`rounded-2xl border-2 p-4 space-y-3 ${
              selectedChoice === item.correctAnswer
                ? 'border-[#10B981] bg-[#ECFDF5]'
                : 'border-[#F43F5E] bg-[#FFF1F2]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 font-display text-base font-extrabold">
                {selectedChoice === item.correctAnswer ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-[#059669]" />
                    <span className="text-[#047857]">火眼金睛！答對了！</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-[#E11D48]" />
                    <span className="text-[#BE123C]">
                      正確答案是「{item.correctAnswer}」
                    </span>
                  </>
                )}
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E5DFD3] bg-white px-3 py-0.5 text-xs font-extrabold text-[#4A3426]">
                <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                <RubyWord word={item.focusWord} zhuyin={item.focusZhuyin} showZhuyin={showZhuyin} />
              </span>
            </div>

            <p className="text-sm font-bold text-[#44403C] leading-relaxed">{item.explanation}</p>

            <button
              type="button"
              data-testid="tp-next-btn"
              onClick={handleNext}
              className="qv-arcade-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#1C1917] px-5 py-2.5 font-display text-sm font-extrabold text-white"
            >
              <span>{qIndex + 1 < questSet.items.length ? '下一題' : '查看過關成績'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
