import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Coins,
  Delete,
  Flame,
  Keyboard,
  Play,
  RotateCcw,
  ShoppingBag,
  Trophy,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { audioService } from '../../core/audio';
import {
  BEE_LEVEL_META,
  SPELLING_ORIGIN_GUIDES,
  type SpellingBeeLevel,
} from '../../subjects/english/spellingOrigins';
import { getSpellingSetsByBeeLevel } from '../../subjects/english/spellingSets';
import {
  buildSpellingLetterTiles,
  SPELL_OFF_DAILY_TOKEN_CAP,
  SPELL_OFF_DURATION_SEC,
  type SpellingItem,
} from '../../subjects/english/spellingTypes';
import { CollectibleArt } from '../artwork/CollectibleArt';
import { SpellingStageSvg } from '../artwork/SpellingStageSvg';
import { useKeyboardSafeArea } from '../hooks/useKeyboardSafeArea';

export type SpellOffTierFilter = SpellingBeeLevel | 'all';

export interface SpellOffCompletionResult {
  tokensAwarded: number;
  remainingDailyCap: number;
  isNewBest: boolean;
}

export interface SpellOffCompletionPayload {
  correctCount: number;
  attemptedCount: number;
  bestStreak: number;
  tierFilter: SpellOffTierFilter;
  outcomes?: { word: string; firstTryCorrect: boolean }[];
}

interface SpellOffViewProps {
  equippedCollectibleId: string;
  isAvatarShiny?: boolean;
  bestScore: number;
  todayTokensEarned: number;
  onFinish: (payload: SpellOffCompletionPayload) => SpellOffCompletionResult;
  onExit: () => void;
  onGoToMarket: () => void;
}

function shuffleWords(items: readonly SpellingItem[], seed: number): SpellingItem[] {
  const arr = [...items];
  let s = ((seed | 0) * 1664525 + 1013904223) >>> 0;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const SpellOffView: React.FC<SpellOffViewProps> = ({
  equippedCollectibleId,
  isAvatarShiny = false,
  bestScore,
  todayTokensEarned,
  onFinish,
  onExit,
  onGoToMarket,
}) => {
  const [phase, setPhase] = useState<'lobby' | 'playing' | 'summary'>('lobby');
  const [tierFilter, setTierFilter] = useState<SpellOffTierFilter>('all');
  const [inputMode, setInputMode] = useState<'tiles' | 'keyboard'>('tiles');
  const [runSeed, setRunSeed] = useState(1);

  const [deck, setDeck] = useState<SpellingItem[]>([]);
  const [wordIdx, setWordIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(SPELL_OFF_DURATION_SEC);
  const [timerPaused, setTimerPaused] = useState(false);

  const [typedText, setTypedText] = useState('');
  const [pickedTileIndices, setPickedTileIndices] = useState<number[]>([]);
  const [correctCount, setCorrectCount] = useState(0);
  const [attemptedCount, setAttemptedCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [missedWords, setMissedWords] = useState<SpellingItem[]>([]);
  const [feedback, setFeedback] = useState<
    | { kind: 'correct'; word: string }
    | { kind: 'wrong'; word: string; syllables: string; attempt: string; tip: string }
    | null
  >(null);

  const [summaryResult, setSummaryResult] = useState<SpellOffCompletionResult | null>(null);

  const submittingRef = useRef(false);
  const completedRef = useRef(false);
  const pauseTimerRef = useRef<number | null>(null);
  const correctRef = useRef(0);
  const attemptedRef = useRef(0);
  const bestStreakRef = useRef(0);
  const outcomesRef = useRef<{ word: string; firstTryCorrect: boolean }[]>([]);

  const { bottomPaddingPx, handleFocus, handleBlur } = useKeyboardSafeArea();

  const poolsByTier = useMemo(() => {
    const one = getSpellingSetsByBeeLevel('one-bee').flatMap((s) => s.items);
    const two = getSpellingSetsByBeeLevel('two-bee').flatMap((s) => s.items);
    const three = getSpellingSetsByBeeLevel('three-bee').flatMap((s) => s.items);
    const all = [...one, ...two, ...three];
    return { 'one-bee': one, 'two-bee': two, 'three-bee': three, all };
  }, []);

  const currentItem = deck.length > 0 ? deck[wordIdx % deck.length] : null;
  const tiles = useMemo(
    () => (currentItem ? buildSpellingLetterTiles(currentItem.word, wordIdx + runSeed * 13) : []),
    [currentItem, wordIdx, runSeed],
  );

  const clearPauseTimer = useCallback(() => {
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearPauseTimer();
      audioService.stopSpeech();
    };
  }, [clearPauseTimer]);

  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const finishSpellOff = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    clearPauseTimer();
    audioService.stopSpeech();

    const result = onFinishRef.current({
      correctCount: correctRef.current,
      attemptedCount: attemptedRef.current,
      bestStreak: bestStreakRef.current,
      tierFilter,
      outcomes: [...outcomesRef.current],
    });
    setSummaryResult(result);
    if (result.tokensAwarded > 0) audioService.playChest();
    else audioService.playCorrect(2);
    setPhase('summary');
  }, [clearPauseTimer, tierFilter]);

  // 90-second countdown interval (strictly paused during 1.5s wrong-answer review lock)
  useEffect(() => {
    if (phase !== 'playing' || timerPaused) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, timerPaused]);

  // Trigger completion cleanly via React effect when countdown reaches 0 (never fires after unmount)
  useEffect(() => {
    if (phase === 'playing' && secondsLeft === 0) {
      finishSpellOff();
    }
  }, [phase, secondsLeft, finishSpellOff]);

  const speakCurrentWord = useCallback((item: SpellingItem | null, slow = false) => {
    if (!item) return;
    audioService.speak(item.word, 'en-US', slow ? 0.72 : 0.94);
  }, []);

  const handleStart = () => {
    const pool = poolsByTier[tierFilter];
    if (pool.length === 0) return;

    const nextSeed = runSeed + 1;
    const shuffled = shuffleWords(pool, nextSeed * 97 + Date.now() % 1000);
    setRunSeed(nextSeed);
    setDeck(shuffled);
    setWordIdx(0);
    setSecondsLeft(SPELL_OFF_DURATION_SEC);
    setTimerPaused(false);
    setTypedText('');
    setPickedTileIndices([]);
    setCorrectCount(0);
    setAttemptedCount(0);
    setStreak(0);
    setBestStreak(0);
    setMissedWords([]);
    setFeedback(null);
    setSummaryResult(null);

    correctRef.current = 0;
    attemptedRef.current = 0;
    bestStreakRef.current = 0;
    outcomesRef.current = [];
    submittingRef.current = false;
    completedRef.current = false;

    setPhase('playing');
    audioService.playToken();
    if (shuffled[0]) {
      audioService.speak(shuffled[0].word, 'en-US', 0.94);
    }
  };

  const handleSafeExit = () => {
    clearPauseTimer();
    audioService.stopSpeech();
    onExit();
  };

  const currentAnswer =
    inputMode === 'tiles'
      ? pickedTileIndices.map((idx) => tiles[idx] ?? '').join('')
      : typedText.trim().toLowerCase();

  const advanceToNextWord = useCallback(
    (nextIndex: number) => {
      setWordIdx(nextIndex);
      setTypedText('');
      setPickedTileIndices([]);
      setFeedback(null);
      setTimerPaused(false);
      submittingRef.current = false;
      const nextWord = deck[nextIndex % deck.length];
      if (nextWord && !completedRef.current) {
        audioService.speak(nextWord.word, 'en-US', 0.94);
      }
    },
    [deck],
  );

  const handleSubmit = () => {
    if (
      phase !== 'playing' ||
      secondsLeft <= 0 ||
      !currentItem ||
      submittingRef.current ||
      feedback !== null ||
      completedRef.current
    ) {
      return;
    }
    const candidate = currentAnswer.trim().toLowerCase();
    if (!candidate) return;
    submittingRef.current = true;
    audioService.stopSpeech();

    const nextAttempted = attemptedRef.current + 1;
    attemptedRef.current = nextAttempted;
    setAttemptedCount(nextAttempted);

    if (candidate === currentItem.word.toLowerCase()) {
      outcomesRef.current.push({ word: currentItem.word, firstTryCorrect: true });
      const nextCorrect = correctRef.current + 1;
      const nextStreak = streak + 1;
      const nextBestStreak = Math.max(bestStreakRef.current, nextStreak);
      correctRef.current = nextCorrect;
      bestStreakRef.current = nextBestStreak;

      setCorrectCount(nextCorrect);
      setStreak(nextStreak);
      setBestStreak(nextBestStreak);
      setFeedback({ kind: 'correct', word: currentItem.word });
      audioService.playCorrect(nextStreak);

      pauseTimerRef.current = window.setTimeout(() => {
        advanceToNextWord(wordIdx + 1);
      }, 420);
    } else {
      outcomesRef.current.push({ word: currentItem.word, firstTryCorrect: false });
      // Anti-cheat lock: pause 90s timer for 1.5s while displaying correct spelling & syllables
      setTimerPaused(true);
      setStreak(0);
      setMissedWords((prev) =>
        prev.some((w) => w.id === currentItem.id) ? prev : [...prev, currentItem],
      );
      setFeedback({
        kind: 'wrong',
        word: currentItem.word,
        syllables: currentItem.syllables,
        attempt: candidate,
        tip: currentItem.memoryTip,
      });
      audioService.playNudge();

      pauseTimerRef.current = window.setTimeout(() => {
        advanceToNextWord(wordIdx + 1);
      }, 1500);
    }
  };

  const handleTapTile = (tileIdx: number) => {
    if (feedback || pickedTileIndices.includes(tileIdx) || !currentItem) return;
    if (pickedTileIndices.length >= currentItem.word.length + 2) return;
    setPickedTileIndices((prev) => [...prev, tileIdx]);
    audioService.playToken();
  };

  const remainingCapToday = Math.max(0, SPELL_OFF_DAILY_TOKEN_CAP - todayTokensEarned);

  // ═══════════ LOBBY VIEW ═══════════
  if (phase === 'lobby') {
    const tierCards: {
      id: SpellOffTierFilter;
      label: string;
      bees: string;
      desc: string;
      count: number;
      accent: string;
      bg: string;
    }[] = [
      {
        id: 'one-bee',
        label: 'One Bee',
        bees: '🐝',
        desc: 'Grades 2–3 · Phonics & core patterns',
        count: poolsByTier['one-bee'].length,
        accent: '#059669',
        bg: '#ECFDF5',
      },
      {
        id: 'two-bee',
        label: 'Two Bee',
        bees: '🐝🐝',
        desc: 'Grades 4–5 · School bee power words',
        count: poolsByTier['two-bee'].length,
        accent: '#D97706',
        bg: '#FFFBEB',
      },
      {
        id: 'three-bee',
        label: 'Three Bee',
        bees: '🐝🐝🐝',
        desc: 'Championship world origins & finals',
        count: poolsByTier['three-bee'].length,
        accent: '#7C3AED',
        bg: '#F5F3FF',
      },
      {
        id: 'all',
        label: 'All-Star Mix',
        bees: '🌟',
        desc: 'Full Scripps-style mixed deck',
        count: poolsByTier.all.length,
        accent: '#2563EB',
        bg: '#EFF6FF',
      },
    ];

    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleSafeExit}
            className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-2xl border-2 border-[#E5DFD3] bg-white px-3 py-1.5 text-xs sm:text-sm font-extrabold text-[#57534E]"
          >
            <X className="h-4 w-4" />
            <span>Exit</span>
          </button>
          <span className="rounded-full bg-[#FEF3C7] border border-[#FDE68A] px-3 py-1 text-xs font-extrabold text-[#92400E] tabular-nums">
            Today&apos;s Cap: {todayTokensEarned} / {SPELL_OFF_DAILY_TOKEN_CAP} Tokens
          </span>
        </div>

        <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-5 sm:p-6 shadow-[0_6px_0_#1C1917] space-y-5">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-3 py-1 text-xs font-extrabold text-[#B45309]">
              <Zap className="h-3.5 w-3.5" />
              <span>SCRIPPS TIEBREAKER CHALLENGE · 90 秒閃電加賽</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
              ⚡ 90-Second Spell-Off
            </h1>
            <p className="text-sm font-semibold text-[#57534E]">
              Spell as many words as you can in 90 seconds! Wrong answers pause the clock for 1.5s
              so you see the syllables clearly.
            </p>
          </div>

          <SpellingStageSvg
            status="idle"
            beeLevel={tierFilter === 'all' ? 'all-star' : tierFilter}
            roundBadge="90 SEC"
          />

          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3">
              <div className="text-xs font-bold text-[#92400E]">Personal Best</div>
              <div className="font-display text-2xl font-extrabold text-[#D97706] tabular-nums">
                🏆 {bestScore} words
              </div>
            </div>
            <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-3">
              <div className="text-xs font-bold text-[#1E40AF]">Tokens Left Today</div>
              <div className="font-display text-2xl font-extrabold text-[#2563EB] tabular-nums">
                +{remainingCapToday}
              </div>
            </div>
          </div>

          {/* Tier Selection */}
          <div className="space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#57534E]">
              1. Pick Bee Difficulty
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {tierCards.map((tc) => {
                const disabled = tc.count === 0;
                const selected = tierFilter === tc.id;
                return (
                  <button
                    key={tc.id}
                    type="button"
                    disabled={disabled}
                    aria-pressed={selected}
                    onClick={() => setTierFilter(tc.id)}
                    className={`qv-btn rounded-2xl border-2 p-3 text-left transition-all ${
                      disabled
                        ? 'border-[#E5DFD3] bg-[#F5F5F4] opacity-55 cursor-not-allowed'
                        : selected
                          ? 'border-[#1C1917] shadow-[0_3px_0_#1C1917]'
                          : 'border-[#E5DFD3] bg-white hover:border-[#A8A29E]'
                    }`}
                    style={selected && !disabled ? { backgroundColor: tc.bg } : undefined}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-extrabold text-[#1C1917]">
                        {tc.bees} {tc.label}
                      </span>
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums"
                        style={{
                          backgroundColor: disabled ? '#E7E5E4' : tc.bg,
                          color: disabled ? '#78716C' : tc.accent,
                        }}
                      >
                        {disabled ? 'Coming Soon' : `${tc.count} words`}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-[#57534E]">{tc.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Input Mode */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5DFD3] bg-[#FAF8F4] px-4 py-2.5">
            <span className="text-xs font-extrabold text-[#57534E]">2. Input Style</span>
            <div className="inline-flex rounded-xl border border-[#1C1917] bg-white p-0.5">
              <button
                type="button"
                aria-pressed={inputMode === 'tiles'}
                onClick={() => setInputMode('tiles')}
                className={`rounded-lg px-3 py-1 text-xs font-extrabold ${
                  inputMode === 'tiles' ? 'bg-[#FEF3C7] text-[#92400E]' : 'text-[#57534E]'
                }`}
              >
                Letter Tiles (iPad)
              </button>
              <button
                type="button"
                aria-pressed={inputMode === 'keyboard'}
                onClick={() => setInputMode('keyboard')}
                className={`rounded-lg px-3 py-1 text-xs font-extrabold ${
                  inputMode === 'keyboard' ? 'bg-[#EFF6FF] text-[#1D4ED8]' : 'text-[#57534E]'
                }`}
              >
                Keyboard
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={poolsByTier[tierFilter].length === 0}
            onClick={handleStart}
            className="qv-arcade-btn w-full min-h-[54px] rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] font-display text-lg font-extrabold text-[#1C1917] inline-flex items-center justify-center gap-2 disabled:opacity-50"
            style={{ borderBottomColor: '#B45309' }}
          >
            <Play className="h-5 w-5 fill-current" />
            <span>Start 90-Second Spell-Off!</span>
          </button>
        </div>
      </div>
    );
  }

  // ═══════════ SUMMARY VIEW ═══════════
  if (phase === 'summary') {
    const awarded = summaryResult?.tokensAwarded ?? 0;
    const acc = attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0;
    return (
      <div className="mx-auto max-w-xl">
        <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-6 shadow-[0_6px_0_#1C1917] text-center space-y-5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-3.5 py-1 text-xs font-extrabold text-[#B45309]">
            <Trophy className="h-4 w-4" />
            <span>
              {summaryResult?.isNewBest ? '🎉 NEW SPELL-OFF RECORD!' : '90-SECOND SPELL-OFF COMPLETE!'}
            </span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <CollectibleArt id={equippedCollectibleId} size={86} shiny={isAvatarShiny} />
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
              ⚡ {correctCount} Words Spelled!
            </h1>
            <p className="text-sm font-semibold text-[#57534E]">
              Best Streak: {bestStreak} · Accuracy: {acc}% ({correctCount}/{attemptedCount})
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-3.5">
              <p className="text-xs font-bold text-[#065F46]">Best Streak</p>
              <p className="font-display text-2xl font-extrabold text-[#059669] tabular-nums">
                🔥 {bestStreak}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FEF3C7] border border-[#FDE68A] p-3.5">
              <p className="text-xs font-bold text-[#92400E]">Tokens Awarded</p>
              <p className="font-display text-2xl font-extrabold text-[#D97706] tabular-nums inline-flex items-center gap-1">
                <Coins className="h-5 w-5" />+{awarded}
              </p>
            </div>
          </div>

          {missedWords.length > 0 && (
            <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-left space-y-1.5">
              <p className="text-xs font-extrabold text-[#92400E]">
                Words to Review ({missedWords.length}):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {missedWords.map((w) => (
                  <span
                    key={w.id}
                    className="rounded-full bg-white border border-[#FDE68A] px-2.5 py-1 text-xs font-extrabold text-[#1C1917]"
                  >
                    {w.word} <span className="text-[#78716C]">({w.syllables})</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleStart}
              className="qv-btn min-h-[46px] rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] text-white font-display text-sm font-extrabold"
            >
              ⚡ Play Again
            </button>
            <button
              type="button"
              onClick={onGoToMarket}
              className="qv-btn min-h-[46px] rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] text-[#1C1917] font-display text-sm font-extrabold inline-flex items-center justify-center gap-1"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Packs</span>
            </button>
            <button
              type="button"
              onClick={handleSafeExit}
              className="qv-btn min-h-[46px] rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF8F4] text-[#1C1917] font-display text-sm font-extrabold"
            >
              Exit
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ═══════════ ACTIVE 90s PLAYING VIEW ═══════════
  if (!currentItem) return null;

  const timerPct = Math.round((secondsLeft / SPELL_OFF_DURATION_SEC) * 100);
  const originGuide = SPELLING_ORIGIN_GUIDES[currentItem.languageOfOrigin];

  return (
    <div
      className="mx-auto max-w-2xl space-y-4"
      style={{ paddingBottom: bottomPaddingPx > 0 ? `${bottomPaddingPx}px` : undefined }}
    >
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleSafeExit}
          className="qv-btn inline-flex min-h-[38px] items-center gap-1 rounded-2xl border-2 border-[#E5DFD3] bg-white px-3 py-1.5 text-xs font-extrabold text-[#57534E]"
        >
          <X className="h-4 w-4" />
          <span>Exit</span>
        </button>

        <div className="flex items-center gap-2">
          <span
            data-testid="spelloff-timer"
            className={`inline-flex items-center gap-1 rounded-full border-2 px-3 py-1 font-display text-sm font-extrabold tabular-nums ${
              timerPaused
                ? 'border-[#F59E0B] bg-[#FFFBEB] text-[#B45309]'
                : secondsLeft <= 15
                  ? 'border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]'
                  : 'border-[#1C1917] bg-white text-[#1C1917]'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>
              {secondsLeft}s{timerPaused ? ' · PAUSED' : ''}
            </span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-1 text-xs font-extrabold text-[#047857] tabular-nums">
            ✅ {correctCount}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7ED] border border-[#FDBA74] px-3 py-1 text-xs font-extrabold text-[#C2410C] tabular-nums">
            <Flame className="h-3.5 w-3.5" />
            {streak}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setInputMode((m) => (m === 'tiles' ? 'keyboard' : 'tiles'));
            setPickedTileIndices([]);
            setTypedText('');
          }}
          className="qv-btn inline-flex min-h-[36px] items-center gap-1 rounded-full border-2 border-[#1C1917] bg-white px-3 py-1 text-xs font-extrabold text-[#1C1917]"
        >
          <Keyboard className="h-3.5 w-3.5" />
          <span>{inputMode === 'tiles' ? 'Keyboard' : 'Tiles'}</span>
        </button>
      </div>

      {/* Countdown Progress Bar */}
      <div className="h-3 w-full overflow-hidden rounded-full border-2 border-[#1C1917] bg-white">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            secondsLeft <= 15 ? 'bg-[#EF4444]' : 'bg-[#F59E0B]'
          }`}
          style={{ width: `${timerPct}%` }}
        />
      </div>

      <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-5 sm:p-6 shadow-[0_6px_0_#1C1917] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#1C1917]">
            ⚡ 90-Second Spell-Off ·{' '}
            {tierFilter === 'all' ? 'All-Star Mix' : BEE_LEVEL_META[tierFilter].label}
          </h1>
          <span className="text-xs font-extrabold text-[#78716C] tabular-nums">
            {currentItem.word.length} letters · {originGuide.emoji} {originGuide.label}
          </span>
        </div>

        <SpellingStageSvg
          status={
            feedback?.kind === 'correct'
              ? 'correct'
              : feedback?.kind === 'wrong'
                ? 'bell'
                : 'listening'
          }
          beeLevel={tierFilter === 'all' ? 'all-star' : tierFilter}
          roundBadge={`${secondsLeft}s`}
        />

        {/* Quick Audio & Definition Clue */}
        <div className="rounded-2xl border-2 border-[#F3EFE7] bg-[#FAF8F4] p-3.5 text-center space-y-2.5">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => speakCurrentWord(currentItem, false)}
              className="qv-arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-2 font-display text-sm font-extrabold text-white"
              style={{ borderBottomColor: '#1E3A8A' }}
            >
              <Volume2 className="h-4 w-4" />
              <span>Hear Word</span>
            </button>
            <button
              type="button"
              onClick={() => speakCurrentWord(currentItem, true)}
              className="qv-btn inline-flex min-h-[42px] items-center gap-1 rounded-2xl border-2 border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-2 text-xs font-extrabold text-[#1D4ED8]"
            >
              <span>🐢 Slow</span>
            </button>
          </div>
          <p className="text-xs sm:text-sm font-bold text-[#44403C]">
            <span className="uppercase text-[11px] font-extrabold text-[#B45309]">
              ({currentItem.partOfSpeech})
            </span>{' '}
            {currentItem.definition}
          </p>
        </div>

        {/* Input */}
        {inputMode === 'tiles' ? (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-center gap-1.5 min-h-[52px] rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-2.5">
              {Array.from({
                length: Math.max(currentItem.word.length, pickedTileIndices.length),
              }).map((_, slotIdx) => {
                const pickedIdx = pickedTileIndices[slotIdx];
                const ch = pickedIdx !== undefined ? tiles[pickedIdx] : '';
                return (
                  <span
                    key={slotIdx}
                    className={`inline-flex h-10 w-8 sm:h-11 sm:w-9 items-center justify-center rounded-xl border-2 font-display text-lg font-extrabold uppercase ${
                      ch
                        ? 'border-[#1C1917] bg-[#FEF3C7] text-[#1C1917]'
                        : 'border-[#CBD5E1] bg-white text-[#94A3B8]'
                    }`}
                  >
                    {ch || '_'}
                  </span>
                );
              })}
            </div>

            <div className="flex flex-wrap justify-center gap-1.5">
              {tiles.map((ch, idx) => {
                const used = pickedTileIndices.includes(idx);
                return (
                  <button
                    key={`${wordIdx}-${idx}-${ch}`}
                    type="button"
                    disabled={used || Boolean(feedback)}
                    onClick={() => handleTapTile(idx)}
                    className={`qv-btn h-11 w-11 rounded-2xl border-2 font-display text-lg font-extrabold uppercase ${
                      used
                        ? 'border-[#E5DFD3] bg-[#F3EFE7] text-[#CBD5E1] opacity-40'
                        : 'border-[#1C1917] bg-white text-[#1C1917] shadow-[0_3px_0_#1C1917]'
                    }`}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                disabled={pickedTileIndices.length === 0 || Boolean(feedback)}
                onClick={() => setPickedTileIndices((p) => p.slice(0, -1))}
                className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-xl border-2 border-[#E5DFD3] bg-[#FAF8F4] px-3 py-1.5 text-xs font-extrabold text-[#57534E]"
              >
                <Delete className="h-4 w-4" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                disabled={pickedTileIndices.length === 0 || Boolean(feedback)}
                onClick={() => setPickedTileIndices([])}
                className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-xl border-2 border-[#E5DFD3] bg-[#FAF8F4] px-3 py-1.5 text-xs font-extrabold text-[#57534E]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Clear</span>
              </button>
              <button
                type="button"
                disabled={!currentAnswer || Boolean(feedback)}
                onClick={handleSubmit}
                className="qv-arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#059669] px-5 py-2 font-display text-sm font-extrabold text-white disabled:opacity-50"
                style={{ borderBottomColor: '#065F46' }}
              >
                <span>Lock In</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <input
              type="text"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              disabled={Boolean(feedback)}
              value={typedText}
              onFocus={(e) => handleFocus(e.currentTarget)}
              onBlur={handleBlur}
              onChange={(e) =>
                setTypedText(e.target.value.replace(/[’‘]/g, "'").replace(/[^a-zA-Z\s'-]/g, ''))
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSubmit();
              }}
              placeholder="Type quickly..."
              aria-label="Spell-Off word input"
              className="w-full rounded-2xl border-3 border-[#1C1917] bg-[#FAF8F4] px-4 py-3 text-center font-display text-2xl font-extrabold tracking-widest text-[#1C1917] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              disabled={!currentAnswer || Boolean(feedback)}
              onClick={handleSubmit}
              className="qv-arcade-btn w-full min-h-[46px] rounded-2xl border-2 border-[#1C1917] bg-[#059669] font-display text-base font-extrabold text-white disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
              style={{ borderBottomColor: '#065F46' }}
            >
              <span>Lock In</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {feedback?.kind === 'correct' && (
          <div className="rounded-2xl border-2 border-[#10B981] bg-[#ECFDF5] p-3 text-center font-display text-sm font-extrabold text-[#047857]">
            ⚡ Nice! “{feedback.word}”
          </div>
        )}

        {feedback?.kind === 'wrong' && (
          <div
            data-testid="spelloff-wrong-pause"
            className="rounded-2xl border-2 border-[#F59E0B] bg-[#FFFBEB] p-3.5 text-center space-y-1"
          >
            <p className="font-display text-sm font-extrabold text-[#B45309]">
              🔔 Clock Paused · Correct spelling:{' '}
              <span className="text-base text-[#047857]">{feedback.word}</span> ({feedback.syllables}
              )
            </p>
            <p className="text-xs font-bold text-[#57534E]">{feedback.tip}</p>
          </div>
        )}
      </div>
    </div>
  );
};
