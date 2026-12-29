import { useState } from 'react';
import { Code2, Play, RotateCcw } from 'lucide-react';
import { portfolioConfig } from '../data/portfolioConfig';

function simulateSnippetOutput(id: string, code: string): string {
  if (id === 'mpc-projectile') {
    const match = code.match(/v\s*,\s*angle\s*=\s*([0-9.]+)\s*,\s*([0-9.]+)/);
    const v = match ? parseFloat(match[1]) : 24.0;
    const angle = match ? parseFloat(match[2]) : 45.0;
    const g = 9.81;
    const theta = (angle * Math.PI) / 180;
    const h = (v ** 2 * Math.sin(theta) ** 2) / (2 * g);
    const t = (2 * v * Math.sin(theta)) / g;
    const r = (v ** 2 * Math.sin(2 * theta)) / g;
    return `Launch: ${v.toFixed(1)} m/s at ${angle.toFixed(1)} deg\nMax Height: ${h.toFixed(2)} m | Flight Time: ${t.toFixed(2)} s | Range: ${r.toFixed(2)} m`;
  }
  if (id === 'fibonacci') {
    const match = code.match(/fibonacci\(\s*(\d+)\s*\)/);
    const n = match ? Math.min(Math.max(parseInt(match[1], 10), 1), 25) : 10;
    const seq = [0, 1];
    while (seq.length < n) seq.push(seq[seq.length - 1] + seq[seq.length - 2]);
    return `First ${n} Fibonacci numbers: [${seq.slice(0, n).join(', ')}]`;
  }
  if (id === 'primes') {
    const match = code.match(/range\(\s*1\s*,\s*(\d+)\s*\)/);
    const limit = match ? Math.min(Math.max(parseInt(match[1], 10), 2), 200) : 50;
    const primes: number[] = [];
    for (let num = 2; num < limit; num++) {
      let ok = true;
      for (let d = 2; d * d <= num; d++) {
        if (num % d === 0) {
          ok = false;
          break;
        }
      }
      if (ok) primes.push(num);
    }
    return `Primes below ${limit}: [${primes.join(', ')}]`;
  }
  return 'Executed snippet preview successfully.';
}

export function PythonPlayground() {
  const snippets = portfolioConfig.skills.pythonSnippets;
  const [activeId, setActiveId] = useState(snippets[0].id);
  const [code, setCode] = useState<string>(snippets[0].code);
  const [output, setOutput] = useState<string>(
    simulateSnippetOutput(snippets[0].id, snippets[0].code)
  );

  const selectSnippet = (id: string) => {
    const found = snippets.find((s) => s.id === id);
    if (!found) return;
    setActiveId(found.id);
    setCode(found.code);
    setOutput(simulateSnippetOutput(found.id, found.code));
  };

  const handleRun = () => {
    setOutput(simulateSnippetOutput(activeId, code));
  };

  const handleReset = () => {
    const found = snippets.find((s) => s.id === activeId) ?? snippets[0];
    setCode(found.code);
    setOutput(simulateSnippetOutput(found.id, found.code));
  };

  return (
    <article className="flex flex-col rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#9272FF]">
            <Code2 className="h-4 w-4" />
            <span>Python Sandbox</span>
          </div>
          <h3 className="mt-1.5 font-display text-xl font-bold text-[var(--vn-ink)]">
            Interactive Code Snippets
          </h3>
          <p className="mt-1 text-sm text-[var(--vn-muted)]">
            Explore MPC projectile math, Fibonacci numbers, and prime checks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset code snippet"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--vn-border)] text-[var(--vn-muted)] hover:border-[#9272FF]/60 hover:text-[var(--vn-ink)]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleRun}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF557F] to-[#9272FF] px-4 py-2 text-xs font-semibold text-[#09070D] hover:brightness-110"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Run</span>
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {snippets.map((snippet) => (
          <button
            key={snippet.id}
            type="button"
            onClick={() => selectSnippet(snippet.id)}
            className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              activeId === snippet.id
                ? 'border-[#9272FF]/60 bg-[#9272FF]/15 text-[var(--vn-ink)]'
                : 'border-[var(--vn-border)] text-[var(--vn-muted)] hover:text-[var(--vn-ink)]'
            }`}
          >
            {snippet.title}
          </button>
        ))}
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-[var(--vn-border)] bg-[#09070D]">
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          aria-label="Python snippet editor"
          rows={9}
          className="w-full resize-none bg-transparent p-4 font-mono text-xs leading-relaxed text-[#F5F1F7] focus:outline-none"
        />
        <div className="border-t border-white/10 bg-white/[0.03] px-4 py-3">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#A69EAC]">Output</p>
          <pre className="mt-1 overflow-x-auto font-mono text-xs leading-relaxed text-emerald-400">
            <code>{output}</code>
          </pre>
        </div>
      </div>
    </article>
  );
}
