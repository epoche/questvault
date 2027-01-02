import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { FileText, Printer, X } from 'lucide-react';
import { formatExamCorrectAnswerLabel } from '../../core/exam/examFormatUpgrades';
import { EXAM_SUBJECT_META, type GeneratedExamPaper } from '../../core/exam/examTypes';
import { isSocialExploreVisual } from '../../subjects/explore/exploreTypes';
import { BarModelSvg } from '../artwork/BarModelSvg';
import { ClockMeasureSvg } from '../artwork/ClockMeasureSvg';
import { ExploreScienceSvg } from '../artwork/ExploreScienceSvg';
import { ExploreSocialSvg } from '../artwork/ExploreSocialSvg';
import { LogicVisual } from '../artwork/LogicVisual';
import { MathVisual } from '../artwork/MathVisual';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { MathText } from './MathText';
import { RubySentence } from './RubySentence';

interface PrintableExamModalProps {
  paper: GeneratedExamPaper;
  displayName: string;
  initialShowZhuyin: boolean;
  /** When false (e.g. child-facing pre-exam lobby), hides Parent Answer Key completely */
  allowAnswerKey?: boolean;
  onClose: () => void;
}

type PrintScope = 'both' | 'student-only' | 'key-only';

const CHOICE_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const PrintableExamModal: React.FC<PrintableExamModalProps> = ({
  paper,
  displayName,
  initialShowZhuyin,
  allowAnswerKey = true,
  onClose,
}) => {
  const [scope, setScope] = useState<PrintScope>(allowAnswerKey ? 'both' : 'student-only');
  const effectiveScope: PrintScope = allowAnswerKey ? scope : 'student-only';
  const [showZhuyin, setShowZhuyin] = useState(initialShowZhuyin);
  const [printNote, setPrintNote] = useState<string | null>(null);

  const dialogRef = useDialogA11y<HTMLDivElement>({ open: true, onClose });

  useEffect(() => {
    try {
      document.body.classList.add('qv-printing-exam');
    } catch {
      // Ignore in restricted environments
    }
    return () => {
      try {
        document.body.classList.remove('qv-printing-exam');
      } catch {
        // Ignore
      }
    };
  }, []);

  const [examZhuyinResolver, setExamZhuyinResolver] = useState<
    ((questionId: string) => string | undefined) | null
  >(null);

  useEffect(() => {
    if (!showZhuyin || examZhuyinResolver) return;
    let active = true;
    void import('../../core/exam/heldOutBanks/examZhuyinMap')
      .then((mod) => {
        if (active) {
          setExamZhuyinResolver(
            () => (qid: string) => mod.resolveHeldOutExamPromptZhuyin(qid, mod.HELD_OUT_EXAM_PROMPT_ZHUYIN),
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [showZhuyin, examZhuyinResolver]);

  const handlePrint = () => {
    setPrintNote(null);
    try {
      window.print();
    } catch {
      setPrintNote('目前環境不支援自動呼叫列印，請直接使用瀏覽器「列印／另存 PDF」功能即可保存 A4 考卷！');
    }
  };

  const titleLabel =
    paper.mode === 'review' ? '考前常錯複習卷' : '每週把關正式考卷';

  const modalContent = (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="A4 可列印考卷與解答卷"
      tabIndex={-1}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="qv-exam-print-portal fixed inset-0 z-50 flex items-start justify-center bg-[#3B2A1E]/65 p-3 sm:p-5 overflow-y-auto"
    >
      <div className="qv-exam-print-dialog w-full max-w-4xl space-y-3 my-auto">
        {/* Non-print Action Bar */}
        <div className="qv-print-hidden flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#4A3426] bg-white px-4 py-2.5 shadow-lg">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#4F46E5]" />
            <span className="font-display text-sm sm:text-base font-extrabold text-[#4A3426]">
              {allowAnswerKey ? 'A4 紙本考卷與解答卷' : 'A4 紙本學生練習卷'} · {paper.weekKey}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {allowAnswerKey ? (
              <div className="inline-flex rounded-xl border border-[#E5DFD3] bg-[#FAF6EE] p-0.5">
                {(
                  [
                    { id: 'both', label: '考卷＋解答' },
                    { id: 'student-only', label: '只印學生卷' },
                    { id: 'key-only', label: '只印解答卷' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setScope(opt.id)}
                    className={`qv-btn rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                      effectiveScope === opt.id ? 'bg-[#4A3426] text-white' : 'text-[#57534E]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            ) : (
              <span className="rounded-xl border border-[#E5DFD3] bg-[#FAF6EE] px-2.5 py-1 text-[11px] font-bold text-[#6B5B4D]">
                🔑 解答卷請於家長檢視室列印
              </span>
            )}

            <button
              type="button"
              onClick={() => setShowZhuyin((v) => !v)}
              className="qv-btn rounded-xl border border-[#E5DFD3] bg-[#FAF6EE] px-2.5 py-1 text-xs font-extrabold text-[#4A3426]"
            >
              注音：{showZhuyin ? '開' : '關'}
            </button>

            <button
              type="button"
              data-testid="print-exam-paper-btn"
              onClick={handlePrint}
              className="qv-arcade-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border-2 border-[#4A3426] bg-[#4F46E5] px-3.5 py-1.5 text-xs font-extrabold text-white"
              style={{ borderBottomColor: '#312E81' }}
            >
              <Printer className="h-4 w-4" />
              <span>列印 / 另存 A4 PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="關閉列印預覽"
              className="qv-btn inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5DFD3] bg-white text-[#57534E]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {printNote && (
          <div className="qv-print-hidden rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-2 text-xs font-bold text-[#92400E]">
            {printNote}
          </div>
        )}

        {/* Printable Document Sheet */}
        <div className="qv-printable-exam-sheet rounded-3xl border-2 border-[#4A3426] bg-white p-5 sm:p-8 shadow-xl space-y-6 max-h-[78vh] overflow-y-auto">
          {/* STUDENT PAPER */}
          {(effectiveScope === 'both' || effectiveScope === 'student-only') && (
            <section data-testid="printable-student-sheet" className="space-y-5">
              {/* Exam Header Banner */}
              <div className="border-b-2 border-[#4A3426] pb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#4F46E5]">
                    QuestVault · {paper.weekKey} · 卷號 #{paper.seed % 10000}
                  </p>
                  <h2 className="font-display text-2xl font-extrabold text-[#1C1917]">
                    {titleLabel}（共 {paper.questions.length} 題）
                  </h2>
                  <p className="text-xs font-semibold text-[#57534E] mt-1">
                    {paper.mode === 'official'
                      ? `限時 ${paper.config.timeLimitMinutes} 分鐘 · 達標標準 ${paper.config.passThresholdPct}% · ${paper.config.crownThresholdPct}%+ 特優皇冠`
                      : '考前針對弱點練習，不限時，細心思考每一題！'}
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs font-bold text-[#1C1917]">
                  <div className="rounded-xl border border-[#D6D3D1] px-3 py-1.5">
                    姓名：<span className="font-extrabold">{displayName}</span>
                  </div>
                  <div className="rounded-xl border border-[#D6D3D1] px-3 py-1.5">
                    日期：____/____
                  </div>
                  <div className="rounded-xl border-2 border-[#4A3426] px-3 py-1.5">
                    得分：______ 分
                  </div>
                </div>
              </div>

              {/* Questions List */}
              <div className="space-y-4">
                {paper.questions.map((q, idx) => {
                  const meta = EXAM_SUBJECT_META[q.subjectTag];
                  return (
                    <article
                      key={q.id}
                      className="qv-print-question rounded-2xl border border-[#E5DFD3] bg-[#FFFDF9] p-3.5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-extrabold">
                        <span className="inline-flex items-center gap-1.5 text-[#4A3426]">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#4A3426] text-white text-xs">
                            {idx + 1}
                          </span>
                          <span>
                            {meta.emoji} {meta.shortZh}
                          </span>
                        </span>
                        <span className="rounded-full bg-[#FAF6EE] border border-[#E5DFD3] px-2 py-0.5 text-[10px] text-[#6B5B4D]">
                          {q.sourceBadgeZh}
                        </span>
                      </div>

                      {q.passageText && (
                        <div className="rounded-xl border border-[#E5DFD3] bg-white p-2.5 text-xs leading-relaxed text-[#3B2A1E]">
                          {q.passageTitle && (
                            <p className="font-extrabold text-[#4A3426] mb-1">📖 {q.passageTitle}</p>
                          )}
                          <p>{q.passageText}</p>
                        </div>
                      )}

                      <div className="text-sm font-bold text-[#1C1917] leading-relaxed whitespace-pre-line">
                        {(() => {
                          const resolvedZhuyin = q.promptZhuyin ?? examZhuyinResolver?.(q.id);
                          return showZhuyin && resolvedZhuyin ? (
                            <RubySentence text={q.prompt} zhuyin={resolvedZhuyin} showZhuyin />
                          ) : (
                            <MathText text={q.prompt} />
                          );
                        })()}
                      </div>

                      {/* Anti-spoiler Visual Diagrams */}
                      {q.mathVisual && !q.revealMathVisualOnFeedback && (
                        <div className="max-w-xs">
                          <MathVisual spec={q.mathVisual} revealed={false} />
                        </div>
                      )}
                      {q.clockMeasureVisual && (
                        <div className="max-w-xs">
                          <ClockMeasureSvg spec={q.clockMeasureVisual} revealed={false} />
                        </div>
                      )}
                      {q.barModelVisual && (
                        <div className="max-w-md">
                          <BarModelSvg spec={q.barModelVisual} revealed={false} />
                        </div>
                      )}
                      {q.exploreVisual && (
                        <div className="max-w-xs">
                          {isSocialExploreVisual(q.exploreVisual) ? (
                            <ExploreSocialSvg spec={q.exploreVisual} revealed={false} />
                          ) : (
                            <ExploreScienceSvg spec={q.exploreVisual} revealed={false} />
                          )}
                        </div>
                      )}
                      {q.logicVisual && (
                        <div className="max-w-xs">
                          <LogicVisual spec={q.logicVisual} />
                        </div>
                      )}

                      {q.format === 'mcq' && q.choices && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                          {q.choices.map((c, cIdx) => (
                            <div
                              key={c.id}
                              className="flex items-center gap-2 rounded-xl border border-[#D6D3D1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1C1917]"
                            >
                              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#4A3426] text-[10px] font-extrabold">
                                {CHOICE_LETTERS[cIdx]}
                              </span>
                              {c.logicVisual ? (
                                <div className="h-12 w-24">
                                  <LogicVisual spec={c.logicVisual} />
                                </div>
                              ) : (
                                <span>
                                  <MathText text={c.label} />
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {q.format === 'spelling-input' && (
                        <div className="pt-1 flex items-center gap-2 text-xs font-bold text-[#57534E]">
                          <span>請拼寫英文單字（家長可唸讀答案或依定義填寫）：</span>
                          <span className="inline-block min-w-[180px] border-b-2 border-[#4A3426]">
                            &nbsp;
                          </span>
                        </div>
                      )}

                      {q.format === 'numeric-input' && (
                        <div className="pt-1 flex items-center gap-2 text-xs font-bold text-[#57534E]">
                          <span>請寫出正確數值（整數、小數或分數皆可）：</span>
                          <span className="inline-block min-w-[140px] border-b-2 border-[#4A3426]">
                            &nbsp;
                          </span>
                          {q.numericUnit && (
                            <span className="font-extrabold text-[#1C1917]">{q.numericUnit}</span>
                          )}
                        </div>
                      )}

                      {q.format === 'multi-select' && q.choices && (
                        <div className="space-y-1.5 pt-1">
                          <p className="text-[11px] font-extrabold text-[#0369A1]">
                            ☑ 複選題：請勾選「所有」正確選項
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {q.choices.map((c, cIdx) => (
                              <div
                                key={c.id}
                                className="flex items-center gap-2 rounded-xl border border-[#D6D3D1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1C1917]"
                              >
                                <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 border-[#4A3426] text-[10px]">
                                  &nbsp;
                                </span>
                                <span>
                                  {CHOICE_LETTERS[cIdx]}. <MathText text={c.label} />
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {q.format === 'ordering' && q.orderItems && (
                        <div className="space-y-1.5 pt-1">
                          <p className="text-[11px] font-extrabold text-[#6D28D9]">
                            🔢 排序題：請在括號內依序填入 1 ～ {q.orderItems.length}
                          </p>
                          <div className="space-y-1">
                            {q.orderItems.map((item, oIdx) => (
                              <div
                                key={`${q.id}-ord-${oIdx}`}
                                className="flex items-center gap-2 rounded-xl border border-[#D6D3D1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1C1917]"
                              >
                                <span className="font-mono font-extrabold text-[#4A3426]">( &nbsp;&nbsp; )</span>
                                <span>{item}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {q.format === 'inline-typo' && q.inlineTypoSentence && (
                        <div className="space-y-1.5 pt-1">
                          <p className="rounded-xl border border-[#E5DFD3] bg-white px-3 py-2 text-sm font-extrabold tracking-wide text-[#1C1917]">
                            「{q.inlineTypoSentence}」
                          </p>
                          <p className="text-xs font-bold text-[#57534E]">
                            請圈出句中錯字並改寫：（錯字：______ → 正字：______）
                          </p>
                        </div>
                      )}

                      {q.format === 'oral-rubric' && q.oralGuide && (
                        <div className="rounded-xl border border-dashed border-[#0F766E] bg-[#F0FDFA] p-2.5 text-xs text-[#115E59] space-y-1">
                          <p className="font-extrabold">
                            🎤 OneStudy+ 小老師口述／紙本檢核：《{q.oralGuide.lessonTitle}》
                          </p>
                          <p className="text-[11px]">
                            請孩子向爸媽講解或寫下本課 2 個重點，爸媽勾選： ☐ ⭕ 完全會（100%）　☐ 🔺 部分會（50%）　☐ ❌ 需複習（0%）
                          </p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* PARENT ANSWER KEY (Starts on a fresh A4 page when printing both; hidden if allowAnswerKey is false) */}
          {allowAnswerKey && (effectiveScope === 'both' || effectiveScope === 'key-only') && (
            <section
              data-testid="printable-answer-key"
              className={`space-y-4 ${effectiveScope === 'both' ? 'qv-print-page-break border-t-2 border-dashed border-[#A8A29E] pt-6' : ''}`}
            >
              <div className="border-b-2 border-[#4A3426] pb-2">
                <h3 className="font-display text-xl font-extrabold text-[#4A3426]">
                  🔑 家長專屬解答與詳解卷 · {paper.weekKey}（卷號 #{paper.seed % 10000}）
                </h3>
                <p className="text-xs font-semibold text-[#57534E]">
                  達標標準：{paper.config.passThresholdPct}% ｜ 特優皇冠：{paper.config.crownThresholdPct}%
                </p>
              </div>

              <div className="space-y-2">
                {paper.questions.map((q, idx) => {
                  const ansLabel = formatExamCorrectAnswerLabel(q, true);
                  return (
                    <div
                      key={`key-${q.id}`}
                      className="qv-print-question rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] px-3 py-2 text-xs space-y-0.5"
                    >
                      <div className="flex flex-wrap items-center gap-2 font-extrabold text-[#4A3426]">
                        <span>第 {idx + 1} 題</span>
                        <span className="rounded-md bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[#047857]">
                          正解：{ansLabel}
                        </span>
                        <span className="text-[10px] text-[#78716C]">{q.sourceBadgeZh}</span>
                      </div>
                      <p className="text-[11px] font-medium text-[#57534E]">解析：{q.explanation}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
};
