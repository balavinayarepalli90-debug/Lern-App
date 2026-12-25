import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { AppLang } from '../../lib/i18n/appDict';
import { t } from '../../lib/i18n/appDict';
import { loadJSON, loadString, saveJSON, zenoKeys } from '../../lib/zenoStorage';
import { StudyPal } from '../study-pal/StudyPal';
import { useStudyPal } from '../../context/StudyPalContext';
import { STUDY_PAL_META, getStudyPalLine } from '../../lib/studyPal';

type WbTool = 'hand' | 'pen' | 'highlighter' | 'eraser';
type WbPattern = 'blank' | 'dots' | 'ruled';

interface WbStroke {
  tool: WbTool;
  color: string;
  width: number;
  points: { x: number; y: number }[];
}

interface WbCard {
  id: string;
  x: number;
  y: number;
  title: string;
  bullets: string[];
  subject?: string;
}

interface WbState {
  camera: { ox: number; oy: number; zoom: number };
  strokes: WbStroke[];
  cards: WbCard[];
  pattern: WbPattern;
}

const DEFAULT_WB: WbState = {
  camera: { ox: 0, oy: 0, zoom: 1 },
  strokes: [],
  cards: [],
  pattern: 'dots',
};

const INK_COLORS = ['#292524', '#F06449', '#2D6F51'];

function clampZoom(z: number) {
  return Math.max(0.35, Math.min(2.5, z));
}

function readPattern(): WbPattern {
  const saved = loadString('zeno-wb-pattern-v1', '');
  if (saved === 'blank' || saved === 'dots' || saved === 'ruled') return saved;
  return 'dots';
}

function normalizeCard(raw: Partial<WbCard> & { body?: string }): WbCard | null {
  if (!raw || typeof raw.id !== 'string') return null;
  const bullets = Array.isArray(raw.bullets)
    ? raw.bullets.slice(0, 3)
    : typeof raw.body === 'string'
      ? raw.body
          .split(/\n|•/)
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 3)
      : [];
  const filled = bullets.filter(Boolean);
  while (filled.length < 3) filled.push('');
  return {
    id: raw.id,
    x: typeof raw.x === 'number' ? raw.x : 80,
    y: typeof raw.y === 'number' ? raw.y : 80,
    title: typeof raw.title === 'string' ? raw.title : '',
    bullets: filled,
    subject: raw.subject,
  };
}

export interface ZenoWhiteboardProps {
  lang: AppLang;
  globalSubject?: string;
}

export function ZenoWhiteboard({ lang, globalSubject = 'ALL' }: ZenoWhiteboardProps) {
  const { pal } = useStudyPal();
  const [state, setState] = useState<WbState>(() => {
    const raw = loadJSON<WbState & { cards?: Array<Partial<WbCard> & { body?: string }> }>(zenoKeys.wb, DEFAULT_WB);
    if (!raw?.camera) return { ...DEFAULT_WB, pattern: readPattern() };
    return {
      camera: {
        ox: raw.camera.ox || 0,
        oy: raw.camera.oy || 0,
        zoom: clampZoom(raw.camera.zoom || 1),
      },
      strokes: raw.strokes ?? [],
      cards: (raw.cards ?? []).map((c) => normalizeCard(c)).filter((c): c is WbCard => !!c),
      pattern: readPattern() || raw.pattern || 'dots',
    };
  });

  const persist = useCallback((next: WbState) => {
    setState(next);
    saveJSON(zenoKeys.wb, next);
  }, []);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [tool, setTool] = useState<WbTool>('pen');
  const [color, setColor] = useState(INK_COLORS[0]!);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawCursor, setDrawCursor] = useState<{ x: number; y: number } | null>(null);
  const activeStroke = useRef<WbStroke | null>(null);
  const strokeBaseLen = useRef(0);
  const panStart = useRef({ x: 0, y: 0, ox: 0, oy: 0 });
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStart = useRef<{ dist: number; zoom: number; ox: number; oy: number; cx: number; cy: number } | null>(null);
  const [chatOpen, setChatOpen] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const stateRef = useRef(state);
  stateRef.current = state;
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

  const effectiveTool = spaceHeld || tool === 'hand' ? 'hand' : tool;

  useEffect(() => {
    const onPattern = () => {
      setState((prev) => {
        const next = { ...prev, pattern: readPattern() };
        saveJSON(zenoKeys.wb, next);
        return next;
      });
    };
    window.addEventListener('zeno-wb-pattern', onPattern);
    return () => window.removeEventListener('zeno-wb-pattern', onPattern);
  }, []);

  const screenToWorld = useCallback((sx: number, sy: number, cam = stateRef.current.camera) => {
    return { x: (sx - cam.ox) / cam.zoom, y: (sy - cam.oy) / cam.zoom };
  }, []);

  const drawPaper = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const c = state.camera;
      ctx.fillStyle = '#FFF8F0';
      ctx.fillRect(0, 0, w, h);
      const pattern = state.pattern;
      if (pattern === 'blank') return;
      const stepWorld = pattern === 'ruled' ? 32 : 28;
      const step = stepWorld * c.zoom;
      if (step < 8) return;
      const startX = ((c.ox % step) + step) % step;
      const startY = ((c.oy % step) + step) % step;
      if (pattern === 'dots') {
        ctx.fillStyle = '#D8CEC2';
        const r = Math.max(0.9, Math.min(2.1, 1.3 * c.zoom));
        for (let x = startX; x < w; x += step) {
          for (let y = startY; y < h; y += step) {
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        ctx.strokeStyle = '#E8DFD4';
        ctx.lineWidth = 1;
        for (let y = startY; y < h; y += step) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
      }
    },
    [state.camera, state.pattern]
  );

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawPaper(ctx, w, h);
    const c = state.camera;
    ctx.save();
    ctx.translate(c.ox, c.oy);
    ctx.scale(c.zoom, c.zoom);
    state.strokes.forEach((s) => {
      if (s.points.length < 2) return;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = s.tool === 'highlighter' ? 0.35 : 1;
      ctx.beginPath();
      ctx.moveTo(s.points[0]!.x, s.points[0]!.y);
      for (let i = 1; i < s.points.length; i += 1) ctx.lineTo(s.points[i]!.x, s.points[i]!.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    });
    ctx.restore();
  }, [dpr, drawPaper, state]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (!rect) return;
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      render();
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [dpr, render]);

  useEffect(() => {
    render();
  }, [render, state.strokes, state.camera, state.pattern]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        setSpaceHeld(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceHeld(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheelNative = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const prev = stateRef.current;
      if (e.ctrlKey || e.metaKey) {
        const world = screenToWorld(sx, sy, prev.camera);
        const nextZoom = clampZoom(prev.camera.zoom * (e.deltaY < 0 ? 1.08 : 0.92));
        persist({
          ...prev,
          camera: {
            zoom: nextZoom,
            ox: sx - world.x * nextZoom,
            oy: sy - world.y * nextZoom,
          },
        });
      } else {
        persist({
          ...prev,
          camera: { ...prev.camera, ox: prev.camera.ox - e.deltaX, oy: prev.camera.oy - e.deltaY },
        });
      }
    };
    canvas.addEventListener('wheel', onWheelNative, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheelNative);
  }, [persist, screenToWorld]);

  const zoomAt = (factor: number) => {
    const wrap = wrapRef.current;
    const prev = stateRef.current;
    const rect = wrap?.getBoundingClientRect();
    const sx = rect ? rect.width / 2 : 0;
    const sy = rect ? rect.height / 2 : 0;
    const world = screenToWorld(sx, sy, prev.camera);
    const nextZoom = clampZoom(prev.camera.zoom * factor);
    persist({
      ...prev,
      camera: { zoom: nextZoom, ox: sx - world.x * nextZoom, oy: sy - world.y * nextZoom },
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const canvas = canvasRef.current!;
    canvas.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const pts = [...pointers.current.values()];
      const dist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
      const rect = canvas.getBoundingClientRect();
      pinchStart.current = {
        dist,
        zoom: state.camera.zoom,
        ox: state.camera.ox,
        oy: state.camera.oy,
        cx: (pts[0]!.x + pts[1]!.x) / 2 - rect.left,
        cy: (pts[0]!.y + pts[1]!.y) / 2 - rect.top,
      };
      setIsDrawing(false);
      setIsPanning(false);
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    if (effectiveTool === 'hand' || e.button === 1) {
      setIsPanning(true);
      panStart.current = { x: e.clientX, y: e.clientY, ox: state.camera.ox, oy: state.camera.oy };
      return;
    }
    if (tool === 'eraser') {
      const wpt = screenToWorld(sx, sy);
      persist({
        ...state,
        strokes: state.strokes.filter((s) => !strokeHit(s, wpt.x, wpt.y, 12 / state.camera.zoom)),
      });
      return;
    }
    setIsDrawing(true);
    setDrawCursor({ x: sx, y: sy });
    strokeBaseLen.current = state.strokes.length;
    const wpt = screenToWorld(sx, sy);
    activeStroke.current = {
      tool,
      color,
      width: (tool === 'highlighter' ? 14 : 2.5) / state.camera.zoom,
      points: [wpt],
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinchStart.current) {
      const pts = [...pointers.current.values()];
      const dist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
      const start = pinchStart.current;
      const nextZoom = clampZoom(start.zoom * (dist / Math.max(1, start.dist)));
      const world = screenToWorld(start.cx, start.cy, { ox: start.ox, oy: start.oy, zoom: start.zoom });
      setState((prev) => ({
        ...prev,
        camera: { zoom: nextZoom, ox: start.cx - world.x * nextZoom, oy: start.cy - world.y * nextZoom },
      }));
      return;
    }
    if (isPanning) {
      const dx = e.clientX - panStart.current.x;
      const dy = e.clientY - panStart.current.y;
      setState((prev) => ({
        ...prev,
        camera: { ...prev.camera, ox: panStart.current.ox + dx, oy: panStart.current.oy + dy },
      }));
      return;
    }
    if (!isDrawing || !activeStroke.current) return;
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    setDrawCursor({ x: sx, y: sy });
    const wpt = screenToWorld(sx, sy);
    activeStroke.current.points.push(wpt);
    const draft = activeStroke.current;
    setState((prev) => ({
      ...prev,
      strokes: [...prev.strokes.slice(0, strokeBaseLen.current), { ...draft, points: [...draft.points] }],
    }));
  };

  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
    setState((prev) => {
      if (isPanning || pinchStart.current === null && prev.camera !== state.camera) {
        saveJSON(zenoKeys.wb, prev);
      }
      if (isDrawing && activeStroke.current) {
        const finished = { ...activeStroke.current, points: [...activeStroke.current.points] };
        activeStroke.current = null;
        const next = { ...prev, strokes: [...prev.strokes.slice(0, strokeBaseLen.current), finished] };
        saveJSON(zenoKeys.wb, next);
        return next;
      }
      activeStroke.current = null;
      saveJSON(zenoKeys.wb, prev);
      return prev;
    });
    setIsDrawing(false);
    setDrawCursor(null);
    setIsPanning(false);
  };

  const addCardFromChat = () => {
    const text = chatInput.trim();
    if (!text) return;
    const wrap = wrapRef.current?.getBoundingClientRect();
    const sx = wrap ? wrap.width / 2 : 240;
    const sy = wrap ? wrap.height / 2 : 180;
    const world = screenToWorld(sx, sy);
    const n = state.cards.length;
    const topic = text.slice(0, 48);
    const card: WbCard = {
      id: `c-${Date.now()}`,
      x: world.x - 120 + (n % 4) * 18,
      y: world.y - 70 + (n % 4) * 18,
      title: topic,
      subject: globalSubject !== 'ALL' ? globalSubject : undefined,
      bullets: [
        lang === 'de' ? `Kernidee zu ${topic}.` : `Core idea for ${topic}.`,
        lang === 'de' ? 'Prüfe die Definition und ein Beispiel.' : 'Check the definition and one example.',
        lang === 'de' ? 'Notiere eine offene Frage für später.' : 'Note one open question for later.',
      ],
    };
    persist({ ...state, cards: [...state.cards, card] });
    setChatInput('');
  };

  const zoomLabel = `${Math.round(state.camera.zoom * 100)}%`;

  return (
    <div className="view active wb-mode">
      <div className="wb-shell">
        <div className="wb-toolbar">
          <button type="button" className={tool === 'hand' ? 'active' : ''} onClick={() => setTool('hand')}>
            {t(lang, 'wbHand')}
          </button>
          <button type="button" className={tool === 'pen' ? 'active' : ''} onClick={() => setTool('pen')}>
            {t(lang, 'wbPen')}
          </button>
          <button type="button" className={tool === 'highlighter' ? 'active' : ''} onClick={() => setTool('highlighter')}>
            {t(lang, 'wbHighlighter')}
          </button>
          <button type="button" className={tool === 'eraser' ? 'active' : ''} onClick={() => setTool('eraser')}>
            {t(lang, 'wbEraser')}
          </button>
          <button type="button" onClick={() => persist({ ...state, strokes: [] })}>
            {t(lang, 'wbClear')}
          </button>
          <div className="wb-ink-colors">
            {INK_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={color === c ? 'active' : ''}
                style={{ background: c }}
                onClick={() => setColor(c)}
                aria-label={c}
              />
            ))}
          </div>
        </div>

        <div className="wb-canvas-wrap wb-paper-wrap" id="wbPaperWrap" ref={wrapRef} data-pattern={state.pattern}>
          <canvas
            ref={canvasRef}
            id="workspaceBoard"
            className={`wb-paper${effectiveTool === 'hand' ? ' mode-pan' : ''}${tool === 'eraser' ? ' mode-eraser' : ''}${
              isPanning ? ' panning' : ''
            }`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          />
          {isDrawing && drawCursor && (
            <div
              className="pal-wb-cursor-badge"
              aria-hidden="true"
              style={{ transform: `translate3d(${Math.round(drawCursor.x + 14)}px, ${Math.round(drawCursor.y - 26)}px, 0)` }}
            >
              <StudyPal pose="whiteboard" size={18} variant="svg" decorative />
              <span>{STUDY_PAL_META[pal].name}</span>
            </div>
          )}
          <div className="pal-whiteboard-tray" aria-hidden="true">
            <StudyPal pose="whiteboard" size={44} variant="svg" decorative />
            <div className="pal-wb-meta">
              <strong>{STUDY_PAL_META[pal].name}</strong>
              <span>{getStudyPalLine(pal, lang, 'whiteboard')}</span>
            </div>
          </div>
          <div className="wb-zoom-pill">
            <button type="button" className="wb-zoom-btn" aria-label={lang === 'de' ? 'Verkleinern' : 'Zoom out'} onClick={() => zoomAt(0.9)}>
              −
            </button>
            <button
              type="button"
              className="wb-zoom-btn"
              aria-label={lang === 'de' ? 'Ansicht zurücksetzen' : 'Recenter view'}
              onClick={() => persist({ ...state, camera: { ox: 0, oy: 0, zoom: 1 } })}
            >
              {zoomLabel}
            </button>
            <button type="button" className="wb-zoom-btn" aria-label={lang === 'de' ? 'Vergrößern' : 'Zoom in'} onClick={() => zoomAt(1.1)}>
              +
            </button>
          </div>
          <div
            className="wb-cards-layer"
            style={{
              transform: `translate(${state.camera.ox}px, ${state.camera.oy}px) scale(${state.camera.zoom})`,
              transformOrigin: '0 0',
            }}
          >
            {state.cards.map((card, i) => (
              <WhiteboardCard
                key={card.id}
                lang={lang}
                card={card}
                stagger={i}
                zoom={state.camera.zoom}
                onMove={(id, x, y) =>
                  persist({ ...state, cards: state.cards.map((c) => (c.id === id ? { ...c, x, y } : c)) })
                }
                onDelete={(id) => persist({ ...state, cards: state.cards.filter((c) => c.id !== id) })}
              />
            ))}
          </div>
        </div>

        <aside className={`wb-topic-chat${chatOpen ? ' open' : ''}`}>
          <button type="button" className="wb-chat-toggle" onClick={() => setChatOpen((v) => !v)}>
            {lang === 'de' ? 'Themen-Chat' : 'Topic chat'}
          </button>
          {chatOpen && (
            <form
              className="wb-chat-bar"
              onSubmit={(e) => {
                e.preventDefault();
                addCardFromChat();
              }}
            >
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={lang === 'de' ? 'Thema auf die Tafel legen...' : 'Drop a topic onto the board...'}
                aria-label={lang === 'de' ? 'Whiteboard-Thema' : 'Whiteboard topic'}
              />
              <button type="submit" className="btn btn-primary">
                {lang === 'de' ? 'Karte' : 'Card'}
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}

function strokeHit(s: WbStroke, x: number, y: number, tol: number): boolean {
  return s.points.some((p) => Math.hypot(p.x - x, p.y - y) < tol);
}

function WhiteboardCard({
  lang,
  card,
  stagger,
  zoom,
  onMove,
  onDelete,
}: {
  lang: AppLang;
  card: WbCard;
  stagger: number;
  zoom: number;
  onMove: (id: string, x: number, y: number) => void;
  onDelete: (id: string) => void;
}) {
  const drag = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);
  const visibleBullets = card.bullets.map((b) => b.trim()).filter(Boolean);
  const titleText =
    card.title.trim() ||
    (lang === 'de' ? 'Thema ohne Titel' : 'Untitled topic');
  return (
    <article
      className="wb-summary-card wb-topic-card"
      style={{ left: card.x, top: card.y, animationDelay: `${stagger * 80}ms` }}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        e.stopPropagation();
        drag.current = { x: card.x, y: card.y, cx: e.clientX, cy: e.clientY };
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        onMove(card.id, drag.current.x + (e.clientX - drag.current.cx) / zoom, drag.current.y + (e.clientY - drag.current.cy) / zoom);
      }}
      onPointerUp={() => {
        drag.current = null;
      }}
    >
      <div className="wb-card-head">
        <strong>{titleText}</strong>
        <button
          type="button"
          className="del-btn"
          aria-label={lang === 'de' ? 'Karte löschen' : 'Delete card'}
          onClick={() => onDelete(card.id)}
        >
          ×
        </button>
      </div>
      {card.subject ? <span className="mono-tag">{card.subject}</span> : null}
      {visibleBullets.length > 0 ? (
        <ul>
          {visibleBullets.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
      ) : (
        <p className="wb-card-placeholder">
          {lang === 'de'
            ? 'Tippe unten ein Thema ein, um diese Karte zu füllen.'
            : 'Type a topic below to fill this card.'}
        </p>
      )}
    </article>
  );
}
