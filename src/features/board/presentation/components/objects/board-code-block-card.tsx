import Editor from "@monaco-editor/react";
import {
  Eraser,
  ExternalLink,
  Loader2,
  Pin,
  PinOff,
  Play,
  Terminal,
} from "lucide-react";
import { useState } from "react";
import type { CodeRunnerLanguage, CodeRunnerObject } from "@/shared/domain";
import { Button } from "@/shared/ui/button";
import { executeCodeInBrowser } from "../../../application/code-runner/code-execution.service";

const LANGUAGE_META: Record<
  CodeRunnerLanguage,
  { label: string; monaco: string; starter: string }
> = {
  python: {
    label: "Python",
    monaco: "python",
    starter: '# Python 3\nfor i in range(1, 6):\n    print(f"{i}^2 = {i * i}")\n',
  },
  javascript: {
    label: "JavaScript",
    monaco: "javascript",
    starter: '// JavaScript\nconst nums = [1, 2, 3, 4, 5];\nconsole.log(nums.map(n => n * n));\n',
  },
  typescript: {
    label: "TypeScript",
    monaco: "typescript",
    starter: '// TypeScript\nfunction greet(name: string): string {\n  return `Hello, ${name}!`;\n}\nconsole.log(greet("Eduvia"));\n',
  },
};

interface BoardCodeBlockCardProps {
  block: CodeRunnerObject;
  height: number;
  canEdit: boolean;
  onUpdate: (patch: Partial<CodeRunnerObject>) => void;
  onOpenInCodeStudio?: (block: CodeRunnerObject) => void;
}

export function BoardCodeBlockCard({
  block,
  height,
  canEdit,
  onUpdate,
  onOpenInCodeStudio,
}: BoardCodeBlockCardProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [lastDurationMs, setLastDurationMs] = useState<number | null>(null);
  const isPinned = Boolean(block.pinned);

  const handleRun = async () => {
    if (isRunning) return;
    setIsRunning(true);
    try {
      const result = await executeCodeInBrowser(block.language, block.code);
      setLastDurationMs(result.durationMs);
      onUpdate({
        output: result.stdout,
        errorOutput: result.stderr,
      });
    } finally {
      setIsRunning(false);
    }
  };

  const editorHeight = Math.max(150, height - 138);

  return (
    <div
      className="flex flex-col gap-2"
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          void handleRun();
        }
      }}
    >
      {/* Header: Language Selector + Run + Pin + Open in Code Studio */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <select
            value={block.language}
            disabled={!canEdit}
            onChange={(e) => {
              const lang = e.target.value as CodeRunnerLanguage;
              onUpdate({
                language: lang,
                code: block.code.trim()
                  ? block.code
                  : LANGUAGE_META[lang].starter,
              });
            }}
            className="h-7 rounded-lg border border-border/70 bg-muted/40 px-2 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
          >
            <option value="python">Python</option>
            <option value="javascript">JavaScript</option>
            <option value="typescript">TypeScript</option>
          </select>

          <Button
            type="button"
            size="xs"
            disabled={isRunning}
            onClick={() => void handleRun()}
            title="Run code (Ctrl+Enter)"
            className="h-7 gap-1 rounded-lg px-2.5 text-xs"
          >
            {isRunning ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <Play className="size-3" />
            )}
            <span>{isRunning ? "Running…" : "Run"}</span>
          </Button>
        </div>

        <div className="flex items-center gap-0.5">
          {block.output || block.errorOutput ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => onUpdate({ output: "", errorOutput: "" })}
              title="Clear output"
              className="size-6.5"
            >
              <Eraser className="size-3.5" />
            </Button>
          ) : null}
          {onOpenInCodeStudio ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => onOpenInCodeStudio(block)}
              title="Open in full Code Studio"
              className="size-6.5"
            >
              <ExternalLink className="size-3.5" />
            </Button>
          ) : null}
          {canEdit ? (
            <Button
              type="button"
              variant={isPinned ? "secondary" : "ghost"}
              size="icon-xs"
              onClick={() => onUpdate({ pinned: !isPinned })}
              title={isPinned ? "Pinned — click to unpin" : "Pin code block"}
              className={
                isPinned
                  ? "size-6.5 border border-primary/40 bg-primary/15 text-primary"
                  : "size-6.5"
              }
            >
              {isPinned ? (
                <PinOff className="size-3.5" />
              ) : (
                <Pin className="size-3.5" />
              )}
            </Button>
          ) : null}
        </div>
      </div>

      {/* Monaco Code Editor */}
      <div className="overflow-hidden rounded-lg border border-border/70 bg-[#1e1e1e]">
        <Editor
          height={editorHeight}
          language={LANGUAGE_META[block.language].monaco}
          value={block.code}
          theme="vs-dark"
          onChange={(val) => {
            if (canEdit && val !== undefined) {
              onUpdate({ code: val });
            }
          }}
          options={{
            readOnly: !canEdit,
            minimap: { enabled: false },
            fontSize: 13,
            lineNumbersMinChars: 3,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            padding: { top: 8, bottom: 8 },
          }}
        />
      </div>

      {/* Console Output Panel */}
      <div className="rounded-lg border border-border/70 bg-zinc-950 px-2.5 py-2 font-mono text-[11px] text-zinc-100">
        <div className="mb-1 flex items-center justify-between text-[10px] text-zinc-400">
          <span className="inline-flex items-center gap-1">
            <Terminal className="size-3" />
            Output
          </span>
          {lastDurationMs !== null ? <span>{lastDurationMs} ms</span> : null}
        </div>
        <pre className="max-h-24 overflow-y-auto whitespace-pre-wrap break-words leading-relaxed">
          {block.output || block.errorOutput ? (
            <>
              {block.output ? (
                <span className="text-emerald-300">{block.output}</span>
              ) : null}
              {block.errorOutput ? (
                <span className="block text-rose-400">{block.errorOutput}</span>
              ) : null}
            </>
          ) : (
            <span className="text-zinc-500">
              Press Run (Ctrl+Enter) to execute…
            </span>
          )}
        </pre>
      </div>
    </div>
  );
}
