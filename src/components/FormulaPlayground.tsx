import React, { useState } from 'react';
import { formatGermanNumber } from '../utils/gradingEngine';

export const FormulaPlayground: React.FC = () => {
  const [simMode, setSimMode] = useState<'hooke' | 'lever' | 'pulley'>('hooke');

  // Hooke's Law: F = D * s
  const [springD, setSpringD] = useState(20); // N/cm
  const [springS, setSpringS] = useState(5); // cm
  const hookeForce = springD * springS;

  // Lever Law: F1 * l1 = F2 * l2
  const [f1, setF1] = useState(40); // N
  const [l1, setL1] = useState(50); // cm
  const [l2, setL2] = useState(25); // cm
  const f2Equilibrium = (f1 * l1) / l2;
  const torqueRatio = (f1 * l1) / (f2Equilibrium * l2); // always balanced when showing required F2

  // Pulley: F_Zug = (m * 10) / n
  const [massKg, setMassKg] = useState(36);
  const [strandsN, setStrandsN] = useState(4);
  const [liftH, setLiftH] = useState(1.5);
  const weightForce = massKg * 10;
  const pullForce = weightForce / strandsN;
  const pullDistance = liftH * strandsN;

  // Generate SVG spring zigzag path dynamically from springS
  const buildSpringPath = (stretchCm: number) => {
    const startY = 30;
    const endY = 95 + stretchCm * 12;
    const coils = 8;
    const step = (endY - startY) / coils;
    let d = `M 160 ${startY} `;
    for (let i = 0; i < coils; i++) {
      const yMid1 = startY + i * step + step * 0.25;
      const yMid2 = startY + i * step + step * 0.75;
      d += `L 182 ${yMid1.toFixed(1)} L 138 ${yMid2.toFixed(1)} `;
    }
    d += `L 160 ${endY.toFixed(1)}`;
    return { d, endY };
  };

  const spring = buildSpringPath(springS);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F2EFE9]">
            Interactive Formula Playground (Live SVG Physics Models)
          </h3>
          <p className="text-xs text-[#57534C] dark:text-[#B0AA9F]">
            Drag sliders to see real-time mechanical changes instead of memorizing letters blindly.
          </p>
        </div>
        <div className="inline-flex items-center p-0.5 rounded-md border border-[#E6E3DC] dark:border-[#322F29] bg-[#F7F6F2] dark:bg-[#262420]">
          {(
            [
              ['hooke', 'Hooke (F = D · s)'],
              ['lever', 'Lever (F₁·l₁ = F₂·l₂)'],
              ['pulley', 'Flaschenzug (F_G / n)'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSimMode(key)}
              className={`px-2.5 py-1 text-xs font-medium rounded-[4px] whitespace-nowrap transition-colors ${
                simMode === key
                  ? 'bg-[#1C1B19] text-white dark:bg-[#F2EFE9] dark:text-[#141412]'
                  : 'text-[#57534C] dark:text-[#B0AA9F] hover:text-[#1C1B19] dark:hover:text-[#F2EFE9]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Two-zone Educational Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Interactive Visual SVG Stage (7 cols) */}
        <div className="lg:col-span-7 rounded-md border border-[#E6E3DC] dark:border-[#322F29] bg-[#FDFCF9] dark:bg-[#22201C] p-4 flex items-center justify-center">
          {simMode === 'hooke' && (
            <svg viewBox="0 0 360 270" className="w-full max-w-[360px] h-auto" aria-label="Hooke's law coiled spring diagram">
              {/* Ceiling */}
              <line x1="80" y1="22" x2="240" y2="22" className="stroke-[#1C1B19] dark:stroke-[#F2EFE9]" strokeWidth="3" />
              <line x1="160" y1="22" x2="160" y2="30" className="stroke-[#1C1B19] dark:stroke-[#F2EFE9]" strokeWidth="2" />
              {/* Coiled Spring */}
              <path d={spring.d} fill="none" className="stroke-[#3B5B7A] dark:stroke-[#89B4DF]" strokeWidth="2.5" strokeLinejoin="round" />
              {/* Hanging Weight */}
              <rect
                x="132"
                y={spring.endY}
                width="56"
                height="34"
                rx="3"
                className="fill-white dark:fill-[#262420] stroke-[#1C1B19] dark:stroke-[#F2EFE9]"
                strokeWidth="2"
              />
              <text
                x="160"
                y={spring.endY + 21}
                textAnchor="middle"
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
                className="fill-[#1C1B19] dark:fill-[#F2EFE9]"
                fontWeight="600"
              >
                {hookeForce} N
              </text>
              {/* Extension s indicator */}
              <line x1="228" y1="95" x2="228" y2={spring.endY} className="stroke-[#C62828] dark:stroke-[#F06A6A]" strokeWidth="2" />
              <line x1="222" y1="95" x2="234" y2="95" className="stroke-[#C62828] dark:stroke-[#F06A6A]" strokeWidth="1.5" />
              <line x1="222" y1={spring.endY} x2="234" y2={spring.endY} className="stroke-[#C62828] dark:stroke-[#F06A6A]" strokeWidth="1.5" />
              <text x="242" y={(95 + spring.endY) / 2 + 4} fontSize="11" fontFamily="IBM Plex Mono, monospace" className="fill-[#C62828] dark:fill-[#F06A6A]" fontWeight="600">
                s = {springS} cm
              </text>
              {/* Formula readout */}
              <text x="20" y="254" fontSize="11" fontFamily="IBM Plex Mono, monospace" className="fill-[#57534C] dark:fill-[#B0AA9F]">
                F = D · s = {springD} N/cm · {springS} cm = {hookeForce} N
              </text>
            </svg>
          )}

          {simMode === 'lever' && (
            <svg viewBox="0 0 380 240" className="w-full max-w-[380px] h-auto" aria-label="Two-sided lever equilibrium diagram">
              {/* Fulcrum */}
              <polygon points="190,145 170,192 210,192" className="fill-[#E6E3DC] dark:fill-[#322F29] stroke-[#1C1B19] dark:stroke-[#F2EFE9]" strokeWidth="2" />
              {/* Beam scaled to l1 (left) and l2 (right) */}
              <line
                x1={190 - l1 * 1.8}
                y1="142"
                x2={190 + l2 * 1.8}
                y2="142"
                className="stroke-[#1C1B19] dark:stroke-[#F2EFE9]"
                strokeWidth="5"
                strokeLinecap="round"
              />
              {/* Left Force F1 arrow */}
              <line
                x1={190 - l1 * 1.8}
                y1="142"
                x2={190 - l1 * 1.8}
                y2="202"
                className="stroke-[#3B5B7A] dark:stroke-[#89B4DF]"
                strokeWidth="3"
              />
              <polygon
                points={`${190 - l1 * 1.8},210 ${190 - l1 * 1.8 - 6},198 ${190 - l1 * 1.8 + 6},198`}
                className="fill-[#3B5B7A] dark:fill-[#89B4DF]"
              />
              <text x={190 - l1 * 1.8} y="128" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono, monospace" className="fill-[#3B5B7A] dark:fill-[#89B4DF]" fontWeight="600">
                F₁ = {f1} N
              </text>
              {/* Right Load F2 arrow */}
              <line
                x1={190 + l2 * 1.8}
                y1="142"
                x2={190 + l2 * 1.8}
                y2="202"
                className="stroke-[#C62828] dark:stroke-[#F06A6A]"
                strokeWidth="3"
              />
              <polygon
                points={`${190 + l2 * 1.8},210 ${190 + l2 * 1.8 - 6},198 ${190 + l2 * 1.8 + 6},198`}
                className="fill-[#C62828] dark:fill-[#F06A6A]"
              />
              <text x={190 + l2 * 1.8} y="128" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono, monospace" className="fill-[#C62828] dark:fill-[#F06A6A]" fontWeight="600">
                F₂ = {formatGermanNumber(f2Equilibrium)} N
              </text>
              {/* Arm lengths */}
              <text x={190 - l1 * 0.9} y="106" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" className="fill-[#57534C] dark:fill-[#B0AA9F]">
                l₁ = {l1} cm
              </text>
              <text x={190 + l2 * 0.9} y="106" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" className="fill-[#57534C] dark:fill-[#B0AA9F]">
                l₂ = {l2} cm
              </text>
              <text x="190" y="230" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono, monospace" className="fill-[#3A5F4C] dark:fill-[#86C79C]">
                Gleichgewicht ({torqueRatio === 1 ? 'Balanciert' : ''}): {f1 * l1} N·cm = {Math.round(f2Equilibrium * l2)} N·cm
              </text>
            </svg>
          )}

          {simMode === 'pulley' && (
            <svg viewBox="0 0 360 260" className="w-full max-w-[360px] h-auto" aria-label="Pulley system diagram">
              <line x1="70" y1="22" x2="290" y2="22" className="stroke-[#1C1B19] dark:stroke-[#F2EFE9]" strokeWidth="3" />
              {/* Top fixed pulley */}
              <circle cx="170" cy="64" r="24" className="fill-white dark:fill-[#262420] stroke-[#1C1B19] dark:stroke-[#F2EFE9]" strokeWidth="2.2" />
              <line x1="170" y1="22" x2="170" y2="64" className="stroke-[#1C1B19] dark:stroke-[#F2EFE9]" strokeWidth="2" />
              {/* Bottom movable pulley */}
              <circle cx="170" cy="156" r="24" className="fill-white dark:fill-[#262420] stroke-[#3B5B7A] dark:stroke-[#89B4DF]" strokeWidth="2.2" />
              {/* Load-bearing strands */}
              {Array.from({ length: strandsN }).map((_, idx) => {
                const x = 148 + (idx * 44) / Math.max(1, strandsN - 1);
                return (
                  <line
                    key={idx}
                    x1={x}
                    y1="64"
                    x2={x}
                    y2="156"
                    className="stroke-[#3B5B7A] dark:stroke-[#89B4DF]"
                    strokeWidth="2"
                  />
                );
              })}
              {/* Pulling rope */}
              <line x1="194" y1="64" x2="265" y2="150" className="stroke-[#C62828] dark:stroke-[#F06A6A]" strokeWidth="2.5" />
              <text x="272" y="138" fontSize="11" fontFamily="IBM Plex Mono, monospace" className="fill-[#C62828] dark:fill-[#F06A6A]" fontWeight="600">
                F_Zug = {formatGermanNumber(pullForce)} N
              </text>
              <text x="272" y="155" fontSize="10" fontFamily="IBM Plex Mono, monospace" className="fill-[#57534C] dark:fill-[#B0AA9F]">
                s_Zug = {formatGermanNumber(pullDistance)} m
              </text>
              {/* Hanging Crate */}
              <rect x="138" y="192" width="64" height="40" rx="3" className="fill-white dark:fill-[#262420] stroke-[#1C1B19] dark:stroke-[#F2EFE9]" strokeWidth="2" />
              <text x="170" y="216" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono, monospace" className="fill-[#1C1B19] dark:fill-[#F2EFE9]" fontWeight="600">
                {weightForce} N
              </text>
              <text x="170" y="249" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono, monospace" className="fill-[#57534C] dark:fill-[#B0AA9F]">
                n = {strandsN} tragende Seile · h = {formatGermanNumber(liftH)} m
              </text>
            </svg>
          )}
        </div>

        {/* Parameter Controls (5 cols) */}
        <div className="lg:col-span-5 rounded-md border border-[#E6E3DC] dark:border-[#322F29] bg-white dark:bg-[#1D1C19] p-4 space-y-4 flex flex-col justify-between">
          {simMode === 'hooke' && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-[#1C1B19] dark:text-[#F2EFE9]">Spring Constant (D)</span>
                  <span className="font-mono tabular-nums text-[#3B5B7A] dark:text-[#89B4DF] font-semibold">{springD} N/cm</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={50}
                  step={1}
                  value={springD}
                  onChange={(e) => setSpringD(Number(e.target.value))}
                  aria-label="Spring constant D"
                  className="w-full accent-[#1C1B19] dark:accent-[#F2EFE9]"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-[#1C1B19] dark:text-[#F2EFE9]">Extension (s)</span>
                  <span className="font-mono tabular-nums text-[#C62828] dark:text-[#F06A6A] font-semibold">{springS} cm</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={springS}
                  onChange={(e) => setSpringS(Number(e.target.value))}
                  aria-label="Spring extension s"
                  className="w-full accent-[#1C1B19] dark:accent-[#F2EFE9]"
                />
              </div>
              <div className="rounded border border-[#E6E3DC] dark:border-[#322F29] bg-[#FDFCF9] dark:bg-[#22201C] p-3 font-mono text-xs text-[#1C1B19] dark:text-[#F2EFE9] space-y-1">
                <div>F = D · s = <strong>{hookeForce} N</strong></div>
                <div className="text-[#57534C] dark:text-[#B0AA9F]">Rearranged: s = F / D = {hookeForce} N / {springD} N/cm = {springS} cm</div>
              </div>
            </div>
          )}

          {simMode === 'lever' && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-[#1C1B19] dark:text-[#F2EFE9]">Force Left (F₁)</span>
                  <span className="font-mono tabular-nums font-semibold text-[#1C1B19] dark:text-[#F2EFE9]">{f1} N</span>
                </div>
                <input type="range" min={10} max={100} step={5} value={f1} onChange={(e) => setF1(Number(e.target.value))} aria-label="Force left F1" className="w-full accent-[#1C1B19] dark:accent-[#F2EFE9]" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-[#1C1B19] dark:text-[#F2EFE9]">Kraftarm Left (l₁)</span>
                  <span className="font-mono tabular-nums font-semibold text-[#1C1B19] dark:text-[#F2EFE9]">{l1} cm</span>
                </div>
                <input type="range" min={20} max={80} step={5} value={l1} onChange={(e) => setL1(Number(e.target.value))} aria-label="Lever arm left l1" className="w-full accent-[#1C1B19] dark:accent-[#F2EFE9]" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-[#1C1B19] dark:text-[#F2EFE9]">Lastarm Right (l₂)</span>
                  <span className="font-mono tabular-nums font-semibold text-[#1C1B19] dark:text-[#F2EFE9]">{l2} cm</span>
                </div>
                <input type="range" min={15} max={80} step={5} value={l2} onChange={(e) => setL2(Number(e.target.value))} aria-label="Load arm right l2" className="w-full accent-[#1C1B19] dark:accent-[#F2EFE9]" />
              </div>
              <div className="rounded border border-[#E6E3DC] dark:border-[#322F29] bg-[#FDFCF9] dark:bg-[#22201C] p-3 font-mono text-xs text-[#1C1B19] dark:text-[#F2EFE9]">
                Required F₂ = (F₁ · l₁) / l₂ = <strong>{formatGermanNumber(f2Equilibrium)} N</strong>
              </div>
            </div>
          )}

          {simMode === 'pulley' && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-[#1C1B19] dark:text-[#F2EFE9]">Mass (m)</span>
                  <span className="font-mono tabular-nums font-semibold text-[#1C1B19] dark:text-[#F2EFE9]">{massKg} kg (F_G = {weightForce} N)</span>
                </div>
                <input type="range" min={6} max={80} step={2} value={massKg} onChange={(e) => setMassKg(Number(e.target.value))} aria-label="Load mass kg" className="w-full accent-[#1C1B19] dark:accent-[#F2EFE9]" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-[#1C1B19] dark:text-[#F2EFE9]">Load-Bearing Strands (n)</span>
                  <span className="font-mono tabular-nums font-semibold text-[#1C1B19] dark:text-[#F2EFE9]">{strandsN} Seile</span>
                </div>
                <input type="range" min={2} max={6} step={1} value={strandsN} onChange={(e) => setStrandsN(Number(e.target.value))} aria-label="Load-bearing strands n" className="w-full accent-[#1C1B19] dark:accent-[#F2EFE9]" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-[#1C1B19] dark:text-[#F2EFE9]">Lift Height (h)</span>
                  <span className="font-mono tabular-nums font-semibold text-[#1C1B19] dark:text-[#F2EFE9]">{formatGermanNumber(liftH)} m</span>
                </div>
                <input type="range" min={0.5} max={4} step={0.5} value={liftH} onChange={(e) => setLiftH(Number(e.target.value))} aria-label="Lift height h" className="w-full accent-[#1C1B19] dark:accent-[#F2EFE9]" />
              </div>
              <div className="rounded border border-[#E6E3DC] dark:border-[#322F29] bg-[#FDFCF9] dark:bg-[#22201C] p-3 font-mono text-xs text-[#1C1B19] dark:text-[#F2EFE9] space-y-1">
                <div>F_Zug = F_G / n = <strong>{formatGermanNumber(pullForce)} N</strong></div>
                <div>s_Zug = n · h = <strong>{formatGermanNumber(pullDistance)} m</strong></div>
              </div>
            </div>
          )}

          <p className="text-[11px] text-[#57534C] dark:text-[#B0AA9F] pt-2 border-t border-[#E6E3DC] dark:border-[#322F29]">
            Grounded in [AB S. 1–3]. Notice how halving force always doubles distance (Goldene Regel der Mechanik).
          </p>
        </div>
      </div>
    </div>
  );
};
