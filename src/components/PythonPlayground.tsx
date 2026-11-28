import { useEffect, useRef, useState } from 'react';
import { Loader2, Play, RotateCcw, SquareTerminal } from 'lucide-react';
import { portfolioConfig } from '../data/portfolioConfig';

const WORKER_SCRIPT = `
let pyodideReadyPromise = null;

async function ensurePyodide() {
  if (!pyodideReadyPromise) {
    importScripts("https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js");
    pyodideReadyPromise = loadPyodide({
      indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/",
    });
  }
  return pyodideReadyPromise;
}

self.onmessage = async (event) => {
  const { id, code } = event.data || {};
  try {
    const pyodide = await ensurePyodide();
    const stdout = [];
    const stderr = [];
    pyodide.setStdout({ batched: (line) => stdout.push(line) });
    pyodide.setStderr({ batched: (line) => stderr.push(line) });
    await pyodide.runPythonAsync(String(code || ""));
    self.postMessage({
      id,
      ok: true,
      output: stdout.join("\\n") || "(Execution completed with no stdout output)",
      error: stderr.join("\\n") || null,
    });
  } catch (err) {
    self.postMessage({
      id,
      ok: false,
      output: "",
      error: err && err.message ? err.message : "Python execution failed.",
    });
  }
};
`;

const EXECUTION_TIMEOUT_MS = 12000;

export function PythonPlayground() {
  const snippets = portfolioConfig.skills.pythonSnippets;
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [code, setCode] = useState(snippets[0].code);
  const [status, setStatus] = useState<'idle' | 'loading-runtime' | 'running' | 'done' | 'error'>('idle');
  const [output, setOutput] = useState<string>(
    'Click Run Python to execute this script live in an isolated browser Web Worker (Pyodide is only downloaded when you run code).'
  );
  const [runtimeLoaded, setRuntimeLoaded] = useState(false);

  const workerRef = useRef<Worker | null>(null);
  const workerUrlRef = useRef<string | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const runCounterRef = useRef(0);

  const cleanupWorker = () => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    if (workerUrlRef.current) {
      URL.revokeObjectURL(workerUrlRef.current);
      workerUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => cleanupWorker();
  }, []);

  const ensureWorker = (): Worker => {
    if (workerRef.current) return workerRef.current;
    const blob = new Blob([WORKER_SCRIPT], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    workerUrlRef.current = url;
    const worker = new Worker(url);
    workerRef.current = worker;
    return worker;
  };

  const handleSelectSnippet = (idx: number) => {
    setSelectedIdx(idx);
    setCode(snippets[idx].code);
    setStatus('idle');
  };

  const handleRun = () => {
    if (typeof Worker === 'undefined') {
      setStatus('error');
      setOutput('Web Workers are unavailable in this browser.');
      return;
    }

    const runId = ++runCounterRef.current;
    setStatus(runtimeLoaded ? 'running' : 'loading-runtime');
    setOutput(
      runtimeLoaded
        ? 'Executing Python in isolated worker...'
        : 'Downloading Python WebAssembly runtime (~10 MB) on demand...'
    );

    try {
      const worker = ensureWorker();

      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = window.setTimeout(() => {
        if (runCounterRef.current !== runId) return;
        cleanupWorker();
        setRuntimeLoaded(false);
        setStatus('error');
        setOutput('Execution timed out and the worker was terminated to keep the page responsive.');
      }, EXECUTION_TIMEOUT_MS);

      worker.onmessage = (event) => {
        const msg = event.data as {
          id?: number;
          ok?: boolean;
          output?: string;
          error?: string | null;
        };
        if (msg?.id !== runId) return;
        if (timeoutRef.current !== null) {
          window.clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
        setRuntimeLoaded(true);

        if (msg.ok) {
          setStatus('done');
          const combined = [msg.output, msg.error ? `Stderr:\n${msg.error}` : '']
            .filter(Boolean)
            .join('\n\n');
          setOutput(combined);
        } else {
          setStatus('error');
          setOutput(msg.error || 'Python execution raised an error.');
        }
      };

      worker.onerror = () => {
        if (runCounterRef.current !== runId) return;
        cleanupWorker();
        setRuntimeLoaded(false);
        setStatus('error');
        setOutput(
          'Could not load the Pyodide runtime (network may be offline or blocked). You can still edit and copy code.'
        );
      };

      worker.postMessage({ id: runId, code });
    } catch {
      setStatus('error');
      setOutput('Failed to start Python sandbox worker.');
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-medium text-[var(--vn-accent-crimson)]">
            Interactive Python Sandbox
          </p>
          <h3 className="mt-0.5 font-display text-lg font-bold text-[var(--vn-ink)]">
            Run Live Python in Your Browser
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {snippets.map((snippet, idx) => (
            <button
              key={snippet.id}
              type="button"
              onClick={() => handleSelectSnippet(idx)}
              className={`min-h-[34px] rounded-lg border px-3 py-1 text-xs font-medium transition-colors ${
                selectedIdx === idx
                  ? 'border-[#FF557F]/55 bg-[#FF557F]/12 text-[var(--vn-ink)]'
                  : 'border-[var(--vn-border)] text-[var(--vn-muted)] hover:text-[var(--vn-ink)]'
              }`}
            >
              {snippet.title}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-[var(--vn-border)] bg-[#09070D]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-2.5">
          <span className="inline-flex items-center gap-2 font-mono text-xs text-[#A69EAC]">
            <SquareTerminal className="h-3.5 w-3.5 text-[#FF557F]" />
            <span>{snippets[selectedIdx].tag}</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCode(snippets[selectedIdx].code)}
              aria-label="Reset code snippet"
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1 text-xs text-[#A69EAC] hover:text-[#F5F1F7]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={handleRun}
              disabled={status === 'loading-runtime' || status === 'running'}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg bg-[#FF557F] px-3.5 py-1 text-xs font-semibold text-[#09070D] hover:brightness-110 disabled:opacity-60"
            >
              {status === 'loading-runtime' || status === 'running' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>
                {status === 'loading-runtime'
                  ? 'Loading Python...'
                  : status === 'running'
                    ? 'Running...'
                    : 'Run Python'}
              </span>
            </button>
          </div>
        </div>

        <label htmlFor="python-sandbox-editor" className="sr-only">
          Python code editor
        </label>
        <textarea
          id="python-sandbox-editor"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          rows={9}
          spellCheck={false}
          className="w-full resize-y bg-[#09070D] p-4 font-mono text-xs leading-relaxed text-[#F5F1F7] focus:outline-none"
        />

        <div className="border-t border-white/[0.08] bg-[#100C16] px-4 py-3">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#A69EAC]">
            Console Output
          </p>
          <pre
            className={`mt-1 font-mono text-xs leading-relaxed whitespace-pre-wrap ${
              status === 'error'
                ? 'text-[#FF557F]'
                : status === 'done'
                  ? 'text-emerald-300'
                  : 'text-[#A69EAC]'
            }`}
          >
            {output}
          </pre>
        </div>
      </div>
    </div>
  );
}
