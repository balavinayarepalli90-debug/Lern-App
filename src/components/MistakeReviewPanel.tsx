import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  GitBranch,
  Headphones,
  HelpCircle,
  PenTool,
  RefreshCw,
} from 'lucide-react';
import type { LanguageMode, ProbeLEKExam } from '../types/study';

interface MistakeReviewPanelProps {
  exam: ProbeLEKExam;
  subjectName: string;
  languageMode: LanguageMode;
  onOpenMistakePodcast: () => void;
  onAutoRebuildPlan: (missedTopics: string[]) => void;
}

interface MissedNode {
  id: string;
  aufgabeId: string;
  code: string;
  penalty: number;
  snippet: string;
  whatWentWrong: string;
  fullPointExample: string;
  ruleToRemember: string;
  citation: string;
}

export const MistakeReviewPanel: React.FC<MistakeReviewPanelProps> = ({
  exam,
  subjectName,
  languageMode,
  onOpenMistakePodcast,
  onAutoRebuildPlan,
}) => {
  const isDe = languageMode === 'de_only';
  const [tab, setTab] = useState<'whiteboard' | 'mindmap' | 'check'>('whiteboard');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [rebuiltNotice, setRebuiltNotice] = useState(false);

  const missedNodes: MissedNode[] = useMemo(() => {
    return exam.tasks.flatMap((task) =>
      task.marks
        .filter((m) => m.penalty < 0)
        .map((m) => ({
          id: m.id,
          aufgabeId: task.aufgabeId,
          code: m.korrekturzeichen,
          penalty: m.penalty,
          snippet: m.targetSnippet || task.studentAnswer.slice(0, 75),
          whatWentWrong: m.whatWentWrong || 'Partial deduction on this step.',
          fullPointExample: m.fullPointExample,
          ruleToRemember: m.ruleToRemember,
          citation: task.sourceCitation,
        }))
    );
  }, [exam]);

  if (missedNodes.length === 0) return null;

  const activeNode = missedNodes.find((n) => n.id === selectedId) || missedNodes[0];

  return (
    <section className="rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-4 sm:p-5 space-y-4 no-print">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C62828] dark:text-[#E05252]">
            {isDe ? 'Fehler-Auswertung · Whiteboard & Mindmap' : 'Upgraded Mistake Review · Whiteboard & Mind Map'}
          </p>
          <h3 className="font-serif text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
            {missedNodes.length}{' '}
            {isDe
              ? `Rotstift-Stelle${missedNodes.length === 1 ? '' : 'n'} Schritt für Schritt reparieren`
              : `red-pen deduction${missedNodes.length === 1 ? '' : 's'} broken down visually`}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenMistakePodcast}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E6E3DC] dark:border-[#33302A] px-2.5 py-1.5 text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]"
          >
            <Headphones className="w-3.5 h-3.5" />
            {isDe ? 'Fehler-Podcast' : 'Mistake Podcast'}
          </button>
          <button
            type="button"
            onClick={() => {
              onAutoRebuildPlan(missedNodes.map((n) => `Aufgabe ${n.aufgabeId}: ${n.code} — ${n.ruleToRemember}`));
              setRebuiltNotice(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1C1B19] text-[#F7F6F2] dark:bg-[#F0EDE6] dark:text-[#161513] px-3 py-1.5 text-xs font-medium"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {rebuiltNotice
              ? isDe
                ? 'Lernplan aktualisiert ✓'
                : 'Study Plan Rebuilt ✓'
              : isDe
                ? 'Lernplan neu planen'
                : 'Auto-Rebuild Study Plan'}
          </button>
        </div>
      </div>

      {/* Mode Switch */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E6E3DC] dark:border-[#33302A] pb-3">
        {(
          [
            { id: 'whiteboard', label: isDe ? 'KI-Whiteboard' : 'AI Whiteboard', icon: PenTool },
            { id: 'mindmap', label: isDe ? 'Fehler-Mindmap' : 'Mistake Mind Map', icon: GitBranch },
            { id: 'check', label: isDe ? '1-Frage-Check' : 'Inline Check Quiz', icon: HelpCircle },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-[#1C1B19] bg-[#1C1B19] text-[#F7F6F2] dark:border-[#F0EDE6] dark:bg-[#F0EDE6] dark:text-[#161513]'
                  : 'border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: AI Whiteboard Step Sketch */}
      {tab === 'whiteboard' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            {missedNodes.map((node) => (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedId(node.id)}
                className={`w-full text-left rounded-lg border p-2.5 text-xs transition-colors ${
                  activeNode.id === node.id
                    ? 'border-[#C62828] dark:border-[#E05252] bg-[#C62828]/5 dark:bg-[#E05252]/10'
                    : 'border-[#E6E3DC] dark:border-[#33302A] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]'
                }`}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span className="text-[#1C1B19] dark:text-[#F0EDE6]">Aufgabe {node.aufgabeId}</span>
                  <span className="font-mono text-[#C62828] dark:text-[#E05252]">
                    {node.code} ({node.penalty.toFixed(1).replace('.', ',')} P.)
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#57534C] dark:text-[#A39E93] line-clamp-1">
                  {node.whatWentWrong}
                </p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-2 rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] p-4 space-y-3">
            <div className="flex items-center justify-between text-[11px] text-[#57534C] dark:text-[#A39E93]">
              <span className="font-semibold uppercase tracking-wider">
                Whiteboard · Aufgabe {activeNode.aufgabeId} ({activeNode.code})
              </span>
              <span className="font-mono">[{activeNode.citation}]</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-lg border border-[#C62828]/35 dark:border-[#E05252]/40 bg-[#FFFFFF] dark:bg-[#1F1E1B] p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#C62828] dark:text-[#E05252]">
                  1. What cost points
                </div>
                <p className="mt-1 text-xs font-mono text-[#1C1B19] dark:text-[#F0EDE6]">{activeNode.snippet}</p>
                <p className="mt-1.5 text-[11px] text-[#57534C] dark:text-[#A39E93]">{activeNode.whatWentWrong}</p>
              </div>

              <div className="rounded-lg border border-[#3A5F4C]/40 dark:border-[#86C79C]/40 bg-[#FFFFFF] dark:bg-[#1F1E1B] p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#3A5F4C] dark:text-[#86C79C]">
                  2. Full-point line
                </div>
                <p className="mt-1 text-xs font-mono text-[#1C1B19] dark:text-[#F0EDE6]">
                  {activeNode.fullPointExample}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] px-3 py-2 text-xs">
              <span className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                {isDe ? 'Merkregel: ' : 'Rule to Lock In: '}
              </span>
              <span className="text-[#57534C] dark:text-[#A39E93]">{activeNode.ruleToRemember}</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Interactive Branching SVG Mistake Mind Map */}
      {tab === 'mindmap' && (
        <div className="space-y-3">
          <div className="rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] p-3 overflow-x-auto">
            <svg viewBox="0 0 680 210" className="w-full min-w-[520px] h-52">
              {/* Central Exam Node */}
              <rect
                x="18"
                y="75"
                width="170"
                height="60"
                rx="10"
                className="fill-[#FFFFFF] dark:fill-[#1F1E1B] stroke-[#1C1B19] dark:stroke-[#F0EDE6]"
                strokeWidth="1.5"
              />
              <text x="103" y="100" textAnchor="middle" fontSize="11" fontWeight="700" className="fill-[#1C1B19] dark:fill-[#F0EDE6]">
                {subjectName}
              </text>
              <text x="103" y="118" textAnchor="middle" fontSize="9.5" className="fill-[#57534C] dark:fill-[#A39E93]">
                {missedNodes.length} Missed Concept{missedNodes.length === 1 ? '' : 's'}
              </text>

              {missedNodes.slice(0, 4).map((node, i) => {
                const count = Math.min(4, missedNodes.length);
                const yCenter = count === 1 ? 105 : 32 + (i * 146) / (count - 1);
                const isSelected = activeNode.id === node.id;
                return (
                  <g
                    key={node.id}
                    onClick={() => setSelectedId(node.id)}
                    className="cursor-pointer"
                  >
                    <path
                      d={`M 188 105 C 245 105, 245 ${yCenter}, 290 ${yCenter}`}
                      fill="none"
                      stroke={isSelected ? '#C62828' : '#A39E93'}
                      strokeWidth={isSelected ? 2 : 1.25}
                    />
                    <rect
                      x="290"
                      y={yCenter - 20}
                      width="158"
                      height="40"
                      rx="8"
                      className="fill-[#FFFFFF] dark:fill-[#1F1E1B]"
                      stroke={isSelected ? '#C62828' : '#E6E3DC'}
                      strokeWidth={isSelected ? 1.8 : 1.2}
                    />
                    <text x="302" y={yCenter - 3} fontSize="10" fontWeight="700" fill="#C62828">
                      A{node.aufgabeId} · {node.code} ({node.penalty.toFixed(1).replace('.', ',')} P.)
                    </text>
                    <text x="302" y={yCenter + 11} fontSize="8.5" className="fill-[#57534C] dark:fill-[#A39E93]">
                      {node.whatWentWrong.slice(0, 26)}…
                    </text>

                    {/* Fix leaf */}
                    <line x1="448" y1={yCenter} x2="480" y2={yCenter} stroke="#3A5F4C" strokeWidth="1.2" />
                    <rect
                      x="480"
                      y={yCenter - 18}
                      width="184"
                      height="36"
                      rx="7"
                      className="fill-[#FFFFFF] dark:fill-[#1F1E1B]"
                      stroke="#3A5F4C"
                      strokeWidth="1.2"
                    />
                    <text x="490" y={yCenter + 3} fontSize="8.5" className="fill-[#3A5F4C] dark:fill-[#86C79C]" fontWeight="600">
                      Fix: {node.ruleToRemember.slice(0, 30)}…
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] px-3.5 py-2.5 text-xs">
            <span className="font-semibold text-[#C62828] dark:text-[#E05252]">
              Aufgabe {activeNode.aufgabeId} ({activeNode.code}):
            </span>{' '}
            <span className="text-[#1C1B19] dark:text-[#F0EDE6]">{activeNode.fullPointExample}</span>
          </div>
        </div>
      )}

      {/* Tab 3: Inline 1-Question Check Quiz */}
      {tab === 'check' && (
        <div className="space-y-2.5">
          {missedNodes.map((node) => {
            const passed = Boolean(checkedIds[node.id]);
            return (
              <div
                key={node.id}
                className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                    Check · Aufgabe {node.aufgabeId} ({node.code})
                  </div>
                  <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
                    {isDe
                      ? `Wie vermeidest du „${node.code}“ beim nächsten Test? Regel: ${node.ruleToRemember}`
                      : `How do you prevent "${node.code}" on the real test? Rule: ${node.ruleToRemember}`}
                  </p>
                  {passed && (
                    <p className="text-xs font-mono text-[#3A5F4C] dark:text-[#86C79C]">
                      Model: {node.fullPointExample}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setCheckedIds((prev) => ({ ...prev, [node.id]: true }))}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
                    passed
                      ? 'border-[#3A5F4C]/40 bg-[#3A5F4C]/10 text-[#3A5F4C] dark:text-[#86C79C]'
                      : 'border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] text-[#1C1B19] dark:text-[#F0EDE6]'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {passed ? (isDe ? 'Verstanden ✓' : 'Locked In ✓') : isDe ? 'Ich kann es erklären' : 'Verify Fix'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
