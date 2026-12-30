import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Eye,
  Hand,
  PenTool,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { audioService } from '../../core/audio';
import {
  renderHandwritingSnapshotDataUrl,
  saveHandwritingSnapshot,
} from '../../core/handwritingMemoStore';
import type { HandwritingRecord, HandwritingSource } from '../../core/types';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { RubyWord } from './RubyWord';

export interface HandwritingCharItem {
  char: string;
  zhuyin?: string;
  word: string;
  wordZhuyin?: string;
  meaning: string;
  /** Optional partner character for side-by-side look-alike comparison practice (e.g., 己 vs 已) */
  comparePair?: {
    char: string;
    zhuyin?: string;
    word: string;
    wordZhuyin?: string;
    meaning: string;
  };
}

interface ChineseHandwritingPracticeProps {
  open: boolean;
  title: string;
  items: HandwritingCharItem[];
  showZhuyin: boolean;
  source?: HandwritingSource;
  onClose: () => void;
  onCompleteSet?: (practicedChars: string[]) => void;
  onSaveSnapshot?: (record: HandwritingRecord) => void;
}

type TraceStage = 'trace-heavy' | 'trace-light' | 'blind-write';

interface Point {
  x: number;
  y: number;
}

const BRUSH_WIDTHS = [
  { id: 'fine', label: '細筆', width: 8 },
  { id: 'medium', label: '中筆', width: 11 },
  { id: 'bold', label: '毛筆', width: 15 },
] as const;

const STAGE_META: Record<
  TraceStage,
  { stepNum: number; label: string; hint: string; guideOpacity: number }
> = {
  'trace-heavy': {
    stepNum: 1,
    label: '第 1 步：看範字描紅',
    hint: '跟著淡灰字模慢慢描一遍，感受筆畫位置！',
    guideOpacity: 0.34,
  },
  'trace-light': {
    stepNum: 2,
    label: '第 2 步：淡淡提示臨摹',
    hint: '字模變淡了，試著靠記憶順著寫出來！',
    guideOpacity: 0.12,
  },
  'blind-write': {
    stepNum: 3,
    label: '第 3 步：盲寫自我比對',
    hint: '憑印象自己寫一遍，再按「揭曉對照」疊上紅字檢查（完成會自動收藏進手寫作品牆）！',
    guideOpacity: 0,
  },
};

function drawMiZiGeCanvas(
  canvas: HTMLCanvasElement | null,
  allStrokes: Point[][],
  live: Point[] | null,
  brushWidth: number,
): void {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Mi-zi-ge (米字格) practice grid
  ctx.save();
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(w / 2, 0);
  ctx.lineTo(w / 2, h);
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.moveTo(0, 0);
  ctx.lineTo(w, h);
  ctx.moveTo(w, 0);
  ctx.lineTo(0, h);
  ctx.stroke();
  ctx.restore();

  const list = live ? [...allStrokes, live] : allStrokes;
  for (const pts of list) {
    if (pts.length === 0) continue;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brushWidth;
    ctx.strokeStyle = '#4A3426';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 1) {
      ctx.lineTo(pts[0].x + 0.5, pts[0].y + 0.5);
    } else {
      for (let i = 1; i < pts.length; i += 1) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
    }
    ctx.stroke();
    ctx.restore();
  }
}

export const ChineseHandwritingPractice: React.FC<ChineseHandwritingPracticeProps> = ({
  open,
  title,
  items,
  showZhuyin,
  source = 'vocab',
  onClose,
  onCompleteSet,
  onSaveSnapshot,
}) => {
  const dialogRef = useDialogA11y<HTMLDivElement>({ open, onClose });
  const [charIdx, setCharIdx] = useState(0);
  const [stage, setStage] = useState<TraceStage>('trace-heavy');
  const [revealedCompare, setRevealedCompare] = useState(false);
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const [compareStrokes, setCompareStrokes] = useState<Point[][]>([]);
  const [strokeOrder, setStrokeOrder] = useState<Array<'primary' | 'compare'>>([]);
  const [brushWidth, setBrushWidth] = useState<number>(BRUSH_WIDTHS[1].width);
  const [penOnlyMode, setPenOnlyMode] = useState(false);
  const [completedAll, setCompletedAll] = useState(false);
  const [savedCount, setSavedCount] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const compareCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<Point[] | null>(null);
  const activeCompareStrokeRef = useRef<Point[] | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const activeComparePointerIdRef = useRef<number | null>(null);
  const completedSentRef = useRef(false);

  const safeItems = items.slice(0, 8);
  const current = safeItems[charIdx] ?? safeItems[0];
  const hasComparePair = Boolean(current?.comparePair);

  useEffect(() => {
    if (!open) return;
    setCharIdx(0);
    setStage('trace-heavy');
    setRevealedCompare(false);
    setStrokes([]);
    setCompareStrokes([]);
    setStrokeOrder([]);
    setCompletedAll(false);
    setSavedCount(0);
    activeStrokeRef.current = null;
    activeCompareStrokeRef.current = null;
    activePointerIdRef.current = null;
    activeComparePointerIdRef.current = null;
    completedSentRef.current = false;
  }, [open, title]);

  useEffect(() => {
    if (!open || completedAll) return;
    drawMiZiGeCanvas(canvasRef.current, strokes, activeStrokeRef.current, brushWidth);
  }, [open, strokes, completedAll, charIdx, stage, brushWidth]);

  useEffect(() => {
    if (!open || completedAll || !hasComparePair) return;
    drawMiZiGeCanvas(
      compareCanvasRef.current,
      compareStrokes,
      activeCompareStrokeRef.current,
      brushWidth,
    );
  }, [open, compareStrokes, completedAll, charIdx, stage, hasComparePair, brushWidth]);

  if (!open || !current) return null;

  const stageMeta = STAGE_META[stage];

  const getPt = (
    canvas: HTMLCanvasElement | null,
    e: React.PointerEvent<HTMLCanvasElement>,
  ): Point => {
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = rect.width > 0 ? canvas.width / rect.width : 1;
    const sy = rect.height > 0 ? canvas.height / rect.height : 1;
    return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy };
  };

  const makePointerHandlers = (slot: 'primary' | 'compare') => {
    const isPrimary = slot === 'primary';
    const cRef = isPrimary ? canvasRef : compareCanvasRef;
    const liveRef = isPrimary ? activeStrokeRef : activeCompareStrokeRef;
    const ptrRef = isPrimary ? activePointerIdRef : activeComparePointerIdRef;
    const getList = () => (isPrimary ? strokes : compareStrokes);
    const setList = isPrimary ? setStrokes : setCompareStrokes;

    return {
      onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (e.pointerType === 'pen') {
          if (!penOnlyMode) setPenOnlyMode(true);
        } else if (penOnlyMode && e.pointerType === 'touch') {
          return;
        }
        if (ptrRef.current !== null && ptrRef.current !== e.pointerId) return;
        e.preventDefault();
        ptrRef.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore synthetic test events
        }
        const pt = getPt(cRef.current, e);
        liveRef.current = [pt];
        drawMiZiGeCanvas(cRef.current, getList(), liveRef.current, brushWidth);
      },
      onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (!liveRef.current) return;
        if (ptrRef.current !== null && ptrRef.current !== e.pointerId) return;
        e.preventDefault();
        liveRef.current.push(getPt(cRef.current, e));
        drawMiZiGeCanvas(cRef.current, getList(), liveRef.current, brushWidth);
      },
      onPointerUp: (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (ptrRef.current !== null && ptrRef.current !== e.pointerId) return;
        ptrRef.current = null;
        if (!liveRef.current) return;
        const done = liveRef.current;
        liveRef.current = null;
        setList((prev) => [...prev, done]);
        setStrokeOrder((prev) => [...prev, slot]);
      },
      onPointerCancel: (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (ptrRef.current !== null && ptrRef.current !== e.pointerId) return;
        ptrRef.current = null;
        if (!liveRef.current) return;
        liveRef.current = null;
        drawMiZiGeCanvas(cRef.current, getList(), null, brushWidth);
      },
    };
  };

  const primaryHandlers = makePointerHandlers('primary');
  const compareHandlers = makePointerHandlers('compare');

  const persistBlindWriteIfAvailable = () => {
    if (stage !== 'blind-write' || !onSaveSnapshot || strokes.length === 0) return;
    const nowIso = new Date().toISOString();
    const id = `hw-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const memoId = `hw-memo-${id}`;
    const dataUrl = renderHandwritingSnapshotDataUrl(strokes, current.char, 280, 240, brushWidth);
    if (dataUrl) {
      void saveHandwritingSnapshot(memoId, dataUrl);
    }
    const record: HandwritingRecord = {
      id,
      char: current.char,
      word: current.word,
      ...(current.zhuyin ? { zhuyin: current.zhuyin } : {}),
      ...(current.comparePair ? { compareChar: current.comparePair.char } : {}),
      source,
      ...(dataUrl ? { memoId } : {}),
      strokeCount: strokes.length,
      createdAt: nowIso,
    };
    onSaveSnapshot(record);
    setSavedCount((c) => c + 1);

    // If side-by-side compare canvas also has blind-write strokes, archive partner char too
    if (current.comparePair && compareStrokes.length > 0) {
      const pairId = `hw-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}b`;
      const pairMemoId = `hw-memo-${pairId}`;
      const pairDataUrl = renderHandwritingSnapshotDataUrl(
        compareStrokes,
        current.comparePair.char,
        280,
        240,
        brushWidth,
      );
      if (pairDataUrl) {
        void saveHandwritingSnapshot(pairMemoId, pairDataUrl);
      }
      onSaveSnapshot({
        id: pairId,
        char: current.comparePair.char,
        word: current.comparePair.word,
        ...(current.comparePair.zhuyin ? { zhuyin: current.comparePair.zhuyin } : {}),
        compareChar: current.char,
        source,
        ...(pairDataUrl ? { memoId: pairMemoId } : {}),
        strokeCount: compareStrokes.length,
        createdAt: nowIso,
      });
      setSavedCount((c) => c + 1);
    }
  };

  const handleAdvanceStage = () => {
    audioService.playCorrect(stageMeta.stepNum);
    if (stage === 'blind-write') {
      persistBlindWriteIfAvailable();
    }
    setStrokes([]);
    setCompareStrokes([]);
    setStrokeOrder([]);
    setRevealedCompare(false);
    if (stage === 'trace-heavy') {
      setStage('trace-light');
    } else if (stage === 'trace-light') {
      setStage('blind-write');
    } else {
      if (charIdx + 1 < safeItems.length) {
        setCharIdx((i) => i + 1);
        setStage('trace-heavy');
      } else {
        setCompletedAll(true);
        audioService.playChest();
        if (!completedSentRef.current) {
          completedSentRef.current = true;
          const practiced = safeItems.flatMap((it) =>
            it.comparePair ? [it.char, it.comparePair.char] : [it.char],
          );
          onCompleteSet?.(practiced);
        }
      }
    }
  };

  const handleRetryTrace = () => {
    setStrokes([]);
    setCompareStrokes([]);
    setStrokeOrder([]);
    setRevealedCompare(false);
    setStage('trace-heavy');
  };

  const hasAnyStrokes = strokes.length > 0 || compareStrokes.length > 0;
  const canProceed = hasComparePair
    ? strokes.length > 0 && compareStrokes.length > 0
    : strokes.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-testid="chinese-handwriting-modal"
        className={`w-full ${
          hasComparePair ? 'max-w-2xl' : 'max-w-lg'
        } max-h-[92vh] overflow-y-auto rounded-3xl border-2 border-[#4A3426] bg-[#FFFDF8] p-5 sm:p-6 shadow-2xl space-y-4`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-[#4A3426] bg-[#FEF3C7] text-[#B45309]">
              <PenTool className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold text-[#4A3426]">
                {title}
              </h2>
              <p className="text-xs font-bold text-[#78716C]">
                第 {Math.min(charIdx + 1, safeItems.length)} / {safeItems.length} 組 · {stageMeta.label}
                {hasComparePair ? '（形近字雙格對比）' : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="關閉手寫練習"
            onClick={onClose}
            className="qv-btn inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E5DFD3] bg-white text-[#57534E]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {completedAll ? (
          <div
            data-testid="handwriting-complete-banner"
            className="rounded-3xl border-2 border-[#10B981] bg-[#ECFDF5] p-6 text-center space-y-4"
          >
            <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#10B981] text-white">
              <Sparkles className="h-7 w-7" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-xl font-extrabold text-[#065F46]">
                太棒了！完成 {safeItems.length} 組國字手寫練習！
              </h3>
              <p className="text-sm font-semibold text-[#047857]">
                你已經親手寫過：
                {safeItems
                  .map((it) => (it.comparePair ? `${it.char}／${it.comparePair.char}` : it.char))
                  .join('、')}
              </p>
              {savedCount > 0 && (
                <p
                  data-testid="handwriting-saved-notice"
                  className="text-xs font-extrabold text-[#065F46]"
                >
                  ✨ 已自動收藏 {savedCount} 張盲寫成果到「學習進度 → 中文手寫作品牆」給爸媽欣賞！
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="qv-arcade-btn min-h-[48px] w-full rounded-2xl border-2 border-[#4A3426] bg-[#10B981] px-5 py-2.5 font-display text-base font-extrabold text-white"
              style={{ borderBottomColor: '#047857' }}
            >
              完成並返回
            </button>
          </div>
        ) : (
          <>
            {/* Character Info & Audio */}
            {!hasComparePair ? (
              <div className="rounded-2xl border border-[#E7E2D8] bg-[#FAF7F2] px-4 py-3 flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 font-display text-lg font-extrabold text-[#4A3426]">
                    <RubyWord
                      word={current.word}
                      zhuyin={current.wordZhuyin ?? current.zhuyin}
                      showZhuyin={showZhuyin}
                    />
                    <span className="rounded-full bg-[#FEF3C7] border border-[#FDE68A] px-2.5 py-0.5 text-xs font-extrabold text-[#92400E]">
                      練習字：{current.char}
                    </span>
                    <span
                      data-testid="handwriting-stroke-count"
                      className="rounded-full bg-white border border-[#E5DFD3] px-2 py-0.5 text-[11px] font-extrabold text-[#57534E] tabular-nums"
                    >
                      已寫 {strokes.length} 筆
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#57534E]">{current.meaning}</p>
                </div>
                <button
                  type="button"
                  aria-label="朗讀這個詞"
                  onClick={() => audioService.speak(current.word, 'zh-TW')}
                  className="qv-btn inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#E5DFD3] bg-white text-[#2563EB]"
                >
                  <Volume2 className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <div
                data-testid="handwriting-compare-header"
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              >
                {[
                  { item: current, count: strokes.length, tag: '左格主字' },
                  { item: current.comparePair!, count: compareStrokes.length, tag: '右格形近字' },
                ].map(({ item, count, tag }) => (
                  <div
                    key={tag}
                    className="rounded-2xl border border-[#E7E2D8] bg-[#FAF7F2] px-3.5 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5 font-display text-base font-extrabold text-[#4A3426]">
                        <RubyWord
                          word={item.word}
                          zhuyin={item.wordZhuyin ?? item.zhuyin}
                          showZhuyin={showZhuyin}
                        />
                        <span className="rounded-full bg-[#FEF3C7] border border-[#FDE68A] px-2 py-0.5 text-[11px] font-extrabold text-[#92400E]">
                          {item.char} · {count} 筆
                        </span>
                      </div>
                      <p className="text-[11px] font-semibold text-[#57534E] truncate">
                        {item.meaning}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`朗讀 ${item.word}`}
                      onClick={() => audioService.speak(item.word, 'zh-TW')}
                      className="qv-btn inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5DFD3] bg-white text-[#2563EB]"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* 3-Step Indicator */}
            <div className="grid grid-cols-3 gap-1.5 text-center text-xs font-extrabold">
              {(['trace-heavy', 'trace-light', 'blind-write'] as const).map((st) => {
                const active = st === stage;
                const passed = STAGE_META[st].stepNum < stageMeta.stepNum;
                return (
                  <div
                    key={st}
                    className={`rounded-xl border px-2 py-1.5 ${
                      active
                        ? 'border-[#D97706] bg-[#FEF3C7] text-[#92400E]'
                        : passed
                          ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                          : 'border-[#E7E2D8] bg-white text-[#78716C]'
                    }`}
                  >
                    {passed ? '✅ ' : ''}
                    {st === 'trace-heavy' ? '1. 描紅' : st === 'trace-light' ? '2. 淡影' : '3. 盲寫'}
                  </div>
                );
              })}
            </div>

            <p className="text-xs font-bold text-[#92400E] text-center">{stageMeta.hint}</p>

            {/* Mi-zi-ge Writing Canvas(es) */}
            <div
              className={`flex flex-wrap items-center justify-center gap-4 ${
                hasComparePair ? '' : ''
              }`}
            >
              <div className="relative w-[240px] h-[240px] sm:w-[264px] sm:h-[264px] rounded-2xl border-2 border-[#D97706] bg-[#FFFBEB] overflow-hidden select-none">
                {(stageMeta.guideOpacity > 0 || revealedCompare) && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center leading-none"
                    style={{
                      fontFamily:
                        "'BiauKai', 'DFKai-SB', 'Kaiti TC', 'PingFang TC', 'Noto Sans TC', serif",
                      fontSize: '184px',
                      color: revealedCompare
                        ? 'rgba(220, 38, 38, 0.35)'
                        : `rgba(74, 52, 38, ${stageMeta.guideOpacity})`,
                    }}
                  >
                    {current.char}
                  </div>
                )}
                <canvas
                  ref={canvasRef}
                  width={280}
                  height={280}
                  data-testid="handwriting-canvas"
                  onPointerDown={primaryHandlers.onPointerDown}
                  onPointerMove={primaryHandlers.onPointerMove}
                  onPointerUp={primaryHandlers.onPointerUp}
                  onPointerCancel={primaryHandlers.onPointerCancel}
                  style={{ touchAction: 'none' }}
                  className="relative z-10 h-full w-full cursor-crosshair block"
                />
              </div>

              {hasComparePair && current.comparePair && (
                <div className="relative w-[240px] h-[240px] sm:w-[264px] sm:h-[264px] rounded-2xl border-2 border-[#7C3AED] bg-[#FAF5FF] overflow-hidden select-none">
                  {(stageMeta.guideOpacity > 0 || revealedCompare) && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex items-center justify-center leading-none"
                      style={{
                        fontFamily:
                          "'BiauKai', 'DFKai-SB', 'Kaiti TC', 'PingFang TC', 'Noto Sans TC', serif",
                        fontSize: '184px',
                        color: revealedCompare
                          ? 'rgba(220, 38, 38, 0.35)'
                          : `rgba(74, 52, 38, ${stageMeta.guideOpacity})`,
                      }}
                    >
                      {current.comparePair.char}
                    </div>
                  )}
                  <canvas
                    ref={compareCanvasRef}
                    width={280}
                    height={280}
                    data-testid="handwriting-compare-canvas"
                    onPointerDown={compareHandlers.onPointerDown}
                    onPointerMove={compareHandlers.onPointerMove}
                    onPointerUp={compareHandlers.onPointerUp}
                    onPointerCancel={compareHandlers.onPointerCancel}
                    style={{ touchAction: 'none' }}
                    className="relative z-10 h-full w-full cursor-crosshair block"
                  />
                </div>
              )}
            </div>

            {/* Canvas Tools: Brush Size, Palm Guard, Undo, Clear, Reveal */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div
                className="inline-flex items-center gap-1 rounded-xl border border-[#E5DFD3] bg-white p-1"
                role="group"
                aria-label="筆畫粗細"
              >
                {BRUSH_WIDTHS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={brushWidth === b.width}
                    onClick={() => setBrushWidth(b.width)}
                    className={`qv-btn min-h-[36px] rounded-lg px-2.5 text-xs font-extrabold transition-colors ${
                      brushWidth === b.width
                        ? 'bg-[#4A3426] text-white'
                        : 'text-[#57534E] hover:bg-[#FAF7F2]'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                data-testid="handwriting-palm-guard-toggle"
                aria-pressed={penOnlyMode}
                onClick={() => setPenOnlyMode((v) => !v)}
                className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3 text-xs font-extrabold ${
                  penOnlyMode
                    ? 'border-[#4A3426] bg-[#DBEAFE] text-[#1D4ED8]'
                    : 'border-[#E5DFD3] bg-white text-[#57534E]'
                }`}
              >
                <Hand className="h-4 w-4" />
                <span>{penOnlyMode ? '防手掌誤觸：開' : '防手掌誤觸'}</span>
              </button>

              <button
                type="button"
                data-testid="handwriting-undo-btn"
                disabled={!hasAnyStrokes}
                onClick={() => {
                  const lastSlot = strokeOrder[strokeOrder.length - 1];
                  if (lastSlot === 'compare' && compareStrokes.length > 0) {
                    setCompareStrokes((prev) => prev.slice(0, -1));
                    setStrokeOrder((prev) => prev.slice(0, -1));
                  } else if (lastSlot === 'primary' && strokes.length > 0) {
                    setStrokes((prev) => prev.slice(0, -1));
                    setStrokeOrder((prev) => prev.slice(0, -1));
                  } else if (compareStrokes.length > 0) {
                    setCompareStrokes((prev) => prev.slice(0, -1));
                    setStrokeOrder((prev) => prev.slice(0, -1));
                  } else if (strokes.length > 0) {
                    setStrokes((prev) => prev.slice(0, -1));
                    setStrokeOrder((prev) => prev.slice(0, -1));
                  }
                }}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5DFD3] bg-white px-3.5 text-xs font-extrabold text-[#57534E] disabled:opacity-40"
              >
                <RotateCcw className="h-4 w-4" />
                <span>復原一筆</span>
              </button>
              <button
                type="button"
                disabled={!hasAnyStrokes}
                onClick={() => {
                  setStrokes([]);
                  setCompareStrokes([]);
                  setStrokeOrder([]);
                  setRevealedCompare(false);
                }}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 text-xs font-extrabold text-[#DC2626] disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" />
                <span>重寫{hasComparePair ? '這組' : '這字'}</span>
              </button>
              {stage === 'blind-write' && !revealedCompare && (
                <button
                  type="button"
                  data-testid="handwriting-reveal-compare"
                  disabled={!canProceed}
                  onClick={() => setRevealedCompare(true)}
                  className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#2563EB] bg-[#EFF6FF] px-3.5 text-xs font-extrabold text-[#1D4ED8] disabled:opacity-40"
                >
                  <Eye className="h-4 w-4" />
                  <span>揭曉紅字對照</span>
                </button>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {stage === 'blind-write' && revealedCompare ? (
                <>
                  <button
                    type="button"
                    onClick={handleRetryTrace}
                    className="qv-btn flex-1 min-h-[48px] rounded-2xl border-2 border-[#E5DFD3] bg-white px-4 py-2.5 text-sm font-extrabold text-[#57534E]"
                  >
                    差一點，再描一次
                  </button>
                  <button
                    type="button"
                    data-testid="handwriting-next-btn"
                    onClick={handleAdvanceStage}
                    className="qv-arcade-btn flex-1 min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-[#4A3426] bg-[#10B981] px-4 py-2.5 text-sm font-extrabold text-white"
                    style={{ borderBottomColor: '#047857' }}
                  >
                    <Check className="h-4 w-4" />
                    <span>
                      {charIdx + 1 < safeItems.length ? '我寫對了！下一組' : '我寫對了！完成並收藏'}
                    </span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  data-testid="handwriting-next-btn"
                  disabled={!canProceed}
                  onClick={handleAdvanceStage}
                  className={`qv-arcade-btn w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl border-2 px-5 py-2.5 font-display text-base font-extrabold ${
                    canProceed
                      ? 'border-[#4A3426] bg-[#F59E0B] text-[#4A3426]'
                      : 'border-[#DDD5C7] bg-[#EFECE4] text-[#9A948A] cursor-not-allowed'
                  }`}
                  style={canProceed ? { borderBottomColor: '#B45309' } : undefined}
                >
                  <Check className="h-4 w-4" />
                  <span>
                    {stage === 'trace-heavy'
                      ? '描好了！進第 2 步（淡影臨摹）'
                      : stage === 'trace-light'
                        ? '寫好了！進第 3 步（盲寫挑戰）'
                        : '我寫好了！收藏並跳下一組'}
                  </span>
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
