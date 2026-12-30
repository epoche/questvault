import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  Compass,
  FlaskConical,
  Lightbulb,
  Map as MapIcon,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { audioService } from '../../core/audio';
import {
  EXPLORE_DAILY_REPLAY_CAP,
  EXPLORE_FIRST_CLEAR_TOKENS,
  EXPLORE_REPLAY_TOKENS,
  getTodayExploreTokensEarned,
} from '../../core/economy';
import type { DifficultyTier, PlayerState } from '../../core/types';
import {
  EXPLORE_GRADE_META,
  getScienceLabKindForUnit,
  getSocialInteractiveForUnit,
  isSocialExploreVisual,
  SCIENCE_MINI_LAB_TABS,
  type ExploreDomain,
  type ExploreQuestion,
  type ExploreUnit,
  type ExploreVisualSpec,
  type ScienceMiniLabKind,
} from '../../subjects/explore/exploreTypes';
import { SCIENCE_EXPLORE_UNITS } from '../../subjects/explore/scienceUnits';
import { SOCIAL_EXPLORE_UNITS } from '../../subjects/explore/socialUnits';
import { CollectibleArt } from '../artwork/CollectibleArt';
import { ExploreScienceSvg } from '../artwork/ExploreScienceSvg';
import { ExploreSocialSvg } from '../artwork/ExploreSocialSvg';
import { GuidedModeToggle } from '../components/GuidedModeToggle';
import { RubySentence } from '../components/RubySentence';
import { useGuidedTelemetry } from '../hooks/useGuidedTelemetry';

const InteractiveTaiwanMapSvg = lazy(() =>
  import('../artwork/InteractiveTaiwanMapSvg').then((m) => ({
    default: m.InteractiveTaiwanMapSvg,
  })),
);
const InteractiveTaiwanTimelineSvg = lazy(() =>
  import('../artwork/InteractiveTaiwanMapSvg').then((m) => ({
    default: m.InteractiveTaiwanTimelineSvg,
  })),
);
const InteractiveScienceLabSvg = lazy(() =>
  import('../artwork/InteractiveScienceLabSvg').then((m) => ({
    default: m.InteractiveScienceLabSvg,
  })),
);

const ALL_EXPLORE_UNITS: ExploreUnit[] = [...SCIENCE_EXPLORE_UNITS, ...SOCIAL_EXPLORE_UNITS];

export interface ExploreQuestionOutcome {
  questionId: string;
  conceptKey: string;
  correct: boolean;
}

export interface ExploreUnitCompletionPayload {
  unitId: string;
  unitTitle: string;
  domain: ExploreDomain;
  tier: DifficultyTier;
  firstTryCorrect: number;
  totalQuestions: number;
  outcomes: ExploreQuestionOutcome[];
  assisted?: boolean;
  durationSec?: number;
  zhuyinOn?: boolean;
}

export interface ExploreUnitRewardResult {
  tokensAwarded: number;
  isFirstClear: boolean;
  remainingDailyReplayCap: number;
}

interface ExploreLabViewProps {
  player: PlayerState;
  todayKey: string;
  showZhuyin: boolean;
  initialTier?: DifficultyTier;
  initialDomain?: ExploreDomain;
  initialUnitId?: string;
  onToggleZhuyin: () => void;
  onCompleteUnit: (payload: ExploreUnitCompletionPayload) => ExploreUnitRewardResult;
  onExit: () => void;
  onGoToMarket?: () => void;
  onActiveRunChange?: (active: boolean) => void;
}

const CHOICE_PALETTE = [
  { bg: 'bg-[#2563EB] hover:bg-[#1D4ED8]', border: 'border-[#1E40AF]', badge: 'A' },
  { bg: 'bg-[#D97706] hover:bg-[#B45309]', border: 'border-[#92400E]', badge: 'B' },
  { bg: 'bg-[#059669] hover:bg-[#047857]', border: 'border-[#065F46]', badge: 'C' },
  { bg: 'bg-[#DB2777] hover:bg-[#BE185D]', border: 'border-[#9D174D]', badge: 'D' },
] as const;

const TIERS: DifficultyTier[] = [1, 2, 3, 4, 5];

/** Deterministic Fisher-Yates shuffle keyed by string seed so choices aren't always option A. */
function shuffleChoiceIndices(seedStr: string): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const arr = [0, 1, 2, 3];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    hash = Math.imul(hash ^ (hash >>> 15), 2246822519);
    const j = (hash >>> 0) % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

const ExploreVisualRenderer: React.FC<{
  spec?: ExploreVisualSpec;
  revealed: boolean;
}> = ({ spec, revealed }) => {
  if (!spec) return null;
  if (isSocialExploreVisual(spec)) {
    return <ExploreSocialSvg spec={spec} revealed={revealed} />;
  }
  return <ExploreScienceSvg spec={spec} revealed={revealed} />;
};

type RunnerStage = 'cards' | 'sprint' | 'detective' | 'summary';

export const ExploreLabView: React.FC<ExploreLabViewProps> = ({
  player,
  todayKey,
  showZhuyin,
  initialTier = 3,
  initialDomain = 'science',
  initialUnitId,
  onToggleZhuyin,
  onCompleteUnit,
  onExit,
  onGoToMarket,
  onActiveRunChange,
}) => {
  const { assisted, assistedRef, toggleAssisted, resetTelemetry, getDurationSec } =
    useGuidedTelemetry();
  const initialUnit = useMemo(
    () => (initialUnitId ? ALL_EXPLORE_UNITS.find((u) => u.id === initialUnitId) ?? null : null),
    [initialUnitId],
  );
  const [domain, setDomain] = useState<ExploreDomain>(initialUnit?.domain ?? initialDomain);
  const [tier, setTier] = useState<DifficultyTier>(initialUnit?.tier ?? initialTier);
  const [activeUnit, setActiveUnit] = useState<ExploreUnit | null>(initialUnit);
  const [sandboxOpen, setSandboxOpen] = useState(false);
  const [activeScienceLab, setActiveScienceLab] = useState<ScienceMiniLabKind>('acid-base');
  const [activeSocialTool, setActiveSocialTool] = useState<'map' | 'timeline'>('map');
  const [stage0LabOpen, setStage0LabOpen] = useState(false);

  // Runner state
  const [stage, setStage] = useState<RunnerStage>('cards');
  const [cardIdx, setCardIdx] = useState(0);
  const [sprintQueue, setSprintQueue] = useState<ExploreQuestion[]>(() =>
    initialUnit ? initialUnit.questions.filter((q) => q.stage === 'sprint') : [],
  );
  const [sprintMasteredIds, setSprintMasteredIds] = useState<string[]>([]);
  const [detectiveIdx, setDetectiveIdx] = useState(0);
  const [selectedOrigIdx, setSelectedOrigIdx] = useState<number | null>(null);
  const [isCurrentCorrect, setIsCurrentCorrect] = useState<boolean | null>(null);
  const [firstTryMap, setFirstTryMap] = useState<Record<string, ExploreQuestionOutcome>>({});
  const [rewardResult, setRewardResult] = useState<ExploreUnitRewardResult | null>(null);
  const [attemptNonce, setAttemptNonce] = useState(0);

  // Synchronous re-entry locks (prevent same-tick double-click on choice buttons, Next button, or completion)
  const answeringRef = useRef(false);
  const advancingRef = useRef(false);
  const completedRef = useRef(false);

  // Release answer/advance locks only after React commits transition to the next unanswered question
  useEffect(() => {
    if (selectedOrigIdx === null) {
      answeringRef.current = false;
      advancingRef.current = false;
    }
  }, [selectedOrigIdx, stage, detectiveIdx, sprintQueue]);

  const onActiveRunChangeRef = useRef(onActiveRunChange);
  onActiveRunChangeRef.current = onActiveRunChange;

  // Notify parent when an active explore quiz run is in progress (lobby & summary stay unguarded)
  useEffect(() => {
    onActiveRunChangeRef.current?.(Boolean(activeUnit && stage !== 'summary'));
  }, [activeUnit, stage]);

  // Stop speech whenever leaving or unmounting
  useEffect(() => {
    return () => {
      audioService.stopSpeech();
      onActiveRunChangeRef.current?.(false);
    };
  }, []);

  const completedSet = useMemo(
    () => new Set(player.completedExploreUnitIds ?? []),
    [player.completedExploreUnitIds],
  );
  const replayEarnedToday = getTodayExploreTokensEarned(player, todayKey);

  const activeUnitsInTier = useMemo(
    () =>
      (domain === 'science' ? SCIENCE_EXPLORE_UNITS : SOCIAL_EXPLORE_UNITS).filter(
        (u) => u.tier === tier,
      ),
    [domain, tier],
  );
  const totalCompletedCount = useMemo(
    () => ALL_EXPLORE_UNITS.filter((u) => completedSet.has(u.id)).length,
    [completedSet],
  );

  const speakZh = (text: string) => {
    try {
      audioService.speak(text, 'zh-TW');
    } catch {
      // Safe fallback in restricted sandbox
    }
  };

  const handleExitLab = () => {
    audioService.stopSpeech();
    onExit();
  };

  const handleBackToLobby = () => {
    audioService.stopSpeech();
    answeringRef.current = false;
    advancingRef.current = false;
    completedRef.current = false;
    setActiveUnit(null);
    setStage('cards');
    setCardIdx(0);
    setStage0LabOpen(false);
    setSelectedOrigIdx(null);
    setIsCurrentCorrect(null);
    setRewardResult(null);
  };

  const startUnit = (unit: ExploreUnit) => {
    audioService.stopSpeech();
    resetTelemetry();
    answeringRef.current = false;
    advancingRef.current = false;
    completedRef.current = false;
    const sprintQs = unit.questions.filter((q) => q.stage === 'sprint');
    setActiveUnit(unit);
    setStage('cards');
    setCardIdx(0);
    setStage0LabOpen(false);
    setSprintQueue(sprintQs);
    setSprintMasteredIds([]);
    setDetectiveIdx(0);
    setSelectedOrigIdx(null);
    setIsCurrentCorrect(null);
    setFirstTryMap({});
    setRewardResult(null);
    setAttemptNonce((n) => n + 1);
  };

  const detectiveQuestions = useMemo(
    () => (activeUnit ? activeUnit.questions.filter((q) => q.stage === 'detective') : []),
    [activeUnit],
  );

  const currentQuestion: ExploreQuestion | null = useMemo(() => {
    if (!activeUnit) return null;
    if (stage === 'sprint') return sprintQueue[0] ?? null;
    if (stage === 'detective') return detectiveQuestions[detectiveIdx] ?? null;
    return null;
  }, [activeUnit, stage, sprintQueue, detectiveQuestions, detectiveIdx]);

  const shuffledOrder = useMemo(() => {
    if (!activeUnit || !currentQuestion) return [0, 1, 2, 3];
    return shuffleChoiceIndices(`${activeUnit.id}:${currentQuestion.id}:${attemptNonce}`);
  }, [activeUnit, currentQuestion, attemptNonce]);

  const handleSelectChoice = (origIdx: number) => {
    if (!currentQuestion || answeringRef.current || selectedOrigIdx !== null) return;
    answeringRef.current = true;
    audioService.stopSpeech();

    const isRight = origIdx === currentQuestion.correctIndex;
    setSelectedOrigIdx(origIdx);
    setIsCurrentCorrect(isRight);

    if (isRight) {
      audioService.playCorrect(1);
    } else {
      audioService.playNudge();
    }

    setFirstTryMap((prev) => {
      if (prev[currentQuestion.id]) return prev;
      return {
        ...prev,
        [currentQuestion.id]: {
          questionId: currentQuestion.id,
          conceptKey: currentQuestion.conceptKey,
          correct: isRight,
        },
      };
    });
  };

  const finishUnit = (finalFirstTryMap: Record<string, ExploreQuestionOutcome>) => {
    if (!activeUnit || completedRef.current) return;
    completedRef.current = true;
    audioService.stopSpeech();

    const outcomes = activeUnit.questions.map(
      (q) =>
        finalFirstTryMap[q.id] ?? {
          questionId: q.id,
          conceptKey: q.conceptKey,
          correct: false,
        },
    );
    const firstTryCorrect = outcomes.filter((o) => o.correct).length;

    const reward = onCompleteUnit({
      unitId: activeUnit.id,
      unitTitle: activeUnit.title,
      domain: activeUnit.domain,
      tier: activeUnit.tier,
      firstTryCorrect,
      totalQuestions: activeUnit.questions.length,
      outcomes,
      assisted: assistedRef.current || undefined,
      durationSec: getDurationSec(),
      zhuyinOn: showZhuyin,
    });
    setRewardResult(reward);
    setStage('summary');
    audioService.playChest();
  };

  const handleNextQuestion = () => {
    if (!activeUnit || !currentQuestion || selectedOrigIdx === null || advancingRef.current) return;
    advancingRef.current = true;
    audioService.stopSpeech();
    const wasCorrect = isCurrentCorrect === true;

    setSelectedOrigIdx(null);
    setIsCurrentCorrect(null);

    if (stage === 'sprint') {
      const [head, ...rest] = sprintQueue;
      if (wasCorrect) {
        const nextMastered = sprintMasteredIds.includes(head.id)
          ? sprintMasteredIds
          : [...sprintMasteredIds, head.id];
        setSprintMasteredIds(nextMastered);
        if (rest.length === 0) {
          setStage('detective');
          setDetectiveIdx(0);
        } else {
          setSprintQueue(rest);
        }
      } else {
        // Mastery Queue: missed question returns to end of sprint queue
        setSprintQueue([...rest, head]);
      }
      return;
    }

    if (stage === 'detective') {
      if (detectiveIdx + 1 < detectiveQuestions.length) {
        setDetectiveIdx(detectiveIdx + 1);
      } else {
        finishUnit(firstTryMap);
      }
    }
  };

  // ======================== LOBBY VIEW ========================
  if (!activeUnit) {
    const gradeMeta = EXPLORE_GRADE_META[tier];
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleExitLab}
            className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#E7E2D8] bg-white px-3.5 py-2 font-display text-sm font-extrabold text-[#44403C] hover:border-[#1C1917]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>返回首頁</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleZhuyin}
              aria-pressed={showZhuyin}
              className={`qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 px-3.5 py-1.5 font-display text-xs sm:text-sm font-extrabold transition-colors ${
                showZhuyin
                  ? 'border-[#D97706] bg-[#FEF3C7] text-[#92400E]'
                  : 'border-[#E7E2D8] bg-white text-[#57534E] hover:border-[#D97706]'
              }`}
            >
              <span>注音：{showZhuyin ? '開' : '關'}</span>
            </button>
          </div>
        </div>

        {/* Hero Header (strictly single <h1>) */}
        <section className="rounded-3xl border-2 border-[#C7D2FE] bg-gradient-to-br from-[#EEF2FF] via-white to-[#ECFDF5] p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E0E7FF] px-3 py-1 text-xs font-extrabold text-[#3730A3]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>台灣 108 課綱・雙語探索館</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-[#1C1917]">
                自然＆台灣社會探索館
              </h1>
              <p className="text-sm font-semibold text-[#57534E]">
                圖解小百科 → 視覺快答 → 生活偵探挑戰，搭配國語點讀與英文關鍵名詞！
              </p>
            </div>

            <div className="rounded-2xl border-2 border-[#E7E2D8] bg-white/90 px-4 py-2.5 text-right">
              <p className="text-[11px] font-extrabold text-[#78716C]">雙館探索進度</p>
              <p className="font-display text-xl font-black text-[#059669] tabular-nums">
                {totalCompletedCount} / {ALL_EXPLORE_UNITS.length}
              </p>
              <p className="text-[11px] font-bold text-[#78716C] tabular-nums">
                今日重玩獎勵 {replayEarnedToday}/{EXPLORE_DAILY_REPLAY_CAP}
              </p>
            </div>
          </div>

          {/* Domain Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                audioService.stopSpeech();
                setDomain('science');
              }}
              className={`qv-btn inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 px-4 py-2 font-display text-sm font-extrabold transition-colors ${
                domain === 'science'
                  ? 'border-[#059669] bg-[#059669] text-white shadow-sm'
                  : 'border-[#E7E2D8] bg-white text-[#44403C] hover:border-[#059669]'
              }`}
            >
              <FlaskConical className="h-4 w-4" />
              <span>自然科學實驗室 ({SCIENCE_EXPLORE_UNITS.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioService.stopSpeech();
                setDomain('social');
              }}
              className={`qv-btn inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 px-4 py-2 font-display text-sm font-extrabold transition-colors ${
                domain === 'social'
                  ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-sm'
                  : 'border-[#E7E2D8] bg-white text-[#44403C] hover:border-[#2563EB]'
              }`}
            >
              <Compass className="h-4 w-4" />
              <span>台灣社會探索館 ({SOCIAL_EXPLORE_UNITS.length})</span>
            </button>

            <button
              type="button"
              data-testid="explore-interactive-sandbox-toggle"
              aria-expanded={sandboxOpen}
              onClick={() => {
                audioService.stopSpeech();
                setSandboxOpen((v) => !v);
              }}
              className={`qv-btn sm:ml-auto inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 px-4 py-2 font-display text-sm font-extrabold transition-colors ${
                sandboxOpen
                  ? 'border-[#4A3426] bg-[#FEF3C7] text-[#92400E]'
                  : 'border-[#4A3426] bg-white text-[#4A3426] hover:bg-[#FFFBEB]'
              }`}
            >
              {domain === 'science' ? (
                <FlaskConical className="h-4 w-4 text-[#059669]" />
              ) : (
                <MapIcon className="h-4 w-4 text-[#2563EB]" />
              )}
              <span>
                {sandboxOpen
                  ? '收合互動實驗台'
                  : domain === 'science'
                    ? '🔬 6 大互動科學實驗台'
                    : '🗺️ 互動台灣地圖＆時光軸'}
              </span>
            </button>
          </div>
        </section>

        {/* Wave E4: Interactive Science Mini-Labs / Taiwan Map & History Timeline Sandbox */}
        {sandboxOpen && (
          <section
            data-testid="explore-interactive-sandbox"
            className="space-y-3"
          >
            {domain === 'science' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {SCIENCE_MINI_LAB_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      data-testid={`sandbox-science-tab-${tab.id}`}
                      aria-pressed={activeScienceLab === tab.id}
                      onClick={() => {
                        audioService.stopSpeech();
                        setActiveScienceLab(tab.id);
                      }}
                      className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
                        activeScienceLab === tab.id
                          ? 'border-[#059669] bg-[#059669] text-white'
                          : 'border-[#E7E2D8] bg-white text-[#44403C]'
                      }`}
                    >
                      <span>{tab.emoji}</span>
                      <span>{tab.label}</span>
                    </button>
                  ))}
                </div>
                <Suspense
                  fallback={
                    <div className="rounded-3xl border-2 border-[#E7E2D8] bg-white p-6 text-center text-sm font-bold text-[#78716C]">
                      正在準備互動實驗台……
                    </div>
                  }
                >
                  <InteractiveScienceLabSvg kind={activeScienceLab} onSpeakZh={speakZh} />
                </Suspense>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-testid="sandbox-social-tab-map"
                    aria-pressed={activeSocialTool === 'map'}
                    onClick={() => {
                      audioService.stopSpeech();
                      setActiveSocialTool('map');
                    }}
                    className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3.5 py-1.5 text-xs sm:text-sm font-extrabold ${
                      activeSocialTool === 'map'
                        ? 'border-[#2563EB] bg-[#2563EB] text-white'
                        : 'border-[#E7E2D8] bg-white text-[#44403C]'
                    }`}
                  >
                    <span>🗺️ 互動台灣地圖＆山川古蹟</span>
                  </button>
                  <button
                    type="button"
                    data-testid="sandbox-social-tab-timeline"
                    aria-pressed={activeSocialTool === 'timeline'}
                    onClick={() => {
                      audioService.stopSpeech();
                      setActiveSocialTool('timeline');
                    }}
                    className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3.5 py-1.5 text-xs sm:text-sm font-extrabold ${
                      activeSocialTool === 'timeline'
                        ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                        : 'border-[#E7E2D8] bg-white text-[#44403C]'
                    }`}
                  >
                    <span>⏳ 台灣歷史時光軸排序挑戰</span>
                  </button>
                </div>
                <Suspense
                  fallback={
                    <div className="rounded-3xl border-2 border-[#E7E2D8] bg-white p-6 text-center text-sm font-bold text-[#78716C]">
                      正在載入互動地圖與時光軸……
                    </div>
                  }
                >
                  {activeSocialTool === 'map' ? (
                    <InteractiveTaiwanMapSvg onSpeakZh={speakZh} />
                  ) : (
                    <InteractiveTaiwanTimelineSvg onSpeakZh={speakZh} />
                  )}
                </Suspense>
              </div>
            )}
          </section>
        )}

        {/* Grade Selector (小二 ~ 小六) */}
        <div className="flex flex-wrap items-center gap-2">
          {TIERS.map((t) => {
            const meta = EXPLORE_GRADE_META[t];
            const active = tier === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTier(t)}
                aria-pressed={active}
                className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 px-4 py-2 font-display text-xs sm:text-sm font-extrabold transition-all ${
                  active
                    ? 'border-[#1C1917] bg-[#1C1917] text-white shadow-sm'
                    : 'border-[#E7E2D8] bg-white text-[#44403C] hover:border-[#78716C]'
                }`}
              >
                <span>{meta.shortLabel}</span>
              </button>
            );
          })}
          <span
            className="ml-auto rounded-full px-3 py-1 text-xs font-extrabold"
            style={{ backgroundColor: gradeMeta.bgHex, color: gradeMeta.accentHex }}
          >
            {gradeMeta.label}
          </span>
        </div>

        {/* Unit Grid (Science 25 or Social 24) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {activeUnitsInTier.map((unit) => {
              const isCleared = completedSet.has(unit.id);
              const hasHandsOn =
                Boolean(getScienceLabKindForUnit(unit.id)) ||
                Boolean(getSocialInteractiveForUnit(unit.id));
              return (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => startUnit(unit)}
                  className="qv-btn group relative flex flex-col justify-between rounded-3xl border-2 border-[#E7E2D8] bg-white p-5 text-left shadow-sm transition-all hover:border-[#1C1917] hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#E7E2D8]"
                        style={{ backgroundColor: unit.bgHex }}
                      >
                        <CollectibleArt id={unit.emblemCollectibleId} size={42} />
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="rounded-full px-2 py-0.5 text-[11px] font-extrabold"
                            style={{ backgroundColor: unit.bgHex, color: unit.accentHex }}
                          >
                            {unit.emoji} {unit.shortTag}
                          </span>
                          <span className="rounded-full bg-[#F5F5F4] px-2 py-0.5 text-[11px] font-bold text-[#57534E]">
                            {unit.englishTag}
                          </span>
                          {hasHandsOn && (
                            <span className="rounded-full bg-[#FEF3C7] border border-[#FCD34D] px-2 py-0.5 text-[11px] font-extrabold text-[#92400E]">
                              {unit.domain === 'science' ? '🔬 含互動實驗' : '🗺️ 含互動探索'}
                            </span>
                          )}
                        </div>
                        <h2 className="font-display text-base sm:text-lg font-black text-[#1C1917] leading-snug pt-0.5">
                          <RubySentence
                            text={unit.title}
                            zhuyin={unit.titleZhuyin}
                            showZhuyin={showZhuyin}
                          />
                        </h2>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#F5F5F4] pt-3">
                    <span className="text-xs font-bold text-[#78716C]">
                      3 張圖解卡・6 題闖關
                    </span>
                    {isCleared ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-xs font-extrabold text-[#166534]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>已過關（重玩 +{EXPLORE_REPLAY_TOKENS}）</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-1 text-xs font-extrabold text-[#92400E]">
                        <Coins className="h-3.5 w-3.5" />
                        <span>首次 +{EXPLORE_FIRST_CLEAR_TOKENS}</span>
                      </span>
                    )}
                  </div>
                </button>
              );
          })}
        </div>
      </div>
    );
  }

  // ======================== RUNNER VIEW ========================
  const stageBadge =
    stage === 'cards'
      ? `Stage 0・圖解小百科 (${cardIdx + 1}/${activeUnit.cards.length})`
      : stage === 'sprint'
        ? `Stage 1・視覺快答 (${sprintMasteredIds.length}/4)`
        : stage === 'detective'
          ? `Stage 2・生活偵探 (${detectiveIdx + 1}/${detectiveQuestions.length})`
          : '闖關完成！';

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Runner Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleBackToLobby}
          className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#E7E2D8] bg-white px-3 py-1.5 font-display text-sm font-extrabold text-[#44403C] hover:border-[#1C1917]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>探索館大廳</span>
        </button>

        <div className="flex items-center gap-2">
          <span
            className="rounded-full px-3 py-1 text-xs font-extrabold"
            style={{ backgroundColor: activeUnit.bgHex, color: activeUnit.accentHex }}
          >
            {stageBadge}
          </span>
          <button
            type="button"
            onClick={onToggleZhuyin}
            aria-pressed={showZhuyin}
            className={`qv-btn inline-flex min-h-[44px] items-center rounded-xl border-2 px-3 py-1 font-display text-xs font-extrabold ${
              showZhuyin
                ? 'border-[#D97706] bg-[#FEF3C7] text-[#92400E]'
                : 'border-[#E7E2D8] bg-white text-[#57534E]'
            }`}
          >
            注音：{showZhuyin ? '開' : '關'}
          </button>
          {stage !== 'summary' && (
            <GuidedModeToggle assisted={assisted} onToggle={toggleAssisted} lang="zh" />
          )}
        </div>
      </div>

      {/* Unit Title Banner (strictly single <h1>) */}
      <div className="rounded-2xl border-2 border-[#E7E2D8] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-lg sm:text-xl font-black text-[#1C1917]">
          {activeUnit.emoji}{' '}
          <RubySentence
            text={activeUnit.title}
            zhuyin={activeUnit.titleZhuyin}
            showZhuyin={showZhuyin}
          />
        </h1>
        <span className="rounded-full bg-[#F5F5F4] px-2.5 py-0.5 text-xs font-extrabold text-[#57534E]">
          {activeUnit.englishTag}
        </span>
      </div>

      {/* STAGE 0: 圖解小百科 (3 Cards + Optional Unit Interactive Lab / Taiwan Map) */}
      {stage === 'cards' && (() => {
        const card = activeUnit.cards[cardIdx];
        const isLastCard = cardIdx + 1 >= activeUnit.cards.length;
        const unitSciLab = getScienceLabKindForUnit(activeUnit.id);
        const unitSocTool = getSocialInteractiveForUnit(activeUnit.id);
        const hasInteractive = Boolean(unitSciLab || unitSocTool);
        return (
          <section className="rounded-3xl border-2 border-[#E7E2D8] bg-white p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-extrabold text-[#3730A3]">
                <BookOpen className="h-3.5 w-3.5" />
                <span>關鍵英文：{card.englishTerm}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {hasInteractive && (
                  <button
                    type="button"
                    data-testid="stage0-interactive-toggle"
                    aria-expanded={stage0LabOpen}
                    onClick={() => {
                      audioService.stopSpeech();
                      setStage0LabOpen((v) => !v);
                    }}
                    className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
                      stage0LabOpen
                        ? 'border-[#4A3426] bg-[#FEF3C7] text-[#92400E]'
                        : 'border-[#059669] bg-[#ECFDF5] text-[#047857]'
                    }`}
                  >
                    <span>
                      {stage0LabOpen
                        ? '收合動手實驗'
                        : unitSciLab
                          ? '🔬 動手做實驗台'
                          : unitSocTool?.mode === 'timeline'
                            ? '⏳ 歷史時光軸挑戰'
                            : '🗺️ 互動台灣地圖'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => speakZh(`${card.title}。${card.keyPoint}`)}
                  className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#BAE6FD] bg-[#F0F9FF] px-3 py-1.5 text-xs font-extrabold text-[#0369A1] hover:border-[#0284C7]"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>朗讀圖卡</span>
                </button>
              </div>
            </div>

            {stage0LabOpen && hasInteractive && (
              <div data-testid="stage0-interactive-panel">
                <Suspense
                  fallback={
                    <div className="rounded-2xl border border-[#E7E2D8] bg-[#FAF7F2] p-5 text-center text-xs font-bold text-[#78716C]">
                      正在準備互動實驗台……
                    </div>
                  }
                >
                  {unitSciLab ? (
                    <InteractiveScienceLabSvg kind={unitSciLab} onSpeakZh={speakZh} />
                  ) : unitSocTool?.mode === 'timeline' ? (
                    <InteractiveTaiwanTimelineSvg onSpeakZh={speakZh} />
                  ) : unitSocTool ? (
                    <InteractiveTaiwanMapSvg
                      initialRegion={unitSocTool.initialRegion}
                      onSpeakZh={speakZh}
                    />
                  ) : null}
                </Suspense>
              </div>
            )}

            <div className="mx-auto max-w-md">
              <ExploreVisualRenderer spec={card.visual} revealed={true} />
            </div>

            <div className="rounded-2xl bg-[#FAF7F2] border border-[#E7E2D8] p-4 space-y-2">
              <h2 className="font-display text-lg sm:text-xl font-black text-[#1C1917]">
                <RubySentence
                  text={card.title}
                  zhuyin={card.titleZhuyin}
                  showZhuyin={showZhuyin}
                />
              </h2>
              <p className="text-base font-bold text-[#44403C] leading-relaxed">
                <RubySentence
                  text={card.keyPoint}
                  zhuyin={card.keyPointZhuyin}
                  showZhuyin={showZhuyin}
                />
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                disabled={cardIdx === 0}
                onClick={() => {
                  audioService.stopSpeech();
                  setCardIdx((i) => Math.max(0, i - 1));
                }}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#E7E2D8] bg-white px-4 py-2 font-display text-sm font-extrabold text-[#57534E] disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>上一張</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioService.stopSpeech();
                  if (!isLastCard) {
                    setCardIdx((i) => i + 1);
                  } else {
                    // Close Stage 0 interactive panel before entering Stage 1 quiz (zero quiz spoiler!)
                    setStage0LabOpen(false);
                    setStage('sprint');
                  }
                }}
                className="qv-btn inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#059669] px-6 py-2.5 font-display text-base font-black text-white shadow-sm hover:bg-[#047857]"
              >
                <span>{isLastCard ? '開始視覺快答！' : '下一張圖卡'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </section>
        );
      })()}

      {/* STAGE 1 & STAGE 2: QUIZ */}
      {(stage === 'sprint' || stage === 'detective') && currentQuestion && (
        <section className="rounded-3xl border-2 border-[#E7E2D8] bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-extrabold text-[#92400E]">
              <Lightbulb className="h-3.5 w-3.5" />
              <span>
                {selectedOrigIdx !== null ? currentQuestion.englishTerm : activeUnit.englishTag}
              </span>
            </span>

            <button
              type="button"
              onClick={() => speakZh(currentQuestion.prompt)}
              className="qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-[#BAE6FD] bg-[#F0F9FF] px-3 py-1.5 text-xs font-extrabold text-[#0369A1] hover:border-[#0284C7]"
            >
              <Volume2 className="h-4 w-4" />
              <span>朗讀題目</span>
            </button>
          </div>

          {currentQuestion.visual && (
            <div className="mx-auto max-w-md">
              <ExploreVisualRenderer
                spec={currentQuestion.visual}
                revealed={selectedOrigIdx !== null}
              />
            </div>
          )}

          <div className="rounded-2xl bg-[#FAF7F2] border border-[#E7E2D8] p-4">
            <p className="font-display text-base sm:text-lg font-black text-[#1C1917] leading-relaxed">
              <RubySentence
                text={currentQuestion.prompt}
                zhuyin={currentQuestion.promptZhuyin}
                showZhuyin={showZhuyin}
              />
            </p>
          </div>

          {/* 4 Blooket-style Choice Buttons */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {shuffledOrder.map((origIdx, visualPos) => {
              const palette = CHOICE_PALETTE[visualPos];
              const isSelected = selectedOrigIdx === origIdx;
              const isAnswer = origIdx === currentQuestion.correctIndex;
              const answered = selectedOrigIdx !== null;

              let btnStyle = `${palette.bg} ${palette.border} text-white`;
              if (answered) {
                if (isAnswer) {
                  btnStyle = 'bg-[#16A34A] border-[#166534] text-white ring-4 ring-[#BBF7D0]';
                } else if (isSelected) {
                  btnStyle = 'bg-[#DC2626] border-[#991B1B] text-white opacity-95';
                } else {
                  btnStyle = 'bg-[#F5F5F4] border-[#E7E2D8] text-[#78716C] opacity-65';
                }
              }

              return (
                <div key={origIdx} className="flex items-stretch gap-1.5">
                  <button
                    type="button"
                    disabled={answered}
                    onClick={() => handleSelectChoice(origIdx)}
                    className={`qv-btn flex min-h-[60px] flex-1 items-center gap-3 rounded-2xl border-b-4 px-4 py-3 text-left font-display text-sm sm:text-base font-extrabold transition-all ${btnStyle}`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-black/20 text-xs font-black">
                      {palette.badge}
                    </span>
                    <span className="leading-snug">{currentQuestion.choices[origIdx]}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`朗讀選項 ${palette.badge}`}
                    onClick={() => audioService.speak(currentQuestion.choices[origIdx], 'zh-TW')}
                    className="qv-btn inline-flex min-w-[44px] items-center justify-center rounded-2xl border-2 border-[#E7E2D8] bg-white px-2.5 text-[#2563EB] hover:bg-[#EFF6FF]"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Explanation & Next Button */}
          {selectedOrigIdx !== null && (
            <div
              className={`rounded-2xl border-2 p-4 space-y-3 ${
                isCurrentCorrect
                  ? 'border-[#86EFAC] bg-[#F0FDF4]'
                  : 'border-[#FCA5A5] bg-[#FEF2F2]'
              }`}
            >
              <div className="flex items-start gap-2">
                {isCurrentCorrect ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#16A34A] mt-0.5" />
                ) : (
                  <XCircle className="h-5 w-5 shrink-0 text-[#DC2626] mt-0.5" />
                )}
                <div className="space-y-1">
                  <p
                    className={`font-display text-sm font-black ${
                      isCurrentCorrect ? 'text-[#166534]' : 'text-[#991B1B]'
                    }`}
                  >
                    {isCurrentCorrect
                      ? activeUnit.domain === 'science'
                        ? '答對了！科學觀察力滿分！'
                        : '答對了！社會探索力滿分！'
                      : stage === 'sprint'
                        ? activeUnit.domain === 'science'
                          ? '再看一次原理解析，這題等一下會再回來挑戰一次喔！'
                          : '再看一次重點解析，這題等一下會再回來挑戰一次喔！'
                        : activeUnit.domain === 'science'
                          ? '沒關係，看看原理解析就完全懂了！'
                          : '沒關係，看看重點解析就完全懂了！'}
                  </p>
                  <p className="text-sm font-bold text-[#1C1917] leading-relaxed">
                    {currentQuestion.explanation}
                  </p>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#1C1917] px-5 py-2 font-display text-sm font-black text-white hover:bg-[#44403C]"
                >
                  <span>
                    {stage === 'detective' && detectiveIdx + 1 >= detectiveQuestions.length
                      ? '領取探索獎勵 →'
                      : '繼續下一題 →'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* SUMMARY STAGE */}
      {stage === 'summary' && rewardResult && (
        <section className="rounded-3xl border-2 border-[#FDE68A] bg-gradient-to-br from-[#FFFBEB] via-white to-[#ECFDF5] p-6 sm:p-8 text-center space-y-5 shadow-sm">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-white border-2 border-[#FDE68A] shadow-sm">
            <CollectibleArt id={activeUnit.emblemCollectibleId} size={68} />
          </div>

          <div className="space-y-1">
            <p className="font-display text-xs font-extrabold uppercase tracking-wider text-[#D97706]">
              Explore Lab Clear!
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-black text-[#1C1917]">
              完成「{activeUnit.title}」探索！
            </h2>
            <p className="text-sm font-bold text-[#57534E]">
              {rewardResult.isFirstClear
                ? '首次過關成功！獲得滿滿探索代幣！'
                : rewardResult.tokensAwarded > 0
                  ? `複習成功！今日重玩額度剩餘 ${rewardResult.remainingDailyReplayCap} 代幣。`
                  : '今日探索重玩代幣已達上限，依然完成了一次很棒的複習！'}
            </p>
          </div>

          <div className="mx-auto inline-flex items-center gap-2 rounded-2xl bg-[#FEF3C7] border-2 border-[#F59E0B] px-5 py-2.5">
            <Coins className="h-6 w-6 text-[#D97706]" />
            <span className="font-display text-2xl font-black text-[#92400E] tabular-nums">
              +{rewardResult.tokensAwarded} Tokens
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleBackToLobby}
              className="qv-btn inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#059669] px-5 py-2.5 font-display text-sm font-black text-white hover:bg-[#047857]"
            >
              <FlaskConical className="h-4 w-4" />
              <span>挑戰其他單元</span>
            </button>

            <button
              type="button"
              onClick={() => startUnit(activeUnit)}
              className="qv-btn inline-flex min-h-[46px] items-center gap-2 rounded-2xl border-2 border-[#E7E2D8] bg-white px-5 py-2.5 font-display text-sm font-extrabold text-[#44403C] hover:border-[#1C1917]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>再玩一次</span>
            </button>

            {onGoToMarket && (
              <button
                type="button"
                onClick={() => {
                  audioService.stopSpeech();
                  onGoToMarket();
                }}
                className="qv-btn inline-flex min-h-[46px] items-center gap-2 rounded-2xl border-2 border-[#DDD6FE] bg-[#F5F3FF] px-5 py-2.5 font-display text-sm font-extrabold text-[#6D28D9] hover:border-[#7C3AED]"
              >
                <Sparkles className="h-4 w-4" />
                <span>去開盲盒</span>
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
