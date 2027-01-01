import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Coins,
  Palette,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { audioService } from '../../core/audio';
import { shuffleChoiceIndices } from '../choiceOrder';
import { applyQuestRewardMultiplier, type QuestRewardPolicy } from '../../core/economy';
import type { WordOutcomeInput } from '../../core/mastery';
import {
  CHINESE_RHETORIC_BASE_TOKENS,
  CHINESE_RHETORIC_PERFECT_BONUS,
  type ChineseRhetoricSet,
} from '../../subjects/chinese/twPracticalTypes';
import { CollectibleArt } from '../artwork/CollectibleArt';
import { GuidedModeToggle } from '../components/GuidedModeToggle';
import { RewardPolicyBanner } from '../components/RewardPolicyBanner';
import { RubyWord } from '../components/RubyWord';
import { useGuidedTelemetry } from '../hooks/useGuidedTelemetry';
import { LETTER_CHOICE_PALETTE as CHOICE_COLORS } from '../theme/choicePalette';

export interface ChineseRhetoricCompletionPayload {
  setId: string;
  setTitle: string;
  tier: ChineseRhetoricSet['tier'];
  tokensEarned: number;
  rawTokensEarned: number;
  accuracyPct: number;
  maxCombo: number;
  assisted?: boolean;
  durationSec?: number;
  zhuyinOn?: boolean;
  wordOutcomes: WordOutcomeInput[];
}

interface ChineseRhetoricViewProps {
  questSet: ChineseRhetoricSet;
  equippedCollectibleId: string;
  isAvatarShiny?: boolean;
  showZhuyin: boolean;
  rewardPolicy?: QuestRewardPolicy;
  onToggleZhuyin: () => void;
  onComplete: (payload: ChineseRhetoricCompletionPayload) => void;
  onExit: () => void;
  onGoToMarket: () => void;
}

function renderHighlightedChinesePassage(passage: string, highlightPhrase: string) {
  if (!highlightPhrase.trim()) return passage;
  const idx = passage.indexOf(highlightPhrase);
  if (idx < 0) return passage;
  return (
    <>
      {passage.slice(0, idx)}
      <mark className="rounded-lg bg-[#FEF08A] px-1.5 py-0.5 text-[#1C1917] underline decoration-[#D97706] decoration-2 underline-offset-4">
        {passage.slice(idx, idx + highlightPhrase.length)}
      </mark>
      {passage.slice(idx + highlightPhrase.length)}
    </>
  );
}

export const ChineseRhetoricView: React.FC<ChineseRhetoricViewProps> = ({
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

  const [stage, setStage] = useState<'guide' | 'quiz' | 'summary'>('guide');
  const [qIndex, setQIndex] = useState(0);
  const [selectedChoiceIdx, setSelectedChoiceIdx] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [finalAwarded, setFinalAwarded] = useState(0);

  const answeringRef = useRef(false);
  const settledRef = useRef(false);
  const correctCountRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const outcomesRef = useRef<WordOutcomeInput[]>([]);

  useEffect(() => () => audioService.stopSpeech(), []);

  const handleRestart = () => {
    audioService.stopSpeech();
    setLockedPolicy(rewardPolicy);
    resetTelemetry();
    answeringRef.current = false;
    settledRef.current = false;
    correctCountRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    outcomesRef.current = [];
    setStage('guide');
    setQIndex(0);
    setSelectedChoiceIdx(null);
    setCorrectCount(0);
    setMaxCombo(0);
    setFinalAwarded(0);
  };

  const item = questSet.items[qIndex];

  const handlePickChoice = (choiceIdx: number) => {
    if (!item || answeringRef.current || selectedChoiceIdx !== null) return;
    answeringRef.current = true;
    setSelectedChoiceIdx(choiceIdx);

    const isRight = choiceIdx === item.correctIndex;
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
        word: item.focusKey,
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
      answeringRef.current = false;
      setSelectedChoiceIdx(null);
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
      CHINESE_RHETORIC_BASE_TOKENS + (isPerfect ? CHINESE_RHETORIC_PERFECT_BONUS : 0);
    const tokensEarned = applyQuestRewardMultiplier(
      rawTokensEarned,
      policyMult,
      lockedPolicy?.maxTokensCap,
    );
    setFinalAwarded(tokensEarned);
    setStage('summary');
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

  if (stage === 'summary') {
    const total = questSet.items.length;
    const accuracyPct = total > 0 ? Math.round((correctCount / total) * 100) : 100;
    return (
      <div className="mx-auto max-w-xl" data-testid="chinese-rhetoric-summary">
        <div className="qv-surface rounded-3xl p-6 sm:p-8 text-center space-y-5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF2F8] border border-[#F9A8D4] px-3.5 py-1 text-xs font-extrabold text-[#BE185D]">
            <Trophy className="h-4 w-4" />
            <span>中文修辭實驗室過關！</span>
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
              <span>再練一次</span>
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

  return (
    <div className="mx-auto max-w-3xl space-y-4" data-testid="chinese-rhetoric-view">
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

        <span
          className="rounded-full px-3 py-1 text-xs font-extrabold text-white tabular-nums"
          style={{ backgroundColor: questSet.accentHex }}
        >
          {stage === 'guide'
            ? `${questSet.shortTag} · 考前錦囊`
            : `${questSet.shortTag} · ${qIndex + 1}/${questSet.items.length}`}
        </span>
      </div>

      <RewardPolicyBanner policy={lockedPolicy} lang="zh" />

      {stage === 'guide' ? (
        <section className="qv-surface rounded-3xl p-5 sm:p-7 space-y-5">
          <div className="flex items-center gap-3">
            <CollectibleArt
              id={questSet.emblemCollectibleId}
              size={60}
              className="border-2 border-[#4A3426]"
            />
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF2F8] border border-[#FBCFE8] px-2.5 py-0.5 text-xs font-extrabold text-[#BE185D]">
                <Palette className="h-3.5 w-3.5" />
                <span>🎨 中文修辭實驗室 · 先看重點秘訣</span>
              </span>
              <h1 className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
                {questSet.title}
              </h1>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {questSet.guides.map((g) => (
              <div
                key={g.name}
                className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FAF7F2] p-4 space-y-1.5"
              >
                <div className="inline-flex items-center gap-1.5 font-display text-lg font-extrabold text-[#4A3426]">
                  <Sparkles className="h-4 w-4 text-[#D97706]" />
                  <RubyWord word={g.name} zhuyin={g.zhuyin} showZhuyin={showZhuyin} />
                </div>
                <p className="text-xs sm:text-sm font-bold text-[#57534E]">{g.tip}</p>
                <p className="rounded-xl bg-white border border-[#E5DFD3] px-3 py-1.5 text-xs font-extrabold text-[#1C1917]">
                  例句：{g.example}
                </p>
              </div>
            ))}
          </div>

          <button
            type="button"
            data-testid="rhetoric-start-quiz-btn"
            onClick={() => {
              audioService.playToken();
              setStage('quiz');
            }}
            className="qv-arcade-btn w-full sm:w-auto min-h-[50px] inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#DB2777] px-7 py-3 font-display text-base font-extrabold text-white"
            style={{ borderBottomColor: '#9D174D' }}
          >
            <span>記起來了！開始修辭闖關</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </section>
      ) : (
        item && (
          <section className="qv-surface rounded-3xl p-5 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#1C1917]">
                  {item.prompt}
                </h1>
              </div>
              <button
                type="button"
                onClick={() => audioService.speak(item.passage, 'zh-TW')}
                aria-label="朗讀例句"
                className="qv-btn shrink-0 inline-flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2] text-[#2563EB]"
              >
                <Volume2 className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FAF7F2] p-5 text-lg sm:text-2xl font-display font-extrabold text-[#1C1917] leading-relaxed">
              {renderHighlightedChinesePassage(item.passage, item.highlightPhrase)}
            </div>

            <div className="grid grid-cols-2 gap-3">
              {shuffleChoiceIndices(item.id, item.choices.length).map((origIdx, displayIdx) => {
                const choice = item.choices[origIdx];
                const st = CHOICE_COLORS[displayIdx % CHOICE_COLORS.length];
                const isCorrect = origIdx === item.correctIndex;
                const isPicked = selectedChoiceIdx === origIdx;
                const dimmed = selectedChoiceIdx !== null && !isCorrect && !isPicked;
                return (
                  <button
                    key={`${item.id}-${origIdx}-${choice}`}
                    type="button"
                    data-testid={`rh-choice-${origIdx}`}
                    disabled={selectedChoiceIdx !== null}
                    onClick={() => handlePickChoice(origIdx)}
                    className={`qv-arcade-btn min-h-[58px] rounded-2xl border-2 border-[#1C1917] px-4 py-3 text-white font-display text-lg sm:text-xl font-extrabold flex items-center gap-3 transition-opacity ${
                      dimmed ? 'opacity-40' : ''
                    } ${
                      selectedChoiceIdx !== null && isCorrect
                        ? 'ring-4 ring-[#10B981] ring-offset-2'
                        : isPicked && !isCorrect
                          ? 'ring-4 ring-[#E11D48] ring-offset-2'
                          : ''
                    }`}
                    style={{
                      backgroundColor:
                        selectedChoiceIdx !== null && isCorrect ? '#059669' : st.bg,
                      borderBottomColor:
                        selectedChoiceIdx !== null && isCorrect ? '#065F46' : st.border,
                    }}
                  >
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-black/20 text-xs">
                      {st.badge}
                    </span>
                    <span className="flex-1 text-center">{choice}</span>
                  </button>
                );
              })}
            </div>

            {selectedChoiceIdx !== null && (
              <div
                data-testid="rh-feedback-card"
                className={`rounded-2xl border-2 p-4 space-y-2.5 ${
                  selectedChoiceIdx === item.correctIndex
                    ? 'border-[#10B981] bg-[#ECFDF5]'
                    : 'border-[#F43F5E] bg-[#FFF1F2]'
                }`}
              >
                <div className="inline-flex items-center gap-1.5 font-display text-base font-extrabold">
                  {selectedChoiceIdx === item.correctIndex ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-[#059669]" />
                      <span className="text-[#047857]">答對了！正是「{item.device}」修辭！</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-5 w-5 text-[#E11D48]" />
                      <span className="text-[#BE123C]">這句屬於「{item.device}」修辭喔！</span>
                    </>
                  )}
                </div>
                <p className="text-sm font-bold text-[#44403C] leading-relaxed">{item.explanation}</p>
                <p className="text-xs font-semibold text-[#57534E]">
                  🌎 English Bridge: {item.englishBridge}
                </p>
                <button
                  type="button"
                  data-testid="rh-next-btn"
                  onClick={handleNext}
                  className="qv-arcade-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#1C1917] px-5 py-2.5 font-display text-sm font-extrabold text-white"
                >
                  <span>{qIndex + 1 < questSet.items.length ? '下一題' : '查看過關成績'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </section>
        )
      )}
    </div>
  );
};
