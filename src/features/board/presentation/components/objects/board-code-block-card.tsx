import Editor from "@monaco-editor/react";
import { Eraser, Loader2, Pin, PinOff, Play, Terminal } from "lucide-react";
import { useState } from "react";
import type { CodeRunnerLanguage, CodeRunnerObject } from "@/shared/domain";
import { Button } from "@/shared/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { executeCodeInBrowser } from "../../../application/code-runner/code-execution.service";

const LANGUAGE_META: Record<
  CodeRunnerLanguage,
  { label: string; monaco: string }
> = {
  python: { label: "Python", monaco: "python" },
  javascript: { label: "JavaScript", monaco: "javascript" },
  typescript: { label: "TypeScript", monaco: "typescript" },
};

interface BoardCodeBlockCardProps {
  block: CodeRunnerObject;
  height: number;
  canEdit: boolean;
  onUpdate: (patch: Partial<CodeRunnerObject>) => void;
}

export function BoardCodeBlockCard({
  block,
  height,
  canEdit,
  onUpdate,
}: BoardCodeBlockCardProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [lastDurationMs, setLastDurationMs] = useState<number | null>(null);
  const isPinned = Boolean(block.pinned);

  const handleRun = async () => {
    if (isRunning || !block.code.trim()) return;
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
      {/* Header: Shadcn Language Select + Run + Clear + Pin */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Select
            value={block.language}
            disabled={!canEdit}
            onValueChange={(val) => {
              if (!val) return;
              const lang = val as CodeRunnerLanguage;
              setLastDurationMs(null);
              onUpdate({
                language: lang,
                output: "",
                errorOutput: "",
              });
            }}
          >
            <SelectTrigger className="h-7 min-w-28 w-auto text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="python">Python</SelectItem>
              <SelectItem value="javascript">JavaScript</SelectItem>
              <SelectItem value="typescript">TypeScript</SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            size="xs"
            disabled={isRunning || !block.code.trim()}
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
              onClick={() => {
                setLastDurationMs(null);
                onUpdate({ output: "", errorOutput: "" });
              }}
              title="Clear output"
              className="size-6.5"
            >
              <Eraser className="size-3.5" />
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

      {/* Monaco Code Editor (Starts Completely Empty) */}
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
              Write code above and press Run (Ctrl+Enter)…
            </span>
          )}
        </pre>
      </div>
    </div>
  );
}
