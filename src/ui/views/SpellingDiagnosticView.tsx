import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  Delete,
  Eye,
  EyeOff,
  Flag,
  HelpCircle,
  Keyboard,
  Play,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Square,
  Stethoscope,
  Target,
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
  SpellingDiagnosticSessionSize,
  SpellingPronouncerVoicePref,
} from '../../core/types';
import {
  BEE_MASTERY_CROWN_PCT,
  BEE_MASTERY_CROWN_UPGRADE_BONUS,
  BEE_MASTERY_TROPHY_BONUS,
  BEE_MASTERY_TROPHY_PCT,
  buildProgressiveSweepItems,
  buildQuickDiagnosticItems,
  buildSpellingMistakeRetestItems,
  computeBeeLevelMastery,
  computeSessionOriginBreakdown,
  DEFAULT_SESSION_SIZE_BY_LEVEL,
  estimateRemainingSweepSessions,
  getSpellingItemsByBeeLevel,
  getSpellingWordGraduationStreak,
  getTodaySpellingDiagnosticTokensEarned,
  normalizeSpellingWordKey,
  REVIEW_GRADUATION_STREAK,
  SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP,
  SPELLING_SESSION_SIZE_OPTIONS,
  type SpellingDiagnosticMode,
  type SpellingDiagnosticRewardResult,
  type SpellingRetestScope,
  type SpellingWordOutcomeInput,
} from '../../subjects/english/spellingDiagnosticEngine';
import {
  buildDailyExamPrepBatch,
  buildMockBeeBatch,
  computeSpellingExamSnapshot,
} from '../../subjects/english/spellingExamEngine';
import {
  BEE_LEVEL_META,
  PART_OF_SPEECH_LABELS,
  SPELLING_ORIGIN_GUIDES,
  type SpellingBeeLevel,
} from '../../subjects/english/spellingOrigins';
import {
  buildSpellingLetterTiles,
  GENERIC_CUSTOM_SPELLING_DEF,
  maskSpoilerWords,
  splitWordTrickyHighlight,
  type SpellingItem,
} from '../../subjects/english/spellingTypes';
import { getSpellingZhMeaning } from '../../subjects/english/spellingZhMeanings';
import { CollectibleArt } from '../artwork/CollectibleArt';
import { SpellingDiagnosticSvg } from '../artwork/SpellingDiagnosticSvg';
import { PronouncerVoiceBar } from '../components/PronouncerVoiceBar';
import { useKeyboardSafeArea } from '../hooks/useKeyboardSafeArea';

export type SpellingVoiceMode = 'en-only' | 'bilingual' | 'zh-prompt';

export interface SpellingDiagnosticCompleteInput {
  level: SpellingBeeLevel;
  mode: SpellingDiagnosticMode;
  outcomes: SpellingWordOutcomeInput[];
  levelItems: readonly SpellingItem[];
  maxStreak?: number;
  newWordKeys?: string[];
  reviewWordKeys?: string[];
  targetQuestSetId?: string;
  dailyTarget?: number;
  isStrictBlind?: boolean;
}

interface SpellingDiagnosticViewProps {
  player: PlayerState;
  equippedCollectibleId: string;
  isAvatarShiny?: boolean;
  initialLevel?: SpellingBeeLevel;
  initialMode?: SpellingDiagnosticMode;
  initialRetestScope?: 'today' | 'all';
  initialRetestWords?: string[];
  initialInputMode?: 'tiles' | 'keyboard';
  initialVoiceMode?: SpellingVoiceMode;
  initialStrictMockRetest?: boolean;
  targetQuestSetId?: string;
  onChangePreferredSessionSize: (size: SpellingDiagnosticSessionSize) => void;
  onChangeVoicePref?: (pref: SpellingPronouncerVoicePref) => void;
  onCompleteSession: (input: SpellingDiagnosticCompleteInput) => SpellingDiagnosticRewardResult;
  onStartWeakDrill?: (missedItems: SpellingItem[], level: SpellingBeeLevel) => void;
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

type DiagnosticPhase = 'setup' | 'study' | 'testing' | 'summary';

interface QuestionFeedback {
  correct: boolean;
  attempt: string;
  skipped: boolean;
}

/**
 * Lazy-loaded Spelling Bee 分級測驗、考完全部、今日備賽配額、全真 Mock Bee 模擬賽＆錯字重背重考專館。
 * - 零 HTML 表單元素（嚴守沙盒鐵律）
 * - 支援 One Bee / Two Bee / Three Bee ＋ 備賽範圍（含 500 詞學校官方字表）
 * - 支援「🏁 考完全部」、「🩺 快速小測」、「🚀 今日備賽配額（Exam-Aware SRS）」、「🎭 全真 Mock Bee」與「🔁 錯字重背閃卡 → 原方式重考」
 */
export const SpellingDiagnosticView: React.FC<SpellingDiagnosticViewProps> = ({
  player,
  equippedCollectibleId,
  isAvatarShiny = false,
  initialLevel = 'one-bee',
  initialMode = 'sweep',
  initialRetestScope = 'today',
  initialRetestWords,
  initialInputMode,
  initialVoiceMode,
  initialStrictMockRetest = false,
  targetQuestSetId,
  onChangePreferredSessionSize,
  onChangeVoicePref,
  onCompleteSession,
  onExit,
  onGoToMarket,
}) => {
  const [phase, setPhase] = useState<DiagnosticPhase>(() =>
    initialMode === 'mistake-retest' ? 'study' : 'setup',
  );
  const [selectedLevel, setSelectedLevel] = useState<SpellingBeeLevel>(initialLevel);
  const [selectedMode, setSelectedMode] = useState<SpellingDiagnosticMode>(initialMode);
  const [voiceMode, setVoiceMode] = useState<SpellingVoiceMode>(
    initialVoiceMode ?? (initialMode === 'mock-stage' || initialStrictMockRetest ? 'en-only' : 'bilingual'),
  );
  const [inputMode, setInputMode] = useState<'tiles' | 'keyboard'>(
    initialInputMode ??
      (initialMode === 'mock-stage' || initialMode === 'mistake-retest' || initialStrictMockRetest
        ? 'keyboard'
        : 'tiles'),
  );
  const [localSessionSize, setLocalSessionSize] = useState<SpellingDiagnosticSessionSize>(
    () =>
      initialMode === 'mock-stage'
        ? 15
        : player.spellingPreferredSessionSize ?? DEFAULT_SESSION_SIZE_BY_LEVEL[initialLevel],
  );
  const [hasExplicitSizeChoice, setHasExplicitSizeChoice] = useState<boolean>(
    () => player.spellingPreferredSessionSize !== undefined,
  );

  // Mistake retest & study flashcard state
  const [retestScope, setRetestScope] = useState<SpellingRetestScope>(() =>
    initialRetestWords && initialRetestWords.length > 0 ? 'session' : initialRetestScope,
  );
  const [retestExplicitWords, setRetestExplicitWords] = useState<string[] | undefined>(
    initialRetestWords,
  );
  const [isStrictMockRetest, setIsStrictMockRetest] = useState<boolean>(initialStrictMockRetest);
  const [studyCoverWords, setStudyCoverWords] = useState<boolean>(false);
  const [studyPeekedIds, setStudyPeekedIds] = useState<Record<string, boolean>>({});
  const [studyReadingIdx, setStudyReadingIdx] = useState<number | null>(null);

  // Multi-voice Computer Pronouncer state (used in mock-stage & strict mock retest)
  const [pronouncerPref, setPronouncerPref] = useState<SpellingPronouncerVoicePref>(() => {
    const saved = player.spellingExamPlan?.pronouncerVoicePref;
    if (saved && saved.mode !== 'parent-read') return saved;
    return { mode: 'shuffle', accentFilter: 'all' };
  });
  const [availableVoices, setAvailableVoices] = useState<PronouncerVoiceInfo[]>(() =>
    audioService.listEnglishVoices(),
  );
  const [activeMockVoice, setActiveMockVoice] = useState<PronouncerVoiceInfo | null>(null);

  // Active exam state
  const [items, setItems] = useState<SpellingItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [outcomes, setOutcomes] = useState<SpellingWordOutcomeInput[]>([]);
  const [typedText, setTypedText] = useState('');
  const [pickedTileIndices, setPickedTileIndices] = useState<number[]>([]);
  const [showEnClues, setShowEnClues] = useState(false);
  const [feedback, setFeedback] = useState<QuestionFeedback | null>(null);
  const [isReviewBoostRun, setIsReviewBoostRun] = useState(false);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);

  // Summary state
  const [summaryResult, setSummaryResult] = useState<SpellingDiagnosticRewardResult | null>(null);
  const [runSeed, setRunSeed] = useState(1);

  const submittingRef = useRef(false);
  const advancingRef = useRef(false);
  const completedRef = useRef(false);
  const advanceTimerRef = useRef<number | null>(null);
  const speakTimerRef = useRef<number | null>(null);
  const studyReadTimerRef = useRef<number | null>(null);
  const studyReadSeqRef = useRef(0);
  const prevVoiceUriRef = useRef<string | undefined>(undefined);
  const voiceSaltRef = useRef(0);
  const availableVoicesRef = useRef(availableVoices);
  availableVoicesRef.current = availableVoices;
  const pronouncerPrefRef = useRef(pronouncerPref);
  pronouncerPrefRef.current = pronouncerPref;
  const batchMetaRef = useRef<{ newWordKeys: string[]; reviewWordKeys: string[] }>({
    newWordKeys: [],
    reviewWordKeys: [],
  });

  const { bottomPaddingPx, handleFocus, handleBlur } = useKeyboardSafeArea();

  const stopStudyAutoRead = useCallback(() => {
    studyReadSeqRef.current += 1;
    if (studyReadTimerRef.current !== null) {
      window.clearTimeout(studyReadTimerRef.current);
      studyReadTimerRef.current = null;
    }
    setStudyReadingIdx(null);
    audioService.stopSpeech();
  }, []);

  const clearTimers = useCallback(() => {
    studyReadSeqRef.current += 1;
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (speakTimerRef.current !== null) {
      window.clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
    if (studyReadTimerRef.current !== null) {
      window.clearTimeout(studyReadTimerRef.current);
      studyReadTimerRef.current = null;
    }
    setStudyReadingIdx(null);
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

  const examSnap = useMemo(
    () => computeSpellingExamSnapshot(player, todayKey),
    [player, todayKey],
  );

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
  const isMistakeRetest = selectedMode === 'mistake-retest';
  const isMockStage = selectedMode === 'mock-stage' || (isMistakeRetest && isStrictMockRetest);
  const isDailyPrep = selectedMode === 'daily-prep';

  const retestPlayerSource = summaryResult?.state ?? player;
  const retestBatch = useMemo(
    () =>
      buildSpellingMistakeRetestItems(retestPlayerSource, {
        scope: retestScope,
        todayKey,
        explicitWords: retestScope === 'session' ? retestExplicitWords : undefined,
        maxCount: 20,
      }),
    [retestPlayerSource, retestScope, todayKey, retestExplicitWords],
  );

  const remainingSweepSessions = useMemo(
    () => estimateRemainingSweepSessions(activeSummary.untestedCount, localSessionSize),
    [activeSummary.untestedCount, localSessionSize],
  );

  const currentItem = phase === 'testing' ? items[currentIdx] ?? null : null;
  const currentZhMeaning = currentItem
    ? currentItem.zhMeaning || getSpellingZhMeaning(currentItem.word)
    : undefined;

  const tiles = useMemo(
    () => (currentItem ? buildSpellingLetterTiles(currentItem.word, currentIdx + runSeed * 7) : []),
    [currentItem, currentIdx, runSeed],
  );

  const currentAnswer =
    !isMockStage && inputMode === 'tiles'
      ? pickedTileIndices.map((idx) => tiles[idx] ?? '').join('')
      : typedText;

  const activeMockVoiceRef = useRef<PronouncerVoiceInfo | null>(activeMockVoice);
  activeMockVoiceRef.current = activeMockVoice;

  const speakEnglishWord = useCallback(
    (word: string, rate = 0.9, voiceOverride?: PronouncerVoiceInfo | null) => {
      audioService.stopSpeech();
      const v =
        voiceOverride !== undefined ? voiceOverride : isMockStage ? activeMockVoiceRef.current : null;
      if (v) {
        const adjRate = Math.max(0.65, Math.min(1.2, rate + (v.syntheticPreset?.rateOffset ?? 0)));
        audioService.speak(word, v.lang || 'en-US', adjRate, {
          voiceURI: v.voiceURI,
          pitch: v.syntheticPreset?.pitch ?? 1.0,
        });
        return;
      }
      audioService.speak(word, 'en-US', rate);
    },
    [isMockStage],
  );

  const speakPromptForItem = useCallback(
    (item: SpellingItem, activeVoice: SpellingVoiceMode, mockVoice?: PronouncerVoiceInfo | null) => {
      audioService.stopSpeech();
      if (!isMockStage && activeVoice === 'zh-prompt') {
        const zh = item.zhMeaning || getSpellingZhMeaning(item.word);
        if (zh) {
          audioService.speak(zh, 'zh-TW', 0.92);
          return;
        }
      }
      speakEnglishWord(item.word, 0.9, mockVoice ?? null);
    },
    [isMockStage, speakEnglishWord],
  );

  const speakPromptForItemRef = useRef(speakPromptForItem);
  speakPromptForItemRef.current = speakPromptForItem;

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

    let chosenMockVoice: PronouncerVoiceInfo | null = null;
    if (isMockStage) {
      chosenMockVoice = pickNextPronouncerVoice(
        availableVoicesRef.current,
        pronouncerPrefRef.current,
        currentIdx,
        prevVoiceUriRef.current,
        voiceSaltRef.current,
      );
      prevVoiceUriRef.current = chosenMockVoice?.voiceURI;
      activeMockVoiceRef.current = chosenMockVoice;
      setActiveMockVoice(chosenMockVoice);
    }

    speakTimerRef.current = window.setTimeout(() => {
      speakTimerRef.current = null;
      speakPromptForItemRef.current(currentItem, voiceModeRef.current, chosenMockVoice);
    }, 180);
    return () => {
      if (speakTimerRef.current !== null) {
        window.clearTimeout(speakTimerRef.current);
        speakTimerRef.current = null;
      }
    };
  }, [phase, currentIdx, currentItem, isMockStage]);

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

  const handlePronouncerPrefChange = (next: SpellingPronouncerVoicePref) => {
    const normalized: SpellingPronouncerVoicePref =
      next.mode === 'parent-read' ? { mode: 'shuffle', accentFilter: 'all' } : next;
    pronouncerPrefRef.current = normalized;
    setPronouncerPref(normalized);
    onChangeVoicePref?.(normalized);
    if (phase === 'testing' && isMockStage && currentItem) {
      if (speakTimerRef.current !== null) {
        window.clearTimeout(speakTimerRef.current);
        speakTimerRef.current = null;
      }
      const chosen = pickNextPronouncerVoice(
        availableVoicesRef.current,
        normalized,
        currentIdx,
        undefined,
        voiceSaltRef.current,
      );
      prevVoiceUriRef.current = chosen?.voiceURI;
      activeMockVoiceRef.current = chosen;
      setActiveMockVoice(chosen);
    }
  };

  const handleMockVoicesReady = useCallback(
    (nextVoices: PronouncerVoiceInfo[]) => {
      availableVoicesRef.current = nextVoices;
      setAvailableVoices(nextVoices);
      if (phase === 'testing' && isMockStage && nextVoices.length >= 2) {
        const cur = activeMockVoiceRef.current;
        if (!cur || cur.syntheticPreset) {
          const upgraded = pickNextPronouncerVoice(
            nextVoices,
            pronouncerPrefRef.current,
            currentIdx,
            undefined,
            voiceSaltRef.current,
          );
          prevVoiceUriRef.current = upgraded?.voiceURI;
          activeMockVoiceRef.current = upgraded;
          setActiveMockVoice(upgraded);
        }
      }
    },
    [phase, isMockStage, currentIdx],
  );

  const launchTestingWithItems = useCallback(
    (
      nextItems: SpellingItem[],
      lvl: SpellingBeeLevel,
      mode: SpellingDiagnosticMode,
      opts?: { reviewBoost?: boolean; strictMock?: boolean },
    ) => {
      if (nextItems.length === 0) return;
      clearTimers();
      audioService.stopSpeech();
      completedRef.current = false;
      submittingRef.current = false;
      advancingRef.current = false;
      prevVoiceUriRef.current = undefined;
      setSelectedLevel(lvl);
      setSelectedMode(mode);
      const enableStrictMock = mode === 'mock-stage' || Boolean(opts?.strictMock);
      setIsStrictMockRetest(mode === 'mistake-retest' ? Boolean(opts?.strictMock) : false);
      if (enableStrictMock) {
        setVoiceMode('en-only');
        voiceModeRef.current = 'en-only';
        setInputMode('keyboard');
      }
      setIsReviewBoostRun(Boolean(opts?.reviewBoost));
      setItems(nextItems);
      setCurrentIdx(0);
      setOutcomes([]);
      setCurrentStreak(0);
      setMaxStreak(0);
      voiceSaltRef.current = 0;
      setTypedText('');
      setPickedTileIndices([]);
      setShowEnClues(false);
      setFeedback(null);
      setSummaryResult(null);
      setPhase('testing');
    },
    [clearTimers],
  );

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
      batchMetaRef.current = { newWordKeys: [], reviewWordKeys: [] };

      if (mode === 'mistake-retest') {
        setSelectedLevel(lvl);
        setSelectedMode('mistake-retest');
        setIsStrictMockRetest(false);
        setRetestExplicitWords(undefined);
        setRetestScope('today');
        setStudyCoverWords(false);
        setStudyPeekedIds({});
        setPhase('study');
        return;
      }

      if (mode === 'daily-prep') {
        const batch = buildDailyExamPrepBatch(
          sourcePlayer,
          todayKey,
          nextSeed * 29 + (Date.now() % 997),
        );
        nextItems = batch.items;
        batchMetaRef.current = {
          newWordKeys: batch.newWordKeys,
          reviewWordKeys: [...batch.reviewWordKeys, ...batch.spotCheckWordKeys],
        };
      } else if (mode === 'mock-stage') {
        nextItems = buildMockBeeBatch(
          sourcePlayer,
          size,
          nextSeed * 37 + (Date.now() % 997),
          todayKey,
        );
      } else if (mode === 'quick') {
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

      launchTestingWithItems(nextItems, lvl, mode, { reviewBoost });
    },
    [clearTimers, launchTestingWithItems, player, runSeed, todayKey],
  );

  const openStudyRetestForWords = useCallback(
    (words: readonly string[], preserveStrictMock: boolean) => {
      if (words.length === 0) return;
      clearTimers();
      audioService.stopSpeech();
      setSelectedMode('mistake-retest');
      setIsStrictMockRetest(preserveStrictMock);
      if (preserveStrictMock) {
        setInputMode('keyboard');
        setVoiceMode('en-only');
        voiceModeRef.current = 'en-only';
      }
      setRetestExplicitWords([...words]);
      setRetestScope('session');
      setStudyCoverWords(false);
      setStudyPeekedIds({});
      setPhase('study');
    },
    [clearTimers],
  );

  const returnToSetupLobby = useCallback(() => {
    stopStudyAutoRead();
    clearTimers();
    audioService.stopSpeech();
    setIsStrictMockRetest(false);
    setRetestExplicitWords(undefined);
    setSelectedMode((prev) =>
      prev === 'mistake-retest' ? (examSnap ? 'daily-prep' : 'sweep') : prev,
    );
    setPhase('setup');
  }, [clearTimers, examSnap, stopStudyAutoRead]);

  const handleToggleStudyAutoRead = () => {
    if (studyReadingIdx !== null) {
      stopStudyAutoRead();
      return;
    }
    const studyItems = retestBatch.items;
    if (studyItems.length === 0) return;
    const seq = studyReadSeqRef.current + 1;
    studyReadSeqRef.current = seq;

    const readAt = (idx: number) => {
      if (studyReadSeqRef.current !== seq) return;
      if (idx >= studyItems.length) {
        setStudyReadingIdx(null);
        return;
      }
      setStudyReadingIdx(idx);
      audioService.speak(studyItems[idx].word, 'en-US', 0.88, {
        onEnd: () => {
          if (studyReadSeqRef.current !== seq) return;
          studyReadTimerRef.current = window.setTimeout(() => {
            studyReadTimerRef.current = null;
            readAt(idx + 1);
          }, 680);
        },
        onError: () => {
          if (studyReadSeqRef.current === seq) setStudyReadingIdx(null);
        },
        onCancel: () => {
          if (studyReadSeqRef.current === seq) setStudyReadingIdx(null);
        },
      });
    };

    readAt(0);
  };

  const finishDiagnostic = useCallback(
    (finalOutcomes: SpellingWordOutcomeInput[], bestStreak: number) => {
      if (completedRef.current) return;
      completedRef.current = true;
      clearTimers();
      audioService.stopSpeech();

      const res = onCompleteSession({
        level: selectedLevel,
        mode: selectedMode,
        outcomes: finalOutcomes,
        levelItems:
          selectedMode === 'daily-prep' ||
          selectedMode === 'mock-stage' ||
          selectedMode === 'mistake-retest'
            ? examSnap?.targetItems ?? getSpellingItemsByBeeLevel(selectedLevel)
            : getSpellingItemsByBeeLevel(selectedLevel),
        maxStreak: bestStreak,
        newWordKeys: batchMetaRef.current.newWordKeys,
        reviewWordKeys: batchMetaRef.current.reviewWordKeys,
        targetQuestSetId,
        dailyTarget: examSnap?.dailyQuota.totalTarget,
        isStrictBlind: isMockStage,
      });
      setSummaryResult(res);
      if (res.newlyUnlockedTier || res.totalTokensAwarded > 0) {
        audioService.playChest();
      } else {
        audioService.playCorrect(2);
      }
      setPhase('summary');
    },
    [
      clearTimers,
      onCompleteSession,
      selectedLevel,
      selectedMode,
      examSnap,
      targetQuestSetId,
      isMockStage,
    ],
  );

  const advanceQuestion = useCallback(
    (nextOutcomes: SpellingWordOutcomeInput[], bestStreak: number) => {
      if (advancingRef.current) return;
      advancingRef.current = true;
      clearTimers();
      audioService.stopSpeech();

      if (currentIdx + 1 >= items.length) {
        finishDiagnostic(nextOutcomes, bestStreak);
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
      {
        word: currentItem.word,
        firstTryCorrect: isCorrect,
        usedTiles: !isMockStage && inputMode === 'tiles',
      },
    ];
    const nextStreak = isCorrect ? currentStreak + 1 : 0;
    const nextBest = Math.max(maxStreak, nextStreak);
    setOutcomes(nextOutcomes);
    setCurrentStreak(nextStreak);
    setMaxStreak(nextBest);
    setFeedback({ correct: isCorrect, attempt, skipped });

    if (isCorrect) {
      audioService.playCorrect(Math.min(5, nextOutcomes.filter((o) => o.firstTryCorrect).length));
      advanceTimerRef.current = window.setTimeout(() => {
        advanceTimerRef.current = null;
        advanceQuestion(nextOutcomes, nextBest);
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

  const progressedItems = useMemo(() => {
    const progSet = new Set(
      (summaryResult?.progressedWords ?? []).map((w) => normalizeSpellingWordKey(w)),
    );
    if (progSet.size === 0) return [];
    return items.filter((it) => progSet.has(normalizeSpellingWordKey(it.word)));
  }, [items, summaryResult]);

  const remainingToRetestWords = useMemo(() => {
    const keys: string[] = [];
    const seen = new Set<string>();
    for (const it of [...missedItems, ...progressedItems]) {
      const k = normalizeSpellingWordKey(it.word);
      if (k && !seen.has(k)) {
        seen.add(k);
        keys.push(it.word);
      }
    }
    return keys;
  }, [missedItems, progressedItems]);

  const originBreakdown = useMemo(
    () => (phase === 'summary' ? computeSessionOriginBreakdown(items, outcomes) : []),
    [phase, items, outcomes],
  );

  // ═══════════ PHASE S: MISTAKE STUDY FLASHCARDS -> SAME-MODE RETEST ═══════════
  if (phase === 'study') {
    const studyItems = retestBatch.items;
    const effectiveScope = retestBatch.effectiveScope;
    const hasSessionExplicit = Boolean(retestExplicitWords && retestExplicitWords.length > 0);
    const activeInputIsKeyboard = isMockStage || inputMode === 'keyboard';

    return (
      <div
        data-testid="spelling-mistake-study"
        className="mx-auto max-w-3xl space-y-4 pb-10"
      >
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleSafeExit}
            className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-white px-3.5 py-1.5 text-xs sm:text-sm font-extrabold text-[#57534E]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>返回</span>
          </button>

          {/* Scope Toggle: Session / Today / All Need-Review */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="錯字重考範圍">
            {hasSessionExplicit && (
              <button
                type="button"
                data-testid="retest-scope-session"
                aria-pressed={effectiveScope === 'session'}
                onClick={() => {
                  stopStudyAutoRead();
                  setRetestScope('session');
                  setStudyPeekedIds({});
                }}
                className={`qv-btn min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold tabular-nums ${
                  effectiveScope === 'session'
                    ? 'border-[#1C1917] bg-[#EA580C] text-white'
                    : 'border-[#FED7AA] bg-white text-[#9A3412]'
                }`}
              >
                🎯 本輪錯字 ({retestExplicitWords!.length})
              </button>
            )}
            <button
              type="button"
              data-testid="retest-scope-today"
              disabled={retestBatch.todayCount === 0}
              aria-pressed={effectiveScope === 'today'}
              onClick={() => {
                stopStudyAutoRead();
                setRetestScope('today');
                setStudyPeekedIds({});
              }}
              className={`qv-btn min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold tabular-nums disabled:opacity-45 ${
                effectiveScope === 'today'
                  ? 'border-[#1C1917] bg-[#EA580C] text-white'
                  : 'border-[#FED7AA] bg-white text-[#9A3412]'
              }`}
            >
              🔥 今日剛錯 ({retestBatch.todayCount})
            </button>
            <button
              type="button"
              data-testid="retest-scope-all"
              disabled={retestBatch.totalCount === 0}
              aria-pressed={effectiveScope === 'all'}
              onClick={() => {
                stopStudyAutoRead();
                setRetestScope('all');
                setStudyPeekedIds({});
              }}
              className={`qv-btn min-h-[36px] rounded-full border-2 px-3 py-1 text-xs font-extrabold tabular-nums disabled:opacity-45 ${
                effectiveScope === 'all'
                  ? 'border-[#1C1917] bg-[#1C1917] text-white'
                  : 'border-[#E5DFD3] bg-white text-[#57534E]'
              }`}
            >
              🟠 全部待補考 ({retestBatch.totalCount})
            </button>
          </div>
        </div>

        {/* Empty State: All Clear! */}
        {studyItems.length === 0 ? (
          <div
            data-testid="spelling-mistake-study-empty"
            className="rounded-3xl border-3 border-[#1C1917] bg-white p-6 sm:p-8 text-center shadow-[0_6px_0_#1C1917] space-y-4"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl border-2 border-[#1C1917] bg-[#ECFDF5] text-3xl">
              🎉
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
              Spelling Bee 錯字全數清空！
            </h1>
            <p className="text-sm font-semibold text-[#57534E]">
              目前沒有待補考的拼字錯字，考前記憶曲線（SRS）會在 1–2 天後自動提醒複查喔！
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={returnToSetupLobby}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-5 py-2 font-display text-sm font-extrabold text-white"
              >
                <Sparkles className="h-4 w-4" />
                <span>去挑一場新挑戰</span>
              </button>
              <button
                type="button"
                onClick={handleSafeExit}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF8F4] px-5 py-2 font-display text-sm font-extrabold text-[#1C1917]"
              >
                <span>返回</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-5 sm:p-6 shadow-[0_6px_0_#1C1917] space-y-4">
            {/* Study Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3 py-0.5 text-[11px] font-extrabold text-[#C2410C]">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>
                    Step 1 / 2 · 先重背這 {studyItems.length} 個錯字，再用原 Spelling Bee 方式重考
                  </span>
                </div>
                <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
                  📖 錯字重背閃卡（{studyItems.length} 詞）
                </h1>
                <p className="text-xs font-semibold text-[#57534E]">
                  看音節與易錯字母、聽發音並用「遮字自測」確認記熟，按下方開始就能立刻只重考這批字！
                </p>
              </div>

              {/* Cover & Peek + Auto-Read Controls */}
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="retest-study-cover-toggle"
                  aria-pressed={studyCoverWords}
                  onClick={() => {
                    setStudyCoverWords((v) => !v);
                    setStudyPeekedIds({});
                  }}
                  className={`qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-2xl border-2 px-3 py-1.5 text-xs font-extrabold ${
                    studyCoverWords
                      ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                      : 'border-[#E5DFD3] bg-[#FAF8F4] text-[#57534E]'
                  }`}
                >
                  {studyCoverWords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{studyCoverWords ? '顯示全部拼法' : '遮字自測'}</span>
                </button>
                <button
                  type="button"
                  data-testid="retest-study-autoread-btn"
                  onClick={handleToggleStudyAutoRead}
                  className={`qv-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-2xl border-2 px-3 py-1.5 text-xs font-extrabold ${
                    studyReadingIdx !== null
                      ? 'border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]'
                      : 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
                  }`}
                >
                  {studyReadingIdx !== null ? (
                    <>
                      <Square className="h-3.5 w-3.5 fill-current" />
                      <span>停止朗讀</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>連續聽全部</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Study Flashcards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[54vh] overflow-y-auto pr-1">
              {studyItems.map((it, idx) => {
                const key = normalizeSpellingWordKey(it.word);
                const vRec = retestPlayerSource.spellingVerifiedWords?.[key];
                const zh = it.zhMeaning || getSpellingZhMeaning(it.word);
                const originGuide = SPELLING_ORIGIN_GUIDES[it.languageOfOrigin];
                const gradStreak = getSpellingWordGraduationStreak(it.word, retestPlayerSource);
                const isCovered = studyCoverWords && !studyPeekedIds[it.id];
                const isReading = studyReadingIdx === idx;
                const trickyParts = splitWordTrickyHighlight(it.word, it.trickyPart, false);

                return (
                  <div
                    key={it.id}
                    data-testid={`retest-study-card-${key}`}
                    className={`rounded-2xl border-2 p-3.5 space-y-2 transition-colors ${
                      isReading
                        ? 'border-[#2563EB] bg-[#EFF6FF]'
                        : 'border-[#E5DFD3] bg-[#FAF8F4]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {isCovered ? (
                          <button
                            type="button"
                            onClick={() =>
                              setStudyPeekedIds((prev) => ({ ...prev, [it.id]: true }))
                            }
                            className="qv-btn inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[#A8A29E] bg-white px-3 py-1 font-mono text-sm font-extrabold text-[#57534E]"
                          >
                            <span>
                              {it.word[0]?.toUpperCase()}{' '}
                              {'_ '.repeat(Math.max(1, it.word.length - 1)).trim()}
                            </span>
                            <span className="font-sans text-[11px] text-[#7C3AED]">偷看</span>
                          </button>
                        ) : (
                          <div className="font-display text-xl font-extrabold tracking-wide text-[#1C1917] break-words">
                            <span>{trickyParts.before}</span>
                            {trickyParts.match && (
                              <span className="rounded bg-[#FEF08A] px-0.5 text-[#9A3412] underline decoration-[#EA580C] decoration-2">
                                {trickyParts.match}
                              </span>
                            )}
                            <span>{trickyParts.after}</span>
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] font-bold text-[#57534E]">
                          {!isCovered && it.syllables && it.syllables !== it.word && (
                            <span className="rounded bg-white border border-[#E5DFD3] px-1.5 py-0.5 font-mono text-[#1D4ED8]">
                              {it.syllables}
                            </span>
                          )}
                          {zh && <span className="text-[#9A3412] font-extrabold">{zh}</span>}
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0 tabular-nums">
                        {(vRec?.missedCount ?? 0) > 0 && (
                          <span className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[10px] font-extrabold text-[#DC2626]">
                            曾錯 {vRec!.missedCount}×
                          </span>
                        )}
                        {gradStreak > 0 && gradStreak < REVIEW_GRADUATION_STREAK && (
                          <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-extrabold text-[#B45309]">
                            方塊 {gradStreak}/{REVIEW_GRADUATION_STREAK}
                          </span>
                        )}
                      </div>
                    </div>

                    {it.definition &&
                      it.definition !== GENERIC_CUSTOM_SPELLING_DEF &&
                      !it.definition.startsWith('Listen carefully and spell') && (
                        <p className="text-[11px] font-semibold text-[#57534E] leading-snug">
                          {it.isUnenrichedCustom ? '📝' : originGuide.emoji} {it.definition}
                        </p>
                      )}

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          stopStudyAutoRead();
                          speakEnglishWord(it.word, 0.9);
                        }}
                        className="qv-btn inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-[#BFDBFE] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#1D4ED8]"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>正常</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          stopStudyAutoRead();
                          speakEnglishWord(it.word, 0.72);
                        }}
                        className="qv-btn inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-[#E5DFD3] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#57534E]"
                      >
                        <span>🐢 慢速</span>
                      </button>
                      {zh && (
                        <button
                          type="button"
                          onClick={() => {
                            stopStudyAutoRead();
                            audioService.speak(zh, 'zh-TW', 0.92);
                          }}
                          className="qv-btn inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-[11px] font-extrabold text-[#92400E]"
                        >
                          <span>🇹🇼 中文</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Same-Mode Retest Settings Strip */}
            <div className="rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF8F4] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#1C1917]">
                  Step 2 · 重考方式（已延續原本設定，可隨時調整）
                </span>
                {isStrictMockRetest && (
                  <span className="rounded-full border border-[#1C1917] bg-[#1E1B4B] px-2.5 py-0.5 text-[10px] font-extrabold text-[#FDE047]">
                    🎭 延續全真模擬賽（純英＋多語音）
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="retest-input-keyboard"
                  aria-pressed={activeInputIsKeyboard}
                  onClick={() => setInputMode('keyboard')}
                  className={`qv-btn min-h-[36px] rounded-xl border-2 px-3 py-1 text-xs font-extrabold ${
                    activeInputIsKeyboard
                      ? 'border-[#1C1917] bg-[#059669] text-white'
                      : 'border-[#E5DFD3] bg-white text-[#57534E]'
                  }`}
                >
                  ⌨️ 純鍵盤盲拼（拼對 1 次畢業）
                </button>
                <button
                  type="button"
                  data-testid="retest-input-tiles"
                  aria-pressed={!activeInputIsKeyboard}
                  onClick={() => {
                    setIsStrictMockRetest(false);
                    setInputMode('tiles');
                  }}
                  className={`qv-btn min-h-[36px] rounded-xl border-2 px-3 py-1 text-xs font-extrabold ${
                    !activeInputIsKeyboard
                      ? 'border-[#1C1917] bg-[#D97706] text-white'
                      : 'border-[#E5DFD3] bg-white text-[#57534E]'
                  }`}
                >
                  🔤 字母方塊（需連對 2 次畢業）
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="重考語音提示">
                {VOICE_MODE_OPTIONS.map((vm) => {
                  const active = (isStrictMockRetest ? 'en-only' : voiceMode) === vm.id;
                  return (
                    <button
                      key={vm.id}
                      type="button"
                      data-testid={`retest-voice-${vm.id}`}
                      aria-pressed={active}
                      onClick={() => {
                        if (vm.id !== 'en-only') setIsStrictMockRetest(false);
                        voiceModeRef.current = vm.id;
                        setVoiceMode(vm.id);
                      }}
                      className={`qv-btn min-h-[34px] rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                        active
                          ? 'border-[#1C1917] bg-[#1C1917] text-white'
                          : 'border-[#E5DFD3] bg-white text-[#57534E]'
                      }`}
                    >
                      {vm.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Big Start Retest Button */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <p className="text-[11px] font-bold text-[#78716C]">
                💡 錯字重考過關後會移出待補考清單，並由記憶曲線（SRS）在 1–2 天後自動複查確認；不重複灌水今日新字配額。
              </p>
              <button
                type="button"
                data-testid="retest-start-exam-btn"
                onClick={() => {
                  stopStudyAutoRead();
                  launchTestingWithItems(studyItems, selectedLevel, 'mistake-retest', {
                    strictMock: isStrictMockRetest,
                  });
                }}
                className="qv-btn shrink-0 min-h-[52px] rounded-2xl border-3 border-[#1C1917] bg-[#059669] px-6 py-3 font-display text-base font-extrabold text-white shadow-[0_4px_0_#065F46] inline-flex items-center justify-center gap-2"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>🚀 我背好了！開始重考 ({studyItems.length} 詞)</span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ═══════════ PHASE C: SUMMARY & WEAKNESS RADAR ═══════════
  if (phase === 'summary' && summaryResult) {
    const masteryAfter = summaryResult.masteryAfter;
    const isQuick = selectedMode === 'quick';
    const nextSessionsLeft = estimateRemainingSweepSessions(
      masteryAfter.untestedCount,
      localSessionSize,
    );
    const graduatedWords = summaryResult.graduatedWords ?? [];
    const progressedWords = summaryResult.progressedWords ?? [];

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
            onClick={returnToSetupLobby}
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
                  {isMistakeRetest
                    ? '錯字重考完成 · Mistake Retest Complete'
                    : isMockStage
                      ? `Mock Bee Stage Complete · ${examSnap?.plan.title ?? activeBeeMeta.label}`
                      : isDailyPrep
                        ? `Daily Exam Prep Complete · ${examSnap?.plan.title ?? activeBeeMeta.label}`
                        : `${isQuick ? 'Quick Check Complete' : 'Sweep Batch Complete'} · ${activeBeeMeta.label}`}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
                {summaryResult.newlyUnlockedTier === 'crown'
                  ? `👑 ${activeBeeMeta.label} Golden Crown Unlocked!`
                  : summaryResult.newlyUnlockedTier === 'trophy'
                    ? `🏅 ${activeBeeMeta.label} Level Trophy Unlocked!`
                    : isMistakeRetest
                      ? remainingToRetestWords.length === 0
                        ? '🎉 這批錯字全部重考畢業啦！'
                        : '🔁 錯字重考結算完成！'
                      : isMockStage
                        ? '🎭 Mock Bee Stage Results!'
                        : isDailyPrep
                          ? '🚀 Daily Exam Prep Results!'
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

          {/* Visual Dual-Ring Radar SVG (built-in Bee levels show Trophy/Crown badge; exam/retest modes show scope coverage without false Bee certification) */}
          {!isMockStage && !isDailyPrep && !isMistakeRetest && (
            <SpellingDiagnosticSvg
              level={selectedLevel}
              testedCount={masteryAfter.testedCount}
              verifiedCount={masteryAfter.verifiedCount}
              totalWords={masteryAfter.totalWords}
              testedPct={masteryAfter.testedPct}
              verifiedPct={masteryAfter.verifiedPct}
              earnedTier={masteryAfter.earnedTier}
              mode={
                masteryAfter.earnedTier ? 'certified' : selectedMode === 'quick' ? 'quick' : 'sweep'
              }
            />
          )}

          {/* Mock Bee / Daily Prep / Mistake Retest Highlight */}
          {(isMockStage || isDailyPrep || isMistakeRetest) && (
            <div
              data-testid="diagnostic-exam-summary-banner"
              className="rounded-2xl border-2 border-[#DDD6FE] bg-[#F5F3FF] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-[#5B21B6]"
            >
              <span>
                {isMistakeRetest
                  ? `🔁 錯字重考結算：畢業 ${graduatedWords.length} 詞${progressedWords.length > 0 ? ` · 方塊推進 ${progressedWords.length} 詞` : ''} · 仍待補強 ${missedItems.length} 詞`
                  : isMockStage
                    ? `🎭 全真模擬賽結算：最長連對 ${maxStreak} 輪 · 已記入備賽模擬紀錄！`
                    : `🚀 今日備賽配額批次完成！已同步更新考前記憶曲線（SRS）與今日進度。`}
              </span>
              {examSnap && (
                <span className="rounded-full bg-white border border-[#C4B5FD] px-2.5 py-0.5 tabular-nums">
                  {examSnap.plan.title} · 備戰度 {examSnap.readinessPct}%
                </span>
              )}
            </div>
          )}

          {/* Clear Separation: Session Score vs Full-Level Progress vs Token Reward */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border-2 border-[#DDD6FE] bg-[#F5F3FF] p-3.5 space-y-1">
              <div className="text-xs font-extrabold text-[#6D28D9]">
                {isMistakeRetest
                  ? 'Retest Score'
                  : isMockStage
                    ? 'Mock Stage Score'
                    : isDailyPrep
                      ? 'Daily Prep Score'
                      : isQuick
                        ? 'Quick Check Score'
                        : 'This Batch Score'}
              </div>
              <div className="font-display text-2xl font-extrabold text-[#5B21B6] tabular-nums">
                {summaryResult.correctCount}/{summaryResult.totalCount} ({summaryResult.accuracyPct}%)
              </div>
              <p className="text-[11px] font-bold text-[#6D28D9]">
                {isMistakeRetest
                  ? `畢業 ${graduatedWords.length} 詞 · SRS 將於 1–2 天後自動複查`
                  : isMockStage
                    ? `Best Stage Streak: ${maxStreak} in a row`
                    : isQuick
                      ? 'Sweep all words in this level to earn the Trophy'
                      : 'Words spelled cleanly are now marked ✅ Verified'}
              </p>
            </div>

            <div className="rounded-2xl border-2 border-[#A7F3D0] bg-[#ECFDF5] p-3.5 space-y-1">
              <div className="text-xs font-extrabold text-[#065F46]">
                {isMockStage || isDailyPrep || isMistakeRetest
                  ? 'Exam Scope Tested'
                  : `Level Tested (${activeBeeMeta.label})`}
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
                {(summaryResult.dailyBonusAwarded ?? 0) > 0
                  ? ` + Daily Goal +${summaryResult.dailyBonusAwarded}`
                  : ''}
                {summaryResult.certificationBonusAwarded > 0
                  ? ` + Trophy Bonus +${summaryResult.certificationBonusAwarded}`
                  : ` · Daily cap left: ${summaryResult.remainingDailyCap}/${SPELLING_DIAGNOSTIC_DAILY_TOKEN_CAP}`}
              </p>
            </div>
          </div>

          {/* Graduated Words Celebration */}
          {graduatedWords.length > 0 && (
            <div
              data-testid="diagnostic-graduated-words-banner"
              className="rounded-2xl border-2 border-[#34D399] bg-[#ECFDF5] p-4 space-y-2"
            >
              <p className="text-xs font-extrabold text-[#065F46]">
                🎓 本輪畢業移出待補考清單（{graduatedWords.length} 詞 · SRS 將在 1–2 天後自動複查）：
              </p>
              <div className="flex flex-wrap gap-1.5">
                {graduatedWords.map((w) => {
                  const zh = getSpellingZhMeaning(w);
                  return (
                    <span
                      key={w}
                      className="inline-flex items-center gap-1 rounded-full border border-[#6EE7B7] bg-white px-2.5 py-1 text-xs font-extrabold text-[#047857]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                      <span>{w}</span>
                      {zh && <span className="text-[11px] font-bold opacity-80">({zh})</span>}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tile-Only 1/2 Progress Banner */}
          {progressedWords.length > 0 && (
            <div
              data-testid="diagnostic-progressed-words-banner"
              className="rounded-2xl border-2 border-[#FDE68A] bg-[#FFFBEB] p-4 space-y-2"
            >
              <p className="text-xs font-extrabold text-[#92400E]">
                ⏳ 字母方塊已拼對 1/{REVIEW_GRADUATION_STREAK} 次（{progressedWords.length} 詞）— 再拼對 1 次，或改用「純鍵盤盲拼」拼對 1 次即正式畢業：
              </p>
              <div className="flex flex-wrap gap-1.5">
                {progressedWords.map((w) => {
                  const zh = getSpellingZhMeaning(w);
                  return (
                    <span
                      key={w}
                      className="inline-flex items-center gap-1 rounded-full border border-[#FCD34D] bg-white px-2.5 py-1 text-xs font-extrabold text-[#92400E]"
                    >
                      <span>{w}</span>
                      {zh && <span className="text-[11px] font-bold opacity-80">({zh})</span>}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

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
                🟠 本輪錯字已加入待補考清單（{missedItems.length} 詞）：
              </p>
              <div className="flex flex-wrap gap-1.5">
                {missedItems.map((it) => {
                  const zh = it.zhMeaning || getSpellingZhMeaning(it.word);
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
                {remainingToRetestWords.length > 0 && (
                  <button
                    type="button"
                    data-testid="diagnostic-study-retest-missed-btn"
                    onClick={() => openStudyRetestForWords(remainingToRetestWords, isMockStage)}
                    className="qv-btn min-h-[48px] rounded-2xl border-2 border-[#1C1917] bg-[#EA580C] px-4 py-2 font-display text-sm font-extrabold text-white inline-flex items-center justify-center gap-1.5"
                  >
                    <Target className="h-4 w-4" />
                    <span>
                      📖 先重背這 {remainingToRetestWords.length} 個字 → 同方式重考
                    </span>
                  </button>
                )}

                {isMistakeRetest ? (
                  retestBatch.totalCount > 0 && remainingToRetestWords.length === 0 && (
                    <button
                      type="button"
                      data-testid="diagnostic-continue-retest-all-btn"
                      onClick={() => {
                        clearTimers();
                        audioService.stopSpeech();
                        setRetestExplicitWords(undefined);
                        setRetestScope('all');
                        setStudyCoverWords(false);
                        setStudyPeekedIds({});
                        setPhase('study');
                      }}
                      className="qv-btn min-h-[48px] rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-2 font-display text-sm font-extrabold text-white inline-flex items-center justify-center gap-1.5"
                    >
                      <BookOpen className="h-4 w-4" />
                      <span>🟠 繼續重考其他累積錯字 ({retestBatch.totalCount})</span>
                    </button>
                  )
                ) : isMockStage ? (
                  <button
                    type="button"
                    data-testid="diagnostic-continue-mock-btn"
                    onClick={() =>
                      launchSession(selectedLevel, 'mock-stage', localSessionSize, summaryResult.state)
                    }
                    className="qv-btn min-h-[48px] rounded-2xl border-2 border-[#1C1917] bg-[#7C3AED] px-4 py-2 font-display text-sm font-extrabold text-white inline-flex items-center justify-center gap-1.5"
                  >
                    <Trophy className="h-4 w-4" />
                    <span>🎭 再來一場全真模擬賽</span>
                  </button>
                ) : isDailyPrep ? (
                  (masteryAfter.untestedCount > 0 || remainingUnverified > 0) && (
                    <button
                      type="button"
                      data-testid="diagnostic-continue-daily-prep-btn"
                      onClick={() =>
                        launchSession(selectedLevel, 'daily-prep', localSessionSize, summaryResult.state)
                      }
                      className="qv-btn min-h-[48px] rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-2 font-display text-sm font-extrabold text-white inline-flex items-center justify-center gap-1.5"
                    >
                      <Flag className="h-4 w-4" />
                      <span>🚀 繼續下一批今日備賽</span>
                    </button>
                  )
                ) : (
                  (masteryAfter.untestedCount > 0 || remainingUnverified > 0) && (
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
                  )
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

          {/* Mid-test live 3-voice mode switcher (hidden in strict English-only Mock Bee Stage) */}
          {!isMockStage ? (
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
          ) : (
            <span
              data-testid="mock-stage-strict-badge"
              className="inline-flex items-center gap-1 rounded-full border-2 border-[#1C1917] bg-[#1E1B4B] px-3 py-1 text-[11px] font-extrabold text-[#FDE047]"
            >
              🎭 {isMistakeRetest ? '錯字模擬重考' : '全真模擬賽'} · 純英文鍵盤 · 連對 {currentStreak} 輪
            </span>
          )}
        </div>

        {isMockStage && (
          <PronouncerVoiceBar
            pref={pronouncerPref}
            onChangePref={handlePronouncerPrefChange}
            activeVoice={activeMockVoice}
            allowParentRead={false}
            compact
            onVoicesReady={handleMockVoicesReady}
          />
        )}

        {/* Main Exam Card */}
        <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-5 sm:p-6 shadow-[0_6px_0_#1C1917] space-y-4">
          {/* Header + Progress Bar */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#1C1917]">
                {selectedMode === 'mistake-retest'
                  ? `🔁 錯字原方式重考 · ${inputMode === 'keyboard' || isMockStage ? '純鍵盤盲拼' : '字母方塊'}`
                  : selectedMode === 'mock-stage'
                    ? `🎭 Mock Bee Stage · ${examSnap?.plan.title ?? 'Official Stage'}`
                    : selectedMode === 'daily-prep'
                      ? `🚀 今日備賽配額 · ${examSnap?.plan.title ?? activeBeeMeta.label}`
                      : selectedMode === 'quick'
                        ? `🩺 Quick Check · ${activeBeeMeta.bees} ${activeBeeMeta.label}`
                        : isReviewBoostRun
                          ? `🔥 Retest Unverified Words · ${activeBeeMeta.bees} ${activeBeeMeta.label}`
                          : `🏁 Full Level Sweep · ${activeBeeMeta.bees} ${activeBeeMeta.label}`}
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
            {!isMockStage && voiceMode === 'zh-prompt' ? (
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
                    onClick={() => speakEnglishWord(currentItem.word, 0.9)}
                    className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-1.5 text-xs sm:text-sm font-extrabold text-white"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>🇺🇸 Hear English</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => speakEnglishWord(currentItem.word, 0.72)}
                    className="qv-btn inline-flex min-h-[42px] items-center gap-1 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 text-xs font-extrabold text-[#1D4ED8]"
                  >
                    <span>🐢 Slow</span>
                  </button>
                </div>
              </>
            ) : !isMockStage && voiceMode === 'bilingual' ? (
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
                    onClick={() => speakEnglishWord(currentItem.word, 0.9)}
                    className="qv-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-4 py-1.5 text-xs sm:text-sm font-extrabold text-white"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>Listen Again</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => speakEnglishWord(currentItem.word, 0.72)}
                    className="qv-btn inline-flex min-h-[42px] items-center gap-1 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 text-xs font-extrabold text-[#1D4ED8]"
                  >
                    <span>🐢 Slow (0.72×)</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6D28D9]">
                  {isMockStage
                    ? '🎭 OFFICIAL MOCK BEE STAGE · NO LETTER-COUNT HINTS'
                    : '🇺🇸 SCRIPPS ENGLISH-ONLY STAGE'}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    data-testid="diagnostic-speak-en-btn"
                    onClick={() => speakEnglishWord(currentItem.word, 0.9)}
                    className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-5 py-2 text-sm font-extrabold text-white"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>Listen to Word</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => speakEnglishWord(currentItem.word, 0.72)}
                    className="qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-2 text-xs font-extrabold text-[#1D4ED8]"
                  >
                    <span>🐢 Slow (0.72×)</span>
                  </button>
                  {isMockStage && (
                    <button
                      type="button"
                      data-testid="mock-stage-switch-voice-btn"
                      onClick={() => {
                        if (speakTimerRef.current !== null) {
                          window.clearTimeout(speakTimerRef.current);
                          speakTimerRef.current = null;
                        }
                        const nextSalt = voiceSaltRef.current + 1;
                        voiceSaltRef.current = nextSalt;
                        const alt = pickNextPronouncerVoice(
                          availableVoicesRef.current,
                          { mode: 'shuffle', accentFilter: 'all' },
                          currentIdx + 1,
                          activeMockVoiceRef.current?.voiceURI,
                          nextSalt,
                        );
                        prevVoiceUriRef.current = alt?.voiceURI;
                        activeMockVoiceRef.current = alt;
                        setActiveMockVoice(alt);
                        speakEnglishWord(currentItem.word, 0.9, alt);
                      }}
                      className="qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-2xl border border-[#C4B5FD] bg-white px-3 py-2 text-xs font-extrabold text-[#5B21B6]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>換一位發音官</span>
                    </button>
                  )}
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
            {!isMockStage && voiceMode !== 'en-only' && (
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
                    onClick={() => advanceQuestion(outcomes, maxStreak)}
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
            /* Input Area (Mock Stage locks to keyboard with zero letter-length hint) */
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#57534E]">
                  {isMockStage
                    ? 'Spell the Word (Stage Mode · No Letter Count)'
                    : `Spell the Word (${currentItem.word.length} letters)`}
                </span>
                {!isMockStage && (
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
                )}
              </div>

              {!isMockStage && inputMode === 'tiles' ? (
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
                  onChange={(e) =>
                    setTypedText(e.target.value.replace(/[’‘]/g, "'").replace(/[^a-zA-Z\s'-]/g, ''))
                  }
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
              mode={activeSummary.earnedTier ? 'certified' : selectedMode === 'quick' ? 'quick' : 'sweep'}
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

        {/* Step 2: Mode Selection (Full Sweep / Quick Check / Exam Daily Prep / Mock Bee Stage) */}
        <div className="space-y-2">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#57534E]">
            Step 2 · Choose Test Mode
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {examSnap && (
              <button
                type="button"
                data-testid="diagnostic-mode-daily-prep"
                aria-pressed={selectedMode === 'daily-prep'}
                onClick={() => setSelectedMode('daily-prep')}
                className={`qv-btn rounded-2xl border-2 p-4 text-left space-y-1 ${
                  selectedMode === 'daily-prep'
                    ? 'border-[#D97706] bg-[#FFFBEB] shadow-[0_4px_0_#B45309]'
                    : 'border-[#E5DFD3] bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm sm:text-base font-extrabold text-[#92400E]">
                    🚀 今日備賽配額（{examSnap.plan.title}）
                  </span>
                  <span className="rounded-full bg-[#F59E0B] px-2 py-0.5 text-[10px] font-extrabold text-[#1C1917] tabular-nums">
                    約 {examSnap.todayProgress.remaining || examSnap.dailyQuota.totalTarget} 詞
                  </span>
                </div>
                <p className="text-xs font-semibold text-[#78350F]">
                  智慧混合「🟠 不熟字＋🔄 SRS 到期字＋⬜ 未考新字＋抽考自勾字」，涵蓋備賽目標全範圍！
                </p>
              </button>
            )}

            <button
              type="button"
              data-testid="diagnostic-mode-mock-stage"
              aria-pressed={selectedMode === 'mock-stage'}
              onClick={() => {
                setSelectedMode('mock-stage');
                setVoiceMode('en-only');
                setInputMode('keyboard');
              }}
              className={`qv-btn rounded-2xl border-2 p-4 text-left space-y-1 ${
                selectedMode === 'mock-stage'
                  ? 'border-[#1C1917] bg-[#EEF2FF] shadow-[0_4px_0_#1E1B4B]'
                  : 'border-[#E5DFD3] bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm sm:text-base font-extrabold text-[#1E1B4B]">
                  🎭 全真上台模擬賽（Mock Bee Stage）
                </span>
                <span className="rounded-full bg-[#1E1B4B] px-2 py-0.5 text-[10px] font-extrabold text-[#FDE047]">
                  多語音發音官
                </span>
              </div>
              <p className="text-xs font-semibold text-[#312E81]">
                模擬真實舞台：純英文發音、隨機切換不同英語發音官、隱藏字數與字母方塊、純鍵盤挑戰連對輪數！
              </p>
            </button>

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

        {/* Multi-voice Pronouncer picker when Mock Bee Stage is active */}
        {isMockStage && (
          <PronouncerVoiceBar
            pref={pronouncerPref}
            onChangePref={handlePronouncerPrefChange}
            activeVoice={pickNextPronouncerVoice(availableVoices, pronouncerPref, 0)}
            allowParentRead={false}
            onVoicesReady={setAvailableVoices}
          />
        )}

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
              {isDailyPrep && examSnap
                ? `🚀 今日備賽將自動出 ${examSnap.todayProgress.remaining || examSnap.dailyQuota.totalTarget} 詞（依考期倒數 ${Math.max(0, examSnap.daysUntilExam)} 天動態計算）！`
                : isMockStage
                  ? `🎭 模擬賽將從${examSnap ? `「${examSnap.plan.title}」` : '全詞庫'}抽取 ${localSessionSize} 詞由淺入深上台考！`
                  : activeSummary.untestedCount > 0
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
                  disabled={isMockStage && vm.id !== 'en-only'}
                  aria-pressed={(isMockStage ? 'en-only' : voiceMode) === vm.id}
                  onClick={() => setVoiceMode(vm.id)}
                  className={`qv-btn w-full rounded-xl border-2 px-3 py-2 text-left transition-all disabled:opacity-40 ${
                    (isMockStage ? 'en-only' : voiceMode) === vm.id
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
              {selectedMode === 'daily-prep'
                ? `🚀 Start Daily Prep (${examSnap?.todayProgress.remaining || examSnap?.dailyQuota.totalTarget || localSessionSize})`
                : selectedMode === 'mock-stage'
                  ? `🎭 Start Mock Bee Stage (${localSessionSize})`
                  : selectedMode === 'quick'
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
