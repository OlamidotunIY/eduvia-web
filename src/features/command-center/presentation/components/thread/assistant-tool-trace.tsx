import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  CircleDot,
  Clock,
} from "lucide-react";
import { cn } from "cn";
import type { ToolStepProgress } from "@/shared/domain";

interface AssistantToolTraceProps {
  toolSteps: ToolStepProgress[];
  isStreaming: boolean;
}

function formatToolName(name: string): string {
  return name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function AssistantToolTrace({
  toolSteps,
  isStreaming,
}: AssistantToolTraceProps) {
  const [toolsExpanded, setToolsExpanded] = useState(false);

  if (toolSteps.length === 0) return null;

  const showToolTrace = isStreaming || toolsExpanded;

  return (
    <div className="space-y-1.5 pl-1">
      {!isStreaming && (
        <button
          type="button"
          onClick={() => setToolsExpanded((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <span>
            {toolSteps.length}{" "}
            {toolSteps.length === 1 ? "tool step" : "tool steps"}
          </span>
          <ChevronDown
            className={cn(
              "size-3.5 transition-transform duration-150",
              toolsExpanded && "rotate-180",
            )}
          />
        </button>
      )}

      {showToolTrace && (
        <div className="space-y-1.5 border-l border-border/60 pl-3">
          {toolSteps.map((step) => (
            <div
              key={step.id}
              className="flex items-start gap-2 text-xs leading-relaxed"
            >
              {step.status === "running" ? (
                <span
                  aria-hidden="true"
                  className="mt-1.5 size-2 shrink-0 rounded-full bg-emerald-500 animate-pulse"
                />
              ) : step.status === "failed" ? (
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-destructive" />
              ) : step.status === "proposed" ? (
                <Clock className="mt-0.5 size-3.5 shrink-0 text-amber-500" />
              ) : step.status === "skipped" ? (
                <CircleDot className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
              ) : (
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
              )}
              <div className="min-w-0">
                <span className="font-medium text-foreground/90">
                  {formatToolName(step.toolName)}
                </span>
                {step.summary && (
                  <p className="text-muted-foreground line-clamp-2">
                    {step.summary}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
