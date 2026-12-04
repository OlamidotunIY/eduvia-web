import { ArrowUpRight, ClipboardList, FileText, HelpCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { lessonBoardRoute } from "@/shared/constant/routes.constants";
import type { BoardQuestion, BoardSection } from "@/shared/domain";

interface LessonBoardContentsSectionProps {
  lessonId: string;
  questions: BoardQuestion[];
  sections: BoardSection[];
}

export function LessonBoardContentsSection({
  lessonId,
  questions,
  sections,
}: LessonBoardContentsSectionProps) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <h2 className="font-sans text-lg font-semibold tracking-tight">
            On the board
          </h2>
          <span className="text-xs text-muted-foreground tabular-nums">
            {questions.length} question{questions.length === 1 ? "" : "s"} ·{" "}
            {sections.length} material{sections.length === 1 ? "" : "s"}
          </span>
        </div>

        <Link
          to={lessonBoardRoute(lessonId)}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          Open board
          <ArrowUpRight className="size-3.5" />
        </Link>
      </div>

      {questions.length === 0 && sections.length === 0 ? (
        <p className="rounded-xl bg-secondary/45 px-4 py-5 text-sm text-muted-foreground">
          No questions, files, or notes are pinned to this board yet.
        </p>
      ) : (
        <div className="divide-y divide-border/50 rounded-xl bg-secondary/40 overflow-hidden">
          {questions.map((bq, idx) => (
            <Link
              key={bq.id}
              to={lessonBoardRoute(lessonId)}
              className="flex items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-secondary/70"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/12 text-xs font-semibold text-primary tabular-nums">
                  Q{idx + 1}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {bq.question?.stem ?? "Attached question"}
                  </p>
                  <p className="text-xs text-muted-foreground capitalize tabular-nums">
                    {bq.mode} · {bq.maxMarks} marks
                  </p>
                </div>
              </div>
              <HelpCircle className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          ))}

          {sections.map((sec) => {
            const firstLine = sec.content.split("\n")[0] || "Board material";
            return (
              <Link
                key={sec.id}
                to={lessonBoardRoute(lessonId)}
                className="flex items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-secondary/70"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-background/70 text-muted-foreground">
                    {sec.type === "image" ? (
                      <ClipboardList className="size-3.5" />
                    ) : (
                      <FileText className="size-3.5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {sec.type === "image" ? "Uploaded image" : firstLine}
                    </p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {sec.isTeacherOnly ? "Teacher only" : sec.type}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
