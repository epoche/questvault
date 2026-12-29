import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { ArrowLeft, ArrowRight, Coins, ShoppingBag, Sparkles, Volume2 } from 'lucide-react';
import { audioService } from '../../core/audio';
import type { DifficultyTier } from '../../core/types';
import { CollectibleArt } from '../artwork/CollectibleArt';
import { useSafeTimers } from '../hooks/useSafeTimers';
import { BLOOKET_CHOICE_PALETTE } from '../theme/choicePalette';

export interface PlacementTierBadgeInfo {
  label: string;
  shortLabel: string;
  colorHex: string;
}

export interface PlacementChoiceOption {
  key: string;
  content: React.ReactNode;
}

export interface PlacementQuestionViewModel {
  index: number;
  tier: DifficultyTier;
  correctKey: string;
  choices: PlacementChoiceOption[];
  renderPrompt: (revealedAnswer: string | null) => React.ReactNode;
  speechText: string;
  speechLang: string;
  speechAriaLabel: string;
  correctAnswerDisplay: string;
  wrongFeedbackText: React.ReactNode;
}

export interface PlacementShellCopy {
  exitLabel: string;
  progressLabel: (current: number, total: number) => string;
  correctBadgeText: string;
  continueAfterWrongLabel: string;
  recommendedPrefix: string;
  completeHeading: string;
  scoreSummaryLabel: (score: number, total: number) => string;
  firstRunRewardSuffix: (bonusAmount: number) => React.ReactNode;
  recheckNotice: string;
  marketCtaFirstRun: string;
  marketCtaRecheck: string;
  startQuestsCta: (tierShortLabel: string) => string;
  choiceButtonTabular?: boolean;
}

export interface PlacementSessionLike {
  completed: boolean;
  totalQuestions: number;
  recommendedTier: DifficultyTier;
  recommendationReason: string;
  history: { correct: boolean }[];
}

export interface PlacementShellProps<TSession extends PlacementSessionLike> {
  equippedCollectibleId: string;
  alreadyCompleted?: boolean;
  bonusTokens: number;
  createSession: () => TSession;
  submitAnswer: (prev: TSession, choiceKey: string) => TSession;
  getQuestionModel: (session: TSession) => PlacementQuestionViewModel | null;
  getTierInfo: (tier: DifficultyTier) => PlacementTierBadgeInfo;
  copy: PlacementShellCopy;
  headerLeftExtra?: React.ReactNode;
  onExit: () => void;
  onComplete: (recommendedTier: DifficultyTier) => void;
  onGoToMarket: () => void;
}

/**
 * Unified parameterized Placement Quest shell backing English, Math, and Chinese
 * adaptive warm-up placement views with shared re-entry locks, lifecycle-safe timers,
 * reduced-motion animations, and Blooket 4-color choice buttons.
 */
export function PlacementShell<TSession extends PlacementSessionLike>({
  equippedCollectibleId,
  alreadyCompleted = false,
  bonusTokens,
  createSession,
  submitAnswer,
  getQuestionModel,
  getTierInfo,
  copy,
  headerLeftExtra,
  onExit,
  onComplete,
  onGoToMarket,
}: PlacementShellProps<TSession>) {
  const prefersReduced = Boolean(useReducedMotionConfig());
  const { scheduleTimeout } = useSafeTimers({ stopSpeechOnUnmount: true });
  const [session, setSession] = useState<TSession>(() => createSession());
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    choiceKey: string;
    answerDisplay: string;
    wrongText: React.ReactNode;
    canContinue: boolean;
  } | null>(null);

  const answeringRef = useRef(false);
  const advancingRef = useRef(false);
  const completedRef = useRef(false);

  const q = getQuestionModel(session);
  const [bonusAmount] = useState(() => (alreadyCompleted ? 0 : bonusTokens));
  const [wasFirstRun] = useState(() => !alreadyCompleted);

  useEffect(() => {
    answeringRef.current = false;
    advancingRef.current = false;
  }, [q?.index]);

  useEffect(() => {
    if (session.completed && !completedRef.current) {
      completedRef.current = true;
      audioService.playChest();
      onComplete(session.recommendedTier);
    }
  }, [session.completed, session.recommendedTier, onComplete]);

  const advanceAfterWrong = () => {
    if (!feedback || feedback.correct || !feedback.canContinue || advancingRef.current) return;
    advancingRef.current = true;
    const picked = feedback.choiceKey;
    setFeedback(null);
    setSession((prev) => submitAnswer(prev, picked));
  };

  const handlePick = (choiceKey: string) => {
    if (!q || feedback || answeringRef.current) return;
    answeringRef.current = true;
    const isCorrect = choiceKey === q.correctKey;
    if (isCorrect) {
      audioService.playCorrect(2);
      setFeedback({
        correct: true,
        choiceKey,
        answerDisplay: q.correctAnswerDisplay,
        wrongText: q.wrongFeedbackText,
        canContinue: false,
      });
      scheduleTimeout(() => {
        setFeedback(null);
        setSession((prev) => submitAnswer(prev, choiceKey));
      }, 650);
    } else {
      audioService.playNudge();
      setFeedback({
        correct: false,
        choiceKey,
        answerDisplay: q.correctAnswerDisplay,
        wrongText: q.wrongFeedbackText,
        canContinue: false,
      });
      scheduleTimeout(() => {
        setFeedback((cur) => (cur ? { ...cur, canContinue: true } : null));
      }, 750);
    }
  };

  if (session.completed) {
    const tierInfo = getTierInfo(session.recommendedTier);
    const score = session.history.filter((h) => h.correct).length;
    return (
      <div className="mx-auto max-w-2xl">
        <motion.section
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          className="qv-surface rounded-3xl p-7 text-center space-y-6"
        >
          <div className="flex justify-center">
            <div className="qv-float rounded-3xl border-2 border-[#1C1917] bg-[#FEF3C7] p-2">
              <CollectibleArt id={equippedCollectibleId} size={112} />
            </div>
          </div>

          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-sm font-extrabold text-white"
              style={{ backgroundColor: tierInfo.colorHex }}
            >
              <Sparkles className="h-4 w-4" />
              {copy.recommendedPrefix}
              {tierInfo.label}
            </span>
            <h1 className="mt-3 font-display text-3xl font-extrabold text-[#1C1917]">
              {copy.completeHeading}
            </h1>
            <p className="mt-2 text-base font-semibold text-[#44403C]">
              {session.recommendationReason}
            </p>
            <p className="mt-1.5 text-sm font-bold text-[#57534E] tabular-nums">
              {copy.scoreSummaryLabel(score, session.totalQuestions)} ·{' '}
              {wasFirstRun ? (
                copy.firstRunRewardSuffix(bonusAmount)
              ) : (
                <span>{copy.recheckNotice}</span>
              )}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoToMarket}
              className="qv-btn qv-arcade-btn inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-6 py-3.5 font-display text-base font-extrabold text-white"
              style={{ borderBottomColor: '#1E3A8A' }}
            >
              <ShoppingBag className="h-5 w-5" />
              <span>{wasFirstRun ? copy.marketCtaFirstRun : copy.marketCtaRecheck}</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="qv-btn w-full sm:w-auto rounded-2xl border-2 border-[#E7E2D8] bg-white px-5 py-3.5 text-sm font-extrabold text-[#57534E]"
            >
              {copy.startQuestsCta(tierInfo.shortLabel)}
            </button>
          </div>
        </motion.section>
      </div>
    );
  }

  if (!q) return null;
  const tierInfo = getTierInfo(q.tier);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="qv-surface rounded-2xl px-4 py-3 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExit}
            className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-xl px-2.5 py-1.5 text-sm font-bold text-[#57534E] hover:bg-[#F3EFE7]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{copy.exitLabel}</span>
          </button>
          {headerLeftExtra}
        </div>

        <div className="flex items-center gap-1.5">
          {Array.from({ length: session.totalQuestions }).map((_, i) => {
            const rec = session.history[i];
            const isCurrent = i === q.index;
            return (
              <span
                key={i}
                className={`h-2.5 rounded-full transition-all ${
                  isCurrent ? 'w-7 bg-[#2563EB]' : 'w-2.5'
                } ${
                  rec
                    ? rec.correct
                      ? 'bg-[#059669]'
                      : 'bg-[#F59E0B]'
                    : !isCurrent
                      ? 'bg-[#E7E2D8]'
                      : ''
                }`}
              />
            );
          })}
        </div>

        <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#1C1917] px-3 py-1 text-xs font-extrabold tabular-nums">
          <Coins className="h-3.5 w-3.5 text-[#D97706]" />
          +{bonusAmount}
        </span>
      </div>

      <AnimatePresence mode="wait">
        <motion.section
          key={q.index}
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
          transition={{ duration: 0.18 }}
          className="qv-surface rounded-3xl p-5 sm:p-8 space-y-5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={feedback?.correct ? 'qv-hop' : 'qv-float'}>
                <CollectibleArt
                  id={equippedCollectibleId}
                  size={52}
                  className="border-2 border-[#1C1917]"
                />
              </div>
              <div>
                <span
                  className="inline-block rounded-full px-3 py-0.5 text-xs font-extrabold text-white"
                  style={{ backgroundColor: tierInfo.colorHex }}
                >
                  {tierInfo.label}
                </span>
                <h1 className="mt-0.5 font-display text-sm font-extrabold text-[#1C1917] tabular-nums">
                  {copy.progressLabel(q.index + 1, session.totalQuestions)}
                </h1>
              </div>
            </div>

            <button
              type="button"
              onClick={() => audioService.speak(q.speechText, q.speechLang)}
              aria-label={q.speechAriaLabel}
              className="qv-btn inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#E7E2D8] bg-[#FAF7F2] text-[#2563EB]"
            >
              <Volume2 className="h-5 w-5" />
            </button>
          </div>

          <div className="rounded-2xl bg-[#FAF7F2] border-2 border-[#E7E2D8] p-5 space-y-4">
            {q.renderPrompt(feedback ? feedback.answerDisplay : null)}

            {feedback && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-sm font-extrabold ${
                    feedback.correct
                      ? 'bg-[#ECFDF5] text-[#047857]'
                      : 'bg-[#FEF3C7] text-[#92400E]'
                  }`}
                >
                  {feedback.correct ? copy.correctBadgeText : feedback.wrongText}
                </span>

                {!feedback.correct && (
                  <button
                    type="button"
                    disabled={!feedback.canContinue}
                    onClick={advanceAfterWrong}
                    className="qv-arcade-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#1C1917] px-4 py-2 text-sm font-extrabold text-white disabled:opacity-45"
                  >
                    <span>{copy.continueAfterWrongLabel}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {q.choices.map((choice, idx) => {
              const choiceKey = choice.key;
              const theme = BLOOKET_CHOICE_PALETTE[idx % BLOOKET_CHOICE_PALETTE.length];
              const isAnswer = feedback && choiceKey === q.correctKey;
              return (
                <button
                  key={choiceKey}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => handlePick(choiceKey)}
                  className={`qv-arcade-btn min-h-[56px] rounded-2xl border-2 border-[#1C1917] px-5 py-4 font-display text-xl font-extrabold text-white shadow-sm disabled:cursor-default ${
                    copy.choiceButtonTabular ? 'tabular-nums' : ''
                  }`}
                  style={{
                    backgroundColor: isAnswer ? '#059669' : theme.bg,
                    borderBottomColor: isAnswer ? '#065F46' : theme.border,
                    opacity: feedback && !isAnswer ? 0.45 : 1,
                  }}
                >
                  {choice.content}
                </button>
              );
            })}
          </div>
        </motion.section>
      </AnimatePresence>
    </div>
  );
}
