import type { ChatMessage } from '../../types/chat';
import { EquationBlock } from './EquationBlock';

export function SpickzettelView({ message, title, onClose }: { message: ChatMessage; title: string; onClose: () => void }) {
  const definition = message.beats?.find((beat) => beat.type === 'definition_card');
  const equation = message.beats?.find((beat) => beat.type === 'equation_block');
  const terms = message.spans.map((span) => span.text);

  return (
    <div className="fixed inset-0 z-50 overflow-auto p-4" style={{ background: '#ffffff', color: '#000000' }}>
      <div className="no-print mb-4 flex justify-end gap-2">
        <button type="button" className="min-h-11 rounded border px-3 text-sm" onClick={() => window.print()}>
          Print A4
        </button>
        <button type="button" className="min-h-11 px-3 text-sm" onClick={onClose}>
          Close
        </button>
      </div>
      <article className="exam-sheet mx-auto max-w-[720px]">
        <p className="text-xs uppercase tracking-wide">Spickzettel · Print-Light</p>
        <h1 className="mt-2 text-2xl font-semibold">{title}</h1>
        {definition && definition.type === 'definition_card' && (
          <section className="mt-4 border p-4">
            <h2 className="font-semibold">{definition.title}</h2>
            <p className="mt-2">{definition.body}</p>
          </section>
        )}
        {equation && equation.type === 'equation_block' && <EquationBlock wordEquation={equation.wordEquation} latex={equation.latex} />}
        <section className="mt-4">
          <h2 className="font-semibold">Must-know terms</h2>
          <ul className="mt-2 list-disc pl-5">
            {terms.map((term) => (
              <li key={term}>{term}</li>
            ))}
          </ul>
        </section>
      </article>
    </div>
  );
}
