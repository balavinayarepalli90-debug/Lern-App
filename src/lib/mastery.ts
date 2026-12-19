import type { MasteryState } from "../types/subjects";

export function nextMastery(current: MasteryState, passedRetrieval: boolean): MasteryState {
  if (!passedRetrieval) {
    if (current === "exam_ready") return "solid";
    if (current === "solid") return "shaky";
    return current;
  }
  if (current === "new") return "shaky";
  if (current === "shaky") return "solid";
  if (current === "solid") return "exam_ready";
  return "exam_ready";
}

export function masteryLabel(state: MasteryState): string {
  if (state === "exam_ready") return "Exam-ready";
  if (state === "solid") return "Solid";
  if (state === "shaky") return "Shaky";
  return "New";
}
