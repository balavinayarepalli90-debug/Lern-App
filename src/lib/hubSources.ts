import type { SourceDoc, SourceOrigin as HubOrigin, SubjectId } from "../types";
import type { Source, SourceOrigin } from "../types/sources";
import { subjectById } from "../types/subjects";

export function mapHubOrigin(origin: HubOrigin): SourceOrigin {
  if (origin === "student" || origin === "student_note") return "student_note";
  if (origin === "classmate") return "classmate";
  if (origin === "ai_added") return "ai_added";
  return "teacher";
}

export function hubDocsToSources(docs: SourceDoc[], subject: SubjectId): Source[] {
  const unitId = subjectById(subject).unitId;
  return docs.map((doc) => ({
    id: doc.id,
    subject,
    unitId,
    title: doc.title,
    origin: mapHubOrigin(doc.origin),
    pages: doc.pages,
    extractedText: `${doc.title}\n${doc.excerpt}`,
    citationLabel: doc.citation,
    addedAt: "2026-12-15T08:00:00.000Z",
    citationCount: 0,
    isLockedLernzettel: /lernzettel/i.test(doc.title) || /lernzettel/i.test(doc.filename),
  }));
}

export function gapToSourceDoc(gap: {
  sourceId: string;
  title: string;
  previewExcerpt: string;
  providerName: string;
}): SourceDoc {
  return {
    id: gap.sourceId,
    filename: `${gap.sourceId}.txt`,
    title: gap.title,
    origin: "ai_added",
    pages: 1,
    citation: `[AI-added · ${gap.providerName}]`,
    excerpt: gap.previewExcerpt,
  };
}
