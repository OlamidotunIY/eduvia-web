import { ClipboardCheck, PenLine } from "lucide-react";
import { useState } from "react";
import { StudentAnswerDialog } from "@/features/classroom/presentation/components/board-classwork-panel";
import type { BoardMode, BoardQuestion } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";

interface StudentClassworkViewProps {
  boardId: string;
  mode: BoardMode;
  isLocked: boolean;
  questions: BoardQuestion[];
}

export function StudentClassworkView({
  boardId,
  mode,
  isLocked,
  questions,
}: StudentClassworkViewProps) {
  const [activeQuestion, setActiveQuestion] = useState<BoardQuestion | null>(
    null,
  );
  const canSubmit =
    !isLocked && (mode === "classwork" || mode === "assignment");

  if (questions.length === 0) {
    return (
      <div className="rounded-xl bg-secondary/45 p-5 text-center space-y-1.5">
        <ClipboardCheck className="mx-auto size-5 text-muted-foreground" />
        <p className="text-xs font-medium text-foreground">
          No classwork assigned yet
        </p>
        <p className="text-[11px] text-muted-foreground">
          When your teacher attaches classwork or assignment questions, they
          will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {!canSubmit ? (
        <div className="rounded-xl bg-secondary/50 px-3.5 py-2.5 text-[11px] text-muted-foreground">
          Submissions open when your teacher switches the board to{" "}
          <strong className="text-foreground">Classwork</strong> or{" "}
          <strong className="text-foreground">Assignment</strong> mode.
        </div>
      ) : null}

      {questions.map((q, idx) => (
        <div
          key={q.id}
          className="rounded-xl bg-secondary/50 p-3.5 space-y-2.5"
        >
          <div className="flex items-center gap-1.5">
            <Badge variant="outline" className="text-[10px]">
              Q{idx + 1}
            </Badge>
            <Badge variant="secondary" className="text-[10px] capitalize">
              {q.mode}
            </Badge>
            {q.points ? (
              <span className="text-[11px] text-muted-foreground">
                {q.points} pts
              </span>
            ) : null}
          </div>

          <p className="text-xs text-foreground whitespace-pre-wrap">
            {q.questionText || q.questionId}
          </p>

          <div className="flex justify-end">
            <Button
              type="button"
              size="xs"
              variant={canSubmit ? "default" : "outline"}
              onClick={() => setActiveQuestion(q)}
              className="gap-1.5"
            >
              <PenLine className="size-3" />
              <span>{canSubmit ? "Answer" : "View Submission"}</span>
            </Button>
          </div>
        </div>
      ))}

      {activeQuestion ? (
        <StudentAnswerDialog
          open={Boolean(activeQuestion)}
          onOpenChange={(open) => {
            if (!open) setActiveQuestion(null);
          }}
          boardId={boardId}
          question={activeQuestion}
          readOnly={!canSubmit}
        />
      ) : null}
    </div>
  );
}
