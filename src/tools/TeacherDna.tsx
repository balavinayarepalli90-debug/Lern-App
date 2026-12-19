import { safeArray } from '@/lib/safeArray';
import type { SubjectHub } from '@/data/subjects';

export default function TeacherDna({ subject }: { subject: SubjectHub }) {
  return (
    <div className="space-y-4" data-testid="teacher-dna">
      <h2 className="text-2xl font-bold">Teacher DNA</h2>
      <p className="text-sm text-[var(--muted)]">Profile for {'<student>'} · {'<school>'} · {'<class>'}</p>
      <div className="paper-card p-4">
        <p className="font-semibold">{subject.name} marking habits</p>
        <ul className="mt-2 list-disc pl-5">
          {safeArray(subject.penalties).map((rule) => (
            <li key={rule.id} data-testid="dna-penalty">{rule.label}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
