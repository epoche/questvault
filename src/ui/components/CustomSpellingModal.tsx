import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ClipboardList, Plus, Sparkles, X } from 'lucide-react';
import type { CustomSpellingSetRecord } from '../../core/types';
import { getSpellingItemLookup } from '../../subjects/english/spellingSets';
import { parseCustomSpellingList } from '../../subjects/english/spellingTypes';

interface CustomSpellingModalProps {
  open: boolean;
  onClose: () => void;
  onSaveAndPlay: (record: CustomSpellingSetRecord) => void;
}

const SAMPLE_WEEKLY_LIST = `necessary - truly needed or essential
rhythm - a steady repeating beat in music
squirrel - a bushy-tailed forest rodent
calendar - a chart of days, weeks, and months
astronaut - a person trained to travel into space`;

/**
 * Sandbox-safe modal (no HTML form tags) allowing parents to paste a weekly school Spelling Bee list
 * (plain comma/newline words or "word - definition" lines) with automatic built-in enrichment.
 */
export const CustomSpellingModal: React.FC<CustomSpellingModalProps> = ({
  open,
  onClose,
  onSaveAndPlay,
}) => {
  const [title, setTitle] = useState('Week 15 School Spelling List');
  const [rawText, setRawText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const savingRef = useRef(false);

  const knownLookup = useMemo(() => getSpellingItemLookup(), []);

  useEffect(() => {
    if (open) {
      savingRef.current = false;
      setTitle('Week 15 School Spelling List');
      setRawText('');
      setErrorMsg(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const livePreview = useMemo(() => {
    if (!rawText.trim()) return null;
    return parseCustomSpellingList(title, rawText, knownLookup);
  }, [title, rawText, knownLookup]);

  if (!open) return null;

  const handleSaveAndStart = () => {
    if (savingRef.current) return;
    const parsed = parseCustomSpellingList(title, rawText, knownLookup);
    if (!parsed.ok) {
      setErrorMsg(parsed.error);
      return;
    }
    savingRef.current = true;
    setErrorMsg(null);
    onSaveAndPlay(parsed.record);
    setRawText('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="匯入學校每週 Spelling Bee 考單"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C1917]/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-t-3xl sm:rounded-3xl border-2 border-[#1C1917] bg-[#FAF7F2] p-5 sm:p-6 shadow-2xl max-h-[90dvh] overflow-y-auto space-y-4"
        style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] border border-[#FDE68A] px-2.5 py-0.5 text-[11px] font-extrabold text-[#92400E] mb-1">
              <ClipboardList className="h-3.5 w-3.5" />
              <span>家長每週考單匯入 · 全離線語音＋方塊開練</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
              📋 匯入學校每週 Spelling List
            </h2>
            <p className="mt-1 text-xs sm:text-sm font-medium text-[#57534E]">
              直接貼上純單字（如{' '}
              <code className="rounded bg-[#F3EFE7] px-1">necessary, rhythm, library</code>
              ）或每行{' '}
              <code className="rounded bg-[#F3EFE7] px-1">word - meaning</code>
              （3～25 詞）。命中內建詞庫的單字會自動補齊字源、音節與發音官例句！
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

        <div className="space-y-3">
          <div>
            <label
              htmlFor="custom-spelling-title"
              className="block text-xs font-extrabold text-[#44403C] mb-1"
            >
              考單標題（List Title）
            </label>
            <input
              id="custom-spelling-title"
              type="text"
              maxLength={60}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：Week 15 Spelling Quiz"
              className="w-full rounded-2xl border-2 border-[#E5DFD3] bg-white px-3.5 py-2.5 text-base font-bold text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="custom-spelling-textarea"
                className="text-xs font-extrabold text-[#44403C]"
              >
                貼上每週單字（每行一字或逗號分隔）
              </label>
              <button
                type="button"
                onClick={() => {
                  setRawText(SAMPLE_WEEKLY_LIST);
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
              rows={6}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setErrorMsg(null);
              }}
              placeholder={`necessary, definitely, rhythm, calendar\n或每行：\nknight - a brave warrior in armor`}
              className="w-full rounded-2xl border-2 border-[#E5DFD3] bg-white p-3.5 text-base font-semibold text-[#1C1917] focus:border-[#1C1917] focus:outline-none"
            />
          </div>

          {livePreview && livePreview.ok && (
            <div
              data-testid="custom-spelling-preview"
              className="rounded-2xl border-2 border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs font-bold text-[#065F46] space-y-1.5"
            >
              <div>
                ✅ 已辨識 <strong>{livePreview.record.words.length}</strong> 個單字
                {livePreview.enrichedCount > 0 && (
                  <>
                    {' '}
                    · 其中 <strong>{livePreview.enrichedCount}</strong>{' '}
                    個自動命中內建詞庫並補齊字源、音節與發音官線索！
                  </>
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {livePreview.record.words.slice(0, 12).map((w) => (
                  <span
                    key={w.word}
                    className="rounded-full bg-white border border-[#A7F3D0] px-2 py-0.5 text-[11px] font-extrabold text-[#047857]"
                  >
                    {w.word}
                  </span>
                ))}
                {livePreview.record.words.length > 12 && (
                  <span className="text-[11px] font-extrabold text-[#047857]">
                    +{livePreview.record.words.length - 12} more
                  </span>
                )}
              </div>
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
          <button
            type="button"
            onClick={handleSaveAndStart}
            className="qv-arcade-btn inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border-2 border-[#1C1917] bg-[#F59E0B] px-5 py-2 font-display text-sm font-extrabold text-white"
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
