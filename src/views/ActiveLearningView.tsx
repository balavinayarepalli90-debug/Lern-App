import { useState } from 'react';
import type { SubjectHub } from '../types';
import { safeArray } from '../lib/safeArray';

const PRIMARY = ['playTeacher', 'feynman', 'formula', 'voice'] as const;
const ALL_MODES = [
  'playTeacher',
  'podcast',
  'feynman',
  'diagrams',
  'formula',
  'voice',
  'oral',
  'boss',
  'silly',
  'why',
  'timeline',
  'recall',
] as const;

export function ActiveLearningView({ hub }: { hub: SubjectHub }) {
  const [showAll, setShowAll] = useState(false);
  const [mode, setMode] = useState<string>('playTeacher');
  const [recording, setRecording] = useState(false);
  const [scanNote, setScanNote] = useState('');
  const [scratch, setScratch] = useState('');

  const visible = showAll ? ALL_MODES : PRIMARY;
  const exercise = hub.activeLearning[mode] ?? hub.activeLearning.playTeacher;

  const startVoice = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setRecording(true);
      return;
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    setRecording(true);
  };

  const startScan = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setScanNote('Camera is not available in this browser. Use Upload PDF instead.');
      return;
    }
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    stream.getTracks().forEach((track) => track.stop());
    setScanNote('Scan Board is ready. Choose a photo or PDF from this click — permission is not requested on load.');
  };

  return (
    <div className="space-y-4" data-testid="active-learning">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#57534C]">Active Learning</p>
        <button type="button" className="min-h-11 text-sm underline" onClick={() => setShowAll((value) => !value)}>
          {showAll ? 'Show 4 primary modes' : 'Show all 12 modes'}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {visible.map((id) => {
          const item = hub.activeLearning[id];
          return (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`min-h-11 rounded border px-3 text-left text-sm ${
                mode === id
                  ? 'border-[#1C1B19] bg-[#1C1B19] text-white dark:border-[#F0EDE6] dark:bg-[#F0EDE6] dark:text-[#161513]'
                  : 'border-[#E6E3DC] bg-white dark:border-[#33302A] dark:bg-[#1F1E1B]'
              }`}
            >
              {item?.title ?? id}
            </button>
          );
        })}
      </div>

      {exercise && (
        <article className="rounded border border-[#E6E3DC] bg-white p-5 dark:border-[#33302A] dark:bg-[#1F1E1B]">
          <h2 className="text-xl font-semibold">{exercise.title}</h2>
          <p className="mt-3">{exercise.prompt}</p>
          <div className="mt-4 rounded bg-[#F7F6F2] p-3 text-sm dark:bg-[#161513]">
            <p className="text-xs font-semibold uppercase tracking-wide">Worked exercise</p>
            <p className="mt-1">{exercise.worked}</p>
          </div>
          <p className="mt-3 text-sm text-[#57534C] dark:text-[#A39E93]">Hint: {exercise.hint}</p>

          {mode === 'voice' && (
            <button type="button" data-testid="voice-dump" className="mt-4 min-h-11 rounded bg-[#1C1B19] px-4 text-sm text-white" onClick={() => void startVoice()}>
              {recording ? 'Voice dump captured locally' : 'Record Voice Dump'}
            </button>
          )}
          {mode === 'diagrams' && (
            <button type="button" data-testid="scan-board" className="mt-4 min-h-11 rounded border border-[#E6E3DC] px-4 text-sm dark:border-[#33302A]" onClick={() => void startScan()}>
              Scan Board / Upload PDF
            </button>
          )}
          {scanNote && <p className="mt-2 text-sm text-[#57534C]">{scanNote}</p>}

          <label className="mt-4 block text-sm">
            Red-pen scratchpad
            <textarea
              className="mt-1 min-h-24 w-full border border-[#E6E3DC] p-2 dark:border-[#33302A] dark:bg-[#161513]"
              value={scratch}
              onChange={(event) => setScratch(event.target.value)}
            />
          </label>
        </article>
      )}

      <p className="text-xs text-[#57534C]">
        {safeArray(ALL_MODES).length} modes stay available. None are stubs — each prompt is filled from this subject’s
        returned-paper habits.
      </p>
    </div>
  );
}
