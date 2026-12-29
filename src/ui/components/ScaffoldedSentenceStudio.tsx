import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Blocks,
  Check,
  Mic,
  PenLine,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { audioService } from '../../core/audio';
import {
  isVoiceRecordingSupported,
  pickSupportedAudioMimeType,
  saveVoiceMemo,
} from '../../core/voiceMemoStore';
import { useSafeTimers } from '../hooks/useSafeTimers';
import { RubyWord } from './RubyWord';

export interface StudioWordGlossaryItem {
  word: string;
  zhuyin?: string;
  plainBridge: string;
  englishBridge?: string;
}

export interface StudioEvalCheck {
  id: string;
  label: string;
  passed: boolean;
}

export interface StudioWritingEval {
  matchedWords: string[];
  checks: StudioEvalCheck[];
  passedCount: number;
  allPassed: boolean;
  canUnlockChest: boolean;
  encouragement: string;
}

export interface StudioSubmitPayload {
  mode: 'blocks' | 'voice' | 'type';
  sentence: string;
  matchedWords: string[];
  bonusTokens: number;
  voiceMemoId?: string;
  voiceDurationSec?: number;
}

interface ScaffoldedSentenceStudioProps {
  lang: 'en' | 'zh';
  scenario: string;
  wordGlossary: StudioWordGlossaryItem[];
  starterChips: string[];
  showZhuyin?: boolean;
  multiplier: number;
  policyMult: number;
  displayedBaseTokens: number;
  sentence: string;
  onChangeSentence: (next: string) => void;
  writingEval: StudioWritingEval;
  textareaTestId: string;
  encouragementTestId: string;
  skipTestId: string;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  onFocusTextarea: (el: HTMLTextAreaElement) => void;
  onBlurTextarea: () => void;
  onSubmitStudio: (payload: StudioSubmitPayload) => void;
  onSkipComplete: () => void;
}

const EN_OPENERS = [
  'After school, my friend and I',
  'During recess, our class',
  'On Saturday morning, my family',
];
const EN_ENDINGS = [
  'because it felt like a real adventure!',
  'and everyone smiled with excitement.',
  'while our cute pet watched closely.',
];

const ZH_OPENERS = [
  '今天放學的時候，我和好朋友一起',
  '週末出門玩的時候，我們全家都',
  '上課討論的時候，我覺得這個故事',
];
const ZH_ENDINGS = [
  '，大家都開心地笑了起來！',
  '，讓我學到了很棒的新知識。',
  '，真是讓人難忘的一天！',
];

type StudioTab = 'blocks' | 'voice' | 'type';

export const ScaffoldedSentenceStudio: React.FC<ScaffoldedSentenceStudioProps> = ({
  lang,
  scenario,
  wordGlossary,
  starterChips,
  showZhuyin = true,
  multiplier,
  policyMult,
  displayedBaseTokens,
  sentence,
  onChangeSentence,
  writingEval,
  textareaTestId,
  encouragementTestId,
  skipTestId,
  textareaRef,
  onFocusTextarea,
  onBlurTextarea,
  onSubmitStudio,
  onSkipComplete,
}) => {
  const isZh = lang === 'zh';
  const speechLang = isZh ? 'zh-TW' : 'en-US';
  const { scheduleInterval, cancelInterval } = useSafeTimers({ stopSpeechOnUnmount: true });

  // Default to zero-typing Story Blocks so kids with weak spelling feel instant success!
  const [activeTab, setActiveTab] = useState<StudioTab>('blocks');

  // ── Mode A: Tap-to-Build Story Blocks ──
  const openers = useMemo(() => {
    const cleanedStarters = starterChips
      .map((s) => s.trim())
      .filter((s) => s.length >= 2)
      .slice(0, 2);
    const pool = [...cleanedStarters, ...(isZh ? ZH_OPENERS : EN_OPENERS)];
    return Array.from(new Set(pool)).slice(0, 3);
  }, [isZh, starterChips]);

  const endings = isZh ? ZH_ENDINGS : EN_ENDINGS;
  const [pickedOpenerIdx, setPickedOpenerIdx] = useState<number | null>(null);
  const [pickedWordIdx, setPickedWordIdx] = useState<number | null>(0);
  const [pickedEndingIdx, setPickedEndingIdx] = useState<number | null>(null);

  const selectedBlockWord = wordGlossary[pickedWordIdx ?? 0] ?? wordGlossary[0];
  const assembledSentence = useMemo(() => {
    if (pickedOpenerIdx === null || pickedEndingIdx === null || !selectedBlockWord) return '';
    const open = openers[pickedOpenerIdx] ?? '';
    const end = endings[pickedEndingIdx] ?? '';
    if (isZh) {
      return `${open}「${selectedBlockWord.word}」${end}`;
    }
    return `${open} noticed the word "${selectedBlockWord.word}" ${end}`;
  }, [endings, isZh, openers, pickedEndingIdx, pickedOpenerIdx, selectedBlockWord]);

  // ── Mode B: Voice-First Spoken Sentence ──
  const micSupported = useMemo(() => isVoiceRecordingSupported(), []);
  const [voiceTargetIdx, setVoiceTargetIdx] = useState(0);
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [savingVoice, setSavingVoice] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerIdRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const previewUrlRef = useRef<string | null>(null);
  const mountedRef = useRef(true);
  const recordingLockRef = useRef(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      recordingLockRef.current = false;
      submittingRef.current = false;
      if (timerIdRef.current !== null) cancelInterval(timerIdRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore
        }
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (previewUrlRef.current) {
        try {
          URL.revokeObjectURL(previewUrlRef.current);
        } catch {
          // Ignore
        }
      }
    };
  }, [cancelInterval]);

  const stopTracks = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const handleStopVoice = () => {
    if (timerIdRef.current !== null) {
      cancelInterval(timerIdRef.current);
      timerIdRef.current = null;
    }
    const mr = mediaRecorderRef.current;
    if (mr && mr.state !== 'inactive') {
      try {
        mr.stop();
      } catch {
        stopTracks();
        recordingLockRef.current = false;
        setRecording(false);
      }
    } else {
      stopTracks();
      recordingLockRef.current = false;
      setRecording(false);
    }
  };

  const handleStartVoice = async () => {
    if (recording || recordingLockRef.current) return;
    recordingLockRef.current = true;
    setVoiceError(null);
    if (!micSupported) {
      recordingLockRef.current = false;
      setVoiceError(
        isZh
          ? '目前瀏覽器不支援麥克風錄音，推薦改用左邊「創意句子積木」一樣拿寶箱！'
          : 'Microphone is unavailable here — try Story Blocks to claim your bonus!',
      );
      return;
    }
    try {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
      setAudioBlob(null);
      setAudioUrl(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        recordingLockRef.current = false;
        return;
      }
      streamRef.current = stream;
      chunksRef.current = [];
      const mimeType = pickSupportedAudioMimeType();
      const mr = mimeType
        ? new window.MediaRecorder(stream, { mimeType })
        : new window.MediaRecorder(stream);
      mediaRecorderRef.current = mr;

      mr.ondataavailable = (ev: BlobEvent) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        stopTracks();
        recordingLockRef.current = false;
        if (!mountedRef.current) return;
        setRecording(false);
        const blob = mr.mimeType
          ? new Blob(chunksRef.current, { type: mr.mimeType })
          : new Blob(chunksRef.current);
        chunksRef.current = [];
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          previewUrlRef.current = url;
          setAudioBlob(blob);
          setAudioUrl(url);
        }
      };

      mr.start();
      setRecording(true);
      elapsedRef.current = 0;
      setElapsedSec(0);
      if (timerIdRef.current !== null) {
        cancelInterval(timerIdRef.current);
        timerIdRef.current = null;
      }
      timerIdRef.current = scheduleInterval(() => {
        const next = elapsedRef.current + 1;
        elapsedRef.current = next;
        setElapsedSec(next);
        if (next >= 20) handleStopVoice();
      }, 1000);
    } catch {
      stopTracks();
      recordingLockRef.current = false;
      if (mountedRef.current) {
        setRecording(false);
        setVoiceError(
          isZh
            ? '無法開啟麥克風權限，推薦先用「創意句子積木」輕鬆完成！'
            : 'Could not access microphone — try Story Blocks instead!',
        );
      }
    }
  };

  const handleSubmitVoice = async () => {
    if (!audioBlob || savingVoice || recording || submittingRef.current) return;
    const target = wordGlossary[voiceTargetIdx] ?? wordGlossary[0];
    if (!target) return;
    submittingRef.current = true;
    setSavingVoice(true);
    setVoiceError(null);
    try {
      const memoId = `vm-sent-${lang}-${Date.now().toString(36)}`;
      const sec = Math.max(2, elapsedRef.current);
      const ok = await saveVoiceMemo(memoId, audioBlob, sec);
      if (!mountedRef.current) return;
      if (!ok) {
        setVoiceError(
          isZh
            ? '語音儲存失敗（可能處於無痕模式），請改點「創意句子積木」領獎勵！'
            : 'Could not save voice clip here — switch to Story Blocks to claim your reward!',
        );
        return;
      }
      onSubmitStudio({
        mode: 'voice',
        sentence: isZh
          ? `🎙️ [口說造句 ${sec}秒] 目標詞：${target.word}`
          : `🎙️ [Spoken Sentence ${sec}s] Word: ${target.word}`,
        matchedWords: [target.word],
        bonusTokens: Math.round(20 * multiplier),
        voiceMemoId: memoId,
        voiceDurationSec: sec,
      });
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) setSavingVoice(false);
    }
  };

  // ── Mode C: Forgiving Free Typing Bonus ──
  const blocksBonus = Math.round(15 * multiplier);
  const voiceBonus = Math.round(20 * multiplier);
  const typeFullBonus = Math.round(25 * multiplier);
  const typePartialBonus =
    writingEval.allPassed
      ? typeFullBonus
      : writingEval.passedCount >= 2
        ? Math.round(writingEval.passedCount * 5 * multiplier)
        : 0;

  const insertWordDirect = (word: string) => {
    audioService.speak(word, speechLang);
    const trimmed = sentence.trimEnd();
    if (isZh) {
      onChangeSentence(trimmed.length === 0 ? word : `${trimmed}${word}`);
    } else {
      onChangeSentence(trimmed.length === 0 ? `${word} ` : `${trimmed} ${word} `);
    }
    textareaRef.current?.focus();
  };

  return (
    <div className="space-y-4">
      <p className="text-xs sm:text-sm font-bold text-[#1E3A8A]">{scenario}</p>

      {/* 3-Step Progressive Mode Selector */}
      <div
        role="tablist"
        aria-label={isZh ? '造句方式選擇' : 'Sentence Builder Mode'}
        className="grid grid-cols-3 gap-2"
      >
        {(
          [
            {
              id: 'blocks' as const,
              icon: Blocks,
              label: isZh ? '句子積木' : 'Story Blocks',
              sub: `+${blocksBonus} · ${isZh ? '免打字' : 'Tap Only'}`,
            },
            {
              id: 'voice' as const,
              icon: Mic,
              label: isZh ? '口說造句' : 'Say It Aloud',
              sub: `+${voiceBonus} · ${isZh ? '用說的' : 'Voice'}`,
            },
            {
              id: 'type' as const,
              icon: PenLine,
              label: isZh ? '自由打字' : 'Type Bonus',
              sub: `+${typeFullBonus} · ${isZh ? '挑戰' : 'Pro'}`,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`studio-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`qv-btn min-h-[54px] flex flex-col items-center justify-center gap-0.5 rounded-2xl border-2 px-2 py-2 text-center transition-colors ${
                active
                  ? 'border-[#4A3426] bg-[#FEF3C7] text-[#4A3426]'
                  : 'border-[#E7E2D8] bg-white text-[#57534E] hover:border-[#4A3426]'
              }`}
            >
              <div className="flex items-center gap-1 text-xs sm:text-sm font-extrabold">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
              </div>
              <span className="text-xs font-bold opacity-80">{tab.sub}</span>
            </button>
          );
        })}
      </div>

      {/* MODE A: TAP-TO-BUILD STORY BLOCKS (DEFAULT — ZERO TYPING ANXIETY) */}
      {activeTab === 'blocks' && (
        <div data-testid="studio-panel-blocks" className="space-y-3.5">
          {/* Slot 1: Opener */}
          <div className="space-y-1.5">
            <div className="text-xs font-extrabold text-[#57534E]">
              {isZh ? '1️⃣ 選一個故事開頭：' : '1️⃣ Pick a story starter:'}
            </div>
            <div className="flex flex-wrap gap-2">
              {openers.map((op, idx) => {
                const picked = pickedOpenerIdx === idx;
                return (
                  <button
                    key={op}
                    type="button"
                    data-testid={`studio-block-opener-${idx}`}
                    onClick={() => {
                      setPickedOpenerIdx(idx);
                      audioService.speak(op, speechLang);
                    }}
                    className={`qv-btn min-h-[48px] rounded-2xl border-2 px-3.5 py-2 text-left text-sm font-extrabold ${
                      picked
                        ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'border-[#E5DFD3] bg-white text-[#4A3426]'
                    }`}
                  >
                    {op}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Slot 2: Target Word */}
          <div className="space-y-1.5">
            <div className="text-xs font-extrabold text-[#57534E]">
              {isZh ? '2️⃣ 選一個今天學的目標詞（點選聽發音）：' : '2️⃣ Pick a target word (tap to hear):'}
            </div>
            <div className="flex flex-wrap gap-2">
              {wordGlossary.map((item, idx) => {
                const picked = (pickedWordIdx ?? 0) === idx;
                return (
                  <button
                    key={item.word}
                    type="button"
                    data-testid={`studio-block-word-${idx}`}
                    onClick={() => {
                      setPickedWordIdx(idx);
                      audioService.speak(item.word, speechLang);
                    }}
                    className={`qv-btn inline-flex min-h-[48px] items-center gap-1.5 rounded-2xl border-2 px-3.5 py-2 text-sm font-extrabold ${
                      picked
                        ? 'border-[#059669] bg-[#ECFDF5] text-[#047857]'
                        : 'border-[#E5DFD3] bg-white text-[#4A3426]'
                    }`}
                  >
                    <Volume2 className="h-4 w-4 opacity-75" />
                    {isZh ? (
                      <RubyWord word={item.word} zhuyin={item.zhuyin} showZhuyin={showZhuyin} />
                    ) : (
                      <span>{item.word}</span>
                    )}
                  </button>
                );
              })}
            </div>
            {selectedBlockWord && (
              <p className="text-xs font-semibold text-[#57534E]">
                💡 {selectedBlockWord.word} = {selectedBlockWord.plainBridge}
                {selectedBlockWord.englishBridge ? ` (${selectedBlockWord.englishBridge})` : ''}
              </p>
            )}
          </div>

          {/* Slot 3: Fun Ending */}
          <div className="space-y-1.5">
            <div className="text-xs font-extrabold text-[#57534E]">
              {isZh ? '3️⃣ 選一個有趣結尾：' : '3️⃣ Pick a fun ending:'}
            </div>
            <div className="flex flex-wrap gap-2">
              {endings.map((end, idx) => {
                const picked = pickedEndingIdx === idx;
                return (
                  <button
                    key={end}
                    type="button"
                    data-testid={`studio-block-ending-${idx}`}
                    onClick={() => {
                      setPickedEndingIdx(idx);
                      audioService.speak(end, speechLang);
                    }}
                    className={`qv-btn min-h-[48px] rounded-2xl border-2 px-3.5 py-2 text-left text-sm font-extrabold ${
                      picked
                        ? 'border-[#7C3AED] bg-[#F5F3FF] text-[#6D28D9]'
                        : 'border-[#E5DFD3] bg-white text-[#4A3426]'
                    }`}
                  >
                    {end}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Sentence Preview + Hear Aloud */}
          <div className="rounded-2xl border-2 border-dashed border-[#D97706] bg-[#FFFBEB] p-3.5 flex items-center justify-between gap-3">
            <p className="text-sm sm:text-base font-extrabold text-[#4A3426] leading-relaxed">
              {assembledSentence ||
                (isZh
                  ? '點選上面 1️⃣ + 2️⃣ + 3️⃣ 三塊積木，立刻拼出你的句子！'
                  : 'Tap 1️⃣ + 2️⃣ + 3️⃣ blocks above to build your sentence!')}
            </p>
            {assembledSentence && (
              <button
                type="button"
                aria-label={isZh ? '朗讀拼好的句子' : 'Read built sentence aloud'}
                onClick={() => audioService.speak(assembledSentence, speechLang)}
                className="qv-btn inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#BFDBFE] bg-white text-[#2563EB]"
              >
                <Volume2 className="h-5 w-5" />
              </button>
            )}
          </div>

          <button
            type="button"
            data-testid="studio-blocks-submit"
            disabled={!assembledSentence}
            onClick={() => {
              if (!assembledSentence || !selectedBlockWord) return;
              onSubmitStudio({
                mode: 'blocks',
                sentence: assembledSentence,
                matchedWords: [selectedBlockWord.word],
                bonusTokens: blocksBonus,
              });
            }}
            className={`qv-arcade-btn inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border-2 px-5 py-3 font-display text-base sm:text-lg font-extrabold tabular-nums ${
              assembledSentence
                ? 'border-[#4A3426] bg-[#F59E0B] text-[#4A3426]'
                : 'border-[#D8D0C1] bg-[#F3EFE7] text-[#A8A29E] cursor-not-allowed'
            }`}
            style={assembledSentence ? { borderBottomColor: '#B45309' } : undefined}
          >
            <Sparkles className="h-5 w-5" />
            <span>
              {assembledSentence
                ? isZh
                  ? `拼好了！領取 +${blocksBonus} 加分並完成關卡！`
                  : `Claim +${blocksBonus} Bonus & Finish!`
                : isZh
                  ? '請先點選開頭與結尾積木'
                  : 'Tap a starter & ending block above'}
            </span>
          </button>
        </div>
      )}

      {/* MODE B: VOICE-FIRST SPOKEN SENTENCE */}
      {activeTab === 'voice' && (
        <div data-testid="studio-panel-voice" className="space-y-3.5">
          <p className="text-xs sm:text-sm font-bold text-[#57534E]">
            {isZh
              ? '🎙️ 不用打字！挑一個詞，直接大聲造一個句子錄給爸媽聽（至少講 2 秒）！'
              : '🎙️ No typing needed! Pick a word and say a full sentence out loud (2+ seconds)!'}
          </p>

          <div className="flex flex-wrap gap-2">
            {wordGlossary.map((item, idx) => (
              <button
                key={item.word}
                type="button"
                onClick={() => {
                  setVoiceTargetIdx(idx);
                  audioService.speak(item.word, speechLang);
                }}
                className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-sm font-extrabold ${
                  voiceTargetIdx === idx
                    ? 'border-[#059669] bg-[#ECFDF5] text-[#047857]'
                    : 'border-[#E7E2D8] bg-white text-[#4A3426]'
                }`}
              >
                <Volume2 className="h-4 w-4 opacity-70" />
                {isZh ? (
                  <RubyWord word={item.word} zhuyin={item.zhuyin} showZhuyin={showZhuyin} />
                ) : (
                  <span>{item.word}</span>
                )}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2] p-4 text-center space-y-3">
            {!recording ? (
              <button
                type="button"
                data-testid="studio-voice-record-btn"
                onClick={() => void handleStartVoice()}
                className="qv-arcade-btn inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 border-[#4A3426] bg-[#EF4444] px-6 py-3 font-display text-base font-extrabold text-white"
                style={{ borderBottomColor: '#991B1B' }}
              >
                <Mic className="h-5 w-5" />
                <span>
                  {audioBlob
                    ? isZh
                      ? '重新錄一句'
                      : 'Record Again'
                    : isZh
                      ? '開始口說造句'
                      : 'Start Speaking'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="studio-voice-stop-btn"
                onClick={handleStopVoice}
                className="qv-arcade-btn inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 border-[#4A3426] bg-[#4A3426] px-6 py-3 font-display text-base font-extrabold text-white tabular-nums"
              >
                <Square className="h-4 w-4 fill-current" />
                <span>
                  {isZh ? `停止錄音（${elapsedSec} 秒）` : `Stop Recording (${elapsedSec}s)`}
                </span>
              </button>
            )}

            {audioUrl && !recording && (
              <div className="pt-1 space-y-1.5">
                <audio controls src={audioUrl} className="mx-auto w-full max-w-sm" />
                <p className="text-xs font-bold text-[#047857]">
                  {isZh
                    ? `已錄下 ${elapsedSec} 秒口說造句！`
                    : `Recorded ${elapsedSec}s spoken sentence!`}
                </p>
              </div>
            )}

            {voiceError && <p className="text-xs font-extrabold text-[#DC2626]">{voiceError}</p>}
          </div>

          <button
            type="button"
            data-testid="studio-voice-submit"
            disabled={!audioBlob || recording || savingVoice || elapsedSec < 2}
            onClick={() => void handleSubmitVoice()}
            className={`qv-arcade-btn inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border-2 px-5 py-3 font-display text-base sm:text-lg font-extrabold tabular-nums ${
              audioBlob && !recording && elapsedSec >= 2
                ? 'border-[#4A3426] bg-[#10B981] text-white'
                : 'border-[#D8D0C1] bg-[#F3EFE7] text-[#A8A29E] cursor-not-allowed'
            }`}
            style={
              audioBlob && !recording && elapsedSec >= 2
                ? { borderBottomColor: '#047857' }
                : undefined
            }
          >
            <Sparkles className="h-5 w-5" />
            <span>
              {isZh
                ? `送出口說造句 · 領取 +${voiceBonus} 加分！`
                : `Submit Voice Sentence · +${voiceBonus} Bonus!`}
            </span>
          </button>
        </div>
      )}

      {/* MODE C: FORGIVING FREE TYPING BONUS (PROGRESS STARS PINNED ABOVE TEXTAREA!) */}
      {activeTab === 'type' && (
        <div data-testid="studio-panel-type" className="space-y-3">
          {/* Direct-Insert Word Pills (1 tap = hear + insert directly!) */}
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-[#57534E]">
              {isZh
                ? '點一下詞語就能直接放進句子裡（免手打字）：'
                : 'Tap any word to insert it directly into your sentence:'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {wordGlossary.map((item) => {
                const used = writingEval.matchedWords.includes(item.word);
                return (
                  <button
                    key={item.word}
                    type="button"
                    onClick={() => insertWordDirect(item.word)}
                    className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-2 px-3 py-1 text-xs sm:text-sm font-extrabold ${
                      used
                        ? 'border-[#059669] bg-[#ECFDF5] text-[#047857]'
                        : 'border-[#E7E2D8] bg-white text-[#4A3426]'
                    }`}
                  >
                    {used ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 opacity-70" />
                    )}
                    {isZh ? (
                      <RubyWord word={item.word} zhuyin={item.zhuyin} showZhuyin={showZhuyin} />
                    ) : (
                      <span>+ {item.word}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pinned 4-Star Progress Row ABOVE textarea so iPad keyboard NEVER covers it! */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7E2D8] bg-[#FAF7F2] px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {writingEval.checks.map((c) => (
                <span
                  key={c.id}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                    c.passed
                      ? 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]'
                      : 'bg-white text-[#78716C] border border-[#E7E2D8]'
                  }`}
                >
                  {c.passed ? '⭐' : '○'} {c.label}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                const punct = isZh ? '。' : '.';
                const trimmed = sentence.trimEnd();
                if (!trimmed.endsWith(punct) && !/[.!?。！？]$/.test(trimmed)) {
                  onChangeSentence(`${trimmed}${punct}`);
                }
              }}
              className="qv-btn min-h-[36px] rounded-lg border border-[#D8D0C1] bg-white px-2.5 text-xs font-extrabold text-[#2563EB]"
            >
              {isZh ? '+ 補句號「。」' : '+ Add Period "."'}
            </button>
          </div>

          {/* Textarea (guaranteed 16px text-base to prevent iOS Safari Auto-Zoom) */}
          <div className="relative">
            <textarea
              ref={textareaRef}
              data-testid={textareaTestId}
              rows={2}
              value={sentence}
              autoCapitalize="sentences"
              onFocus={(e) => onFocusTextarea(e.currentTarget)}
              onBlur={onBlurTextarea}
              onChange={(e) => onChangeSentence(e.target.value)}
              placeholder={
                isZh
                  ? '點上面的詞再補幾個字，達成 2 顆星就有鼓勵獎，4 顆星拿滿分！'
                  : 'Tap a word above & write a short sentence (2+ stars unlocks partial bonus, 4/4 = full bonus!)'
              }
              style={{ scrollMarginTop: '88px', scrollMarginBottom: '260px' }}
              className="w-full rounded-2xl border-2 border-[#D8D0C1] bg-white p-3.5 pr-12 text-base font-medium focus:border-[#2563EB] focus:outline-none"
            />
            {sentence.trim().length > 0 && (
              <button
                type="button"
                onClick={() => audioService.speak(sentence.trim(), speechLang)}
                aria-label={isZh ? '聽聽我寫的句子' : 'Hear my sentence aloud'}
                className="qv-btn absolute right-2 top-2 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB]"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            )}
          </div>

          <p
            data-testid={encouragementTestId}
            className={`rounded-xl px-3 py-1.5 text-xs font-extrabold ${
              writingEval.allPassed
                ? 'bg-[#ECFDF5] text-[#047857]'
                : 'bg-[#FFFBEB] text-[#92400E]'
            }`}
          >
            {writingEval.encouragement}
          </p>

          <button
            type="button"
            data-testid="studio-type-submit"
            disabled={typePartialBonus <= 0}
            onClick={() => {
              if (typePartialBonus <= 0) return;
              onSubmitStudio({
                mode: 'type',
                sentence: sentence.trim(),
                matchedWords: writingEval.matchedWords,
                bonusTokens: typePartialBonus,
              });
            }}
            className={`qv-arcade-btn inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border-2 px-5 py-3 font-display text-base sm:text-lg font-extrabold tabular-nums ${
              typePartialBonus > 0
                ? 'border-[#4A3426] bg-[#F59E0B] text-[#4A3426]'
                : 'border-[#D8D0C1] bg-[#F3EFE7] text-[#A8A29E] cursor-not-allowed'
            }`}
            style={typePartialBonus > 0 ? { borderBottomColor: '#B45309' } : undefined}
          >
            <Sparkles className="h-5 w-5" />
            <span>
              {writingEval.allPassed
                ? isZh
                  ? `4/4 滿分金筆！領取 +${typeFullBonus} 加分！`
                  : `4/4 Gold Pen! Claim +${typeFullBonus} Bonus!`
                : typePartialBonus > 0
                  ? isZh
                    ? `已亮 ${writingEval.passedCount}/4 顆星！領取 +${typePartialBonus} 鼓勵加分`
                    : `${writingEval.passedCount}/4 Stars! Claim +${typePartialBonus} Bonus`
                  : isZh
                    ? '達成 2 顆星即可領取鼓勵加分（4 顆星拿滿分）'
                    : 'Light up 2+ stars for a bonus (4/4 for full bonus)'}
            </span>
          </button>
        </div>
      )}

      {/* Always-available Skip & Finish Button */}
      <button
        type="button"
        data-testid={skipTestId}
        onClick={onSkipComplete}
        className="qv-btn inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#059669] bg-[#ECFDF5] px-5 py-2.5 font-display text-sm sm:text-base font-extrabold text-[#047857] hover:bg-[#D1FAE5] tabular-nums"
      >
        <span>
          {policyMult === 0
            ? isZh
              ? '先跳過加分，直接完成練習'
              : 'Skip Bonus & Finish Practice'
            : isZh
              ? `直接完成關卡（領取 +${displayedBaseTokens} 代幣）`
              : `Finish Quest Now (+${displayedBaseTokens} Tokens)`}
        </span>
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
};
