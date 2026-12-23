/**
 * Pure stroke helpers for PencilCanvas / Whiteboard freehand drawing.
 * Kept separate so unit tests can assert pointer drawing + Clear without DOM.
 */

export interface DrawPoint {
  x: number;
  y: number;
}

export interface DrawStroke {
  color: string;
  width: number;
  points: DrawPoint[];
}

export function createStroke(
  color: string,
  width: number,
  start: DrawPoint
): DrawStroke {
  return { color, width, points: [start] };
}

export function appendPoint(stroke: DrawStroke, point: DrawPoint): DrawStroke {
  return { ...stroke, points: [...stroke.points, point] };
}

export function commitStroke(strokes: DrawStroke[], active: DrawStroke | null): DrawStroke[] {
  if (!active || active.points.length === 0) return strokes;
  return [...strokes, active];
}

export function clearStrokes(): DrawStroke[] {
  return [];
}

export function undoLastStroke(strokes: DrawStroke[]): DrawStroke[] {
  if (strokes.length === 0) return strokes;
  return strokes.slice(0, -1);
}

/** Map client pointer coords into canvas bitmap space. */
export function pointerToCanvasPoint(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  canvasWidth: number,
  canvasHeight: number
): DrawPoint {
  const scaleX = rect.width === 0 ? 1 : canvasWidth / rect.width;
  const scaleY = rect.height === 0 ? 1 : canvasHeight / rect.height;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  };
}
