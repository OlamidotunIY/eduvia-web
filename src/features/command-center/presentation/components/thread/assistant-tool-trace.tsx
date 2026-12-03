import * as React from "react";
import {
  CircleAlertIcon,
  CircleCheckIcon,
  ClockIcon,
  LoaderCircleIcon,
} from "lucide-react";
import type { ToolStepProgress } from "@/shared/domain";
import { CodeBlock, CodeBlockContent } from "@/shared/ui/code-block";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/shared/ui/trace";

interface AssistantToolTraceProps {
  toolSteps: ToolStepProgress[];
  reasoning?: string;
  isStreaming: boolean;
  isAnswering: boolean;
}

function formatToolName(name: string): string {
  return name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function StatusIcon({
  status,
}: {
  status?: "running" | "error" | "pending";
}) {
  if (status === "running") {
    return <LoaderCircleIcon className="animate-spin" />;
  }
  if (status === "pending") {
    return <ClockIcon />;
  }
  return status === "error" ? <CircleAlertIcon /> : <CircleCheckIcon />;
}

function ReasoningRow({
  text,
  running,
}: {
  text: string;
  running: boolean;
}) {
  const [open, setOpen] = React.useState<boolean>();

  return (
    <TraceCollapsible open={open ?? running} onOpenChange={setOpen}>
      <TraceCollapsibleTrigger>
        <TraceLine status={running ? "running" : undefined}>
          <TraceIcon>
            <StatusIcon status={running ? "running" : undefined} />
          </TraceIcon>
          <TraceTitle>{running ? "Thinking" : "Thought"}</TraceTitle>
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent className="whitespace-pre-wrap text-xs">
        {text}
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
}

function ToolStepRow({ step }: { step: ToolStepProgress }) {
  const traceStatus: "running" | "error" | "pending" | undefined =
    step.status === "running"
      ? "running"
      : step.status === "failed"
        ? "error"
        : step.status === "proposed"
          ? "pending"
          : undefined;

  const title = formatToolName(step.toolName);
  const detailText = step.errorText ?? step.output ?? step.summary;

  const line = (
    <TraceLine status={traceStatus}>
      <TraceIcon>
        <StatusIcon status={traceStatus} />
      </TraceIcon>
      <TraceTitle>{title}</TraceTitle>
    </TraceLine>
  );

  if (!detailText) {
    return line;
  }

  return (
    <TraceCollapsible defaultOpen={step.status === "failed"}>
      <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
      <TraceCollapsibleContent>
        {step.errorText || step.output ? (
          <CodeBlock
            size="sm"
            variant={step.status === "failed" ? "destructive" : "default"}
          >
            <CodeBlockContent wrap className="max-h-64">
              {step.errorText ?? step.output}
            </CodeBlockContent>
          </CodeBlock>
        ) : (
          <p className="text-xs text-muted-foreground">{step.summary}</p>
        )}
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
}

export function AssistantToolTrace({
  toolSteps,
  reasoning,
  isStreaming,
  isAnswering,
}: AssistantToolTraceProps) {
  const [open, setOpen] = React.useState<boolean>();

  const hasSteps = toolSteps.length > 0;
  const hasReasoning = Boolean(reasoning?.trim());

  if (!hasSteps && !hasReasoning) return null;

  const running = isStreaming && !isAnswering;
  const failedCount = toolSteps.filter((s) => s.status === "failed").length;
  const groupStatus: "running" | "error" | undefined = running
    ? "running"
    : failedCount > 0
      ? "error"
      : undefined;

  return (
    <Trace>
      {hasReasoning && (
        <ReasoningRow
          text={reasoning!.trim()}
          running={running && !hasSteps}
        />
      )}

      {hasSteps && (
        <TraceCollapsible open={open ?? running} onOpenChange={setOpen}>
          <TraceCollapsibleTrigger>
            <TraceLine status={groupStatus}>
              <TraceIcon>
                <StatusIcon status={groupStatus} />
              </TraceIcon>
              <TraceTitle>
                {running
                  ? "Working"
                  : `Completed ${toolSteps.length} ${toolSteps.length === 1 ? "step" : "steps"}${failedCount > 0 ? `, ${failedCount} failed` : ""}`}
              </TraceTitle>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent keepMounted>
            <Trace>
              {toolSteps.map((step) => (
                <ToolStepRow key={step.id} step={step} />
              ))}
            </Trace>
          </TraceCollapsibleContent>
        </TraceCollapsible>
      )}
    </Trace>
  );
}
