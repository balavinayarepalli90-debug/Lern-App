import { useCallback, useReducer, useRef } from 'react';
import type { ChatMessage, ChatThread, StreamState, SubjectCode } from '../types/chat';
import { fixtureForPrompt } from '../data/demoFixtures';
import { validateSpans } from '../lib/spanValidator';

interface StreamStore {
  streamState: StreamState;
  thread: ChatThread | null;
  error: string | null;
}

type Action =
  | { type: 'reset'; thread: ChatThread | null }
  | { type: 'title'; title: string; subject: SubjectCode }
  | { type: 'user'; message: ChatMessage }
  | { type: 'start'; message: ChatMessage }
  | { type: 'patch'; message: ChatMessage }
  | { type: 'stop' }
  | { type: 'error'; error: string }
  | { type: 'complete' };

function reducer(state: StreamStore, action: Action): StreamStore {
  switch (action.type) {
    case 'reset':
      return { streamState: 'idle', thread: action.thread, error: null };
    case 'title':
      if (!state.thread) return state;
      return { ...state, thread: { ...state.thread, title: action.title, subject: action.subject } };
    case 'user':
      if (!state.thread) return state;
      return { ...state, thread: { ...state.thread, messages: [...state.thread.messages, action.message] } };
    case 'start':
      if (!state.thread) return state;
      return {
        streamState: 'streaming',
        error: null,
        thread: { ...state.thread, messages: [...state.thread.messages, action.message] },
      };
    case 'patch':
      if (!state.thread) return state;
      return {
        ...state,
        thread: {
          ...state.thread,
          messages: state.thread.messages.map((message) => (message.id === action.message.id ? action.message : message)),
        },
      };
    case 'stop':
      return { ...state, streamState: 'stopped' };
    case 'error':
      return { ...state, streamState: 'error', error: action.error };
    case 'complete':
      return { ...state, streamState: 'idle' };
    default:
      return state;
  }
}

function emptyThread(subject: SubjectCode): ChatThread {
  return {
    id: `thread-${subject}-${Date.now()}`,
    title: 'New chat',
    subject,
    updatedAt: new Date().toISOString(),
    messages: [],
    languageMode: 'BILINGUAL',
  };
}

export function useChatStream(subject: SubjectCode) {
  const [state, dispatch] = useReducer(reducer, { streamState: 'idle', thread: emptyThread(subject), error: null });
  const abortRef = useRef<AbortController | null>(null);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  const stop = useCallback(() => {
    abortRef.current?.abort();
    clearTimers();
    dispatch({ type: 'stop' });
    const current = state.thread?.messages.at(-1);
    if (current?.role === 'tutor' && current.status === 'streaming') {
      dispatch({ type: 'patch', message: { ...current, status: 'aborted' } });
    }
  }, [state.thread]);

  const newThread = useCallback((nextSubject: SubjectCode) => {
    abortRef.current?.abort();
    clearTimers();
    dispatch({ type: 'reset', thread: emptyThread(nextSubject) });
  }, []);

  const send = useCallback(
    async (prompt: string, nextSubject: SubjectCode) => {
      const text = prompt.trim();
      if (!text) return;
      const thread = state.thread ?? emptyThread(nextSubject);
      if (!state.thread) dispatch({ type: 'reset', thread });

      const user: ChatMessage = {
        id: `u-${Date.now()}`,
        threadId: thread.id,
        role: 'user',
        createdAt: new Date().toISOString(),
        rawText: text,
        spans: [],
        citations: [],
        suggestSpickzettel: false,
        status: 'complete',
      };
      dispatch({ type: 'user', message: user });
      dispatch({ type: 'title', title: fixtureForPrompt(text, nextSubject).title, subject: nextSubject });

      const fixture = fixtureForPrompt(text, nextSubject);
      const source = fixture.messages.find((message) => message.role === 'tutor');
      if (!source) {
        dispatch({ type: 'error', error: 'Demo fixture missing.' });
        return;
      }

      abortRef.current = new AbortController();
      const tutorId = `t-${Date.now()}`;
      const streaming: ChatMessage = {
        ...source,
        id: tutorId,
        threadId: thread.id,
        createdAt: new Date().toISOString(),
        beats: [],
        spans: [],
        echo: undefined,
        status: 'streaming',
        rawText: '',
      };
      dispatch({ type: 'start', message: streaming });

      const beats = source.beats ?? [];
      beats.forEach((_beat, index) => {
        const timer = window.setTimeout(() => {
          if (abortRef.current?.signal.aborted) return;
          const visible = beats.slice(0, index + 1);
          dispatch({
            type: 'patch',
            message: {
              ...streaming,
              beats: visible,
              rawText: visible.map((item) => ('text' in item ? item.text : 'body' in item ? item.body : item.latex)).join('\n'),
              status: 'streaming',
            },
          });
        }, 280 * (index + 1));
        timers.current.push(timer);
      });

      const done = window.setTimeout(() => {
        if (abortRef.current?.signal.aborted) return;
        const validated = (source.beats ?? []).flatMap((beat) => {
          const hay = beat.type === 'definition_card' ? beat.body : beat.type === 'equation_block' ? beat.latex : beat.text;
          return validateSpans(
            hay,
            source.spans.filter((span) => span.beatId === beat.id),
          ).spans;
        });
        dispatch({
          type: 'patch',
          message: {
            ...source,
            id: tutorId,
            threadId: thread.id,
            createdAt: new Date().toISOString(),
            spans: validated,
            status: 'complete',
          },
        });
        dispatch({ type: 'complete' });
      }, 280 * (beats.length + 1) + 200);
      timers.current.push(done);
    },
    [state.thread],
  );

  const setFeedback = useCallback(
    (messageId: string, feedback: 'up' | 'down') => {
      const message = state.thread?.messages.find((item) => item.id === messageId);
      if (!message) return;
      dispatch({ type: 'patch', message: { ...message, feedback } });
    },
    [state.thread],
  );

  return { ...state, send, stop, newThread, setFeedback, demoMode: !import.meta.env.VITE_GEMINI_API_KEY };
}
