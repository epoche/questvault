import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  buildOneStudyAiExamPrompt,
  parseAndValidateCustomExamJson,
} from '../../core/exam/aiExamPrompt';
import {
  EXAM_SUBJECT_META,
  VALID_EXAM_SUBJECT_TAGS,
  type CustomExamQuestion,
  type ExamBlindSpotLesson,
  type ExamSubjectTag,
} from '../../core/exam/examTypes';
import type { DifficultyTier } from '../../core/types';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { useSafeTimers } from '../hooks/useSafeTimers';

interface ExamAiImportModalProps {
  open: boolean;
  displayName: string;
  weekKey: string;
  blindSpotLessons: readonly ExamBlindSpotLesson[];
  existingCustomQuestions: readonly CustomExamQuestion[];
  defaultTier?: DifficultyTier;
  onImportQuestions: (questions: CustomExamQuestion[]) => { addedCount: number };
  onDeleteQuestion: (questionId: string) => void;
  onClose: () => void;
}

export const ExamAiImportModal: React.FC<ExamAiImportModalProps> = ({
  open,
  displayName,
  weekKey,
  blindSpotLessons,
  existingCustomQuestions,
  defaultTier = 3,
  onImportQuestions,
  onDeleteQuestion,
  onClose,
}) => {
  const dialogRef = useDialogA11y<HTMLDivElement>({ open, onClose });
  const { scheduleTimeout } = useSafeTimers({ stopSpeechOnUnmount: false });

  const [tab, setTab] = useState<'ai-json' | 'manual' | 'saved'>('ai-json');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [showPromptText, setShowPromptText] = useState(false);
  const [rawJson, setRawJson] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  // Manual single-question live draft
  const [manualSubject, setManualSubject] = useState<ExamSubjectTag>(
    blindSpotLessons.length > 0 ? 'onestudy' : 'chinese',
  );
  const [manualLessonTitle, setManualLessonTitle] = useState(
    blindSpotLessons[0]?.lessonTitle ?? '',
  );
  const [manualPrompt, setManualPrompt] = useState('');
  const [manualChoices, setManualChoices] = useState<[string, string, string, string]>([
    '',
    '',
    '',
    '',
  ]);
  const [manualCorrectIdx, setManualCorrectIdx] = useState<0 | 1 | 2 | 3>(0);
  const [manualExplanation, setManualExplanation] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);

  const generatedPrompt = useMemo(
    () =>
      buildOneStudyAiExamPrompt({
        displayName,
        weekKey,
        blindSpotLessons,
        targetGradeLabel: `小${['二', '三', '四', '五', '六'][Math.max(0, Math.min(4, defaultTier - 1))]}`,
      }),
    [blindSpotLessons, defaultTier, displayName, weekKey],
  );

  const liveJsonCheck = useMemo(() => {
    if (!rawJson.trim()) return null;
    return parseAndValidateCustomExamJson(rawJson, {
      weekKey,
      defaultSubjectTag: blindSpotLessons.length > 0 ? 'onestudy' : 'chinese',
      defaultTier,
      ...(blindSpotLessons.length === 1
        ? {
            defaultExternalCourseId: blindSpotLessons[0].courseId,
            defaultExternalLessonId: blindSpotLessons[0].lessonId,
            defaultLessonTitle: blindSpotLessons[0].lessonTitle,
          }
        : {}),
    });
  }, [blindSpotLessons, defaultTier, rawJson, weekKey]);

  if (!open) return null;

  const handleCopyPrompt = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(generatedPrompt);
        setCopiedPrompt(true);
        scheduleTimeout(() => setCopiedPrompt(false), 2200);
        return;
      }
    } catch {
      // Fall through to showing inline prompt textbox
    }
    setShowPromptText(true);
  };

  const handleConfirmJsonImport = () => {
    if (!liveJsonCheck || liveJsonCheck.questions.length === 0) return;
    const res = onImportQuestions(liveJsonCheck.questions);
    setImportFeedback(
      res.addedCount > 0
        ? `✅ 已成功匯入 ${res.addedCount} 題到本週考題庫！`
        : '這批題目已經在考題庫中了（已自動略過重複題）。',
    );
    setRawJson('');
  };

  const handleAddManualQuestion = () => {
    setManualError(null);
    const cleanPrompt = manualPrompt.trim();
    const cleanChoices = manualChoices.map((c) => c.trim()) as [string, string, string, string];
    if (!cleanPrompt) {
      setManualError('請先輸入題目內容。');
      return;
    }
    if (cleanChoices.some((c) => !c)) {
      setManualError('請填滿 A、B、C、D 四個選項。');
      return;
    }
    if (new Set(cleanChoices).size !== 4) {
      setManualError('四個選項內容不可重複。');
      return;
    }
    const matchedBlindSpot = blindSpotLessons.find(
      (l) => l.lessonTitle === manualLessonTitle.trim(),
    );
    const newItem: CustomExamQuestion = {
      id: `cxq-man-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`,
      weekKey,
      subjectTag: manualSubject,
      tier: defaultTier,
      ...(matchedBlindSpot
        ? {
            externalCourseId: matchedBlindSpot.courseId,
            externalLessonId: matchedBlindSpot.lessonId,
          }
        : {}),
      ...(manualLessonTitle.trim() ? { lessonTitle: manualLessonTitle.trim().slice(0, 100) } : {}),
      prompt: cleanPrompt.slice(0, 260),
      choices: cleanChoices,
      correctIndex: manualCorrectIdx,
      explanation:
        manualExplanation.trim().slice(0, 260) || `正確答案是「${cleanChoices[manualCorrectIdx]}」。`,
      createdAt: new Date().toISOString(),
    };
    const res = onImportQuestions([newItem]);
    if (res.addedCount > 0) {
      setImportFeedback('✅ 已新增 1 題自訂考題，並自動加入本週把關考卷！');
      setManualPrompt('');
      setManualChoices(['', '', '', '']);
      setManualExplanation('');
    } else {
      setManualError('這題已經存在於考題庫中。');
    }
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="OneStudy+ 補題與 AI 考題匯入器"
      tabIndex={-1}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B2A1E]/55 p-3 sm:p-5"
    >
      <div className="qv-surface w-full max-w-2xl rounded-3xl border-2 border-[#4A3426] bg-[#FFFDF9] p-4 sm:p-5 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#D97706]" />
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#4A3426]">
                OneStudy+ 盲區補題 · AI Prompt 與 JSON 匯入
              </h2>
            </div>
            <p className="text-xs font-semibold text-[#6B5B4D] mt-0.5">
              針對無內建題庫的課文（如國語單課），一鍵複製專屬 Prompt 請 AI 出題，貼回 JSON 立即入卷！
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉視窗"
            className="qv-btn inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E5DFD3] bg-white text-[#57534E]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[#E5DFD3] bg-[#FAF6EE] p-1">
          {[
            { id: 'ai-json' as const, label: '🤖 AI Prompt / JSON 匯入' },
            { id: 'manual' as const, label: '✍️ 快速手動加題' },
            { id: 'saved' as const, label: `📚 已匯入考題（${existingCustomQuestions.length}）` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setImportFeedback(null);
              }}
              className={`qv-btn flex-1 min-w-[120px] rounded-xl px-3 py-1.5 text-xs font-extrabold transition-colors ${
                tab === t.id
                  ? 'bg-[#4A3426] text-white shadow-sm'
                  : 'text-[#6B5B4D] hover:bg-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {importFeedback && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-2 text-xs font-extrabold text-[#047857]">
            <span>{importFeedback}</span>
            <button
              type="button"
              onClick={() => setImportFeedback(null)}
              className="text-[#065F46] underline"
            >
              知道了
            </button>
          </div>
        )}

        {/* Scrollable Body (iPad 768px landscape safe!) */}
        <div className="max-h-[58vh] overflow-y-auto pr-1 space-y-4">
          {tab === 'ai-json' && (
            <>
              {/* Step 1: Blind spot summary + copy prompt */}
              <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#92400E]">
                    步驟 1：複製已帶入本週課目的專屬 AI 出題提示詞
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="copy-ai-exam-prompt-btn"
                      onClick={handleCopyPrompt}
                      className="qv-arcade-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#F59E0B] px-3 py-1 text-xs font-extrabold text-[#4A3426]"
                      style={{ borderBottomColor: '#B45309' }}
                    >
                      {copiedPrompt ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedPrompt ? '已複製 Prompt！' : '一鍵複製 AI Prompt'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPromptText((v) => !v)}
                      className="qv-btn rounded-xl border border-[#FCD34D] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#92400E]"
                    >
                      {showPromptText ? '收合原文' : '檢視 Prompt'}
                    </button>
                  </div>
                </div>

                {blindSpotLessons.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {blindSpotLessons.map((l) => (
                      <span
                        key={`${l.courseId}-${l.lessonId}`}
                        className="rounded-full border border-[#FCD34D] bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E]"
                      >
                        📺 {l.publisherLabelZh} {l.gradeLabelZh}
                        {l.subjectLabelZh} · {l.lessonTitle}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] font-semibold text-[#92400E]">
                    本週目前沒有未配對的 OneStudy+ 盲區課，你仍可隨時用 Prompt 產生額外自訂考題！
                  </p>
                )}

                {showPromptText && (
                  <textarea
                    readOnly
                    value={generatedPrompt}
                    rows={7}
                    className="w-full rounded-xl border border-[#FCD34D] bg-white p-2.5 font-mono text-[11px] text-[#4A3426]"
                  />
                )}
              </div>

              {/* Step 2: Paste JSON */}
              <div className="space-y-2">
                <label
                  htmlFor="exam-ai-json-input"
                  className="block text-xs font-extrabold text-[#4A3426]"
                >
                  步驟 2：貼上 AI 回傳的 JSON 考題陣列（支援直接貼上 ```json 區塊）
                </label>
                <textarea
                  id="exam-ai-json-input"
                  data-testid="exam-ai-json-textarea"
                  value={rawJson}
                  onChange={(e) => {
                    setRawJson(e.target.value);
                    setImportFeedback(null);
                  }}
                  rows={6}
                  placeholder='[{"subjectTag":"chinese","lessonTitle":"L03 勇氣樹","prompt":"...","choices":["A","B","C","D"],"correctIndex":0,"explanation":"..."}]'
                  className="w-full rounded-2xl border-2 border-[#E5DFD3] bg-white p-3 font-mono text-xs text-[#4A3426] focus:border-[#4F46E5] focus:outline-none"
                />

                {liveJsonCheck && (
                  <div className="space-y-2">
                    {liveJsonCheck.errors.length > 0 && (
                      <div className="rounded-2xl border border-[#FECDD3] bg-[#FFF1F2] p-3 text-xs font-bold text-[#BE123C] space-y-1">
                        <div className="flex items-center gap-1.5 font-extrabold">
                          <AlertTriangle className="h-4 w-4 shrink-0" />
                          <span>格式檢查發現 {liveJsonCheck.errors.length} 項錯誤：</span>
                        </div>
                        <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                          {liveJsonCheck.errors.slice(0, 4).map((err, i) => (
                            <li key={i}>{err}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {liveJsonCheck.warnings.length > 0 && (
                      <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-2.5 text-[11px] font-bold text-[#92400E]">
                        ⚠️ {liveJsonCheck.warnings[0]}
                      </div>
                    )}

                    {liveJsonCheck.questions.length > 0 && (
                      <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#047857]">
                            <CheckCircle2 className="h-4 w-4" />
                            成功解析 {liveJsonCheck.questions.length} 題合法考題！
                          </span>
                          <button
                            type="button"
                            data-testid="confirm-import-ai-json-btn"
                            onClick={handleConfirmJsonImport}
                            className="qv-arcade-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#10B981] px-3.5 py-1.5 text-xs font-extrabold text-white"
                            style={{ borderBottomColor: '#047857' }}
                          >
                            <Upload className="h-3.5 w-3.5" />
                            <span>匯入 {liveJsonCheck.questions.length} 題至考卷</span>
                          </button>
                        </div>
                        <div className="space-y-1 text-[11px] text-[#065F46]">
                          {liveJsonCheck.questions.slice(0, 3).map((q, idx) => (
                            <div key={q.id} className="truncate">
                              {idx + 1}. [{EXAM_SUBJECT_META[q.subjectTag].shortZh}] {q.prompt}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'manual' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="block text-[11px] font-extrabold text-[#57534E]">學科分類</label>
                  <select
                    value={manualSubject}
                    onChange={(e) => setManualSubject(e.target.value as ExamSubjectTag)}
                    className="w-full rounded-xl border border-[#E5DFD3] bg-white px-3 py-2 text-xs font-bold text-[#4A3426]"
                  >
                    {VALID_EXAM_SUBJECT_TAGS.map((tag) => (
                      <option key={tag} value={tag}>
                        {EXAM_SUBJECT_META[tag].emoji} {EXAM_SUBJECT_META[tag].labelZh}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-extrabold text-[#57534E]">
                    對應課目名稱（選填，可選盲區課）
                  </label>
                  <input
                    type="text"
                    value={manualLessonTitle}
                    onChange={(e) => setManualLessonTitle(e.target.value)}
                    placeholder="例如：L03 勇氣樹"
                    className="w-full rounded-xl border border-[#E5DFD3] bg-white px-3 py-2 text-xs font-bold text-[#4A3426]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-extrabold text-[#57534E]">題目內容</label>
                <textarea
                  value={manualPrompt}
                  onChange={(e) => setManualPrompt(e.target.value)}
                  rows={2}
                  placeholder="輸入考題內容（請避免直接洩漏正確答案）"
                  className="w-full rounded-xl border border-[#E5DFD3] bg-white px-3 py-2 text-xs font-semibold text-[#4A3426]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(['A', 'B', 'C', 'D'] as const).map((letter, idx) => (
                  <div key={letter} className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setManualCorrectIdx(idx as 0 | 1 | 2 | 3)}
                      className={`h-8 w-8 shrink-0 rounded-lg border-2 text-xs font-extrabold ${
                        manualCorrectIdx === idx
                          ? 'border-[#047857] bg-[#10B981] text-white'
                          : 'border-[#E5DFD3] bg-[#FAF6EE] text-[#57534E]'
                      }`}
                      title="點選設為正確答案"
                    >
                      {letter}
                    </button>
                    <input
                      type="text"
                      value={manualChoices[idx]}
                      onChange={(e) => {
                        const next: [string, string, string, string] = [...manualChoices] as [
                          string,
                          string,
                          string,
                          string,
                        ];
                        next[idx] = e.target.value;
                        setManualChoices(next);
                      }}
                      placeholder={`選項 ${letter}${manualCorrectIdx === idx ? '（正確答案）' : ''}`}
                      className="w-full rounded-xl border border-[#E5DFD3] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#4A3426]"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-extrabold text-[#57534E]">
                  詳解說明（選填）
                </label>
                <input
                  type="text"
                  value={manualExplanation}
                  onChange={(e) => setManualExplanation(e.target.value)}
                  placeholder="一句溫柔解釋，讓孩子交卷後立刻看懂！"
                  className="w-full rounded-xl border border-[#E5DFD3] bg-white px-3 py-2 text-xs font-semibold text-[#4A3426]"
                />
              </div>

              {manualError && (
                <p className="text-xs font-extrabold text-[#BE123C]">⚠️ {manualError}</p>
              )}

              <button
                type="button"
                onClick={handleAddManualQuestion}
                className="qv-arcade-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#4F46E5] px-4 py-2 text-xs font-extrabold text-white"
                style={{ borderBottomColor: '#312E81' }}
              >
                <Plus className="h-4 w-4" />
                <span>加入考題庫</span>
              </button>
            </div>
          )}

          {tab === 'saved' && (
            <div className="space-y-2">
              {existingCustomQuestions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#D6CEC2] bg-[#FAF6EE] p-6 text-center text-xs font-bold text-[#6B5B4D]">
                  目前還沒有匯入自訂考題。切換到「AI Prompt / JSON 匯入」即可快速建立！
                </div>
              ) : (
                existingCustomQuestions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="flex items-start justify-between gap-2 rounded-2xl border border-[#E5DFD3] bg-white p-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-[#FAF6EE] px-2 py-0.5 text-[10px] font-extrabold text-[#4A3426]">
                          #{idx + 1} {EXAM_SUBJECT_META[q.subjectTag].emoji}{' '}
                          {EXAM_SUBJECT_META[q.subjectTag].shortZh}
                        </span>
                        {q.lessonTitle && (
                          <span className="rounded-full bg-[#F0FDFA] px-2 py-0.5 text-[10px] font-extrabold text-[#0F766E]">
                            {q.lessonTitle}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-bold text-[#4A3426]">{q.prompt}</p>
                      <p className="text-[11px] font-semibold text-[#047857]">
                        正解：{q.choices[q.correctIndex]}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteQuestion(q.id)}
                      aria-label="刪除此自訂考題"
                      className="qv-btn shrink-0 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] p-1.5 text-[#BE123C]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
