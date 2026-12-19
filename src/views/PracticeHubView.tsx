import type { ToolId } from '../types';

export function PracticeHubView({ onGo }: { onGo: (tool: ToolId) => void }) {
  return (
    <div className="mx-auto max-w-xl space-y-3 py-4">
      <h1 className="font-brand text-2xl">Practice</h1>
      <p className="text-sm" style={{ color: 'var(--secondary)' }}>
        Quizzes, Probe-LEK sheets, and flashcard review. No scores leave this device.
      </p>
      {(
        [
          ['workspace', 'Study Workspace'],
          ['probe', 'Probe-LEK & Grader'],
          ['active', 'Active Learning'],
          ['predictor', 'LEK Predictor'],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          className="min-h-11 w-full rounded border px-4 text-left"
          style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}
          onClick={() => onGo(id)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
