import type { Source } from "../types/sources";
import type { SubjectId } from "../types/subjects";

export interface SearchHit {
  id: string;
  kind: "source" | "term" | "test" | "gap";
  title: string;
  detail: string;
  subject: SubjectId;
}

export function localSearch(
  query: string,
  sources: Source[],
  terms: Array<{ term: string; subject: SubjectId }>,
  tests: Array<{ id: string; title: string; subject: SubjectId }>,
  gaps: Array<{ id: string; title: string; subject: SubjectId }>,
): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const hits: SearchHit[] = [];
  for (const source of sources) {
    if (`${source.title} ${source.extractedText}`.toLowerCase().includes(q)) {
      hits.push({
        id: source.id,
        kind: "source",
        title: source.title,
        detail: source.citationLabel,
        subject: source.subject,
      });
    }
  }
  for (const term of terms) {
    if (term.term.toLowerCase().includes(q)) {
      hits.push({
        id: `term-${term.term}`,
        kind: "term",
        title: term.term,
        detail: "Fachbegriff",
        subject: term.subject,
      });
    }
  }
  for (const test of tests) {
    if (test.title.toLowerCase().includes(q)) {
      hits.push({
        id: test.id,
        kind: "test",
        title: test.title,
        detail: "Probe-LEK",
        subject: test.subject,
      });
    }
  }
  for (const gap of gaps) {
    if (gap.title.toLowerCase().includes(q)) {
      hits.push({
        id: gap.id,
        kind: "gap",
        title: gap.title,
        detail: "Curriculum gap",
        subject: gap.subject,
      });
    }
  }
  return hits;
}
