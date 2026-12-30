import React, { useEffect, useState } from 'react';
import { Download, PenTool, Trash2, Volume2 } from 'lucide-react';
import { audioService } from '../../core/audio';
import { loadHandwritingSnapshot } from '../../core/handwritingMemoStore';
import type { HandwritingRecord, HandwritingSource } from '../../core/types';

interface HandwritingGalleryCardProps {
  records: readonly HandwritingRecord[];
  title?: string;
  emptyHint?: string;
  maxVisible?: number;
  onDeleteRecord?: (recordId: string, memoId?: string) => void;
}

const SOURCE_LABELS: Record<HandwritingSource, string> = {
  vocab: '詞彙描寫',
  'look-alike': '形近字對比',
  custom: '自訂生字',
  'practice-book': '生字練寫本',
};

const HandwritingThumb: React.FC<{
  record: HandwritingRecord;
  onDelete?: (recordId: string, memoId?: string) => void;
}> = ({ record, onDelete }) => {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    if (!record.memoId) {
      setLoaded(true);
      return;
    }
    void loadHandwritingSnapshot(record.memoId).then((url) => {
      if (!active) return;
      setDataUrl(url);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [record.memoId]);

  const handleDownloadPng = () => {
    if (!dataUrl) return;
    try {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `questvault-handwriting-${record.char}-${record.createdAt.slice(0, 10)}.png`;
      a.click();
    } catch {
      // Ignore restricted sandbox downloads
    }
  };

  return (
    <article
      data-testid={`handwriting-gallery-item-${record.id}`}
      className="rounded-2xl border-2 border-[#E5DFD3] bg-[#FFFDF8] p-3 space-y-2 flex flex-col justify-between"
    >
      <div className="space-y-2">
        <div className="relative mx-auto aspect-square w-full max-w-[168px] overflow-hidden rounded-xl border border-[#E5DAC8] bg-[#FFFBEB] flex items-center justify-center">
          {dataUrl ? (
            <img
              src={dataUrl}
              alt={`手寫練習：${record.char}`}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-1 p-2 text-center">
              <span
                className="text-5xl font-black text-[#4A3426]/80 leading-none"
                style={{
                  fontFamily:
                    "'BiauKai', 'DFKai-SB', 'Kaiti TC', 'PingFang TC', 'Noto Sans TC', serif",
                }}
              >
                {record.char}
              </span>
              <span className="text-[10px] font-bold text-[#78716C]">
                {loaded ? '縮圖存於原書寫裝置' : '載入字跡…'}
              </span>
            </div>
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between gap-1">
            <span className="font-display text-sm font-extrabold text-[#1C1917] truncate">
              {record.char}
              {record.compareChar ? ` vs ${record.compareChar}` : ''} · {record.word}
            </span>
            <button
              type="button"
              aria-label={`朗讀 ${record.word}`}
              onClick={() => audioService.speak(record.word, 'zh-TW')}
              className="qv-btn inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E5DFD3] bg-white text-[#2563EB]"
            >
              <Volume2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1 text-[10px] font-extrabold">
            <span className="rounded-full bg-[#FEF3C7] text-[#92400E] px-2 py-0.5">
              {SOURCE_LABELS[record.source] ?? '手寫練習'}
            </span>
            <span className="rounded-full bg-[#F3EFE7] text-[#57534E] px-2 py-0.5 tabular-nums">
              {record.strokeCount} 筆 · {record.createdAt.slice(5, 10)}
            </span>
          </div>
        </div>
      </div>

      {(dataUrl || onDelete) && (
        <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-[#F3EFE7]">
          {dataUrl && (
            <button
              type="button"
              aria-label={`下載 ${record.char} 手寫圖檔`}
              onClick={handleDownloadPng}
              className="qv-btn inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#E5DFD3] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#57534E]"
            >
              <Download className="h-3 w-3 text-[#2563EB]" />
              <span>下載</span>
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              data-testid={`handwriting-delete-${record.id}`}
              aria-label={`刪除 ${record.char} 手寫紀錄`}
              onClick={() => onDelete(record.id, record.memoId)}
              className="qv-btn inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}
    </article>
  );
};

export const HandwritingGalleryCard: React.FC<HandwritingGalleryCardProps> = ({
  records,
  title = '中文米字格手寫作品牆',
  emptyHint = '在中文生字、形近字或練寫本完成第 3 步「盲寫自我比對」後，親筆字跡會自動收藏在這裡讓爸媽欣賞！',
  maxVisible = 8,
  onDeleteRecord,
}) => {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? records : records.slice(0, maxVisible);

  return (
    <section
      data-testid="handwriting-gallery-section"
      className="qv-surface rounded-3xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="inline-flex items-center gap-2 font-display text-lg sm:text-xl font-extrabold text-[#1C1917]">
          <PenTool className="h-5 w-5 text-[#D97706]" />
          <span>
            {title}（{records.length}）
          </span>
        </h2>
        {records.length > maxVisible && (
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="qv-btn min-h-[36px] rounded-xl border border-[#E5DFD3] bg-[#FAF7F2] px-3 py-1 text-xs font-extrabold text-[#57534E]"
          >
            {showAll ? '只看最新' : `顯示全部 ${records.length} 張`}
          </button>
        )}
      </div>

      {records.length === 0 ? (
        <p className="rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] p-4 text-xs sm:text-sm font-semibold text-[#57534E]">
          {emptyHint}
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {shown.map((rec) => (
            <HandwritingThumb key={rec.id} record={rec} onDelete={onDeleteRecord} />
          ))}
        </div>
      )}
    </section>
  );
};
