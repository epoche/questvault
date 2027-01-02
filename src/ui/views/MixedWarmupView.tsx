import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Coins,
  Headphones,
  HeartPulse,
  RotateCcw,
  Sparkles,
  Target,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import { audioService } from '../../core/audio';
import {
  DAILY_MIXED_WARMUP_BONUS,
  type MixedWarmupOutcomeInput,
} from '../../core/economy';
import {
  buildDailyMixedWarmup,
  buildMistakeClinicSession,
  summarizeClinicPatients,
  type MistakeClinicSubjectFilter,
  type MixedWarmupItem,
  type MixedWarmupMode,
  type MixedWarmupSubjectTag,
} from '../../core/mixedWarmupEngine';
import type { PlayerState } from '../../core/types';
import { getChineseListeningMistakeStats } from '../../subjects/chinese/listeningMistakeHelpers';
import { getLocalDateKey } from '../../subjects/english/runEngine';
import { getSpellingNeedReviewStats } from '../../subjects/english/spellingStateHelpers';
import { isSocialExploreVisual } from '../../subjects/explore/exploreTypes';
import { getRedMathFactStats } from '../../subjects/math/factFluencyEngine';
import { BarModelSvg } from '../artwork/BarModelSvg';
import { ClockMeasureSvg } from '../artwork/ClockMeasureSvg';
import { ExploreScienceSvg } from '../artwork/ExploreScienceSvg';
import { ExploreSocialSvg } from '../artwork/ExploreSocialSvg';
import { LogicVisual } from '../artwork/LogicVisual';
import { MathVisual } from '../artwork/MathVisual';
import { RubySentence } from '../components/RubySentence';
import { MathText } from '../components/MathText';
import { RubyWord } from '../components/RubyWord';
import { LETTER_CHOICE_PALETTE as CHOICE_COLORS } from '../theme/choicePalette';

interface MixedWarmupViewProps {
  mode: MixedWarmupMode;
  player: PlayerState;
  showZhuyin: boolean;
  onToggleZhuyin: () => void;
  onComplete: (
    mode: MixedWarmupMode,
    outcomes: MixedWarmupOutcomeInput[],
  ) => {
    tokensAwarded: number;
    healedCount: number;
    alreadyClaimedToday: boolean;
    passed: boolean;
  };
  onSavePartialClinicOutcomes?: (outcomes: MixedWarmupOutcomeInput[]) => void;
  onSwitchMode: (nextMode: MixedWarmupMode) => void;
  onStartSpellingMistakeRetest?: (scope: 'today' | 'all') => void;
  onStartMathFluencyWeak?: () => void;
  onStartChineseListeningRetest?: (scope: 'today' | 'all') => void;
  initialSubjectFilter?: MistakeClinicSubjectFilter;
  initialTodayOnly?: boolean;
  initialPrioritizeKey?: string;
  returnLabel?: string;
  onExit: () => void;
  onGoToMarket: () => void;
}

const SUBJECT_BADGE: Record<
  MixedWarmupSubjectTag,
  { bg: string; text: string; emoji: string; zhLabel: string }
> = {
  english: { bg: '#EFF6FF', text: '#1D4ED8', emoji: '📘', zhLabel: 'English' },
  math: { bg: '#ECFDF5', text: '#047857', emoji: '📐', zhLabel: '數學' },
  chinese: { bg: '#FDF2F8', text: '#BE185D', emoji: '🏮', zhLabel: '中文' },
  logic: { bg: '#F5F3FF', text: '#6D28D9', emoji: '🧠', zhLabel: '邏輯' },
  explore: { bg: '#F0FDFA', text: '#0F766E', emoji: '🔬', zhLabel: '自然社會' },
};

const CLINIC_SUBJECT_ORDER: readonly MixedWarmupSubjectTag[] = [
  'english',
  'math',
  'chinese',
  'explore',
  'logic',
];

export const MixedWarmupView: React.FC<MixedWarmupViewProps> = ({
  mode,
  player,
  showZhuyin,
  onToggleZhuyin,
  onComplete,
  onSavePartialClinicOutcomes,
  onSwitchMode,
  onStartSpellingMistakeRetest,
  onStartMathFluencyWeak,
  onStartChineseListeningRetest,
  initialSubjectFilter = 'all',
  initialTodayOnly = false,
  initialPrioritizeKey,
  returnLabel = '返回首頁',
  onExit,
  onGoToMarket,
}) => {
  const [roundNonce, setRoundNonce] = useState(0);
  const [subjectFilter, setSubjectFilter] = useState<MistakeClinicSubjectFilter>(initialSubjectFilter);
  const [todayOnly, setTodayOnly] = useState<boolean>(initialTodayOnly);
  const [activePrioritizeKey, setActivePrioritizeKey] = useState<string | undefined>(
    initialPrioritizeKey,
  );
  const [activeOnlyKeys, setActiveOnlyKeys] = useState<string[] | undefined>(undefined);
  const [qIndex, setQIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [scratchpad, setScratchpad] = useState<Record<string, 'x' | 'check'>>({});
  const [summary, setSummary] = useState<{
    correctCount: number;
    total: number;
    tokensAwarded: number;
    healedCount: number;
    alreadyClaimedToday: boolean;
    passed: boolean;
    missedClinicKeys: string[];
  } | null>(null);

  const answeringRef = useRef(false);
  const settledRef = useRef(false);
  const outcomesRef = useRef<MixedWarmupOutcomeInput[]>([]);
  const missedKeysRef = useRef<string[]>([]);

  useEffect(() => () => audioService.stopSpeech(), []);

  const isClinic = mode === 'mistake-clinic';
  const todayKey = getLocalDateKey();
  const alreadyClaimedWarmupToday = player.dailyMixedWarmupDate === todayKey;
  const clinicSummary = useMemo(
    () => (isClinic ? summarizeClinicPatients(player, todayKey) : null),
    [isClinic, player, todayKey],
  );
  const spellingMistakeStats = useMemo(
    () => getSpellingNeedReviewStats(player, todayKey),
    [player.spellingWordFlags, player.spellingVerifiedWords, todayKey],
  );
  const listeningMistakeStats = useMemo(
    () => getChineseListeningMistakeStats(player, todayKey),
    [player.chineseListeningMistakes, todayKey],
  );
  const redMathStats = useMemo(
    () => getRedMathFactStats(player.mathFactMastery),
    [player.mathFactMastery],
  );

  // Build questions once per mode/roundNonce/filter (frozen for the round so mastery updates don't reshuffle mid-round)
  const items: MixedWarmupItem[] = useMemo(() => {
    const seed = (Date.now() ^ (roundNonce * 2654435761)) >>> 0;
    return isClinic
      ? buildMistakeClinicSession(player, seed, 6, {
          subjectFilter,
          todayOnly,
          todayKey,
          prioritizeKey: activePrioritizeKey,
          onlyKeys: activeOnlyKeys,
        })
      : buildDailyMixedWarmup(player, seed, new Date().toISOString(), true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, roundNonce, subjectFilter, todayOnly, activePrioritizeKey, activeOnlyKeys]);

  const resetRoundState = () => {
    audioService.stopSpeech();
    answeringRef.current = false;
    settledRef.current = false;
    outcomesRef.current = [];
    missedKeysRef.current = [];
    setQIndex(0);
    setSelectedChoice(null);
    setCorrectCount(0);
    setScratchpad({});
    setSummary(null);
  };

  const handleRestart = (opts?: {
    nextSubject?: MistakeClinicSubjectFilter;
    nextTodayOnly?: boolean;
    onlyKeys?: string[];
  }) => {
    resetRoundState();
    if (opts?.nextSubject !== undefined) setSubjectFilter(opts.nextSubject);
    if (opts?.nextTodayOnly !== undefined) setTodayOnly(opts.nextTodayOnly);
    setActivePrioritizeKey(undefined);
    setActiveOnlyKeys(opts?.onlyKeys && opts.onlyKeys.length > 0 ? opts.onlyKeys : undefined);
    setRoundNonce((n) => n + 1);
    audioService.playToken();
  };

  const handleSwitchClinicFilter = (
    nextSubject: MistakeClinicSubjectFilter,
    nextTodayOnly: boolean,
  ) => {
    if (
      nextSubject === subjectFilter &&
      nextTodayOnly === todayOnly &&
      !activeOnlyKeys &&
      !summary
    ) {
      return;
    }
    if (isClinic && outcomesRef.current.length > 0 && !settledRef.current) {
      onSavePartialClinicOutcomes?.(outcomesRef.current);
    }
    resetRoundState();
    setSubjectFilter(nextSubject);
    setTodayOnly(nextTodayOnly);
    setActivePrioritizeKey(undefined);
    setActiveOnlyKeys(undefined);
    setRoundNonce((n) => n + 1);
    audioService.playToken();
  };

  const handleSafeExit = () => {
    if (isClinic && outcomesRef.current.length > 0 && !settledRef.current) {
      onSavePartialClinicOutcomes?.(outcomesRef.current);
      outcomesRef.current = [];
    }
    audioService.stopSpeech();
    onExit();
  };

  const handleToggleScratchpad = (key: string) => {
    setScratchpad((prev) => {
      const cur = prev[key];
      const next = { ...prev };
      if (!cur) next[key] = 'x';
      else if (cur === 'x') next[key] = 'check';
      else delete next[key];
      return next;
    });
  };

  const handleSpeak = (item: MixedWarmupItem) => {
    if (!item.speakText) return;
    audioService.speak(item.speakText, item.speakLang ?? 'en-US');
  };

  const handleChoose = (choiceIdx: number) => {
    if (answeringRef.current || selectedChoice !== null || settledRef.current) return;
    const current = items[qIndex];
    if (!current) return;

    answeringRef.current = true;
    setSelectedChoice(choiceIdx);

    const isRight = choiceIdx === current.correctIndex;
    outcomesRef.current = [
      ...outcomesRef.current,
      { correct: isRight, masteryRef: current.masteryRef },
    ];
    if (!isRight && current.clinicKey && !missedKeysRef.current.includes(current.clinicKey)) {
      missedKeysRef.current = [...missedKeysRef.current, current.clinicKey];
    }

    if (isRight) {
      const nextCorrect = correctCount + 1;
      setCorrectCount(nextCorrect);
      audioService.playCorrect(nextCorrect);
    } else {
      audioService.playNudge();
    }
  };

  const handleNext = () => {
    if (!answeringRef.current || selectedChoice === null || settledRef.current) return;
    audioService.stopSpeech();
    const nextIdx = qIndex + 1;
    if (nextIdx >= items.length) {
      settledRef.current = true;
      const res = onComplete(mode, outcomesRef.current);
      setSummary({
        correctCount: outcomesRef.current.filter((o) => o.correct).length,
        total: items.length,
        tokensAwarded: res.tokensAwarded,
        healedCount: res.healedCount,
        alreadyClaimedToday: res.alreadyClaimedToday,
        passed: res.passed,
        missedClinicKeys: [...missedKeysRef.current],
      });
      if (res.passed) {
        audioService.playChest();
      } else {
        audioService.playNudge();
      }
      return;
    }

    answeringRef.current = false;
    setQIndex(nextIdx);
    setSelectedChoice(null);
    setScratchpad({});
  };

  const scopedTodayCount = clinicSummary
    ? subjectFilter === 'all'
      ? clinicSummary.todayTotal
      : clinicSummary.todayBySubject[subjectFilter]
    : 0;

  const renderClinicFilterBar = () => {
    if (!isClinic || !clinicSummary) return null;
    if (clinicSummary.total === 0 && subjectFilter === 'all' && !todayOnly) return null;
    const visibleSubjects = CLINIC_SUBJECT_ORDER.filter(
      (tag) => clinicSummary.bySubject[tag] > 0 || subjectFilter === tag,
    );
    return (
      <div
        data-testid="clinic-filter-bar"
        className="rounded-2xl border border-[#E5DFD3] bg-white px-3 py-2.5 flex flex-wrap items-center justify-between gap-2"
      >
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="錯題診所科目篩選">
          <button
            type="button"
            data-testid="clinic-filter-all"
            aria-pressed={subjectFilter === 'all'}
            onClick={() => handleSwitchClinicFilter('all', todayOnly)}
            className={`qv-btn min-h-[34px] rounded-full border-2 px-3 py-1 text-xs font-extrabold tabular-nums ${
              subjectFilter === 'all'
                ? 'border-[#1C1917] bg-[#1C1917] text-white'
                : 'border-[#E5DFD3] bg-[#FAF8F4] text-[#57534E]'
            }`}
          >
            全部 ({clinicSummary.total})
          </button>
          {visibleSubjects.map((tag) => {
            const meta = SUBJECT_BADGE[tag];
            const active = subjectFilter === tag;
            return (
              <button
                key={tag}
                type="button"
                data-testid={`clinic-filter-${tag}`}
                aria-pressed={active}
                onClick={() => handleSwitchClinicFilter(tag, todayOnly)}
                className={`qv-btn min-h-[34px] rounded-full border-2 px-3 py-1 text-xs font-extrabold tabular-nums ${
                  active
                    ? 'border-[#1C1917] bg-[#059669] text-white'
                    : 'border-[#E5DFD3] bg-[#FAF8F4] text-[#57534E]'
                }`}
              >
                {meta.emoji} {meta.zhLabel} ({clinicSummary.bySubject[tag]})
              </button>
            );
          })}
        </div>

        <button
          type="button"
          data-testid="clinic-filter-today-toggle"
          aria-pressed={todayOnly}
          disabled={!todayOnly && scopedTodayCount === 0}
          onClick={() => handleSwitchClinicFilter(subjectFilter, !todayOnly)}
          className={`qv-btn min-h-[34px] shrink-0 rounded-full border-2 px-3 py-1 text-xs font-extrabold tabular-nums disabled:opacity-45 ${
            todayOnly
              ? 'border-[#1C1917] bg-[#EA580C] text-white'
              : 'border-[#FED7AA] bg-[#FFF7ED] text-[#9A3412]'
          }`}
        >
          🔥 今日剛錯 ({scopedTodayCount})
        </button>
      </div>
    );
  };

  const renderDualTrackBanners = (compact: boolean) => {
    if (!isClinic) return null;
    const showSpelling =
      spellingMistakeStats.totalCount > 0 &&
      Boolean(onStartSpellingMistakeRetest) &&
      (subjectFilter === 'all' || subjectFilter === 'english');
    const showListening =
      listeningMistakeStats.totalCount > 0 &&
      Boolean(onStartChineseListeningRetest) &&
      (subjectFilter === 'all' || subjectFilter === 'chinese');
    const showFluency =
      redMathStats.totalRedCount > 0 &&
      Boolean(onStartMathFluencyWeak) &&
      (subjectFilter === 'all' || subjectFilter === 'math');

    if (!showSpelling && !showListening && !showFluency) return null;

    if (!compact) {
      return (
        <div className="space-y-3">
          {showSpelling && onStartSpellingMistakeRetest && (
            <div
              data-testid="clinic-spelling-retest-card"
              className="rounded-3xl border-3 border-[#1C1917] bg-gradient-to-br from-[#FFF7ED] via-white to-[#FEF3C7]/70 p-5 sm:p-6 shadow-[0_6px_0_#1C1917] space-y-3"
            >
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FDBA74] bg-[#FFF7ED] px-3 py-0.5 text-xs font-extrabold text-[#C2410C]">
                <Target className="h-3.5 w-3.5" />
                <span>🐝 Spelling Bee 錯字專屬重考（不混入四選一）</span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
                還有 {spellingMistakeStats.totalCount} 個拼字錯字待補考！
              </h1>
              <p className="text-xs sm:text-sm font-semibold text-[#57534E]">
                Spelling Bee 錯字不用四選一選擇題考，直接用「先重背閃卡 → 聽音拼字原方式重考」最有效！
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {spellingMistakeStats.todayCount > 0 && (
                  <button
                    type="button"
                    data-testid="clinic-spelling-retest-today-btn"
                    onClick={() => onStartSpellingMistakeRetest('today')}
                    className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#EA580C] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-white"
                  >
                    <Target className="h-4 w-4" />
                    <span>📖 重背＋重考今日錯字 ({spellingMistakeStats.todayCount})</span>
                  </button>
                )}
                <button
                  type="button"
                  data-testid="clinic-spelling-retest-all-btn"
                  onClick={() => onStartSpellingMistakeRetest('all')}
                  className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#FFFBEB] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-[#92400E]"
                >
                  <span>🟠 全部拼字錯字 ({spellingMistakeStats.totalCount})</span>
                </button>
              </div>
            </div>
          )}

          {showListening && onStartChineseListeningRetest && (
            <div
              data-testid="clinic-listening-retest-card"
              className="rounded-3xl border-3 border-[#1C1917] bg-gradient-to-br from-[#F0FDFA] via-white to-[#CCFBF1]/60 p-5 shadow-[0_6px_0_#1C1917] space-y-2.5"
            >
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#5EEAD4] bg-[#F0FDFA] px-3 py-0.5 text-xs font-extrabold text-[#0F766E]">
                <span>🎧 中文聽音辨字待重聽（不混入閱讀四選一）</span>
              </div>
              <p className="text-xs sm:text-sm font-semibold text-[#57534E]">
                共有 {listeningMistakeStats.totalCount} 題聽錯字詞／注音辨音，直接回原模式聽聲音重考！
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="clinic-listening-retest-btn"
                  onClick={() =>
                    onStartChineseListeningRetest(
                      listeningMistakeStats.todayCount > 0 ? 'today' : 'all',
                    )
                  }
                  className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#0D9488] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-white"
                >
                  <span>
                    🎧 原模式聽音重考（
                    {listeningMistakeStats.todayCount > 0
                      ? `今日 ${listeningMistakeStats.todayCount}`
                      : `全部 ${listeningMistakeStats.totalCount}`}
                    ）
                  </span>
                </button>
              </div>
            </div>
          )}

          {showFluency && onStartMathFluencyWeak && (
            <div
              data-testid="clinic-fluency-weak-card"
              className="rounded-3xl border-3 border-[#1C1917] bg-gradient-to-br from-[#ECFDF5] via-white to-[#D1FAE5]/60 p-5 shadow-[0_6px_0_#1C1917] flex flex-wrap items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="text-xs font-extrabold text-[#047857]">
                  ⚡ 心算道場紅字弱點（{redMathStats.totalRedCount} 格）
                </div>
                <p className="text-xs font-semibold text-[#57534E]">
                  想用原版限時四色鍵盤＋12×12 熱力圖專攻乘除紅字？
                </p>
              </div>
              <button
                type="button"
                data-testid="clinic-fluency-weak-btn"
                onClick={onStartMathFluencyWeak}
                className="qv-btn inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#059669] px-4 py-1.5 text-xs font-extrabold text-white"
              >
                <span>⚡ 進心算道場衝紅字</span>
              </button>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {showSpelling && onStartSpellingMistakeRetest && (
          <div
            data-testid="clinic-spelling-retest-banner"
            className="rounded-2xl border-2 border-[#FDBA74] bg-gradient-to-r from-[#FFF7ED] to-[#FFFBEB] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="min-w-0 text-xs font-extrabold text-[#9A3412]">
              🐝 Spelling Bee 拼字錯字不混入四選一（
              {spellingMistakeStats.todayCount > 0
                ? `今日 ${spellingMistakeStats.todayCount} 詞 · 共 ${spellingMistakeStats.totalCount} 詞`
                : `共 ${spellingMistakeStats.totalCount} 詞待補考`}
              ）
            </div>
            <button
              type="button"
              data-testid="clinic-spelling-retest-banner-btn"
              onClick={() => {
                if (outcomesRef.current.length > 0 && !settledRef.current) {
                  onSavePartialClinicOutcomes?.(outcomesRef.current);
                  outcomesRef.current = [];
                }
                audioService.stopSpeech();
                onStartSpellingMistakeRetest(spellingMistakeStats.todayCount > 0 ? 'today' : 'all');
              }}
              className="qv-btn inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-xl border-2 border-[#1C1917] bg-[#EA580C] px-3 py-1 text-xs font-extrabold text-white"
            >
              <Target className="h-3.5 w-3.5" />
              <span>改用 Spelling Bee 重考</span>
            </button>
          </div>
        )}

        {showListening && onStartChineseListeningRetest && (
          <div
            data-testid="clinic-listening-retest-banner"
            className="rounded-2xl border-2 border-[#5EEAD4] bg-gradient-to-r from-[#F0FDFA] to-[#CCFBF1]/50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="min-w-0 text-xs font-extrabold text-[#0F766E]">
              🎧 中文聽音辨字待重聽（
              {listeningMistakeStats.todayCount > 0
                ? `今日 ${listeningMistakeStats.todayCount} 題 · 共 ${listeningMistakeStats.totalCount} 題`
                : `共 ${listeningMistakeStats.totalCount} 題`}
              ）
            </div>
            <button
              type="button"
              data-testid="clinic-listening-retest-banner-btn"
              onClick={() => {
                if (outcomesRef.current.length > 0 && !settledRef.current) {
                  onSavePartialClinicOutcomes?.(outcomesRef.current);
                  outcomesRef.current = [];
                }
                audioService.stopSpeech();
                onStartChineseListeningRetest(
                  listeningMistakeStats.todayCount > 0 ? 'today' : 'all',
                );
              }}
              className="qv-btn inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#0D9488] px-3 py-1 text-xs font-extrabold text-white"
            >
              <Headphones className="h-3.5 w-3.5" />
              <span>改用聽音辨字重考</span>
            </button>
          </div>
        )}

        {showFluency && onStartMathFluencyWeak && (
          <div
            data-testid="clinic-fluency-weak-banner"
            className="rounded-2xl border-2 border-[#6EE7B7] bg-gradient-to-r from-[#ECFDF5] to-[#D1FAE5]/40 px-4 py-2 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="min-w-0 text-xs font-extrabold text-[#065F46]">
              ⚡ 12×12 心算道場還有 {redMathStats.totalRedCount} 格紅字，可直接開限時特訓！
            </div>
            <button
              type="button"
              data-testid="clinic-fluency-weak-banner-btn"
              onClick={() => {
                if (outcomesRef.current.length > 0 && !settledRef.current) {
                  onSavePartialClinicOutcomes?.(outcomesRef.current);
                  outcomesRef.current = [];
                }
                audioService.stopSpeech();
                onStartMathFluencyWeak();
              }}
              className="qv-btn inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-xl border-2 border-[#1C1917] bg-[#059669] px-3 py-1 text-xs font-extrabold text-white"
            >
              <span>⚡ 進心算道場衝紅字</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  // ── 1. Empty Mistake Clinic Celebration Screen (with filter & dual-track routing!) ──
  if (isClinic && items.length === 0) {
    const hasOtherPatients = (clinicSummary?.total ?? 0) > 0;
    const activeSubjLabel =
      subjectFilter === 'all' ? '全部科目' : SUBJECT_BADGE[subjectFilter].zhLabel;
    return (
      <div className="mx-auto max-w-2xl space-y-4 py-3">
        <button
          type="button"
          onClick={handleSafeExit}
          className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2 text-xs font-extrabold text-[#57534E]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{returnLabel}</span>
        </button>

        {renderClinicFilterBar()}
        {renderDualTrackBanners(false)}

        <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-6 sm:p-8 text-center shadow-[0_6px_0_#1C1917] space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl border-2 border-[#1C1917] bg-[#ECFDF5] text-3xl">
            🩺
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
            {todayOnly
              ? `${activeSubjLabel}今日剛錯已全數清零！`
              : subjectFilter !== 'all'
                ? `${activeSubjLabel}四選一錯題全綠燈！`
                : '英、數、中四選一錯題全綠燈！'}
          </h2>
          <p className="text-sm font-semibold text-[#57534E] leading-relaxed">
            {hasOtherPatients
              ? `目前篩選範圍已清空，其他科目或先前累積還有 ${clinicSummary!.total} 題待急救錯題！`
              : '太棒了！目前沒有需要急救修補的英、數、中常錯詞或心算弱點題。要不要來一場 5 分鐘跨科暖身賽保持手感？'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {hasOtherPatients && (
              <button
                type="button"
                data-testid="clinic-empty-show-all-btn"
                onClick={() => handleSwitchClinicFilter('all', false)}
                className="qv-arcade-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#059669] px-5 py-2.5 font-display text-sm font-extrabold text-white"
                style={{ borderBottomColor: '#065F46' }}
              >
                <HeartPulse className="h-4 w-4" />
                <span>查看其餘待急救錯題 ({clinicSummary!.total})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                resetRoundState();
                onSwitchMode('daily-warmup');
              }}
              className="qv-arcade-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-5 py-2.5 font-display text-sm font-extrabold text-[#1C1917]"
              style={{ borderBottomColor: '#B45309' }}
            >
              <Zap className="h-4 w-4 fill-current" />
              <span>開始 5 分鐘混合暖身賽</span>
            </button>
            <button
              type="button"
              onClick={handleSafeExit}
              className="qv-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-white px-5 py-2.5 font-display text-sm font-extrabold text-[#1C1917]"
            >
              <span>{returnLabel}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── 2. Completion Summary Screen ──
  if (summary) {
    const acc = Math.round((summary.correctCount / Math.max(1, summary.total)) * 100);
    const remainingInFilter = clinicSummary
      ? subjectFilter === 'all'
        ? todayOnly
          ? clinicSummary.todayTotal
          : clinicSummary.total
        : todayOnly
          ? clinicSummary.todayBySubject[subjectFilter]
          : clinicSummary.bySubject[subjectFilter]
      : 0;
    const remainingTotal = clinicSummary?.total ?? 0;

    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-6 sm:p-8 text-center shadow-[0_6px_0_#1C1917] space-y-5">
          <div
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl border-2 border-[#1C1917] text-3xl"
            style={{ backgroundColor: isClinic && summary.healedCount > 0 ? '#ECFDF5' : '#FEF3C7' }}
          >
            {isClinic ? (summary.healedCount > 0 ? '💚' : '💪') : summary.passed ? '⚡' : '💪'}
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
              {isClinic
                ? summary.healedCount > 0
                  ? `錯題急救完成！修補了 ${summary.healedCount} 個弱點`
                  : '這次當作熱身，再挑戰一次就能治癒弱點！'
                : summary.passed
                  ? '每日 5 分鐘混合暖身過關！'
                  : '暖身完成，再試一次拿寶箱！'}
            </h1>
            <p className="text-sm font-bold text-[#57534E] tabular-nums">
              答對 {summary.correctCount} / {summary.total} 題（正確率 {acc}%）
              {summary.healedCount > 0 ? ` · 已更新 ${summary.healedCount} 筆記憶熟練度` : ''}
            </p>
          </div>

          <div className="mx-auto inline-flex items-center gap-2 rounded-2xl border-2 border-[#F59E0B] bg-[#FFFBEB] px-5 py-2.5 font-display text-lg font-extrabold text-[#B45309] tabular-nums">
            <Coins className="h-5 w-5 text-[#D97706]" />
            <span>+{summary.tokensAwarded} Tokens</span>
          </div>

          <p className="text-xs font-semibold text-[#78716C]">
            {isClinic
              ? summary.alreadyClaimedToday
                ? '今日診所獎勵已達 30 Tokens 上限，但記憶熟練度與 SRS 復原依然持續累積！'
                : '每成功修補 1 題弱點即獲得 +3 Tokens（每日上限 30 Tokens），並同步降低錯題紅燈！'
              : summary.alreadyClaimedToday
                ? '今日 +25 Tokens 混合暖身寶箱已經領過囉，明天再來挑戰新題組！'
                : summary.passed
                  ? `已領取每日一次的 +${DAILY_MIXED_WARMUP_BONUS} Tokens 暖身寶箱並延續連勝紀錄！`
                  : '答對 5 / 8 題以上（60%）就能開啟每日一次的 +25 Tokens 暖身寶箱喔！'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {isClinic && summary.missedClinicKeys.length > 0 && (
              <button
                type="button"
                data-testid="clinic-retest-missed-btn"
                onClick={() => handleRestart({ onlyKeys: summary.missedClinicKeys })}
                className="qv-arcade-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#EA580C] px-5 py-2.5 font-display text-sm font-extrabold text-white"
                style={{ borderBottomColor: '#9A3412' }}
              >
                <RotateCcw className="h-4 w-4" />
                <span>🔁 只重考剛答錯的 {summary.missedClinicKeys.length} 題</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isClinic && remainingInFilter === 0 && remainingTotal > 0) {
                  handleRestart({ nextSubject: 'all', nextTodayOnly: false });
                } else {
                  handleRestart();
                }
              }}
              className="qv-arcade-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-5 py-2.5 font-display text-sm font-extrabold text-white"
              style={{ borderBottomColor: '#1E3A8A' }}
            >
              <RotateCcw className="h-4 w-4" />
              <span>
                {isClinic
                  ? remainingInFilter === 0 && remainingTotal > 0
                    ? `切換其餘科目錯題 (${remainingTotal})`
                    : '繼續修補更多錯題'
                  : '再來一輪新題組'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleSafeExit}
              className="qv-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-white px-5 py-2.5 font-display text-sm font-extrabold text-[#1C1917]"
            >
              <span>{returnLabel}</span>
            </button>
            {summary.tokensAwarded > 0 && (
              <button
                type="button"
                onClick={onGoToMarket}
                className="qv-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-[#F59E0B] bg-[#FEF3C7] px-5 py-2.5 font-display text-sm font-extrabold text-[#92400E]"
              >
                <Sparkles className="h-4 w-4" />
                <span>去抽盲盒！</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── 3. Active Question Runner ──
  const current = items[qIndex];
  if (!current) return null;

  const answered = selectedChoice !== null;
  const isCorrect = answered && selectedChoice === current.correctIndex;
  const hasVisualChoices = current.choices.some((c) => Boolean(c.logicVisual));
  const badge = SUBJECT_BADGE[current.subjectTag];
  const progressPct = Math.round(((qIndex + (answered ? 1 : 0)) / Math.max(1, items.length)) * 100);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleSafeExit}
          className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2 text-xs font-extrabold text-[#57534E]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{returnLabel}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-extrabold tabular-nums"
            style={{
              backgroundColor: isClinic ? '#ECFDF5' : '#FFFBEB',
              borderColor: isClinic ? '#10B981' : '#F59E0B',
              color: isClinic ? '#065F46' : '#B45309',
            }}
          >
            {isClinic ? <HeartPulse className="h-3.5 w-3.5" /> : <Zap className="h-3.5 w-3.5" />}
            <span>
              {isClinic
                ? activeOnlyKeys
                  ? '本輪錯題再重考'
                  : '錯題急救診所'
                : '每日 5 分鐘暖身'}{' '}
              · {qIndex + 1}/{items.length}
            </span>
          </span>
          <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-xs font-extrabold text-[#047857] tabular-nums">
            ✓ {correctCount}
          </span>
          {(current.subjectTag === 'chinese' || current.subjectTag === 'explore') && (
            <button
              type="button"
              onClick={onToggleZhuyin}
              className={`qv-btn rounded-xl border px-2.5 py-1 text-xs font-extrabold ${
                showZhuyin
                  ? 'border-[#DB2777] bg-[#FDF2F8] text-[#BE185D]'
                  : 'border-[#E5DFD3] bg-white text-[#57534E]'
              }`}
            >
              注音：{showZhuyin ? '開' : '關'}
            </button>
          )}
        </div>
      </div>

      {/* Live Subject & Today Filter Bar (Mistake Clinic only) */}
      {renderClinicFilterBar()}

      {/* Healing / Warmup Progress Bar */}
      <div className="rounded-2xl border border-[#E5DFD3] bg-white px-4 py-2.5 space-y-1.5">
        <div className="flex items-center justify-between text-xs font-extrabold text-[#57534E] tabular-nums">
          <span>
            {isClinic
              ? `🩺 診所復原進度（已治癒 ${correctCount} / ${items.length}）`
              : alreadyClaimedWarmupToday
                ? '⚡ 跨科混合熱身（今日 +25 寶箱已領，練習模式）'
                : `⚡ 跨科混合熱身（過關解鎖 +${DAILY_MIXED_WARMUP_BONUS} Tokens 寶箱）`}
          </span>
          <span>{progressPct}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F1EDE5]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progressPct}%`,
              backgroundColor: isClinic ? '#10B981' : '#F59E0B',
            }}
          />
        </div>
      </div>

      {/* Dual-Track Native-Mode Routing Banners (Spelling Bee / Chinese Listening / Math Fluency) */}
      {renderDualTrackBanners(true)}

      {/* Question Card */}
      <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-5 sm:p-6 shadow-[0_6px_0_#1C1917] space-y-4">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span
              className="inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-extrabold"
              style={{ backgroundColor: badge.bg, color: badge.text }}
            >
              <span>{badge.emoji}</span>
              <span>{current.sourceLabelZh}</span>
            </span>
            {current.speakText && (
              <button
                type="button"
                onClick={() => handleSpeak(current)}
                className="qv-btn inline-flex items-center gap-1 rounded-full border border-[#E5DFD3] bg-[#FAF7F2] px-2.5 py-0.5 text-xs font-extrabold text-[#1C1917]"
              >
                <Volume2 className="h-3.5 w-3.5 text-[#2563EB]" />
                <span>朗讀題目</span>
              </button>
            )}
          </div>

          <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#1C1917] leading-snug max-w-2xl">
            {current.promptZhuyin ? (
              <RubySentence
                text={current.prompt}
                zhuyin={current.promptZhuyin}
                showZhuyin={showZhuyin}
              />
            ) : (
              <MathText text={current.prompt} enabled={current.subjectTag === 'math'} />
            )}
          </h2>

          {current.subHint && (
            <p className="text-xs sm:text-sm font-bold text-[#78716C]">
              <MathText text={current.subHint} enabled={current.subjectTag === 'math'} />
            </p>
          )}
        </div>

        {/* Math Visual */}
        {current.mathVisual && (!current.revealMathVisualOnFeedback || answered) && (
          <div className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FAF8F4] p-4 flex justify-center">
            <MathVisual spec={current.mathVisual} revealed={answered} />
          </div>
        )}

        {/* Clock & Measure Visual (Phase 10B Mistake Clinic Closed Loop) */}
        {current.clockMeasureVisual && (
          <div
            data-testid="clinic-clock-measure-visual"
            className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FAF8F4] p-4 flex justify-center"
          >
            <ClockMeasureSvg spec={current.clockMeasureVisual} revealed={answered} />
          </div>
        )}

        {/* Bar Model Visual (Wave 4 Mistake Clinic Full-Module Closed Loop) */}
        {current.barModelVisual && (
          <div
            data-testid="clinic-bar-model-visual"
            className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FAF8F4] p-4 flex justify-center"
          >
            <BarModelSvg spec={current.barModelVisual} revealed={answered} />
          </div>
        )}

        {/* Explore Lab Visual (Phase 12B Mistake Clinic Closed Loop) */}
        {current.exploreVisual && (
          <div
            data-testid="clinic-explore-visual"
            className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FAF8F4] p-4 flex justify-center"
          >
            <div className="w-full max-w-md">
              {isSocialExploreVisual(current.exploreVisual) ? (
                <ExploreSocialSvg spec={current.exploreVisual} revealed={answered} />
              ) : (
                <ExploreScienceSvg spec={current.exploreVisual} revealed={answered} />
              )}
            </div>
          </div>
        )}

        {/* Logic / Spatial Visual */}
        {((answered && current.logicFeedbackVisual) || current.logicVisual) && (
          <div className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FAF8F4] p-4 flex flex-col items-center justify-center gap-2">
            <LogicVisual
              spec={answered && current.logicFeedbackVisual ? current.logicFeedbackVisual : current.logicVisual!}
              isZh={true}
              scratchpad={scratchpad}
              onToggleScratchpad={handleToggleScratchpad}
            />
          </div>
        )}

        {/* 4 Choices Grid */}
        <div
          className={`grid gap-3 ${
            !hasVisualChoices && current.choices.some((c) => c.label.length > 18)
              ? 'grid-cols-1 sm:grid-cols-2'
              : 'grid-cols-2'
          }`}
        >
          {current.choices.map((choice, idx) => {
            const style = CHOICE_COLORS[idx % CHOICE_COLORS.length];
            const isSelected = selectedChoice === idx;
            const isRightChoice = idx === current.correctIndex;

            if (hasVisualChoices && choice.logicVisual) {
              const stateCls = !answered
                ? 'border-[#1C1917] bg-white hover:bg-[#FAF7F2]'
                : isRightChoice
                  ? 'border-[#059669] bg-[#ECFDF5] ring-2 ring-[#10B981]'
                  : isSelected
                    ? 'border-[#E11D48] bg-[#FFF1F2] ring-2 ring-[#F43F5E]'
                    : 'border-[#E5DFD3] bg-[#FAF8F4] opacity-55';
              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={answered}
                  onClick={() => handleChoose(idx)}
                  aria-label={`Option ${style.badge}`}
                  className={`qv-btn relative flex flex-col items-center justify-center rounded-2xl border-2 p-3 transition-all ${stateCls}`}
                >
                  <span
                    className="absolute left-2.5 top-2.5 inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-extrabold text-white"
                    style={{ backgroundColor: style.bg }}
                  >
                    {style.badge}
                  </span>
                  <div className="pt-3">
                    <LogicVisual spec={choice.logicVisual} compact isZh={true} />
                  </div>
                </button>
              );
            }

            const btnBg = !answered
              ? style.bg
              : isRightChoice
                ? '#059669'
                : isSelected
                  ? '#E11D48'
                  : '#CBD5E1';
            const btnBorder = !answered
              ? style.border
              : isRightChoice
                ? '#065F46'
                : isSelected
                  ? '#9F1239'
                  : '#94A3B8';

            return (
              <button
                key={choice.id}
                type="button"
                disabled={answered}
                onClick={() => handleChoose(idx)}
                className={`qv-arcade-btn min-h-[64px] rounded-2xl border-2 border-[#1C1917] px-3.5 py-3 font-display font-extrabold text-white flex items-center justify-center gap-2 transition-all ${
                  choice.label.length > 18 ? 'text-xs sm:text-sm' : 'text-base sm:text-lg'
                }`}
                style={{ backgroundColor: btnBg, borderBottomColor: btnBorder }}
              >
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-black/20 text-xs font-extrabold">
                  {style.badge}
                </span>
                <span>
                  {choice.zhuyin ? (
                    <RubyWord
                      word={choice.label}
                      zhuyin={choice.zhuyin}
                      showZhuyin={showZhuyin}
                      zhuyinClassName="text-white/90"
                    />
                  ) : (
                    <MathText text={choice.label} enabled={current.subjectTag === 'math'} />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Feedback Banner */}
        {answered && (
          <div
            className={`rounded-2xl border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              isCorrect
                ? 'border-[#10B981] bg-[#ECFDF5]'
                : 'border-[#FB7185] bg-[#FFF1F2]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {isCorrect ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#059669] mt-0.5" />
              ) : (
                <XCircle className="h-5 w-5 shrink-0 text-[#E11D48] mt-0.5" />
              )}
              <div className="space-y-0.5">
                <p
                  className={`font-display text-sm font-extrabold ${
                    isCorrect ? 'text-[#065F46]' : 'text-[#9F1239]'
                  }`}
                >
                  {isCorrect
                    ? isClinic
                      ? '💚 成功治癒這題弱點！'
                      : '⚡ 答對了！手感滿分！'
                    : `正解是選項 ${CHOICE_COLORS[current.correctIndex].badge}，記起來喔：`}
                </p>
                <p className="text-xs sm:text-sm font-semibold text-[#1C1917] leading-snug">
                  <MathText text={current.explanation} enabled={current.subjectTag === 'math'} />
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="qv-arcade-btn inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#1C1917] px-5 py-2 font-display text-sm font-extrabold text-white"
              style={{ borderBottomColor: '#000000' }}
            >
              <span>{qIndex + 1 >= items.length ? '看結算寶箱' : '我知道了，下一題'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
