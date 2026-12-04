import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";
import { lessonBoardRoute } from "@/shared/constant/routes.constants";
import type { BoardLessonPlan } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";
import { Skeleton } from "@/shared/ui/skeleton";

interface LessonPlanSectionProps {
  lessonId: string;
  plan?: BoardLessonPlan | null;
  isLoading: boolean;
  isStudent: boolean;
}

export function LessonPlanSection({
  lessonId,
  plan,
  isLoading,
  isStudent,
}: LessonPlanSectionProps) {
  const hasPlanDetails = Boolean(
    plan &&
      (plan.learningObjectives.length > 0 ||
        plan.topicsCovered.length > 0 ||
        plan.homeworkDescription ||
        (!isStudent && plan.teachingNotes)),
  );

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="font-sans text-lg font-semibold tracking-tight">
            Lesson plan
          </h2>
          {plan?.isCompleted ? (
            <Badge
              variant="outline"
              className="gap-1 border-emerald-500/30 bg-emerald-500/10 text-xs font-medium text-emerald-700 dark:text-emerald-300"
            >
              <CheckCircle2 className="size-3" /> Completed
            </Badge>
          ) : null}
        </div>

        {!isStudent ? (
          <Link
            to={lessonBoardRoute(lessonId)}
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Edit on board
            <ArrowUpRight className="size-3.5" />
          </Link>
        ) : null}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-16 w-full rounded-lg" />
        </div>
      ) : !hasPlanDetails ? (
        <p className="rounded-xl bg-secondary/45 px-4 py-5 text-sm text-muted-foreground">
          No lesson plan written yet. Open the Learning Board to add learning
          objectives, topics, notes, or homework.
        </p>
      ) : (
        <div className="space-y-5">
          {plan?.learningObjectives.length ? (
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-muted-foreground">
                Learning objectives
              </h3>
              <ul className="space-y-2 text-sm text-foreground">
                {plan.learningObjectives.map((objective, idx) => (
                  <li
                    key={`${objective}-${idx}`}
                    className="flex items-start gap-2.5"
                  >
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary tabular-nums">
                      {idx + 1}
                    </span>
                    <span>{objective}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {plan?.topicsCovered.length ? (
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-muted-foreground">
                Topics covered
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {plan.topicsCovered.map((topic, idx) => (
                  <span
                    key={`${topic}-${idx}`}
                    className="rounded-md bg-secondary/60 px-2.5 py-1 text-xs font-medium text-foreground"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {plan?.homeworkDescription ? (
            <div className="border-l-2 border-primary/60 pl-4">
              <h3 className="text-xs font-medium text-primary">Homework</h3>
              <p className="mt-1 whitespace-pre-line text-sm text-foreground">
                {plan.homeworkDescription}
              </p>
            </div>
          ) : null}

          {!isStudent && plan?.teachingNotes ? (
            <div className="rounded-xl bg-amber-500/8 px-4 py-3">
              <h3 className="text-xs font-medium text-amber-800 dark:text-amber-300">
                Private teacher notes
              </h3>
              <p className="mt-1 whitespace-pre-line text-sm text-foreground">
                {plan.teachingNotes}
              </p>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
