import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Play, Sparkles, X, Zap } from 'lucide-react';
import {
  getTodayTestOutAttempts,
  TEST_OUT_MAX_ATTEMPTS_PER_DAY,
} from '../../core/economy';
import { audioService } from '../../core/audio';
import { getLocalDateKey } from '../../core/date';
import type { TestOutOutcomeInput, TestOutOutcomeResult } from '../../core/questCompletion';
import type { TestOutQuizSpec } from '../../core/scheduleGenerator';
import type { PlayerState } from '../../core/types';
import { LETTER_CHOICE_PALETTE } from '../theme/choicePalette';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { useSafeTimers } from '../hooks/useSafeTimers';
import { MathText } from './MathText';

const MathVisual = lazy(() =>
  import('../artwork/MathVisual').then((m) => ({ default: m.MathVisual })),
);

interface TestOutModalProps {
  questSetId: string | null;
  player: PlayerState;
  onClose: () => void;
  onConsumeAttempt?: (questSetId: string, todayKey: string) => boolean;
  onRecordOutcome: (input: TestOutOutcomeInput) => TestOutOutcomeResult;
  onPlayFullQuest: (questSetId: string) => void;
}

export const TestOutModal: React.FC<TestOutModalProps> = ({
  questSetId,
  player,
  onClose,
  onConsumeAttempt,
  onRecordOutcome,
  onPlayFullQuest,
}) => {
  const open = Boolean(questSetId);
  const dialogRef = useDialogA11y<HTMLDivElement>({ open, onClose });
  const { scheduleTimeout } = useSafeTimers();

  const [spec, setSpec] = useState<TestOutQuizSpec | null>(null);
  const [loading, setLoading] = useState(false);
  const [qIdx, setQIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [result, setResult] = useState<TestOutOutcomeResult | null>(null);

  const answeringRef = useRef(false);
  const submittedRef = useRef(false);
  const attemptConsumedRef = useRef(false);

  const todayKey = getLocalDateKey();
  const attemptsToday = questSetId ? getTodayTestOutAttempts(player, questSetId, todayKey) : 0;
  // Do not lock out the currently running attempt after Q1 synchronously incremented attemptsToday
  const limitReached =
    !attemptConsumedRef.current && attemptsToday >= TEST_OUT_MAX_ATTEMPTS_PER_DAY && !result;

  useEffect(() => {
    if (!questSetId) {
      setSpec(null);
      setQIdx(0);
      setCorrectCount(0);
      setPicked(null);
      setResult(null);
      answeringRef.current = false;
      submittedRef.current = false;
      attemptConsumedRef.current = false;
      return;
    }
    let active = true;
    setLoading(true);
    setQIdx(0);
    setCorrectCount(0);
    setPicked(null);
    setResult(null);
    answeringRef.current = false;
    submittedRef.current = false;
    attemptConsumedRef.current = false;

    void import('../../core/scheduleGenerator')
      .then((mod) => {
        if (!active) return;
        setSpec(mod.buildTestOutQuiz(questSetId));
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setSpec(null);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [questSetId]);

  if (!open || !questSetId) return null;

  const currentQ = spec?.questions[qIdx];

  const handlePickChoice = (choice: string) => {
    if (!spec || !currentQ || answeringRef.current || result) return;
    answeringRef.current = true;

    // Synchronously consume 1 daily attempt on the very first answer so closing early cannot bypass the cap
    if (!attemptConsumedRef.current && onConsumeAttempt) {
      const ok = onConsumeAttempt(spec.questSetId, todayKey);
      if (!ok) {
        answeringRef.current = false;
        return;
      }
      attemptConsumedRef.current = true;
    }

    setPicked(choice);

    const isCorrect = choice === currentQ.correctAnswer;
    const nextCorrect = isCorrect ? correctCount + 1 : correctCount;
    setCorrectCount(nextCorrect);
    if (isCorrect) {
      audioService.playCorrect(1);
    } else {
      audioService.playNudge();
    }

    const isFinalQuestion = qIdx + 1 >= spec.questions.length;
    let settledOutcome: TestOutOutcomeResult | null = null;
    if (isFinalQuestion && !submittedRef.current) {
      submittedRef.current = true;
      const passed = nextCorrect === spec.questions.length;
      settledOutcome = onRecordOutcome({
        questSetId: spec.questSetId,
        subjectId: spec.subjectId,
        title: spec.title,
        tier: spec.tier,
        kind: spec.kind,
        passed,
        correctCount: nextCorrect,
        totalQuestions: spec.questions.length,
        wordsInSet: spec.wordsInSet,
        todayKey,
        attemptAlreadyConsumed: attemptConsumedRef.current,
      });
    }

    scheduleTimeout(() => {
      if (!isFinalQuestion) {
        setQIdx((i) => i + 1);
        setPicked(null);
        answeringRef.current = false;
      } else if (settledOutcome) {
        setResult(settledOutcome);
        if (settledOutcome.passed) {
          audioService.playChest();
        }
        answeringRef.current = false;
      }
    }, 650);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="testout-modal-title"
        data-testid="testout-modal"
        className="w-full max-w-xl overflow-hidden rounded-3xl border-2 border-[#1C1917] bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#F3EFE7] bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7] px-5 py-4">
          <div className="flex items-center gap-2 min-w-0">
            <Zap className="h-5 w-5 shrink-0 fill-[#F59E0B] text-[#B45309]" />
            <div className="min-w-0">
              <h2
                id="testout-modal-title"
                className="font-display text-base sm:text-lg font-extrabold text-[#1C1917] truncate"
              >
                3 題快考跳關（Test-Out）
              </h2>
              {spec && (
                <p className="text-xs font-bold text-[#92400E] truncate">
                  {spec.title} · 3 題全對立即標記精熟！
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉快考視窗"
            className="qv-btn rounded-xl border border-[#FCD34D] bg-white p-2 text-[#78716C]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-4">
          {limitReached ? (
            <div className="space-y-4 text-center py-3">
              <div className="text-3xl" aria-hidden="true">
                🌱
              </div>
              <h3 className="font-display text-lg font-extrabold text-[#1C1917]">
                這關今天已經挑戰過 {TEST_OUT_MAX_ATTEMPTS_PER_DAY} 次快考囉！
              </h3>
              <p className="text-sm font-semibold text-[#57534E]">
                直接進入完整關卡一步步練習，不但更好記，也能拿完整通關獎勵！
              </p>
              <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onPlayFullQuest(questSetId);
                  }}
                  className="qv-arcade-btn inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-5 py-2.5 font-display text-sm font-extrabold text-white"
                  style={{ borderBottomColor: '#1E3A8A' }}
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>直接開始完整學習</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="qv-btn rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2] px-4 py-2.5 text-sm font-extrabold text-[#57534E]"
                >
                  先返回
                </button>
              </div>
            </div>
          ) : loading ? (
            <div className="py-10 text-center text-sm font-bold text-[#78716C]">
              正在準備 3 題無提示快考題目...
            </div>
          ) : !spec || !currentQ ? (
            <div className="py-6 text-center space-y-3">
              <p className="text-sm font-bold text-[#57534E]">
                這個關卡需要完整體驗，不適用快考跳關喔！
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPlayFullQuest(questSetId);
                }}
                className="qv-arcade-btn inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-5 py-2.5 font-display text-sm font-extrabold text-white"
                style={{ borderBottomColor: '#1E3A8A' }}
              >
                <Play className="h-4 w-4 fill-current" />
                <span>開始這關</span>
              </button>
            </div>
          ) : result ? (
            <div className="space-y-4 text-center py-2" data-testid="testout-result">
              {result.passed ? (
                <>
                  <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#ECFDF5] border-2 border-[#059669] text-[#059669]">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h3 className="font-display text-xl font-extrabold text-[#065F46]">
                    🎉 太神了！3 / 3 全對跳關成功！
                  </h3>
                  <p className="text-sm font-semibold text-[#44403C]">
                    「{spec.title}」已標記為精熟並計入課表進度！
                    {result.awardedTokens > 0
                      ? ` 獲得 +${result.awardedTokens} Tokens！`
                      : '（低年級熱身關已直接為你標記精熟，快往新進度前進！）'}
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="qv-arcade-btn inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#16A34A] px-6 py-2.5 font-display text-sm font-extrabold text-white"
                    style={{ borderBottomColor: '#166534' }}
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>太棒了，前往下一關！</span>
                  </button>
                </>
              ) : (
                <>
                  <div className="text-4xl" aria-hidden="true">
                    🧭
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-[#1C1917]">
                    答對 {correctCount} / {spec.questions.length} 題，差一點點就過關！
                  </h3>
                  <p className="text-sm font-semibold text-[#57534E]">
                    這個單元裡還有值得練熟的重點，花幾分鐘完整走過一次，拿滿全額代幣吧！
                  </p>
                  <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onPlayFullQuest(spec.questSetId);
                      }}
                      className="qv-arcade-btn inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-5 py-2.5 font-display text-sm font-extrabold text-white"
                      style={{ borderBottomColor: '#1E3A8A' }}
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>進入完整關卡練習</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="qv-btn rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2] px-4 py-2.5 text-sm font-extrabold text-[#57534E]"
                    >
                      稍後再說
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs font-extrabold text-[#57534E]">
                <span className="rounded-full bg-[#F3EFE7] px-3 py-1 tabular-nums">
                  第 {qIdx + 1} / {spec.questions.length} 題
                </span>
                <span className="text-[#B45309]">無提示模式 · 全對即跳關</span>
              </div>

              <div className="rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2] p-4 space-y-3">
                <p className="font-display text-base sm:text-lg font-extrabold text-[#1C1917] leading-relaxed">
                  <MathText text={currentQ.prompt} enabled={spec.subjectId === 'math'} />
                </p>
                {currentQ.subHint && (
                  <p className="text-xs font-bold text-[#78716C]">{currentQ.subHint}</p>
                )}
                {currentQ.visual && (
                  <Suspense fallback={<div className="h-24" />}>
                    <div className="rounded-xl border border-[#E5DFD3] bg-white p-2 flex justify-center">
                      <MathVisual spec={currentQ.visual} revealed={false} />
                    </div>
                  </Suspense>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentQ.choices.map((choice, idx) => {
                  const palette = LETTER_CHOICE_PALETTE[idx % LETTER_CHOICE_PALETTE.length];
                  const isPicked = picked === choice;
                  const isRight = choice === currentQ.correctAnswer;
                  const stateClass =
                    picked === null
                      ? ''
                      : isRight
                        ? 'ring-4 ring-[#10B981]'
                        : isPicked
                          ? 'opacity-70 ring-4 ring-[#EF4444]'
                          : 'opacity-45';
                  return (
                    <button
                      key={`${currentQ.id}-${choice}`}
                      type="button"
                      disabled={picked !== null}
                      onClick={() => handlePickChoice(choice)}
                      className={`qv-arcade-btn min-h-[54px] rounded-2xl border-2 border-[#1C1917] px-4 py-3 text-left font-display text-base font-extrabold text-white transition-all ${stateClass}`}
                      style={{
                        backgroundColor: palette.bg,
                        borderBottomColor: palette.border,
                      }}
                    >
                      <MathText text={choice} enabled={spec.subjectId === 'math'} />
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
