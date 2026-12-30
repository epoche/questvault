import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { getLocalDateKey } from '../../core/date';
import type { PlayerState } from '../../core/types';
import { computeSpellingExamSnapshot } from '../../subjects/english/spellingExamEngine';
import { SPELLING_ORIGIN_GUIDES } from '../../subjects/english/spellingOrigins';
import { getAllSpellingItems } from '../../subjects/english/spellingSets';
import {
  getSpellingWordMasteryStatus,
  normalizeSpellingWordKey,
} from '../../subjects/english/spellingStateHelpers';
import { splitSyllablesWithStress, type SpellingItem } from '../../subjects/english/spellingTypes';
import { getSpellingZhMeaning } from '../../subjects/english/spellingZhMeanings';
import { useDialogA11y } from '../hooks/useDialogA11y';

interface PrintableSpellingPrepSheetModalProps {
  open: boolean;
  player: PlayerState;
  onClose: () => void;
}

type PrintFilterMode = 'high-risk' | 'self-known' | 'all-target';

interface PrintableWordRow {
  item: SpellingItem;
  zhMeaning?: string;
  missedCount: number;
  tagZh: string;
}

/**
 * Clean A4 printable Spelling Bee pocket risk-word cheat sheet (reuses QuestVault's
 * `qv-printing-exam` / `qv-exam-print-portal` print CSS architecture for iPad Safari & desktop).
 * Designed for car-ride / breakfast parent oral drills with 3 oral check-off boxes per word.
 */
export const PrintableSpellingPrepSheetModal: React.FC<PrintableSpellingPrepSheetModalProps> = ({
  open,
  player,
  onClose,
}) => {
  const [filterMode, setFilterMode] = useState<PrintFilterMode>('high-risk');
  const [printNote, setPrintNote] = useState<string | null>(null);
  const todayKey = getLocalDateKey();

  const dialogRef = useDialogA11y<HTMLDivElement>({ open, onClose });

  useEffect(() => {
    if (!open) return;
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
  }, [open]);

  const examSnap = useMemo(
    () => (open ? computeSpellingExamSnapshot(player, todayKey) : null),
    [open, player, todayKey],
  );

  const rows: PrintableWordRow[] = useMemo(() => {
    if (!open) return [];
    const scopeItems = examSnap ? examSnap.targetItems : getAllSpellingItems();

    if (filterMode === 'high-risk') {
      if (examSnap && examSnap.troubleWords.length > 0) {
        return examSnap.troubleWords.slice(0, 80).map((tw) => ({
          item: tw.item,
          zhMeaning: tw.item.zhMeaning || getSpellingZhMeaning(tw.item.word),
          missedCount: tw.missedCount,
          tagZh:
            tw.status === 'need-review'
              ? '🟠 不熟'
              : tw.dueForReview
                ? '🔄 到期'
                : '🔥 頑固',
        }));
      }
      return scopeItems
        .filter((it) => getSpellingWordMasteryStatus(it.word, player) === 'need-review')
        .slice(0, 80)
        .map((it) => ({
          item: it,
          zhMeaning: it.zhMeaning || getSpellingZhMeaning(it.word),
          missedCount:
            player.spellingVerifiedWords?.[normalizeSpellingWordKey(it.word)]?.missedCount ?? 0,
          tagZh: '🟠 不熟',
        }));
    }

    if (filterMode === 'self-known') {
      return scopeItems
        .filter((it) => getSpellingWordMasteryStatus(it.word, player) === 'self-known')
        .slice(0, 100)
        .map((it) => ({
          item: it,
          zhMeaning: it.zhMeaning || getSpellingZhMeaning(it.word),
          missedCount:
            player.spellingVerifiedWords?.[normalizeSpellingWordKey(it.word)]?.missedCount ?? 0,
          tagZh: '👀 待抽考',
        }));
    }

    return scopeItems.slice(0, 150).map((it) => {
      const st = getSpellingWordMasteryStatus(it.word, player);
      const rec = player.spellingVerifiedWords?.[normalizeSpellingWordKey(it.word)];
      return {
        item: it,
        zhMeaning: it.zhMeaning || getSpellingZhMeaning(it.word),
        missedCount: rec?.missedCount ?? 0,
        tagZh:
          st === 'need-review'
            ? '🟠 不熟'
            : st === 'verified'
              ? '✅ 已會'
              : st === 'self-known'
                ? '👀 自勾'
                : '⬜ 未考',
      };
    });
  }, [open, examSnap, filterMode, player]);

  if (!open) return null;

  const handlePrint = () => {
    setPrintNote(null);
    try {
      window.print();
    } catch {
      setPrintNote('目前環境不支援自動呼叫列印，請使用瀏覽器「列印／另存 PDF」即可保存 A4 口袋小抄！');
    }
  };

  const titleHeading = examSnap
    ? `${examSnap.plan.title} · 考前口考口袋小抄`
    : 'Spelling Bee 考前高危字口袋小抄';

  const modalContent = (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="A4 Spelling Bee Prep Cheat Sheet"
      tabIndex={-1}
      data-testid="printable-spelling-prep-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="qv-exam-print-portal fixed inset-0 z-50 flex items-start justify-center bg-[#3B2A1E]/65 p-3 sm:p-5 overflow-y-auto"
    >
      <div className="qv-exam-print-dialog w-full max-w-4xl space-y-3 my-auto">
        {/* Non-print Action Bar */}
        <div className="qv-print-hidden flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#4A3426] bg-white px-4 py-2.5 shadow-lg">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'high-risk', label: '🔥 高危與到期精選' },
                { id: 'self-known', label: '👀 自己勾會待抽考' },
                { id: 'all-target', label: '📋 完整備賽字表（前 150 詞）' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`print-prep-filter-${opt.id}`}
                onClick={() => setFilterMode(opt.id)}
                className={`qv-btn rounded-xl border px-2.5 py-1 text-xs font-extrabold ${
                  filterMode === opt.id
                    ? 'border-[#1C1917] bg-[#1C1917] text-white'
                    : 'border-[#E5DFD3] bg-[#FAF8F4] text-[#57534E]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="print-prep-trigger-btn"
              onClick={handlePrint}
              className="qv-btn inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1C1917] bg-[#F59E0B] px-3.5 py-1.5 text-xs font-extrabold text-[#1C1917]"
            >
              <Printer className="h-4 w-4" />
              <span>列印 ／ 存 A4 PDF ({rows.length} 詞)</span>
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
          <div className="qv-print-hidden rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-3.5 py-2 text-xs font-bold text-[#92400E]">
            {printNote}
          </div>
        )}

        {/* Printable A4 Sheet */}
        <div className="rounded-3xl border-2 border-[#4A3426] bg-white p-5 sm:p-7 shadow-xl space-y-4">
          <div className="border-b-2 border-[#E5DFD3] pb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1917]">
                🐝 {titleHeading}
              </h2>
              <p className="text-xs font-semibold text-[#57534E] mt-0.5">
                {player.displayName || '小朋友'} · 製表日期 {todayKey}
                {examSnap
                  ? ` · 比賽日 ${examSnap.plan.examDate}（倒數 ${Math.max(0, examSnap.daysUntilExam)} 天 · 備戰度 ${examSnap.readinessPct}%）`
                  : ''}
              </p>
            </div>
            <div className="text-right text-[11px] font-bold text-[#78716C]">
              右側 3 格口考框：連續 3 天口頭拼對打滿 ✓✓✓ 就穩過！
            </div>
          </div>

          {rows.length === 0 ? (
            <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-6 text-center space-y-1">
              <p className="font-display text-base font-extrabold text-[#065F46]">
                🎉 這個分類目前沒有待加強的單字喔！
              </p>
              <p className="text-xs font-semibold text-[#047857]">
                可以切換成「📋 完整備賽字表」列印全部範圍，或先進行一次「今日備賽配額」與「多語音口考」。
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {rows.map((row, idx) => {
                const stress = splitSyllablesWithStress(row.item.word, row.item.syllables);
                const origin = SPELLING_ORIGIN_GUIDES[row.item.languageOfOrigin];
                return (
                  <div
                    key={`${row.item.word}-${idx}`}
                    className="rounded-xl border border-[#D6D3D1] p-2.5 flex items-start justify-between gap-2 break-inside-avoid"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-baseline gap-1.5">
                        <span className="font-display text-base font-extrabold text-[#1C1917]">
                          {idx + 1}. {row.item.word}
                        </span>
                        <span className="font-mono text-[11px] text-[#57534E]">
                          (
                          {stress.parts.map((part, si) => {
                            const isStressed = stress.parts.length > 1 && si === stress.stressIndex;
                            return (
                              <React.Fragment key={`${part}-${si}`}>
                                {si > 0 && '·'}
                                <span className={isStressed ? 'font-extrabold underline' : ''}>
                                  {isStressed ? `ˈ${part}` : part}
                                </span>
                              </React.Fragment>
                            );
                          })}
                          )
                        </span>
                      </div>
                      <div className="text-[11px] font-bold text-[#44403C]">
                        {row.zhMeaning ? `${row.zhMeaning} · ` : ''}
                        <span className="font-medium text-[#57534E]">{row.item.definition}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-[#78716C]">
                        <span>{row.tagZh}</span>
                        {row.missedCount > 0 && (
                          <span className="text-[#DC2626]">曾錯 {row.missedCount} 次</span>
                        )}
                        {!row.item.isUnenrichedCustom && (
                          <span>
                            {origin.emoji} {origin.zhLabel}
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      className="shrink-0 flex items-center gap-1 pt-0.5 text-sm font-mono text-[#57534E]"
                      aria-label="3 oral check boxes"
                    >
                      <span>☐</span>
                      <span>☐</span>
                      <span>☐</span>
                    </div>
                  </div>
                );
              })}
            </div>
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
