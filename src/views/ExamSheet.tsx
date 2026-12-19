import { useMemo, useState } from "react";
import { DEMO_EXAMS } from "../data/demoSeeds/exams";
import { gradePaper, whatIf } from "../lib/gradeEngine";
import { useApp } from "../state/AppContext";
import type { SubjectId } from "../types/subjects";

export function ExamSheet({ subject }: { subject: SubjectId }) {
  const app = useApp();
  const exam = DEMO_EXAMS.find((e) => e.subject === subject) ?? DEMO_EXAMS[0];
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [graded, setGraded] = useState(false);
  const paper = useMemo(() => gradePaper(exam.items, answers), [exam.items, answers]);

  return (
    <article className="world-b print-sheet mx-auto max-w-[800px] border p-6" style={{ borderColor: "#1C1B19" }}>
      <div className="no-print mb-4 flex flex-wrap gap-2">
        <button type="button" className="tap rounded-md border px-3" onClick={() => app.setExamLock(true)}>
          Start Strict Exam Mode
        </button>
        <button type="button" className="tap rounded-md border px-3" onClick={() => window.print()}>
          Print A4
        </button>
        <button
          type="button"
          className="tap rounded-md border px-3"
          onClick={() => {
            setGraded(true);
            app.setExamLock(false);
          }}
        >
          Hand in
        </button>
      </div>
      <header className="border-b pb-3" style={{ borderColor: "#1C1B19" }}>
        <div className="flex justify-between">
          <h1 className="text-2xl">{exam.title}</h1>
          <p className="mono">
            {exam.items.reduce((s, i) => s + i.maxPoints, 0).toFixed(1)} P. · {exam.minutes} min
          </p>
        </div>
        <p className="mono mt-3">
          Name: {app.profile.alias} &nbsp; Datum: __________ &nbsp; Klasse: {app.profile.klasse}
        </p>
      </header>
      {exam.items.map((item, index) => (
        <section key={item.id} className="relative mt-5 pr-20">
          <h2 className="text-lg">
            Aufgabe {index + 1} · {item.prompt} ({item.maxPoints.toFixed(1)} P.)
          </h2>
          <textarea
            className="ruled-box mt-2 w-full bg-transparent p-2"
            value={answers[item.id] ?? ""}
            onChange={(e) => setAnswers({ ...answers, [item.id]: e.target.value })}
          />
          {graded ? (
            <p className="absolute right-0 top-8 text-right text-sm" style={{ color: "#C62828" }}>
              {paper.items[index]?.earned.toFixed(1)} / {item.maxPoints.toFixed(1)}
            </p>
          ) : null}
          {graded ? (
            <p className="mt-2 text-sm" style={{ color: "#C62828" }}>
              {(paper.items[index]?.notes ?? []).join(" ")}
            </p>
          ) : null}
        </section>
      ))}
      {graded ? (
        <footer className="mt-6 border-t pt-3" style={{ borderColor: "#1C1B19" }}>
          <p className="mono">
            Punkte: {paper.earned.toFixed(1)} / {paper.maxPoints.toFixed(1)} · Note {paper.note}
          </p>
          {paper.earned === 0 ? <p>Empty or unmatched answers score 0. No Note 1 praise.</p> : null}
          <button
            type="button"
            className="no-print mt-2 underline"
            onClick={() => {
              const next = whatIf(paper, exam.items[0].id, Math.min(exam.items[0].maxPoints, (paper.items[0]?.earned ?? 0) + 0.5));
              alert(`What-if: ${next.earned.toFixed(1)} / ${next.maxPoints.toFixed(1)} · Note ${next.note}`);
            }}
          >
            What-if +0.5 on first item
          </button>
        </footer>
      ) : null}
    </article>
  );
}
