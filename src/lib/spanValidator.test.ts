import { describe, expect, it } from "vitest";
import { splitTextWithSpans, validateMessageSpans, validateSpans } from "./spanValidator";
import type { UnderlineSpan } from "../types/chat";

describe("validateMessageSpans", () => {
  it("keeps joined marked spans", () => {
    const result = validateMessageSpans("unit N", [
      { text: "unit N", kind: "must_know" },
    ]);
    expect(result.fallbackPlain).toBe(false);
    expect(result.spans[0]?.reason).toBe("Required for full points");
  });

  it("falls back on unknown kinds or mismatched text", () => {
    expect(validateMessageSpans("abc", [{ text: "abc", kind: "glow" }]).fallbackPlain).toBe(true);
    expect(validateMessageSpans("abc", [{ text: "ab", kind: "plain" }]).fallbackPlain).toBe(true);
  });
});

function span(partial: Partial<UnderlineSpan> & Pick<UnderlineSpan, "start" | "end" | "text" | "kind">): UnderlineSpan {
  return {
    id: partial.id ?? `${partial.kind}-${partial.start}`,
    target: "tutor",
    beatId: "b1",
    reason: "test",
    ...partial,
  };
}

describe("spanValidator", () => {
  it("keeps NFC umlauts aligned", () => {
    const text = "Die Größe der Zelle".normalize("NFC");
    const result = validateSpans(text, [span({ start: 4, end: 10, text: "Größe", kind: "key_term" })]);
    expect(result.spans).toHaveLength(1);
    expect(result.spans[0]?.text).toBe("Größe");
  });

  it("drops out-of-bounds and empty spans", () => {
    const result = validateSpans("ATP", [
      span({ start: -1, end: 2, text: "AT", kind: "key_term" }),
      span({ start: 0, end: 9, text: "ATP", kind: "must_know" }),
      span({ start: 1, end: 1, text: "", kind: "correct" }),
    ]);
    expect(result.spans).toHaveLength(0);
    expect(result.dropped).toBe(3);
  });

  it("re-anchors a shifted substring within 25 characters", () => {
    const text = "Cells make ATP in mitochondria.";
    const result = validateSpans(text, [span({ start: 0, end: 3, text: "ATP", kind: "must_know" })]);
    expect(result.reanchored).toBe(1);
    expect(result.spans[0]?.start).toBe(text.indexOf("ATP"));
  });

  it("resolves overlaps by priority mistake > must_know > correct > key_term", () => {
    const text = "oxygen optional";
    const result = validateSpans(text, [
      span({ start: 0, end: 6, text: "oxygen", kind: "key_term" }),
      span({ start: 0, end: 15, text: "oxygen optional", kind: "mistake" }),
    ]);
    expect(result.spans).toHaveLength(1);
    expect(result.spans[0]?.kind).toBe("mistake");
  });

  it("splits plain text without HTML injection", () => {
    const tokens = splitTextWithSpans("Use ATP now", [span({ start: 4, end: 7, text: "ATP", kind: "must_know" })]);
    expect(tokens.map((token) => token.text).join("")).toBe("Use ATP now");
    expect(tokens.some((token) => token.type === "span")).toBe(true);
  });
});
