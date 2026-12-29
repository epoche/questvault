import React, { useEffect, useRef, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  Coins,
  Eye,
  Mic,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { audioService } from '../../core/audio';
import { DELAYED_RECALL_TOKENS } from '../../core/externalCourses';
import {
  isVoiceRecordingSupported,
  loadVoiceMemo,
  pickSupportedAudioMimeType,
  saveVoiceMemo,
} from '../../core/voiceMemoStore';
import type { DelayedReviewItem } from '../../core/types';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { useSafeTimers } from '../hooks/useSafeTimers';

const MAX_BLIND_RECALL_SEC = 45;

export interface DelayedRecallCompletePayload {
  reviewId: string;
  recallVoiceMemoId?: string;
  recallVoiceDurationSec?: number;
  recallNote?: string;
  flashcardScorePct?: number;
}

interface DelayedRecallModalProps {
  review: DelayedReviewItem;
  onClose: () => void;
  onCompleteRecall: (
    payload: DelayedRecallCompletePayload,
  ) => { awardedTokens: number; alreadyCompleted: boolean };
}

/**
 * Handles Tier-2 ('custom-flashcards') and Tier-3 ('blind-recall' 30s no-peek voice recall)
 * +3 day delayed verification checks when an external video lesson has no direct built-in quest.
 */
export const DelayedRecallModal: React.FC<DelayedRecallModalProps> = ({
  review,
  onClose,
  onCompleteRecall,
}) => {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerIdRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const previewUrlRef = useRef<string | null>(null);
  const day0UrlRef = useRef<string | null>(null);
  const recordingLockRef = useRef(false);
  const submittingRef = useRef(false);
  const completedRef = useRef(false);
  const gradedCardIdxRef = useRef<number>(-1);
  const mountedRef = useRef(true);

  const safeClose = () => {
    if (recordingLockRef.current || submittingRef.current) return;
    onClose();
  };

  const dialogRef = useDialogA11y<HTMLDivElement>({ open: true, onClose: safeClose });
  const { scheduleInterval, cancelInterval } = useSafeTimers({ stopSpeechOnUnmount: true });

  // Tier 2: Custom Flashcard state
  const cards = review.customFlashcards ?? [];
  const [cardIdx, setCardIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [knewCount, setKnewCount] = useState(0);

  // Tier 3: Blind Recall state
  const micSupported = isVoiceRecordingSupported();
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [recallNote, setRecallNote] = useState('');
  const [day0AudioUrl, setDay0AudioUrl] = useState<string | null>(null);
  const [showDay0Compare, setShowDay0Compare] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [doneResult, setDoneResult] = useState<{
    awardedTokens: number;
    scorePct?: number;
  } | null>(null);

  const stopMediaTracks = () => {
    if (timerIdRef.current !== null) {
      cancelInterval(timerIdRef.current);
      timerIdRef.current = null;
    }
    if (streamRef.current) {
      for (const t of streamRef.current.getTracks()) {
        try {
          t.stop();
        } catch {
          // ignore
        }
      }
      streamRef.current = null;
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      recordingLockRef.current = false;
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      stopMediaTracks();
      for (const ref of [previewUrlRef, day0UrlRef]) {
        if (ref.current) {
          try {
            URL.revokeObjectURL(ref.current);
          } catch {
            // ignore
          }
          ref.current = null;
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadDay0AudioIfAvailable = async () => {
    setShowDay0Compare(true);
    if (day0UrlRef.current || !review.day0VoiceMemoId) return;
    const loaded = await loadVoiceMemo(review.day0VoiceMemoId);
    if (loaded && mountedRef.current) {
      const url = URL.createObjectURL(loaded.blob);
      day0UrlRef.current = url;
      setDay0AudioUrl(url);
    }
  };

  const clearRecordedAudio = () => {
    if (previewUrlRef.current) {
      try {
        URL.revokeObjectURL(previewUrlRef.current);
      } catch {
        // ignore
      }
      previewUrlRef.current = null;
    }
    setAudioBlob(null);
    setAudioPreviewUrl(null);
    setElapsedSec(0);
    elapsedRef.current = 0;
  };

  const handleStopRecording = () => {
    if (timerIdRef.current !== null) {
      cancelInterval(timerIdRef.current);
      timerIdRef.current = null;
    }
    const mr = mediaRecorderRef.current;
    if (mr && mr.state !== 'inactive') {
      try {
        mr.stop();
      } catch {
        stopMediaTracks();
        recordingLockRef.current = false;
        setRecording(false);
      }
    } else {
      stopMediaTracks();
      recordingLockRef.current = false;
      setRecording(false);
    }
  };

  const handleStartRecording = async () => {
    if (recordingLockRef.current || recording || !micSupported) return;
    recordingLockRef.current = true;
    setMicError(null);
    clearRecordedAudio();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        for (const t of stream.getTracks()) t.stop();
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
        stopMediaTracks();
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
          setAudioPreviewUrl(url);
        }
      };

      mr.start();
      setRecording(true);
      elapsedRef.current = 0;
      setElapsedSec(0);
      timerIdRef.current = scheduleInterval(() => {
        const next = elapsedRef.current + 1;
        elapsedRef.current = next;
        setElapsedSec(next);
        if (next >= MAX_BLIND_RECALL_SEC) {
          handleStopRecording();
        }
      }, 1000);
    } catch {
      stopMediaTracks();
      recordingLockRef.current = false;
      setRecording(false);
      setMicError('無法使用麥克風，請直接用下方文字憑印象寫下 1～2 個重點！');
    }
  };

  const handleGradeFlashcard = (knew: boolean) => {
    if (completedRef.current || !revealed || gradedCardIdxRef.current === cardIdx) return;
    gradedCardIdxRef.current = cardIdx;
    const nextKnew = knew ? knewCount + 1 : knewCount;
    setKnewCount(nextKnew);
    if (knew) {
      audioService.playCorrect(nextKnew);
    } else {
      audioService.playNudge();
    }

    if (cardIdx + 1 >= cards.length) {
      completedRef.current = true;
      const pct = Math.round((nextKnew / Math.max(1, cards.length)) * 100);
      const res = onCompleteRecall({
        reviewId: review.id,
        flashcardScorePct: pct,
      });
      audioService.playChest();
      setDoneResult({ awardedTokens: res.awardedTokens, scorePct: pct });
    } else {
      setCardIdx(cardIdx + 1);
      setRevealed(false);
    }
  };

  const cleanedRecallChars = recallNote.trim().replace(/[\s\p{P}]/gu, '');
  const hasValidRecallNote =
    cleanedRecallChars.length >= 6 && new Set(Array.from(cleanedRecallChars)).size >= 4;
  const hasValidRecallAudio = Boolean(audioBlob) && elapsedSec >= 3;

  const handleSubmitBlindRecall = async () => {
    if (submittingRef.current || completedRef.current || recordingLockRef.current || recording) return;
    const hasInput = hasValidRecallAudio || hasValidRecallNote;
    if (!hasInput) return;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      let recallVoiceMemoId: string | undefined;
      let recallVoiceDurationSec: number | undefined;
      if (audioBlob) {
        const memoId = `vm-dr-${review.id}-${Date.now().toString(36)}`;
        const ok = await saveVoiceMemo(memoId, audioBlob, Math.max(1, elapsedRef.current));
        if (ok) {
          recallVoiceMemoId = memoId;
          recallVoiceDurationSec = Math.max(1, elapsedRef.current);
        } else if (!hasValidRecallNote) {
          if (mountedRef.current) {
            setMicError('本機語音儲存失敗（可能處於無痕模式或空間不足），請用下方文字寫下一句重點再送出！');
          }
          return;
        }
      }
      const res = onCompleteRecall({
        reviewId: review.id,
        ...(recallVoiceMemoId ? { recallVoiceMemoId, recallVoiceDurationSec } : {}),
        ...(recallNote.trim() ? { recallNote: recallNote.trim() } : {}),
      });
      completedRef.current = true;
      if (mountedRef.current) {
        audioService.playChest();
        setDoneResult({ awardedTokens: res.awardedTokens });
        void loadDay0AudioIfAvailable();
      }
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) setSubmitting(false);
    }
  };

  const isFlashcards = review.mode === 'custom-flashcards' && cards.length > 0;
  const activeCard = isFlashcards ? cards[cardIdx] : null;
  const canSubmitBlind = hasValidRecallAudio || hasValidRecallNote;
  const ttsLang = review.subjectId === 'english' ? 'en-US' : 'zh-TW';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4 backdrop-blur-xs"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !recording && !submitting) safeClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delayed-recall-title"
        data-testid="delayed-recall-modal"
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl border-2 border-[#1C1917] bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b-2 border-[#EDE9FE] bg-gradient-to-r from-[#F5F3FF] to-[#EEF2FF] px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Brain className="h-5 w-5 shrink-0 text-[#6D28D9]" />
            <div className="min-w-0">
              <h2
                id="delayed-recall-title"
                className="font-display text-base sm:text-lg font-extrabold text-[#1C1917] truncate"
              >
                {isFlashcards ? '3 天後專屬抽考卡' : '3 天後 30 秒盲考回想'}
              </h2>
              <p className="text-xs font-bold text-[#5B21B6] truncate">
                {review.sourceCourseTitle} · {review.sourceLessonTitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={safeClose}
            disabled={recording || submitting}
            aria-label="關閉延遲驗收視窗"
            className="qv-btn rounded-xl border border-[#DDD6FE] bg-white p-2 text-[#57534E] disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {doneResult ? (
            <div className="space-y-4 py-2 text-center" data-testid="delayed-recall-done">
              <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-3xl border-2 border-[#1C1917] bg-[#F5F3FF] text-[#6D28D9]">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-xl font-extrabold text-[#1C1917]">
                  3 天記憶鎖定成功！
                </h3>
                <p className="text-sm font-bold text-[#57534E]">
                  {doneResult.scorePct !== undefined
                    ? `自訂抽考卡答對率 ${doneResult.scorePct}%！`
                    : '靠自己憑印象回想出來，大腦記憶立刻加深 2 倍！'}
                  {doneResult.awardedTokens > 0
                    ? ` 獲得 +${doneResult.awardedTokens} 記憶鎖定代幣！`
                    : ''}
                </p>
              </div>

              {(day0AudioUrl || review.day0TeachBackNote) && (
                <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-3.5 text-left space-y-2">
                  <div className="text-xs font-extrabold text-[#1D4ED8]">
                    🎧 對照看看：3 天前剛看完影片時你說的內容
                  </div>
                  {day0AudioUrl && <audio controls src={day0AudioUrl} className="w-full h-9" />}
                  {review.day0TeachBackNote && (
                    <p className="text-xs font-bold text-[#1E3A8A] bg-white/80 rounded-xl px-3 py-2">
                      「{review.day0TeachBackNote}」
                    </p>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={safeClose}
                className="qv-arcade-btn inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#7C3AED] px-6 py-2.5 font-display text-sm font-extrabold text-white"
                style={{ borderBottomColor: '#4C1D95' }}
              >
                <Sparkles className="h-4 w-4" />
                <span>回到今日任務</span>
              </button>
            </div>
          ) : isFlashcards && activeCard ? (
            /* Tier 2: Custom Vocab / Q&A Flashcard Check */
            <div className="space-y-4" data-testid="delayed-flashcards-body">
              <div className="flex items-center justify-between text-xs font-extrabold text-[#57534E]">
                <span className="rounded-full bg-[#F5F3FF] border border-[#DDD6FE] px-3 py-1 text-[#6D28D9]">
                  第 {cardIdx + 1} / {cards.length} 題 · {activeCard.isVocab ? '生字詞認讀' : '重點快問快答'}
                </span>
                <span>記得：{knewCount} 題</span>
              </div>

              <div className="rounded-3xl border-2 border-[#1C1917] bg-[#FAF7F2] p-6 text-center space-y-4">
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
                  {activeCard.prompt}
                </div>
                <button
                  type="button"
                  onClick={() => audioService.speak(activeCard.prompt, ttsLang)}
                  className="qv-btn inline-flex items-center gap-1.5 rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#2563EB]"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>唸給我聽</span>
                </button>

                {revealed ? (
                  <div className="rounded-2xl border-2 border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-sm font-extrabold text-[#065F46]">
                    {activeCard.answer}
                  </div>
                ) : (
                  <div>
                    <button
                      type="button"
                      onClick={() => setRevealed(true)}
                      className="qv-arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-5 py-2 font-display text-sm font-extrabold text-white"
                      style={{ borderBottomColor: '#1E3A8A' }}
                    >
                      <Eye className="h-4 w-4" />
                      <span>我先在心裡講出來，翻面核對！</span>
                    </button>
                  </div>
                )}
              </div>

              {revealed && (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleGradeFlashcard(false)}
                    className="qv-arcade-btn min-h-[48px] rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-4 py-2.5 font-display text-sm font-extrabold text-[#1C1917]"
                    style={{ borderBottomColor: '#B45309' }}
                  >
                    🔁 差一點，再記一次
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGradeFlashcard(true)}
                    className="qv-arcade-btn min-h-[48px] rounded-2xl border-2 border-[#1C1917] bg-[#10B981] px-4 py-2.5 font-display text-sm font-extrabold text-white"
                    style={{ borderBottomColor: '#047857' }}
                  >
                    ✅ 我答對了！
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Tier 3: Universal 30s No-Peek Blind Recall Voice Check */
            <div className="space-y-4" data-testid="delayed-blind-recall-body">
              <div className="rounded-2xl border-2 border-[#C4B5FD] bg-[#F5F3FF] p-4 space-y-2">
                <div className="text-sm font-extrabold text-[#5B21B6]">
                  🚫 規則：不准重看影片、不准偷看筆記！
                </div>
                <p className="text-xs font-bold text-[#4C1D95] leading-relaxed">
                  憑你的大腦記憶，用 20～30 秒說出 3 天前看的《{review.sourceLessonTitle}》還記得哪 2 個重點或例子（中英文混搭都行）！送出後可以回放 3 天前的語音對照喔！
                </p>
              </div>

              {micSupported ? (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {!recording ? (
                      <button
                        type="button"
                        onClick={() => void handleStartRecording()}
                        data-testid="blind-recall-start-btn"
                        className="qv-arcade-btn inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#7C3AED] px-4 py-2 font-display text-sm font-extrabold text-white"
                        style={{ borderBottomColor: '#4C1D95' }}
                      >
                        <Mic className="h-4 w-4" />
                        <span>{audioBlob ? '重新錄一段盲考回想' : '開始 30 秒盲考錄音'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleStopRecording}
                        className="qv-arcade-btn inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#DC2626] px-4 py-2 font-display text-sm font-extrabold text-white animate-pulse"
                        style={{ borderBottomColor: '#7F1D1D' }}
                      >
                        <Square className="h-4 w-4 fill-white" />
                        <span>停止錄音 ({elapsedSec}s)</span>
                      </button>
                    )}

                    {audioBlob && !recording && (
                      <button
                        type="button"
                        onClick={clearRecordedAudio}
                        className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#E5DFD3] bg-white px-3 py-1.5 text-xs font-extrabold text-[#57534E]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>重錄</span>
                      </button>
                    )}
                  </div>

                  {audioPreviewUrl && !recording && (
                    <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-2.5 space-y-1">
                      <div className="text-xs font-extrabold text-[#047857]">
                        ✅ 已錄好 {elapsedSec} 秒盲考語音！
                      </div>
                      <audio controls src={audioPreviewUrl} className="w-full h-9" />
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs font-bold text-[#92400E]">
                  目前裝置不支援錄音，請直接憑印象在下方寫出你還記得的重點！
                </div>
              )}

              {micError && (
                <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-bold text-[#B91C1C]">
                  {micError}
                </div>
              )}

              <div>
                <label
                  htmlFor="blind-recall-note"
                  className="block text-xs font-extrabold text-[#57534E] mb-1"
                >
                  文字盲考回想（{audioBlob ? '選填' : '沒錄音時請填寫至少 4 個字'}）
                </label>
                <textarea
                  id="blind-recall-note"
                  rows={2}
                  value={recallNote}
                  onChange={(e) => setRecallNote(e.target.value)}
                  placeholder="憑印象寫下 1～2 個重點，不用完美！"
                  className="w-full rounded-xl border-2 border-[#E5DFD3] bg-white px-3 py-2 text-sm font-bold text-[#1C1917] focus:border-[#7C3AED] focus:outline-none"
                />
              </div>

              {showDay0Compare && (day0AudioUrl || review.day0TeachBackNote) && (
                <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-3 text-xs font-bold text-[#1E3A8A] space-y-1.5">
                  <div>🎧 3 天前的小老師語音對照：</div>
                  {day0AudioUrl && <audio controls src={day0AudioUrl} className="w-full h-9" />}
                  {review.day0TeachBackNote && <div>「{review.day0TeachBackNote}」</div>}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={recording || submitting}
                  className="qv-btn min-h-[44px] rounded-2xl border border-[#E5DFD3] bg-white px-4 py-2 text-xs font-extrabold text-[#57534E]"
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={!canSubmitBlind || recording || submitting}
                  onClick={() => void handleSubmitBlindRecall()}
                  data-testid="blind-recall-submit-btn"
                  className={`qv-arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 px-5 py-2 font-display text-sm font-extrabold ${
                    canSubmitBlind && !recording && !submitting
                      ? 'border-[#1C1917] bg-[#7C3AED] text-white'
                      : 'border-[#DDD5C7] bg-[#EFECE4] text-[#9A948A] cursor-not-allowed'
                  }`}
                  style={
                    canSubmitBlind && !recording && !submitting
                      ? { borderBottomColor: '#4C1D95' }
                      : undefined
                  }
                >
                  <Coins className="h-4 w-4" />
                  <span>{submitting ? '儲存中…' : `送出盲考，領 +${DELAYED_RECALL_TOKENS} 代幣`}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
