import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Copy,
  Plus,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import type { CustomSpellingSetKind, CustomSpellingSetRecord } from '../../core/types';
import { buildUnenrichedWordsAiPrompt } from '../../subjects/english/spellingExamEngine';
import { getSpellingItemLookup } from '../../subjects/english/spellingSets';
import {
  MAX_COMPETITION_SPELLING_WORDS,
  MAX_WEEKLY_SPELLING_WORDS,
  parseCustomSpellingList,
} from '../../subjects/english/spellingTypes';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { useSafeTimers } from '../hooks/useSafeTimers';

interface CustomSpellingModalProps {
  open: boolean;
  initialKind?: CustomSpellingSetKind;
  onClose: () => void;
  onSaveAndPlay: (record: CustomSpellingSetRecord) => void;
  onSaveAndConfigureExam?: (record: CustomSpellingSetRecord) => void;
}

const SAMPLE_WEEKLY_LIST = `necessary - truly needed or essential
rhythm - a steady repeating beat in music
squirrel - a bushy-tailed forest rodent
calendar - a chart of days, weeks, and months
astronaut - a person trained to travel into space`;

const SAMPLE_COMPETITION_LIST = `necessary, rhythm, library, chameleon, labyrinth, archipelago, chrysanthemum, camouflage, conscience, entrepreneur
quasar | 類星體 | an extremely bright object in the distant universe | Astronomers spotted a glowing ___ billions of light-years away. | qua-sar
fjord | 峽灣 | a long narrow sea inlet between steep cliffs | The ferry sailed quietly through a snowy Norwegian ___. | fjord`;

/**
 * Sandbox-safe modal (no HTML form tags) allowing parents to paste either:
 * - Weekly school Spelling Lists (3–50 words)
 * - Official school Spelling Bee Competition Lists (3–500 words)
 * Supports plain lists, `word - definition`, and pipe-delimited AI-enriched lines
 * (`word | 中文意思 | definition | sentence | syllables`) with automatic 460-word enrichment.
 */
export const CustomSpellingModal: React.FC<CustomSpellingModalProps> = ({
  open,
  initialKind = 'weekly',
  onClose,
  onSaveAndPlay,
  onSaveAndConfigureExam,
}) => {
  const [listKind, setListKind] = useState<CustomSpellingSetKind>(initialKind);
  const [title, setTitle] = useState(
    initialKind === 'competition'
      ? 'School Spelling Bee Official List'
      : 'Week 15 School Spelling List',
  );
  const [rawText, setRawText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const savingRef = useRef(false);
  const { scheduleTimeout } = useSafeTimers({ stopSpeechOnUnmount: false });

  const knownLookup = useMemo(() => getSpellingItemLookup(), []);

  useEffect(() => {
    if (open) {
      savingRef.current = false;
      setListKind(initialKind);
      setTitle(
        initialKind === 'competition'
          ? 'School Spelling Bee Official List'
          : 'Week 15 School Spelling List',
      );
      setRawText('');
      setErrorMsg(null);
      setAiDrawerOpen(false);
      setCopiedPrompt(false);
    }
  }, [open, initialKind]);

  const dialogRef = useDialogA11y<HTMLDivElement>({
    open,
    onClose,
  });

  const livePreview = useMemo(() => {
    if (!rawText.trim()) return null;
    return parseCustomSpellingList(title, rawText, knownLookup, undefined, { kind: listKind });
  }, [title, rawText, knownLookup, listKind]);

  const aiPromptText = useMemo(() => {
    if (!livePreview || !livePreview.ok || livePreview.unenrichedWords.length === 0) return '';
    return buildUnenrichedWordsAiPrompt(livePreview.unenrichedWords);
  }, [livePreview]);

  if (!open) return null;

  const maxWords =
    listKind === 'competition' ? MAX_COMPETITION_SPELLING_WORDS : MAX_WEEKLY_SPELLING_WORDS;

  const handleSwitchKind = (nextKind: CustomSpellingSetKind) => {
    setListKind(nextKind);
    setErrorMsg(null);
    setTitle((prev) => {
      if (nextKind === 'competition' && prev === 'Week 15 School Spelling List') {
        return 'School Spelling Bee Official List';
      }
      if (nextKind === 'weekly' && prev === 'School Spelling Bee Official List') {
        return 'Week 15 School Spelling List';
      }
      return prev;
    });
  };

  const handleSave = (target: 'play' | 'exam') => {
    if (savingRef.current) return;
    const parsed = parseCustomSpellingList(title, rawText, knownLookup, undefined, {
      kind: listKind,
    });
    if (!parsed.ok) {
      setErrorMsg(parsed.error);
      return;
    }
    savingRef.current = true;
    setErrorMsg(null);
    if (target === 'exam' && onSaveAndConfigureExam) {
      onSaveAndConfigureExam(parsed.record);
    } else {
      onSaveAndPlay(parsed.record);
    }
    setRawText('');
  };

  const handleCopyAiPrompt = async () => {
    if (!aiPromptText) return;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(aiPromptText);
        setCopiedPrompt(true);
        scheduleTimeout(() => setCopiedPrompt(false), 2000);
        return;
      }
    } catch {
      // Fallback: drawer textarea stays visible for manual copy
    }
    setAiDrawerOpen(true);
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Import School Spelling List"
      tabIndex={-1}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C1917]/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-t-3xl sm:rounded-3xl border-2 border-[#1C1917] bg-[#FAF7F2] p-5 sm:p-6 shadow-2xl max-h-[90dvh] overflow-y-auto space-y-4"
        style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] border border-[#FDE68A] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E] mb-1">
              <ClipboardList className="h-3.5 w-3.5" />
              <span>每週小考單 ＆ 學校官方比賽大字表匯入</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
              {listKind === 'competition'
                ? '🏆 匯入學校官方 Spelling Bee 比賽字表'
                : '📋 匯入學校每週 Spelling List'}
            </h2>
            <p className="mt-1 text-xs sm:text-sm font-medium text-[#57534E]">
              直接貼上純單字（逗號或換行分隔）、<code className="rounded bg-[#F3EFE7] px-1">word - meaning</code> 或{' '}
              <code className="rounded bg-[#F3EFE7] px-1">word | 中文 | 定義 | 例句 | 音節</code>
              （最多 {maxWords} 詞）。命中內建 460 詞庫的字會自動補齊字源、重音音節與中文意思！
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="qv-btn inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-[#E5DFD3] bg-white text-[#57534E]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* List Kind Switcher */}
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="List type">
          <button
            type="button"
            data-testid="custom-spelling-kind-weekly"
            aria-pressed={listKind === 'weekly'}
            onClick={() => handleSwitchKind('weekly')}
            className={`qv-btn rounded-2xl border-2 px-3 py-2.5 text-left transition-colors ${
              listKind === 'weekly'
                ? 'border-[#1C1917] bg-[#EFF6FF] text-[#1D4ED8]'
                : 'border-[#E5DFD3] bg-white text-[#57534E]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-display text-xs sm:text-sm font-extrabold">
              <ClipboardList className="h-4 w-4 shrink-0" />
              <span>每週小考單（3–50 詞）</span>
            </div>
            <p className="mt-0.5 text-[11px] font-semibold opacity-85">
              平日每週拼字小考，快速開練
            </p>
          </button>

          <button
            type="button"
            data-testid="custom-spelling-kind-competition"
            aria-pressed={listKind === 'competition'}
            onClick={() => handleSwitchKind('competition')}
            className={`qv-btn rounded-2xl border-2 px-3 py-2.5 text-left transition-colors ${
              listKind === 'competition'
                ? 'border-[#1C1917] bg-[#FEF3C7] text-[#92400E]'
                : 'border-[#E5DFD3] bg-white text-[#57534E]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-display text-xs sm:text-sm font-extrabold">
              <Trophy className="h-4 w-4 shrink-0" />
              <span>官方比賽大字表（3–500 詞）</span>
            </div>
            <p className="mt-0.5 text-[11px] font-semibold opacity-85">
              接入考期倒數、每日配速與 SRS 複習
            </p>
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="custom-spelling-title"
              className="block text-xs font-extrabold text-[#44403C] mb-1"
            >
              字表名稱（List Title）
            </label>
            <input
              id="custom-spelling-title"
              type="text"
              maxLength={60}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                listKind === 'competition'
                  ? '例如：Grade 4 School Spelling Bee 150 Words'
                  : '例如：Week 15 Spelling Quiz'
              }
              className="w-full rounded-2xl border-2 border-[#E5DFD3] bg-white px-3.5 py-2.5 text-base font-bold text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="custom-spelling-textarea"
                className="text-xs font-extrabold text-[#44403C]"
              >
                貼上單字清單（最多 {maxWords} 詞，自動去除編號與重複字）
              </label>
              <button
                type="button"
                onClick={() => {
                  setRawText(
                    listKind === 'competition' ? SAMPLE_COMPETITION_LIST : SAMPLE_WEEKLY_LIST,
                  );
                  setErrorMsg(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-[#2563EB] hover:underline"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>填入範例清單</span>
              </button>
            </div>
            <textarea
              id="custom-spelling-textarea"
              rows={listKind === 'competition' ? 7 : 6}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setErrorMsg(null);
              }}
              placeholder={`necessary, definitely, rhythm, calendar\n或每行：\nknight - a brave warrior in armor\n或 AI 富化 5 欄格式：\nquasar | 類星體 | bright distant object | A glowing ___ shines far away. | qua-sar`}
              className="w-full rounded-2xl border-2 border-[#E5DFD3] bg-white p-3.5 text-base font-semibold text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
            />
          </div>

          {livePreview && livePreview.ok && (
            <div
              data-testid="custom-spelling-preview"
              className="rounded-2xl border-2 border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs font-bold text-[#065F46] space-y-2"
            >
              <div>
                ✅ 已辨識 <strong>{livePreview.record.words.length}</strong> 個單字
                {livePreview.enrichedCount > 0 && (
                  <>
                    {' '}
                    · 自動命中內建詞庫 <strong>{livePreview.enrichedCount}</strong> 詞（含字源／音節／繁中）
                  </>
                )}
                {livePreview.unenrichedWords.length > 0 && (
                  <>
                    {' '}
                    · 學校專屬詞 <strong>{livePreview.unenrichedWords.length}</strong> 詞
                  </>
                )}
                {livePreview.truncatedCount > 0 && (
                  <span className="text-[#B45309]">
                    {' '}
                    （超過上限，已保留前 {maxWords} 詞，略過 {livePreview.truncatedCount} 詞）
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {livePreview.record.words.slice(0, 14).map((w) => (
                  <span
                    key={w.word}
                    className="rounded-full bg-white border border-[#A7F3D0] px-2 py-0.5 text-[11px] font-extrabold text-[#047857]"
                  >
                    {w.word}
                    {w.zhMeaning ? ` (${w.zhMeaning})` : ''}
                  </span>
                ))}
                {livePreview.record.words.length > 14 && (
                  <span className="text-[11px] font-extrabold text-[#047857]">
                    +{livePreview.record.words.length - 14} more
                  </span>
                )}
              </div>

              {/* Optional Offline AI Enrichment Prompt for School-Specific Unmatched Words */}
              {livePreview.unenrichedWords.length > 0 && (
                <div className="rounded-xl border border-[#A7F3D0] bg-white/90 p-2.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-[#065F46]">
                      🤖 學校專屬詞可直接聽音開練，或選用 AI 離線補齊中文／例句：
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        data-testid="custom-spelling-copy-ai-prompt"
                        onClick={handleCopyAiPrompt}
                        className="qv-btn inline-flex items-center gap-1 rounded-xl border border-[#1C1917] bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-extrabold text-[#92400E]"
                      >
                        {copiedPrompt ? (
                          <>
                            <Check className="h-3 w-3" />
                            <span>已複製提示詞！</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>複製 AI 補齊提示詞</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setAiDrawerOpen((v) => !v)}
                        className="qv-btn inline-flex items-center gap-0.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] px-2 py-1 text-[11px] font-extrabold text-[#57534E]"
                      >
                        <span>{aiDrawerOpen ? '收合' : '預覽'}</span>
                        {aiDrawerOpen ? (
                          <ChevronUp className="h-3 w-3" />
                        ) : (
                          <ChevronDown className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  </div>
                  {aiDrawerOpen && (
                    <div className="max-h-[42vh] overflow-y-auto rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] p-2">
                      <pre className="whitespace-pre-wrap text-[11px] font-mono text-[#44403C]">
                        {aiPromptText}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {(errorMsg || (livePreview && !livePreview.ok)) && (
            <div className="rounded-2xl border-2 border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs font-extrabold text-[#B91C1C]">
              {errorMsg ?? (livePreview && !livePreview.ok ? livePreview.error : '')}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="qv-btn min-h-[44px] rounded-2xl border-2 border-[#E5DFD3] bg-white px-4 py-2 text-sm font-extrabold text-[#57534E]"
          >
            取消
          </button>
          {listKind === 'competition' && onSaveAndConfigureExam && (
            <button
              type="button"
              data-testid="custom-spelling-save-for-exam"
              onClick={() => handleSave('exam')}
              className="qv-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#7C3AED] px-4 py-2 font-display text-sm font-extrabold text-white shadow-[0_3px_0_#4C1D95]"
            >
              <CalendarClock className="h-4 w-4" />
              <span>儲存並設定備賽倒數！</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleSave('play')}
            className="qv-arcade-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-5 py-2 font-display text-sm font-extrabold text-[#1C1917]"
            style={{ borderBottomColor: '#B45309' }}
          >
            <Plus className="h-4 w-4" />
            <span>儲存並立即開練！</span>
          </button>
        </div>
      </div>
    </div>
  );
};
