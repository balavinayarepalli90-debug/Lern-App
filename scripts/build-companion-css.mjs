/**
 * Compile static Tailwind utility CSS for embedded companion modules
 * (zeno-mod-plan and zeno-mod-probelek), replacing cdn.tailwindcss.com.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from '@tailwindcss/node';
import { Scanner } from '@tailwindcss/oxide';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const companionHtmlPath = path.join(root, 'companion', 'index.html');
const outCssPath = path.join(root, 'companion', 'zeno-tw-modules.css');

const html = fs.readFileSync(companionHtmlPath, 'utf8');

function extractModule(id) {
  const startMarker = `<script type="text/plain" id="${id}">`;
  const start = html.indexOf(startMarker);
  if (start === -1) return '';
  const contentStart = start + startMarker.length;
  const end = html.indexOf('</script>', contentStart);
  if (end === -1) return html.slice(contentStart);
  return html.slice(contentStart, end);
}

const planMod = extractModule('zeno-mod-plan');
const probeMod = extractModule('zeno-mod-probelek');
const combined = `${planMod}\n${probeMod}`;

// Extract all potential class tokens cleanly into a temp file for Oxide Scanner
const tmpDir = path.join(root, '.tmp-tw-scan');
fs.mkdirSync(tmpDir, { recursive: true });
const tmpFile = path.join(tmpDir, 'modules.html');
fs.writeFileSync(tmpFile, combined, 'utf8');

try {
  const twInput = `
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *, [data-theme="dark"], [data-ui-theme="dark"], [data-theme="dark"] *, [data-ui-theme="dark"] *));

@theme {
  --color-desk: #EFE9E1;
  --color-cream: #FFF8F0;
  --color-sheet: #FFFEFC;
  --color-line: #E2D9CE;
  --color-lineStrong: #CFC3B4;
  --color-ink: #1E1C19;
  --color-inkSoft: #4E4A44;
  --color-inkMuted: #7B756D;
  --color-coral: #E0533A;
  --color-coralDark: #B93C26;
  --color-coralTint: #FDF1EE;
  --color-sage: #2C6B5A;
  --color-sageTint: #EFF6F3;
  --font-sans: "Source Sans 3", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --font-serif: "Source Serif 4", "Iowan Old Style", Georgia, Cambria, "Times New Roman", serif;
  --font-mono: "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

@layer base {
  *, ::after, ::before {
    border-color: #E2D9CE;
  }
}
`;

  const compiler = await compile(twInput, {
    base: root,
    onDependency: () => {},
  });

  const scanner = new Scanner({
    sources: [{ base: tmpDir, pattern: '**/*.html', negated: false }],
  });
  const candidates = scanner.scan();
  // Ensure dynamic JS utility tokens are always compiled
  const extra = [
    'hidden', 'block', 'flex', 'inline-flex', 'grid', 'lg:hidden', 'lg:sticky', 'lg:flex-row', 'lg:inline-flex', 'lg:translate-x-0',
    'sm:hidden', 'sm:inline', 'sm:flex', 'sm:grid-cols-2', 'sm:grid-cols-4', 'sm:grid-cols-[1fr_112px]', 'sm:px-10', 'sm:px-6', 'sm:px-9', 'sm:py-10', 'sm:py-9',
    'md:grid-cols-2', 'md:border-l', 'md:border-line', 'md:pl-4',
    '-translate-x-full', 'translate-x-full', 'translate-x-[18px]', 'translate-x-[2px]',
    'bg-coral', 'bg-sage', 'bg-ink', 'bg-desk', 'bg-sheet', 'bg-cream', 'bg-transparent', 'bg-lineStrong', 'bg-white',
    'bg-desk/80', 'bg-desk/70', 'bg-desk/50', 'bg-desk/95', 'bg-cream/80', 'bg-ink/25', 'bg-ink/30', 'bg-black/[0.06]', 'bg-black/[0.04]', 'bg-black/[0.02]',
    'border-coral', 'border-ink', 'border-line', 'border-lineStrong', 'border-transparent', 'border-[#3B7D6D]/35', 'border-[#F06449]/40',
    'bg-[#3B7D6D]/10', 'bg-[#F06449]/10', 'hover:bg-[#3B7D6D]/20', 'hover:bg-[#F06449]/20', 'hover:bg-[#F06449]/[0.04]',
    'text-coral', 'text-coralDark', 'text-sage', 'text-ink', 'text-inkSoft', 'text-inkMuted', 'text-cream', 'text-cream/70', 'text-white',
    'text-[#2B5E52]', 'text-[#D94E34]', 'accent-[#3B5B7A]', 'accent-[#3B7D6D]', 'accent-[#F06449]',
    'line-through', 'underline', 'cursor-crosshair', 'pointer-events-none',
    'opacity-45', 'opacity-50', 'opacity-75', 'opacity-80', 'opacity-85', 'opacity-90', 'opacity-100',
    'dark:bg-black/20', 'dark:bg-[#292524]', 'dark:border-[#443E3A]'
  ];
  const allCandidates = Array.from(new Set([...candidates, ...extra]));
  const css = compiler.build(allCandidates);
  fs.writeFileSync(outCssPath, css, 'utf8');
  console.log(`Built companion/zeno-tw-modules.css (${(css.length / 1024).toFixed(1)} kB, ${allCandidates.length} candidates).`);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
