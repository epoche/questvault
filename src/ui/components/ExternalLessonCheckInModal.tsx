import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  ExternalLink,
  Mic,
  RotateCcw,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { audioService } from '../../core/audio';
import {
  EXTERNAL_LESSON_CHECKIN_TOKENS,
  EXTERNAL_SUBJECT_META,
  resolveDelayedReviewModeForLesson,
} from '../../core/externalCourses';
import {
  isVoiceRecordingSupported,
  pickSupportedAudioMimeType,
  saveVoiceMemo,
} from '../../core/voiceMemoStore';
import type {
  ExternalCourseLesson,
  ExternalCourseTrack,
  ExternalLessonSelfRating,
} from '../../core/types';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { useSafeTimers } from '../hooks/useSafeTimers';

const MAX_RECORD_SECONDS = 60;

export interface ExternalLessonCheckInSubmitPayload {
  courseId: string;
  lessonId: string;
  selfRating: ExternalLessonSelfRating;
  quizScore?: number;
  teachBackNote?: string;
  voiceMemoId?: string;
  voiceDurationSec?: number;
}

interface ExternalLessonCheckInModalProps {
  course: ExternalCourseTrack;
  lesson: ExternalCourseLesson;
  onClose: () => void;
  onSubmitCheckIn: (
    payload: ExternalLessonCheckInSubmitPayload,
  ) => { awardedTokens: number; dailyCapReached: boolean; alreadyRewarded: boolean };
}

export const ExternalLessonCheckInModal: React.FC<ExternalLessonCheckInModalProps> = ({
  course,
  lesson,
  onClose,
  onSubmitCheckIn,
}) => {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerIdRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const previewUrlRef = useRef<string | null>(null);
  const recordingLockRef = useRef(false);
  const submittingRef = useRef(false);
  const mountedRef = useRef(true);

  const safeClose = () => {
    if (recordingLockRef.current || submittingRef.current) return;
    onClose();
  };

  const dialogRef = useDialogA11y<HTMLDivElement>({ open: true, onClose: safeClose });
  const { scheduleInterval, cancelInterval } = useSafeTimers({ stopSpeechOnUnmount: true });

  const micSupported = isVoiceRecordingSupported();
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  const [teachBackNote, setTeachBackNote] = useState(lesson.teachBackNote ?? '');
  const [selfRating, setSelfRating] = useState<ExternalLessonSelfRating>(
    lesson.selfRating ?? 'got-it',
  );
  const [quizScoreInput, setQuizScoreInput] = useState(
    lesson.quizScore !== undefined ? String(lesson.quizScore) : '',
  );
  const [submitting, setSubmitting] = useState(false);
  const [doneResult, setDoneResult] = useState<{
    awardedTokens: number;
    dailyCapReached: boolean;
    alreadyRewarded: boolean;
  } | null>(null);

  const stopMediaTracks = () => {
    if (timerIdRef.current !== null) {
      cancelInterval(timerIdRef.current);
      timerIdRef.current = null;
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
      if (previewUrlRef.current) {
        try {
          URL.revokeObjectURL(previewUrlRef.current);
        } catch {
          // ignore
        }
        previewUrlRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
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
        if (next >= MAX_RECORD_SECONDS) {
          handleStopRecording();
        }
      }, 1000);
    } catch {
      stopMediaTracks();
      recordingLockRef.current = false;
      setRecording(false);
      setMicError('無法存取麥克風（未授權或裝置沒有麥克風），可直接用下方文字寫下重點完成回報！');
    }
  };

  const cleanedNoteChars = teachBackNote.trim().replace(/[\s\p{P}]/gu, '');
  const uniqueNoteChars = new Set(Array.from(cleanedNoteChars)).size;
  const hasValidTextNote = cleanedNoteChars.length >= 6 && uniqueNoteChars >= 4;
  const hasValidAudio = Boolean(audioBlob) && elapsedSec >= 3;
  const hasValidTeachBack = hasValidAudio || hasValidTextNote;
  const delayedMode = resolveDelayedReviewModeForLesson(lesson);
  const subjMeta = EXTERNAL_SUBJECT_META[course.subjectId];
  const lessonUrl = lesson.url ?? course.baseUrl;

  const handleSubmit = async () => {
    if (submittingRef.current || recordingLockRef.current || recording || !hasValidTeachBack) return;
    submittingRef.current = true;
    setSubmitting(true);

    try {
      let voiceMemoId: string | undefined;
      let voiceDurationSec: number | undefined;
      if (audioBlob) {
        const memoId = `vm-${course.id}-${lesson.id}-${Date.now().toString(36)}`;
        const ok = await saveVoiceMemo(memoId, audioBlob, Math.max(1, elapsedRef.current));
        if (ok) {
          voiceMemoId = memoId;
          voiceDurationSec = Math.max(1, elapsedRef.current);
        } else if (!hasValidTextNote) {
          if (mountedRef.current) {
            setMicError('本機語音儲存失敗（可能處於無痕模式或空間不足），請在下方寫下一句重點再送出！');
          }
          return;
        }
      }

      const trimmedScore = quizScoreInput.trim();
      const parsedScore =
        /^\d{1,3}$/.test(trimmedScore)
          ? Math.max(0, Math.min(100, Number.parseInt(trimmedScore, 10)))
          : undefined;

      const res = onSubmitCheckIn({
        courseId: course.id,
        lessonId: lesson.id,
        selfRating,
        ...(parsedScore !== undefined ? { quizScore: parsedScore } : {}),
        ...(teachBackNote.trim() ? { teachBackNote: teachBackNote.trim() } : {}),
        ...(voiceMemoId ? { voiceMemoId, voiceDurationSec } : {}),
      });

      if (mountedRef.current) {
        audioService.playChest();
        setDoneResult(res);
      }
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) {
        setSubmitting(false);
      }
    }
  };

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
        aria-labelledby="ext-checkin-title"
        data-testid="external-checkin-modal"
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl border-2 border-[#1C1917] bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b-2 border-[#F3EFE7] bg-gradient-to-r from-[#FDF2F8] to-[#EFF6FF] px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Mic className="h-5 w-5 shrink-0 text-[#BE185D]" />
            <div className="min-w-0">
              <h2
                id="ext-checkin-title"
                className="font-display text-base sm:text-lg font-extrabold text-[#1C1917] truncate"
              >
                小老師 60 秒語音回報
              </h2>
              <p className="text-xs font-bold text-[#57534E] truncate">
                {course.platformName} · {subjMeta.labelZh} · {lesson.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={safeClose}
            disabled={recording || submitting}
            aria-label="關閉回報視窗"
            className="qv-btn rounded-xl border border-[#E5DFD3] bg-white p-2 text-[#57534E] disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {doneResult ? (
            <div className="space-y-4 py-3 text-center" data-testid="external-checkin-done">
              <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-3xl border-2 border-[#1C1917] bg-[#ECFDF5] text-[#059669]">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-xl font-extrabold text-[#1C1917]">
                  太棒了！小老師任務完成！
                </h3>
                <p className="text-sm font-bold text-[#57534E]">
                  {doneResult.awardedTokens > 0
                    ? `馬上獲得 +${doneResult.awardedTokens} 盲盒代幣！等爸媽抽聽認證真懂，還能再加碼 +15 幣喔！`
                    : doneResult.dailyCapReached
                      ? '今天外部課程代幣已達每日 3 堂上限，但進度與小老師語音已完整記錄！'
                      : '已更新你的小老師回報與學習筆記！'}
                </p>
              </div>
              <div className="rounded-2xl border border-[#DDD6FE] bg-[#F5F3FF] px-4 py-3 text-xs font-bold text-[#5B21B6]">
                🔬 3 天後系統會自動安排「
                {delayedMode === 'paired-quest'
                  ? `配對互動關：${lesson.pairedQuestTitle || '對應測驗'}`
                  : delayedMode === 'custom-flashcards'
                    ? `專屬抽考卡（${lesson.customFlashcards?.length ?? 0} 題）`
                    : '30 秒不看筆記盲考回想'}
                」，幫你把知識牢牢鎖進大腦！
              </div>
              <button
                type="button"
                onClick={onClose}
                className="qv-arcade-btn inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#2563EB] px-6 py-2.5 font-display text-sm font-extrabold text-white"
                style={{ borderBottomColor: '#1E3A8A' }}
              >
                <Sparkles className="h-4 w-4" />
                <span>回到今日任務</span>
              </button>
            </div>
          ) : (
            <>
              {/* Quick jump to external video if needed */}
              {lessonUrl && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] px-3.5 py-2.5 text-xs font-bold text-[#57534E]">
                  <span>還沒看完這堂影片嗎？先開新分頁去上課：</span>
                  <a
                    href={lessonUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 font-extrabold text-[#1D4ED8] hover:bg-[#DBEAFE]"
                  >
                    <span>開啟 {course.platformName}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              {/* Step 1: 60s Voice Teach-Back */}
              <div className="rounded-2xl border-2 border-[#FBCFE8] bg-[#FFF8FB] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-extrabold text-[#9D174D]">
                    ① 當小老師講給爸媽聽（15～60 秒，中英文混搭都可以！）
                  </div>
                  <span className="rounded-full bg-white border border-[#FBCFE8] px-2.5 py-0.5 text-xs font-extrabold text-[#BE185D] tabular-nums">
                    {elapsedSec}s / {MAX_RECORD_SECONDS}s
                  </span>
                </div>
                <div className="rounded-xl bg-white/90 border border-[#FCE7F3] px-3 py-2 text-xs font-bold text-[#57534E] space-y-0.5">
                  <div>💡 講這兩件事就過關：</div>
                  <div>1. 今天老師教了哪一個最重要的重點？</div>
                  <div>2. 用你自己的話舉一個例子，或說哪裡覺得最有趣！</div>
                </div>

                {micSupported ? (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {!recording ? (
                        <button
                          type="button"
                          onClick={() => void handleStartRecording()}
                          data-testid="ext-record-start-btn"
                          className="qv-arcade-btn inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#EC4899] px-4 py-2 font-display text-sm font-extrabold text-white"
                          style={{ borderBottomColor: '#9D174D' }}
                        >
                          <Mic className="h-4 w-4" />
                          <span>{audioBlob ? '重新錄一段' : '開始錄音講解'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleStopRecording}
                          data-testid="ext-record-stop-btn"
                          className="qv-arcade-btn inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-[#1C1917] bg-[#DC2626] px-4 py-2 font-display text-sm font-extrabold text-white animate-pulse"
                          style={{ borderBottomColor: '#7F1D1D' }}
                        >
                          <Square className="h-4 w-4 fill-white" />
                          <span>錄完了，停止錄音</span>
                        </button>
                      )}

                      {audioBlob && !recording && (
                        <button
                          type="button"
                          onClick={clearRecordedAudio}
                          className="qv-btn inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#E5DFD3] bg-white px-3 py-1.5 text-xs font-extrabold text-[#57534E]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>清除重錄</span>
                        </button>
                      )}
                    </div>

                    {recording && (
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#FCE7F3]">
                        <div
                          className="h-full bg-[#EC4899] transition-all duration-300"
                          style={{ width: `${Math.min(100, (elapsedSec / MAX_RECORD_SECONDS) * 100)}%` }}
                        />
                      </div>
                    )}

                    {audioPreviewUrl && !recording && (
                      <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-2.5 space-y-1.5">
                        <div className="text-xs font-extrabold text-[#047857]">
                          ✅ 已錄好 {elapsedSec} 秒小老師語音！可以先試聽：
                        </div>
                        <audio controls src={audioPreviewUrl} className="w-full h-9" />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs font-bold text-[#92400E]">
                    目前瀏覽器不支援直接錄音，請直接用下方文字寫下一兩句重點即可完成回報！
                  </div>
                )}

                {micError && (
                  <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-bold text-[#B91C1C]">
                    {micError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="ext-teachback-note"
                    className="block text-xs font-extrabold text-[#57534E] mb-1"
                  >
                    一句話重點筆記（{audioBlob ? '選填' : '沒錄音時請填寫至少 4 個字'}）
                  </label>
                  <textarea
                    id="ext-teachback-note"
                    rows={2}
                    value={teachBackNote}
                    onChange={(e) => setTeachBackNote(e.target.value)}
                    placeholder="例如：今天學了把不同分母通分成一樣的分母再相加！"
                    className="w-full rounded-xl border-2 border-[#E5DFD3] bg-white px-3 py-2 text-sm font-bold text-[#1C1917] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              </div>

              {/* Step 2: Honest Self-Rating + Optional Quiz Score */}
              <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] p-4 space-y-3">
                <div className="text-sm font-extrabold text-[#1C1917]">
                  ② 老實告訴爸媽：這堂課你覺得懂了嗎？
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'got-it', label: '😎 我完全懂了', activeCls: 'border-[#059669] bg-[#ECFDF5] text-[#047857]' },
                      { id: 'fuzzy', label: '🤔 有一點模糊', activeCls: 'border-[#D97706] bg-[#FFFBEB] text-[#B45309]' },
                      { id: 'need-help', label: '🆘 需要爸媽陪我', activeCls: 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelfRating(opt.id)}
                      aria-pressed={selfRating === opt.id}
                      className={`min-h-[42px] rounded-xl border-2 px-3 py-2 text-xs font-extrabold transition-colors ${
                        selfRating === opt.id
                          ? opt.activeCls
                          : 'border-[#E5DFD3] bg-white text-[#57534E]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label
                    htmlFor="ext-quiz-score"
                    className="text-xs font-bold text-[#57534E]"
                  >
                    {course.platformName} 課後測驗分數（選填，0–100）：
                  </label>
                  <input
                    id="ext-quiz-score"
                    type="text"
                    inputMode="numeric"
                    maxLength={3}
                    value={quizScoreInput}
                    onChange={(e) => setQuizScoreInput(e.target.value.replace(/\D/g, '').slice(0, 3))}
                    placeholder="例如 90"
                    className="w-24 rounded-xl border-2 border-[#E5DFD3] bg-white px-3 py-1.5 text-center text-sm font-extrabold text-[#1C1917] tabular-nums focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              </div>

              {/* Optional attached starter / custom flashcards quick preview (also accessible on paired-quest G6 lessons) */}
              {(lesson.customFlashcards?.length ?? 0) > 0 && (
                <details
                  data-testid="lesson-starter-flashcards"
                  className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5"
                >
                  <summary className="cursor-pointer select-none text-xs font-extrabold text-[#92400E]">
                    ⚡ 本課重點速記卡（{lesson.customFlashcards!.length} 題，點開自我抽考）
                  </summary>
                  <div className="mt-2 space-y-2">
                    {lesson.customFlashcards!.map((card, idx) => (
                      <div
                        key={`starter-card-${idx}`}
                        className="rounded-xl border border-[#FDE68A] bg-white px-3 py-2 text-xs space-y-1"
                      >
                        <p className="font-extrabold text-[#1C1917]">
                          Q{idx + 1}：{card.prompt}
                        </p>
                        <details className="text-[#047857]">
                          <summary className="cursor-pointer font-bold text-[#B45309]">
                            點我看解答
                          </summary>
                          <p className="mt-1 font-bold text-[#047857]">{card.answer}</p>
                        </details>
                      </div>
                    ))}
                  </div>
                </details>
              )}

              {/* 3-day delayed check preview */}
              <div className="rounded-2xl border border-[#DDD6FE] bg-[#F5F3FF] px-3.5 py-2.5 text-xs font-bold text-[#5B21B6]">
                🔬 完成後會自動排入 3 天後延遲驗收：
                <span className="font-extrabold">
                  {delayedMode === 'paired-quest'
                    ? ` 🎯 配對關卡《${lesson.pairedQuestTitle || lesson.pairedQuestSetId}》`
                    : delayedMode === 'custom-flashcards'
                      ? ` ⚡ 自訂抽考卡（${lesson.customFlashcards?.length ?? 0} 題）`
                      : ' 🧠 30 秒不看筆記盲考回想'}
                </span>
              </div>

              {/* Submit CTA */}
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
                  disabled={!hasValidTeachBack || recording || submitting}
                  onClick={() => void handleSubmit()}
                  data-testid="ext-checkin-submit-btn"
                  className={`qv-arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 px-5 py-2 font-display text-sm font-extrabold ${
                    hasValidTeachBack && !recording && !submitting
                      ? 'border-[#1C1917] bg-[#10B981] text-white'
                      : 'border-[#DDD5C7] bg-[#EFECE4] text-[#9A948A] cursor-not-allowed'
                  }`}
                  style={
                    hasValidTeachBack && !recording && !submitting
                      ? { borderBottomColor: '#047857' }
                      : undefined
                  }
                >
                  <Coins className="h-4 w-4" />
                  <span>
                    {submitting
                      ? '儲存中…'
                      : lesson.rewardGrantedAt
                        ? '更新小老師回報'
                        : `送出回報，領 +${EXTERNAL_LESSON_CHECKIN_TOKENS} 代幣`}
                  </span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
