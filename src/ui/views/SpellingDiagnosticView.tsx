import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Coins,
  Delete,
  Flag,
  HelpCircle,
  Keyboard,
  Play,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  Target,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { audioService } from '../../core/audio';
import { getLocalDateKey } from '../../core/date';
import type { PlayerState, SpellingDiagnosticSessionSize } from '../../core/types';
import {
  BEE_MASTERY_CROWN_PCT,
  BEE_MASTERY_CROWN_UPGRADE_BONUS,
  BEE_MASTERY_TROPHY_BONUS,
  BEE_MASTERY_TROPHY_PCT,
  buildProgressiveSweepItems,
  buildQuickDiagnosticItems,
  computeBeeLevelMastery,
  computeSessionOriginBreakdown,
  DEFAULT_SESSION_SIZE_BY_LEVEL,
  estimateRemainingSweepSessions,
  getSpellingItemsByBeeLevel,
  getTodaySpellingDiagnosticTokensEarned,
  SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP,
  SPELLING_SESSION_SIZE_OPTIONS,
  type SpellingDiagnosticMode,
  type SpellingDiagnosticRewardResult,
  type SpellingWordOutcomeInput,
} from '../../subjects/english/spellingDiagnosticEngine';
import {
  BEE_LEVEL_META,
  PART_OF_SPEECH_LABELS,
  SPELLING_ORIGIN_GUIDES,
  type SpellingBeeLevel,
} from '../../subjects/english/spellingOrigins';
import {
  buildSpellingLetterTiles,
  maskSpoilerWords,
  splitWordTrickyHighlight,
  type SpellingItem,
} from '../../subjects/english/spellingTypes';
import { getSpellingZhMeaning } from '../../subjects/english/spellingZhMeanings';
import { CollectibleArt } from '../artwork/CollectibleArt';
import { SpellingDiagnosticSvg } from '../artwork/SpellingDiagnosticSvg';
import { useKeyboardSafeArea } from '../hooks/useKeyboardSafeArea';

export type SpellingVoiceMode = 'en-only' | 'bilingual' | 'zh-prompt';

export interface SpellingDiagnosticCompleteInput {
  level: SpellingBeeLevel;
  mode: SpellingDiagnosticMode;
  outcomes: SpellingWordOutcomeInput[];
  levelItems: readonly SpellingItem[];
}

interface SpellingDiagnosticViewProps {
  player: PlayerState;
  equippedCollectibleId: string;
  isAvatarShiny?: boolean;
  initialLevel?: SpellingBeeLevel;
  initialMode?: SpellingDiagnosticMode;
  onChangePreferredSessionSize: (size: SpellingDiagnosticSessionSize) => void;
  onCompleteSession: (input: SpellingDiagnosticCompleteInput) => SpellingDiagnosticRewardResult;
  onStartWeakDrill: (missedItems: SpellingItem[], level: SpellingBeeLevel) => void;
  onExit: () => void;
  onGoToMarket: () => void;
}

const BEE_LEVELS: readonly SpellingBeeLevel[] = ['one-bee', 'two-bee', 'three-bee'];

const VOICE_MODE_OPTIONS: ReadonlyArray<{
  id: SpellingVoiceMode;
  shortLabel: string;
  title: string;
  desc: string;
}> = [
  {
    id: 'bilingual',
    shortLabel: '🇹🇼🇺🇸 Bilingual',
    title: '🇹🇼🇺🇸 Bilingual Helper (Recommended)',
    desc: 'Reads the English word aloud + shows Traditional Chinese meaning with tap-to-hear Mandarin.',
  },
  {
    id: 'en-only',
    shortLabel: '🇺🇸 English Stage',
    title: '🇺🇸 Scripps English-Only Stage',
    desc: 'Official stage feel: English pronunciation and on-demand Pronouncer clues only.',
  },
  {
    id: 'zh-prompt',
    shortLabel: '🇹🇼 中文 → EN',
    title: '🇹🇼 Chinese Prompt → Spell English',
    desc: 'Reads the Traditional Chinese meaning first; tap anytime to verify English pronunciation.',
  },
];

type DiagnosticPhase = 'setup' | 'testing' | 'summary';

interface QuestionFeedback {
  correct: boolean;
  attempt: string;
  skipped: boolean;
}

/**
 * Lazy-loaded Spelling Bee 分級測驗＆考完全部專館。
 * - 零 HTML 表單元素（嚴守沙盒鐵律）
 * - 支援 One Bee (160) / Two Bee (190) / Three Bee (100)
 * - 支援「🏁 考完全部（不重複）」⇄「🩺 快速小測」、5 段每回題數上限（10–30 題）記憶偏好
 * - 支援 3 種中英發音模式（開考前＆考中隨時切換）與字母方塊 ⇄ 鍵盤輸入
 * - 同步重入鎖、完整計時器與 stopSpeech() 清理、useKeyboardSafeArea 鍵盤避讓
 */
export const SpellingDiagnosticView: React.FC<SpellingDiagnosticViewProps> = ({
  player,
  equippedCollectibleId,
  isAvatarShiny = false,
  initialLevel = 'one-bee',
  initialMode = 'sweep',
  onChangePreferredSessionSize,
  onCompleteSession,
  onStartWeakDrill,
  onExit,
  onGoToMarket,
}) => {
  const [phase, setPhase] = useState<DiagnosticPhase>('setup');
  const [selectedLevel, setSelectedLevel] = useState<SpellingBeeLevel>(initialLevel);
  const [selectedMode, setSelectedMode] = useState<SpellingDiagnosticMode>(initialMode);
  const [voiceMode, setVoiceMode] = useState<SpellingVoiceMode>('bilingual');
  const [inputMode, setInputMode] = useState<'tiles' | 'keyboard'>('tiles');
  const [localSessionSize, setLocalSessionSize] = useState<SpellingDiagnosticSessionSize>(
    () => player.spellingPreferredSessionSize ?? DEFAULT_SESSION_SIZE_BY_LEVEL[initialLevel],
  );
  const [hasExplicitSizeChoice, setHasExplicitSizeChoice] = useState<boolean>(
    () => player.spellingPreferredSessionSize !== undefined,
  );

  // Active exam state
  const [items, setItems] = useState<SpellingItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [outcomes, setOutcomes] = useState<SpellingWordOutcomeInput[]>([]);
  const [typedText, setTypedText] = useState('');
  const [pickedTileIndices, setPickedTileIndices] = useState<number[]>([]);
  const [showEnClues, setShowEnClues] = useState(false);
  const [feedback, setFeedback] = useState<QuestionFeedback | null>(null);
  const [isReviewBoostRun, setIsReviewBoostRun] = useState(false);

  // Summary state
  const [summaryResult, setSummaryResult] = useState<SpellingDiagnosticRewardResult | null>(null);
  const [runSeed, setRunSeed] = useState(1);

  const submittingRef = useRef(false);
  const advancingRef = useRef(false);
  const completedRef = useRef(false);
  const advanceTimerRef = useRef<number | null>(null);
  const speakTimerRef = useRef<number | null>(null);

  const { bottomPaddingPx, handleFocus, handleBlur } = useKeyboardSafeArea();

  const clearTimers = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (speakTimerRef.current !== null) {
      window.clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    try {
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch {
      // Ignore in non-browser test environments
    }
  }, [phase]);

  useEffect(() => {
    return () => {
      clearTimers();
      audioService.stopSpeech();
    };
  }, [clearTimers]);

  const todayKey = getLocalDateKey();
  const todayDiagTokens = getTodaySpellingDiagnosticTokensEarned(player, todayKey);
  const remainingDailyCap = Math.max(0, SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP - todayDiagTokens);

  const levelSummaries = useMemo(
    () => ({
      'one-bee': computeBeeLevelMastery('one-bee', player),
      'two-bee': computeBeeLevelMastery('two-bee', player),
      'three-bee': computeBeeLevelMastery('three-bee', player),
    }),
    [player],
  );

  const activeSummary = levelSummaries[selectedLevel];
  const activeBeeMeta = BEE_LEVEL_META[selectedLevel];

  const remainingSweepSessions = useMemo(
    () => estimateRemainingSweepSessions(activeSummary.untestedCount, localSessionSize),
    [activeSummary.untestedCount, localSessionSize],
  );

  const currentItem = phase === 'testing' ? items[currentIdx] ?? null : null;
  const currentZhMeaning = currentItem ? getSpellingZhMeaning(currentItem.word) : undefined;

  const tiles = useMemo(
    () => (currentItem ? buildSpellingLetterTiles(currentItem.word, currentIdx + runSeed * 7) : []),
    [currentItem, currentIdx, runSeed],
  );

  const currentAnswer =
    inputMode === 'tiles'
      ? pickedTileIndices.map((idx) => tiles[idx] ?? '').join('')
      : typedText;

  const speakPromptForItem = useCallback(
    (item: SpellingItem, activeVoice: SpellingVoiceMode) => {
      audioService.stopSpeech();
      if (activeVoice === 'zh-prompt') {
        const zh = getSpellingZhMeaning(item.word);
        if (zh) {
          audioService.speak(zh, 'zh-TW', 0.92);
          return;
        }
      }
      audioService.speak(item.word, 'en-US', 0.9);
    },
    [],
  );

  const voiceModeRef = useRef<SpellingVoiceMode>(voiceMode);
  voiceModeRef.current = voiceMode;

  // Release re-entrancy locks & auto-speak ONLY when entering a new question in testing phase
  useEffect(() => {
    submittingRef.current = false;
    advancingRef.current = false;
    if (phase !== 'testing' || !currentItem) return;
    if (speakTimerRef.current !== null) {
      window.clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
    speakTimerRef.current = window.setTimeout(() => {
      speakTimerRef.current = null;
      speakPromptForItem(currentItem, voiceModeRef.current);
    }, 180);
    return () => {
      if (speakTimerRef.current !== null) {
        window.clearTimeout(speakTimerRef.current);
        speakTimerRef.current = null;
      }
    };
  }, [phase, currentIdx, currentItem, speakPromptForItem]);

  const handleSelectLevel = (lvl: SpellingBeeLevel) => {
    setSelectedLevel(lvl);
    if (!hasExplicitSizeChoice) {
      setLocalSessionSize(DEFAULT_SESSION_SIZE_BY_LEVEL[lvl]);
    }
  };

  const handleSelectSessionSize = (size: SpellingDiagnosticSessionSize) => {
    setLocalSessionSize(size);
    setHasExplicitSizeChoice(true);
    onChangePreferredSessionSize(size);
  };

  const launchSession = useCallback(
    (
      lvl: SpellingBeeLevel,
      mode: SpellingDiagnosticMode,
      size: SpellingDiagnosticSessionSize,
      playerOverride?: PlayerState,
    ) => {
      clearTimers();
      audioService.stopSpeech();
      const nextSeed = runSeed + 1;
      setRunSeed(nextSeed);

      const sourcePlayer = playerOverride ?? player;
      let nextItems: SpellingItem[] = [];
      let reviewBoost = false;
      if (mode === 'quick') {
        nextItems = buildQuickDiagnosticItems(lvl, size, nextSeed * 31 + (Date.now() % 997));
      } else {
        const batch = buildProgressiveSweepItems(
          lvl,
          sourcePlayer,
          size,
          nextSeed * 43 + (Date.now() % 997),
        );
        nextItems = batch.items;
        reviewBoost = batch.isReviewBoostSweep;
      }

      if (nextItems.length === 0) return;

      completedRef.current = false;
      submittingRef.current = false;
      advancingRef.current = false;
      setSelectedLevel(lvl);
      setSelectedMode(mode);
      setIsReviewBoostRun(reviewBoost);
      setItems(nextItems);
      setCurrentIdx(0);
      setOutcomes([]);
      setTypedText('');
      setPickedTileIndices([]);
      setShowEnClues(false);
      setFeedback(null);
      setSummaryResult(null);
      setPhase('testing');
    },
    [clearTimers, player, runSeed],
  );

  const finishDiagnostic = useCallback(
    (finalOutcomes: SpellingWordOutcomeInput[]) => {
      if (completedRef.current) return;
      completedRef.current = true;
      clearTimers();
      audioService.stopSpeech();

      const res = onCompleteSession({
        level: selectedLevel,
        mode: selectedMode,
        outcomes: finalOutcomes,
        levelItems: getSpellingItemsByBeeLevel(selectedLevel),
      });
      setSummaryResult(res);
      if (res.newlyUnlockedTier || res.totalTokensAwarded > 0) {
        audioService.playChest();
      } else {
        audioService.playCorrect(2);
      }
      setPhase('summary');
    },
    [clearTimers, onCompleteSession, selectedLevel, selectedMode],
  );

  const advanceQuestion = useCallback(
    (nextOutcomes: SpellingWordOutcomeInput[]) => {
      if (advancingRef.current) return;
      advancingRef.current = true;
      clearTimers();
      audioService.stopSpeech();

      if (currentIdx + 1 >= items.length) {
        finishDiagnostic(nextOutcomes);
      } else {
        setFeedback(null);
        setTypedText('');
        setPickedTileIndices([]);
        setShowEnClues(false);
        setCurrentIdx((idx) => idx + 1);
      }
    },
    [clearTimers, currentIdx, finishDiagnostic, items.length],
  );

  const recordAnswer = (isCorrect: boolean, attempt: string, skipped: boolean) => {
    if (!currentItem || submittingRef.current || feedback) return;
    submittingRef.current = true;
    clearTimers();
    audioService.stopSpeech();

    const nextOutcomes: SpellingWordOutcomeInput[] = [
      ...outcomes,
      { word: currentItem.word, firstTryCorrect: isCorrect },
    ];
    setOutcomes(nextOutcomes);
    setFeedback({ correct: isCorrect, attempt, skipped });

    if (isCorrect) {
      audioService.playCorrect(Math.min(5, nextOutcomes.filter((o) => o.firstTryCorrect).length));
      advanceTimerRef.current = window.setTimeout(() => {
        advanceTimerRef.current = null;
        advanceQuestion(nextOutcomes);
      }, 850);
    } else {
      audioService.playNudge();
    }
  };

  const handleSubmitSpelling = () => {
    if (!currentItem || submittingRef.current || feedback) return;
    const candidate = currentAnswer.trim().toLowerCase();
    if (!candidate) return;
    const isCorrect = candidate === currentItem.word.toLowerCase();
    recordAnswer(isCorrect, candidate, false);
  };

  const handleRevealSkip = () => {
    if (!currentItem || submittingRef.current || feedback) return;
    recordAnswer(false, '', true);
  };

  const handleTapTile = (tileIdx: number) => {
    if (feedback || submittingRef.current || pickedTileIndices.includes(tileIdx)) return;
    if (!currentItem || pickedTileIndices.length >= currentItem.word.length + 2) return;
    setPickedTileIndices((prev) => [...prev, tileIdx]);
    audioService.playToken();
  };

  const handleUndoTile = () => {
    if (feedback || submittingRef.current || pickedTileIndices.length === 0) return;
    setPickedTileIndices((prev) => prev.slice(0, -1));
  };

  const handleClearInput = () => {
    if (feedback || submittingRef.current) return;
    setPickedTileIndices([]);
    setTypedText('');
  };

  const handleSafeExit = () => {
    clearTimers();
    audioService.stopSpeech();
    onExit();
  };

  const missedItems = useMemo(() => {
    const missedSet = new Set(
      outcomes.filter((o) => !o.firstTryCorrect).map((o) => o.word.trim().toLowerCase()),
    );
    return items.filter((it) => missedSet.has(it.word.trim().toLowerCase()));
  }, [items, outcomes]);

  const originBreakdown = useMemo(
    () => (phase === 'summary' ? computeSessionOriginBreakdown(items, outcomes) : []),
    [phase, items, outcomes],
  );

  // ═══════════ PHASE C: SUMMARY & WEAKNESS RADAR ═══════════
  if (phase === 'summary' && summaryResult) {
    const masteryAfter = summaryResult.masteryAfter;
    const isQuick = selectedMode === 'quick';
    const nextSessionsLeft = estimateRemainingSweepSessions(
      masteryAfter.untestedCount,
      localSessionSize,
    );

    return (
      <div
        data-testid="spelling-diagnostic-summary"
        className="mx-auto max-w-3xl space-y-4 pb-10"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleSafeExit}
            className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-white px-3.5 py-1.5 text-xs sm:text-sm font-extrabold text-[#57534E]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Spelling Bee</span>
          </button>

          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-white px-3.5 py-1.5 text-xs sm:text-sm font-extrabold text-[#1C1917]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Change Level / Settings</span>
          </button>
        </div>

        <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-5 sm:p-6 shadow-[0_6px_0_#1C1917] space-y-5">
          {/* Header & Certification Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-3 py-0.5 text-[11px] font-extrabold text-[#6D28D9]">
                {isQuick ? <Stethoscope className="h-3.5 w-3.5" /> : <Flag className="h-3.5 w-3.5" />}
                <span>
                  {isQuick ? 'Quick Check Complete' : 'Sweep Batch Complete'} · {activeBeeMeta.label}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
                {summaryResult.newlyUnlockedTier === 'crown'
                  ? `👑 ${activeBeeMeta.label} Golden Crown Unlocked!`
                  : summaryResult.newlyUnlockedTier === 'trophy'
                    ? `🏅 ${activeBeeMeta.label} Level Trophy Unlocked!`
                    : `🎯 ${activeBeeMeta.label} Results Are In!`}
              </h1>
            </div>
            <CollectibleArt id={equippedCollectibleId} size={74} shiny={isAvatarShiny} />
          </div>

          {summaryResult.newlyUnlockedTier && (
            <div
              data-testid="diagnostic-certification-banner"
              className="rounded-2xl border-2 border-[#F59E0B] bg-gradient-to-r from-[#FEF3C7] via-[#FFFBEB] to-[#FEF9C3] p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="space-y-0.5">
                <p className="font-display text-base font-extrabold text-[#92400E]">
                  {summaryResult.newlyUnlockedTier === 'crown'
                    ? `👑 Full level swept with ≥ ${BEE_MASTERY_CROWN_PCT}% Verified Mastery!`
                    : `🏅 Full level swept with ≥ ${BEE_MASTERY_TROPHY_PCT}% Verified Mastery!`}
                </p>
                <p className="text-xs font-bold text-[#B45309]">
                  One-time mastery bonus +{summaryResult.certificationBonusAwarded} Tokens awarded!
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#1C1917] bg-[#F59E0B] px-3.5 py-1 font-display text-sm font-extrabold text-[#1C1917]">
                <Coins className="h-4 w-4" />+{summaryResult.certificationBonusAwarded}
              </span>
            </div>
          )}

          {/* Visual Dual-Ring Radar SVG */}
          <SpellingDiagnosticSvg
            level={selectedLevel}
            testedCount={masteryAfter.testedCount}
            verifiedCount={masteryAfter.verifiedCount}
            totalWords={masteryAfter.totalWords}
            testedPct={masteryAfter.testedPct}
            verifiedPct={masteryAfter.verifiedPct}
            earnedTier={masteryAfter.earnedTier}
            mode={masteryAfter.earnedTier ? 'certified' : selectedMode}
          />

          {/* Clear Separation: Session Score vs Full-Level Progress vs Token Reward */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border-2 border-[#DDD6FE] bg-[#F5F3FF] p-3.5 space-y-1">
              <div className="text-xs font-extrabold text-[#6D28D9]">
                {isQuick ? 'Quick Check Score' : 'This Batch Score'}
              </div>
              <div className="font-display text-2xl font-extrabold text-[#5B21B6] tabular-nums">
                {summaryResult.correctCount}/{summaryResult.totalCount} ({summaryResult.accuracyPct}%)
              </div>
              <p className="text-[11px] font-bold text-[#6D28D9]">
                {isQuick
                  ? 'Sweep all words in this level to earn the Trophy'
                  : 'Words spelled cleanly are now marked ✅ Verified'}
              </p>
            </div>

            <div className="rounded-2xl border-2 border-[#A7F3D0] bg-[#ECFDF5] p-3.5 space-y-1">
              <div className="text-xs font-extrabold text-[#065F46]">
                Level Tested ({activeBeeMeta.label})
              </div>
              <div className="font-display text-2xl font-extrabold text-[#059669] tabular-nums">
                {masteryAfter.testedCount}/{masteryAfter.totalWords} ({masteryAfter.testedPct}%)
              </div>
              <p className="text-[11px] font-bold text-[#047857]">
                ✅ Verified {masteryAfter.verifiedCount}/{masteryAfter.totalWords} ({masteryAfter.verifiedPct}%)
              </p>
            </div>

            <div className="rounded-2xl border-2 border-[#FDE68A] bg-[#FFFBEB] p-3.5 space-y-1">
              <div className="text-xs font-extrabold text-[#92400E]">Tokens Earned</div>
              <div className="font-display text-2xl font-extrabold text-[#D97706] tabular-nums inline-flex items-center gap-1">
                <Coins className="h-5 w-5" />+{summaryResult.totalTokensAwarded}
              </div>
              <p className="text-[11px] font-bold text-[#B45309]">
                Session +{summaryResult.sessionTokensAwarded}
                {summaryResult.certificationBonusAwarded > 0
                  ? ` + Trophy Bonus +${summaryResult.certificationBonusAwarded}`
                  : ` · Daily cap left: ${summaryResult.remainingDailyCap}/${SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP}`}
              </p>
            </div>
          </div>

          {/* Language of Origin Weakness Breakdown */}
          {originBreakdown.length > 0 && (
            <div className="rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF8F4] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-extrabold text-[#1C1917]">
                  🧭 Tricky Word Origins (Weakest → Strongest)
                </h2>
                <span className="text-[11px] font-bold text-[#78716C]">
                  See which origin rules need practice
                </span>
              </div>
              <div className="space-y-2">
                {originBreakdown.map((row) => {
                  const guide = SPELLING_ORIGIN_GUIDES[row.originId];
                  const barColor =
                    row.accuracyPct >= 85
                      ? '#059669'
                      : row.accuracyPct >= 60
                        ? '#D97706'
                        : '#DC2626';
                  return (
                    <div
                      key={row.originId}
                      className="rounded-xl border border-[#E5DFD3] bg-white p-2.5 space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-extrabold">
                        <span className="text-[#1C1917]">
                          {row.emoji} {row.label} ({row.zhLabel})
                        </span>
                        <span className="tabular-nums" style={{ color: barColor }}>
                          {row.correct}/{row.total} ({row.accuracyPct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F3EFE7]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.max(row.accuracyPct > 0 ? 6 : 0, row.accuracyPct)}%`,
                            backgroundColor: barColor,
                          }}
                        />
                      </div>
                      {row.missed > 0 && (
                        <p className="text-[11px] font-semibold text-[#57534E]">
                          💡 Tip: {guide.decodingTip}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Missed Words List */}
          {missedItems.length > 0 && (
            <div className="rounded-2xl border-2 border-[#FED7AA] bg-[#FFF7ED] p-4 space-y-2">
              <p className="text-xs font-extrabold text-[#9A3412]">
                🟠 {missedItems.length} word{missedItems.length === 1 ? '' : 's'} added to your Needs Review list:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {missedItems.map((it) => {
                  const zh = getSpellingZhMeaning(it.word);
                  return (
                    <span
                      key={it.id}
                      className="inline-flex items-center gap-1 rounded-full border border-[#FDBA74] bg-white px-2.5 py-1 text-xs font-extrabold text-[#9A3412]"
                    >
                      <span>{it.word}</span>
                      {zh && <span className="text-[11px] font-bold text-[#C2410C]">({zh})</span>}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Next-Step CTAs */}
          {(() => {
            const remainingUnverified = Math.max(
              0,
              masteryAfter.totalWords - masteryAfter.verifiedCount,
            );
            return (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {missedItems.length > 0 && (
                  <button
                    type="button"
                    data-testid="diagnostic-drill-missed-btn"
                    onClick={() => {
                      clearTimers();
                      audioService.stopSpeech();
                      onStartWeakDrill(missedItems, selectedLevel);
                    }}
                    className="qv-btn min-h-[48px] rounded-2xl border-2 border-[#1C1917] bg-[#EA580C] px-4 py-2 font-display text-sm font-extrabold text-white inline-flex items-center justify-center gap-1.5"
                  >
                    <Target className="h-4 w-4" />
                    <span>
                      {missedItems.length > 10
                        ? `Practice First 10 Missed (${missedItems.length} total)`
                        : `Practice ${missedItems.length} Missed Word${missedItems.length === 1 ? '' : 's'}`}
                    </span>
                  </button>
                )}

                {(masteryAfter.untestedCount > 0 || remainingUnverified > 0) && (
                  <button
                    type="button"
                    data-testid="diagnostic-continue-sweep-btn"
                    onClick={() =>
                      launchSession(selectedLevel, 'sweep', localSessionSize, summaryResult.state)
                    }
                    className="qv-btn min-h-[48px] rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-2 font-display text-sm font-extrabold text-white inline-flex items-center justify-center gap-1.5"
                  >
                    <Flag className="h-4 w-4" />
                    <span>
                      {masteryAfter.untestedCount > 0
                        ? `Continue Next Batch (${nextSessionsLeft} left)`
                        : masteryAfter.earnedTier === 'crown'
                          ? `Retest ${remainingUnverified} Remaining for 100%`
                          : masteryAfter.earnedTier === 'trophy'
                            ? `Retest ${remainingUnverified} Remaining for Crown`
                            : `Retest ${remainingUnverified} Remaining for Trophy`}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    clearTimers();
                    audioService.stopSpeech();
                    onGoToMarket();
                  }}
                  className="qv-btn min-h-[46px] rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-4 py-2 font-display text-sm font-extrabold text-[#1C1917] inline-flex items-center justify-center gap-1.5"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>Open Mystery Packs</span>
                </button>

                <button
                  type="button"
                  onClick={handleSafeExit}
                  className="qv-btn min-h-[46px] rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF8F4] px-4 py-2 font-display text-sm font-extrabold text-[#1C1917]"
                >
                  Back to Spelling Bee
                </button>
              </div>
            );
          })()}
        </div>
      </div>
    );
  }

  // ═══════════ PHASE B: ACTIVE TESTING STAGE ═══════════
  if (phase === 'testing' && currentItem) {
    const progressPct = Math.round(((currentIdx + (feedback ? 1 : 0)) / Math.max(1, items.length)) * 100);
    const originGuide = SPELLING_ORIGIN_GUIDES[currentItem.languageOfOrigin];
    const posMeta = PART_OF_SPEECH_LABELS[currentItem.partOfSpeech];
    const safeSentence = maskSpoilerWords(currentItem.contextSentence, [currentItem.word]);
    const trickyParts = splitWordTrickyHighlight(currentItem.word, currentItem.trickyPart, false);

    return (
      <div
        data-testid="spelling-diagnostic-testing"
        className="mx-auto max-w-2xl space-y-4"
        style={{ paddingBottom: Math.max(36, bottomPaddingPx + 24) }}
      >
        {/* Top Control Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleSafeExit}
            className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-white px-3 py-1.5 text-xs font-extrabold text-[#57534E]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Exit</span>
          </button>

          {/* Mid-test live 3-voice mode switcher */}
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Voice prompt mode">
            {VOICE_MODE_OPTIONS.map((vm) => (
              <button
                key={vm.id}
                type="button"
                data-testid={`diagnostic-voice-mid-${vm.id}`}
                aria-pressed={voiceMode === vm.id}
                onClick={() => {
                  voiceModeRef.current = vm.id;
                  setVoiceMode(vm.id);
                  if (speakTimerRef.current !== null) {
                    window.clearTimeout(speakTimerRef.current);
                    speakTimerRef.current = null;
                  }
                  if (currentItem && !feedback) {
                    speakPromptForItem(currentItem, vm.id);
                  }
                }}
                className={`qv-btn min-h-[34px] rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                  voiceMode === vm.id
                    ? 'border-[#1C1917] bg-[#1C1917] text-white'
                    : 'border-[#E5DFD3] bg-white text-[#57534E]'
                }`}
              >
                {vm.shortLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Main Exam Card */}
        <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-5 sm:p-6 shadow-[0_6px_0_#1C1917] space-y-4">
          {/* Header + Progress Bar */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#1C1917]">
                {selectedMode === 'quick' ? '🩺 Quick Check' : isReviewBoostRun ? '🔥 Retest Unverified Words' : '🏁 Full Level Sweep'} ·{' '}
                {activeBeeMeta.bees} {activeBeeMeta.label}
              </h1>
              <span className="rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-3 py-0.5 text-xs font-extrabold text-[#6D28D9] tabular-nums">
                Word {currentIdx + 1} / {items.length}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#E5DFD3] bg-[#FAF8F4]">
              <div
                className="h-full rounded-full bg-[#2563EB] transition-all duration-200"
                style={{ width: `${Math.max(4, progressPct)}%` }}
              />
            </div>
          </div>

          {/* Prompt & Audio Controls Area */}
          <div className="rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF8F4] p-4 space-y-3 text-center">
            {voiceMode === 'zh-prompt' ? (
              <>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#B45309]">
                  🇹🇼 CHINESE → SPELL ENGLISH · Hear Chinese meaning, spell the English word
                </div>
                {currentZhMeaning && (
                  <div
                    data-testid="diagnostic-zh-prompt"
                    className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]"
                  >
                    「{currentZhMeaning}」
                  </div>
                )}
                <div
                  data-testid="diagnostic-zh-disambiguation"
                  className="inline-flex items-center gap-2 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-1 font-mono text-xs sm:text-sm font-extrabold text-[#92400E]"
                >
                  <span>
                    {currentItem.word[0]?.toUpperCase()}{' '}
                    {Array.from(currentItem.word.slice(1))
                      .map((ch) => (ch === ' ' || ch === '-' ? ch : '_'))
                      .join(' ')}
                  </span>
                  <span className="font-sans text-xs text-[#B45309]">
                    ({currentItem.word.length} letters)
                  </span>
                </div>
                <p className="text-xs font-bold text-[#57534E]">
                  {currentItem.definition} · <span className="text-[#065F46]">{posMeta.label}</span>
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {currentZhMeaning && (
                    <button
                      type="button"
                      data-testid="diagnostic-speak-zh-btn"
                      onClick={() => audioService.speak(currentZhMeaning, 'zh-TW', 0.92)}
                      className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-4 py-1.5 text-xs sm:text-sm font-extrabold text-[#1C1917]"
                    >
                      <Volume2 className="h-4 w-4" />
                      <span>Hear Chinese Again</span>
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid="diagnostic-speak-en-btn"
                    onClick={() => audioService.speak(currentItem.word, 'en-US', 0.9)}
                    className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-1.5 text-xs sm:text-sm font-extrabold text-white"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>🇺🇸 Hear English</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => audioService.speak(currentItem.word, 'en-US', 0.72)}
                    className="qv-btn inline-flex min-h-[42px] items-center gap-1 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 text-xs font-extrabold text-[#1D4ED8]"
                  >
                    <span>🐢 Slow</span>
                  </button>
                </div>
              </>
            ) : voiceMode === 'bilingual' ? (
              <>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#1D4ED8]">
                  🇹🇼🇺🇸 BILINGUAL HELPER · Hear English + see Chinese meaning
                </div>
                {currentZhMeaning && (
                  <div
                    data-testid="diagnostic-zh-prompt"
                    className="inline-flex items-center gap-2 rounded-2xl border-2 border-[#FDE68A] bg-[#FFFBEB] px-4 py-1.5"
                  >
                    <span className="font-display text-lg sm:text-xl font-extrabold text-[#92400E]">
                      🇹🇼 {currentZhMeaning}
                    </span>
                    <button
                      type="button"
                      aria-label="Speak Chinese meaning"
                      onClick={() => audioService.speak(currentZhMeaning, 'zh-TW', 0.92)}
                      className="qv-btn inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#F59E0B] bg-white text-[#B45309]"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
                <p className="text-xs font-bold text-[#44403C]">
                  {currentItem.definition} · <span className="text-[#065F46]">{posMeta.label}</span>
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    data-testid="diagnostic-speak-en-btn"
                    onClick={() => audioService.speak(currentItem.word, 'en-US', 0.9)}
                    className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-1.5 text-xs sm:text-sm font-extrabold text-white"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>Listen Again</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => audioService.speak(currentItem.word, 'en-US', 0.72)}
                    className="qv-btn inline-flex min-h-[42px] items-center gap-1 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 text-xs font-extrabold text-[#1D4ED8]"
                  >
                    <span>🐢 Slow (0.72×)</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6D28D9]">
                  🇺🇸 SCRIPPS ENGLISH-ONLY STAGE
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    data-testid="diagnostic-speak-en-btn"
                    onClick={() => audioService.speak(currentItem.word, 'en-US', 0.9)}
                    className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-5 py-2 text-sm font-extrabold text-white"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>Listen to Word</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => audioService.speak(currentItem.word, 'en-US', 0.72)}
                    className="qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-2 text-xs font-extrabold text-[#1D4ED8]"
                  >
                    <span>🐢 Slow (0.72×)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEnClues((v) => !v)}
                    className="qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-2xl border border-[#DDD6FE] bg-[#F5F3FF] px-3.5 py-2 text-xs font-extrabold text-[#6D28D9]"
                  >
                    <HelpCircle className="h-4 w-4" />
                    <span>{showEnClues ? 'Hide Clues' : 'Ask Pronouncer'}</span>
                  </button>
                </div>
                {showEnClues && (
                  <div className="rounded-xl border border-[#DDD6FE] bg-white p-3 text-left text-xs space-y-1">
                    <p className="font-bold text-[#1C1917]">
                      📖 Definition: {currentItem.definition}
                    </p>
                    <p className="font-semibold text-[#57534E]">
                      🏷️ {posMeta.label} · {originGuide.emoji} {originGuide.label}
                    </p>
                    <p className="font-semibold text-[#57534E]">💬 &ldquo;{safeSentence}&rdquo;</p>
                  </div>
                )}
              </>
            )}

            {/* Non-spoiler sentence clue for bilingual & zh-prompt */}
            {voiceMode !== 'en-only' && (
              <p className="text-[11px] font-semibold text-[#78716C]">
                Example: &ldquo;{safeSentence}&rdquo; · {originGuide.emoji} {originGuide.label}
              </p>
            )}
          </div>

          {/* Feedback Banner */}
          {feedback ? (
            <div
              data-testid="diagnostic-question-feedback"
              className={`rounded-2xl border-2 p-4 space-y-2.5 ${
                feedback.correct
                  ? 'border-[#34D399] bg-[#ECFDF5]'
                  : 'border-[#FDBA74] bg-[#FFF7ED]'
              }`}
            >
              {feedback.correct ? (
                <div className="flex items-center gap-2 text-sm sm:text-base font-extrabold text-[#047857]">
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  <span>
                    Awesome! &ldquo;{currentItem.word}&rdquo; ({currentItem.syllables})
                    {currentZhMeaning ? ` · ${currentZhMeaning}` : ''}
                  </span>
                </div>
              ) : (
                <>
                  <div className="flex items-start gap-2">
                    <XCircle className="h-5 w-5 shrink-0 text-[#EA580C] mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-sm font-extrabold text-[#9A3412]">
                        {feedback.skipped
                          ? 'Added to 🟠 Needs Review — remember this spelling:'
                          : `You spelled "${feedback.attempt}" — added to 🟠 Needs Review:`}
                      </p>
                      <div className="font-display text-2xl font-extrabold text-[#1C1917]">
                        {trickyParts.before}
                        {trickyParts.match && (
                          <mark className="rounded bg-[#FDE68A] px-1 text-[#92400E]">
                            {trickyParts.match}
                          </mark>
                        )}
                        {trickyParts.after}{' '}
                        <span className="text-xs font-extrabold text-[#78716C]">
                          ({currentItem.syllables})
                        </span>
                      </div>
                      {currentZhMeaning && (
                        <p className="text-xs font-extrabold text-[#B45309]">
                          🇹🇼 {currentZhMeaning}
                        </p>
                      )}
                      <p className="text-xs font-semibold text-[#78350F]">
                        💡 {currentItem.memoryTip}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="diagnostic-next-after-wrong"
                    onClick={() => advanceQuestion(outcomes)}
                    className="qv-btn w-full min-h-[46px] rounded-2xl border-2 border-[#1C1917] bg-[#EA580C] px-4 py-2 font-display text-sm font-extrabold text-white inline-flex items-center justify-center gap-1.5"
                  >
                    <span>
                      {currentIdx + 1 >= items.length ? 'See Results' : 'Got It, Next Word'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
          ) : (
            /* Input Area (Tiles or Keyboard, zero HTML form elements) */
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#57534E]">
                  Spell the Word ({currentItem.word.length} letters)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setInputMode((m) => (m === 'tiles' ? 'keyboard' : 'tiles'));
                    setPickedTileIndices([]);
                    setTypedText('');
                  }}
                  className="qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-extrabold text-[#57534E]"
                >
                  <Keyboard className="h-3.5 w-3.5" />
                  <span>{inputMode === 'tiles' ? 'Use Keyboard' : 'Use Letter Tiles'}</span>
                </button>
              </div>

              {inputMode === 'tiles' ? (
                <div className="space-y-3">
                  {/* Live Assembled Answer Box */}
                  <div
                    data-testid="diagnostic-answer-display"
                    className="min-h-[54px] rounded-2xl border-2 border-[#1C1917] bg-[#FAF8F4] px-4 py-2.5 flex items-center justify-center font-display text-2xl font-extrabold tracking-widest text-[#1C1917]"
                  >
                    {currentAnswer || (
                      <span className="text-sm font-bold tracking-normal text-[#A8A29E]">
                        Tap the letter tiles below to spell...
                      </span>
                    )}
                  </div>

                  {/* Letter Tiles */}
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {tiles.map((letter, idx) => {
                      const used = pickedTileIndices.includes(idx);
                      return (
                        <button
                          key={`${currentItem.id}-t-${idx}`}
                          type="button"
                          disabled={used}
                          onClick={() => handleTapTile(idx)}
                          className={`qv-btn h-12 w-12 rounded-2xl border-2 font-display text-lg font-extrabold uppercase transition-all ${
                            used
                              ? 'border-[#E5DFD3] bg-[#F3EFE7] text-[#D6D3D1] scale-95'
                              : 'border-[#1C1917] bg-white text-[#1C1917] shadow-[0_3px_0_#1C1917]'
                          }`}
                        >
                          {letter}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={pickedTileIndices.length === 0}
                      onClick={handleUndoTile}
                      className="qv-btn inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#E5DFD3] bg-white px-3 py-1 text-xs font-extrabold text-[#57534E] disabled:opacity-40"
                    >
                      <Delete className="h-3.5 w-3.5" />
                      <span>Undo</span>
                    </button>
                    <button
                      type="button"
                      disabled={pickedTileIndices.length === 0}
                      onClick={handleClearInput}
                      className="qv-btn inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#E5DFD3] bg-white px-3 py-1 text-xs font-extrabold text-[#57534E] disabled:opacity-40"
                    >
                      <span>Clear</span>
                    </button>
                  </div>
                </div>
              ) : (
                <input
                  type="text"
                  data-testid="diagnostic-keyboard-input"
                  aria-label="Type your spelling answer"
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={typedText}
                  onFocus={(e) => handleFocus(e.currentTarget)}
                  onBlur={handleBlur}
                  onChange={(e) => setTypedText(e.target.value.replace(/[^a-zA-Z]/g, ''))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && currentAnswer.trim()) {
                      e.preventDefault();
                      handleSubmitSpelling();
                    }
                  }}
                  placeholder="Type your spelling..."
                  className="w-full rounded-2xl border-2 border-[#1C1917] bg-[#FAF8F4] px-4 py-3 text-center font-display text-2xl font-extrabold tracking-wider text-[#1C1917] focus:bg-white focus:outline-none"
                />
              )}

              {/* Submit & Skip Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  data-testid="diagnostic-submit-btn"
                  disabled={!currentAnswer.trim()}
                  onClick={handleSubmitSpelling}
                  className="qv-btn sm:col-span-2 min-h-[50px] rounded-2xl border-3 border-[#1C1917] bg-[#059669] px-5 py-2.5 font-display text-base font-extrabold text-white shadow-[0_4px_0_#065F46] disabled:opacity-40"
                >
                  Check Spelling
                </button>
                <button
                  type="button"
                  data-testid="diagnostic-skip-btn"
                  onClick={handleRevealSkip}
                  className="qv-btn min-h-[50px] rounded-2xl border-2 border-[#FED7AA] bg-[#FFF7ED] px-3 py-2 font-display text-xs font-extrabold text-[#C2410C]"
                >
                  I Don&apos;t Know (Show)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ═══════════ PHASE A: SETUP LOBBY ═══════════
  return (
    <div data-testid="spelling-diagnostic-setup" className="mx-auto max-w-4xl space-y-4 pb-10">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleSafeExit}
          className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-white px-3.5 py-1.5 text-xs sm:text-sm font-extrabold text-[#57534E]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Spelling Bee</span>
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-1 text-xs font-extrabold text-[#92400E] tabular-nums">
          <Coins className="h-3.5 w-3.5 text-[#D97706]" />
          <span>
            Daily Test Cap Left: {remainingDailyCap}/{SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP} Tokens
          </span>
        </div>
      </div>

      {/* Main Setup Container */}
      <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-5 sm:p-6 shadow-[0_6px_0_#1C1917] space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-7 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-3 py-0.5 text-[11px] font-extrabold text-[#6D28D9]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>SPELLING TEST &amp; FULL CHALLENGE · FIND TRICKY WORDS FAST</span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
              🎯 Spelling Bee Level Test &amp; Full Sweep
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-[#57534E]">
              Spot which words you need to practice instead of drilling everything! Sweep an entire level in{' '}
              <strong>no-repeat batches</strong> with <strong>3 voice modes</strong> — reach{' '}
              <strong>85%</strong> for the Level Trophy and <strong>95%</strong> for the Golden Crown!
            </p>
          </div>

          <div className="lg:col-span-5">
            <SpellingDiagnosticSvg
              level={selectedLevel}
              testedCount={activeSummary.testedCount}
              verifiedCount={activeSummary.verifiedCount}
              totalWords={activeSummary.totalWords}
              testedPct={activeSummary.testedPct}
              verifiedPct={activeSummary.verifiedPct}
              earnedTier={activeSummary.earnedTier}
              mode={activeSummary.earnedTier ? 'certified' : selectedMode}
            />
          </div>
        </div>

        {/* Step 1: Select Bee Level */}
        <div className="space-y-2">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#57534E]">
            Step 1 · Choose Bee Level (One / Two / Three Bee)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {BEE_LEVELS.map((lvl) => {
              const meta = BEE_LEVEL_META[lvl];
              const m = levelSummaries[lvl];
              const selected = selectedLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  data-testid={`diagnostic-level-${lvl}`}
                  aria-pressed={selected}
                  onClick={() => handleSelectLevel(lvl)}
                  className={`qv-btn rounded-2xl border-2 p-3.5 text-left space-y-1.5 transition-all ${
                    selected
                      ? 'border-[#1C1917] bg-[#FFFBEB] shadow-[0_4px_0_#1C1917]'
                      : 'border-[#E5DFD3] bg-[#FAF8F4]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display text-sm font-extrabold text-[#1C1917]">
                      {meta.bees} {meta.label}
                    </span>
                    <span className="text-[11px] font-extrabold text-[#78716C] tabular-nums">
                      {m.totalWords} words
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 text-[11px] font-extrabold tabular-nums">
                    <span className="text-[#2563EB]">Tested {m.testedPct}%</span>
                    <span className="text-[#A8A29E]">·</span>
                    <span className="text-[#059669]">Verified {m.verifiedPct}%</span>
                    {m.earnedTier === 'crown' && <span>👑</span>}
                    {m.earnedTier === 'trophy' && <span>🏅</span>}
                  </div>
                  <div className="text-[10px] font-bold text-[#78716C]">
                    {m.untestedCount > 0
                      ? `${m.untestedCount} new words left to test`
                      : m.earnedTier === 'crown'
                        ? '👑 Highest Golden Crown earned!'
                        : `All tested! Spell ${Math.max(0, (m.earnedTier === 'trophy' ? m.crownTargetCount : m.trophyTargetCount) - m.verifiedCount)} more cleanly to upgrade`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Mode Selection (Full Sweep vs Quick Check) */}
        <div className="space-y-2">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#57534E]">
            Step 2 · Choose Test Mode
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <button
              type="button"
              data-testid="diagnostic-mode-sweep"
              aria-pressed={selectedMode === 'sweep'}
              onClick={() => setSelectedMode('sweep')}
              className={`qv-btn rounded-2xl border-2 p-4 text-left space-y-1 ${
                selectedMode === 'sweep'
                  ? 'border-[#2563EB] bg-[#EFF6FF] shadow-[0_4px_0_#1D4ED8]'
                  : 'border-[#E5DFD3] bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm sm:text-base font-extrabold text-[#1E3A8A]">
                  🏁 Full Level Sweep (No Repeats)
                </span>
                <span className="rounded-full bg-[#2563EB] px-2 py-0.5 text-[10px] font-extrabold text-white">
                  {activeSummary.earnedTier === 'crown'
                    ? '👑 Crowned'
                    : activeSummary.earnedTier === 'trophy'
                      ? 'Go for Crown'
                      : 'Earn Trophy'}
                </span>
              </div>
              <p className="text-xs font-semibold text-[#1E40AF]">
                {(() => {
                  const activeUnverified = Math.max(
                    0,
                    activeSummary.totalWords - activeSummary.verifiedCount,
                  );
                  if (activeSummary.untestedCount > 0) {
                    return `Tests only new words you haven't tried yet. Finish the level to unlock the Trophy (+${BEE_MASTERY_TROPHY_BONUS[selectedLevel]}) and Crown (+${BEE_MASTERY_CROWN_UPGRADE_BONUS})!`;
                  }
                  if (activeUnverified > 0) {
                    if (activeSummary.earnedTier === 'crown') {
                      return `You've earned the Crown! Next batches focus on your ${activeUnverified} remaining unverified words toward 100%!`;
                    }
                    if (activeSummary.earnedTier === 'trophy') {
                      return `You've earned the Trophy! Next batches focus on your ${activeUnverified} remaining words to upgrade to the Golden Crown!`;
                    }
                    return `All words tested! Next batches focus on your ${activeUnverified} remaining words to unlock your Trophy & Crown!`;
                  }
                  return 'You have verified every single word in this level! Play a Champion Review round to stay sharp.';
                })()}
              </p>
            </button>

            <button
              type="button"
              data-testid="diagnostic-mode-quick"
              aria-pressed={selectedMode === 'quick'}
              onClick={() => setSelectedMode('quick')}
              className={`qv-btn rounded-2xl border-2 p-4 text-left space-y-1 ${
                selectedMode === 'quick'
                  ? 'border-[#7C3AED] bg-[#F5F3FF] shadow-[0_4px_0_#5B21B6]'
                  : 'border-[#E5DFD3] bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm sm:text-base font-extrabold text-[#4C1D95]">
                  🩺 Quick Check
                </span>
                {activeSummary.bestQuickPct > 0 && (
                  <span className="rounded-full bg-[#7C3AED] px-2 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
                    Best {activeSummary.bestQuickPct}%
                  </span>
                )}
              </div>
              <p className="text-xs font-semibold text-[#5B21B6]">
                Samples words across every origin rule for a fast check-in (practice snapshot — finish Full Sweep to earn the Trophy).
              </p>
            </button>
          </div>
        </div>

        {/* Step 3: Session Size Limit (10/15/20/25/30) + Voice Mode */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF8F4] p-4 space-y-2.5">
            <div className="text-xs font-extrabold text-[#1C1917]">
              Step 3 · Words Per Batch (saved automatically)
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {SPELLING_SESSION_SIZE_OPTIONS.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  data-testid={`diagnostic-size-${sz}`}
                  aria-pressed={localSessionSize === sz}
                  onClick={() => handleSelectSessionSize(sz)}
                  className={`qv-btn min-h-[38px] min-w-[54px] rounded-xl border-2 px-3 py-1 font-display text-xs sm:text-sm font-extrabold tabular-nums ${
                    localSessionSize === sz
                      ? 'border-[#1C1917] bg-[#1C1917] text-white'
                      : 'border-[#E5DFD3] bg-white text-[#57534E]'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
            <p
              data-testid="diagnostic-sweep-estimate"
              className="text-xs font-bold text-[#1D4ED8]"
            >
              {activeSummary.untestedCount > 0
                ? `📅 ${activeSummary.untestedCount} new words left → at ${localSessionSize}/batch, about ${remainingSweepSessions} session${remainingSweepSessions === 1 ? '' : 's'} to sweep the whole level!`
                : `🎉 All ${activeSummary.totalWords} words in this level have been tested!`}
            </p>
          </div>

          <div className="rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF8F4] p-4 space-y-2.5">
            <div className="text-xs font-extrabold text-[#1C1917]">
              Step 4 · Voice Prompt Mode (switch anytime mid-test)
            </div>
            <div className="space-y-1.5">
              {VOICE_MODE_OPTIONS.map((vm) => (
                <button
                  key={vm.id}
                  type="button"
                  data-testid={`diagnostic-voice-${vm.id}`}
                  aria-pressed={voiceMode === vm.id}
                  onClick={() => setVoiceMode(vm.id)}
                  className={`qv-btn w-full rounded-xl border-2 px-3 py-2 text-left transition-all ${
                    voiceMode === vm.id
                      ? 'border-[#1C1917] bg-white shadow-[0_2px_0_#1C1917]'
                      : 'border-[#E5DFD3] bg-white/60'
                  }`}
                >
                  <div className="text-xs font-extrabold text-[#1C1917]">{vm.title}</div>
                  <div className="text-[11px] font-semibold text-[#57534E]">{vm.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Trophy & Crown Rewards + Big Launch Button */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-2xl border-2 border-[#FDE68A] bg-[#FFFBEB] p-4">
          <div className="space-y-0.5 text-xs font-bold text-[#78350F]">
            <div className="inline-flex items-center gap-1 font-extrabold text-[#92400E]">
              <Trophy className="h-4 w-4 text-[#D97706]" />
              <span>Trophy &amp; Crown Rewards ({activeBeeMeta.label})</span>
            </div>
            <p>
              Sweep all words with ≥ {BEE_MASTERY_TROPHY_PCT}% ({activeSummary.trophyTargetCount}{' '}
              words) verified for 🏅 Trophy +{BEE_MASTERY_TROPHY_BONUS[selectedLevel]} Tokens; ≥ {BEE_MASTERY_CROWN_PCT}% (
              {activeSummary.crownTargetCount} words) for 👑 Crown +{BEE_MASTERY_CROWN_UPGRADE_BONUS} more!
            </p>
          </div>

          <button
            type="button"
            data-testid="diagnostic-start-btn"
            onClick={() => launchSession(selectedLevel, selectedMode, localSessionSize)}
            className="qv-btn shrink-0 min-h-[52px] rounded-2xl border-3 border-[#1C1917] bg-[#059669] px-6 py-3 font-display text-base font-extrabold text-white shadow-[0_4px_0_#065F46] inline-flex items-center justify-center gap-2"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>
              {selectedMode === 'quick'
                ? `Start Quick Check (up to ${localSessionSize})`
                : activeSummary.untestedCount > 0
                  ? `Start New Batch (up to ${localSessionSize})`
                  : activeSummary.verifiedCount < activeSummary.totalWords
                    ? `Retest Missed Words (up to ${localSessionSize})`
                    : `Champion Review (up to ${localSessionSize})`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
