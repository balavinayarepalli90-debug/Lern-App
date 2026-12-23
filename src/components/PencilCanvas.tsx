import React, { useEffect, useRef, useState } from 'react';
import { Eraser, PenTool, Undo2 } from 'lucide-react';

interface PencilCanvasProps {
  width?: number;
  height?: number;
  defaultColor?: string;
  placeholderLabel?: string;
  backgroundStyle?: 'grid' | 'lined' | 'transparent';
  className?: string;
  testId?: string;
}

interface Stroke {
  color: string;
  width: number;
  points: { x: number; y: number }[];
}

export const PencilCanvas: React.FC<PencilCanvasProps> = ({
  width = 620,
  height = 170,
  defaultColor = '#C62828',
  placeholderLabel = 'Stylus / Mouse drawing layer',
  backgroundStyle = 'grid',
  className = '',
  testId,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke | null>(null);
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

  const resolveStrokeColor = (rawColor: string, darkMode: boolean) => {
    if (!darkMode) return rawColor;
    if (rawColor.toUpperCase() === '#292524') return '#F2EFE9';
    if (rawColor.toUpperCase() === '#C62828') return '#F06A6A';
    return rawColor;
  };

  const redraw = (list: Stroke[], current?: Stroke | null, darkMode = isDark) => {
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
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    const stroke: Stroke = {
      color: penColor,
      width: e.pointerType === 'pen' ? 2.2 : 2.6,
      points: [pt],
    };
    activeStrokeRef.current = stroke;
    setDrawing(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing || !activeStrokeRef.current) return;
    const pt = getPoint(e);
    activeStrokeRef.current.points.push(pt);
    redraw(strokes, activeStrokeRef.current, isDark);
  };

  const finishStroke = () => {
    if (!drawing || !activeStrokeRef.current) return;
    const finished = activeStrokeRef.current;
    activeStrokeRef.current = null;
    setDrawing(false);
    setStrokes((prev) => [...prev, finished]);
  };

  const bgClass =
    backgroundStyle === 'grid'
      ? 'exam-grid-paper bg-[#FDFCF9] dark:bg-[#22201C] print:bg-white'
      : backgroundStyle === 'lined'
      ? 'exam-ruled-lines bg-[#FDFCF9] dark:bg-[#22201C] print:bg-white'
      : 'bg-transparent';

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="no-print flex items-center justify-between gap-2 text-[11px] text-[#6B655F] dark:text-[#B0AA9F]">
        <span className="inline-flex items-center gap-1.5">
          <PenTool className="w-3 h-3" />
          <span>{placeholderLabel}</span>
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPenColor('#292524')}
            aria-label="Use charcoal ink pen"
            className={`px-2 py-0.5 rounded border text-[10px] font-medium transition-colors ${
              penColor === '#292524'
                ? 'border-[#292524] bg-[#292524] text-white dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141412]'
                : 'border-[#EAE2D8] dark:border-[#322F29] bg-white dark:bg-[#1D1C19] text-[#292524] dark:text-[#F2EFE9]'
            }`}
          >
            Ink
          </button>
          <button
            type="button"
            onClick={() => setPenColor('#C62828')}
            aria-label="Use classic red pen"
            className={`px-2 py-0.5 rounded border text-[10px] font-medium transition-colors ${
              penColor === '#C62828'
                ? 'border-[#C62828] bg-[#C62828] text-white dark:border-[#D84040] dark:bg-[#D84040]'
                : 'border-[#EAE2D8] dark:border-[#322F29] bg-white dark:bg-[#1D1C19] text-[#C62828] dark:text-[#F06A6A]'
            }`}
          >
            Red Pen
          </button>
          <button
            type="button"
            onClick={() => setStrokes((s) => s.slice(0, -1))}
            disabled={strokes.length === 0}
            aria-label="Undo last stroke"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-1 rounded border border-[#EAE2D8] dark:border-[#322F29] bg-white dark:bg-[#1D1C19] text-[#6B655F] dark:text-[#B0AA9F] hover:text-[#292524] dark:hover:text-[#F2EFE9] disabled:opacity-40"
          >
            <Undo2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => setStrokes([])}
            disabled={strokes.length === 0}
            aria-label="Clear drawing canvas"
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
        data-testid={testId}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        className={`w-full rounded border border-[#EAE2D8] dark:border-[#322F29] touch-none cursor-crosshair block ${bgClass}`}
      />
    </div>
  );
};
