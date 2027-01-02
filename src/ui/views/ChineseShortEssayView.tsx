import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Coins,
  Mic,
  PenLine,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Square,
  Trophy,
  Volume2,
} from 'lucide-react';
import { audioService } from '../../core/audio';
import { applyQuestRewardMultiplier, type QuestRewardPolicy } from '../../core/economy';
import {
  isVoiceRecordingSupported,
  pickSupportedAudioMimeType,
  saveVoiceMemo,
} from '../../core/voiceMemoStore';
import {
  SHORT_ESSAY_REWARD_TOKENS,
  type ShortEssayPrompt,
} from '../../subjects/chinese/twPracticalTypes';
import { CollectibleArt } from '../artwork/CollectibleArt';
import { GuidedModeToggle } from '../components/GuidedModeToggle';
import { RewardPolicyBanner } from '../components/RewardPolicyBanner';
import { RubyWord } from '../components/RubyWord';
import { VoiceMemoPlayerButton } from '../components/VoiceMemoPlayerButton';
import { useGuidedTelemetry } from '../hooks/useGuidedTelemetry';
import { useKeyboardSafeArea } from '../hooks/useKeyboardSafeArea';
import { useSafeTimers } from '../hooks/useSafeTimers';

export interface ShortEssayCompletionPayload {
  promptId: string;
  title: string;
  tier: ShortEssayPrompt['tier'];
  essayText: string;
  tokensEarned: number;
  rawTokensEarned: number;
  voiceMemoId?: string;
  voiceDurationSec?: number;
  assisted?: boolean;
  durationSec?: number;
  zhuyinOn?: boolean;
}

interface ChineseShortEssayViewProps {
  prompt: ShortEssayPrompt;
  equippedCollectibleId: string;
  isAvatarShiny?: boolean;
  showZhuyin: boolean;
  rewardPolicy?: QuestRewardPolicy;
  onToggleZhuyin: () => void;
  onComplete: (payload: ShortEssayCompletionPayload) => void;
  onExit: () => void;
  onGoToMarket: () => void;
}

const STEP_STYLES_3 = [
  { border: '#93C5FD', bg: '#EFF6FF', badge: '#1D4ED8', label: '① 起' },
  { border: '#FCD34D', bg: '#FFFBEB', badge: '#B45309', label: '② 承轉' },
  { border: '#6EE7B7', bg: '#ECFDF5', badge: '#047857', label: '③ 合' },
] as const;

const STEP_STYLES_4 = [
  { border: '#93C5FD', bg: '#EFF6FF', badge: '#1D4ED8', label: '① 起' },
  { border: '#FCD34D', bg: '#FFFBEB', badge: '#B45309', label: '② 承' },
  { border: '#C4B5FD', bg: '#F5F3FF', badge: '#6D28D9', label: '③ 轉' },
  { border: '#6EE7B7', bg: '#ECFDF5', badge: '#047857', label: '④ 合' },
] as const;

export const ChineseShortEssayView: React.FC<ChineseShortEssayViewProps> = ({
  prompt,
  equippedCollectibleId,
  isAvatarShiny = false,
  showZhuyin,
  rewardPolicy,
  onToggleZhuyin,
  onComplete,
  onExit,
  onGoToMarket,
}) => {
  const { assisted, assistedRef, toggleAssisted, resetTelemetry, getDurationSec } =
    useGuidedTelemetry();
  const keyboard = useKeyboardSafeArea();
  const { scheduleInterval, cancelInterval, clearAll: clearAllTimers } = useSafeTimers();

  const [lockedPolicy, setLockedPolicy] = useState<QuestRewardPolicy | undefined>(() => rewardPolicy);
  const policyMult = lockedPolicy?.multiplier ?? 1;

  const stepCount = prompt.steps.length;
  const isFourStep = stepCount >= 4;
  const stepStyles = isFourStep ? STEP_STYLES_4 : STEP_STYLES_3;

  const [paragraphs, setParagraphs] = useState<string[]>(() => prompt.steps.map(() => ''));
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [showSample, setShowSample] = useState(false);

  // Optional Step 1: Speak-First Voice Brainstorm
  const canRecordVoice = useMemo(() => isVoiceRecordingSupported(), []);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [voiceMemoId, setVoiceMemoId] = useState<string | undefined>(undefined);
  const [voiceDurationSec, setVoiceDurationSec] = useState<number | undefined>(undefined);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const [done, setDone] = useState(false);
  const [finalAwarded, setFinalAwarded] = useState(0);

  const settledRef = useRef(false);
  const mountedRef = useRef(true);
  const recordingLockRef = useRef(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recStartRef = useRef<number>(0);
  const recIntervalRef = useRef<number | null>(null);

  const releaseMediaResources = (abortRecorder: boolean) => {
    if (recIntervalRef.current !== null) {
      cancelInterval(recIntervalRef.current);
      recIntervalRef.current = null;
    }
    const rec = recorderRef.current;
    recorderRef.current = null;
    if (rec && abortRecorder) {
      rec.ondataavailable = null;
      rec.onstop = null;
      try {
        if (rec.state === 'recording') rec.stop();
      } catch {
        // ignore
      }
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        try {
          track.stop();
        } catch {
          // ignore
        }
      }
      streamRef.current = null;
    }
    recordingLockRef.current = false;
    if (mountedRef.current) {
      setIsRecording(false);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      releaseMediaResources(true);
      clearAllTimers();
      audioService.stopSpeech();
    };
  }, [clearAllTimers]);

  const prevPromptIdRef = useRef<string>(prompt.id);
  useEffect(() => {
    if (prevPromptIdRef.current === prompt.id) return;
    prevPromptIdRef.current = prompt.id;
    releaseMediaResources(true);
    audioService.stopSpeech();
    setLockedPolicy(rewardPolicy);
    resetTelemetry();
    settledRef.current = false;
    setParagraphs(prompt.steps.map(() => ''));
    setActiveStepIdx(0);
    setShowSample(false);
    setVoiceMemoId(undefined);
    setVoiceDurationSec(undefined);
    setVoiceError(null);
    setDone(false);
    setFinalAwarded(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prompt.id]);

  const handleStartVoice = async () => {
    if (!canRecordVoice || recordingLockRef.current || isRecording) return;
    recordingLockRef.current = true;
    setVoiceError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current || settledRef.current) {
        for (const track of stream.getTracks()) {
          try {
            track.stop();
          } catch {
            // ignore
          }
        }
        recordingLockRef.current = false;
        return;
      }
      streamRef.current = stream;
      const mimeType = pickSupportedAudioMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];
      recStartRef.current = Date.now();
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        const dur = Math.max(1, Math.round((Date.now() - recStartRef.current) / 1000));
        const resolvedMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: resolvedMime });
        releaseMediaResources(false);
        if (!mountedRef.current || settledRef.current) return;
        if (blob.size > 0) {
          const memoId = `essay-voice-${prompt.id}-${Date.now().toString(36)}`;
          const ok = await saveVoiceMemo(memoId, blob, dur);
          if (!mountedRef.current || settledRef.current) return;
          if (ok) {
            setVoiceMemoId(memoId);
            setVoiceDurationSec(dur);
          } else {
            setVoiceError('本機錄音空間暫時無法儲存，仍可直接文字寫作！');
          }
        } else {
          setVoiceError('這次沒有錄到聲音，可以再試一次或直接打字喔！');
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordingSec(0);
      recIntervalRef.current = scheduleInterval(() => {
        const sec = Math.floor((Date.now() - recStartRef.current) / 1000);
        setRecordingSec(sec);
        if (sec >= 60 && recorderRef.current?.state === 'recording') {
          recorderRef.current.stop();
        }
      }, 400);
    } catch {
      releaseMediaResources(true);
      if (mountedRef.current) {
        setVoiceError('無法啟用麥克風，沒關係！直接點選下方起手式卡片開始寫吧。');
      }
    }
  };

  const handleStopVoice = () => {
    try {
      if (recorderRef.current && recorderRef.current.state === 'recording') {
        recorderRef.current.stop();
      } else {
        releaseMediaResources(true);
      }
    } catch {
      releaseMediaResources(true);
    }
  };

  const updateParagraph = (idx: number, val: string) => {
    setParagraphs((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
  };

  const insertChip = (idx: number, chip: string) => {
    setActiveStepIdx(idx);
    setParagraphs((prev) => {
      const next = Array.from({ length: stepCount }, (_, i) => prev[i] ?? '');
      const cur = (next[idx] ?? '').trim();
      next[idx] = cur ? `${cur}${chip}` : chip;
      return next;
    });
    audioService.playToken();
  };

  const insertVocab = (word: string) => {
    setParagraphs((prev) => {
      const next = Array.from({ length: stepCount }, (_, i) => prev[i] ?? '');
      const safeIdx = Math.min(activeStepIdx, Math.max(0, stepCount - 1));
      const cur = next[safeIdx] ?? '';
      next[safeIdx] = `${cur}${word}`;
      return next;
    });
    audioService.speak(word, 'zh-TW');
  };

  const boundedParagraphs = useMemo(
    () => Array.from({ length: stepCount }, (_, i) => paragraphs[i] ?? ''),
    [paragraphs, stepCount],
  );
  const stepMet = prompt.steps.map((s, i) => boundedParagraphs[i].trim().length >= s.minChars);
  const allStepsReady = stepMet.every(Boolean);
  const combinedEssay = useMemo(
    () =>
      boundedParagraphs
        .map((p) => p.trim())
        .filter(Boolean)
        .join('\n'),
    [boundedParagraphs],
  );
  const totalChars = useMemo(
    () => boundedParagraphs.reduce((sum, p) => sum + p.trim().length, 0),
    [boundedParagraphs],
  );

  // Wave 4: Real-time automatic checks (target vocab, full-width Taiwan punctuation, target length, practical format elements)
  const essayAutoChecks = useMemo(() => {
    const matchedVocab = prompt.vocabBank
      .map((v) => v.word)
      .filter((w) => combinedEssay.includes(w));
    const hasFullWidthEnd = /[。！？][」』》】）]*$/m.test(combinedEssay);
    const hasFullWidthPause = /[，、；：。！？]/.test(combinedEssay);
    const hasHalfWidthWarn = /[,!?]/.test(combinedEssay);
    const punctuationOk = hasFullWidthEnd && hasFullWidthPause && !hasHalfWidthWarn;
    const minTarget = prompt.targetCharRange?.[0] ?? (isFourStep ? 120 : 45);
    const maxTarget = prompt.targetCharRange?.[1] ?? (isFourStep ? 400 : 240);
    const lengthOk = totalChars >= minTarget;
    const formatChecks = (prompt.formatChecklist ?? []).map((fc) => {
      let passed = false;
      try {
        passed = new RegExp(fc.pattern, 'i').test(combinedEssay);
      } catch {
        passed = false;
      }
      return { ...fc, passed };
    });
    return {
      matchedVocab,
      punctuationOk,
      hasHalfWidthWarn,
      minTarget,
      maxTarget,
      lengthOk,
      formatChecks,
    };
  }, [combinedEssay, isFourStep, prompt.formatChecklist, prompt.targetCharRange, prompt.vocabBank, totalChars]);

  const handleSubmitEssay = () => {
    if (!allStepsReady || settledRef.current) return;
    settledRef.current = true;
    // Abort any active microphone recording so tracks don't leak into summary screen
    releaseMediaResources(true);
    audioService.stopSpeech();

    const rawTokensEarned = SHORT_ESSAY_REWARD_TOKENS;
    const tokensEarned = applyQuestRewardMultiplier(
      rawTokensEarned,
      policyMult,
      lockedPolicy?.maxTokensCap,
    );
    setFinalAwarded(tokensEarned);
    setDone(true);
    audioService.playChest();

    onComplete({
      promptId: prompt.id,
      title: prompt.title,
      tier: prompt.tier,
      essayText: combinedEssay,
      tokensEarned,
      rawTokensEarned,
      ...(voiceMemoId ? { voiceMemoId, voiceDurationSec } : {}),
      assisted: assistedRef.current || undefined,
      durationSec: getDurationSec(),
      zhuyinOn: showZhuyin,
    });
  };

  const handleWriteAnother = () => {
    releaseMediaResources(true);
    audioService.stopSpeech();
    setLockedPolicy(rewardPolicy);
    resetTelemetry();
    settledRef.current = false;
    setParagraphs(prompt.steps.map(() => ''));
    setActiveStepIdx(0);
    setVoiceMemoId(undefined);
    setVoiceDurationSec(undefined);
    setVoiceError(null);
    setDone(false);
    setFinalAwarded(0);
  };

  if (done) {
    return (
      <div className="mx-auto max-w-2xl" data-testid="short-essay-summary">
        <div className="qv-surface rounded-3xl p-6 sm:p-8 space-y-5 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] border border-[#6EE7B7] px-3.5 py-1 text-xs font-extrabold text-[#047857]">
            <Trophy className="h-4 w-4" />
            <span>{isFourStep ? '四段式應用短文' : '三段式小短文'}已完成並存進作品集！</span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <CollectibleArt
              id={equippedCollectibleId}
              size={80}
              shiny={isAvatarShiny}
              className="border-2 border-[#4A3426]"
            />
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
              {prompt.title.includes('《') ? prompt.title : `《${prompt.title}》`}
            </h1>
            <p className="text-xs sm:text-sm font-bold text-[#57534E]">
              共 {totalChars} 字 · 家長檢視室與孩子紀錄頁皆已同步收藏！
            </p>
          </div>

          <div className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FAF7F2] p-4 sm:p-5 text-left space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#92400E]">📖 你的完整短文作品</span>
              <button
                type="button"
                onClick={() => audioService.speak(combinedEssay, 'zh-TW')}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-1.5 text-xs font-extrabold text-[#1D4ED8]"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>朗讀我的作品</span>
              </button>
            </div>
            <div className="whitespace-pre-line font-display text-base font-bold text-[#1C1917] leading-relaxed">
              {combinedEssay}
            </div>
            {voiceMemoId && (
              <div className="pt-1">
                <VoiceMemoPlayerButton
                  key={voiceMemoId}
                  voiceMemoId={voiceMemoId}
                  durationSec={voiceDurationSec}
                />
              </div>
            )}
          </div>

          <div className="inline-flex items-center gap-2 rounded-2xl border-2 border-[#4A3426] bg-[#FEF3C7] px-5 py-2.5 font-display text-xl font-extrabold text-[#92400E] tabular-nums">
            <Coins className="h-5 w-5 text-[#D97706]" />
            <span>+{finalAwarded} 代幣！</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={handleWriteAnother}
              className="qv-btn min-h-[48px] rounded-2xl border-2 border-[#4A3426] bg-white px-4 py-2.5 font-display text-sm font-extrabold text-[#4A3426] inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="h-4 w-4" />
              <span>重寫一篇</span>
            </button>
            <button
              type="button"
              onClick={onGoToMarket}
              className="qv-btn min-h-[48px] rounded-2xl border-2 border-[#4A3426] bg-[#F59E0B] px-4 py-2.5 font-display text-sm font-extrabold text-[#1C1917] inline-flex items-center justify-center gap-1.5"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>去開盲盒</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="qv-btn min-h-[48px] rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2] px-4 py-2.5 font-display text-sm font-extrabold text-[#44403C]"
            >
              返回首頁
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="mx-auto max-w-3xl space-y-4"
      data-testid="short-essay-view"
      style={
        keyboard.keyboardInsetPx > 0
          ? { paddingBottom: `${keyboard.keyboardInsetPx + 16}px` }
          : undefined
      }
    >
      {/* Top HUD */}
      <div className="qv-surface rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              releaseMediaResources(true);
              audioService.stopSpeech();
              onExit();
            }}
            className="qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 py-1.5 text-sm font-bold text-[#57534E] hover:bg-[#F3EFE7]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>離開</span>
          </button>
          <GuidedModeToggle assisted={assisted} onToggle={toggleAssisted} lang="zh" />
          <button
            type="button"
            onClick={onToggleZhuyin}
            className={`qv-btn min-h-[44px] rounded-full border-2 px-3.5 py-1 text-xs font-extrabold transition-colors ${
              showZhuyin
                ? 'border-[#0D9488] bg-[#F0FDFA] text-[#0F766E]'
                : 'border-[#E5DFD3] bg-white text-[#57534E]'
            }`}
          >
            注音：{showZhuyin ? '開' : '關'}
          </button>
        </div>

        <span
          className="rounded-full px-3 py-1 text-xs font-extrabold text-white"
          style={{ backgroundColor: prompt.accentHex }}
        >
          {prompt.shortTag} · {prompt.genreTag}
        </span>
      </div>

      <RewardPolicyBanner policy={lockedPolicy} lang="zh" />

      {/* Header & Optional Voice Brainstorm */}
      <section className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3.5">
          <CollectibleArt
            id={prompt.emblemCollectibleId}
            size={60}
            className="border-2 border-[#4A3426] shrink-0"
          />
          <div className="space-y-1 flex-1 min-w-0">
            <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full bg-[#FFFBEB] border border-[#FCD34D] px-2.5 py-0.5 text-xs font-extrabold text-[#B45309]">
              <PenLine className="h-3.5 w-3.5" />
              <span>
                {prompt.practicalFormat === 'letter'
                  ? '✉️ 台灣應用文 · 書信五要素工作坊'
                  : prompt.practicalFormat === 'note'
                    ? '🗒️ 台灣應用文 · 便條寫作工作坊'
                    : prompt.practicalFormat === 'book-report'
                      ? '📚 台灣高年級 · 四段讀書心得工作坊'
                      : prompt.practicalFormat === 'speech'
                        ? '🎤 台灣高年級 · 四段演講稿工作坊'
                        : isFourStep
                          ? '📝 四段式起承轉合／應用文工作坊'
                          : '📝 三段式小短文工作坊'}
              </span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
              {prompt.title}
            </h1>
            <p className="text-xs sm:text-sm font-bold text-[#57534E] leading-relaxed">
              {prompt.scenarioPrompt}
            </p>
          </div>
        </div>

        {/* Step 1: Optional Voice Speak-First Warmup */}
        <div className="rounded-2xl border-2 border-[#DDD6FE] bg-[#F5F3FF] p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs sm:text-sm font-extrabold text-[#5B21B6]">
              🎤 第 1 步（選填）：先說說看再寫，靈感秒出現！
            </div>
            {canRecordVoice && (
              <button
                type="button"
                data-testid="essay-voice-record-btn"
                onClick={isRecording ? handleStopVoice : handleStartVoice}
                className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3.5 py-1.5 text-xs font-extrabold ${
                  isRecording
                    ? 'border-[#BE123C] bg-[#E11D48] text-white'
                    : 'border-[#5B21B6] bg-white text-[#5B21B6]'
                }`}
              >
                {isRecording ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" />
                    <span>停止錄音 ({recordingSec}s / 60s)</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5" />
                    <span>{voiceMemoId ? '重新錄一段想法' : '錄下口述靈感'}</span>
                  </>
                )}
              </button>
            )}
          </div>
          <p className="text-xs font-bold text-[#6D28D9]">{prompt.voiceWarmupHint}</p>
          {voiceError && <p className="text-xs font-bold text-[#BE123C]">{voiceError}</p>}
          {voiceMemoId && (
            <VoiceMemoPlayerButton
              key={voiceMemoId}
              voiceMemoId={voiceMemoId}
              durationSec={voiceDurationSec}
            />
          )}
        </div>

        {/* Vocab Bank */}
        <div className="space-y-2">
          <div className="text-xs font-extrabold text-[#57534E]">
            ✨ 好詞百寶箱（點選即可發音並加入目前正在寫的段落 · 已用 {essayAutoChecks.matchedVocab.length}/{prompt.vocabBank.length}）：
          </div>
          <div className="flex flex-wrap gap-2">
            {prompt.vocabBank.map((v) => {
              const used = essayAutoChecks.matchedVocab.includes(v.word);
              return (
                <button
                  key={v.word}
                  type="button"
                  data-testid={`essay-vocab-${v.word}`}
                  title={v.hint}
                  onClick={() => insertVocab(v.word)}
                  className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-sm font-extrabold ${
                    used
                      ? 'border-[#10B981] bg-[#ECFDF5] text-[#047857]'
                      : 'border-[#E5DFD3] bg-[#FAF7F2] hover:border-[#D97706] hover:bg-[#FFFBEB] text-[#4A3426]'
                  }`}
                >
                  {used && <span className="text-xs">✓</span>}
                  <RubyWord word={v.word} zhuyin={v.zhuyin} showZhuyin={showZhuyin} />
                  <span className="text-[11px] font-semibold text-[#78716C]">· {v.hint}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Step 2: 3-Card or 4-Card Scaffold */}
      <div className="space-y-3.5">
        {prompt.steps.map((step, stepIdx) => {
          const st = stepStyles[stepIdx % stepStyles.length];
          const val = paragraphs[stepIdx] ?? '';
          const len = val.trim().length;
          const ok = len >= step.minChars;
          return (
            <div
              key={step.label}
              className="qv-surface rounded-3xl p-4 sm:p-5 space-y-3 border-2"
              style={{ borderColor: activeStepIdx === stepIdx ? st.badge : st.border, backgroundColor: '#FFFFFF' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2">
                  <span
                    className="rounded-full px-2.5 py-0.5 text-xs font-extrabold text-white"
                    style={{ backgroundColor: st.badge }}
                  >
                    {st.label}
                  </span>
                  <span className="font-display text-sm sm:text-base font-extrabold text-[#1C1917]">
                    {step.label}
                  </span>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${
                    ok ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-[#F3EFE7] text-[#57534E]'
                  }`}
                >
                  {ok ? `✅ 已達標 (${len} 字)` : `${len} / 建議至少 ${step.minChars} 字`}
                </span>
              </div>

              <p className="text-xs sm:text-sm font-bold text-[#57534E]">{step.prompt}</p>

              {/* Starter Chips */}
              <div className="flex flex-wrap gap-1.5">
                {step.starterChips.map((chip, ci) => (
                  <button
                    key={chip}
                    type="button"
                    data-testid={`essay-chip-${stepIdx}-${ci}`}
                    onClick={() => insertChip(stepIdx, chip)}
                    className="qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#E5DFD3] px-3 py-1.5 text-xs font-extrabold text-[#4A3426] hover:border-[#4A3426]"
                    style={{ backgroundColor: st.bg }}
                  >
                    <Sparkles className="h-3 w-3 shrink-0" />
                    <span>+ {chip}</span>
                  </button>
                ))}
              </div>

              <textarea
                data-testid={`essay-step-input-${stepIdx}`}
                value={val}
                onFocus={() => setActiveStepIdx(stepIdx)}
                onChange={(e) => updateParagraph(stepIdx, e.target.value)}
                rows={3}
                placeholder={`在這裡寫下「${step.label}」……也可以先點上方起手式卡片！`}
                className="w-full rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2] px-3.5 py-2.5 text-base font-bold text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#4A3426] focus:bg-white focus:outline-none"
              />
            </div>
          );
        })}
      </div>

      {/* Live Automatic Writing Checks Panel */}
      <section
        data-testid="essay-auto-checks"
        className="qv-surface rounded-3xl border-2 border-[#E5DFD3] bg-[#FFFDF9] p-4 sm:p-5 space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm sm:text-base font-extrabold text-[#4A3426]">
            🔍 寫作小幫手自動體檢（即時更新）
          </h2>
          <span className="rounded-full bg-[#FAF6EE] border border-[#E5DFD3] px-2.5 py-0.5 text-xs font-extrabold text-[#6B5B4D] tabular-nums">
            目標字數：{essayAutoChecks.minTarget}–{essayAutoChecks.maxTarget} 字（目前 {totalChars} 字）
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-bold">
          <div
            className={`rounded-xl border px-3 py-2 ${
              essayAutoChecks.matchedVocab.length > 0
                ? 'border-[#6EE7B7] bg-[#ECFDF5] text-[#047857]'
                : 'border-[#E5DFD3] bg-white text-[#6B5B4D]'
            }`}
          >
            {essayAutoChecks.matchedVocab.length > 0
              ? `✅ 已運用目標詞彙（${essayAutoChecks.matchedVocab.length}/${prompt.vocabBank.length}）：${essayAutoChecks.matchedVocab.join('、')}`
              : '⬜ 試著從上方百寶箱選用 1–2 個目標好詞！'}
          </div>
          <div
            className={`rounded-xl border px-3 py-2 ${
              essayAutoChecks.punctuationOk
                ? 'border-[#6EE7B7] bg-[#ECFDF5] text-[#047857]'
                : 'border-[#E5DFD3] bg-white text-[#6B5B4D]'
            }`}
          >
            {essayAutoChecks.punctuationOk
              ? '✅ 正確使用台灣全形標點符號（，。！？）'
              : essayAutoChecks.hasHalfWidthWarn
                ? '⚠️ 偵測到半形標點（, ! ?），建議換成全形「，。！？」'
                : '⬜ 記得加上全形逗號「，」與結尾句號「。！？」。'}
          </div>
          <div
            className={`rounded-xl border px-3 py-2 ${
              essayAutoChecks.lengthOk
                ? 'border-[#6EE7B7] bg-[#ECFDF5] text-[#047857]'
                : 'border-[#E5DFD3] bg-white text-[#6B5B4D]'
            }`}
          >
            {essayAutoChecks.lengthOk
              ? `✅ 篇幅飽滿達標（${totalChars} 字 ≥ ${essayAutoChecks.minTarget} 字）`
              : `⬜ 建議再補充 ${Math.max(1, essayAutoChecks.minTarget - totalChars)} 字，讓段落更完整`}
          </div>
          {essayAutoChecks.formatChecks.map((fc) => (
            <div
              key={fc.id}
              title={fc.hint}
              className={`rounded-xl border px-3 py-2 ${
                fc.passed
                  ? 'border-[#6EE7B7] bg-[#ECFDF5] text-[#047857]'
                  : 'border-[#E5DFD3] bg-white text-[#6B5B4D]'
              }`}
            >
              {fc.passed ? `✅ ${fc.label}` : `⬜ ${fc.label}`}
            </div>
          ))}
        </div>
      </section>

      {/* Step 3: Combined Essay Preview & Save */}
      <section className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-1.5 font-display text-base sm:text-lg font-extrabold text-[#1C1917]">
            <BookOpen className="h-5 w-5 text-[#D97706]" />
            <span>✨ 第 3 步：成篇預覽（目前共 {totalChars} 字）</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {combinedEssay && (
              <button
                type="button"
                onClick={() => audioService.speak(combinedEssay, 'zh-TW')}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-1.5 text-xs font-extrabold text-[#1D4ED8]"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>朗讀聽聽看</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowSample((v) => !v)}
              className="qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#E5DFD3] bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-extrabold text-[#57534E]"
            >
              <span>{showSample ? '收合參考範文' : '偷看參考範文'}</span>
            </button>
          </div>
        </div>

        {showSample && (
          <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-xs sm:text-sm font-bold text-[#78350F] leading-relaxed whitespace-pre-line">
            🌟 參考範例：{prompt.samplePreview}
          </div>
        )}

        {combinedEssay ? (
          <div className="rounded-2xl border-2 border-[#E7E2D8] bg-[#FAF7F2] p-4 whitespace-pre-line font-display text-base font-bold text-[#1C1917] leading-relaxed">
            {combinedEssay}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-[#D6D3D1] bg-[#FAF7F2] p-4 text-xs sm:text-sm font-semibold text-[#78716C] text-center">
            填寫上方 {stepCount} 張段落卡片後，這裡會自動組合成你的完整短文！
          </p>
        )}

        <button
          type="button"
          data-testid="essay-submit-btn"
          disabled={!allStepsReady}
          onClick={handleSubmitEssay}
          className="qv-arcade-btn w-full min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#059669] px-6 py-3 font-display text-base sm:text-lg font-extrabold text-white disabled:opacity-45"
          style={{ borderBottomColor: '#065F46' }}
        >
          <CheckCircle2 className="h-5 w-5" />
          <span>
            {allStepsReady
              ? `完成短文並存進作品集！（+${applyQuestRewardMultiplier(SHORT_ESSAY_REWARD_TOKENS, policyMult, lockedPolicy?.maxTokensCap)} 代幣）`
              : isFourStep
                ? '完成起、承、轉、合四張卡片的建議字數就能收藏領獎！'
                : '完成起、承轉、合三張卡片的建議字數就能收藏領獎！'}
          </span>
        </button>
      </section>
    </div>
  );
};
