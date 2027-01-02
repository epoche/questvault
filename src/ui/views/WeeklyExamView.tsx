import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  FileText,
  Flag,
  HeartPulse,
  Lightbulb,
  Mic,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { audioService } from '../../core/audio';
import { getLocalDateKey } from '../../core/date';
import {
  formatExamCorrectAnswerLabel,
  isEquivalentNumericAnswer,
  isInlineTypoCorrect,
  isMultiSelectCorrect,
  isOrderingCorrect,
  type InlineTypoAnswer,
} from '../../core/exam/examFormatUpgrades';
import {
  generatePreExamReviewPaper,
  generateWeeklyOfficialExam,
  previewWeeklyExamCoverage,
} from '../../core/exam/examGenerator';
import {
  EXAM_SUBJECT_META,
  WEEKLY_EXAM_CROWN_STAR_DUST,
  WEEKLY_EXAM_PASS_STAR_DUST,
  WEEKLY_EXAM_PASS_TOKENS,
  type CustomExamQuestion,
  type ExamQuestion,
  type GeneratedExamPaper,
  type OralGradeValue,
  type WeeklyExamConfig,
} from '../../core/exam/examTypes';
import {
  getOfficialExamRetakeEligibility,
  getWeeklyExamRecord,
  resolveWeeklyExamConfig,
  type ExamAnswerOutcome,
  type SettleOfficialExamResult,
} from '../../core/exam/weeklyExamLedger';
import { getIsoWeekKey, PARENT_PIN_HASH_RE, verifyParentPin } from '../../core/playerHelpers';
import { createParentGateChallenge } from '../../core/analytics';
import type { PlayerState } from '../../core/types';
import { isSocialExploreVisual } from '../../subjects/explore/exploreTypes';
import { BarModelSvg } from '../artwork/BarModelSvg';
import { ClockMeasureSvg } from '../artwork/ClockMeasureSvg';
import { ExploreScienceSvg } from '../artwork/ExploreScienceSvg';
import { ExploreSocialSvg } from '../artwork/ExploreSocialSvg';
import { LogicVisual } from '../artwork/LogicVisual';
import { MathVisual } from '../artwork/MathVisual';
import { ExamAiImportModal } from '../components/ExamAiImportModal';
import { MathScratchpadOverlay } from '../components/MathScratchpadOverlay';
import { MathText } from '../components/MathText';
import { PrintableExamModal } from '../components/PrintableExamModal';
import { RubySentence } from '../components/RubySentence';
import { RubyWord } from '../components/RubyWord';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { useKeyboardSafeArea } from '../hooks/useKeyboardSafeArea';
import { useSafeTimers } from '../hooks/useSafeTimers';
import { LETTER_CHOICE_PALETTE as CHOICE_COLORS } from '../theme/choicePalette';

export interface WeeklyExamViewProps {
  player: PlayerState;
  initialMode?: 'lobby' | 'review' | 'official';
  weekKey?: string;
  showZhuyin: boolean;
  onToggleZhuyin: () => void;
  onSettleOfficialExam: (input: {
    weekKey: string;
    seed: number;
    config: WeeklyExamConfig;
    outcomes: ExamAnswerOutcome[];
    elapsedSec: number;
    timedOut: boolean;
  }) => SettleOfficialExamResult;
  onSettleReviewPaper: (input: {
    weekKey: string;
    seed: number;
    config: WeeklyExamConfig;
    outcomes: { question: ExamQuestion; firstTryCorrect: boolean }[];
    elapsedSec: number;
  }) => { healedCount: number; accuracyPct: number };
  onGradeOralChecks: (
    weekKey: string,
    attemptId: string,
    grades: Record<string, OralGradeValue>,
  ) => {
    updatedScorePct?: number;
    correctCount?: number;
    totalCount?: number;
    passed?: boolean;
    crown?: boolean;
    subjectBreakdown?: Partial<
      Record<
        import('../../core/exam/examTypes').ExamSubjectTag,
        import('../../core/exam/examTypes').WeeklyExamSubjectScore
      >
    >;
    tokensAwarded: number;
    starDustAwarded: number;
  };
  onImportCustomQuestions: (questions: CustomExamQuestion[]) => { addedCount: number };
  onDeleteCustomQuestion: (questionId: string) => void;
  onExamActiveChange?: (active: boolean) => void;
  onExit: () => void;
  onGoToMarket: () => void;
}

type ExamStage = 'lobby' | 'review' | 'official' | 'review-summary' | 'official-summary';

function formatCountdown(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const CHOICE_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const WeeklyExamView: React.FC<WeeklyExamViewProps> = ({
  player,
  initialMode = 'lobby',
  weekKey: weekKeyProp,
  showZhuyin,
  onToggleZhuyin,
  onSettleOfficialExam,
  onSettleReviewPaper,
  onGradeOralChecks,
  onImportCustomQuestions,
  onDeleteCustomQuestion,
  onExamActiveChange,
  onExit,
  onGoToMarket,
}) => {
  const prefersReducedMotion = Boolean(useReducedMotionConfig());
  const { scheduleInterval, cancelInterval } = useSafeTimers({ stopSpeechOnUnmount: true });

  const todayKey = getLocalDateKey();
  const weekKey = weekKeyProp ?? getIsoWeekKey();
  const config = useMemo(() => resolveWeeklyExamConfig(player), [player]);
  const weekRecord = getWeeklyExamRecord(player, weekKey);
  const retakeInfo = useMemo(
    () => getOfficialExamRetakeEligibility(player, weekKey, todayKey),
    [player, todayKey, weekKey],
  );
  const coveragePreview = useMemo(
    () => previewWeeklyExamCoverage(player, weekKey, config),
    [config, player, weekKey],
  );

  const [stage, setStage] = useState<ExamStage>('lobby');
  const [activePaper, setActivePaper] = useState<GeneratedExamPaper | null>(null);
  const [printPaper, setPrintPaper] = useState<GeneratedExamPaper | null>(null);
  const [printAllowAnswerKey, setPrintAllowAnswerKey] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [examZhuyinResolver, setExamZhuyinResolver] = useState<
    ((questionId: string) => string | undefined) | null
  >(null);

  useEffect(() => {
    if (!showZhuyin || examZhuyinResolver) return;
    let active = true;
    void import('../../core/exam/heldOutBanks/examZhuyinMap')
      .then((mod) => {
        if (active) {
          setExamZhuyinResolver(
            () => (qid: string) => mod.resolveHeldOutExamPromptZhuyin(qid, mod.HELD_OUT_EXAM_PROMPT_ZHUYIN),
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [showZhuyin, examZhuyinResolver]);

  // ── Official Timed Exam State ──
  const [qIdx, setQIdx] = useState(0);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [spellingAnswers, setSpellingAnswers] = useState<Record<string, string>>({});
  const [numericAnswers, setNumericAnswers] = useState<Record<string, string>>({});
  const [multiAnswers, setMultiAnswers] = useState<Record<string, number[]>>({});
  const [orderAnswers, setOrderAnswers] = useState<Record<string, number[]>>({});
  const [typoAnswers, setTypoAnswers] = useState<Record<string, InlineTypoAnswer>>({});
  const [oralChecked, setOralChecked] = useState<Record<string, boolean>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [remainingSec, setRemainingSec] = useState(config.timeLimitMinutes * 60);
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false);
  const [officialResult, setOfficialResult] = useState<{
    settled: SettleOfficialExamResult;
    outcomes: ExamAnswerOutcome[];
    paper: GeneratedExamPaper;
  } | null>(null);
  const [diagFilter, setDiagFilter] = useState<'missed' | 'all'>('missed');
  const [oralDraftGrades, setOralDraftGrades] = useState<Record<string, OralGradeValue>>({});
  const [oralSavedNotice, setOralSavedNotice] = useState<string | null>(null);
  const [oralGradingUnlocked, setOralGradingUnlocked] = useState(false);
  const [oralGateInput, setOralGateInput] = useState('');
  const [oralGateError, setOralGateError] = useState<string | null>(null);
  const [oralMathChallenge, setOralMathChallenge] = useState(() => createParentGateChallenge());
  const hasSavedParentPin = Boolean(
    player.parentPinHash && PARENT_PIN_HASH_RE.test(player.parentPinHash),
  );
  const {
    bottomPaddingPx: examKeyboardPad,
    handleFocus: handleExamInputFocus,
    handleBlur: handleExamInputBlur,
  } = useKeyboardSafeArea();

  // ── Pre-Exam Targeted Review State (mastery queue with hints & explanations) ──
  const [reviewQueue, setReviewQueue] = useState<ExamQuestion[]>([]);
  const [reviewMissedMap, setReviewMissedMap] = useState<Record<string, boolean>>({});
  const [reviewSelectedChoice, setReviewSelectedChoice] = useState<number | null>(null);
  const [reviewSpellingInput, setReviewSpellingInput] = useState('');
  const [reviewNumericInput, setReviewNumericInput] = useState('');
  const [reviewMultiSelected, setReviewMultiSelected] = useState<number[]>([]);
  const [reviewOrderSelected, setReviewOrderSelected] = useState<number[]>([]);
  const [reviewTypoCharIdx, setReviewTypoCharIdx] = useState<number | undefined>(undefined);
  const [reviewTypoReplacement, setReviewTypoReplacement] = useState<string | undefined>(undefined);
  const [reviewChecked, setReviewChecked] = useState<{ isRight: boolean } | null>(null);
  const [reviewShowHint, setReviewShowHint] = useState(false);
  const [reviewSummary, setReviewSummary] = useState<{
    total: number;
    healedCount: number;
    accuracyPct: number;
  } | null>(null);

  const startedAtRef = useRef<number>(Date.now());
  const timerHandleRef = useRef<number | null>(null);
  const settledRef = useRef(false);
  const autoLaunchedRef = useRef(false);
  const submitDialogRef = useDialogA11y<HTMLDivElement>({
    open: submitConfirmOpen,
    onClose: () => setSubmitConfirmOpen(false),
  });

  // Notify App.tsx when child is mid-exam/review so TopBar switches show Leave Confirmation
  useEffect(() => {
    const active = stage === 'official' || stage === 'review';
    onExamActiveChange?.(active);
    return () => {
      onExamActiveChange?.(false);
    };
  }, [onExamActiveChange, stage]);

  const stopCountdown = useCallback(() => {
    if (timerHandleRef.current !== null) {
      cancelInterval(timerHandleRef.current);
      timerHandleRef.current = null;
    }
  }, [cancelInterval]);

  const startReviewMode = useCallback(
    (seedOffset = 0) => {
      audioService.stopSpeech();
      stopCountdown();
      const paper = generatePreExamReviewPaper(player, {
        weekKey,
        seed: (Date.now() ^ (seedOffset * 7919)) >>> 0,
        maxQuestions: 10,
      });
      settledRef.current = false;
      startedAtRef.current = Date.now();
      setActivePaper(paper);
      setReviewQueue([...paper.questions]);
      setReviewMissedMap({});
      setReviewSelectedChoice(null);
      setReviewSpellingInput('');
      setReviewNumericInput('');
      setReviewMultiSelected([]);
      setReviewOrderSelected([]);
      setReviewTypoCharIdx(undefined);
      setReviewTypoReplacement(undefined);
      setReviewChecked(null);
      setReviewShowHint(false);
      setReviewSummary(null);
      setStage('review');
    },
    [player, stopCountdown, weekKey],
  );

  const startOfficialExamMode = useCallback(() => {
    if (!retakeInfo.allowed) return;
    audioService.stopSpeech();
    stopCountdown();
    const paper = generateWeeklyOfficialExam(player, {
      weekKey,
      seed: retakeInfo.nextSeed,
      configOverride: config,
    });
    settledRef.current = false;
    startedAtRef.current = Date.now();
    setActivePaper(paper);
    setQIdx(0);
    setMcqAnswers({});
    setSpellingAnswers({});
    setNumericAnswers({});
    setMultiAnswers({});
    setOrderAnswers({});
    setTypoAnswers({});
    setOralChecked({});
    setFlaggedIds({});
    setRemainingSec(paper.config.timeLimitMinutes * 60);
    setSubmitConfirmOpen(false);
    setOfficialResult(null);
    setOralDraftGrades({});
    setOralSavedNotice(null);
    setOralGradingUnlocked(false);
    setOralGateInput('');
    setOralGateError(null);
    setOralMathChallenge(createParentGateChallenge());
    setStage('official');
  }, [config, player, retakeInfo.allowed, retakeInfo.nextSeed, stopCountdown, weekKey]);

  // Honor initialMode ('review' | 'official') on first mount
  useEffect(() => {
    if (autoLaunchedRef.current) return;
    autoLaunchedRef.current = true;
    if (initialMode === 'review') {
      startReviewMode(0);
    } else if (initialMode === 'official' && retakeInfo.allowed) {
      startOfficialExamMode();
    }
  }, [initialMode, retakeInfo.allowed, startOfficialExamMode, startReviewMode]);

  const isOfficialQuestionAnswered = useCallback(
    (q: ExamQuestion): boolean => {
      if (q.format === 'oral-rubric') return Boolean(oralChecked[q.id]);
      if (q.format === 'spelling-input') return Boolean((spellingAnswers[q.id] ?? '').trim());
      if (q.format === 'numeric-input') return Boolean((numericAnswers[q.id] ?? '').trim());
      if (q.format === 'multi-select') return (multiAnswers[q.id]?.length ?? 0) > 0;
      if (q.format === 'ordering') {
        return (orderAnswers[q.id]?.length ?? 0) === (q.orderItems?.length ?? 0) && (q.orderItems?.length ?? 0) > 0;
      }
      if (q.format === 'inline-typo') {
        const ans = typoAnswers[q.id];
        return ans?.charIndex !== undefined && Boolean(ans?.replacement);
      }
      return mcqAnswers[q.id] !== undefined;
    },
    [mcqAnswers, multiAnswers, numericAnswers, oralChecked, orderAnswers, spellingAnswers, typoAnswers],
  );

  const finalizeOfficialExam = useCallback(
    (timedOut: boolean) => {
      if (!activePaper || settledRef.current) return;
      settledRef.current = true;
      stopCountdown();
      audioService.stopSpeech();
      setSubmitConfirmOpen(false);

      const elapsedSec = Math.max(
        1,
        Math.min(
          activePaper.config.timeLimitMinutes * 60,
          Math.round((Date.now() - startedAtRef.current) / 1000),
        ),
      );

      const outcomes: ExamAnswerOutcome[] = activePaper.questions.map((q) => {
        if (q.format === 'oral-rubric') {
          return { question: q, correct: false, skipped: !oralChecked[q.id] };
        }
        if (q.format === 'spelling-input') {
          const typed = (spellingAnswers[q.id] ?? '').trim().toLowerCase();
          const expected = (q.expectedSpelling ?? '').trim().toLowerCase();
          return {
            question: q,
            correct: Boolean(expected) && typed === expected,
            skipped: typed.length === 0,
          };
        }
        if (q.format === 'numeric-input') {
          const typed = (numericAnswers[q.id] ?? '').trim();
          return {
            question: q,
            correct: isEquivalentNumericAnswer(typed, q.numericAnswer, q.numericUnit, q.numericTolerance),
            skipped: typed.length === 0,
          };
        }
        if (q.format === 'multi-select') {
          const picked = multiAnswers[q.id] ?? [];
          return {
            question: q,
            correct: isMultiSelectCorrect(picked, q.multiCorrectIndices),
            skipped: picked.length === 0,
          };
        }
        if (q.format === 'ordering') {
          const pickedOrder = orderAnswers[q.id] ?? [];
          return {
            question: q,
            correct: isOrderingCorrect(pickedOrder, q.correctOrder),
            skipped: pickedOrder.length === 0,
          };
        }
        if (q.format === 'inline-typo') {
          const ans = typoAnswers[q.id];
          return {
            question: q,
            correct: isInlineTypoCorrect(ans, q),
            skipped: ans?.charIndex === undefined && !ans?.replacement,
          };
        }
        const picked = mcqAnswers[q.id];
        return {
          question: q,
          correct: picked !== undefined && picked === q.correctIndex,
          skipped: picked === undefined,
        };
      });

      const settled = onSettleOfficialExam({
        weekKey: activePaper.weekKey,
        seed: activePaper.seed,
        config: activePaper.config,
        outcomes,
        elapsedSec,
        timedOut,
      });

      if (settled.attempt.passed) {
        audioService.playChest();
      } else {
        audioService.playToken();
      }

      setOfficialResult({ settled, outcomes, paper: activePaper });
      setDiagFilter(outcomes.some((o) => !o.correct && o.question.format !== 'oral-rubric') ? 'missed' : 'all');
      setStage('official-summary');
    },
    [
      activePaper,
      mcqAnswers,
      multiAnswers,
      numericAnswers,
      onSettleOfficialExam,
      oralChecked,
      orderAnswers,
      spellingAnswers,
      stopCountdown,
      typoAnswers,
    ],
  );

  // Official Exam countdown tick (pure state update; auto-submit handled in separate effect below)
  useEffect(() => {
    if (stage !== 'official') {
      stopCountdown();
      return;
    }
    timerHandleRef.current = scheduleInterval(() => {
      setRemainingSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => stopCountdown();
  }, [scheduleInterval, stage, stopCountdown]);

  // Auto-submit cleanly outside state updater when timer hits 0
  useEffect(() => {
    if (stage === 'official' && remainingSec === 0 && !settledRef.current) {
      finalizeOfficialExam(true);
    }
  }, [finalizeOfficialExam, remainingSec, stage]);

  const handleOpenPrintPreview = (
    mode: 'official' | 'review' = 'official',
    allowKey = false,
  ) => {
    setPrintAllowAnswerKey(allowKey);
    if (allowKey && activePaper && activePaper.mode === mode) {
      setPrintPaper(activePaper);
      return;
    }
    // Use a separate print-only seed when printing from the child Lobby so printed sheets
    // NEVER leak the exact upcoming online timed exam's questions or answer key.
    const printSeed = (((weekRecord?.seed ?? retakeInfo.nextSeed) ^ 0x27d4eb2d) >>> 0) || 7777;
    const generated =
      mode === 'review'
        ? generatePreExamReviewPaper(player, { weekKey, maxQuestions: 10 })
        : generateWeeklyOfficialExam(player, {
            weekKey,
            seed: allowKey ? (weekRecord?.seed ?? retakeInfo.nextSeed) : printSeed,
            configOverride: config,
          });
    setPrintPaper(generated);
  };

  const renderVisualBlock = (q: ExamQuestion, revealed: boolean) => (
    <div className="space-y-2">
      {q.mathVisual && (!q.revealMathVisualOnFeedback || revealed) && (
        <div className="mx-auto max-w-md">
          <MathVisual spec={q.mathVisual} revealed={revealed} />
        </div>
      )}
      {q.clockMeasureVisual && (
        <div className="mx-auto max-w-sm">
          <ClockMeasureSvg spec={q.clockMeasureVisual} revealed={revealed} />
        </div>
      )}
      {q.barModelVisual && (
        <div className="mx-auto max-w-lg">
          <BarModelSvg spec={q.barModelVisual} revealed={revealed} />
        </div>
      )}
      {q.exploreVisual && (
        <div className="mx-auto max-w-md">
          {isSocialExploreVisual(q.exploreVisual) ? (
            <ExploreSocialSvg spec={q.exploreVisual} revealed={revealed} />
          ) : (
            <ExploreScienceSvg spec={q.exploreVisual} revealed={revealed} />
          )}
        </div>
      )}
      {q.logicVisual && (
        <div className="mx-auto max-w-md">
          <LogicVisual spec={revealed && q.logicFeedbackVisual ? q.logicFeedbackVisual : q.logicVisual} />
        </div>
      )}
    </div>
  );

  // ── Review Mode Handlers ────────────────────────────────────────────────────
  const currentReviewQ = reviewQueue[0] ?? null;

  const handleReviewCheckMcq = (choiceIdx: number) => {
    if (!currentReviewQ || reviewChecked) return;
    const isRight = choiceIdx === currentReviewQ.correctIndex;
    setReviewSelectedChoice(choiceIdx);
    setReviewChecked({ isRight });
    if (isRight) {
      audioService.playCorrect(2);
    } else {
      setReviewMissedMap((prev) => ({ ...prev, [currentReviewQ.id]: true }));
      audioService.playNudge();
    }
  };

  const handleReviewCheckSpelling = () => {
    if (!currentReviewQ || reviewChecked) return;
    const typed = reviewSpellingInput.trim().toLowerCase();
    if (!typed) return;
    const isRight = typed === (currentReviewQ.expectedSpelling ?? '').trim().toLowerCase();
    setReviewChecked({ isRight });
    if (isRight) {
      audioService.playCorrect(2);
    } else {
      setReviewMissedMap((prev) => ({ ...prev, [currentReviewQ.id]: true }));
      audioService.playNudge();
    }
  };

  const commitReviewResult = (isRight: boolean) => {
    if (!currentReviewQ) return;
    setReviewChecked({ isRight });
    if (isRight) {
      audioService.playCorrect(2);
    } else {
      setReviewMissedMap((prev) => ({ ...prev, [currentReviewQ.id]: true }));
      audioService.playNudge();
    }
  };

  const handleReviewCheckNumeric = () => {
    if (!currentReviewQ || reviewChecked || !reviewNumericInput.trim()) return;
    commitReviewResult(
      isEquivalentNumericAnswer(
        reviewNumericInput,
        currentReviewQ.numericAnswer,
        currentReviewQ.numericUnit,
        currentReviewQ.numericTolerance,
      ),
    );
  };

  const handleReviewCheckMulti = () => {
    if (!currentReviewQ || reviewChecked || reviewMultiSelected.length === 0) return;
    commitReviewResult(isMultiSelectCorrect(reviewMultiSelected, currentReviewQ.multiCorrectIndices));
  };

  const handleReviewCheckOrdering = () => {
    if (
      !currentReviewQ ||
      reviewChecked ||
      reviewOrderSelected.length !== (currentReviewQ.orderItems?.length ?? 0)
    ) {
      return;
    }
    commitReviewResult(isOrderingCorrect(reviewOrderSelected, currentReviewQ.correctOrder));
  };

  const handleReviewCheckTypo = () => {
    if (!currentReviewQ || reviewChecked || reviewTypoCharIdx === undefined || !reviewTypoReplacement) {
      return;
    }
    commitReviewResult(
      isInlineTypoCorrect(
        { charIndex: reviewTypoCharIdx, replacement: reviewTypoReplacement },
        currentReviewQ,
      ),
    );
  };

  const handleReviewAdvance = () => {
    if (!currentReviewQ || !reviewChecked || !activePaper) return;
    audioService.stopSpeech();
    const rest = reviewQueue.slice(1);
    const nextQueue = reviewChecked.isRight ? rest : [...rest, currentReviewQ];
    setReviewSelectedChoice(null);
    setReviewSpellingInput('');
    setReviewNumericInput('');
    setReviewMultiSelected([]);
    setReviewOrderSelected([]);
    setReviewTypoCharIdx(undefined);
    setReviewTypoReplacement(undefined);
    setReviewChecked(null);
    setReviewShowHint(false);

    if (nextQueue.length === 0) {
      if (settledRef.current) return;
      settledRef.current = true;
      const elapsedSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      const outcomes = activePaper.questions.map((q) => ({
        question: q,
        firstTryCorrect: !reviewMissedMap[q.id],
      }));
      const res = onSettleReviewPaper({
        weekKey: activePaper.weekKey,
        seed: activePaper.seed,
        config: activePaper.config,
        outcomes,
        elapsedSec,
      });
      audioService.playChest();
      setReviewSummary({
        total: activePaper.questions.length,
        healedCount: res.healedCount,
        accuracyPct: res.accuracyPct,
      });
      setStage('review-summary');
      return;
    }

    setReviewQueue(nextQueue);
  };

  // ── Save Parent Oral Grading on Summary ────────────────────────────────────
  const handleSaveOralGrades = () => {
    if (!oralGradingUnlocked || !officialResult) return;
    const oralQs = officialResult.paper.questions.filter((q) => q.format === 'oral-rubric');
    const submitted: Record<string, OralGradeValue> = {};
    for (const q of oralQs) {
      if (oralDraftGrades[q.id]) {
        submitted[q.id] = oralDraftGrades[q.id];
      }
    }
    if (Object.keys(submitted).length === 0) return;
    const res = onGradeOralChecks(
      officialResult.paper.weekKey,
      officialResult.settled.attempt.id,
      submitted,
    );
    if (res.updatedScorePct !== undefined) {
      setOfficialResult((prev) =>
        prev
          ? {
              ...prev,
              settled: {
                ...prev.settled,
                tokensAwarded: prev.settled.tokensAwarded + res.tokensAwarded,
                starDustAwarded: prev.settled.starDustAwarded + res.starDustAwarded,
                attempt: {
                  ...prev.settled.attempt,
                  scorePct: res.updatedScorePct!,
                  correctCount: res.correctCount ?? prev.settled.attempt.correctCount,
                  totalCount: res.totalCount ?? prev.settled.attempt.totalCount,
                  passed: res.passed ?? prev.settled.attempt.passed,
                  crown: res.crown ?? prev.settled.attempt.crown,
                  subjectBreakdown:
                    res.subjectBreakdown ?? prev.settled.attempt.subjectBreakdown,
                },
              },
            }
          : prev,
      );
      if (res.tokensAwarded > 0 || res.starDustAwarded > 0) {
        audioService.playChest();
      }
      setOralSavedNotice(
        res.tokensAwarded > 0
          ? `✅ 口述題評分已合併！總分更新為 ${res.updatedScorePct}%，達標獲得 +${res.tokensAwarded} 代幣與 +${res.starDustAwarded} 星塵！`
          : `✅ 口述題評分已合併！總分更新為 ${res.updatedScorePct}%。`,
      );
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-10">
      {/* ── STAGE 1: LOBBY ─────────────────────────────────────────────────── */}
      {stage === 'lobby' && (
        <div data-testid="weekly-exam-lobby" className="space-y-5">
          {/* Top bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={onExit}
              className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2 text-xs font-extrabold text-[#57534E]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>返回首頁</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleZhuyin}
                className="qv-btn rounded-xl border border-[#E5DFD3] bg-white px-3 py-1.5 text-xs font-extrabold text-[#4A3426]"
              >
                注音：{showZhuyin ? '開' : '關'}
              </button>
              <button
                type="button"
                data-testid="lobby-open-print-btn"
                onClick={() => handleOpenPrintPreview('official', false)}
                className="qv-btn inline-flex items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#EFF6FF] px-3 py-1.5 text-xs font-extrabold text-[#1D4ED8]"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>列印 A4 練習卷</span>
              </button>
            </div>
          </div>

          {/* Hero Banner */}
          <section className="qv-surface rounded-3xl border-2 border-[#4A3426] bg-gradient-to-br from-[#FFFDF9] via-[#FFF9EC] to-[#EFF6FF]/60 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[#FCD34D] bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E]">
                    📅 {weekKey} 本週把關中心
                  </span>
                  {weekRecord?.crownAt ? (
                    <span className="rounded-full border border-[#F59E0B] bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#B45309]">
                      👑 本週已獲特優皇冠（最高 {weekRecord.bestScorePct}%）
                    </span>
                  ) : weekRecord?.passedAt ? (
                    <span className="rounded-full border border-[#34D399] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-extrabold text-[#047857]">
                      🏆 本週已通過把關（最高 {weekRecord.bestScorePct}%）
                    </span>
                  ) : (
                    <span className="rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1D4ED8]">
                      ✨ 尚未把關 · 過關領 +{WEEKLY_EXAM_PASS_TOKENS} 代幣 & +{WEEKLY_EXAM_PASS_STAR_DUST} 星塵
                    </span>
                  )}
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#4A3426]">
                  每週黃金把關考卷
                </h1>
                <p className="text-xs sm:text-sm font-semibold text-[#6B5B4D]">
                  從這週學過的範圍與常錯弱點自動出「全新不重複題目」！先寫考前常錯複習卷暖身，再挑戰正式限時考卷拿本週印章！
                </p>
              </div>

              <div className="w-full sm:w-auto sm:max-w-[300px] min-w-0 rounded-2xl border border-[#FDE68A] bg-white/90 px-4 py-3 text-xs space-y-1">
                <p className="font-extrabold text-[#4A3426]">📜 本週考卷規格</p>
                <p className="font-bold text-[#6B5B4D]">
                  題數：{config.questionCount} 題 · 限時：{config.timeLimitMinutes} 分鐘
                </p>
                <p className="font-bold text-[#047857]">
                  達標：{config.passThresholdPct}% 過關 · {config.crownThresholdPct}% 特優皇冠
                </p>
                <p className="text-[11px] font-semibold text-[#92400E] leading-relaxed">
                  🎁 過關領 +{WEEKLY_EXAM_PASS_TOKENS} 代幣、+{WEEKLY_EXAM_PASS_STAR_DUST} 星塵（皇冠再 +{WEEKLY_EXAM_CROWN_STAR_DUST} 星塵；達 65% 先領努力獎 +20 幣 +5 星塵，過關再補差額）
                </p>
              </div>
            </div>

            {/* Weekly Learning Scope Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-2xl border border-[#E5DFD3] bg-white p-3">
                <p className="text-[11px] font-bold text-[#78716C]">本週已完成關卡</p>
                <p className="font-display text-xl font-extrabold text-[#1D4ED8] tabular-nums">
                  {coveragePreview.weeklyRunsCount} 關
                </p>
              </div>
              <div className="rounded-2xl border border-[#E5DFD3] bg-white p-3">
                <p className="text-[11px] font-bold text-[#78716C]">本週常錯／待加強</p>
                <p className="font-display text-xl font-extrabold text-[#BE123C] tabular-nums">
                  {coveragePreview.weeklyMistakeCount} 筆
                </p>
              </div>
              <div className="rounded-2xl border border-[#E5DFD3] bg-white p-3">
                <p className="text-[11px] font-bold text-[#78716C]">陪練複驗 & 拼字抽查</p>
                <p className="font-display text-xl font-extrabold text-[#B45309] tabular-nums">
                  {coveragePreview.pendingSoloCheckCount + coveragePreview.spellingSelfKnownCount} 項
                </p>
              </div>
              <div className="rounded-2xl border border-[#E5DFD3] bg-white p-3">
                <p className="text-[11px] font-bold text-[#78716C]">OneStudy+ 本週範圍</p>
                <p className="font-display text-xl font-extrabold text-[#0F766E] tabular-nums">
                  {coveragePreview.oneStudyLessonsThisWeek.length} 堂
                </p>
              </div>
            </div>

            {/* OneStudy+ Blind-Spot Alert Banner */}
            {coveragePreview.blindSpotLessons.length > 0 && (
              <div
                data-testid="onestudy-blindspot-banner"
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border-2 border-[#FCD34D] bg-[#FFFBEB] p-3.5"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#92400E]">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97706]" />
                    <span>
                      偵測到 {coveragePreview.blindSpotLessons.length} 堂本週 OneStudy+ 課目尚無內建題庫
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-[#78350F] leading-relaxed">
                    {coveragePreview.blindSpotLessons.map((l) => `《${l.lessonTitle}》`).join('、')}
                    —— 考卷會自動附上「口述小老師家長評分題」，或點選 AI Prompt 30 秒匯入專屬選擇題！
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="open-ai-exam-import-btn"
                  onClick={() => setAiModalOpen(true)}
                  className="qv-btn w-full sm:w-auto shrink-0 rounded-xl border-2 border-[#4A3426] bg-white px-3.5 py-2 text-xs font-extrabold text-[#92400E]"
                >
                  🤖 AI 補題 / 匯入 JSON
                </button>
              </div>
            )}

            {/* Remedial recommendation banner after a failed attempt */}
            {retakeInfo.needsRemedialRecommended && (
              <div className="rounded-2xl border border-[#FBCFE8] bg-[#FDF2F8] px-4 py-2.5 text-xs font-extrabold text-[#9D174D]">
                💡 剛才差一點點就過關囉！建議先做一次「考前常錯複習卷」把錯題補穩，再用全新題目重考一次！
              </div>
            )}

            {/* Dual Primary Action Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                data-testid="start-pre-exam-review-btn"
                onClick={() => startReviewMode(0)}
                className="qv-arcade-btn flex flex-col items-start gap-1.5 rounded-3xl border-2 border-[#4A3426] bg-[#FFF1F2] p-4 text-left"
                style={{ borderBottomColor: '#BE123C' }}
              >
                <div className="flex items-center gap-2 text-base font-display font-extrabold text-[#BE123C]">
                  <HeartPulse className="h-5 w-5 shrink-0" />
                  <span>考前常錯複習卷</span>
                </div>
                <p className="text-xs font-semibold text-[#881337]">
                  鎖定這週錯題、陪練待複驗與不熟拼字；不限時、附提示與即時詳解，答錯自動重練到懂（與正式考卷不同題，不洩題！）。
                </p>
              </button>

              <button
                type="button"
                data-testid="start-official-exam-btn"
                disabled={!retakeInfo.allowed}
                onClick={startOfficialExamMode}
                className={`qv-arcade-btn flex flex-col items-start gap-1.5 rounded-3xl border-2 border-[#4A3426] p-4 text-left ${
                  retakeInfo.allowed
                    ? 'bg-[#4F46E5] text-white'
                    : 'bg-[#E7E5E4] text-[#78716C] cursor-not-allowed opacity-75'
                }`}
                style={{ borderBottomColor: retakeInfo.allowed ? '#312E81' : '#A8A29E' }}
              >
                <div className="flex w-full items-center justify-between gap-2 text-base font-display font-extrabold">
                  <span className="inline-flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 shrink-0" />
                    <span>開始每週把關考卷</span>
                  </span>
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] shrink-0">
                    今日剩 {retakeInfo.remainingToday}/{retakeInfo.maxPerDay} 次
                  </span>
                </div>
                <p className={`text-xs font-semibold ${retakeInfo.allowed ? 'text-[#E0E7FF]' : 'text-[#57534E]'}`}>
                  {retakeInfo.allowed
                    ? `限時 ${config.timeLimitMinutes} 分鐘 · ${config.questionCount} 題全新變題 · 達 ${config.passThresholdPct}% 即獲黃金印章與獎勵！`
                    : '今日正式測驗次數（2 次）已用完，先練考前複習卷，明天再來挑戰全新題目！'}
                </p>
              </button>
            </div>
          </section>

          {/* Past Attempts This Week */}
          {weekRecord && weekRecord.attempts.length > 0 && (
            <section className="qv-surface rounded-3xl border border-[#E5DFD3] bg-white p-4 space-y-2.5">
              <h2 className="font-display text-sm font-extrabold text-[#4A3426]">
                📋 本週測驗與複習紀錄（{weekRecord.attempts.length} 次）
              </h2>
              <div className="space-y-1.5">
                {weekRecord.attempts.slice(0, 5).map((att) => (
                  <div
                    key={att.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5DFD3] bg-[#FAF8F4] px-3.5 py-2 text-xs"
                  >
                    <span className="font-extrabold text-[#4A3426]">
                      {att.mode === 'review' ? '🩺 考前常錯複習卷' : '📝 正式把關考卷'} ·{' '}
                      {att.correctCount}/{att.totalCount} 題（{att.scorePct}%）
                    </span>
                    <div className="flex items-center gap-2 font-bold">
                      <span className="text-[#78716C]">
                        耗時 {formatCountdown(att.elapsedSec)}
                      </span>
                      {att.mode === 'official' && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                            att.crown
                              ? 'bg-[#FEF3C7] text-[#B45309]'
                              : att.passed
                                ? 'bg-[#ECFDF5] text-[#047857]'
                                : 'bg-[#FFF1F2] text-[#BE123C]'
                          }`}
                        >
                          {att.crown ? '👑 特優皇冠' : att.passed ? '🏆 達標過關' : '💪 待補強'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ── STAGE 2: OFFICIAL TIMED EXAM ───────────────────────────────────── */}
      {stage === 'official' && activePaper && (
        <div data-testid="weekly-exam-official-runner" className="space-y-4">
          {/* Sticky Top Exam Bar */}
          <div className="qv-surface rounded-2xl border-2 border-[#4A3426] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="rounded-xl bg-[#4F46E5] px-2.5 py-1 text-xs font-extrabold text-white tabular-nums">
                第 {qIdx + 1} / {activePaper.questions.length} 題
              </span>
              <h1 className="text-xs sm:text-sm font-extrabold text-[#4A3426]">
                每週把關考卷 · {activePaper.weekKey}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                data-testid="exam-countdown-timer"
                className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1 font-display text-sm font-extrabold tabular-nums ${
                  remainingSec <= 60
                    ? 'border-[#E11D48] bg-[#FFF1F2] text-[#BE123C]'
                    : remainingSec <= 180
                      ? 'border-[#F59E0B] bg-[#FFFBEB] text-[#B45309]'
                      : 'border-[#4A3426] bg-[#FAF6EE] text-[#4A3426]'
                }`}
              >
                <Clock className="h-4 w-4" />
                <span>{formatCountdown(remainingSec)}</span>
              </div>

              <button
                type="button"
                onClick={onToggleZhuyin}
                className="qv-btn rounded-xl border border-[#E5DFD3] bg-[#FAF6EE] px-2.5 py-1 text-xs font-extrabold text-[#4A3426]"
              >
                注音：{showZhuyin ? '開' : '關'}
              </button>

              <button
                type="button"
                data-testid="exam-submit-trigger-btn"
                onClick={() => setSubmitConfirmOpen(true)}
                className="qv-arcade-btn rounded-xl border-2 border-[#4A3426] bg-[#10B981] px-3.5 py-1.5 text-xs font-extrabold text-white"
                style={{ borderBottomColor: '#047857' }}
              >
                交卷批改
              </button>
            </div>
          </div>

          {/* Question Navigator Pills */}
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[#E5DFD3] bg-[#FFFDF9] p-2.5">
            {activePaper.questions.map((q, i) => {
              const answered = isOfficialQuestionAnswered(q);
              const flagged = Boolean(flaggedIds[q.id]);
              const isCurrent = i === qIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    audioService.stopSpeech();
                    setQIdx(i);
                  }}
                  aria-label={`跳至第 ${i + 1} 題`}
                  className={`min-h-[44px] min-w-[44px] rounded-xl text-xs font-extrabold tabular-nums transition-all border ${
                    isCurrent
                      ? 'border-2 border-[#4A3426] bg-[#4F46E5] text-white scale-105'
                      : flagged
                        ? 'border-[#F59E0B] bg-[#FEF3C7] text-[#92400E]'
                        : answered
                          ? 'border-[#6EE7B7] bg-[#ECFDF5] text-[#047857]'
                          : 'border-[#E5DFD3] bg-white text-[#78716C]'
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>

          {/* Active Question Card */}
          {(() => {
            const current = activePaper.questions[qIdx];
            if (!current) return null;
            const meta = EXAM_SUBJECT_META[current.subjectTag];
            const isFlagged = Boolean(flaggedIds[current.id]);

            return (
              <div className="qv-surface rounded-3xl border-2 border-[#4A3426] bg-white p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="rounded-full border px-2.5 py-0.5 text-xs font-extrabold"
                      style={{
                        backgroundColor: meta.bgHex,
                        borderColor: meta.borderHex,
                        color: meta.accentHex,
                      }}
                    >
                      {meta.emoji} {meta.labelZh}
                    </span>
                    <span className="rounded-full bg-[#FAF6EE] border border-[#E5DFD3] px-2.5 py-0.5 text-[11px] font-bold text-[#6B5B4D]">
                      {current.sourceBadgeZh}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {current.speakText && (
                      <button
                        type="button"
                        onClick={() =>
                          audioService.speak(current.speakText!, current.speakLang ?? 'en-US')
                        }
                        className="qv-btn inline-flex items-center gap-1 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 text-xs font-extrabold text-[#1D4ED8]"
                      >
                        <Volume2 className="h-4 w-4" />
                        <span>朗讀題目</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setFlaggedIds((prev) => ({ ...prev, [current.id]: !prev[current.id] }))
                      }
                      className={`qv-btn inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                        isFlagged
                          ? 'border-[#F59E0B] bg-[#FEF3C7] text-[#92400E]'
                          : 'border-[#E5DFD3] bg-[#FAF6EE] text-[#6B5B4D]'
                      }`}
                    >
                      <Flag className="h-3.5 w-3.5" />
                      <span>{isFlagged ? '已標記檢查' : '標記再檢查'}</span>
                    </button>
                  </div>
                </div>

                {current.passageText && (
                  <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF8F4] p-4 space-y-1.5 text-sm leading-relaxed text-[#3B2A1E]">
                    {current.passageTitle && (
                      <p className="font-display font-extrabold text-[#4A3426]">
                        📖 {current.passageTitle}
                      </p>
                    )}
                    <p>{current.passageText}</p>
                  </div>
                )}

                <div className="font-display text-lg sm:text-xl font-extrabold text-[#1C1917] leading-relaxed whitespace-pre-line">
                  {(() => {
                    const resolvedZhuyin =
                      current.promptZhuyin ?? examZhuyinResolver?.(current.id);
                    return showZhuyin && resolvedZhuyin ? (
                      <RubySentence text={current.prompt} zhuyin={resolvedZhuyin} showZhuyin />
                    ) : (
                      <MathText text={current.prompt} />
                    );
                  })()}
                </div>

                {renderVisualBlock(current, false)}

                {/* Answer Controls by Format */}
                {current.format === 'mcq' && current.choices && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {current.choices.map((c, cIdx) => {
                      const pal = CHOICE_COLORS[cIdx % CHOICE_COLORS.length];
                      const selected = mcqAnswers[current.id] === cIdx;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          data-testid={`exam-choice-${cIdx}`}
                          onClick={() => {
                            audioService.playToken();
                            setMcqAnswers((prev) => ({ ...prev, [current.id]: cIdx }));
                          }}
                          className={`qv-btn min-h-[60px] rounded-2xl border-2 px-4 py-3 text-left font-display text-sm sm:text-base font-extrabold flex items-center gap-3 transition-all ${
                            selected
                              ? 'border-[#4A3426] ring-4 ring-[#4F46E5]/35 bg-[#EEF2FF] text-[#312E81]'
                              : 'border-[#E5DFD3] bg-[#FFFDF9] text-[#1C1917] hover:border-[#4A3426]'
                          }`}
                        >
                          <span
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white"
                            style={{ backgroundColor: selected ? '#4F46E5' : pal.bg }}
                          >
                            {CHOICE_LETTERS[cIdx]}
                          </span>
                          <span className="min-w-0 flex-1">
                            {c.logicVisual ? (
                              <div className="h-16 w-28">
                                <LogicVisual spec={c.logicVisual} />
                              </div>
                            ) : showZhuyin && c.zhuyin && !current.hideChoiceZhuyin ? (
                              <RubyWord word={c.label} zhuyin={c.zhuyin} showZhuyin />
                            ) : (
                              <MathText text={c.label} />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {(current.subjectTag === 'math' || current.subjectTag === 'logic') && (
                  <MathScratchpadOverlay resetKey={`exam-${current.id}`} language="zh" />
                )}

                {current.format === 'spelling-input' && (
                  <div
                    className="rounded-2xl border-2 border-[#FDE68A] bg-[#FFFBEB] p-4 space-y-3"
                    style={examKeyboardPad > 0 ? { paddingBottom: `${examKeyboardPad}px` } : undefined}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => audioService.speak(current.speakText ?? '', 'en-US')}
                        className="qv-arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#F59E0B] px-3.5 py-2 text-xs font-extrabold text-[#4A3426]"
                        style={{ borderBottomColor: '#B45309' }}
                      >
                        <Volume2 className="h-4 w-4" />
                        <span>🔊 播放單字發音</span>
                      </button>
                      <span className="text-xs font-bold text-[#92400E]">
                        請在下方輸入完整英文拼字（不分大小寫）
                      </span>
                    </div>
                    <input
                      type="text"
                      data-testid="exam-spelling-input"
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={spellingAnswers[current.id] ?? ''}
                      onFocus={(e) => handleExamInputFocus(e.currentTarget)}
                      onBlur={handleExamInputBlur}
                      onChange={(e) =>
                        setSpellingAnswers((prev) => ({
                          ...prev,
                          [current.id]: e.target.value.replace(/[^a-zA-Z\s'-]/g, '').slice(0, 32),
                        }))
                      }
                      placeholder="輸入英文拼字…"
                      style={{ scrollMarginTop: '88px', scrollMarginBottom: '260px' }}
                      className="w-full rounded-2xl border-2 border-[#4A3426] bg-white px-4 py-3 font-mono text-lg font-extrabold tracking-wider text-[#1C1917] focus:border-[#4F46E5] focus:outline-none"
                    />
                  </div>
                )}

                {current.format === 'numeric-input' && (
                  <div
                    className="rounded-2xl border-2 border-[#A7F3D0] bg-[#ECFDF5] p-4 space-y-3"
                    style={examKeyboardPad > 0 ? { paddingBottom: `${examKeyboardPad}px` } : undefined}
                  >
                    <p className="text-xs font-extrabold text-[#047857]">
                      🔢 數值填空題：請輸入整數、小數或分數（例如 12、0.75、3/4 或 1 1/2）
                    </p>
                    <div className="flex items-center gap-2.5">
                      <input
                        type="text"
                        inputMode="text"
                        data-testid="exam-numeric-input"
                        autoComplete="off"
                        value={numericAnswers[current.id] ?? ''}
                        onFocus={(e) => handleExamInputFocus(e.currentTarget)}
                        onBlur={handleExamInputBlur}
                        onChange={(e) =>
                          setNumericAnswers((prev) => ({
                            ...prev,
                            [current.id]: e.target.value.replace(/[^\d.\-\/\s,%]/g, '').slice(0, 24),
                          }))
                        }
                        placeholder="輸入數字或分數…"
                        style={{ scrollMarginTop: '88px', scrollMarginBottom: '260px' }}
                        className="flex-1 rounded-2xl border-2 border-[#4A3426] bg-white px-4 py-3 font-mono text-lg font-extrabold tracking-wide text-[#1C1917] focus:border-[#047857] focus:outline-none"
                      />
                      {current.numericUnit && (
                        <span className="rounded-xl border-2 border-[#4A3426] bg-white px-3.5 py-3 text-sm font-extrabold text-[#4A3426] shrink-0">
                          {current.numericUnit}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {current.format === 'multi-select' && current.choices && (
                  <div data-testid="exam-multi-select-box" className="space-y-2.5">
                    <p className="text-xs font-extrabold text-[#0369A1]">
                      ☑ 複選題：請點選「所有」正確的選項（可選多項，已選 {(multiAnswers[current.id] ?? []).length} 項）
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {current.choices.map((c, cIdx) => {
                        const pickedList = multiAnswers[current.id] ?? [];
                        const selected = pickedList.includes(cIdx);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            data-testid={`exam-multi-choice-${cIdx}`}
                            aria-pressed={selected}
                            onClick={() => {
                              audioService.playToken();
                              setMultiAnswers((prev) => {
                                const cur = prev[current.id] ?? [];
                                const next = cur.includes(cIdx)
                                  ? cur.filter((x) => x !== cIdx)
                                  : [...cur, cIdx].sort((a, b) => a - b);
                                return { ...prev, [current.id]: next };
                              });
                            }}
                            className={`qv-btn min-h-[60px] rounded-2xl border-2 px-4 py-3 text-left font-display text-sm sm:text-base font-extrabold flex items-center gap-3 transition-all ${
                              selected
                                ? 'border-[#4A3426] ring-4 ring-[#0284C7]/30 bg-[#E0F2FE] text-[#075985]'
                                : 'border-[#E5DFD3] bg-[#FFFDF9] text-[#1C1917] hover:border-[#4A3426]'
                            }`}
                          >
                            <span
                              className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 text-xs font-extrabold ${
                                selected
                                  ? 'border-[#0284C7] bg-[#0284C7] text-white'
                                  : 'border-[#4A3426] bg-white text-[#4A3426]'
                              }`}
                            >
                              {selected ? '✓' : CHOICE_LETTERS[cIdx]}
                            </span>
                            <span className="min-w-0 flex-1">
                              <MathText text={c.label} />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {current.format === 'ordering' && current.orderItems && (
                  <div data-testid="exam-ordering-box" className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-[#6D28D9]">
                        🔢 排序題：請依正確順序逐一點選項目（已排 {(orderAnswers[current.id] ?? []).length} / {current.orderItems.length}）
                      </p>
                      {(orderAnswers[current.id]?.length ?? 0) > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setOrderAnswers((prev) => ({ ...prev, [current.id]: [] }))
                          }
                          className="qv-btn inline-flex items-center gap-1 rounded-xl border border-[#DDD6FE] bg-[#F5F3FF] px-3 py-1 text-xs font-extrabold text-[#6D28D9]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>重新排序</span>
                        </button>
                      )}
                    </div>
                    <div className="space-y-2">
                      {current.orderItems.map((item, oIdx) => {
                        const orderList = orderAnswers[current.id] ?? [];
                        const rank = orderList.indexOf(oIdx);
                        const isPicked = rank >= 0;
                        return (
                          <button
                            key={`${current.id}-ord-${oIdx}`}
                            type="button"
                            data-testid={`exam-order-item-${oIdx}`}
                            onClick={() => {
                              audioService.playToken();
                              setOrderAnswers((prev) => {
                                const cur = prev[current.id] ?? [];
                                const next = cur.includes(oIdx)
                                  ? cur.filter((x) => x !== oIdx)
                                  : [...cur, oIdx];
                                return { ...prev, [current.id]: next };
                              });
                            }}
                            className={`qv-btn w-full min-h-[54px] rounded-2xl border-2 px-4 py-3 text-left font-display text-sm font-extrabold flex items-center gap-3 transition-all ${
                              isPicked
                                ? 'border-[#4A3426] bg-[#F5F3FF] text-[#4C1D95]'
                                : 'border-[#E5DFD3] bg-[#FFFDF9] text-[#1C1917] hover:border-[#4A3426]'
                            }`}
                          >
                            <span
                              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold tabular-nums ${
                                isPicked
                                  ? 'bg-[#6D28D9] text-white'
                                  : 'border-2 border-dashed border-[#A8A29E] bg-white text-[#78716C]'
                              }`}
                            >
                              {isPicked ? rank + 1 : '—'}
                            </span>
                            <span className="min-w-0 flex-1">{item}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {current.format === 'inline-typo' && current.inlineTypoSentence && current.inlineTypoChoices && (
                  <div data-testid="exam-inline-typo-box" className="space-y-3">
                    <p className="text-xs font-extrabold text-[#BE185D]">
                      ✏️ 第一步：點選句子裡的 1 個錯別字；第二步：選出正確國字！
                    </p>
                    <div className="flex flex-wrap gap-1.5 rounded-2xl border-2 border-[#FBCFE8] bg-[#FDF2F8] p-3.5">
                      {Array.from(current.inlineTypoSentence).map((ch, cIdx) => {
                        const isCjk = /[\u4E00-\u9FFF]/.test(ch);
                        const selected = typoAnswers[current.id]?.charIndex === cIdx;
                        if (!isCjk) {
                          return (
                            <span
                              key={`ch-${cIdx}`}
                              className="inline-flex h-11 items-center px-0.5 font-display text-lg font-extrabold text-[#78716C]"
                            >
                              {ch}
                            </span>
                          );
                        }
                        return (
                          <button
                            key={`ch-${cIdx}`}
                            type="button"
                            data-testid={`exam-typo-char-${cIdx}`}
                            aria-pressed={selected}
                            onClick={() => {
                              audioService.playToken();
                              setTypoAnswers((prev) => ({
                                ...prev,
                                [current.id]: { ...prev[current.id], charIndex: cIdx },
                              }));
                            }}
                            className={`qv-btn min-h-[44px] min-w-[44px] rounded-xl border-2 px-2 font-display text-lg font-extrabold transition-all ${
                              selected
                                ? 'border-[#4A3426] bg-[#BE185D] text-white scale-105'
                                : 'border-[#E5DFD3] bg-white text-[#1C1917] hover:border-[#BE185D]'
                            }`}
                          >
                            {ch}
                          </button>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-4 gap-2.5">
                      {current.inlineTypoChoices.map((rep, rIdx) => {
                        const selected = typoAnswers[current.id]?.replacement === rep;
                        return (
                          <button
                            key={`rep-${rIdx}`}
                            type="button"
                            data-testid={`exam-typo-rep-${rIdx}`}
                            aria-pressed={selected}
                            onClick={() => {
                              audioService.playToken();
                              setTypoAnswers((prev) => ({
                                ...prev,
                                [current.id]: { ...prev[current.id], replacement: rep },
                              }));
                            }}
                            className={`qv-btn min-h-[52px] rounded-2xl border-2 font-display text-xl font-extrabold transition-all ${
                              selected
                                ? 'border-[#4A3426] bg-[#ECFDF5] text-[#047857] ring-4 ring-[#10B981]/30'
                                : 'border-[#E5DFD3] bg-white text-[#1C1917] hover:border-[#4A3426]'
                            }`}
                          >
                            {rep}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {current.format === 'oral-rubric' && current.oralGuide && (
                  <div className="rounded-2xl border-2 border-[#5EEAD4] bg-[#F0FDFA] p-4 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F766E]">
                      <Mic className="h-4 w-4" />
                      <span>OneStudy+ 小老師口述／紙本檢核：《{current.oralGuide.lessonTitle}》</span>
                    </div>
                    <ul className="list-disc pl-5 text-xs font-semibold text-[#115E59] space-y-1">
                      {current.oralGuide.keyPoints.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() =>
                        setOralChecked((prev) => ({ ...prev, [current.id]: !prev[current.id] }))
                      }
                      className={`qv-btn inline-flex items-center gap-2 rounded-xl border-2 px-4 py-2 text-xs font-extrabold ${
                        oralChecked[current.id]
                          ? 'border-[#047857] bg-[#10B981] text-white'
                          : 'border-[#0F766E] bg-white text-[#0F766E]'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>
                        {oralChecked[current.id]
                          ? '已完成口述／紙本準備（交卷後請爸媽評分）'
                          : '我已經準備好向爸媽口述這一課！'}
                      </span>
                    </button>
                  </div>
                )}

                {/* Prev / Next Row */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E5DFD3]">
                  <button
                    type="button"
                    disabled={qIdx === 0}
                    onClick={() => {
                      audioService.stopSpeech();
                      setQIdx((i) => Math.max(0, i - 1));
                    }}
                    className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E5DFD3] bg-[#FAF6EE] px-4 py-2 text-xs font-extrabold text-[#4A3426] disabled:opacity-40"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>上一題</span>
                  </button>

                  {qIdx + 1 < activePaper.questions.length ? (
                    <button
                      type="button"
                      data-testid="exam-next-btn"
                      onClick={() => {
                        audioService.stopSpeech();
                        setQIdx((i) => Math.min(activePaper.questions.length - 1, i + 1));
                      }}
                      className="qv-arcade-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#4F46E5] px-5 py-2 text-xs font-extrabold text-white"
                      style={{ borderBottomColor: '#312E81' }}
                    >
                      <span>下一題</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-testid="exam-finish-btn"
                      onClick={() => setSubmitConfirmOpen(true)}
                      className="qv-arcade-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#10B981] px-5 py-2 text-xs font-extrabold text-white"
                      style={{ borderBottomColor: '#047857' }}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>檢查並交卷</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Pre-Submit Confirmation Modal */}
          {submitConfirmOpen && (
            <div
              ref={submitDialogRef}
              role="dialog"
              aria-modal="true"
              aria-label="確認交卷"
              tabIndex={-1}
              onClick={(e) => {
                if (e.target === e.currentTarget) setSubmitConfirmOpen(false);
              }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B2A1E]/55 p-4"
            >
              <div className="qv-surface w-full max-w-md rounded-3xl border-2 border-[#4A3426] bg-white p-5 space-y-4">
                <h2 className="font-display text-lg font-extrabold text-[#4A3426]">
                  準備好交卷了嗎？
                </h2>
                {(() => {
                  const unanswered = activePaper.questions.filter(
                    (q) => q.format !== 'oral-rubric' && !isOfficialQuestionAnswered(q),
                  ).length;
                  const flaggedCount = Object.values(flaggedIds).filter(Boolean).length;
                  return (
                    <div className="space-y-1.5 text-xs font-bold text-[#57534E]">
                      {unanswered > 0 ? (
                        <p className="text-[#BE123C]">
                          ⚠️ 還有 {unanswered} 題尚未作答！交卷後無法修改喔。
                        </p>
                      ) : (
                        <p className="text-[#047857]">✅ 所有自動計分題都已經作答完成！</p>
                      )}
                      {flaggedCount > 0 && (
                        <p className="text-[#B45309]">
                          🚩 你有 {flaggedCount} 題標記「再檢查」，要回去再看一眼嗎？
                        </p>
                      )}
                    </div>
                  );
                })()}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSubmitConfirmOpen(false)}
                    className="qv-btn rounded-xl border border-[#E5DFD3] bg-[#FAF6EE] px-4 py-2 text-xs font-extrabold text-[#4A3426]"
                  >
                    繼續檢查
                  </button>
                  <button
                    type="button"
                    data-testid="confirm-submit-exam-btn"
                    onClick={() => finalizeOfficialExam(false)}
                    className="qv-arcade-btn rounded-xl border-2 border-[#4A3426] bg-[#10B981] px-4 py-2 text-xs font-extrabold text-white"
                    style={{ borderBottomColor: '#047857' }}
                  >
                    確定交卷批改！
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── STAGE 3: PRE-EXAM TARGETED REVIEW ──────────────────────────────── */}
      {stage === 'review' && activePaper && currentReviewQ && (
        <div data-testid="weekly-exam-review-runner" className="space-y-4">
          <div className="qv-surface rounded-2xl border-2 border-[#4A3426] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h1 className="rounded-xl bg-[#E11D48] px-2.5 py-1 text-xs font-extrabold text-white">
                🩺 考前常錯複習卷 · 剩餘 {reviewQueue.length} 題
              </h1>
              <span className="text-xs font-bold text-[#6B5B4D]">
                不限時 · 答錯會自動排回最後再練一次直到全懂！
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                audioService.stopSpeech();
                setStage('lobby');
              }}
              className="qv-btn rounded-xl border border-[#E5DFD3] bg-[#FAF6EE] px-3 py-1 text-xs font-extrabold text-[#57534E]"
            >
              回到大廳
            </button>
          </div>

          {activePaper.coverage.fallbackNoticeZh && (
            <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2 text-xs font-bold text-[#1D4ED8]">
              💡 {activePaper.coverage.fallbackNoticeZh}
            </div>
          )}

          <div className="qv-surface rounded-3xl border-2 border-[#4A3426] bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-[#FFF1F2] border border-[#FECDD3] px-3 py-0.5 text-xs font-extrabold text-[#BE123C]">
                {EXAM_SUBJECT_META[currentReviewQ.subjectTag].emoji} {currentReviewQ.sourceBadgeZh}
              </span>
              <div className="flex items-center gap-2">
                {currentReviewQ.speakText && (
                  <button
                    type="button"
                    onClick={() =>
                      audioService.speak(
                        currentReviewQ.speakText!,
                        currentReviewQ.speakLang ?? 'en-US',
                      )
                    }
                    className="qv-btn inline-flex items-center gap-1 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 text-xs font-extrabold text-[#1D4ED8]"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>朗讀</span>
                  </button>
                )}
                {currentReviewQ.reviewHint && !reviewChecked && (
                  <button
                    type="button"
                    onClick={() => setReviewShowHint((v) => !v)}
                    className="qv-btn inline-flex items-center gap-1 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1.5 text-xs font-extrabold text-[#92400E]"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>{reviewShowHint ? '隱藏提示' : '看解題提示'}</span>
                  </button>
                )}
              </div>
            </div>

            {currentReviewQ.passageText && (
              <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF8F4] p-3.5 text-sm leading-relaxed text-[#3B2A1E]">
                {currentReviewQ.passageTitle && (
                  <p className="font-extrabold text-[#4A3426] mb-1">📖 {currentReviewQ.passageTitle}</p>
                )}
                <p>{currentReviewQ.passageText}</p>
              </div>
            )}

            <div className="font-display text-lg sm:text-xl font-extrabold text-[#1C1917] leading-relaxed whitespace-pre-line">
              {(() => {
                const resolvedZhuyin =
                  currentReviewQ.promptZhuyin ?? examZhuyinResolver?.(currentReviewQ.id);
                return showZhuyin && resolvedZhuyin ? (
                  <RubySentence
                    text={currentReviewQ.prompt}
                    zhuyin={resolvedZhuyin}
                    showZhuyin
                  />
                ) : (
                  <MathText text={currentReviewQ.prompt} />
                );
              })()}
            </div>

            {reviewShowHint && currentReviewQ.reviewHint && !reviewChecked && (
              <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2 text-xs font-bold text-[#92400E]">
                💡 提示：{currentReviewQ.reviewHint}
              </div>
            )}

            {renderVisualBlock(currentReviewQ, Boolean(reviewChecked))}

            {currentReviewQ.format === 'mcq' && currentReviewQ.choices && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentReviewQ.choices.map((c, cIdx) => {
                  const isCorrectOpt = cIdx === currentReviewQ.correctIndex;
                  const isChosen = reviewSelectedChoice === cIdx;
                  const toneClass = reviewChecked
                    ? isCorrectOpt
                      ? 'border-[#10B981] bg-[#ECFDF5] text-[#065F46]'
                      : isChosen
                        ? 'border-[#E11D48] bg-[#FFF1F2] text-[#9F1239]'
                        : 'border-[#E5DFD3] bg-white opacity-50'
                    : 'border-[#E5DFD3] bg-[#FFFDF9] text-[#1C1917] hover:border-[#4A3426]';
                  return (
                    <button
                      key={c.id}
                      type="button"
                      data-testid={`review-choice-${cIdx}`}
                      disabled={Boolean(reviewChecked)}
                      onClick={() => handleReviewCheckMcq(cIdx)}
                      className={`qv-btn min-h-[58px] rounded-2xl border-2 px-4 py-3 text-left font-display text-sm sm:text-base font-extrabold flex items-center gap-3 ${toneClass}`}
                    >
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#4A3426] text-xs text-white">
                        {CHOICE_LETTERS[cIdx]}
                      </span>
                      <span className="min-w-0 flex-1">
                        {c.logicVisual ? (
                          <div className="h-14 w-24">
                            <LogicVisual spec={c.logicVisual} />
                          </div>
                        ) : showZhuyin && c.zhuyin ? (
                          <RubyWord word={c.label} zhuyin={c.zhuyin} showZhuyin />
                        ) : (
                          <MathText text={c.label} />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {currentReviewQ.format === 'spelling-input' && (
              <div className="space-y-2.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    disabled={Boolean(reviewChecked)}
                    value={reviewSpellingInput}
                    onChange={(e) =>
                      setReviewSpellingInput(
                        e.target.value.replace(/[^a-zA-Z\s'-]/g, '').slice(0, 32),
                      )
                    }
                    placeholder="輸入拼字後點檢查…"
                    className="flex-1 rounded-2xl border-2 border-[#4A3426] bg-white px-4 py-2.5 font-mono text-base font-extrabold"
                  />
                  {!reviewChecked && (
                    <button
                      type="button"
                      onClick={handleReviewCheckSpelling}
                      className="qv-arcade-btn rounded-2xl border-2 border-[#4A3426] bg-[#F59E0B] px-5 py-2 text-xs font-extrabold text-[#4A3426]"
                      style={{ borderBottomColor: '#B45309' }}
                    >
                      檢查拼字
                    </button>
                  )}
                </div>
              </div>
            )}

            {currentReviewQ.format === 'numeric-input' && (
              <div className="space-y-2.5">
                <p className="text-xs font-extrabold text-[#047857]">
                  🔢 輸入整數、小數或分數（例如 12、0.75、3/4）後點檢查：
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="text"
                    data-testid="review-numeric-input"
                    disabled={Boolean(reviewChecked)}
                    value={reviewNumericInput}
                    onChange={(e) =>
                      setReviewNumericInput(e.target.value.replace(/[^\d.\-\/\s,%]/g, '').slice(0, 24))
                    }
                    placeholder="輸入數字或分數…"
                    className="flex-1 rounded-2xl border-2 border-[#4A3426] bg-white px-4 py-2.5 font-mono text-base font-extrabold"
                  />
                  {currentReviewQ.numericUnit && (
                    <span className="rounded-xl border border-[#E5DFD3] bg-[#FAF6EE] px-3 py-2 text-xs font-extrabold text-[#4A3426]">
                      {currentReviewQ.numericUnit}
                    </span>
                  )}
                  {!reviewChecked && (
                    <button
                      type="button"
                      data-testid="review-numeric-check-btn"
                      onClick={handleReviewCheckNumeric}
                      className="qv-arcade-btn rounded-2xl border-2 border-[#4A3426] bg-[#10B981] px-5 py-2 text-xs font-extrabold text-white"
                      style={{ borderBottomColor: '#047857' }}
                    >
                      檢查答案
                    </button>
                  )}
                </div>
              </div>
            )}

            {currentReviewQ.format === 'multi-select' && currentReviewQ.choices && (
              <div className="space-y-2.5">
                <p className="text-xs font-extrabold text-[#0369A1]">
                  ☑ 複選題：勾選所有正確選項後點檢查（已選 {reviewMultiSelected.length} 項）
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {currentReviewQ.choices.map((c, cIdx) => {
                    const selected = reviewMultiSelected.includes(cIdx);
                    const isRightOpt = (currentReviewQ.multiCorrectIndices ?? []).includes(cIdx);
                    const tone = reviewChecked
                      ? isRightOpt
                        ? 'border-[#10B981] bg-[#ECFDF5] text-[#065F46]'
                        : selected
                          ? 'border-[#E11D48] bg-[#FFF1F2] text-[#9F1239]'
                          : 'border-[#E5DFD3] bg-white opacity-50'
                      : selected
                        ? 'border-[#4A3426] bg-[#E0F2FE] text-[#075985]'
                        : 'border-[#E5DFD3] bg-[#FFFDF9] text-[#1C1917]';
                    return (
                      <button
                        key={c.id}
                        type="button"
                        disabled={Boolean(reviewChecked)}
                        onClick={() =>
                          setReviewMultiSelected((prev) =>
                            prev.includes(cIdx)
                              ? prev.filter((x) => x !== cIdx)
                              : [...prev, cIdx].sort((a, b) => a - b),
                          )
                        }
                        className={`qv-btn min-h-[54px] rounded-2xl border-2 px-3.5 py-2.5 text-left text-sm font-extrabold flex items-center gap-2.5 ${tone}`}
                      >
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border-2 border-[#4A3426] bg-white text-xs text-[#4A3426]">
                          {selected ? '✓' : CHOICE_LETTERS[cIdx]}
                        </span>
                        <span className="min-w-0 flex-1">{c.label}</span>
                      </button>
                    );
                  })}
                </div>
                {!reviewChecked && (
                  <button
                    type="button"
                    disabled={reviewMultiSelected.length === 0}
                    onClick={handleReviewCheckMulti}
                    className="qv-arcade-btn rounded-2xl border-2 border-[#4A3426] bg-[#0284C7] px-5 py-2 text-xs font-extrabold text-white disabled:opacity-40"
                    style={{ borderBottomColor: '#075985' }}
                  >
                    檢查複選答案
                  </button>
                )}
              </div>
            )}

            {currentReviewQ.format === 'ordering' && currentReviewQ.orderItems && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-[#6D28D9]">
                    🔢 依正確順序逐一點選（{reviewOrderSelected.length}/{currentReviewQ.orderItems.length}）
                  </p>
                  {!reviewChecked && reviewOrderSelected.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setReviewOrderSelected([])}
                      className="qv-btn rounded-xl border border-[#DDD6FE] bg-[#F5F3FF] px-3 py-1 text-xs font-extrabold text-[#6D28D9]"
                    >
                      重排
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  {currentReviewQ.orderItems.map((item, oIdx) => {
                    const rank = reviewOrderSelected.indexOf(oIdx);
                    return (
                      <button
                        key={`${currentReviewQ.id}-rord-${oIdx}`}
                        type="button"
                        disabled={Boolean(reviewChecked)}
                        onClick={() =>
                          setReviewOrderSelected((prev) =>
                            prev.includes(oIdx) ? prev.filter((x) => x !== oIdx) : [...prev, oIdx],
                          )
                        }
                        className={`qv-btn w-full min-h-[50px] rounded-2xl border-2 px-3.5 py-2.5 text-left text-sm font-extrabold flex items-center gap-2.5 ${
                          rank >= 0
                            ? 'border-[#4A3426] bg-[#F5F3FF] text-[#4C1D95]'
                            : 'border-[#E5DFD3] bg-[#FFFDF9] text-[#1C1917]'
                        }`}
                      >
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6D28D9] text-xs text-white tabular-nums">
                          {rank >= 0 ? rank + 1 : '—'}
                        </span>
                        <span className="min-w-0 flex-1">{item}</span>
                      </button>
                    );
                  })}
                </div>
                {!reviewChecked && (
                  <button
                    type="button"
                    disabled={reviewOrderSelected.length !== currentReviewQ.orderItems.length}
                    onClick={handleReviewCheckOrdering}
                    className="qv-arcade-btn rounded-2xl border-2 border-[#4A3426] bg-[#6D28D9] px-5 py-2 text-xs font-extrabold text-white disabled:opacity-40"
                    style={{ borderBottomColor: '#4C1D95' }}
                  >
                    檢查排序
                  </button>
                )}
              </div>
            )}

            {currentReviewQ.format === 'inline-typo' &&
              currentReviewQ.inlineTypoSentence &&
              currentReviewQ.inlineTypoChoices && (
                <div className="space-y-3">
                  <p className="text-xs font-extrabold text-[#BE185D]">
                    ✏️ 先點選句中的錯字，再選正確國字後點檢查：
                  </p>
                  <div className="flex flex-wrap gap-1.5 rounded-2xl border-2 border-[#FBCFE8] bg-[#FDF2F8] p-3">
                    {Array.from(currentReviewQ.inlineTypoSentence).map((ch, cIdx) => {
                      if (!/[\u4E00-\u9FFF]/.test(ch)) {
                        return (
                          <span key={`rch-${cIdx}`} className="inline-flex h-10 items-center px-0.5 font-extrabold text-[#78716C]">
                            {ch}
                          </span>
                        );
                      }
                      const selected = reviewTypoCharIdx === cIdx;
                      return (
                        <button
                          key={`rch-${cIdx}`}
                          type="button"
                          disabled={Boolean(reviewChecked)}
                          onClick={() => setReviewTypoCharIdx(cIdx)}
                          className={`qv-btn min-h-[42px] min-w-[42px] rounded-xl border-2 px-2 font-display text-base font-extrabold ${
                            selected
                              ? 'border-[#4A3426] bg-[#BE185D] text-white'
                              : 'border-[#E5DFD3] bg-white text-[#1C1917]'
                          }`}
                        >
                          {ch}
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {currentReviewQ.inlineTypoChoices.map((rep, rIdx) => (
                      <button
                        key={`rrep-${rIdx}`}
                        type="button"
                        disabled={Boolean(reviewChecked)}
                        onClick={() => setReviewTypoReplacement(rep)}
                        className={`qv-btn min-h-[48px] rounded-2xl border-2 font-display text-lg font-extrabold ${
                          reviewTypoReplacement === rep
                            ? 'border-[#4A3426] bg-[#ECFDF5] text-[#047857]'
                            : 'border-[#E5DFD3] bg-white text-[#1C1917]'
                        }`}
                      >
                        {rep}
                      </button>
                    ))}
                  </div>
                  {!reviewChecked && (
                    <button
                      type="button"
                      disabled={reviewTypoCharIdx === undefined || !reviewTypoReplacement}
                      onClick={handleReviewCheckTypo}
                      className="qv-arcade-btn rounded-2xl border-2 border-[#4A3426] bg-[#BE185D] px-5 py-2 text-xs font-extrabold text-white disabled:opacity-40"
                      style={{ borderBottomColor: '#831843' }}
                    >
                      檢查改錯字
                    </button>
                  )}
                </div>
              )}

            {reviewChecked && (
              <div
                className={`rounded-2xl border-2 p-4 space-y-2 ${
                  reviewChecked.isRight
                    ? 'border-[#34D399] bg-[#ECFDF5] text-[#065F46]'
                    : 'border-[#FDA4AF] bg-[#FFF1F2] text-[#9F1239]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-extrabold">
                    {reviewChecked.isRight
                      ? '✅ 答對了！觀念越來越穩！'
                      : '🌱 沒關係，看懂解析後這題會排在後面再練一次！'}
                  </span>
                  <button
                    type="button"
                    data-testid="review-next-btn"
                    onClick={handleReviewAdvance}
                    className="qv-arcade-btn rounded-xl border-2 border-[#4A3426] bg-[#4A3426] px-4 py-1.5 text-xs font-extrabold text-white"
                    style={{ borderBottomColor: '#291D15' }}
                  >
                    {reviewQueue.length === 1 && reviewChecked.isRight ? '完成複習卷 🎉' : '下一題 →'}
                  </button>
                </div>
                <p className="text-xs font-semibold leading-relaxed">
                  解析：{currentReviewQ.explanation}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── STAGE 3B: REVIEW SUMMARY ───────────────────────────────────────── */}
      {stage === 'review-summary' && reviewSummary && (
        <div
          data-testid="weekly-exam-review-summary"
          className="qv-surface rounded-3xl border-2 border-[#4A3426] bg-white p-6 text-center space-y-4"
        >
          <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-3xl border-2 border-[#4A3426] bg-[#ECFDF5] text-[#047857]">
            <HeartPulse className="h-8 w-8" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#4A3426]">
            考前複習卷全部過關！
          </h1>
          <p className="text-sm font-semibold text-[#6B5B4D]">
            共複習 {reviewSummary.total} 題（首次答對率 {reviewSummary.accuracyPct}%，修復 {reviewSummary.healedCount} 項記憶）。接下來正式考卷會避開剛做過的題目，給你全新變題！
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {retakeInfo.allowed && (
              <button
                type="button"
                data-testid="launch-official-after-review-btn"
                onClick={startOfficialExamMode}
                className="qv-arcade-btn inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-[#4A3426] bg-[#4F46E5] px-5 py-2.5 text-sm font-extrabold text-white"
                style={{ borderBottomColor: '#312E81' }}
              >
                <ShieldCheck className="h-4 w-4" />
                <span>立刻挑戰每週把關考卷！</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setStage('lobby')}
              className="qv-btn rounded-2xl border border-[#E5DFD3] bg-[#FAF6EE] px-4 py-2.5 text-sm font-extrabold text-[#4A3426]"
            >
              回到考卷大廳
            </button>
          </div>
        </div>
      )}

      {/* ── STAGE 4: OFFICIAL EXAM SUMMARY & DIAGNOSIS ─────────────────────── */}
      {stage === 'official-summary' && officialResult && (
        <motion.div
          data-testid="weekly-exam-official-summary"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.25 }}
          className="space-y-5"
        >
          {/* Score Hero Card */}
          <section className="qv-surface rounded-3xl border-2 border-[#4A3426] bg-gradient-to-br from-[#FFFDF9] via-white to-[#FEF3C7]/40 p-6 text-center space-y-4">
            <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-3xl border-2 border-[#4A3426] bg-[#FEF3C7] text-[#B45309]">
              {officialResult.settled.attempt.crown ? (
                <Crown className="h-8 w-8" />
              ) : officialResult.settled.attempt.passed ? (
                <Award className="h-8 w-8 text-[#047857]" />
              ) : (
                <Sparkles className="h-8 w-8 text-[#4F46E5]" />
              )}
            </div>

            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#4A3426]">
                {officialResult.settled.attempt.crown
                  ? '👑 太驚人了！奪得本週特優皇冠！'
                  : officialResult.settled.attempt.passed
                    ? '🏆 恭喜過關！獲得本週黃金把關印章！'
                    : '💪 差一點點就達標了，你已經超棒！'}
              </h1>
              <p className="text-sm font-bold text-[#6B5B4D] mt-1">
                得分 <span className="text-xl font-extrabold text-[#4F46E5]">{officialResult.settled.attempt.scorePct}%</span>（
                {officialResult.settled.attempt.correctCount} / {officialResult.settled.attempt.totalCount} 題）
                · 達標標準 {officialResult.paper.config.passThresholdPct}%
                · 用時 {formatCountdown(officialResult.settled.attempt.elapsedSec)}
                {officialResult.settled.attempt.timedOut ? '（時間到自動交卷）' : ''}
              </p>
            </div>

            {/* Reward Pills */}
            {(officialResult.settled.tokensAwarded > 0 ||
              officialResult.settled.starDustAwarded > 0) && (
              <div
                data-testid="exam-reward-banner"
                className="inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-[#F59E0B] bg-[#FFFBEB] px-4 py-2 text-xs font-extrabold text-[#92400E]"
              >
                {officialResult.settled.tokensAwarded > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Coins className="h-4 w-4 text-[#D97706]" />+
                    {officialResult.settled.tokensAwarded} 代幣
                  </span>
                )}
                {officialResult.settled.starDustAwarded > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="h-4 w-4 text-[#7C3AED]" />+
                    {officialResult.settled.starDustAwarded} 星塵
                  </span>
                )}
                <span>（每週把關獎勵限領一次）</span>
              </div>
            )}

            {officialResult.settled.attempt.passed &&
              officialResult.settled.tokensAwarded === 0 &&
              officialResult.settled.starDustAwarded === 0 && (
                <p className="text-xs font-bold text-[#047857]">
                  ✅ 本週的把關過關獎勵先前已經領取過囉！這次重考成功刷新了你的實力紀錄！
                </p>
              )}

            {/* Auto-graduated blind-spot badges */}
            {(officialResult.settled.clearedSoloCheckIds.length > 0 ||
              officialResult.settled.verifiedSpellingWords.length > 0) && (
              <div className="flex flex-wrap justify-center gap-2 text-xs font-extrabold">
                {officialResult.settled.clearedSoloCheckIds.length > 0 && (
                  <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-[#047857]">
                    🎓 獨立答對，自動畢業 {officialResult.settled.clearedSoloCheckIds.length} 項陪練待複驗！
                  </span>
                )}
                {officialResult.settled.verifiedSpellingWords.length > 0 && (
                  <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1 text-[#92400E]">
                    🐝 拼字實戰認證通過 {officialResult.settled.verifiedSpellingWords.length} 詞！
                  </span>
                )}
              </div>
            )}

            {/* Subject Breakdown Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-left">
              {Object.entries(officialResult.settled.attempt.subjectBreakdown).map(
                ([tag, sc]) => {
                  if (!sc || sc.total <= 0) return null;
                  const m = EXAM_SUBJECT_META[tag as keyof typeof EXAM_SUBJECT_META];
                  const pct = Math.round((sc.correct / sc.total) * 100);
                  return (
                    <div
                      key={tag}
                      className="rounded-2xl border p-2.5 text-xs"
                      style={{
                        backgroundColor: m.bgHex,
                        borderColor: m.borderHex,
                      }}
                    >
                      <p className="font-extrabold" style={{ color: m.accentHex }}>
                        {m.emoji} {m.shortZh}
                      </p>
                      <p className="font-display text-base font-extrabold text-[#1C1917] tabular-nums">
                        {sc.correct}/{sc.total}（{pct}%）
                      </p>
                    </div>
                  );
                },
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap justify-center gap-2.5 pt-2">
              {!officialResult.settled.attempt.passed && (
                <button
                  type="button"
                  data-testid="post-exam-remedial-btn"
                  onClick={() => startReviewMode(1)}
                  className="qv-arcade-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#4A3426] bg-[#E11D48] px-4 py-2 text-xs font-extrabold text-white"
                  style={{ borderBottomColor: '#9F1239' }}
                >
                  <HeartPulse className="h-4 w-4" />
                  <span>針對錯題生成補救複習卷</span>
                </button>
              )}
              {retakeInfo.allowed && (
                <button
                  type="button"
                  data-testid="post-exam-retake-btn"
                  onClick={startOfficialExamMode}
                  className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#4A3426] bg-[#EFF6FF] px-4 py-2 text-xs font-extrabold text-[#1D4ED8]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>換全新題目重考（剩 {retakeInfo.remainingToday} 次）</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setPrintAllowAnswerKey(true);
                  setPrintPaper(officialResult.paper);
                }}
                className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border border-[#E5DFD3] bg-white px-4 py-2 text-xs font-extrabold text-[#4A3426]"
              >
                <FileText className="h-4 w-4" />
                <span>列印本次考卷與解答</span>
              </button>
              <button
                type="button"
                onClick={onGoToMarket}
                className="qv-arcade-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#4A3426] bg-[#F59E0B] px-4 py-2 text-xs font-extrabold text-[#4A3426]"
                style={{ borderBottomColor: '#B45309' }}
              >
                <Sparkles className="h-4 w-4" />
                <span>去盲盒市集</span>
              </button>
            </div>
          </section>

          {/* OneStudy+ Tier-3 Oral Rubric Parent Grading Card (PIN-Protected) */}
          {officialResult.paper.questions.some((q) => q.format === 'oral-rubric') && (
            <section
              data-testid="parent-oral-grading-card"
              className="qv-surface rounded-3xl border-2 border-[#0F766E] bg-[#F0FDFA] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-extrabold text-[#0F766E]">
                    🎤 OneStudy+ 小老師口述題 · 家長一鍵評分區
                  </h3>
                  <p className="text-xs font-semibold text-[#115E59]">
                    {oralGradingUnlocked
                      ? '聽完孩子的講解後點選評等，將即時併入本次考卷總分（若因此跨過達標線會自動補發每週獎勵！）。'
                      : '🔒 此區需由爸媽解鎖後評分，避免孩子自行幫口述題打分數。'}
                  </p>
                </div>
                {oralGradingUnlocked && (
                  <button
                    type="button"
                    data-testid="save-oral-grades-btn"
                    onClick={handleSaveOralGrades}
                    className="qv-arcade-btn min-h-[44px] rounded-xl border-2 border-[#4A3426] bg-[#0F766E] px-4 py-2 text-xs font-extrabold text-white"
                    style={{ borderBottomColor: '#134E4A' }}
                  >
                    合併評分並重算分數
                  </button>
                )}
              </div>

              {!oralGradingUnlocked ? (
                <div
                  data-testid="oral-grading-pin-gate"
                  className="rounded-2xl border border-[#99F6E4] bg-white p-4 space-y-2.5"
                >
                  <p className="text-xs font-extrabold text-[#0F766E]">
                    {hasSavedParentPin
                      ? '請爸媽輸入 4 位數家長 PIN 碼解鎖口述評分：'
                      : `尚未設定 PIN 碼，請爸媽輸入算式答案解鎖：${oralMathChallenge.prompt}`}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type={hasSavedParentPin ? 'password' : 'text'}
                      inputMode="numeric"
                      maxLength={hasSavedParentPin ? 4 : 6}
                      value={oralGateInput}
                      data-testid="oral-grade-pin-input"
                      aria-label={hasSavedParentPin ? '家長 4 位數 PIN 碼' : '家長驗證題答案'}
                      placeholder={hasSavedParentPin ? '4 位數 PIN' : '輸入整數答案'}
                      onChange={(e) => {
                        const next = hasSavedParentPin
                          ? e.target.value.replace(/\D/g, '').slice(0, 4)
                          : e.target.value.replace(/[^\d-]/g, '').slice(0, 6);
                        setOralGateInput(next);
                        setOralGateError(null);
                      }}
                      className="w-40 rounded-xl border-2 border-[#4A3426] bg-[#FAF7F2] px-3 py-2 text-center text-base font-extrabold text-[#1C1917] tabular-nums"
                    />
                    <button
                      type="button"
                      data-testid="oral-grade-unlock-btn"
                      onClick={() => {
                        if (hasSavedParentPin) {
                          if (verifyParentPin(oralGateInput, player.parentPinHash)) {
                            setOralGradingUnlocked(true);
                            setOralGateInput('');
                            setOralGateError(null);
                          } else {
                            setOralGateError('PIN 碼不正確，請再試一次。');
                            setOralGateInput('');
                          }
                        } else {
                          const val = Number.parseInt(oralGateInput.trim(), 10);
                          if (Number.isFinite(val) && val === oralMathChallenge.answer) {
                            setOralGradingUnlocked(true);
                            setOralGateInput('');
                            setOralGateError(null);
                          } else {
                            setOralGateError('答案不正確，已換一題新算式！');
                            setOralMathChallenge(createParentGateChallenge());
                            setOralGateInput('');
                          }
                        }
                      }}
                      className="qv-btn min-h-[44px] rounded-xl border-2 border-[#4A3426] bg-[#0F766E] px-4 py-2 text-xs font-extrabold text-white"
                    >
                      解鎖家長評分
                    </button>
                  </div>
                  {oralGateError && (
                    <p className="text-xs font-extrabold text-[#DC2626]">{oralGateError}</p>
                  )}
                </div>
              ) : (
                <>
                  {oralSavedNotice && (
                    <div className="rounded-xl border border-[#34D399] bg-white px-3 py-2 text-xs font-extrabold text-[#047857]">
                      {oralSavedNotice}
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {officialResult.paper.questions
                      .filter((q) => q.format === 'oral-rubric')
                      .map((q) => (
                        <div
                          key={q.id}
                          className="rounded-2xl border border-[#99F6E4] bg-white p-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-extrabold text-[#0F766E]">
                              《{q.oralGuide?.lessonTitle ?? q.sourceBadgeZh}》
                            </p>
                            <p className="text-xs font-semibold text-[#57534E]">{q.prompt}</p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {(
                              [
                                { val: 'pass', label: '⭕ 會了 (100%)' },
                                { val: 'partial', label: '🔺 部分 (50%)' },
                                { val: 'miss', label: '❌ 待複習 (0%)' },
                              ] as const
                            ).map((opt) => (
                              <button
                                key={opt.val}
                                type="button"
                                onClick={() =>
                                  setOralDraftGrades((prev) => ({ ...prev, [q.id]: opt.val }))
                                }
                                className={`qv-btn min-h-[40px] rounded-xl border px-2.5 py-1.5 text-xs font-extrabold ${
                                  oralDraftGrades[q.id] === opt.val
                                    ? 'border-[#0F766E] bg-[#0F766E] text-white'
                                    : 'border-[#E5DFD3] bg-[#FAF8F4] text-[#4A3426]'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                  </div>
                </>
              )}
            </section>
          )}

          {/* Detailed Question-by-Question Review */}
          <section className="qv-surface rounded-3xl border border-[#E5DFD3] bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-extrabold text-[#4A3426]">
                🔍 考後逐題詳解診斷
              </h3>
              <div className="inline-flex rounded-xl border border-[#E5DFD3] bg-[#FAF6EE] p-0.5">
                <button
                  type="button"
                  onClick={() => setDiagFilter('missed')}
                  className={`qv-btn rounded-lg px-3 py-1 text-xs font-extrabold ${
                    diagFilter === 'missed' ? 'bg-[#4A3426] text-white' : 'text-[#57534E]'
                  }`}
                >
                  只看錯題
                </button>
                <button
                  type="button"
                  onClick={() => setDiagFilter('all')}
                  className={`qv-btn rounded-lg px-3 py-1 text-xs font-extrabold ${
                    diagFilter === 'all' ? 'bg-[#4A3426] text-white' : 'text-[#57534E]'
                  }`}
                >
                  全部題目（{officialResult.outcomes.length}）
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {officialResult.outcomes
                .map((out, idx) => ({ out, idx }))
                .filter(({ out }) =>
                  diagFilter === 'all'
                    ? true
                    : !out.correct && out.question.format !== 'oral-rubric',
                )
                .map(({ out, idx }) => {
                  const q = out.question;
                  const rightLabel = formatExamCorrectAnswerLabel(q, false);
                  return (
                    <div
                      key={q.id}
                      className={`rounded-2xl border p-3.5 text-xs space-y-1.5 ${
                        out.correct
                          ? 'border-[#A7F3D0] bg-[#ECFDF5]/40'
                          : 'border-[#FECDD3] bg-[#FFF1F2]/50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2 font-extrabold">
                        {out.correct ? (
                          <CheckCircle2 className="h-4 w-4 text-[#047857]" />
                        ) : (
                          <XCircle className="h-4 w-4 text-[#BE123C]" />
                        )}
                        <span className="text-[#4A3426]">
                          第 {idx + 1} 題 · {q.sourceBadgeZh}
                        </span>
                      </div>
                      <p className="font-bold text-[#1C1917]">{q.prompt}</p>
                      <p className="font-extrabold text-[#047857]">正確答案：{rightLabel}</p>
                      <p className="font-medium text-[#57534E]">解析：{q.explanation}</p>
                    </div>
                  );
                })}
              {diagFilter === 'missed' &&
                officialResult.outcomes.every(
                  (o) => o.correct || o.question.format === 'oral-rubric',
                ) && (
                  <p className="text-center py-4 text-xs font-extrabold text-[#047857]">
                    🎉 全部自動計分題 100% 全對，沒有任何錯題！
                  </p>
                )}
            </div>
          </section>
        </motion.div>
      )}

      {/* Printable Exam Modal */}
      {printPaper && (
        <PrintableExamModal
          paper={printPaper}
          displayName={player.displayName}
          initialShowZhuyin={showZhuyin}
          allowAnswerKey={printAllowAnswerKey}
          onClose={() => setPrintPaper(null)}
        />
      )}

      {/* AI Prompt & JSON Importer Modal */}
      <ExamAiImportModal
        open={aiModalOpen}
        displayName={player.displayName}
        weekKey={weekKey}
        blindSpotLessons={coveragePreview.blindSpotLessons}
        existingCustomQuestions={player.customExamQuestions ?? []}
        defaultTier={player.activeTier}
        onImportQuestions={onImportCustomQuestions}
        onDeleteQuestion={onDeleteCustomQuestion}
        onClose={() => setAiModalOpen(false)}
      />
    </div>
  );
};
