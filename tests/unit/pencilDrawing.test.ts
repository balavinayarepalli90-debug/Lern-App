import { describe, expect, it } from 'vitest';
import {
  appendPoint,
  clearStrokes,
  commitStroke,
  createStroke,
  pointerToCanvasPoint,
  undoLastStroke,
} from '@/lib/pencilDrawing';

describe('PencilCanvas pointer drawing state', () => {
  it('builds strokes from pointerdown/move and Clear resets them', () => {
    let strokes = clearStrokes();
    expect(strokes).toEqual([]);

    // pointerdown
    let active = createStroke('#292524', 2.6, { x: 10, y: 12 });
    expect(active.points).toHaveLength(1);

    // pointermove
    active = appendPoint(active, { x: 18, y: 20 });
    active = appendPoint(active, { x: 26, y: 28 });
    expect(active.points).toHaveLength(3);

    // pointerup
    strokes = commitStroke(strokes, active);
    expect(strokes).toHaveLength(1);
    expect(strokes[0].points.at(-1)).toEqual({ x: 26, y: 28 });

    // Clear button
    strokes = clearStrokes();
    expect(strokes).toEqual([]);
  });

  it('maps pointer client coords into canvas bitmap space', () => {
    const pt = pointerToCanvasPoint(
      150,
      80,
      { left: 100, top: 40, width: 200, height: 100 },
      400,
      200
    );
    expect(pt).toEqual({ x: 100, y: 80 });
  });

  it('undo removes only the last committed stroke', () => {
    const a = createStroke('#C62828', 2, { x: 0, y: 0 });
    const b = createStroke('#292524', 2, { x: 1, y: 1 });
    let strokes = commitStroke([], a);
    strokes = commitStroke(strokes, b);
    strokes = undoLastStroke(strokes);
    expect(strokes).toHaveLength(1);
    expect(strokes[0].color).toBe('#C62828');
  });
});
