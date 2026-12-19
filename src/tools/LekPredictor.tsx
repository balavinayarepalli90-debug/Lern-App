import { safeArray } from '@/lib/safeArray';
import type { SubjectHub } from '@/data/subjects';

export default function LekPredictor({ subject }: { subject: SubjectHub }) {
  const high = safeArray(subject.predictor.high);
  const medium = safeArray(subject.predictor.medium);
  const wildcard = safeArray(subject.predictor.wildcard);
  return (
    <div className="space-y-4" data-testid="lek-predictor">
      <h2 className="text-2xl font-bold">LEK Predictor</h2>
      <p className="text-sm text-[var(--muted)]">Two teacher cards shape this forecast.</p>
      {high.length === 0 && wildcard.length === 0 ? (
        <p>Insufficient sources (add more notes)</p>
      ) : (
        <>
          <section className="paper-card p-4"><h3>High ({high.length})</h3>{high.map((item) => <p key={item}>{item}</p>)}</section>
          <section className="paper-card p-4"><h3>Medium ({medium.length})</h3>{medium.map((item) => <p key={item}>{item}</p>)}</section>
          <section className="paper-card p-4"><h3>Wildcard ({wildcard.length})</h3>{wildcard.map((item) => <p key={item}>{item}</p>)}</section>
        </>
      )}
      <button className="btn">Log HW Struggle</button>
    </div>
  );
}
