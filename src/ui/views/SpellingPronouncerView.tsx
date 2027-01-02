import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  Eye,
  EyeOff,
  Globe2,
  HelpCircle,
  MessageSquare,
  Mic,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  SkipForward,
  Sparkles,
  Tag,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  audioService,
  pickNextPronouncerVoice,
  type PronouncerVoiceInfo,
} from '../../core/audio';
import { getLocalDateKey } from '../../core/date';
import type {
  PlayerState,
  SpellingPronouncerVoicePref,
} from '../../core/types';
import {
  buildPronouncerQueue,
  computeSpellingExamSnapshot,
  type SpellingPronouncerQueueMode,
} from '../../subjects/english/spellingExamEngine';
import {
  PART_OF_SPEECH_LABELS,
  SPELLING_ORIGIN_GUIDES,
} from '../../subjects/english/spellingOrigins';
import {
  getTodaySpellingDiagnosticTokensEarned,
  SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP,
  type SpellingWordOutcomeInput,
} from '../../subjects/english/spellingStateHelpers';
import {
  maskSpoilerWords,
  splitSyllablesWithStress,
  splitWordTrickyHighlight,
  type SpellingItem,
} from '../../subjects/english/spellingTypes';
import { getSpellingZhMeaning } from '../../subjects/english/spellingZhMeanings';
import { PronouncerVoiceBar } from '../components/PronouncerVoiceBar';
import { useSafeTimers } from '../hooks/useSafeTimers';

export interface SpellingPronouncerCompletePayload {
  outcomes: SpellingWordOutcomeInput[];
  maxStreak: number;
  queueMode: SpellingPronouncerQueueMode;
  examTargetItems?: readonly Pick<SpellingItem, 'word'>[];
  dailyTarget?: number;
  isMistakeRetest?: boolean;
}

export interface SpellingPronouncerCompleteResult {
  tokensAwarded: number;
  dailyBonusAwarded: number;
  remainingDailyCap: number;
  graduatedWords: string[];
  newlyFlaggedReviewWords: string[];
}

interface SpellingPronouncerViewProps {
  player: PlayerState;
  initialQueueMode?: SpellingPronouncerQueueMode;
  onChangeVoicePref?: (pref: SpellingPronouncerVoicePref) => void;
  onCompleteSession: (
    payload: SpellingPronouncerCompletePayload,
  ) => SpellingPronouncerCompleteResult;
  onExit: () => void;
}

type PronouncerPhase = 'setup' | 'drilling' | 'summary';
type PronouncerPerspective = 'parent-judge' | 'child-solo-oral';
type PronouncerSpeed = 0.78 | 0.9 | 1.02;

const QUEUE_MODE_OPTIONS: ReadonlyArray<{
  id: SpellingPronouncerQueueMode;
  label: string;
  desc: string;
}> = [
  { id: 'smart-priority', label: '🎯 今日高危與到期優先', desc: '先考不熟字與 SRS 到期字，再考新字' },
  { id: 'weak-and-trouble', label: '🟠 只考不熟與頑固字', desc: '鎖定曾經拼錯或待複習的高危單字' },
  { id: 'self-known', label: '👀 抽考「自己勾會」', desc: '口頭抽查勾會的字，確認真的會拼' },
  { id: 'all-random', label: '🎲 全範圍隨機抽考', desc: '模擬比賽隨機抽題，測試臨場反應' },
];

const ROUND_SIZE_OPTIONS = [10, 15, 20] as const;
const SPEED_OPTIONS: ReadonlyArray<{ rate: PronouncerSpeed; label: string }> = [
  { rate: 0.78, label: '🐢 慢速 0.78×' },
  { rate: 0.9, label: '⭐ 標準 0.90×' },
  { rate: 1.02, label: '⚡ 實戰 1.02×' },
];

/**
 * Multi-Voice Computer Pronouncer & Parent Oral Dictation Arena (lazy-loaded).
 * - Zero HTML form tags & zero bare Web Speech API calls (100% via `audioService`).
 * - Supports cycling multiple device English voices (US/UK/AU/CA, male/female) OR parent-read mode.
 * - Parent Handheld mode (shows stressed syllables + tricky spelling highlight + big ✅/❌ buttons)
 *   AND Child Solo Oral mode (hides spelling until revealed).
 * - Supports mid-session Save & Finish so car-ride / breakfast drills are never lost.
 */
export const SpellingPronouncerView: React.FC<SpellingPronouncerViewProps> = ({
  player,
  initialQueueMode = 'smart-priority',
  onChangeVoicePref,
  onCompleteSession,
  onExit,
}) => {
  const todayKey = getLocalDateKey();
  const { scheduleTimeout, cancelTimeout, clearAll } = useSafeTimers({
    stopSpeechOnUnmount: true,
  });

  const [phase, setPhase] = useState<PronouncerPhase>('setup');
  const [perspective, setPerspective] = useState<PronouncerPerspective>('parent-judge');
  const [queueMode, setQueueMode] = useState<SpellingPronouncerQueueMode>(initialQueueMode);
  const [roundSize, setRoundSize] = useState<number>(15);
  const [speechSpeed, setSpeechSpeed] = useState<PronouncerSpeed>(0.9);
  const [voicePref, setVoicePref] = useState<SpellingPronouncerVoicePref>(
    () => player.spellingExamPlan?.pronouncerVoicePref ?? { mode: 'shuffle', accentFilter: 'all' },
  );
  const [availableVoices, setAvailableVoices] = useState<PronouncerVoiceInfo[]>(() =>
    audioService.listEnglishVoices(),
  );

  // Active drill state
  const [items, setItems] = useState<SpellingItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [outcomes, setOutcomes] = useState<SpellingWordOutcomeInput[]>([]);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [soloRevealed, setSoloRevealed] = useState(false);
  const [activeVoice, setActiveVoice] = useState<PronouncerVoiceInfo | null>(null);
  const [summaryResult, setSummaryResult] = useState<SpellingPronouncerCompleteResult | null>(null);
  const [runSeed, setRunSeed] = useState(1);

  const gradingRef = useRef(false);
  const completedRef = useRef(false);
  const prevVoiceUriRef = useRef<string | undefined>(undefined);
  const activeVoiceRef = useRef<PronouncerVoiceInfo | null>(activeVoice);
  activeVoiceRef.current = activeVoice;
  const voiceSaltRef = useRef(0);
  const availableVoicesRef = useRef(availableVoices);
  availableVoicesRef.current = availableVoices;
  const voicePrefRef = useRef(voicePref);
  voicePrefRef.current = voicePref;

  const examSnap = useMemo(
    () => computeSpellingExamSnapshot(player, todayKey),
    [player, todayKey],
  );
  const todayTokens = getTodaySpellingDiagnosticTokensEarned(player, todayKey);
  const remainingCap = Math.max(0, SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP - todayTokens);

  const currentItem = phase === 'drilling' ? items[currentIdx] ?? null : null;

  const handleVoicePrefChange = (next: SpellingPronouncerVoicePref) => {
    voicePrefRef.current = next;
    setVoicePref(next);
    onChangeVoicePref?.(next);
    if (phase === 'drilling' && currentItem) {
      clearAll();
      audioService.stopSpeech();
      if (next.mode === 'parent-read') {
        prevVoiceUriRef.current = undefined;
        activeVoiceRef.current = null;
        setActiveVoice(null);
      } else {
        const chosen = pickNextPronouncerVoice(
          availableVoicesRef.current,
          next,
          currentIdx,
          undefined,
          voiceSaltRef.current,
        );
        prevVoiceUriRef.current = chosen?.voiceURI;
        activeVoiceRef.current = chosen;
        setActiveVoice(chosen);
      }
    }
  };

  const handleVoicesReady = useCallback(
    (nextVoices: PronouncerVoiceInfo[]) => {
      availableVoicesRef.current = nextVoices;
      setAvailableVoices(nextVoices);
      if (
        phase === 'drilling' &&
        voicePrefRef.current.mode !== 'parent-read' &&
        nextVoices.length >= 2
      ) {
        const cur = activeVoiceRef.current;
        if (!cur || cur.syntheticPreset) {
          const upgraded = pickNextPronouncerVoice(
            nextVoices,
            voicePrefRef.current,
            currentIdx,
            undefined,
            voiceSaltRef.current,
          );
          prevVoiceUriRef.current = upgraded?.voiceURI;
          activeVoiceRef.current = upgraded;
          setActiveVoice(upgraded);
        }
      }
    },
    [phase, currentIdx],
  );

  const speakWithVoice = useCallback(
    (text: string, voice: PronouncerVoiceInfo | null, rateOverride?: number) => {
      if (voicePrefRef.current.mode === 'parent-read') return;
      const baseRate = rateOverride ?? speechSpeed;
      const adjustedRate = Math.max(
        0.62,
        Math.min(1.22, baseRate + (voice?.syntheticPreset?.rateOffset ?? 0)),
      );
      audioService.speak(text, voice?.lang || 'en-US', adjustedRate, {
        voiceURI: voice?.voiceURI,
        pitch: voice?.syntheticPreset?.pitch ?? 1.0,
      });
    },
    [speechSpeed],
  );

  const speakWithVoiceRef = useRef(speakWithVoice);
  speakWithVoiceRef.current = speakWithVoice;

  // Pick a fresh voice and auto-speak ONLY when entering a new question during drilling
  useEffect(() => {
    gradingRef.current = false;
    if (phase !== 'drilling' || !currentItem) return;

    const chosen = pickNextPronouncerVoice(
      availableVoicesRef.current,
      voicePrefRef.current,
      currentIdx,
      prevVoiceUriRef.current,
      voiceSaltRef.current,
    );
    prevVoiceUriRef.current = chosen?.voiceURI;
    setActiveVoice(chosen);

    if (voicePrefRef.current.mode === 'parent-read') return;
    const tid = scheduleTimeout(() => {
      speakWithVoiceRef.current(currentItem.word, chosen);
    }, 160);
    return () => {
      cancelTimeout(tid);
    };
  }, [phase, currentIdx, currentItem, scheduleTimeout, cancelTimeout]);

  // Keep preview active voice updated in setup phase
  const previewVoice = useMemo(
    () => pickNextPronouncerVoice(availableVoices, voicePref, 0),
    [availableVoices, voicePref],
  );

  const [isMissedRetestRun, setIsMissedRetestRun] = useState(false);

  const launchDrillWithItems = (nextItems: SpellingItem[], isRetest: boolean) => {
    if (nextItems.length === 0) return;
    clearAll();
    audioService.stopSpeech();
    completedRef.current = false;
    gradingRef.current = false;
    prevVoiceUriRef.current = undefined;
    voiceSaltRef.current = 0;
    setIsMissedRetestRun(isRetest);
    setItems(nextItems);
    setCurrentIdx(0);
    setOutcomes([]);
    setCurrentStreak(0);
    setMaxStreak(0);
    setSoloRevealed(false);
    setSummaryResult(null);
    setPhase('drilling');
  };

  const launchDrill = () => {
    const nextSeed = runSeed + 1;
    setRunSeed(nextSeed);
    const nextItems = buildPronouncerQueue(
      player,
      queueMode,
      roundSize,
      todayKey,
      nextSeed * 19 + (Date.now() % 997),
    );
    launchDrillWithItems(nextItems, false);
  };

  const launchMissedRetest = () => {
    const missedSet = new Set(
      outcomes.filter((o) => !o.firstTryCorrect).map((o) => o.word.trim().toLowerCase()),
    );
    const missedItems = items.filter((it) => missedSet.has(it.word.trim().toLowerCase()));
    launchDrillWithItems(missedItems, true);
  };

  const finishDrill = useCallback(
    (finalOutcomes: SpellingWordOutcomeInput[], bestStreak: number) => {
      if (completedRef.current) return;
      completedRef.current = true;
      clearAll();
      audioService.stopSpeech();

      if (finalOutcomes.length === 0) {
        onExit();
        return;
      }
      const res = onCompleteSession({
        outcomes: finalOutcomes,
        maxStreak: bestStreak,
        queueMode,
        examTargetItems: examSnap?.targetItems,
        dailyTarget: examSnap?.dailyQuota.totalTarget,
        isMistakeRetest: isMissedRetestRun,
      });
      setSummaryResult(res);
      if (res.tokensAwarded > 0 || res.dailyBonusAwarded > 0) {
        audioService.playChest();
      } else {
        audioService.playCorrect(2);
      }
      setPhase('summary');
    },
    [clearAll, examSnap, isMissedRetestRun, onCompleteSession, onExit, queueMode],
  );

  const handleGrade = (firstTryCorrect: boolean) => {
    if (!currentItem || gradingRef.current || completedRef.current) return;
    gradingRef.current = true;
    clearAll();
    audioService.stopSpeech();

    const nextOutcomes: SpellingWordOutcomeInput[] = [
      ...outcomes,
      { word: currentItem.word, firstTryCorrect },
    ];
    const nextStreak = firstTryCorrect ? currentStreak + 1 : 0;
    const nextMax = Math.max(maxStreak, nextStreak);
    setOutcomes(nextOutcomes);
    setCurrentStreak(nextStreak);
    setMaxStreak(nextMax);

    if (firstTryCorrect) {
      audioService.playCorrect(Math.min(5, nextStreak));
    } else {
      audioService.playNudge();
    }

    if (currentIdx + 1 >= items.length) {
      finishDrill(nextOutcomes, nextMax);
    } else {
      setSoloRevealed(false);
      setCurrentIdx((i) => i + 1);
    }
  };

  const handleSkip = () => {
    if (!currentItem || gradingRef.current || completedRef.current) return;
    gradingRef.current = true;
    clearAll();
    audioService.stopSpeech();
    if (currentIdx + 1 >= items.length) {
      finishDrill(outcomes, maxStreak);
    } else {
      setSoloRevealed(false);
      setCurrentIdx((i) => i + 1);
    }
  };

  const handleSwitchVoiceAndReplay = () => {
    if (!currentItem || voicePrefRef.current.mode === 'parent-read') return;
    clearAll();
    audioService.stopSpeech();
    const nextSalt = voiceSaltRef.current + 1;
    voiceSaltRef.current = nextSalt;
    const rotatedPref: SpellingPronouncerVoicePref =
      voicePrefRef.current.mode === 'fixed'
        ? { mode: 'shuffle', accentFilter: 'all' }
        : voicePrefRef.current;
    const altVoice = pickNextPronouncerVoice(
      availableVoicesRef.current,
      rotatedPref,
      currentIdx + 1,
      activeVoice?.voiceURI,
      nextSalt,
    );
    prevVoiceUriRef.current = altVoice?.voiceURI;
    setActiveVoice(altVoice);
    speakWithVoice(currentItem.word, altVoice);
  };

  const handleSafeExit = () => {
    clearAll();
    audioService.stopSpeech();
    onExit();
  };

  // ═══════════ PHASE C: SUMMARY ═══════════
  if (phase === 'summary' && summaryResult) {
    const correctCount = outcomes.filter((o) => o.firstTryCorrect).length;
    const accuracyPct = outcomes.length > 0 ? Math.round((correctCount / outcomes.length) * 100) : 0;
    const missedWords = outcomes.filter((o) => !o.firstTryCorrect).map((o) => o.word);

    return (
      <div
        data-testid="spelling-pronouncer-summary"
        className="mx-auto max-w-2xl space-y-4 pb-10"
      >
        <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-5 sm:p-6 shadow-[0_6px_0_#1C1917] space-y-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-3 py-0.5 text-[11px] font-extrabold text-[#6D28D9]">
              <Mic className="h-3.5 w-3.5" />
              <span>
                {isMissedRetestRun
                  ? '錯字口頭重考結算 · 已同步至記憶曲線（SRS）'
                  : '多語音口頭抽考結算 · 已同步至記憶曲線（SRS）'}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
              🎙️ {isMissedRetestRun ? '錯字口考完成！' : '口考完成！'}
              {correctCount}/{outcomes.length} 題（{accuracyPct}%）
            </h1>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
            <div className="rounded-2xl border-2 border-[#A7F3D0] bg-[#ECFDF5] p-3.5">
              <div className="text-xs font-extrabold text-[#047857]">口考正確率</div>
              <div className="font-display text-2xl font-extrabold text-[#065F46]">{accuracyPct}%</div>
              <div className="text-[11px] font-bold text-[#047857]">最長連對 {maxStreak} 題</div>
            </div>

            <div className="rounded-2xl border-2 border-[#FDE68A] bg-[#FFFBEB] p-3.5">
              <div className="text-xs font-extrabold text-[#B45309]">獲得代幣</div>
              <div className="font-display text-2xl font-extrabold text-[#D97706] inline-flex items-center gap-1">
                <Coins className="h-5 w-5" />+
                {summaryResult.tokensAwarded + summaryResult.dailyBonusAwarded}
              </div>
              <div className="text-[11px] font-bold text-[#B45309]">
                {summaryResult.dailyBonusAwarded > 0
                  ? `含今日達標加碼 +${summaryResult.dailyBonusAwarded}`
                  : `今日額度剩 ${summaryResult.remainingDailyCap}/${SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP}`}
              </div>
            </div>

            <div className="rounded-2xl border-2 border-[#DDD6FE] bg-[#F5F3FF] p-3.5">
              <div className="text-xs font-extrabold text-[#6D28D9]">記憶曲線更新</div>
              <div className="font-display text-2xl font-extrabold text-[#5B21B6]">
                {summaryResult.graduatedWords.length} 詞畢業
              </div>
              <div className="text-[11px] font-bold text-[#6D28D9]">
                {summaryResult.graduatedWords.length > 0
                  ? 'SRS 將在 1–2 天後自動複查'
                  : '口考認證已記入歷史紀錄'}
              </div>
            </div>
          </div>

          {missedWords.length > 0 && (
            <div className="rounded-2xl border-2 border-[#FED7AA] bg-[#FFF7ED] p-3.5 space-y-2">
              <div className="text-xs font-extrabold text-[#9A3412]">
                🟠 本輪錯字（已自動加入高危優先複習佇列）：
              </div>
              <div className="flex flex-wrap gap-1.5">
                {missedWords.map((w) => {
                  const zh = getSpellingZhMeaning(w);
                  return (
                    <span
                      key={w}
                      className="rounded-full border border-[#FDBA74] bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#9A3412]"
                    >
                      {w}
                      {zh ? ` (${zh})` : ''}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {missedWords.length > 0 && (
              <button
                type="button"
                data-testid="pronouncer-retest-missed-btn"
                onClick={launchMissedRetest}
                className="qv-btn flex-1 inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#EA580C] px-4 py-2 font-display text-sm font-extrabold text-white"
              >
                <RotateCcw className="h-4 w-4" />
                <span>🎯 只重考這 {missedWords.length} 個錯字</span>
              </button>
            )}
            <button
              type="button"
              onClick={launchDrill}
              className="qv-arcade-btn flex-1 inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-4 py-2 font-display text-sm font-extrabold text-[#1C1917]"
              style={{ borderBottomColor: '#B45309' }}
            >
              <RotateCcw className="h-4 w-4" />
              <span>再考下一輪！</span>
            </button>
            <button
              type="button"
              onClick={handleSafeExit}
              className="qv-btn flex-1 min-h-[46px] rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF8F4] px-4 py-2 font-display text-sm font-extrabold text-[#1C1917]"
            >
              返回 Spelling Bee
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ═══════════ PHASE B: ACTIVE ORAL PRONOUNCER DRILL ═══════════
  if (phase === 'drilling' && currentItem) {
    const zhMeaning = currentItem.zhMeaning || getSpellingZhMeaning(currentItem.word);
    const stressSyllables = splitSyllablesWithStress(currentItem.word, currentItem.syllables);
    const trickyParts = splitWordTrickyHighlight(currentItem.word, currentItem.trickyPart, false);
    const originGuide = SPELLING_ORIGIN_GUIDES[currentItem.languageOfOrigin];
    const posMeta = PART_OF_SPEECH_LABELS[currentItem.partOfSpeech];
    const fullSentence = currentItem.contextSentence.replace(/___/g, currentItem.word);
    const maskedSentence = maskSpoilerWords(currentItem.contextSentence, [currentItem.word]);
    const showSpelling = perspective === 'parent-judge' || soloRevealed;
    const progressPct = Math.round(((currentIdx + 1) / Math.max(1, items.length)) * 100);

    return (
      <div
        data-testid="spelling-pronouncer-drilling"
        className="mx-auto max-w-2xl space-y-4 pb-12"
      >
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleSafeExit}
            className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-white px-3 py-1.5 text-xs font-extrabold text-[#57534E]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>離開</span>
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="pronouncer-toggle-perspective"
              onClick={() => {
                setPerspective((p) => (p === 'parent-judge' ? 'child-solo-oral' : 'parent-judge'));
                setSoloRevealed(false);
              }}
              className="qv-btn inline-flex min-h-[36px] items-center gap-1 rounded-full border-2 border-[#1C1917] bg-white px-3 py-1 text-xs font-extrabold text-[#1C1917]"
            >
              {perspective === 'parent-judge' ? (
                <>
                  <Eye className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                  <span>家長手持模式</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5 shrink-0 text-[#7C3AED]" />
                  <span>孩子獨自口拼</span>
                </>
              )}
            </button>

            {outcomes.length > 0 && (
              <button
                type="button"
                data-testid="pronouncer-save-early-btn"
                onClick={() => finishDrill(outcomes, maxStreak)}
                className="qv-btn inline-flex min-h-[36px] items-center gap-1 rounded-full border-2 border-[#059669] bg-[#ECFDF5] px-3 py-1 text-xs font-extrabold text-[#047857]"
              >
                <Save className="h-3.5 w-3.5" />
                <span>結束並存檔 ({outcomes.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* Multi-Voice Pronouncer Live Bar */}
        <PronouncerVoiceBar
          pref={voicePref}
          onChangePref={handleVoicePrefChange}
          activeVoice={activeVoice}
          compact
          onVoicesReady={handleVoicesReady}
        />

        {/* Active Word Card */}
        <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-5 sm:p-6 shadow-[0_6px_0_#1C1917] space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
              <h1 className="font-display text-base sm:text-lg text-[#1C1917]">
                🎙️ 多語音發音官口考
              </h1>
              <span className="rounded-full bg-[#F5F3FF] border border-[#DDD6FE] px-3 py-0.5 text-[#6D28D9] tabular-nums">
                第 {currentIdx + 1} / {items.length} 題 · 連對 {currentStreak}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#F3EFE7]">
              <div
                className="h-full rounded-full bg-[#7C3AED] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Word Reveal / Hidden Panel */}
          <div className="rounded-2xl border-2 border-[#FDE68A] bg-[#FFFDF7] p-4 sm:p-5 text-center space-y-2.5">
            {showSpelling ? (
              <>
                <div
                  data-testid="pronouncer-visible-word"
                  className="font-display text-3xl sm:text-4xl font-extrabold tracking-wide text-[#1C1917]"
                >
                  {trickyParts.match ? (
                    <>
                      <span>{trickyParts.before}</span>
                      <span className="rounded-lg bg-[#FEF3C7] px-1 text-[#B45309] underline decoration-wavy decoration-[#EA580C]">
                        {trickyParts.match}
                      </span>
                      <span>{trickyParts.after}</span>
                    </>
                  ) : (
                    currentItem.word
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-[#57534E]">
                  <span className="rounded-full bg-white border border-[#E5DFD3] px-2.5 py-0.5 font-mono">
                    {stressSyllables.parts.map((part, i) => {
                      const isStressed =
                        stressSyllables.parts.length > 1 && i === stressSyllables.stressIndex;
                      return (
                        <React.Fragment key={`${part}-${i}`}>
                          {i > 0 && <span className="text-[#A8A29E]">·</span>}
                          <span className={isStressed ? 'font-extrabold text-[#B45309] underline' : ''}>
                            {isStressed ? `ˈ${part}` : part}
                          </span>
                        </React.Fragment>
                      );
                    })}
                  </span>
                  {zhMeaning && (
                    <span className="rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-0.5 text-[#1D4ED8] font-extrabold">
                      {zhMeaning}
                    </span>
                  )}
                  {!currentItem.isUnenrichedCustom && (
                    <span className="rounded-full bg-[#F5F3FF] border border-[#DDD6FE] px-2.5 py-0.5 text-[#6D28D9]">
                      {originGuide.emoji} {originGuide.zhLabel} · {posMeta.zhLabel}
                    </span>
                  )}
                </div>

                <p className="text-xs font-semibold text-[#57534E]">{currentItem.definition}</p>
                <p className="text-xs italic text-[#78716C]">&ldquo;{maskedSentence}&rdquo;</p>
              </>
            ) : (
              <div className="py-4 space-y-3">
                <div className="inline-flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#1C1917] bg-[#1E1B4B] text-[#FDE047]">
                  <Mic className="h-7 w-7" />
                </div>
                <p className="font-display text-base font-extrabold text-[#1C1917]">
                  請仔細聽發音官唸字，再大聲口頭拼出來！
                </p>
                <p className="text-xs font-semibold text-[#57534E]">
                  拼完後點下方「👀 揭曉拼法」自己對答案
                </p>
                <button
                  type="button"
                  data-testid="pronouncer-reveal-solo-btn"
                  onClick={() => setSoloRevealed(true)}
                  className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#FEF3C7] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-[#92400E]"
                >
                  <Eye className="h-4 w-4" />
                  <span>👀 揭曉拼法對答案</span>
                </button>
              </div>
            )}
          </div>

          {/* Computer Pronouncer 5-Clue Action Strip */}
          {voicePref.mode !== 'parent-read' && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  data-testid="pronouncer-speak-word"
                  onClick={() => speakWithVoice(currentItem.word, activeVoice)}
                  className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#1E1B4B] px-4 py-2 font-display text-xs sm:text-sm font-extrabold text-[#FDE047]"
                >
                  <Volume2 className="h-4 w-4 shrink-0" />
                  <span>電腦唸單字</span>
                </button>

                <button
                  type="button"
                  onClick={() => speakWithVoice(currentItem.word, activeVoice, 0.72)}
                  className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF8F4] px-3 py-2 text-xs font-extrabold text-[#1C1917]"
                >
                  <span>🐢 慢速唸</span>
                </button>

                <button
                  type="button"
                  data-testid="pronouncer-switch-voice-replay"
                  onClick={handleSwitchVoiceAndReplay}
                  className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#DDD6FE] bg-[#F5F3FF] px-3 py-2 text-xs font-extrabold text-[#6D28D9]"
                >
                  <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                  <span>換一位發音官重唸</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => speakWithVoice(currentItem.definition, activeVoice)}
                  className="qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#E5DFD3] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#44403C]"
                >
                  <HelpCircle className="h-3.5 w-3.5 text-[#2563EB]" />
                  <span>唸定義</span>
                </button>
                <button
                  type="button"
                  onClick={() => speakWithVoice(fullSentence, activeVoice)}
                  className="qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#E5DFD3] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#44403C]"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-[#059669]" />
                  <span>唸例句</span>
                </button>
                {!currentItem.isUnenrichedCustom && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        speakWithVoice(
                          `Language of origin: ${originGuide.label}.`,
                          activeVoice,
                        )
                      }
                      className="qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#E5DFD3] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#44403C]"
                    >
                      <Globe2 className="h-3.5 w-3.5 text-[#7C3AED]" />
                      <span>唸字源</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        speakWithVoice(`Part of speech: ${posMeta.label}.`, activeVoice)
                      }
                      className="qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#E5DFD3] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#44403C]"
                    >
                      <Tag className="h-3.5 w-3.5 text-[#D97706]" />
                      <span>唸詞性</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Huge Tactile Grade Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              data-testid="pronouncer-grade-wrong"
              disabled={!showSpelling}
              onClick={() => handleGrade(false)}
              className="qv-btn inline-flex min-h-[56px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#FEE2E2] px-3 sm:px-4 py-3 font-display text-sm sm:text-base font-extrabold text-[#B91C1C] disabled:opacity-45"
            >
              <XCircle className="h-5 w-5 shrink-0" />
              <span>拼錯 · 加入複習</span>
            </button>

            <button
              type="button"
              data-testid="pronouncer-grade-correct"
              disabled={!showSpelling}
              onClick={() => handleGrade(true)}
              className="qv-arcade-btn inline-flex min-h-[56px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#10B981] px-3 sm:px-4 py-3 font-display text-sm sm:text-base font-extrabold text-white disabled:opacity-45"
              style={{ borderBottomColor: '#047857' }}
            >
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>拼對了！</span>
            </button>
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-[#78716C] hover:text-[#1C1917]"
            >
              <SkipForward className="h-3.5 w-3.5 shrink-0" />
              <span>這題先跳過（不記入對錯）</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ═══════════ PHASE A: PRONOUNCER SETUP LOBBY ═══════════
  return (
    <div
      data-testid="spelling-pronouncer-setup"
      className="mx-auto max-w-2xl space-y-4 pb-10"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleSafeExit}
          className="qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-white px-3.5 py-1.5 text-xs sm:text-sm font-extrabold text-[#57534E]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>返回 Spelling Bee</span>
        </button>

        <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1 text-xs font-extrabold text-[#92400E] tabular-nums">
          今日獎勵額度剩 {remainingCap}/{SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP} 代幣
        </span>
      </div>

      <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-5 sm:p-6 shadow-[0_6px_0_#1C1917] space-y-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-3 py-0.5 text-[11px] font-extrabold text-[#6D28D9]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {examSnap
                ? `🎯 鎖定備賽範圍：${examSnap.plan.title}（${examSnap.totalWords} 詞）`
                : '全詞庫 460 詞口頭實戰模式'}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
            🎙️ 多語音電腦發音官口考
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-[#57534E]">
            讓電腦用不同性別與腔調（美／英／澳／加）輪番當發音官唸字，訓練孩子習慣真實考場的口頭拼字！答對或答錯都會即時同步寫回記憶曲線（SRS）。
          </p>
        </div>

        {/* Multi-Voice Pronouncer Config */}
        <PronouncerVoiceBar
          pref={voicePref}
          onChangePref={handleVoicePrefChange}
          activeVoice={previewVoice}
          onVoicesReady={handleVoicesReady}
        />

        {/* Perspective Mode */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            aria-pressed={perspective === 'parent-judge'}
            onClick={() => setPerspective('parent-judge')}
            className={`qv-btn rounded-2xl border-2 p-3 text-left ${
              perspective === 'parent-judge'
                ? 'border-[#1C1917] bg-[#FFFBEB] text-[#92400E]'
                : 'border-[#E5DFD3] bg-white text-[#57534E]'
            }`}
          >
            <div className="font-display text-sm font-extrabold">👨‍👩‍👧 家長手持發音官模式</div>
            <p className="text-[11px] font-semibold mt-0.5 opacity-85">
              螢幕顯示答案與音節，可讓電腦代唸或自己唸，聽完孩子口拼後按大按鈕記 ✅/❌
            </p>
          </button>

          <button
            type="button"
            aria-pressed={perspective === 'child-solo-oral'}
            onClick={() => setPerspective('child-solo-oral')}
            className={`qv-btn rounded-2xl border-2 p-3 text-left ${
              perspective === 'child-solo-oral'
                ? 'border-[#1C1917] bg-[#F5F3FF] text-[#5B21B6]'
                : 'border-[#E5DFD3] bg-white text-[#57534E]'
            }`}
          >
            <div className="font-display text-sm font-extrabold">🙈 孩子獨自口拼模式</div>
            <p className="text-[11px] font-semibold mt-0.5 opacity-85">
              先遮住拼法只聽發音官唸字，孩子大聲拼完再翻開對答案、誠實回報
            </p>
          </button>
        </div>

        {/* Queue Selection */}
        <div className="space-y-2">
          <div className="text-xs font-extrabold text-[#44403C]">出題優先順序</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {QUEUE_MODE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={queueMode === opt.id}
                onClick={() => setQueueMode(opt.id)}
                className={`qv-btn rounded-2xl border-2 px-3 py-2 text-left ${
                  queueMode === opt.id
                    ? 'border-[#1C1917] bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'border-[#E5DFD3] bg-white text-[#57534E]'
                }`}
              >
                <div className="text-xs font-extrabold">{opt.label}</div>
                <div className="text-[11px] font-semibold opacity-80">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Round Size & Speed */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF8F4] p-3 space-y-1.5">
            <div className="text-xs font-extrabold text-[#44403C]">每輪題數（隨時可提前存檔）</div>
            <div className="flex gap-1.5">
              {ROUND_SIZE_OPTIONS.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  aria-pressed={roundSize === sz}
                  onClick={() => setRoundSize(sz)}
                  className={`qv-btn flex-1 rounded-xl border py-1 text-xs font-extrabold ${
                    roundSize === sz
                      ? 'border-[#1C1917] bg-[#1C1917] text-white'
                      : 'border-[#E5DFD3] bg-white text-[#57534E]'
                  }`}
                >
                  {sz} 題
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF8F4] p-3 space-y-1.5">
            <div className="text-xs font-extrabold text-[#44403C]">發音官語速</div>
            <div className="flex gap-1.5">
              {SPEED_OPTIONS.map((sp) => (
                <button
                  key={sp.rate}
                  type="button"
                  aria-pressed={speechSpeed === sp.rate}
                  onClick={() => setSpeechSpeed(sp.rate)}
                  className={`qv-btn flex-1 rounded-xl border py-1 text-[11px] font-extrabold ${
                    speechSpeed === sp.rate
                      ? 'border-[#1C1917] bg-[#1C1917] text-white'
                      : 'border-[#E5DFD3] bg-white text-[#57534E]'
                  }`}
                >
                  {sp.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="pronouncer-start-btn"
          onClick={launchDrill}
          className="qv-arcade-btn w-full inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-6 py-3 font-display text-base font-extrabold text-[#1C1917]"
          style={{ borderBottomColor: '#B45309' }}
        >
          <Play className="h-5 w-5 fill-current" />
          <span>開始多語音口頭抽考！（{roundSize} 題）</span>
        </button>

        {examSnap && (
          <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-[#78716C]">
            <Trophy className="h-3.5 w-3.5 text-[#D97706]" />
            <span>
              本場範圍內尚有 🟠 {examSnap.needReviewCount} 不熟詞 · 🔄 {examSnap.dueReviewCount} SRS 到期詞 · 已口考過 {examSnap.oralVerifiedCount} 詞
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
