import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  CheckCircle2,
  CircleDot,
  Clock,
  FileText,
  PauseCircle,
  Play,
  Workflow,
} from "lucide-react";
import { cn } from "cn";
import type { OrchestrationPlan } from "@/shared/domain";

interface OrchestrationPipelineProps {
  plan: OrchestrationPlan;
  threadId: string;
  onResumeOrchestration: (threadId: string) => void;
}

export function OrchestrationPipeline({
  plan,
  threadId,
  onResumeOrchestration,
}: OrchestrationPipelineProps) {
  const completedCount = plan.steps.filter(
    (s) => s.status === "completed",
  ).length;

  return (
    <div className="mt-2.5 max-w-xl space-y-2">
      <div className="rounded-lg border border-border/60 bg-muted/20 dark:bg-[#141816] p-3">
        <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2 border-b border-border/40">
          <div className="flex items-center gap-1.5 min-w-0">
            <Workflow
              className="size-3.5 shrink-0 text-emerald-500"
              aria-hidden="true"
            />
            <span className="truncate text-xs font-semibold text-foreground">
              {plan.goal}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[0.7rem] font-medium tabular-nums text-muted-foreground">
              {completedCount}/{plan.steps.length} steps
            </span>

            {plan.state === "paused" && (
              <button
                type="button"
                onClick={() => onResumeOrchestration(threadId)}
                className="inline-flex h-5.5 items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-500 px-2 text-[0.7rem] font-semibold text-white transition-transform active:scale-[0.97] cursor-pointer"
              >
                <Play className="size-2 fill-current" />
                <span>Resume</span>
              </button>
            )}
          </div>
        </div>

        <ol className="relative mt-2.5 ml-1.5 border-l border-border/60 pl-4 space-y-2.5">
          {plan.steps.map((step) => (
            <li key={step.id} className="relative">
              <span
                className="absolute -left-[22px] top-0.5 flex size-3.5 items-center justify-center rounded-full bg-background dark:bg-[#141816]"
                aria-hidden="true"
              >
                {step.status === "completed" ? (
                  <CheckCircle2 className="size-3 text-emerald-500" />
                ) : step.status === "running" ? (
                  <CircleDot className="size-3 text-emerald-400 motion-safe:animate-pulse" />
                ) : step.status === "paused" ? (
                  <PauseCircle className="size-3 text-amber-400" />
                ) : (
                  <Clock className="size-3 text-muted-foreground/60" />
                )}
              </span>

              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span
                  className={cn(
                    "text-xs font-semibold",
                    step.status === "pending"
                      ? "text-muted-foreground"
                      : "text-foreground",
                  )}
                >
                  {step.title}
                </span>

                <div className="flex items-center gap-1 shrink-0">
                  {step.durationLabel && (
                    <span className="text-[0.65rem] tabular-nums text-muted-foreground/70">
                      {step.durationLabel}
                    </span>
                  )}
                  <span className="rounded border border-border/50 bg-background/60 px-1 py-0.2 text-[0.65rem] font-medium text-muted-foreground">
                    {step.module}
                  </span>
                </div>
              </div>

              <p className="mt-0.5 text-xs text-muted-foreground/85 leading-relaxed">
                {step.detail}
              </p>
            </li>
          ))}
        </ol>
      </div>

      {plan.artifacts && plan.artifacts.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {plan.artifacts.map((artifact) => (
            <Link
              key={artifact.id}
              to={artifact.targetRoute}
              className="flex min-w-48 max-w-xs items-center justify-between gap-2.5 rounded-lg border border-border/50 bg-muted/20 hover:border-emerald-500/40 p-2 transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex size-6 shrink-0 items-center justify-center rounded-md border border-border/50 bg-background text-emerald-500">
                  <FileText className="size-3" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {artifact.label}
                  </p>
                  <p className="truncate text-[0.65rem] text-muted-foreground">
                    {artifact.meta}
                  </p>
                </div>
              </div>
              <ArrowUpRight className="size-3 shrink-0 text-muted-foreground" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
