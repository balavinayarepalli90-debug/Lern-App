import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

export function EquationBlock({ wordEquation, latex }: { wordEquation?: string; latex: string }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, { throwOnError: false, displayMode: true, output: 'html' });
    } catch {
      return '';
    }
  }, [latex]);

  return (
    <figure className="my-3 overflow-x-auto rounded-[8px] px-3 py-3 text-center" style={{ background: 'var(--eq-bg)' }}>
      {wordEquation && <p className="mb-2 text-[15px] leading-6">{wordEquation}</p>}
      {html ? (
        <div className="katex-display-wrap text-[16px]" dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <code className="font-mono text-sm">{latex}</code>
      )}
    </figure>
  );
}
