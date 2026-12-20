import { useState } from "react";

export function StudyChatComposer({
  disabled,
  onSend,
  onAttachPdf,
}: {
  disabled: boolean;
  onSend: (text: string) => void;
  onAttachPdf?: (text: string) => void;
}) {
  const [text, setText] = useState("");
  const [confirm, setConfirm] = useState<{ kind: "photo" | "voice" | "pdf"; value: string } | null>(null);

  if (disabled) {
    return <p className="muted mt-3 text-sm">Hints stay closed until the paper is handed in.</p>;
  }

  return (
    <div className="mt-4">
      <textarea
        className="paper-card min-h-[72px] w-full p-3"
        placeholder="Ask about this unit..."
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          className="tap rounded-md border px-3"
          style={{ borderColor: "var(--hairline)" }}
          onClick={() => setConfirm({ kind: "photo", value: "F = 25 * 4 = 100" })}
        >
          Photo
        </button>
        <button
          type="button"
          className="tap rounded-md border px-3"
          style={{ borderColor: "var(--hairline)" }}
          onClick={() => setConfirm({ kind: "pdf", value: "Candidate PDF · Not yet in the notebook" })}
        >
          PDF
        </button>
        <button
          type="button"
          className="tap rounded-md border px-3"
          style={{ borderColor: "var(--hairline)" }}
          onClick={() => {
            const SpeechCtor = (
              window as Window & {
                SpeechRecognition?: new () => {
                  onresult: ((event: { results: Array<Array<{ transcript: string }>> }) => void) | null;
                  start: () => void;
                };
                webkitSpeechRecognition?: new () => {
                  onresult: ((event: { results: Array<Array<{ transcript: string }>> }) => void) | null;
                  start: () => void;
                };
              }
            ).SpeechRecognition ||
              (
                window as Window & {
                  webkitSpeechRecognition?: new () => {
                    onresult: ((event: { results: Array<Array<{ transcript: string }>> }) => void) | null;
                    start: () => void;
                  };
                }
              ).webkitSpeechRecognition;
            if (!SpeechCtor) {
              setConfirm({ kind: "voice", value: text || "Convert cm to m first." });
              return;
            }
            const rec = new SpeechCtor();
            rec.onresult = (event) => {
              setConfirm({ kind: "voice", value: event.results[0]?.[0]?.transcript ?? "" });
            };
            rec.start();
          }}
        >
          Mic
        </button>
        <button
          type="button"
          className="tap rounded-md border px-3"
          style={{ borderColor: "var(--ink)", background: "var(--ink)", color: "var(--card)" }}
          onClick={() => {
            if (!text.trim()) return;
            onSend(text.trim());
            setText("");
          }}
        >
          Send
        </button>
      </div>
      {confirm ? (
        <div className="paper-card mt-3 p-3">
          <p className="text-sm">
            {confirm.kind === "photo"
              ? "Confirm extracted text before tutoring."
              : confirm.kind === "voice"
                ? "Edit the transcript before sending."
                : "PDF attached as a candidate source."}
          </p>
          <textarea
            className="mt-2 w-full rounded-md border p-2"
            style={{ borderColor: "var(--hairline)", background: "var(--card)" }}
            value={confirm.value}
            onChange={(e) => setConfirm({ ...confirm, value: e.target.value })}
          />
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              className="tap rounded-md border px-3"
              style={{ borderColor: "var(--ink)" }}
              onClick={() => {
                if (confirm.kind === "pdf") onAttachPdf?.(confirm.value);
                else onSend(confirm.value);
                setConfirm(null);
              }}
            >
              Confirm
            </button>
            <button type="button" className="tap rounded-md border px-3" style={{ borderColor: "var(--hairline)" }} onClick={() => setConfirm(null)}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
