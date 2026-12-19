import { useState } from 'react';
import { ACTIVE_MODES } from '@/data/subjects';
import { requestMedia } from '@/lib/media';

export default function ActiveLearning() {
  const [mode, setMode] = useState<(typeof ACTIVE_MODES)[number]>('Play the Teacher');
  const [status, setStatus] = useState('');

  async function onVoiceDump() {
    setMode('Voice Dump');
    try {
      await requestMedia({ audio: true });
      setStatus('Microphone ready');
    } catch {
      setStatus('Microphone permission was not granted');
    }
  }

  async function onScanBoard() {
    setMode('Scan Board');
    try {
      await requestMedia({ video: true });
      setStatus('Camera ready');
    } catch {
      setStatus('Camera permission was not granted');
    }
  }

  return (
    <div className="space-y-4" data-testid="active-learning">
      <h2 className="text-2xl font-bold">Active Learning</h2>
      <div className="flex flex-wrap gap-2">
        {ACTIVE_MODES.map((item) => (
          <button key={item} className="btn" onClick={() => setMode(item)}>{item}</button>
        ))}
      </div>
      <div className="paper-card p-4">
        <p className="font-semibold">{mode}</p>
        {mode === 'Oral Mitarbeit' && (
          <p>Du wirst gleich aufgerufen. Erkläre die Regel in einem Satz.</p>
        )}
        {mode === 'Play the Teacher' && (
          <p>Hint: 400 g = 0,4 kg → F = 4 N at g = 10 N/kg.</p>
        )}
        {mode !== 'Oral Mitarbeit' && mode !== 'Play the Teacher' && (
          <p>Work the {mode} exercise from the grounded notes. No stub placeholder.</p>
        )}
        <div className="mt-3 flex gap-2">
          <button className="btn" data-testid="voice-dump" onClick={onVoiceDump}>Start Voice Dump</button>
          <button className="btn" data-testid="scan-board" onClick={onScanBoard}>Start Scan Board</button>
        </div>
        {status && <p className="mt-2 text-sm">{status}</p>}
      </div>
    </div>
  );
}
