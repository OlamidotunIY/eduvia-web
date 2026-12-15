import Editor, { type OnMount } from "@monaco-editor/react";
import { Eraser, Loader2, Pin, PinOff, Play } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { CodeRunnerLanguage, CodeRunnerObject } from "@/shared/domain";
import { cn } from "@/shared/lib/utils";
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
  { label: string; monaco: string; ext: string }
> = {
  python: { label: "Python", monaco: "python", ext: "py" },
  javascript: { label: "JavaScript", monaco: "javascript", ext: "js" },
  typescript: { label: "TypeScript", monaco: "typescript", ext: "ts" },
};

const LANGUAGE_ITEMS = [
  { value: "python", label: "Python" },
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
];

interface BoardCodeBlockCardProps {
  block: CodeRunnerObject;
  height: number;
  canEdit: boolean;
  isDarkSurface?: boolean;
  resizeHandle?: ReactNode;
  onUpdate: (patch: Partial<CodeRunnerObject>) => void;
}

export function BoardCodeBlockCard({
  block,
  height,
  canEdit,
  isDarkSurface = false,
  resizeHandle,
  onUpdate,
}: BoardCodeBlockCardProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [lastDurationMs, setLastDurationMs] = useState<number | null>(null);
  const monacoRef = useRef<{
    editor: Parameters<OnMount>[0];
    monaco: Parameters<OnMount>[1];
  } | null>(null);
  const isPinned = Boolean(block.pinned);
  const langMeta = LANGUAGE_META[block.language] ?? LANGUAGE_META.python;

  useEffect(() => {
    const mounted = monacoRef.current;
    if (!mounted) return;
    const model = mounted.editor.getModel();
    if (model && model.getLanguageId() !== langMeta.monaco) {
      mounted.monaco.editor.setModelLanguage(model, langMeta.monaco);
    }
  }, [langMeta.monaco]);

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

  const editorHeight = Math.max(110, height - 34);
  const hasOutput = Boolean(
    block.output || block.errorOutput || lastDurationMs !== null,
  );

  return (
    <div
      data-board-interactive="true"
      className="flex flex-col select-text"
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          void handleRun();
        }
      }}
      onKeyUp={(e) => e.stopPropagation()}
      onCopy={(e) => e.stopPropagation()}
      onCut={(e) => e.stopPropagation()}
      onPaste={(e) => e.stopPropagation()}
    >
      {/* Jupyter Notebook Style Code Cell: Thin Bordered Card + Slim Bottom-End Language Selector */}
      <div
        className={cn(
          "relative overflow-hidden rounded-lg border bg-[#1e1e1e] shadow-md",
          isPinned
            ? "border-primary/60 ring-1 ring-primary/25"
            : "border-border/80",
        )}
      >
        <Editor
          height={editorHeight}
          path={`eduvia-cell-${block.id}.${langMeta.ext}`}
          language={langMeta.monaco}
          value={block.code}
          theme="vs-dark"
          onMount={(editor, monaco) => {
            monacoRef.current = { editor, monaco };
            const model = editor.getModel();
            if (model) {
              monaco.editor.setModelLanguage(model, langMeta.monaco);
            }
          }}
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

        {/* Slim Cell Footer: Run / Clear / Pin on left + Slim Language Select at bottom-end */}
        <div className="flex h-8 items-center justify-between gap-2 border-t border-white/10 bg-zinc-900/95 px-2">
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="xs"
              disabled={isRunning || !block.code.trim()}
              onClick={() => void handleRun()}
              title="Run cell (Ctrl+Enter)"
              className="h-6 gap-1 rounded px-2 text-[11px]"
            >
              {isRunning ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <Play className="size-3" />
              )}
              <span>{isRunning ? "Running…" : "Run"}</span>
            </Button>

            {hasOutput ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => {
                  setLastDurationMs(null);
                  onUpdate({ output: "", errorOutput: "" });
                }}
                title="Clear output"
                aria-label="Clear output"
                className="size-6 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                <Eraser className="size-3" />
              </Button>
            ) : null}

            {canEdit ? (
              <Button
                type="button"
                variant={isPinned ? "secondary" : "ghost"}
                size="icon-xs"
                onClick={() => onUpdate({ pinned: !isPinned })}
                title={isPinned ? "Pinned — click to unpin" : "Pin code cell"}
                aria-label={isPinned ? "Unpin code cell" : "Pin code cell"}
                className={
                  isPinned
                    ? "size-6 border border-primary/40 bg-primary/15 text-primary"
                    : "size-6 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                }
              >
                {isPinned ? (
                  <PinOff className="size-3" />
                ) : (
                  <Pin className="size-3" />
                )}
              </Button>
            ) : null}
          </div>

          <div className={cn("flex items-center gap-1.5", resizeHandle ? "pr-3" : "")}>
            <Select
              value={block.language}
              items={LANGUAGE_ITEMS}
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
              <SelectTrigger
                size="sm"
                className="!h-5.5 min-w-24 rounded border-white/15 bg-zinc-800/80 px-2 py-0 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="python">Python</SelectItem>
                <SelectItem value="javascript">JavaScript</SelectItem>
                <SelectItem value="typescript">TypeScript</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {resizeHandle}
      </div>

      {/* Borderless Jupyter Output Space Directly Outside & Underneath the Card */}
      {hasOutput ? (
        <div className="px-1 pt-2 font-mono text-xs">
          <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words leading-relaxed">
            {block.output ? (
              <span className={isDarkSurface ? "text-emerald-300" : "text-zinc-900"}>
                {block.output}
              </span>
            ) : null}
            {block.errorOutput ? (
              <span
                className={cn(
                  "block",
                  isDarkSurface ? "text-rose-300" : "text-rose-700",
                )}
              >
                {block.errorOutput}
              </span>
            ) : null}
            {!block.output && !block.errorOutput && lastDurationMs !== null ? (
              <span className={isDarkSurface ? "text-zinc-400" : "text-zinc-500"}>
                Done ({lastDurationMs} ms · no stdout)
              </span>
            ) : null}
          </pre>
        </div>
      ) : null}
    </div>
  );
}
