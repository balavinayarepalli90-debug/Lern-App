import type { GroundedSource, SubjectId as StudySubjectId } from "../types/study";
import type { Source, SourceOrigin } from "../types/sources";
import type { SubjectId } from "../types/subjects";
import { subjectById } from "../types/subjects";

export function toF101Subject(id: string): SubjectId {
  if (id === "politische_bildung") return "politics";
  return id as SubjectId;
}

export function mapHubOrigin(origin?: string): SourceOrigin {
  if (origin === "student" || origin === "student_note") return "student_note";
  if (origin === "classmate") return "classmate";
  if (origin === "ai_added") return "ai_added";
  return "teacher";
}

export function hubGroundedToSources(docs: GroundedSource[], subject: StudySubjectId | string): Source[] {
  const f101 = toF101Subject(subject);
  const unitId = subjectById(f101).unitId;
  return docs.map((doc) => {
    const pageText = doc.pages
      .map((page) => `${page.heading}\n${page.excerptDe}\n${page.excerptEn}`)
      .join("\n");
    return {
      id: doc.id,
      subject: f101,
      unitId,
      title: doc.fileName,
      origin: mapHubOrigin(doc.origin),
      pages: doc.pages.length,
      extractedText: `${doc.fileName}\n${doc.shortCitation}\n${pageText}`,
      citationLabel: `[${doc.shortCitation}]`,
      addedAt: doc.uploadedAt,
      citationCount: doc.citedCount,
      isLockedLernzettel: /lernzettel/i.test(doc.fileName) || /lernzettel/i.test(doc.shortCitation),
    };
  });
}

export function gapToGroundedSource(gap: {
  sourceId: string;
  title: string;
  previewExcerpt: string;
  providerName: string;
}): GroundedSource {
  return {
    id: gap.sourceId,
    fileName: `${gap.title}.txt`,
    shortCitation: `AI-added · ${gap.providerName}`,
    type: "note",
    uploadedAt: new Date().toISOString().slice(0, 10),
    citedCount: 0,
    origin: "ai_added",
    pages: [
      {
        pageNumber: 1,
        heading: gap.title,
        excerptDe: gap.previewExcerpt,
        excerptEn: gap.previewExcerpt,
        formulas: [],
        fachbegriffe: [],
      },
    ],
  };
}
