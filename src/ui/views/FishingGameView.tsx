import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Eye,
  Fish,
  Flame,
  Lock,
  RotateCcw,
  Scale,
  ShoppingBag,
  Sparkles,
  Trophy,
  Volume2,
  Waves,
  X,
} from 'lucide-react';
import { type ArcadeQuestion, generateArcadeQuestion } from '../../core/arcadeQuestions';
import { audioService } from '../../core/audio';
import { ARCADE_DAILY_TOKEN_CAP } from '../../core/economy';
import {
  calculateFishingRawTokens,
  createInitialFishingState,
  evaluateReelTimingZone,
  FISHING_TOTAL_CASTS,
  getLureFrenzyMultiplier,
  resolveFishingCast,
  STAR_SEA_SPECIES,
  type FishingCatchRecord,
  type FishingGameState,
  type FishingReelQuality,
} from '../../core/fishingEngine';
import { RARITY_CONFIGS } from '../../core/packs';
import type { DifficultyTier, SubjectId, WordMasteryRecord } from '../../core/types';
import { CollectibleArt } from '../artwork/CollectibleArt';
import { FishingArt } from '../artwork/FishingArt';
import { MathVisual } from '../artwork/MathVisual';
import { MathText } from '../components/MathText';
import { RubyWord } from '../components/RubyWord';
import { BLOOKET_CHOICE_PALETTE as CHOICE_STYLES } from '../theme/choicePalette';
import { useIsChildZh } from '../i18n/ChildLangContext';

export interface FishingCompletionPayload {
  subjectId: SubjectId;
  totalLbs: number;
  correctCount: number;
  attemptsCount: number;
  bestStreak: number;
  rawTokensEarned: number;
  caughtSpeciesIds?: string[];
  wordOutcomes?: { word: string; correct: boolean; tier: DifficultyTier }[];
}

interface FishingGameViewProps {
  subjectId: SubjectId;
  activeTier: DifficultyTier;
  equippedCollectibleId: string;
  isAvatarShiny?: boolean;
  vault: Record<string, number>;
  shinyVault?: Record<string, boolean>;
  favoriteCollectibleIds?: string[];
  caughtFishIds?: string[];
  wordMastery?: Record<string, WordMasteryRecord>;
  highScoreLbs: number;
  arcadeTokensEarnedToday: number;
  showZhuyin: boolean;
  onToggleZhuyin: () => void;
  onCompleteFishing: (
    payload: FishingCompletionPayload,
  ) => { tokensAwarded: number; remainingDailyCap: number };
  onExit: () => void;
  onGoToMarket: () => void;
}

const EMPTY_SHINY_VAULT: Record<string, boolean> = {};
const EMPTY_FAVORITES: string[] = [];
const EMPTY_CAUGHT_FISH: string[] = [];

export const FishingGameView: React.FC<FishingGameViewProps> = ({
  subjectId,
  activeTier,
  equippedCollectibleId,
  isAvatarShiny = false,
  vault,
  shinyVault = EMPTY_SHINY_VAULT,
  favoriteCollectibleIds = EMPTY_FAVORITES,
  caughtFishIds = EMPTY_CAUGHT_FISH,
  wordMastery,
  highScoreLbs,
  arcadeTokensEarnedToday,
  showZhuyin,
  onToggleZhuyin,
  onCompleteFishing,
  onExit,
  onGoToMarket,
}) => {
  const ctxIsZh = useIsChildZh();
  const isChineseSubject = subjectId === 'chinese';
  const isZh = isChineseSubject || ctxIsZh;

  const [phase, setPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [game, setGame] = useState<FishingGameState>(() => createInitialFishingState());
  const seenKeysRef = useRef<Set<string>>(new Set());
  const wordOutcomesRef = useRef<{ word: string; correct: boolean; tier: DifficultyTier }[]>([]);
  const sessionSpeciesRef = useRef<Set<string>>(new Set());

  const [question, setQuestion] = useState<ArcadeQuestion>(() => {
    const q = generateArcadeQuestion(subjectId, activeTier, 0, Math.random, { wordMastery });
    if (q.dedupKey) seenKeysRef.current.add(q.dedupKey);
    return q;
  });
  const [peekEn, setPeekEn] = useState(false);
  const [reelingActive, setReelingActive] = useState(false);
  const [reelPos, setReelPos] = useState(50);
  const [catchReveal, setCatchReveal] = useState<(FishingCatchRecord & { isNewSpecies?: boolean }) | null>(null);
  const [wrongFeedback, setWrongFeedback] = useState<{ chosen: string } | null>(null);
  const [aquariumOpen, setAquariumOpen] = useState(false);
  const [awardResult, setAwardResult] = useState<{
    tokensAwarded: number;
    remainingDailyCap: number;
    isNewBest: boolean;
    newlyDiscoveredCount: number;
  } | null>(null);

  const gameRef = useRef<FishingGameState>(game);
  gameRef.current = game;
  const seqRef = useRef(1);
  const settledRef = useRef(false);
  const answeringRef = useRef(false);
  const reelingLockRef = useRef(false);
  const advancingRef = useRef(false);
  const revealTimerRef = useRef<number | null>(null);
  const reelIntervalRef = useRef<number | null>(null);
  const reelAutoTimerRef = useRef<number | null>(null);
  const reelPosRef = useRef(50);
  const reelDirRef = useRef(1);

  const knownCaughtSet = useMemo(() => new Set<string>(caughtFishIds), [caughtFishIds]);

  const clearReelTimers = useCallback(() => {
    if (reelIntervalRef.current !== null) {
      window.clearInterval(reelIntervalRef.current);
      reelIntervalRef.current = null;
    }
    if (reelAutoTimerRef.current !== null) {
      window.clearTimeout(reelAutoTimerRef.current);
      reelAutoTimerRef.current = null;
    }
  }, []);

  const clearPendingTimer = useCallback(() => {
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    clearReelTimers();
  }, [clearReelTimers]);

  useEffect(() => {
    return () => {
      clearPendingTimer();
      audioService.stopSpeech();
    };
  }, [clearPendingTimer]);

  const nextQuestion = useCallback(
    (seq: number) => {
      const q = generateArcadeQuestion(subjectId, activeTier, seq, Math.random, {
        seenKeys: seenKeysRef.current,
        wordMastery,
      });
      if (q.dedupKey) seenKeysRef.current.add(q.dedupKey);
      return q;
    },
    [activeTier, subjectId, wordMastery],
  );

  const finalizeTrip = useCallback(() => {
    if (settledRef.current) return;
    settledRef.current = true;
    answeringRef.current = false;
    reelingLockRef.current = false;
    setReelingActive(false);
    clearPendingTimer();

    const snap = gameRef.current;
    const rawTokens = calculateFishingRawTokens(snap);
    const caughtSpeciesIds = Array.from(sessionSpeciesRef.current);
    const newlyDiscoveredCount = caughtSpeciesIds.filter((id) => !knownCaughtSet.has(id)).length;
    const res = onCompleteFishing({
      subjectId,
      totalLbs: snap.totalLbs,
      correctCount: snap.correctAnswers,
      attemptsCount: snap.attemptsCount,
      bestStreak: snap.bestStreak,
      rawTokensEarned: rawTokens,
      caughtSpeciesIds,
      wordOutcomes: [...wordOutcomesRef.current],
    });
    setAwardResult({
      tokensAwarded: res.tokensAwarded,
      remainingDailyCap: res.remainingDailyCap,
      isNewBest: snap.totalLbs > highScoreLbs && snap.totalLbs > 0,
      newlyDiscoveredCount,
    });
    if (res.tokensAwarded > 0) {
      audioService.playChest();
    }
    setPhase('summary');
  }, [clearPendingTimer, highScoreLbs, knownCaughtSet, onCompleteFishing, subjectId]);

  const startNewTrip = () => {
    clearPendingTimer();
    settledRef.current = false;
    answeringRef.current = false;
    reelingLockRef.current = false;
    advancingRef.current = false;
    seenKeysRef.current = new Set();
    wordOutcomesRef.current = [];
    sessionSpeciesRef.current = new Set();
    const fresh = createInitialFishingState();
    gameRef.current = fresh;
    setGame(fresh);
    seqRef.current = 1;
    setQuestion(nextQuestion(1));
    setPeekEn(false);
    setReelingActive(false);
    setCatchReveal(null);
    setWrongFeedback(null);
    setAwardResult(null);
    setPhase('playing');
    audioService.playToken();
  };

  const advanceToNextCast = useCallback(() => {
    if (advancingRef.current) return;
    advancingRef.current = true;
    clearPendingTimer();
    setReelingActive(false);
    reelingLockRef.current = false;
    setCatchReveal(null);
    setWrongFeedback(null);
    setPeekEn(false);

    if (gameRef.current.castsUsed >= gameRef.current.totalCasts) {
      finalizeTrip();
      return;
    }

    const nextSeq = seqRef.current + 1;
    seqRef.current = nextSeq;
    setQuestion(nextQuestion(nextSeq));
    answeringRef.current = false;
  }, [clearPendingTimer, finalizeTrip, nextQuestion]);

  useEffect(() => {
    if (!catchReveal && !wrongFeedback) {
      advancingRef.current = false;
    }
  }, [question, phase, catchReveal, wrongFeedback]);

  const handleReelPull = useCallback(
    (forcedQuality?: FishingReelQuality) => {
      if (reelingLockRef.current || settledRef.current) return;
      reelingLockRef.current = true;
      clearReelTimers();
      setReelingActive(false);

      const quality = forcedQuality ?? evaluateReelTimingZone(reelPosRef.current);
      audioService.playFishingReel(quality === 'perfect');

      const res = resolveFishingCast(
        gameRef.current,
        true,
        vault,
        shinyVault,
        favoriteCollectibleIds,
        Math.random,
        quality,
      );
      gameRef.current = res.state;
      setGame(res.state);

      if (res.catchRecord) {
        let isNewSpecies = false;
        if (res.catchRecord.kind === 'fish' && res.catchRecord.speciesId) {
          isNewSpecies =
            !knownCaughtSet.has(res.catchRecord.speciesId) &&
            !sessionSpeciesRef.current.has(res.catchRecord.speciesId);
          sessionSpeciesRef.current.add(res.catchRecord.speciesId);
        }
        if (
          res.catchRecord.rarity === 'epic' ||
          res.catchRecord.rarity === 'legendary' ||
          res.catchRecord.rarity === 'chroma'
        ) {
          audioService.playChest();
        } else {
          audioService.playCorrect(res.state.streak);
        }
        setCatchReveal({ ...res.catchRecord, isNewSpecies });
        revealTimerRef.current = window.setTimeout(() => {
          revealTimerRef.current = null;
          advanceToNextCast();
        }, 1450);
      } else {
        advanceToNextCast();
      }
    },
    [
      advanceToNextCast,
      clearReelTimers,
      favoriteCollectibleIds,
      knownCaughtSet,
      shinyVault,
      vault,
    ],
  );

  const beginReelSequence = useCallback(() => {
    clearReelTimers();
    reelingLockRef.current = false;
    audioService.playFishingSplash();
    setReelingActive(true);

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      reelPosRef.current = 50;
      setReelPos(50);
    } else {
      reelPosRef.current = 12;
      reelDirRef.current = 1;
      setReelPos(12);
      reelIntervalRef.current = window.setInterval(() => {
        let next = reelPosRef.current + reelDirRef.current * 4.2;
        if (next >= 96) {
          next = 96;
          reelDirRef.current = -1;
        } else if (next <= 4) {
          next = 4;
          reelDirRef.current = 1;
        }
        reelPosRef.current = next;
        setReelPos(next);
      }, 28);
    }

    // Gentle auto-reel after 2.6s so young players never get stuck
    reelAutoTimerRef.current = window.setTimeout(() => {
      reelAutoTimerRef.current = null;
      handleReelPull();
    }, 2600);
  }, [clearReelTimers, handleReelPull]);

  const handlePickChoice = useCallback(
    (label: string) => {
      if (phase !== 'playing' || answeringRef.current || wrongFeedback || catchReveal || reelingActive) {
        return;
      }
      answeringRef.current = true;

      const isCorrect = label === question.correctAnswer;
      if (question.masteryWord) {
        wordOutcomesRef.current.push({
          word: question.masteryWord,
          correct: isCorrect,
          tier: question.masteryTier ?? activeTier,
        });
      }

      if (isCorrect) {
        beginReelSequence();
      } else {
        const res = resolveFishingCast(
          gameRef.current,
          false,
          vault,
          shinyVault,
          favoriteCollectibleIds,
        );
        gameRef.current = res.state;
        setGame(res.state);
        audioService.playNudge();
        setWrongFeedback({ chosen: label });
      }
    },
    [
      activeTier,
      beginReelSequence,
      catchReveal,
      favoriteCollectibleIds,
      phase,
      question.correctAnswer,
      question.masteryTier,
      question.masteryWord,
      reelingActive,
      shinyVault,
      vault,
      wrongFeedback,
    ],
  );

  // Keyboard shortcuts during Fishing casts & Timing Reel
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (reelingActive) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleReelPull();
        }
        return;
      }
      if (wrongFeedback || catchReveal) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          advanceToNextCast();
        }
        return;
      }
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx >= 0 && question.choices[idx]) {
        e.preventDefault();
        handlePickChoice(question.choices[idx].label);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    advanceToNextCast,
    catchReveal,
    handlePickChoice,
    handleReelPull,
    phase,
    question.choices,
    reelingActive,
    wrongFeedback,
  ]);

  const remainingCapBefore = Math.max(0, ARCADE_DAILY_TOKEN_CAP - arcadeTokensEarnedToday);
  const subjectLabel =
    subjectId === 'english' ? 'English' : subjectId === 'math' ? 'Math' : '中文・繁體';
  const frenzyMult = getLureFrenzyMultiplier(game.streak);
  const bestCatch =
    game.catches.length > 0
      ? game.catches.reduce((best, cur) => (cur.lbs > best.lbs ? cur : best), game.catches[0])
      : null;

  const combinedCaughtSet = useMemo(() => {
    const set = new Set<string>(caughtFishIds);
    for (const id of sessionSpeciesRef.current) set.add(id);
    for (const c of game.catches) {
      if (c.speciesId) set.add(c.speciesId);
    }
    return set;
  }, [caughtFishIds, game.catches]);

  const renderAquariumSection = () => (
    <div className="mx-auto max-w-2xl rounded-2xl border border-[#BAE6FD] bg-white/90 text-left overflow-hidden">
      <button
        type="button"
        data-testid="fishing-aquarium-toggle"
        aria-expanded={aquariumOpen}
        onClick={() => setAquariumOpen((v) => !v)}
        className="qv-btn flex min-h-[44px] w-full items-center justify-between gap-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-[#0E7490]"
      >
        <span className="inline-flex items-center gap-2">
          <Fish className="h-4 w-4 text-[#0891B2]" />
          <span>
            {isZh
              ? `星海水族箱圖鑑（已收錄 ${combinedCaughtSet.size}/${STAR_SEA_SPECIES.length} 種）`
              : `Star Sea Aquarium (${combinedCaughtSet.size}/${STAR_SEA_SPECIES.length} Species)`}
          </span>
        </span>
        {aquariumOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>
      {aquariumOpen && (
        <div
          data-testid="fishing-aquarium-grid"
          className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 border-t border-[#E0F2FE] bg-[#F0F9FF]/60 p-3"
        >
          {STAR_SEA_SPECIES.map((sp) => {
            const caught = combinedCaughtSet.has(sp.id);
            const rarityCfg = RARITY_CONFIGS[sp.rarity];
            return (
              <div
                key={sp.id}
                className={`rounded-xl border p-2 text-center flex flex-col items-center gap-1 ${
                  caught
                    ? 'border-[#7DD3FC] bg-white'
                    : 'border-dashed border-[#CBD5E1] bg-[#F8FAFC] opacity-75'
                }`}
              >
                <div className="relative">
                  <FishingArt
                    speciesId={sp.id}
                    size={44}
                    className={caught ? '' : 'grayscale brightness-50 opacity-40'}
                  />
                  {!caught && (
                    <Lock className="absolute right-0 bottom-0 h-3.5 w-3.5 text-[#64748B]" />
                  )}
                </div>
                <span className="text-[10px] font-extrabold text-[#1C1917] leading-tight line-clamp-2">
                  {caught ? (isZh ? sp.nameZh : sp.nameEn) : '???'}
                </span>
                <span
                  className="rounded-full px-1.5 py-0.5 text-[9px] font-extrabold text-white"
                  style={{ backgroundColor: rarityCfg.colorHex }}
                >
                  {rarityCfg.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Top Bar */}
      <div className="qv-surface rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (phase === 'playing' && game.castsUsed > 0) {
                finalizeTrip();
              } else {
                onExit();
              }
            }}
            className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#E5DFD3] bg-white px-3 py-1.5 text-xs font-extrabold text-[#57534E]"
          >
            <X className="h-3.5 w-3.5" />
            <span>
              {phase === 'playing'
                ? isZh
                  ? '提前收竿'
                  : 'End Trip'
                : isZh
                  ? '離開'
                  : 'Exit'}
            </span>
          </button>

          <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFEFF] border border-[#67E8F9] px-2.5 py-1 text-xs font-extrabold text-[#0E7490]">
            <Fish className="h-3.5 w-3.5" />
            <span>{isZh ? '星海釣魚' : 'Star Sea Fishing'} · {subjectLabel}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isChineseSubject && (
            <button
              type="button"
              onClick={onToggleZhuyin}
              className={`qv-btn min-h-[40px] rounded-xl border px-2.5 py-1 text-xs font-extrabold ${
                showZhuyin
                  ? 'border-[#1C1917] bg-[#FEF3C7] text-[#92400E]'
                  : 'border-[#E5DFD3] bg-white text-[#57534E]'
              }`}
            >
              注音 {showZhuyin ? '開' : '關'}
            </button>
          )}

          {phase === 'playing' && (
            <>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] border border-[#93C5FD] px-2.5 py-1 text-xs font-extrabold text-[#1D4ED8] tabular-nums">
                <Waves className="h-3.5 w-3.5" />
                {isZh
                  ? `第 ${Math.min(game.castsUsed + 1, game.totalCasts)}/${game.totalCasts} 竿`
                  : `Cast ${Math.min(game.castsUsed + 1, game.totalCasts)}/${game.totalCasts}`}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-2.5 py-1 text-xs font-extrabold text-[#92400E] tabular-nums">
                <Scale className="h-3.5 w-3.5 text-[#D97706]" />
                {game.totalLbs.toLocaleString()} lbs
              </span>
              {frenzyMult > 1 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF2F8] border border-[#F472B6] px-2.5 py-1 text-xs font-extrabold text-[#BE185D] tabular-nums">
                  <Flame className="h-3.5 w-3.5 fill-current" />
                  {frenzyMult}× {isZh ? '狂熱魚餌' : 'FRENZY'}
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* ═══════════ READY SCREEN ═══════════ */}
      {phase === 'ready' && (
        <section className="qv-surface rounded-3xl overflow-hidden text-center bg-gradient-to-b from-[#F0F9FF] to-[#FFFDF9]">
          {/* Storybook Watercolor Star Sea Pier Banner */}
          <div className="relative h-40 sm:h-48 w-full overflow-hidden border-b border-[#BAE6FD] bg-[#E0F2FE]">
            <img
              src="./art/scenes/deep-fishing.webp"
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-center"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#F7FCFF]" />
          </div>

          <div className="px-6 pb-7 sm:px-8 sm:pb-8 -mt-14 relative z-10 space-y-5">
            <div className="flex flex-col items-center gap-3">
              <div className="flex items-center gap-3">
                <CollectibleArt
                  id={equippedCollectibleId}
                  size={88}
                  shiny={isAvatarShiny}
                  className="border-2 border-[#5C4033] bg-[#FFFDF9] shadow-md"
                />
                <FishingArt
                  speciesId="celestial-whale"
                  size={88}
                  className="border-2 border-[#5C4033] bg-[#FFFDF9] shadow-md rounded-2xl"
                />
              </div>

              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
                {isZh ? '🎣 星海釣魚大賽' : '🎣 Star Sea Fishing Frenzy!'}
              </h1>
              <p className="max-w-lg text-sm font-semibold text-[#57534E]">
                {isZh
                  ? '答對題目後抓準金色區一鍵收竿拿 1.5× 大魚加乘！集滿 14 種星海生物收錄進專屬水族箱圖鑑吧！'
                  : 'Answer right, then tap in the Golden Zone for a 1.5× Perfect Reel catch! Collect all 14 Star Sea species in your permanent Aquarium!'}
              </p>
            </div>

            <div className="mx-auto grid max-w-md grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-[#ECFEFF] border border-[#A5F3FC] p-3">
                <div className="text-[11px] font-bold text-[#0E7490]">{isZh ? '水族箱圖鑑' : 'Aquarium'}</div>
                <div className="font-display text-lg font-extrabold text-[#1C1917] tabular-nums">
                  {combinedCaughtSet.size}/{STAR_SEA_SPECIES.length}
                </div>
              </div>
              <div className="rounded-2xl bg-[#FEF3C7] border border-[#FDE68A] p-3">
                <div className="text-[11px] font-bold text-[#92400E]">{isZh ? '最高總重' : 'Best Haul'}</div>
                <div className="font-display text-lg font-extrabold text-[#1C1917] tabular-nums">
                  {highScoreLbs.toLocaleString()} lbs
                </div>
              </div>
              <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-3">
                <div className="text-[11px] font-bold text-[#047857]">{isZh ? '今日街機額度' : 'Arcade Cap'}</div>
                <div className="font-display text-lg font-extrabold text-[#1C1917] tabular-nums">
                  {arcadeTokensEarnedToday}/{ARCADE_DAILY_TOKEN_CAP}
                </div>
              </div>
            </div>

            {renderAquariumSection()}

            {remainingCapBefore === 0 && (
              <p className="text-xs font-bold text-[#B45309]">
                {isZh
                  ? `今日街機代幣額度（${ARCADE_DAILY_TOKEN_CAP}）已領滿！還是可以下竿解鎖水族箱新魚種喔！`
                  : `Daily Arcade Token cap (${ARCADE_DAILY_TOKEN_CAP}) reached today — you can still fish to unlock Aquarium species!`}
              </p>
            )}

            <button
              type="button"
              onClick={startNewTrip}
              className="qv-arcade-btn inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 border-[#4A3426] bg-[#0891B2] px-8 py-3 font-display text-lg font-extrabold text-white"
              style={{ borderBottomColor: '#155E75' }}
            >
              <Fish className="h-5 w-5" />
              <span>
                {isZh
                  ? `下竿出發！（${FISHING_TOTAL_CASTS} 竿）`
                  : `Cast Line! (${FISHING_TOTAL_CASTS} Casts)`}
              </span>
            </button>
          </div>
        </section>
      )}

      {/* ═══════════ PLAYING SCREEN ═══════════ */}
      {phase === 'playing' && (
        <div className="space-y-4">
          {/* Atmospheric Star Sea Pier Strip (keeps watercolor scene alive during active casts) */}
          <div className="relative h-20 sm:h-24 w-full overflow-hidden rounded-2xl border-2 border-[#5C4033] bg-[#E0F2FE]">
            <img
              src="./art/scenes/deep-fishing.webp"
              alt=""
              aria-hidden="true"
              className="pointer-events-none h-full w-full object-cover object-center"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0C4A6E]/65 via-[#0C4A6E]/20 to-[#0C4A6E]/60" />
            <div className="pointer-events-none absolute inset-x-4 bottom-2 flex items-center justify-between text-xs font-extrabold text-white drop-shadow-xs">
              <span>🎣 {isZh ? '星海碼頭作釣中' : 'Star Sea Pier · Active Cast'}</span>
              <span>
                {isZh
                  ? `第 ${Math.min(game.castsUsed + 1, game.totalCasts)} / ${game.totalCasts} 竿`
                  : `Cast ${Math.min(game.castsUsed + 1, game.totalCasts)} / ${game.totalCasts}`}
              </span>
            </div>
          </div>

          {/* 1-Tap Timing Reel Bar OR Catch Reveal OR Question Stage */}
          {reelingActive ? (
            <section
              data-testid="fishing-reel-stage"
              className="qv-surface rounded-3xl p-6 sm:p-8 text-center space-y-5 border-2 border-[#1C1917] bg-gradient-to-b from-[#ECFEFF] to-[#F0F9FF]"
            >
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#0891B2] bg-white px-3.5 py-1 text-xs font-extrabold text-[#0E7490]">
                <Waves className="h-4 w-4" />
                <span>{isZh ? '有魚上鉤了！抓準中間金色區收竿！' : 'FISH ON THE LINE! Tap in the Golden Zone!'}</span>
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
                {isZh ? '🎣 快按收竿！' : '🎣 Reel It In!'}
              </h2>

              {/* Timing Bar */}
              <div className="mx-auto max-w-md space-y-2">
                <div className="relative h-10 w-full rounded-full border-2 border-[#1C1917] bg-[#E2E8F0] overflow-hidden shadow-inner">
                  {/* Nice Green Zone 20% - 80% */}
                  <div
                    className="absolute inset-y-0 bg-[#A7F3D0]"
                    style={{ left: '20%', width: '60%' }}
                  />
                  {/* Perfect Golden Zone 38% - 62% */}
                  <div
                    className="absolute inset-y-0 bg-[#F59E0B] border-x-2 border-[#1C1917]/40"
                    style={{ left: '38%', width: '24%' }}
                  />
                  {/* Sweeping Marker */}
                  <div
                    className="absolute top-0 bottom-0 w-3 -ml-1.5 rounded-full bg-[#1C1917] shadow-md ring-2 ring-white"
                    style={{ left: `${reelPos}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] font-extrabold text-[#57534E] px-1">
                  <span>1.0×</span>
                  <span className="text-[#047857]">NICE 1.15×</span>
                  <span className="text-[#92400E]">★ PERFECT 1.5× ★</span>
                  <span className="text-[#047857]">NICE 1.15×</span>
                  <span>1.0×</span>
                </div>
              </div>

              <button
                type="button"
                data-testid="fishing-reel-btn"
                onClick={() => handleReelPull()}
                className="qv-arcade-btn inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-10 py-3 font-display text-xl font-extrabold text-[#1C1917]"
                style={{ borderBottomColor: '#B45309' }}
              >
                <Fish className="h-6 w-6" />
                <span>{isZh ? '用力收竿！（空白鍵）' : 'REEL IN NOW! (Space)'}</span>
              </button>
            </section>
          ) : catchReveal ? (
            <section
              className="qv-surface rounded-3xl p-6 sm:p-8 text-center space-y-4 border-2 border-[#1C1917]"
              style={{ backgroundColor: catchReveal.bgHex }}
            >
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#1C1917] bg-white px-3 py-1 text-xs font-extrabold">
                  <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                  <span style={{ color: RARITY_CONFIGS[catchReveal.rarity].colorHex }}>
                    {RARITY_CONFIGS[catchReveal.rarity].label.toUpperCase()}
                  </span>
                  {catchReveal.frenzyMultiplier > 1 && (
                    <span className="text-[#BE185D]">· {catchReveal.frenzyMultiplier}× FRENZY!</span>
                  )}
                </div>
                {catchReveal.reelQuality === 'perfect' && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#1C1917] bg-[#FEF08A] px-2.5 py-1 text-xs font-extrabold text-[#78350F]">
                    ★ {isZh ? '完美收竿 1.5×!' : 'PERFECT REEL 1.5×!'}
                  </span>
                )}
                {catchReveal.reelQuality === 'nice' && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#059669] bg-[#ECFDF5] px-2.5 py-1 text-xs font-extrabold text-[#047857]">
                    {isZh ? '漂亮收竿 1.15×' : 'NICE REEL 1.15×'}
                  </span>
                )}
                {catchReveal.isNewSpecies && (
                  <span
                    data-testid="fishing-new-species-badge"
                    className="inline-flex items-center gap-1 rounded-full border-2 border-[#1C1917] bg-[#F59E0B] px-3 py-1 text-xs font-extrabold text-[#1C1917]"
                  >
                    ✨ {isZh ? '水族箱新圖鑑！' : 'NEW AQUARIUM SPECIES!'}
                  </span>
                )}
              </div>

              <div className="flex justify-center">
                {catchReveal.kind === 'cameo' && catchReveal.collectibleId ? (
                  <CollectibleArt
                    id={catchReveal.collectibleId}
                    size={112}
                    shiny={catchReveal.isShinyCameo}
                    className="border-2 border-[#1C1917] shadow-md"
                  />
                ) : (
                  <FishingArt
                    speciesId={catchReveal.speciesId ?? 'star-clownfish'}
                    size={112}
                    className="border-2 border-[#1C1917] shadow-md"
                  />
                )}
              </div>

              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
                  {isZh ? catchReveal.nameZh : catchReveal.nameEn}
                </h2>
                <div className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white border-2 border-[#1C1917] px-4 py-1 font-display text-lg font-extrabold text-[#0E7490] tabular-nums">
                  <Scale className="h-4 w-4" />+{catchReveal.lbs.toLocaleString()} lbs!
                </div>
              </div>

              <button
                type="button"
                onClick={advanceToNextCast}
                className="qv-arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#1C1917] px-6 py-2 font-display text-sm font-extrabold text-white"
              >
                <span>
                  {game.castsUsed >= game.totalCasts
                    ? isZh
                      ? '看總漁獲結算！'
                      : 'See Final Haul!'
                    : isZh
                      ? '繼續下一竿 →'
                      : 'Next Cast →'}
                </span>
              </button>
            </section>
          ) : (
            <section className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF] p-4 sm:p-5 space-y-3 text-center">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-white border border-[#BAE6FD] px-2.5 py-0.5 text-xs font-extrabold text-[#0369A1]">
                      {isZh ? '答對就來收竿！' : 'Answer to Hook a Fish!'}
                    </span>
                    {question.isSrsBoosted && (
                      <span className="rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-2 py-0.5 text-[11px] font-extrabold text-[#92400E]">
                        {isZh ? '🎯 複習加油題' : '🎯 Smart Review'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isChineseSubject && question.englishPeek && (
                      <button
                        type="button"
                        onClick={() => setPeekEn((v) => !v)}
                        className="qv-btn inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#BAE6FD] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#0369A1]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>{peekEn ? question.englishPeek : '英文提示'}</span>
                      </button>
                    )}
                    {question.speakText && question.speakLang && (
                      <button
                        type="button"
                        onClick={() => audioService.speak(question.speakText!, question.speakLang!)}
                        aria-label="Read question aloud"
                        className="qv-btn inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#BAE6FD] bg-white text-[#0284C7]"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="font-display text-lg sm:text-xl font-extrabold text-[#1C1917] leading-snug">
                  <MathText text={question.prompt} enabled={subjectId === 'math'} />
                </p>
                {question.subHint && (
                  <p className="text-xs sm:text-sm font-semibold text-[#57534E]">
                    <MathText text={question.subHint} enabled={subjectId === 'math'} />
                  </p>
                )}
                {question.visual && (!question.revealVisualOnFeedback || Boolean(wrongFeedback)) && (
                  <div className="pt-1">
                    <MathVisual spec={question.visual} />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {question.choices.map((ch, idx) => {
                  const style = CHOICE_STYLES[idx % CHOICE_STYLES.length];
                  const isCorrectChoice = ch.label === question.correctAnswer;
                  const isWrongPicked = wrongFeedback?.chosen === ch.label;
                  const dimmed = Boolean(wrongFeedback) && !isCorrectChoice && !isWrongPicked;

                  return (
                    <button
                      key={`${ch.label}-${idx}`}
                      type="button"
                      disabled={Boolean(wrongFeedback)}
                      onClick={() => handlePickChoice(ch.label)}
                      className={`qv-arcade-btn qv-tile min-h-[64px] rounded-2xl border-2 border-[#1C1917] px-4 py-3 text-white flex items-center justify-between gap-2 transition-opacity ${
                        dimmed ? 'opacity-40' : 'opacity-100'
                      } ${
                        wrongFeedback && isCorrectChoice ? 'ring-4 ring-[#10B981]' : ''
                      } ${isWrongPicked ? 'ring-4 ring-[#1C1917]' : ''}`}
                      style={{ backgroundColor: style.bg, borderBottomColor: style.border }}
                    >
                      <span className="inline-flex items-center gap-2.5 text-left">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-black/20 text-xs font-extrabold">
                          {style.shape}
                        </span>
                        {isChineseSubject && ch.zhuyin ? (
                          <RubyWord
                            word={ch.label}
                            zhuyin={ch.zhuyin}
                            showZhuyin={showZhuyin}
                            className="font-display text-lg sm:text-xl font-extrabold text-white"
                            zhuyinClassName="text-white/95"
                          />
                        ) : (
                          <span className="font-display text-base sm:text-lg font-extrabold">
                            <MathText text={ch.label} enabled={subjectId === 'math'} />
                          </span>
                        )}
                      </span>
                      <span className="hidden sm:inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-black/20 text-[11px] font-extrabold">
                        {idx + 1}
                      </span>
                    </button>
                  );
                })}
              </div>

              {wrongFeedback && (
                <div className="rounded-2xl border-2 border-[#1C1917] bg-[#FFFBEB] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 text-left">
                    <div className="text-xs font-extrabold text-[#B45309]">
                      {isZh ? '哎呀，魚兒溜走了！看看正確答案：' : 'Splash! The fish got away — check the answer:'}
                    </div>
                    <p className="font-display text-sm sm:text-base font-extrabold text-[#1C1917]">
                      <MathText text={question.explanation} enabled={subjectId === 'math'} />
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={advanceToNextCast}
                    className="qv-arcade-btn inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#1C1917] px-5 py-2 font-display text-sm font-extrabold text-white"
                  >
                    <span>
                      {game.castsUsed >= game.totalCasts
                        ? isZh
                          ? '看總結'
                          : 'Summary'
                        : isZh
                          ? '繼續下一竿'
                          : 'Next Cast'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Live Catch Bucket */}
          {game.catches.length > 0 && (
            <section className="qv-surface rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold text-[#57534E]">
                <span>{isZh ? `本次魚簍（${game.catches.length} 隻）` : `Catch Bucket (${game.catches.length})`}</span>
                <span className="tabular-nums text-[#0E7490]">{game.totalLbs.toLocaleString()} lbs</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {game.catches.map((c) => (
                  <div
                    key={c.uid}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5DFD3] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-extrabold text-[#1C1917]"
                  >
                    {c.kind === 'cameo' && c.collectibleId ? (
                      <CollectibleArt id={c.collectibleId} size={26} shiny={c.isShinyCameo} />
                    ) : (
                      <FishingArt speciesId={c.speciesId ?? 'star-clownfish'} size={26} />
                    )}
                    <span className="truncate max-w-[110px]">{isZh ? c.nameZh : c.nameEn}</span>
                    <span className="text-[#0E7490] tabular-nums">{c.lbs}lb</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ═══════════ SUMMARY SCREEN ═══════════ */}
      {phase === 'summary' && awardResult && (
        <section className="qv-surface rounded-3xl p-6 sm:p-8 text-center space-y-5">
          <div className="flex flex-col items-center gap-2">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#1C1917] bg-[#ECFEFF]">
              <Trophy className="h-8 w-8 text-[#0891B2]" />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
              {isZh ? '🎣 滿載而歸！星海釣魚結算' : '🎣 Fishing Trip Complete!'}
            </h1>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {awardResult.isNewBest && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-3 py-0.5 text-xs font-extrabold text-[#B45309]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {isZh ? '打破最高總重量紀錄！' : 'NEW BEST HAUL!'}
                </span>
              )}
              {awardResult.newlyDiscoveredCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFEFF] border border-[#0891B2] px-3 py-0.5 text-xs font-extrabold text-[#0E7490]">
                  🐠 {isZh
                    ? `新收錄 ${awardResult.newlyDiscoveredCount} 種魚入水族箱！`
                    : `+${awardResult.newlyDiscoveredCount} New Aquarium Species!`}
                </span>
              )}
            </div>
          </div>

          <div className="mx-auto grid max-w-lg grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-2xl bg-[#ECFEFF] border border-[#A5F3FC] p-3">
              <div className="text-[11px] font-bold text-[#0E7490]">{isZh ? '總漁獲重量' : 'Total Haul'}</div>
              <div className="font-display text-xl font-extrabold text-[#1C1917] tabular-nums">
                {game.totalLbs.toLocaleString()} lbs
              </div>
            </div>
            <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-3">
              <div className="text-[11px] font-bold text-[#047857]">{isZh ? '答對題數' : 'Quiz Right'}</div>
              <div className="font-display text-xl font-extrabold text-[#1C1917] tabular-nums">
                {game.correctAnswers}/{game.attemptsCount}
              </div>
            </div>
            <div className="rounded-2xl bg-[#FFF7ED] border border-[#FED7AA] p-3">
              <div className="text-[11px] font-bold text-[#C2410C]">{isZh ? '最高連勝' : 'Best Streak'}</div>
              <div className="font-display text-xl font-extrabold text-[#1C1917] tabular-nums">
                {game.bestStreak}×
              </div>
            </div>
            <div className="rounded-2xl bg-[#FDF2F8] border border-[#FBCFE8] p-3">
              <div className="text-[11px] font-bold text-[#BE185D]">{isZh ? '獲得代幣' : 'Tokens Won'}</div>
              <div className="font-display text-xl font-extrabold text-[#BE185D] tabular-nums">
                +{awardResult.tokensAwarded}
              </div>
            </div>
          </div>

          {bestCatch && (
            <div className="mx-auto max-w-sm rounded-2xl border-2 border-[#1C1917] bg-[#FAF7F2] p-3.5 flex items-center justify-center gap-3">
              {bestCatch.kind === 'cameo' && bestCatch.collectibleId ? (
                <CollectibleArt id={bestCatch.collectibleId} size={52} shiny={bestCatch.isShinyCameo} />
              ) : (
                <FishingArt speciesId={bestCatch.speciesId ?? 'star-clownfish'} size={52} />
              )}
              <div className="text-left">
                <div className="text-[11px] font-extrabold text-[#0E7490]">
                  {isZh ? '🏆 本趟最大漁獲' : '🏆 Biggest Catch'}
                </div>
                <div className="font-display text-base font-extrabold text-[#1C1917]">
                  {isZh ? bestCatch.nameZh : bestCatch.nameEn}
                </div>
                <div className="text-xs font-extrabold text-[#B45309] tabular-nums">
                  {bestCatch.lbs.toLocaleString()} lbs
                </div>
              </div>
            </div>
          )}

          {renderAquariumSection()}

          <p className="text-xs font-bold text-[#57534E] tabular-nums">
            {isZh
              ? `今日剩餘街機代幣額度：${awardResult.remainingDailyCap} / ${ARCADE_DAILY_TOKEN_CAP}`
              : `Remaining Daily Arcade Token Cap: ${awardResult.remainingDailyCap} / ${ARCADE_DAILY_TOKEN_CAP}`}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={startNewTrip}
              className="qv-arcade-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#0891B2] px-5 py-2.5 font-display text-sm font-extrabold text-white"
              style={{ borderBottomColor: '#155E75' }}
            >
              <RotateCcw className="h-4 w-4" />
              <span>{isZh ? '再釣一趟' : 'Fish Again'}</span>
            </button>
            <button
              type="button"
              onClick={onGoToMarket}
              className="qv-arcade-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#FEF3C7] px-5 py-2.5 font-display text-sm font-extrabold text-[#1C1917]"
              style={{ borderBottomColor: '#D97706' }}
            >
              <ShoppingBag className="h-4 w-4 text-[#D97706]" />
              <span>{isZh ? '去抽盲盒！' : 'Open Packs!'}</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="qv-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border border-[#E5DFD3] bg-white px-5 py-2.5 font-display text-sm font-extrabold text-[#57534E]"
            >
              <span>{isZh ? '回到關卡' : 'Back to Quests'}</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
};

