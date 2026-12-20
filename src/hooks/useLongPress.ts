import { useCallback, useRef, useState } from 'react';

export function useLongPress(onLongPress: () => void, delay = 500, moveLimit = 8) {
  const timer = useRef<number | null>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);
  const [holding, setHolding] = useState(false);

  const clear = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    origin.current = null;
    setHolding(false);
  }, []);

  const onPointerDown = useCallback(
    (event: React.PointerEvent) => {
      fired.current = false;
      origin.current = { x: event.clientX, y: event.clientY };
      setHolding(true);
      timer.current = window.setTimeout(() => {
        fired.current = true;
        setHolding(false);
        if (navigator.vibrate) navigator.vibrate(10);
        onLongPress();
      }, delay);
    },
    [delay, onLongPress],
  );

  const onPointerMove = useCallback(
    (event: React.PointerEvent) => {
      if (!origin.current) return;
      const dx = event.clientX - origin.current.x;
      const dy = event.clientY - origin.current.y;
      if (Math.hypot(dx, dy) > moveLimit) clear();
    },
    [clear, moveLimit],
  );

  const onPointerUp = useCallback(() => {
    const wasFired = fired.current;
    clear();
    return wasFired;
  }, [clear]);

  return {
    holding,
    consumedClick: () => fired.current,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: clear,
      onPointerLeave: clear,
    },
  };
}
