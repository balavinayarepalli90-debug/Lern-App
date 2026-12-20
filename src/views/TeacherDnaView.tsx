import type { SubjectHub } from '../types';
import { safeArray } from '../lib/safeArray';

export function TeacherDnaView({ hub, dnaSubtitle }: { hub: SubjectHub; dnaSubtitle: string }) {
  const penalties = safeArray(hub.teacherPenalties);
  const numeric = hub.hasNumericGrade;

  return (
    <div className="space-y-4" data-testid="teacher-dna">
      <section className="rounded border border-[#E6E3DC] bg-white p-5 dark:border-[#33302A] dark:bg-[#1F1E1B]">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#57534C] dark:text-[#A39E93]">Teacher DNA</p>
        <h2 className="mt-1 text-xl font-semibold">{hub.teacherRole}</h2>
        <p className="mt-1 text-sm text-[#57534C] dark:text-[#A39E93]">{dnaSubtitle}</p>
        <p className="mt-3 text-sm">
          Teacher DNA comes from returned papers only — never from AI-added fill-ins.
        </p>
      </section>

      {!numeric && (
        <p className="rounded border border-[#E6E3DC] bg-white p-4 text-sm dark:border-[#33302A] dark:bg-[#1F1E1B]">
          {hub.qualitativeNote ??
            'Printed worksheet has no total numerical grade — showing qualitative language & content rules.'}
        </p>
      )}

      <section className="rounded border border-[#E6E3DC] bg-white p-5 dark:border-[#33302A] dark:bg-[#1F1E1B]">
        <p className="text-xs font-semibold uppercase tracking-wide">Penalty & form rules</p>
        <ul className="mt-3 space-y-3">
          {penalties.map((rule) => (
            <li key={rule.id} data-testid="dna-penalty" className="border-t border-[#E6E3DC] pt-3 text-sm dark:border-[#33302A]">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-medium">{rule.label}</span>
                {numeric && rule.maxDeduction != null ? (
                  <span className="text-[#C62828]">{rule.maxDeduction.toFixed(1).replace('.', ',')} P. max</span>
                ) : (
                  <span className="text-xs uppercase tracking-wide text-[#57534C]">
                    {rule.maxDeduction == null ? 'Qualitative' : 'Key rule'}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[#57534C] dark:text-[#A39E93]">{rule.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded border border-[#E6E3DC] bg-white p-5 dark:border-[#33302A] dark:bg-[#1F1E1B]">
        <p className="text-xs font-semibold uppercase tracking-wide">Habits from returned papers</p>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
          {safeArray(hub.teacherHabits).map((habit) => (
            <li key={habit}>{habit}</li>
          ))}
        </ul>
        <p className="mt-4 text-xs uppercase tracking-wide text-[#57534C]">Grades seen</p>
        <ul className="mt-2 space-y-1 text-sm">
          {safeArray(hub.gradesSeen).map((grade) => (
            <li key={grade}>{grade}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
