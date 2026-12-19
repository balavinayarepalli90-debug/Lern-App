import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { ErrorBoundary } from "./components/common/ErrorBoundary";
import { QuickJumpModal } from "./components/common/QuickJumpModal";
import { SetupStrip } from "./components/plan/SetupStrip";
import { WeekTimetable } from "./components/plan/WeekTimetable";
import { ContradictionCard } from "./components/sources/ContradictionCard";
import { GapApprovalCard } from "./components/sources/GapApprovalCard";
import { GapBanner } from "./components/sources/GapBanner";
import { SourceBadge } from "./components/sources/SourceBadge";
import { UnitPathList } from "./components/study/UnitPathList";
import { CONCEPT_MAPS } from "./data/conceptMaps";
import { t } from "./data/copy";
import { DEMO_EXAMS, PREDICTOR } from "./data/demoSeeds/exams";
import { SUBJECT_DRILLS } from "./data/subjectDrills";
import { applyCoverage } from "./lib/coverage";
import { currentGapCard, teacherSourcesForUnit } from "./lib/gapRules";
import { localSearch } from "./lib/search";
import { sortSourcesByWeight } from "./lib/sourceRank";
import { AppProvider, useApp, type ViewId } from "./state/AppContext";
import { SUBJECTS, subjectById, type SubjectId } from "./types/subjects";

const TutorColumn = lazy(() =>
  import("./components/chat/TutorColumn").then((m) => ({ default: m.TutorColumn })),
);
const ExamSheet = lazy(() => import("./views/ExamSheet").then((m) => ({ default: m.ExamSheet })));

function Shell() {
  const app = useApp();
  const [view, setView] = useState<ViewId>("home");
  const [subject, setSubject] = useState<SubjectId>("biology");
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const meta = subjectById(subject);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const unitSources = sortSourcesByWeight(app.sources.filter((s) => s.subject === subject));
  const gapCard = currentGapCard({
    subject,
    unitId: meta.unitId,
    sources: app.sources,
    gaps: app.gaps,
    examLock: app.examLock,
    grade: app.profile.grade,
  });
  const pendingHome = currentGapCard({
    subject: "biology",
    unitId: "bio-8-cell-energy",
    sources: app.sources,
    gaps: app.gaps,
    examLock: app.examLock,
    grade: app.profile.grade,
  });

  const hitsFor = useMemo(
    () => (query: string) =>
      localSearch(
        query,
        app.sources,
        SUBJECTS.flatMap((s) =>
          (CONCEPT_MAPS[s.id] ?? []).map((c) => ({ term: c.name, subject: s.id })),
        ),
        DEMO_EXAMS.map((e) => ({ id: e.id, title: e.title, subject: e.subject })),
        app.gaps.map((g) => ({ id: g.sourceId, title: g.title, subject: g.subject })),
      ),
    [app.gaps, app.sources],
  );

  function openSubject(id: SubjectId, next: ViewId = "subject") {
    setSubject(id);
    app.setLastSubject(id);
    setView(next);
    setMenuOpen(false);
  }

  const teacherCount = teacherSourcesForUnit(app.sources, meta.unitId).length;
  const coverage = applyCoverage(
    CONCEPT_MAPS[subject] ?? [],
    teacherSourcesForUnit(app.sources, meta.unitId),
  );

  return (
    <div className="print-force-light min-h-screen" style={{ background: "var(--canvas)", color: "var(--ink)" }}>
      <header className="no-print sticky top-0 z-30 border-b px-3 py-3 md:px-4" style={{ borderColor: "var(--hairline)", background: "var(--canvas)" }}>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <button type="button" className="tap md:hidden" onClick={() => setMenuOpen(true)}>
              Menu
            </button>
            <button type="button" className="world-a-heading text-lg" onClick={() => setView("home")}>
              Lernheft
            </button>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="whitespace-nowrap rounded-full border px-2 py-1 text-[12px]" style={{ borderColor: "var(--hairline)" }}>
              Focus · 24:10
            </span>
            <button type="button" onClick={() => app.setLang(app.lang === "DE" ? "EN+DE" : "DE")}>
              {app.lang}
            </button>
            <button type="button" onClick={() => app.setTheme(app.theme === "light" ? "dark" : "light")}>
              {app.theme === "light" ? "Dark" : "Light"}
            </button>
            <button type="button" className="hidden md:inline" onClick={() => setSearchOpen(true)}>
              Search
            </button>
            <button type="button" className="md:hidden" onClick={() => setSourcesOpen(true)}>
              Sources
            </button>
          </div>
        </div>
      </header>

      <div className="app-shell-grid mx-auto grid max-w-7xl gap-4 px-4 py-4 md:grid-cols-[200px_minmax(0,1fr)] xl:grid-cols-[200px_minmax(0,1fr)_280px]">
        <aside className="no-print hidden md:block">
          <p className="muted mb-2 text-[12px]">Subjects</p>
          {SUBJECTS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="mb-1 flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm"
              onClick={() => openSubject(item.id)}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: item.accent }} />
              {app.lang === "DE" ? item.nameDe : item.name}
            </button>
          ))}
          <div className="mt-4 space-y-1 text-sm">
            <button type="button" className="block" onClick={() => setView("path")}>
              Unit path
            </button>
            <button type="button" className="block" onClick={() => setView("tutor")}>
              Tutor
            </button>
            <button type="button" className="block" onClick={() => setView("exam")}>
              Probe-LEK
            </button>
            <button type="button" className="block" onClick={() => setView("plan")}>
              Plan
            </button>
          </div>
          <label className="mt-4 block text-[12px] muted">
            Density
            <select
              className="mt-1 w-full rounded-md border bg-transparent p-1"
              style={{ borderColor: "var(--hairline)" }}
              value={app.adaptive}
              onChange={(e) => app.setAdaptive(e.target.value as typeof app.adaptive)}
            >
              <option value="explorer">Explorer</option>
              <option value="builder">Builder</option>
              <option value="focus">Focus</option>
            </select>
          </label>
        </aside>

        <main>
          <ErrorBoundary label={view}>
            {view === "home" ? (
              <Home
                pending={pendingHome}
                onOpenSources={() => openSubject("biology", "sources")}
                onPractice={() => setView("practice")}
                onExam={() => openSubject("physics", "exam")}
                onDrop={() => setView("archive")}
              />
            ) : null}
            {view === "plan" ? (
              <WeekTimetable
                week={app.timetable}
                todayIndex={Math.min(4, Math.max(0, (new Date().getDay() + 6) % 7))}
                onAddTask={app.addLessonTask}
                onToggleWeekend={app.toggleWeekend}
              />
            ) : null}
            {view === "search" ? (
              <SearchPage hitsFor={hitsFor} onPick={(id) => openSubject(id, "sources")} />
            ) : null}
            {view === "practice" ? <Practice subject={subject} /> : null}
            {view === "archive" ? <Archive onOpen={openSubject} /> : null}
            {view === "subject" || view === "sources" ? (
              <SubjectHub
                subject={subject}
                coverage={coverage}
                gapCount={gapCard ? gapCard.total : 0}
                onSources={() => setView("sources")}
                onTutor={() => setView("tutor")}
                onPath={() => setView("path")}
                onExam={() => setView("exam")}
              />
            ) : null}
            {view === "path" ? (
              <UnitPathList
                subject={meta}
                items={coverage.map((c, i) => ({
                  id: c.id,
                  title: c.name,
                  mastery: c.coverage === "practiced" ? "exam_ready" : c.coverage === "explained" ? "shaky" : "new",
                  current: i === 1 || (i === 0 && subject !== "physics"),
                }))}
                onContinue={() => setView("tutor")}
              />
            ) : null}
            {view === "tutor" ? (
              <Suspense fallback={<p>Loading tutor…</p>}>
                <TutorColumn
                  subject={subject}
                  messages={app.chats[subject] ?? []}
                  lang={app.lang}
                  adaptive={app.adaptive}
                  examLock={app.examLock}
                  mode={app.tutorMode}
                  hasApiKey={Boolean(app.apiKey)}
                  ungrounded={teacherCount === 0}
                  onMode={app.setTutorMode}
                  onSend={(text) => app.sendTutor(subject, text)}
                  onSaveCards={(cards) => app.saveCards(subject, cards)}
                  onSpickzettel={app.addSpickzettel}
                />
              </Suspense>
            ) : null}
            {view === "exam" ? (
              <Suspense fallback={<p>Loading sheet…</p>}>
                <ExamSheet subject={subject} />
              </Suspense>
            ) : null}
            {view === "flashcards" ? <Flashcards subject={subject} /> : null}
            {view === "spickzettel" ? <Spickzettel /> : null}
            {view === "predictor" ? <Predictor subject={subject} /> : null}
          </ErrorBoundary>
        </main>

        <aside className="no-print hidden xl:block">
          <SourcesRail
            subject={subject}
            sources={unitSources}
            gapCard={gapCard}
            examLock={app.examLock}
          />
        </aside>
      </div>

      <nav className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t md:hidden" style={{ borderColor: "var(--hairline)", background: "var(--card)" }}>
        {(
          [
            ["home", "Home"],
            ["plan", "Plan"],
            ["practice", "Practice"],
            ["search", "Search"],
            ["archive", "Archive"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" className="tap py-3 text-sm" onClick={() => setView(id)}>
            {label}
          </button>
        ))}
      </nav>

      {menuOpen ? (
        <div className="fixed inset-0 z-40 bg-black/20 md:hidden" onClick={() => setMenuOpen(false)}>
          <div className="h-full w-72 p-4" style={{ background: "var(--card)" }} onClick={(e) => e.stopPropagation()}>
            {SUBJECTS.map((item) => (
              <button key={item.id} type="button" className="block w-full py-2 text-left" onClick={() => openSubject(item.id)}>
                {item.name}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {sourcesOpen ? (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/20 xl:hidden" onClick={() => setSourcesOpen(false)}>
          <div className="h-full w-[88%] max-w-sm overflow-auto p-4" style={{ background: "var(--card)" }} onClick={(e) => e.stopPropagation()}>
            <SourcesRail subject={subject} sources={unitSources} gapCard={gapCard} examLock={app.examLock} />
          </div>
        </div>
      ) : null}

      <QuickJumpModal
        open={searchOpen}
        hitsFor={hitsFor}
        jumpBack="Biology · Zellatmung gap"
        onClose={() => setSearchOpen(false)}
        onPick={(hit) => {
          openSubject(hit.subject, hit.kind === "test" ? "exam" : "sources");
          setSearchOpen(false);
        }}
      />
    </div>
  );
}

function Home({
  pending,
  onOpenSources,
  onPractice,
  onExam,
  onDrop,
}: {
  pending: ReturnType<typeof currentGapCard>;
  onOpenSources: () => void;
  onPractice: () => void;
  onExam: () => void;
  onDrop: () => void;
}) {
  const app = useApp();
  return (
    <section className="mx-auto max-w-xl pb-20">
      {!app.setupDismissed ? <SetupStrip remaining={2} onDismiss={app.dismissSetup} /> : null}
      {pending ? (
        <button type="button" className="paper-card mb-4 w-full p-4 text-left" onClick={onOpenSources}>
          <p className="text-[12px] uppercase tracking-wide" style={{ color: "var(--red-pen)" }}>
            Source gap · Biology
          </p>
          <p className="mt-1">Zellatmung missing against Grade 8 map</p>
          <p className="muted mt-2 text-sm">Open sources</p>
        </button>
      ) : (
        <div className="paper-card mb-4 p-4">
          <p>Continue with the next quiet study step.</p>
        </div>
      )}
      <div className="grid gap-3">
        <button type="button" className="tap paper-card p-4 text-left" onClick={onDrop}>
          Drop school notes
        </button>
        <button type="button" className="tap paper-card p-4 text-left" onClick={onPractice}>
          Practice today
        </button>
        <button type="button" className="tap paper-card p-4 text-left" onClick={onExam}>
          Check my test
        </button>
      </div>
      <p className="muted mt-4 text-sm">Scan · Practice · Quiz · Exam prep · Spickzettel</p>
    </section>
  );
}

function SourcesRail({
  subject,
  sources,
  gapCard,
  examLock,
}: {
  subject: SubjectId;
  sources: ReturnType<typeof sortSourcesByWeight>;
  gapCard: ReturnType<typeof currentGapCard>;
  examLock: boolean;
}) {
  const app = useApp();
  const meta = subjectById(subject);
  return (
    <div>
      <h2 className="world-a-heading text-lg">Grounded sources</h2>
      <GapBanner
        hidden={examLock || !gapCard}
        lang={app.lang}
        text={`Source gap · ${gapCard?.gap.missingSubtopic ?? ""} is missing from your ${meta.name} notes`}
        onOpen={() => undefined}
      />
      {!examLock && gapCard ? (
        <GapApprovalCard
          gap={gapCard.gap}
          index={gapCard.index}
          total={gapCard.total}
          lang={app.lang}
          onAdd={() => app.addGap(gapCard.gap.sourceId)}
          onSkip={() => app.skipGap(gapCard.gap.sourceId)}
        />
      ) : null}
      {app.undoSourceId ? (
        <p className="mb-3 text-sm">
          {t("afterAdd", app.lang)}{" "}
          <button type="button" className="underline" onClick={app.undoAdd}>
            Undo
          </button>
        </p>
      ) : null}
      {sources.some((s) => s.origin === "ai_added") && sources.some((s) => s.id === "src-phys-2") ? (
        <ContradictionCard
          teacherLine="g ≈ 10 N/kg"
          fillInLine="g = 9.81 N/kg"
          onKeep={() => undefined}
          onRemove={() => undefined}
        />
      ) : null}
      {sources.length === 0 ? <p className="muted text-sm">{t("emptySources", app.lang)}</p> : null}
      <ul className="space-y-2">
        {sources.map((source) => (
          <li key={source.id} className="paper-card p-3">
            <p className="text-sm" title={source.title}>
              {source.title}
            </p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <SourceBadge origin={source.origin} lang={app.lang} />
              <span className="muted text-[12px]">{source.citationLabel}</span>
            </div>
          </li>
        ))}
      </ul>
      <p className="muted mt-3 text-[12px]">Copy NotebookLM Prompt</p>
    </div>
  );
}

function SubjectHub({
  subject,
  coverage,
  gapCount,
  onSources,
  onTutor,
  onPath,
  onExam,
}: {
  subject: SubjectId;
  coverage: ReturnType<typeof applyCoverage>;
  gapCount: number;
  onSources: () => void;
  onTutor: () => void;
  onPath: () => void;
  onExam: () => void;
}) {
  const app = useApp();
  const meta = subjectById(subject);
  const drill = SUBJECT_DRILLS[subject];
  return (
    <section className="pb-20">
      <p className="muted text-sm" title={meta.unitTitle}>
        {app.lang === "DE" ? meta.nameDe : meta.name}
      </p>
      <h1 className="world-a-heading text-2xl">{meta.unitTitle}</h1>
      {gapCount > 0 ? (
        <button type="button" className="mt-2 text-sm" style={{ color: "var(--red-pen)" }} onClick={onSources}>
          {gapCount} source gap
        </button>
      ) : null}
      <div className="mt-4 grid gap-2 md:grid-cols-3">
        <button type="button" className="paper-card p-3 text-left" onClick={onSources}>
          Sources
        </button>
        <button type="button" className="paper-card p-3 text-left" onClick={onTutor}>
          Tutor
        </button>
        <button type="button" className="paper-card p-3 text-left" onClick={onExam}>
          Make · Probe-LEK
        </button>
      </div>
      <button type="button" className="mt-3 text-sm underline" onClick={onPath}>
        Open unit path
      </button>
      <ul className="mt-4 space-y-1 text-sm">
        {coverage.map((c) => (
          <li key={c.id}>
            {c.name} · {c.coverage}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm">
        {drill.title} · {drill.durationMin} min
      </p>
      <p className="muted text-sm">{drill.checks.join(" · ")}</p>
    </section>
  );
}

function Practice({ subject }: { subject: SubjectId }) {
  const drill = SUBJECT_DRILLS[subject];
  return (
    <section className="paper-card p-4">
      <h2 className="world-a-heading">{drill.title}</h2>
      <p className="mt-2">{drill.description}</p>
      <ul className="mt-3 list-disc pl-5 text-sm">
        {drill.checks.map((check) => (
          <li key={check}>{check}</li>
        ))}
      </ul>
    </section>
  );
}

function Archive({ onOpen }: { onOpen: (id: SubjectId) => void }) {
  const app = useApp();
  return (
    <section className="grid gap-3 md:grid-cols-2">
      {SUBJECTS.map((subject) => {
        const count = app.sources.filter((s) => s.subject === subject.id).length;
        return (
          <button key={subject.id} type="button" className="paper-card p-4 text-left" onClick={() => onOpen(subject.id)}>
            <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: subject.accent }} />
            {subject.name}
            <p className="muted mt-1 text-sm">{count} sources</p>
          </button>
        );
      })}
    </section>
  );
}

function SearchPage({
  hitsFor,
  onPick,
}: {
  hitsFor: (query: string) => ReturnType<typeof localSearch>;
  onPick: (id: SubjectId) => void;
}) {
  const [query, setQuery] = useState("");
  const hits = hitsFor(query);
  const app = useApp();
  return (
    <section>
      <input
        className="paper-card w-full p-3"
        placeholder="Search sources, Fachbegriffe, tests"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {query && hits.length === 0 ? <p className="muted mt-3">{t("searchEmpty", app.lang)}</p> : null}
      <ul className="mt-3 space-y-2">
        {hits.map((hit) => (
          <li key={hit.id}>
            <button type="button" className="text-left underline" onClick={() => onPick(hit.subject)}>
              {hit.title}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Flashcards({ subject }: { subject: SubjectId }) {
  const app = useApp();
  const cards = app.flashcards[subject] ?? [];
  return (
    <section className="space-y-2">
      {cards.map((card) => (
        <article key={card.id} className="paper-card p-3">
          <p>{card.front}</p>
          <p className="muted text-sm">{card.back}</p>
        </article>
      ))}
    </section>
  );
}

function Spickzettel() {
  const app = useApp();
  return (
    <article className="world-b print-sheet mx-auto max-w-[800px] border p-6">
      <h1>Spickzettel · Alle 8 Profile</h1>
      <ul className="mt-3">
        {(app.spickzettel.length ? app.spickzettel : ["Add must-know lines from the tutor recap."]).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </article>
  );
}

function Predictor({ subject }: { subject: SubjectId }) {
  const data = PREDICTOR[subject];
  return (
    <section className="space-y-3">
      {(["high", "medium", "wildcard"] as const).map((tier) => (
        <details key={tier} className="paper-card p-3" open>
          <summary className="world-a-heading capitalize">{tier}</summary>
          <ul className="mt-2 text-sm">
            {data[tier].map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </details>
      ))}
    </section>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
