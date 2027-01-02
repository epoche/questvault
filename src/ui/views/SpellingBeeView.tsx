import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  Delete,
  Eye,
  EyeOff,
  Globe2,
  Keyboard,
  Lightbulb,
  MessageSquare,
  Mic,
  Play,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Square,
  Tag,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import { audioService } from '../../core/audio';
import { applyQuestRewardMultiplier, type QuestRewardPolicy } from '../../core/economy';
import {
  BEE_LEVEL_META,
  PART_OF_SPEECH_LABELS,
  SPELLING_ORIGIN_GUIDES,
} from '../../subjects/english/spellingOrigins';
import { getAllSpellingItems } from '../../subjects/english/spellingSets';
import {
  buildSpellingLetterTiles,
  buildVocabularyRoundQuestions,
  calculateSpellingRunTokens,
  maskSpoilerWords,
  splitWordTrickyHighlight,
  type SpellingItem,
  type SpellingSet,
  type SpellingVocabQuestion,
} from '../../subjects/english/spellingTypes';
import { CollectibleArt } from '../artwork/CollectibleArt';
import { SpellingStageSvg, type SpellingStageStatus } from '../artwork/SpellingStageSvg';
import { RewardPolicyBanner } from '../components/RewardPolicyBanner';
import { useKeyboardSafeArea } from '../hooks/useKeyboardSafeArea';
import { BLOOKET_CHOICE_PALETTE } from '../theme/choicePalette';

export type SpellingBeeMode = 'practice' | 'stage';

export interface SpellingBeeCompletionPayload {
  setId: string;
  setTitle: string;
  tier: SpellingSet['tier'];
  tokensEarned: number;
  rawTokensEarned: number;
  accuracyPct: number;
  wordOutcomes: { word: string; firstTryCorrect: boolean; usedTiles?: boolean }[];
}

export interface SpellingBeeCompletionResult {
  tokensAwarded?: number;
  graduatedWords?: string[];
}

interface SpellingBeeViewProps {
  questSet: SpellingSet;
  equippedCollectibleId: string;
  isAvatarShiny?: boolean;
  rewardPolicy?: QuestRewardPolicy;
  initialMode?: SpellingBeeMode;
  /** When true (default for uncompleted sets), displays the 5-word Study Warm-Up flashcards before testing. */
  initialStudyWarmup?: boolean;
  vocabPoolItems?: readonly SpellingItem[];
  onComplete: (payload: SpellingBeeCompletionPayload) => void | SpellingBeeCompletionResult;
  onExit: () => void;
  onGoToMarket: () => void;
}

interface AskedCluesState {
  definition: boolean;
  partOfSpeech: boolean;
  origin: boolean;
  sentence: boolean;
}

const EMPTY_CLUES: AskedCluesState = {
  definition: false,
  partOfSpeech: false,
  origin: false,
  sentence: false,
};

export const SpellingBeeView: React.FC<SpellingBeeViewProps> = ({
  questSet,
  equippedCollectibleId,
  isAvatarShiny = false,
  rewardPolicy,
  initialMode = 'practice',
  initialStudyWarmup = false,
  vocabPoolItems,
  onComplete,
  onExit,
  onGoToMarket,
}) => {
  const [lockedPolicy] = useState<QuestRewardPolicy | undefined>(() => rewardPolicy);
  const policyMult = lockedPolicy?.multiplier ?? 1;

  const [beeMode, setBeeMode] = useState<SpellingBeeMode>(initialMode);
  const [inStudyWarmup, setInStudyWarmup] = useState<boolean>(initialStudyWarmup);
  const [hasAttemptedQuiz, setHasAttemptedQuiz] = useState<boolean>(false);
  const [coverWords, setCoverWords] = useState<boolean>(false);
  const [peekedIds, setPeekedIds] = useState<Record<string, boolean>>({});
  const [readingCardIdx, setReadingCardIdx] = useState<number | null>(null);

  const [queue, setQueue] = useState<SpellingItem[]>(() => [...questSet.items]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [inputMode, setInputMode] = useState<'tiles' | 'keyboard'>('tiles');
  const [typedText, setTypedText] = useState('');
  const [pickedTileIndices, setPickedTileIndices] = useState<number[]>([]);
  const [showRuleHint, setShowRuleHint] = useState(false);

  // Ask the Pronouncer state
  const [askedClues, setAskedClues] = useState<AskedCluesState>(EMPTY_CLUES);
  const [activeClueLabel, setActiveClueLabel] = useState<string | undefined>(undefined);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Vocabulary Round state (interleaved in Stage Bee mode)
  const effectiveVocabPool = useMemo(
    () => (vocabPoolItems && vocabPoolItems.length > 0 ? vocabPoolItems : getAllSpellingItems()),
    [vocabPoolItems],
  );
  const vocabQuestions = useMemo<SpellingVocabQuestion[]>(
    () => buildVocabularyRoundQuestions(questSet, effectiveVocabPool, 2, questSet.items.length + 7),
    [questSet, effectiveVocabPool],
  );
  const [activeVocabIdx, setActiveVocabIdx] = useState<number | null>(null);
  const [completedVocabIds, setCompletedVocabIds] = useState<Record<string, boolean>>({});
  const [vocabSelectedIdx, setVocabSelectedIdx] = useState<number | null>(null);
  const [vocabCorrectCount, setVocabCorrectCount] = useState(0);

  const [wrongFeedback, setWrongFeedback] = useState<{ attempt: string } | null>(null);
  const [correctBanner, setCorrectBanner] = useState<string | null>(null);
  const [missedIds, setMissedIds] = useState<Record<string, boolean>>({});
  const [firstTryRight, setFirstTryRight] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [finalAwardedTokens, setFinalAwardedTokens] = useState(0);
  const [finalAccuracy, setFinalAccuracy] = useState(100);
  const [finalGraduatedWords, setFinalGraduatedWords] = useState<string[]>([]);

  const submittingRef = useRef(false);
  const advancingRef = useRef(false);
  const vocabAnsweringRef = useRef(false);
  const completedRef = useRef(false);
  const usedTilesByIdRef = useRef<Record<string, boolean>>({});
  const beeModeRef = useRef<SpellingBeeMode>(beeMode);
  beeModeRef.current = beeMode;
  const timerRef = useRef<number | null>(null);
  const speakTimerRef = useRef<number | null>(null);
  const studyReadTimerRef = useRef<number | null>(null);
  const studyReadSeqRef = useRef(0);

  const { bottomPaddingPx, handleFocus, handleBlur } = useKeyboardSafeArea();

  const currentItem = queue[0] ?? null;
  const activeVocabQ = activeVocabIdx !== null ? vocabQuestions[activeVocabIdx] ?? null : null;

  const tiles = useMemo(
    () => (currentItem ? buildSpellingLetterTiles(currentItem.word, roundIdx + 1) : []),
    [currentItem, roundIdx],
  );

  const clearSpeakTimer = useCallback(() => {
    if (speakTimerRef.current !== null) {
      window.clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
    setIsSpeaking(false);
  }, []);

  const stopStudyAutoRead = useCallback(() => {
    studyReadSeqRef.current += 1;
    if (studyReadTimerRef.current !== null) {
      window.clearTimeout(studyReadTimerRef.current);
      studyReadTimerRef.current = null;
    }
    setReadingCardIdx(null);
    audioService.stopSpeech();
  }, []);

  const clearTimers = useCallback(() => {
    studyReadSeqRef.current += 1;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (speakTimerRef.current !== null) {
      window.clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
    if (studyReadTimerRef.current !== null) {
      window.clearTimeout(studyReadTimerRef.current);
      studyReadTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      audioService.stopSpeech();
    };
  }, [clearTimers]);

  useEffect(() => {
    if (!wrongFeedback && activeVocabIdx === null) {
      advancingRef.current = false;
    }
  }, [wrongFeedback, activeVocabIdx]);

  const pulseSpeaking = useCallback((label?: string) => {
    setIsSpeaking(true);
    if (label) setActiveClueLabel(label);
    if (speakTimerRef.current !== null) {
      window.clearTimeout(speakTimerRef.current);
    }
    speakTimerRef.current = window.setTimeout(() => {
      setIsSpeaking(false);
      speakTimerRef.current = null;
    }, 1200);
  }, []);

  const speakWord = useCallback(
    (word: string, slow = false) => {
      pulseSpeaking(slow ? 'Slow 0.72×' : 'Repeat Word');
      audioService.speak(word, 'en-US', slow ? 0.72 : 0.92, {
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
        onCancel: () => setIsSpeaking(false),
      });
    },
    [pulseSpeaking],
  );

  const handleAskDefinition = useCallback(
    (item: SpellingItem) => {
      setAskedClues((prev) => ({ ...prev, definition: true }));
      pulseSpeaking('Definition');
      audioService.speak(item.definition, 'en-US', 0.92, {
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
        onCancel: () => setIsSpeaking(false),
      });
    },
    [pulseSpeaking],
  );

  const handleAskPartOfSpeech = useCallback(
    (item: SpellingItem) => {
      if (item.isUnenrichedCustom) return;
      const posInfo = PART_OF_SPEECH_LABELS[item.partOfSpeech];
      setAskedClues((prev) => ({ ...prev, partOfSpeech: true }));
      pulseSpeaking('Part of Speech');
      audioService.speak(`Part of speech: ${posInfo.label}.`, 'en-US', 0.92, {
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
        onCancel: () => setIsSpeaking(false),
      });
    },
    [pulseSpeaking],
  );

  const handleAskOrigin = useCallback(
    (item: SpellingItem) => {
      if (item.isUnenrichedCustom) return;
      const originInfo = SPELLING_ORIGIN_GUIDES[item.languageOfOrigin];
      setAskedClues((prev) => ({ ...prev, origin: true }));
      pulseSpeaking(originInfo.label);
      audioService.speak(`Language of origin: ${originInfo.label}.`, 'en-US', 0.92, {
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
        onCancel: () => setIsSpeaking(false),
      });
    },
    [pulseSpeaking],
  );

  const handleAskSentence = useCallback(
    (item: SpellingItem) => {
      setAskedClues((prev) => ({ ...prev, sentence: true }));
      pulseSpeaking('Sentence');
      const fullSentence = item.contextSentence.replace(/___/g, item.word);
      audioService.speak(fullSentence, 'en-US', 0.9, {
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
        onCancel: () => setIsSpeaking(false),
      });
    },
    [pulseSpeaking],
  );

  const handleStartQuizFromStudy = (targetMode?: SpellingBeeMode) => {
    stopStudyAutoRead();
    clearSpeakTimer();
    const resolvedMode = targetMode ?? beeModeRef.current;
    beeModeRef.current = resolvedMode;
    setBeeMode(resolvedMode);
    setActiveClueLabel(undefined);
    if (resolvedMode === 'practice') {
      setActiveVocabIdx(null);
      setVocabSelectedIdx(null);
      vocabAnsweringRef.current = false;
    }
    setInStudyWarmup(false);
    audioService.playToken();
    if (currentItem) {
      speakWord(currentItem.word, false);
    }
  };

  const handleOpenStudyWarmup = () => {
    if (
      submittingRef.current ||
      completedRef.current ||
      finished ||
      correctBanner ||
      wrongFeedback ||
      activeVocabIdx !== null
    ) {
      return;
    }
    audioService.stopSpeech();
    clearSpeakTimer();
    // Anti-exploit guard: peeking mid-quiz pauses first-try bonus on remaining unanswered words
    if (hasAttemptedQuiz || completedCount > 0) {
      setMissedIds((prev) => {
        const next = { ...prev };
        for (const qItem of queue) {
          next[qItem.id] = true;
        }
        return next;
      });
    }
    setPeekedIds({});
    setInStudyWarmup(true);
  };

  const handleToggleStudyAutoRead = () => {
    if (readingCardIdx !== null) {
      stopStudyAutoRead();
      return;
    }
    const items = questSet.items;
    if (items.length === 0) return;
    const seq = studyReadSeqRef.current + 1;
    studyReadSeqRef.current = seq;

    const readAt = (idx: number) => {
      if (studyReadSeqRef.current !== seq) return;
      if (idx >= items.length) {
        setReadingCardIdx(null);
        return;
      }
      setReadingCardIdx(idx);
      audioService.speak(items[idx].word, 'en-US', 0.88, {
        onEnd: () => {
          if (studyReadSeqRef.current !== seq) return;
          studyReadTimerRef.current = window.setTimeout(() => {
            studyReadTimerRef.current = null;
            readAt(idx + 1);
          }, 680);
        },
        onError: () => {
          if (studyReadSeqRef.current === seq) {
            setReadingCardIdx(null);
          }
        },
        onCancel: () => {
          if (studyReadSeqRef.current === seq) {
            setReadingCardIdx(null);
          }
        },
      });
    };

    readAt(0);
  };

  const handleSwitchMode = (nextMode: SpellingBeeMode) => {
    if (inStudyWarmup) {
      handleStartQuizFromStudy(nextMode);
      return;
    }
    if (nextMode === beeMode) return;
    audioService.stopSpeech();
    clearSpeakTimer();
    beeModeRef.current = nextMode;
    setBeeMode(nextMode);
    setActiveClueLabel(undefined);
    if (nextMode === 'practice') {
      setActiveVocabIdx(null);
      setVocabSelectedIdx(null);
      vocabAnsweringRef.current = false;
    }
  };

  const handleSafeExit = () => {
    clearTimers();
    audioService.stopSpeech();
    onExit();
  };

  const currentAnswer =
    inputMode === 'tiles'
      ? pickedTileIndices.map((idx) => tiles[idx] ?? '').join('')
      : typedText.trim().toLowerCase();

  const resetInputs = () => {
    clearSpeakTimer();
    setTypedText('');
    setPickedTileIndices([]);
    setShowRuleHint(false);
    setWrongFeedback(null);
    setCorrectBanner(null);
    setAskedClues(EMPTY_CLUES);
    setActiveClueLabel(undefined);
  };

  const finishRun = useCallback(
    (finalFirstTry: number, finalMissedMap: Record<string, boolean>) => {
      if (completedRef.current) return;
      completedRef.current = true;
      clearTimers();
      audioService.stopSpeech();

      const total = questSet.items.length;
      const rawTokens = calculateSpellingRunTokens(finalFirstTry, total);
      const defaultAwarded = applyQuestRewardMultiplier(rawTokens, policyMult, lockedPolicy?.maxTokensCap);
      const acc = Math.round((finalFirstTry / Math.max(1, total)) * 100);

      const completionResult = onComplete({
        setId: questSet.id,
        setTitle: questSet.title,
        tier: questSet.tier,
        tokensEarned: defaultAwarded,
        rawTokensEarned: rawTokens,
        accuracyPct: acc,
        wordOutcomes: questSet.items.map((it) => ({
          word: it.word,
          firstTryCorrect: !finalMissedMap[it.id],
          usedTiles: usedTilesByIdRef.current[it.id] ?? inputMode === 'tiles',
        })),
      });
      const awarded =
        typeof completionResult?.tokensAwarded === 'number'
          ? completionResult.tokensAwarded
          : defaultAwarded;
      setFinalAwardedTokens(awarded);
      setFinalAccuracy(acc);
      setFinalGraduatedWords(completionResult?.graduatedWords ?? []);
      if (awarded > 0) audioService.playChest();
      else audioService.playCorrect(3);
      setFinished(true);
    },
    [clearTimers, inputMode, onComplete, policyMult, questSet],
  );

  const maybeTriggerVocabRound = useCallback(
    (nextCompletedCount: number, remainingQueueLength: number): boolean => {
      if (beeModeRef.current !== 'stage' || vocabQuestions.length === 0 || remainingQueueLength === 0) {
        return false;
      }
      const total = questSet.items.length;
      const firstCheckpoint = total >= 4 ? 2 : 1;
      const secondCheckpoint = total >= 4 ? 4 : 2;

      if (
        nextCompletedCount === firstCheckpoint &&
        vocabQuestions[0] &&
        !completedVocabIds[vocabQuestions[0].id]
      ) {
        setActiveVocabIdx(0);
        setVocabSelectedIdx(null);
        vocabAnsweringRef.current = false;
        return true;
      }
      if (
        nextCompletedCount === secondCheckpoint &&
        vocabQuestions[1] &&
        !completedVocabIds[vocabQuestions[1].id]
      ) {
        setActiveVocabIdx(1);
        setVocabSelectedIdx(null);
        vocabAnsweringRef.current = false;
        return true;
      }
      return false;
    },
    [completedVocabIds, questSet.items.length, vocabQuestions],
  );

  const handleSubmitSpelling = () => {
    if (!currentItem || submittingRef.current || wrongFeedback || correctBanner || finished) return;
    const candidate = currentAnswer.trim().toLowerCase();
    if (!candidate) return;
    submittingRef.current = true;
    setHasAttemptedQuiz(true);
    audioService.stopSpeech();
    clearSpeakTimer();

    if (candidate === currentItem.word.toLowerCase()) {
      const wasMissedBefore = Boolean(missedIds[currentItem.id]);
      if (!wasMissedBefore) {
        usedTilesByIdRef.current[currentItem.id] = inputMode === 'tiles';
      }
      const nextFirstTry = wasMissedBefore ? firstTryRight : firstTryRight + 1;
      const nextCompleted = completedCount + 1;

      setFirstTryRight(nextFirstTry);
      setCompletedCount(nextCompleted);
      setCorrectBanner(
        currentItem.isUnenrichedCustom
          ? `🐝 Spot-on! "${currentItem.word}"`
          : `🐝 Spot-on! "${currentItem.word}" (${currentItem.syllables}) · ${currentItem.ruleTag}`,
      );
      audioService.playCorrect(nextCompleted);

      timerRef.current = window.setTimeout(() => {
        const remaining = queue.slice(1);
        if (remaining.length === 0) {
          finishRun(nextFirstTry, missedIds);
        } else {
          setQueue(remaining);
          setRoundIdx((r) => r + 1);
          resetInputs();
          maybeTriggerVocabRound(nextCompleted, remaining.length);
          submittingRef.current = false;
        }
      }, 760);
    } else {
      const nextMissed = { ...missedIds, [currentItem.id]: true };
      setMissedIds(nextMissed);
      setWrongFeedback({ attempt: candidate });
      audioService.playNudge();
      // Keep submittingRef locked until user explicitly clicks Got It
    }
  };

  const handleGotItAfterWrong = () => {
    if (!currentItem || !wrongFeedback || advancingRef.current) return;
    advancingRef.current = true;
    audioService.stopSpeech();
    audioService.playToken();
    const requeued = [...queue.slice(1), currentItem];
    setQueue(requeued);
    setRoundIdx((r) => r + 1);
    resetInputs();
    submittingRef.current = false;
  };

  const handleSelectVocabChoice = (choiceIdx: number) => {
    if (!activeVocabQ || vocabAnsweringRef.current || vocabSelectedIdx !== null) return;
    vocabAnsweringRef.current = true;
    audioService.stopSpeech();
    clearSpeakTimer();
    setVocabSelectedIdx(choiceIdx);
    const isRight = choiceIdx === activeVocabQ.correctIndex;
    if (isRight) {
      setVocabCorrectCount((c) => c + 1);
      audioService.playCorrect(2);
    } else {
      audioService.playNudge();
    }
    setCompletedVocabIds((prev) => ({ ...prev, [activeVocabQ.id]: true }));
  };

  const handleContinueAfterVocab = () => {
    if (!activeVocabQ || vocabSelectedIdx === null || advancingRef.current) return;
    advancingRef.current = true;
    audioService.stopSpeech();
    clearSpeakTimer();
    audioService.playToken();
    setActiveVocabIdx(null);
    setVocabSelectedIdx(null);
    vocabAnsweringRef.current = false;
  };

  const handleTapTile = (tileIdx: number) => {
    if (wrongFeedback || correctBanner || pickedTileIndices.includes(tileIdx)) return;
    if (!currentItem || pickedTileIndices.length >= currentItem.word.length + 2) return;
    setPickedTileIndices((prev) => [...prev, tileIdx]);
    audioService.playToken();
  };

  const handleUndoTile = () => {
    if (wrongFeedback || correctBanner || pickedTileIndices.length === 0) return;
    setPickedTileIndices((prev) => prev.slice(0, -1));
  };

  const handleClearTiles = () => {
    if (wrongFeedback || correctBanner) return;
    setPickedTileIndices([]);
    setTypedText('');
  };

  const beeMeta = BEE_LEVEL_META[questSet.beeLevel];

  if (finished) {
    const completedVocabTotal = Object.keys(completedVocabIds).length;
    return (
      <div className="mx-auto max-w-xl">
        <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-6 shadow-[0_6px_0_#1C1917] text-center space-y-5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-3.5 py-1 text-xs font-extrabold text-[#B45309]">
            <Trophy className="h-4 w-4" />
            <span>
              {beeMode === 'stage' ? 'STAGE BEE ROUND COMPLETE!' : 'SPELLING BEE COMPLETE!'}
            </span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <CollectibleArt id={equippedCollectibleId} size={86} shiny={isAvatarShiny} />
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
              🐝 {questSet.title} Mastered!
            </h1>
            <p className="text-sm font-semibold text-[#57534E]">
              You spelled all {questSet.items.length} words accurately!
              {completedVocabTotal > 0
                ? ` · Vocabulary Round: ${vocabCorrectCount}/${completedVocabTotal}`
                : ''}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-3.5">
              <p className="text-xs font-bold text-[#065F46]">First-Try Accuracy</p>
              <p className="font-display text-2xl font-extrabold text-[#059669] tabular-nums">
                {finalAccuracy}%
              </p>
            </div>
            <div className="rounded-2xl bg-[#FEF3C7] border border-[#FDE68A] p-3.5">
              <p className="text-xs font-bold text-[#92400E]">Tokens Earned</p>
              <p className="font-display text-2xl font-extrabold text-[#D97706] tabular-nums inline-flex items-center gap-1">
                <Coins className="h-5 w-5" />+{finalAwardedTokens}
              </p>
            </div>
          </div>

          {finalGraduatedWords.length > 0 && (
            <div
              data-testid="spelling-graduated-banner"
              className="rounded-2xl border-2 border-[#34D399] bg-[#ECFDF5] px-4 py-3 text-left space-y-1"
            >
              <p className="text-xs font-extrabold text-[#065F46]">
                🎓 太棒了！以下 {finalGraduatedWords.length} 個不熟單字已經畢業，變成「✅ 考過已會」：
              </p>
              <p className="text-xs font-bold text-[#047857]">{finalGraduatedWords.join(' · ')}</p>
            </div>
          )}

          <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF8F4] p-3.5 text-left space-y-1.5">
            <p className="text-xs font-extrabold text-[#57534E]">Words Spelled This Round:</p>
            <div className="flex flex-wrap gap-1.5">
              {questSet.items.map((it) => (
                <span
                  key={it.id}
                  className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E5DFD3] px-2.5 py-1 text-xs font-extrabold text-[#1C1917]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                  {it.word}
                  {!it.isUnenrichedCustom && (
                    <span className="text-[10px] font-bold text-[#78716C]">
                      ({SPELLING_ORIGIN_GUIDES[it.languageOfOrigin].label})
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onGoToMarket}
              className="qv-btn min-h-[48px] rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] text-[#1C1917] font-display text-sm font-extrabold inline-flex items-center justify-center gap-1.5"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Open Mystery Packs</span>
            </button>
            <button
              type="button"
              onClick={handleSafeExit}
              className="qv-btn min-h-[48px] rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF8F4] text-[#1C1917] font-display text-sm font-extrabold"
            >
              Back to Quests
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ═══════════ STUDY WARM-UP (5-WORD FLASHCARD DECK) ═══════════
  if (inStudyWarmup) {
    const beeMeta = BEE_LEVEL_META[questSet.beeLevel];
    const isMidQuizReview = hasAttemptedQuiz || completedCount > 0;

    return (
      <div
        data-testid="spelling-study-warmup"
        className="mx-auto max-w-2xl space-y-4 pb-8"
      >
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleSafeExit}
            className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-2xl border-2 border-[#E5DFD3] bg-white px-3 py-1.5 text-xs sm:text-sm font-extrabold text-[#57534E]"
          >
            <X className="h-4 w-4" />
            <span>Exit</span>
          </button>

          {/* Mode Switcher — clicking either jumps directly into that quiz mode */}
          <div
            role="group"
            aria-label="Spelling Bee Mode"
            className="inline-flex items-center rounded-2xl border-2 border-[#1C1917] bg-[#F3EFE7] p-0.5"
          >
            <button
              type="button"
              aria-pressed={false}
              onClick={() => handleSwitchMode('practice')}
              className="min-h-[34px] rounded-xl px-3 py-1 text-xs font-extrabold text-[#57534E] hover:bg-white hover:text-[#1C1917] transition-colors"
            >
              📝 Practice
            </button>
            <button
              type="button"
              aria-pressed={false}
              onClick={() => handleSwitchMode('stage')}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl px-3 py-1 text-xs font-extrabold text-[#57534E] hover:bg-[#1E1B4B] hover:text-[#FDE047] transition-colors"
            >
              <Mic className="h-3.5 w-3.5" />
              <span>Stage Bee</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleStartQuizFromStudy()}
            className="qv-btn inline-flex min-h-[38px] items-center gap-1 rounded-full border-2 border-[#1C1917] bg-[#FEF3C7] px-3.5 py-1 text-xs font-extrabold text-[#92400E]"
          >
            <span>{isMidQuizReview ? 'Resume Quiz' : 'Skip to Quiz'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {lockedPolicy && <RewardPolicyBanner policy={lockedPolicy} />}

        {/* Study Warm-Up Header Card */}
        <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-5 sm:p-6 shadow-[0_6px_0_#1C1917] space-y-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold"
                style={{
                  backgroundColor: beeMeta.bgHex,
                  borderColor: beeMeta.accentHex,
                  color: beeMeta.accentHex,
                }}
              >
                {beeMeta.bees} {beeMeta.label}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1D4ED8]">
                <BookOpen className="h-3.5 w-3.5" />
                <span>Study Warm-Up · 先背這 {questSet.items.length} 個字</span>
              </span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
              {coverWords
                ? maskSpoilerWords(
                    questSet.title,
                    questSet.items.filter((it) => !peekedIds[it.id]).map((it) => it.word),
                  )
                : questSet.title}
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-[#57534E]">
              先看清楚<span className="rounded bg-[#FEF3C7] px-1 font-extrabold text-[#B45309]">螢光易錯處</span>與音節切分，聽一遍發音、再用遮字自測確認，背熟了就開考！
            </p>
            {isMidQuizReview && (
              <p className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1.5 text-xs font-bold text-[#92400E]">
                💡 測驗中回來查看單字卡不會扣分，未完成題目將以一般練習計分（暫停首次全對加成）。
              </p>
            )}
          </div>

          {/* Study Controls: Listen All + Cover & Peek */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF8F4] p-3">
            <button
              type="button"
              onClick={handleToggleStudyAutoRead}
              className={`qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 px-3.5 py-1.5 text-xs sm:text-sm font-extrabold ${
                readingCardIdx !== null
                  ? 'border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]'
                  : 'border-[#1C1917] bg-[#2563EB] text-white'
              }`}
            >
              {readingCardIdx !== null ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>Stop Reading ({readingCardIdx + 1}/{questSet.items.length})</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Listen All ({questSet.items.length})</span>
                </>
              )}
            </button>

            <button
              type="button"
              aria-pressed={coverWords}
              onClick={() => {
                setCoverWords((prev) => !prev);
                setPeekedIds({});
              }}
              className={`qv-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 px-3.5 py-1.5 text-xs sm:text-sm font-extrabold ${
                coverWords
                  ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                  : 'border-[#1C1917] bg-white text-[#1C1917]'
              }`}
            >
              {coverWords ? (
                <>
                  <Eye className="h-4 w-4" />
                  <span>Show All Words</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-4 w-4" />
                  <span>Cover & Peek 遮字自測</span>
                </>
              )}
            </button>
          </div>

          {/* 5-Word Study Flashcards */}
          <div className="space-y-3">
            {questSet.items.map((item, idx) => {
              const itemOrigin = SPELLING_ORIGIN_GUIDES[item.languageOfOrigin];
              const itemPos = PART_OF_SPEECH_LABELS[item.partOfSpeech];
              const isMasked = coverWords && !peekedIds[item.id];
              const isReadingThis = readingCardIdx === idx;
              const parts = splitWordTrickyHighlight(
                item.word,
                item.trickyPart,
                Boolean(item.isUnenrichedCustom),
              );

              return (
                <div
                  key={item.id}
                  data-testid={`study-word-card-${idx}`}
                  className={`rounded-2xl border-2 p-4 transition-all space-y-2.5 ${
                    isReadingThis
                      ? 'border-[#F59E0B] bg-[#FFFBEB] shadow-[0_3px_0_#F59E0B]'
                      : 'border-[#E5DFD3] bg-[#FFFEFC]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#1C1917] bg-[#FEF3C7] font-display text-xs font-extrabold text-[#92400E] tabular-nums">
                        {idx + 1}
                      </span>

                      {isMasked ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            data-testid={`study-word-masked-${idx}`}
                            className="font-display text-xl sm:text-2xl font-extrabold tracking-widest text-[#A8A29E] select-none"
                          >
                            {'•'.repeat(Math.min(14, item.word.length))}
                          </span>
                          <span className="rounded-full bg-[#F5F5F4] border border-[#E7E5E4] px-2 py-0.5 text-[11px] font-extrabold text-[#57534E] tabular-nums">
                            {item.word.length} letters
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-baseline gap-2 min-w-0">
                          <span className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1917] break-all">
                            {parts.before}
                            {parts.match && (
                              <mark className="rounded-md bg-[#FDE68A] px-0.5 text-[#92400E]">
                                {parts.match}
                              </mark>
                            )}
                            {parts.after}
                          </span>
                          {!item.isUnenrichedCustom && (
                            <span className="rounded-full bg-[#F3EFE7] border border-[#E5DFD3] px-2.5 py-0.5 text-xs font-extrabold text-[#57534E]">
                              {item.syllables.replace(/-/g, ' · ')}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`Listen to word ${idx + 1}`}
                        onClick={() => {
                          stopStudyAutoRead();
                          audioService.speak(item.word, 'en-US', 0.92);
                        }}
                        className="qv-btn inline-flex min-h-[36px] items-center gap-1 rounded-xl border-2 border-[#1C1917] bg-[#2563EB] px-2.5 py-1 text-xs font-extrabold text-white"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Listen</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Listen slowly to word ${idx + 1}`}
                        onClick={() => {
                          stopStudyAutoRead();
                          audioService.speak(item.word, 'en-US', 0.72);
                        }}
                        className="qv-btn inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 text-xs font-extrabold text-[#1D4ED8]"
                      >
                        <span>🐢 0.72×</span>
                      </button>
                      {coverWords && (
                        <button
                          type="button"
                          onClick={() =>
                            setPeekedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                          }
                          className="qv-btn inline-flex min-h-[36px] items-center gap-1 rounded-xl border-2 border-[#7C3AED] bg-[#F5F3FF] px-2.5 py-1 text-xs font-extrabold text-[#6D28D9]"
                        >
                          {isMasked ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                          <span>{isMasked ? 'Peek' : 'Hide'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Badges + Definition + Memory Tip */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {!item.isUnenrichedCustom && (
                      <>
                        <span className="rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[11px] font-extrabold text-[#065F46]">
                          {itemPos.label} · {itemPos.zhLabel}
                        </span>
                        <span className="rounded-full bg-[#F5F3FF] border border-[#DDD6FE] px-2 py-0.5 text-[11px] font-extrabold text-[#6D28D9]">
                          {itemOrigin.emoji} {itemOrigin.label} ({itemOrigin.zhLabel})
                        </span>
                      </>
                    )}
                    {!isMasked && (
                      <span className="rounded-full bg-[#FFFBEB] border border-[#FDE68A] px-2 py-0.5 text-[11px] font-extrabold text-[#B45309]">
                        🎯 {item.ruleTag}
                      </span>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm font-bold text-[#1C1917] leading-snug">
                    {item.definition}
                  </p>
                  {!isMasked && (
                    <p className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3 py-1.5 text-xs font-semibold text-[#78350F]">
                      💡 {item.memoryTip}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Bottom Start CTAs */}
          {isMidQuizReview ? (
            <button
              type="button"
              onClick={() => handleStartQuizFromStudy()}
              className="qv-arcade-btn w-full min-h-[52px] rounded-2xl border-2 border-[#1C1917] bg-[#059669] font-display text-base font-extrabold text-white inline-flex items-center justify-center gap-2"
              style={{ borderBottomColor: '#047857' }}
            >
              <span>▶ Resume Quiz ({completedCount}/{questSet.items.length})</span>
            </button>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleStartQuizFromStudy('practice')}
                className="qv-arcade-btn min-h-[52px] rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] font-display text-base font-extrabold text-[#1C1917] inline-flex items-center justify-center gap-2"
                style={{ borderBottomColor: '#B45309' }}
              >
                <span>📝 Start Practice</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleStartQuizFromStudy('stage')}
                className="qv-arcade-btn min-h-[52px] rounded-2xl border-2 border-[#1C1917] bg-[#1E1B4B] font-display text-base font-extrabold text-[#FDE047] inline-flex items-center justify-center gap-2"
                style={{ borderBottomColor: '#0F0D2E' }}
              >
                <Mic className="h-4 w-4" />
                <span>Start Stage Bee</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!currentItem) return null;

  const progressPct = Math.round((completedCount / Math.max(1, questSet.items.length)) * 100);
  const originGuide = SPELLING_ORIGIN_GUIDES[currentItem.languageOfOrigin];
  const posMeta = PART_OF_SPEECH_LABELS[currentItem.partOfSpeech];

  const showDefinitionBox = beeMode === 'practice' || askedClues.definition;
  const showSentenceBox = beeMode === 'practice' || askedClues.sentence;

  const stageStatus: SpellingStageStatus = activeVocabQ
    ? 'vocab'
    : correctBanner
      ? 'correct'
      : wrongFeedback
        ? 'bell'
        : isSpeaking
          ? 'listening'
          : 'idle';

  return (
    <div
      className="mx-auto max-w-2xl space-y-4"
      style={{ paddingBottom: bottomPaddingPx > 0 ? `${bottomPaddingPx}px` : undefined }}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleSafeExit}
            className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-2xl border-2 border-[#E5DFD3] bg-white px-3 py-1.5 text-xs sm:text-sm font-extrabold text-[#57534E]"
          >
            <X className="h-4 w-4" />
            <span>Exit</span>
          </button>
          <button
            type="button"
            disabled={Boolean(correctBanner || wrongFeedback || activeVocabQ)}
            onClick={handleOpenStudyWarmup}
            className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-2xl border-2 border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 text-xs sm:text-sm font-extrabold text-[#1D4ED8] disabled:opacity-50"
          >
            <BookOpen className="h-4 w-4" />
            <span>Study</span>
          </button>
        </div>

        {/* Dual Mode Switcher: Practice vs Stage Bee */}
        <div
          role="group"
          aria-label="Spelling Bee Mode"
          className="inline-flex items-center rounded-2xl border-2 border-[#1C1917] bg-[#F3EFE7] p-0.5"
        >
          <button
            type="button"
            aria-pressed={beeMode === 'practice'}
            onClick={() => handleSwitchMode('practice')}
            className={`min-h-[34px] rounded-xl px-3 py-1 text-xs font-extrabold transition-colors ${
              beeMode === 'practice'
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            📝 Practice
          </button>
          <button
            type="button"
            aria-pressed={beeMode === 'stage'}
            onClick={() => handleSwitchMode('stage')}
            className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl px-3 py-1 text-xs font-extrabold transition-colors ${
              beeMode === 'stage'
                ? 'bg-[#1E1B4B] text-[#FDE047] shadow-xs'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
            <span>Stage Bee</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-3 py-1 text-xs font-extrabold text-[#B45309] tabular-nums">
            🐝 {completedCount} / {questSet.items.length}
          </span>
          {!activeVocabQ && (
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
          )}
        </div>
      </div>

      {lockedPolicy && <RewardPolicyBanner policy={lockedPolicy} />}

      {/* Progress Bar */}
      <div className="h-3 w-full overflow-hidden rounded-full border-2 border-[#1C1917] bg-white">
        <div
          className="h-full rounded-full bg-[#F59E0B] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Main Card */}
      <div className="rounded-3xl border-3 border-[#1C1917] bg-white p-5 sm:p-6 shadow-[0_6px_0_#1C1917] space-y-4">
        {/* Semantic Single H1 Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold shrink-0"
              style={{
                backgroundColor: beeMeta.bgHex,
                borderColor: beeMeta.accentHex,
                color: beeMeta.accentHex,
              }}
            >
              {beeMeta.bees} {beeMeta.label}
            </span>
            <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#1C1917] truncate">
              {maskSpoilerWords(questSet.title, [
                activeVocabQ ? activeVocabQ.targetItem.word : currentItem.word,
              ])}
            </h1>
          </div>
          {!activeVocabQ && (
            <span className="text-xs font-extrabold text-[#78716C] tabular-nums shrink-0">
              {currentItem.word.length} letters
            </span>
          )}
        </div>

        {/* Original Stage Bee SVG Illustration (in Stage Bee mode or Vocabulary Round) */}
        {(beeMode === 'stage' || activeVocabQ) && (
          <SpellingStageSvg
            status={stageStatus}
            beeLevel={questSet.beeLevel}
            activeClueLabel={activeClueLabel}
            roundBadge={
              activeVocabQ
                ? 'VOCAB'
                : `${completedCount + 1}/${questSet.items.length}`
            }
          />
        )}

        {/* ═══════════ VOCABULARY ROUND (STAGE BEE) ═══════════ */}
        {activeVocabQ ? (
          <div data-testid="spelling-vocab-round" className="space-y-4">
            <div className="rounded-2xl border-2 border-[#DDD6FE] bg-[#F5F3FF] p-4 text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#C4B5FD] px-3 py-1 text-xs font-extrabold text-[#6D28D9]">
                <BookOpen className="h-3.5 w-3.5" />
                <span>📖 Vocabulary Round · Scripps 詞彙輪</span>
              </div>
              <p className="font-display text-base sm:text-lg font-extrabold text-[#1C1917]">
                Listen to the word and pick its matching definition!
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => speakWord(activeVocabQ.targetItem.word, false)}
                  className="qv-arcade-btn inline-flex min-h-[46px] items-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#7C3AED] px-5 py-2 font-display text-sm sm:text-base font-extrabold text-white"
                  style={{ borderBottomColor: '#4C1D95' }}
                >
                  <Volume2 className="h-5 w-5" />
                  <span>Hear Word</span>
                </button>
                <button
                  type="button"
                  onClick={() => speakWord(activeVocabQ.targetItem.word, true)}
                  className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#C4B5FD] bg-white px-4 py-2 text-xs sm:text-sm font-extrabold text-[#6D28D9]"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>Slow 0.72×</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {activeVocabQ.choices.map((choiceDef, idx) => {
                const pal = BLOOKET_CHOICE_PALETTE[idx % BLOOKET_CHOICE_PALETTE.length];
                const answered = vocabSelectedIdx !== null;
                const isSelected = vocabSelectedIdx === idx;
                const isCorrect = idx === activeVocabQ.correctIndex;
                let opacityClass = '';
                let ringClass = '';
                if (answered) {
                  if (isCorrect) ringClass = 'ring-4 ring-[#10B981]';
                  else if (isSelected) opacityClass = 'opacity-70 ring-4 ring-[#EF4444]';
                  else opacityClass = 'opacity-45';
                }

                return (
                  <button
                    key={`${activeVocabQ.id}-opt-${idx}`}
                    type="button"
                    disabled={answered}
                    onClick={() => handleSelectVocabChoice(idx)}
                    className={`qv-arcade-btn min-h-[76px] rounded-2xl border-2 border-[#1C1917] p-3.5 text-left font-bold text-xs sm:text-sm text-white transition-all flex items-start gap-2.5 ${opacityClass} ${ringClass}`}
                    style={{ backgroundColor: pal.bg, borderBottomColor: pal.border }}
                  >
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-black/20 font-display text-xs font-extrabold">
                      {pal.shape}
                    </span>
                    <span className="leading-snug">{choiceDef}</span>
                  </button>
                );
              })}
            </div>

            {vocabSelectedIdx !== null && (
              <div
                className={`rounded-2xl border-2 p-4 space-y-3 ${
                  vocabSelectedIdx === activeVocabQ.correctIndex
                    ? 'border-[#10B981] bg-[#ECFDF5]'
                    : 'border-[#F59E0B] bg-[#FFFBEB]'
                }`}
              >
                <p className="font-display text-sm sm:text-base font-extrabold text-[#1C1917]">
                  {(() => {
                    const posSuffix = activeVocabQ.targetItem.isUnenrichedCustom
                      ? ''
                      : ` (${PART_OF_SPEECH_LABELS[activeVocabQ.targetItem.partOfSpeech].label})`;
                    return vocabSelectedIdx === activeVocabQ.correctIndex
                      ? `✨ Brilliant! "${activeVocabQ.targetItem.word}"${posSuffix}`
                      : `Good try! The word was "${activeVocabQ.targetItem.word}"${posSuffix}`;
                  })()}
                </p>
                <p className="text-xs sm:text-sm font-semibold text-[#57534E]">
                  {activeVocabQ.targetItem.definition}
                </p>
                <button
                  type="button"
                  onClick={handleContinueAfterVocab}
                  className="qv-btn min-h-[44px] rounded-2xl border-2 border-[#1C1917] bg-[#1C1917] px-5 py-2 text-sm font-extrabold text-white inline-flex items-center gap-1.5"
                >
                  <span>Back to Spelling Stage</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* ═══════════ ASK THE PRONOUNCER 5-QUESTION BAR ═══════════ */}
            <div
              data-testid="pronouncer-panel"
              className="rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF8F4] p-3.5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1E3A8A]">
                  <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                  <span>🎙️ Ask the Pronouncer · 向發音官提問</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => speakWord(currentItem.word, false)}
                    className="qv-arcade-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#2563EB] px-3.5 py-1.5 font-display text-xs sm:text-sm font-extrabold text-white"
                    style={{ borderBottomColor: '#1E3A8A' }}
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>Listen / Repeat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => speakWord(currentItem.word, true)}
                    className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-xl border-2 border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 text-xs font-extrabold text-[#1D4ED8]"
                  >
                    <span>🐢 Slow 0.72×</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => handleAskDefinition(currentItem)}
                  aria-pressed={askedClues.definition}
                  className={`qv-btn inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border-2 px-2.5 py-1.5 text-xs font-extrabold ${
                    askedClues.definition
                      ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                      : 'border-[#E5DFD3] bg-white text-[#44403C]'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0" />
                  <span>Definition</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(currentItem.isUnenrichedCustom)}
                  onClick={() => handleAskPartOfSpeech(currentItem)}
                  aria-pressed={askedClues.partOfSpeech}
                  title={
                    currentItem.isUnenrichedCustom
                      ? 'Part of speech is shown for built-in catalog words'
                      : undefined
                  }
                  className={`qv-btn inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border-2 px-2.5 py-1.5 text-xs font-extrabold disabled:opacity-45 disabled:cursor-not-allowed ${
                    askedClues.partOfSpeech
                      ? 'border-[#059669] bg-[#ECFDF5] text-[#047857]'
                      : 'border-[#E5DFD3] bg-white text-[#44403C]'
                  }`}
                >
                  <Tag className="h-3.5 w-3.5 shrink-0" />
                  <span>Part of Speech</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(currentItem.isUnenrichedCustom)}
                  onClick={() => handleAskOrigin(currentItem)}
                  aria-pressed={askedClues.origin}
                  title={
                    currentItem.isUnenrichedCustom
                      ? 'Origin guide is shown for built-in catalog words'
                      : undefined
                  }
                  className={`qv-btn inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border-2 px-2.5 py-1.5 text-xs font-extrabold disabled:opacity-45 disabled:cursor-not-allowed ${
                    askedClues.origin
                      ? 'border-[#7C3AED] bg-[#F5F3FF] text-[#6D28D9]'
                      : 'border-[#E5DFD3] bg-white text-[#44403C]'
                  }`}
                >
                  <Globe2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Origin</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAskSentence(currentItem)}
                  aria-pressed={askedClues.sentence}
                  className={`qv-btn inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border-2 px-2.5 py-1.5 text-xs font-extrabold ${
                    askedClues.sentence
                      ? 'border-[#D97706] bg-[#FFFBEB] text-[#B45309]'
                      : 'border-[#E5DFD3] bg-white text-[#44403C]'
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                  <span>Sentence</span>
                </button>
              </div>
            </div>

            {/* Revealed Pronouncer Clues Area */}
            <div className="rounded-2xl border-2 border-[#F3EFE7] bg-[#FAF8F4] p-4 space-y-2.5 text-center">
              {/* POS + Origin Quick Badges */}
              {!currentItem.isUnenrichedCustom && (askedClues.partOfSpeech || askedClues.origin) && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {askedClues.partOfSpeech && (
                    <span
                      data-testid="pronouncer-pos-badge"
                      className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-0.5 text-xs font-extrabold text-[#047857]"
                    >
                      🏷️ {posMeta.label} · {posMeta.zhLabel}
                    </span>
                  )}
                  {askedClues.origin && (
                    <span
                      data-testid="pronouncer-origin-badge"
                      className="inline-flex items-center gap-1 rounded-full border px-3 py-0.5 text-xs font-extrabold"
                      style={{
                        backgroundColor: originGuide.bgHex,
                        borderColor: originGuide.accentHex,
                        color: originGuide.accentHex,
                      }}
                    >
                      {originGuide.emoji} {originGuide.label} ({originGuide.zhLabel})
                    </span>
                  )}
                </div>
              )}

              {showDefinitionBox ? (
                <p className="text-xs sm:text-sm font-extrabold text-[#B45309]">
                  Definition:{' '}
                  <span className="font-bold text-[#1C1917]">{currentItem.definition}</span>
                </p>
              ) : (
                <p className="text-xs font-bold text-[#78716C]">
                  🎙️ Stage Bee Mode: Tap <strong>Listen / Repeat</strong> or ask the Pronouncer for
                  a definition, part of speech, origin, or sentence!
                </p>
              )}

              {showSentenceBox && (
                <p className="font-display text-base sm:text-lg font-extrabold text-[#1C1917] leading-relaxed">
                  “{currentItem.contextSentence}”
                </p>
              )}

              {/* Language-of-Origin Spelling Cheat-Sheet Card (dynamically masks target word for zero spoilers) */}
              {!currentItem.isUnenrichedCustom && askedClues.origin && (() => {
                const maskRe = new RegExp(`\\b${currentItem.word}\\b`, 'gi');
                const safeTip = originGuide.decodingTip.replace(maskRe, '___');
                return (
                  <div
                    data-testid="origin-cheatsheet-card"
                    className="rounded-2xl border-2 p-3 text-left space-y-1.5"
                    style={{
                      backgroundColor: originGuide.bgHex,
                      borderColor: originGuide.accentHex,
                    }}
                  >
                    <div
                      className="flex items-center justify-between gap-2 text-xs font-extrabold"
                      style={{ color: originGuide.accentHex }}
                    >
                      <span>
                        {originGuide.emoji} {originGuide.label} Spelling Cheat Sheet ·{' '}
                        {originGuide.zhLabel}拼法祕笈
                      </span>
                    </div>
                    <p className="text-xs font-bold text-[#1C1917]">{safeTip}</p>
                    <ul className="space-y-0.5 text-[11px] font-semibold text-[#44403C]">
                      {originGuide.signatureClues.map((clue) => (
                        <li key={clue}>• {clue.replace(maskRe, '___')}</li>
                      ))}
                    </ul>
                  </div>
                );
              })()}

              <button
                type="button"
                onClick={() => setShowRuleHint((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-[#2563EB] hover:underline"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                <span>{showRuleHint ? 'Hide First-Letter Clue' : 'Show First-Letter Clue'}</span>
              </button>
              {showRuleHint && (
                <p className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3 py-2 text-xs font-bold text-[#92400E]">
                  💡 Starts with <strong className="uppercase">{currentItem.word[0]}</strong> ·{' '}
                  {currentItem.word.length} letters
                  {!currentItem.isUnenrichedCustom && (
                    <>
                      {' '}
                      · {currentItem.syllables.split('-').length} syllable
                      {currentItem.syllables.split('-').length > 1 ? 's' : ''}
                    </>
                  )}{' '}
                  (full memory tip unlocks after you check!)
                </p>
              )}
            </div>

            {/* Spelling Input Area: Letter Tiles (iPad) or Keyboard */}
            {inputMode === 'tiles' ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-center gap-1.5 min-h-[54px] rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3">
                  {Array.from({
                    length: Math.max(currentItem.word.length, pickedTileIndices.length),
                  }).map((_, slotIdx) => {
                    const pickedIdx = pickedTileIndices[slotIdx];
                    const ch = pickedIdx !== undefined ? tiles[pickedIdx] : '';
                    return (
                      <span
                        key={slotIdx}
                        className={`inline-flex h-11 w-9 sm:h-12 sm:w-10 items-center justify-center rounded-xl border-2 font-display text-xl font-extrabold uppercase ${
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

                <div className="flex flex-wrap justify-center gap-2">
                  {tiles.map((ch, idx) => {
                    const used = pickedTileIndices.includes(idx);
                    return (
                      <button
                        key={`${roundIdx}-${idx}-${ch}`}
                        type="button"
                        disabled={used || Boolean(wrongFeedback) || Boolean(correctBanner)}
                        onClick={() => handleTapTile(idx)}
                        className={`qv-btn h-12 w-12 rounded-2xl border-2 font-display text-xl font-extrabold uppercase transition-all ${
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
                    disabled={pickedTileIndices.length === 0 || Boolean(wrongFeedback)}
                    onClick={handleUndoTile}
                    className="qv-btn inline-flex min-h-[42px] items-center gap-1 rounded-xl border-2 border-[#E5DFD3] bg-[#FAF8F4] px-3.5 py-2 text-xs font-extrabold text-[#57534E]"
                  >
                    <Delete className="h-4 w-4" />
                    <span>Undo</span>
                  </button>
                  <button
                    type="button"
                    disabled={pickedTileIndices.length === 0 || Boolean(wrongFeedback)}
                    onClick={handleClearTiles}
                    className="qv-btn inline-flex min-h-[42px] items-center gap-1 rounded-xl border-2 border-[#E5DFD3] bg-[#FAF8F4] px-3.5 py-2 text-xs font-extrabold text-[#57534E]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Clear</span>
                  </button>
                  <button
                    type="button"
                    disabled={!currentAnswer || Boolean(wrongFeedback) || Boolean(correctBanner)}
                    onClick={handleSubmitSpelling}
                    className="qv-arcade-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#059669] px-6 py-2 font-display text-sm sm:text-base font-extrabold text-white disabled:opacity-50"
                    style={{ borderBottomColor: '#065F46' }}
                  >
                    <span>Check Spelling</span>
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
                  disabled={Boolean(wrongFeedback) || Boolean(correctBanner)}
                  value={typedText}
                  onFocus={(e) => handleFocus(e.currentTarget)}
                  onBlur={handleBlur}
                  onChange={(e) =>
                    setTypedText(e.target.value.replace(/[’‘]/g, "'").replace(/[^a-zA-Z\s'-]/g, ''))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSubmitSpelling();
                  }}
                  placeholder="Type the word here..."
                  aria-label="Type spelling answer"
                  className="w-full rounded-2xl border-3 border-[#1C1917] bg-[#FAF8F4] px-4 py-3.5 text-center font-display text-2xl font-extrabold tracking-widest text-[#1C1917] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!currentAnswer || Boolean(wrongFeedback) || Boolean(correctBanner)}
                  onClick={handleSubmitSpelling}
                  className="qv-arcade-btn w-full min-h-[48px] rounded-2xl border-2 border-[#1C1917] bg-[#059669] font-display text-base font-extrabold text-white disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                  style={{ borderBottomColor: '#065F46' }}
                >
                  <span>Check Spelling</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Correct Banner */}
            {correctBanner && (
              <div className="rounded-2xl border-2 border-[#10B981] bg-[#ECFDF5] p-3.5 text-center font-display text-sm sm:text-base font-extrabold text-[#047857]">
                {correctBanner}
              </div>
            )}

            {/* Wrong Feedback Mastery Queue Lock */}
            {wrongFeedback && (
              <div className="rounded-2xl border-2 border-[#F59E0B] bg-[#FFFBEB] p-4 space-y-3">
                <div className="space-y-1">
                  <p className="font-display text-sm font-extrabold text-[#B45309]">
                    Almost! You spelled “
                    <span className="line-through text-[#DC2626]">{wrongFeedback.attempt}</span>” →
                    Correct spelling:{' '}
                    <span className="text-lg text-[#047857] tracking-wide">{currentItem.word}</span>
                    {!currentItem.isUnenrichedCustom && (
                      <>
                        {' '}
                        <span className="text-xs font-bold text-[#78716C]">
                          ({currentItem.syllables})
                        </span>
                      </>
                    )}
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-[#57534E]">
                    💡 Tip
                    {!currentItem.isUnenrichedCustom
                      ? ` (${currentItem.trickyPart} · ${originGuide.label})`
                      : ''}
                    : {currentItem.memoryTip}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleGotItAfterWrong}
                  className="qv-btn w-full sm:w-auto min-h-[44px] rounded-2xl border-2 border-[#1C1917] bg-[#1C1917] px-5 py-2 text-sm font-extrabold text-white inline-flex items-center justify-center gap-1.5"
                >
                  <span>Got It, Practice Again Later</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
