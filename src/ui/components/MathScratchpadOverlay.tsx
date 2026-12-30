import React, { useEffect, useRef, useState } from 'react';
import { Eraser, Hand, PenTool, RotateCcw, Trash2, X } from 'lucide-react';
import { useIsChildZh } from '../i18n/ChildLangContext';

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  points: Point[];
  color: string;
  width: number;
  erase: boolean;
}

interface MathScratchpadOverlayProps {
  /** Changes whenever the student moves to a new problem; auto-clears when resetKey changes */
  resetKey: string;
  /** Optional bilingual label mode (defaults to ChildLangContext) */
  language?: 'en' | 'zh';
  /** Monotonic signal incremented when the Math Step Coach opens the scratchpad automatically */
  openSignal?: number;
  /** Compact toggle button styling */
  className?: string;
}

const INK_COLORS = [
  { id: 'cocoa', label: '深棕筆', hex: '#4A3426' },
  { id: 'blue', label: '藍筆', hex: '#2563EB' },
  { id: 'red', label: '紅筆', hex: '#DC2626' },
] as const;

const PEN_SIZES = [
  { id: 'fine', labelZh: '細', labelEn: 'S', width: 2.5 },
  { id: 'medium', labelZh: '中', labelEn: 'M', width: 4 },
  { id: 'bold', labelZh: '粗', labelEn: 'L', width: 7 },
] as const;

export const MathScratchpadOverlay: React.FC<MathScratchpadOverlayProps> = ({
  resetKey,
  language,
  openSignal = 0,
  className = '',
}) => {
  const ctxIsZh = useIsChildZh();
  const effectiveLang: 'en' | 'zh' = language ?? (ctxIsZh ? 'zh' : 'en');
  const [open, setOpen] = useState(false);
  const [color, setColor] = useState<string>(INK_COLORS[0].hex);
  const [penWidth, setPenWidth] = useState<number>(PEN_SIZES[1].width);
  const [eraserMode, setEraserMode] = useState(false);
  const [penOnlyMode, setPenOnlyMode] = useState(false);
  const [penDetected, setPenDetected] = useState(false);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef<Stroke | null>(null);
  const activePointerIdRef = useRef<number | null>(null);

  // Auto-clear strokes when advancing to the next question
  useEffect(() => {
    setStrokes([]);
    drawingRef.current = null;
    activePointerIdRef.current = null;
  }, [resetKey]);

  const prevOpenSignalRef = useRef(openSignal);

  // Auto-open scratchpad only when openSignal strictly increments on the active question
  useEffect(() => {
    if (openSignal > prevOpenSignalRef.current) {
      setOpen(true);
    }
    prevOpenSignalRef.current = openSignal;
  }, [openSignal]);

  const redrawCanvas = (allStrokes: Stroke[], liveStroke: Stroke | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle warm notebook graph grid
    ctx.save();
    ctx.strokeStyle = 'rgba(180, 160, 138, 0.22)';
    ctx.lineWidth = 1;
    const step = 28;
    for (let x = step; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = step; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();

    const list = liveStroke ? [...allStrokes, liveStroke] : allStrokes;
    for (const s of list) {
      if (s.points.length === 0) continue;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = s.width;
      ctx.strokeStyle = s.erase ? '#FFFDF8' : s.color;
      ctx.beginPath();
      ctx.moveTo(s.points[0].x, s.points[0].y);
      if (s.points.length === 1) {
        ctx.lineTo(s.points[0].x + 0.5, s.points[0].y + 0.5);
      } else {
        for (let i = 1; i < s.points.length; i += 1) {
          ctx.lineTo(s.points[i].x, s.points[i].y);
        }
      }
      ctx.stroke();
      ctx.restore();
    }
  };

  useEffect(() => {
    if (!open) return;
    redrawCanvas(strokes, drawingRef.current);
  }, [open, strokes]);

  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
    const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    // Auto-enable Apple Pencil palm rejection upon first stylus input
    if (e.pointerType === 'pen') {
      if (!penDetected) setPenDetected(true);
      if (!penOnlyMode) setPenOnlyMode(true);
    } else if (penOnlyMode && e.pointerType === 'touch') {
      // Ignore palm/finger touches when stylus palm-rejection lock is active
      return;
    }

    // Prevent secondary palm contacts from hijacking an active stroke
    if (activePointerIdRef.current !== null && activePointerIdRef.current !== e.pointerId) {
      return;
    }

    e.preventDefault();
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events in tests
    }
    const pt = getLocalPoint(e);
    const live: Stroke = {
      points: [pt],
      color,
      width: eraserMode ? 18 : penWidth,
      erase: eraserMode,
    };
    drawingRef.current = live;
    redrawCanvas(strokes, live);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    if (activePointerIdRef.current !== null && activePointerIdRef.current !== e.pointerId) {
      return;
    }
    e.preventDefault();
    const pt = getLocalPoint(e);
    drawingRef.current.points.push(pt);
    redrawCanvas(strokes, drawingRef.current);
  };

  const finishStroke = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (
      e &&
      activePointerIdRef.current !== null &&
      activePointerIdRef.current !== e.pointerId
    ) {
      return;
    }
    activePointerIdRef.current = null;
    if (!drawingRef.current) return;
    const finished = drawingRef.current;
    drawingRef.current = null;
    setStrokes((prev) => [...prev, finished]);
  };

  const cancelStroke = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (
      e &&
      activePointerIdRef.current !== null &&
      activePointerIdRef.current !== e.pointerId
    ) {
      return;
    }
    activePointerIdRef.current = null;
    if (!drawingRef.current) return;
    drawingRef.current = null;
    redrawCanvas(strokes, null);
  };

  const isZh = effectiveLang === 'zh';

  return (
    <div className={className}>
      <div className="flex items-center justify-end">
        <button
          type="button"
          data-testid="math-scratchpad-toggle"
          onClick={() => setOpen((v) => !v)}
          className={`qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 px-3.5 py-2 text-xs sm:text-sm font-extrabold transition-colors ${
            open
              ? 'border-[#4A3426] bg-[#FEF3C7] text-[#92400E]'
              : 'border-[#E5DFD3] bg-white text-[#4A3426] hover:border-[#4A3426]'
          }`}
        >
          <PenTool className="h-4 w-4 text-[#D97706]" />
          <span>
            {open
              ? isZh
                ? '收合計算紙'
                : 'Hide Scratchpad'
              : isZh
                ? '打開計算紙'
                : 'Scratchpad'}
          </span>
        </button>
      </div>

      {open && (
        <div
          data-testid="math-scratchpad-panel"
          className="mt-2.5 rounded-2xl border-2 border-[#4A3426] bg-[#FFFDF8] p-3 space-y-2.5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {INK_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={c.label}
                  onClick={() => {
                    setColor(c.hex);
                    setEraserMode(false);
                  }}
                  className={`qv-btn inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 ${
                    !eraserMode && color === c.hex
                      ? 'border-[#4A3426] bg-[#FEF3C7]'
                      : 'border-[#E7E2D8] bg-white'
                  }`}
                >
                  <span
                    className="h-5 w-5 rounded-full border border-black/20"
                    style={{ backgroundColor: c.hex }}
                  />
                </button>
              ))}

              {/* Pen Width Selector */}
              <div
                className="inline-flex items-center gap-1 rounded-xl border border-[#E7E2D8] bg-white p-1"
                role="group"
                aria-label={isZh ? '筆刷粗細' : 'Pen width'}
              >
                {PEN_SIZES.map((sz) => (
                  <button
                    key={sz.id}
                    type="button"
                    data-testid={`math-scratchpad-size-${sz.id}`}
                    aria-pressed={!eraserMode && penWidth === sz.width}
                    onClick={() => {
                      setPenWidth(sz.width);
                      setEraserMode(false);
                    }}
                    className={`qv-btn min-h-[36px] min-w-[34px] rounded-lg px-2 text-xs font-extrabold transition-colors ${
                      !eraserMode && penWidth === sz.width
                        ? 'bg-[#4A3426] text-white'
                        : 'text-[#57534E] hover:bg-[#FAF7F2]'
                    }`}
                  >
                    {isZh ? sz.labelZh : sz.labelEn}
                  </button>
                ))}
              </div>

              <button
                type="button"
                aria-label={isZh ? '橡皮擦' : 'Eraser'}
                onClick={() => setEraserMode((v) => !v)}
                className={`qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-xl border-2 px-3 text-xs font-extrabold ${
                  eraserMode
                    ? 'border-[#4A3426] bg-[#FEE2E2] text-[#B91C1C]'
                    : 'border-[#E7E2D8] bg-white text-[#57534E]'
                }`}
              >
                <Eraser className="h-4 w-4" />
                <span>{isZh ? '橡皮擦' : 'Erase'}</span>
              </button>

              <button
                type="button"
                data-testid="palm-rejection-toggle"
                aria-pressed={penOnlyMode}
                onClick={() => setPenOnlyMode((v) => !v)}
                title={
                  isZh
                    ? '開啟後忽略手掌與手指誤觸，僅接受 Apple Pencil／手寫筆'
                    : 'Ignore palm/finger touches when writing with Apple Pencil'
                }
                className={`qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-xl border-2 px-3 text-xs font-extrabold ${
                  penOnlyMode
                    ? 'border-[#4A3426] bg-[#DBEAFE] text-[#1D4ED8]'
                    : 'border-[#E7E2D8] bg-white text-[#57534E]'
                }`}
              >
                <Hand className="h-4 w-4" />
                <span>
                  {penOnlyMode
                    ? isZh
                      ? '防手掌誤觸：開'
                      : 'Pencil Only'
                    : isZh
                      ? '防誤觸'
                      : 'Palm Guard'}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="math-scratchpad-undo"
                disabled={strokes.length === 0}
                onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#E7E2D8] bg-white px-3 text-xs font-extrabold text-[#57534E] disabled:opacity-40"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isZh ? '復原' : 'Undo'}</span>
              </button>
              <button
                type="button"
                data-testid="math-scratchpad-clear"
                disabled={strokes.length === 0}
                onClick={() => setStrokes([])}
                className="qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-extrabold text-[#DC2626] disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" />
                <span>{isZh ? '清空' : 'Clear'}</span>
              </button>
              <button
                type="button"
                aria-label={isZh ? '關閉計算紙' : 'Close scratchpad'}
                onClick={() => setOpen(false)}
                className="qv-btn inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E7E2D8] bg-white text-[#57534E]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <canvas
            ref={canvasRef}
            width={680}
            height={220}
            data-testid="math-scratchpad-canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={cancelStroke}
            style={{ touchAction: 'none' }}
            className="w-full h-[180px] sm:h-[220px] rounded-xl border border-[#DDD5C7] bg-[#FFFDF8] cursor-crosshair block"
          />
          <p className="text-xs font-semibold text-[#78716C]">
            {penOnlyMode
              ? isZh
                ? '✏️ 已開啟 Apple Pencil 防手掌誤觸模式（忽略手指與手掌碰觸，點上方「防手掌誤觸」可隨時切回手指書寫）'
                : '✏️ Apple Pencil Palm Guard ON (ignores palm/finger touches; tap Pencil Only to allow finger)'
              : isZh
                ? '✏️ 可用手指或 Apple Pencil 列直式與畫圖（感應到 Apple Pencil 會自動開啟防手掌誤觸）'
                : '✏️ Write steps with your finger or Apple Pencil (auto-locks Palm Guard when Apple Pencil touches)'}
          </p>
        </div>
      )}
    </div>
  );
};
