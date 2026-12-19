import { useState } from 'react';

const TABS = ['Flow & Habits', 'Spickzettel A4', 'Map & Archive', 'Catch-Up & Drive'] as const;

export default function DailyFlow() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Flow & Habits');
  return (
    <div className="space-y-4 print-world" data-testid="daily-flow">
      <h2 className="text-2xl font-bold">Daily Flow & A4</h2>
      <div className="flex flex-wrap gap-2 no-print">
        {TABS.map((item) => (
          <button key={item} className="btn" onClick={() => setTab(item)}>{item}</button>
        ))}
      </div>
      {tab === 'Flow & Habits' && (
        <div className="paper-card p-4">
          <p>Focus · 24:10</p>
          <p>Night-Before Survival Mode uses the LEK date from settings.</p>
        </div>
      )}
      {tab === 'Spickzettel A4' && (
        <div className="paper-card p-4 exam-sheet" data-testid="spickzettel">
          <p>Alle 8 Profile</p>
          <p>Must-Know Recap for the active unit.</p>
        </div>
      )}
      {tab === 'Map & Archive' && <div className="paper-card p-4">Topic map and grade archive.</div>}
      {tab === 'Catch-Up & Drive' && (
        <div className="paper-card p-4">
          <p>Sample / Local Demo Path</p>
          <p data-testid="drive-path">/Lernheft_Backups/{'<class>'}/</p>
        </div>
      )}
    </div>
  );
}
