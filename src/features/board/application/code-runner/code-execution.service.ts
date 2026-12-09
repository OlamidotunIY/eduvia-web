import { transform } from "sucrase";
import type { CodeRunnerLanguage } from "@/shared/domain";

export interface CodeExecutionResult {
  stdout: string;
  stderr: string;
  durationMs: number;
}

const EXECUTION_TIMEOUT_MS = 8000;

/**
 * Sandboxed in-browser code execution for Python (Pyodide WebAssembly Worker),
 * JavaScript, and TypeScript (Sucrase transpile + isolated Web Worker).
 * Zero server cost, instant execution, and protected against infinite loops.
 */
function runJsInWorker(jsCode: string): Promise<CodeExecutionResult> {
  return new Promise((resolve) => {
    const started = performance.now();
    const workerSrc = `
      self.onmessage = async (e) => {
        const logs = [];
        const errs = [];
        const fmt = (v) => {
          if (typeof v === 'string') return v;
          try { return JSON.stringify(v); } catch { return String(v); }
        };
        const console = {
          log: (...args) => logs.push(args.map(fmt).join(' ')),
          info: (...args) => logs.push(args.map(fmt).join(' ')),
          warn: (...args) => errs.push('[warn] ' + args.map(fmt).join(' ')),
          error: (...args) => errs.push(args.map(fmt).join(' ')),
        };
        try {
          const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
          const fn = new AsyncFunction('console', e.data.code);
          const result = await fn(console);
          if (result !== undefined && logs.length === 0) {
            logs.push(fmt(result));
          }
          self.postMessage({ stdout: logs.join('\\n'), stderr: errs.join('\\n') });
        } catch (err) {
          errs.push(err && err.stack ? String(err.stack) : String(err));
          self.postMessage({ stdout: logs.join('\\n'), stderr: errs.join('\\n') });
        }
      };
    `;
    const blob = new Blob([workerSrc], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);

    const timer = window.setTimeout(() => {
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        stdout: "",
        stderr: `Execution timed out after ${EXECUTION_TIMEOUT_MS / 1000}s (possible infinite loop).`,
        durationMs: Math.round(performance.now() - started),
      });
    }, EXECUTION_TIMEOUT_MS);

    worker.onmessage = (ev: MessageEvent<{ stdout: string; stderr: string }>) => {
      window.clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        stdout: ev.data.stdout ?? "",
        stderr: ev.data.stderr ?? "",
        durationMs: Math.round(performance.now() - started),
      });
    };

    worker.onerror = (ev) => {
      window.clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        stdout: "",
        stderr: ev.message || "Worker execution error.",
        durationMs: Math.round(performance.now() - started),
      });
    };

    worker.postMessage({ code: jsCode });
  });
}

let pyodideWorker: Worker | null = null;
let pyodideReqId = 0;
const pyodidePending = new Map<
  number,
  {
    resolve: (res: CodeExecutionResult) => void;
    started: number;
    timer: number;
  }
>();

function getPyodideWorker(): Worker {
  if (pyodideWorker) return pyodideWorker;

  const workerSrc = `
    let pyodideReady = null;
    async function ensurePyodide() {
      if (!pyodideReady) {
        importScripts("https://cdn.jsdelivr.net/pyodide/v0.27.5/full/pyodide.js");
        pyodideReady = loadPyodide({ indexURL: "https://cdn.jsdelivr.net/pyodide/v0.27.5/full/" });
      }
      return pyodideReady;
    }

    self.onmessage = async (e) => {
      const { id, code, files } = e.data;
      try {
        const pyodide = await ensurePyodide();
        if (files && typeof files === 'object') {
          for (const [path, content] of Object.entries(files)) {
            const clean = String(path).replace(/^\\/+/, '');
            const parts = clean.split('/');
            if (parts.length > 1) {
              let dir = '';
              for (let i = 0; i < parts.length - 1; i++) {
                dir = dir ? dir + '/' + parts[i] : parts[i];
                try { pyodide.FS.mkdir(dir); } catch {}
              }
            }
            pyodide.FS.writeFile(clean, String(content));
          }
        }
        const out = [];
        const err = [];
        pyodide.setStdout({ batched: (msg) => out.push(msg) });
        pyodide.setStderr({ batched: (msg) => err.push(msg) });
        await pyodide.runPythonAsync(code);
        self.postMessage({ id, stdout: out.join('\\n'), stderr: err.join('\\n') });
      } catch (ex) {
        self.postMessage({ id, stdout: '', stderr: String(ex) });
      }
    };
  `;
  const blob = new Blob([workerSrc], { type: "application/javascript" });
  const worker = new Worker(URL.createObjectURL(blob));
  worker.onmessage = (
    ev: MessageEvent<{ id: number; stdout: string; stderr: string }>,
  ) => {
    const entry = pyodidePending.get(ev.data.id);
    if (!entry) return;
    window.clearTimeout(entry.timer);
    pyodidePending.delete(ev.data.id);
    entry.resolve({
      stdout: ev.data.stdout ?? "",
      stderr: ev.data.stderr ?? "",
      durationMs: Math.round(performance.now() - entry.started),
    });
  };
  pyodideWorker = worker;
  return worker;
}

export async function executeCodeInBrowser(
  language: CodeRunnerLanguage,
  code: string,
  extraFiles?: Record<string, string>,
): Promise<CodeExecutionResult> {
  if (language === "javascript") {
    return runJsInWorker(code);
  }

  if (language === "typescript") {
    try {
      const compiled = transform(code, { transforms: ["typescript"] }).code;
      return runJsInWorker(compiled);
    } catch (err) {
      return {
        stdout: "",
        stderr: `TypeScript syntax error: ${err instanceof Error ? err.message : String(err)}`,
        durationMs: 0,
      };
    }
  }

  // Python via persistent Pyodide WebAssembly Worker
  return new Promise((resolve) => {
    const worker = getPyodideWorker();
    const id = ++pyodideReqId;
    const started = performance.now();
    // Longer first-run timeout to allow Pyodide WASM download
    const timer = window.setTimeout(() => {
      pyodidePending.delete(id);
      pyodideWorker?.terminate();
      pyodideWorker = null;
      resolve({
        stdout: "",
        stderr: "Python execution timed out (possible infinite loop).",
        durationMs: Math.round(performance.now() - started),
      });
    }, 25000);

    pyodidePending.set(id, { resolve, started, timer });
    worker.postMessage({ id, code, files: extraFiles });
  });
}
