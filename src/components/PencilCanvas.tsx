import React, { useEffect, useRef, useState } from 'react';
import { Eraser, PenTool, Undo2 } from 'lucide-react';
import {
  appendPoint,
  clearStrokes,
  commitStroke,
  createStroke,
  pointerToCanvasPoint,
  undoLastStroke,
  type DrawStroke,
} from '../lib/pencilDrawing';

interface PencilCanvasProps {
  width?: number;
  height?: number;
  defaultColor?: string;
  placeholderLabel?: string;
  inkLabel?: string;
  redPenLabel?: string;
  backgroundStyle?: 'grid' | 'lined' | 'transparent';
  className?: string;
  testId?: string;
  /** Bumping this key clears all strokes (e.g. Whiteboard Reset). */
  clearVersion?: number;
}

export const PencilCanvas: React.FC<PencilCanvasProps> = ({
  width = 620,
  height = 170,
  defaultColor = '#B4432E',
  placeholderLabel = 'Stylus / Mouse drawing layer',
  inkLabel = 'Ink',
  redPenLabel = 'Red Pen',
  backgroundStyle = 'grid',
  className = '',
  testId,
  clearVersion = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [strokes, setStrokes] = useState<DrawStroke[]>([]);
  const activeStrokeRef = useRef<DrawStroke | null>(null);
  const [penColor, setPenColor] = useState(defaultColor);
  const [drawing, setDrawing] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const syncTheme = () => setIsDark(root.classList.contains('dark'));
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setStrokes(clearStrokes());
    activeStrokeRef.current = null;
    setDrawing(false);
  }, [clearVersion]);

  const resolveStrokeColor = (rawColor: string, darkMode: boolean) => {
    if (!darkMode) return rawColor;
    if (rawColor.toUpperCase() === '#292524') return '#F2EFE9';
    if (rawColor.toUpperCase() === '#B4432E') return '#F06A6A';
    return rawColor;
  };

  const redraw = (list: DrawStroke[], current?: DrawStroke | null, darkMode = isDark) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const all = current ? [...list, current] : list;
    for (const stroke of all) {
      if (stroke.points.length < 2) continue;
      ctx.beginPath();
      ctx.strokeStyle = resolveStrokeColor(stroke.color, darkMode);
      ctx.lineWidth = stroke.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      ctx.stroke();
    }
  };

  useEffect(() => {
    redraw(strokes, activeStrokeRef.current, isDark);
  }, [strokes, isDark]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return pointerToCanvasPoint(e.clientX, e.clientY, rect, canvas.width, canvas.height);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    const stroke = createStroke(penColor, e.pointerType === 'pen' ? 2.2 : 2.6, pt);
    activeStrokeRef.current = stroke;
    setDrawing(true);
    redraw(strokes, stroke, isDark);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing || !activeStrokeRef.current) return;
    const pt = getPoint(e);
    activeStrokeRef.current = appendPoint(activeStrokeRef.current, pt);
    redraw(strokes, activeStrokeRef.current, isDark);
  };

  const finishStroke = () => {
    if (!drawing || !activeStrokeRef.current) return;
    const finished = activeStrokeRef.current;
    activeStrokeRef.current = null;
    setDrawing(false);
    setStrokes((prev) => commitStroke(prev, finished));
  };

  const handleClear = () => {
    activeStrokeRef.current = null;
    setDrawing(false);
    setStrokes(clearStrokes());
  };

  const bgClass =
    backgroundStyle === 'grid'
      ? 'exam-grid-paper bg-[#FDFCF9] dark:bg-[#22201C] print:bg-white'
      : backgroundStyle === 'lined'
        ? 'exam-ruled-lines bg-[#FDFCF9] dark:bg-[#22201C] print:bg-white'
        : 'bg-transparent';

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="no-print flex flex-wrap items-center justify-between gap-x-2 gap-y-2 text-[11px] text-[#6B655F] dark:text-[#B0AA9F]">
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <PenTool className="w-3 h-3 shrink-0" />
          <span className="truncate">{placeholderLabel}</span>
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPenColor('#292524')}
            aria-label={inkLabel}
            className={`min-h-[44px] px-2 rounded border text-[10px] font-medium transition-colors ${
              penColor === '#292524'
                ? 'border-[#292524] bg-[#292524] text-white dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141412]'
                : 'border-[#EAE2D8] dark:border-[#322F29] bg-white dark:bg-[#1D1C19] text-[#292524] dark:text-[#F2EFE9]'
            }`}
          >
            {inkLabel}
          </button>
          <button
            type="button"
            onClick={() => setPenColor('#B4432E')}
            aria-label={redPenLabel}
            className={`min-h-[44px] px-2 rounded border text-[10px] font-medium transition-colors ${
              penColor === '#B4432E'
                ? 'border-[#B4432E] bg-[#B4432E] text-white dark:border-[#D84040] dark:bg-[#D84040]'
                : 'border-[#EAE2D8] dark:border-[#322F29] bg-white dark:bg-[#1D1C19] text-[#B4432E] dark:text-[#F06A6A]'
            }`}
          >
            {redPenLabel}
          </button>
          <button
            type="button"
            onClick={() => setStrokes((s) => undoLastStroke(s))}
            disabled={strokes.length === 0}
            aria-label="Undo last stroke"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-1 rounded border border-[#EAE2D8] dark:border-[#322F29] bg-white dark:bg-[#1D1C19] text-[#6B655F] dark:text-[#B0AA9F] hover:text-[#292524] dark:hover:text-[#F2EFE9] disabled:opacity-40"
          >
            <Undo2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={strokes.length === 0}
            aria-label="Clear drawing canvas"
            data-testid={testId ? `${testId}-clear` : 'pencil-clear'}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-1 rounded border border-[#EAE2D8] dark:border-[#322F29] bg-white dark:bg-[#1D1C19] text-[#6B655F] dark:text-[#B0AA9F] hover:text-[#292524] dark:hover:text-[#F2EFE9] disabled:opacity-40"
          >
            <Eraser className="w-3 h-3" />
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        data-testid={testId ?? 'pencil-canvas'}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        className={`w-full rounded border border-[#EAE2D8] dark:border-[#322F29] touch-none cursor-crosshair block ${bgClass}`}
      />
    </div>
  );
};
