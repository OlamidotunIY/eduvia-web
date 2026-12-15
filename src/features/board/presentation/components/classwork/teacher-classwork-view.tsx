import { CheckCircle2, ClipboardList, PenLine, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  AttachQuestionBankDialog,
  TeacherResponsesSheet,
} from "./board-classwork-dialogs";
import type { BoardQuestion, QuestionRecord } from "@/shared/domain";
import type { BoardQuestionInput } from "../../../application/engine/handwriting-stroke-writer";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";

interface TeacherClassworkViewProps {
  boardId: string;
  organizationId: string;
  questions: BoardQuestion[];
  isAttaching: boolean;
  onAttachQuestion: (input: {
    questionId: string;
    maxMarks: number;
    mode: "classwork" | "assignment";
    showOptions?: boolean;
  }) => Promise<void> | void;
  onRemoveQuestion: (boardQuestionId: string) => void;
  onWriteQuestionToBoard?: (
    question: BoardQuestionInput,
    questionNumber?: number,
  ) => void;
  onWriteSolutionToBoard?: (question: BoardQuestionInput) => void;
}

export function TeacherClassworkView({
  boardId,
  organizationId,
  questions,
  isAttaching,
  onAttachQuestion,
  onRemoveQuestion,
  onWriteQuestionToBoard,
  onWriteSolutionToBoard,
}: TeacherClassworkViewProps) {
  const [attachOpen, setAttachOpen] = useState(false);
  const [reviewQuestion, setReviewQuestion] = useState<BoardQuestion | null>(
    null,
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {questions.length} attached question{questions.length === 1 ? "" : "s"}
        </span>
        <Button
          type="button"
          size="sm"
          onClick={() => setAttachOpen(true)}
          className="gap-1.5"
        >
          <Plus className="size-3.5" />
          <span>Attach Question</span>
        </Button>
      </div>

      {questions.length === 0 ? (
        <div className="rounded-xl bg-secondary/45 p-5 text-center space-y-1.5">
          <ClipboardList className="mx-auto size-5 text-muted-foreground" />
          <p className="text-xs font-medium text-foreground">
            No classwork attached yet
          </p>
          <p className="text-[11px] text-muted-foreground">
            Attach curriculum-aligned questions from your Question Bank for
            students to solve in Classwork or Assignment mode.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {questions.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-xl bg-secondary/50 p-3.5 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Badge variant="outline" className="text-[10px]">
                      Q{idx + 1}
                    </Badge>
                    <Badge
                      variant="secondary"
                      className="text-[10px] capitalize"
                    >
                      {q.mode}
                    </Badge>
                    {q.maxMarks ? (
                      <span className="text-[11px] text-muted-foreground">
                        {q.maxMarks} pts
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-foreground line-clamp-3">
                    {q.question?.stem || q.questionId}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onRemoveQuestion(q.id)}
                  aria-label="Remove question"
                  className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-1.5">
                {onWriteQuestionToBoard && q.question ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="default"
                    className="gap-1"
                    onClick={() =>
                      onWriteQuestionToBoard(
                        {
                          id: q.question!.id,
                          stem: q.question!.stem,
                          subject: q.question!.subject,
                          maxMarks: q.maxMarks ?? q.question!.maxMarks,
                          options: q.question!.options,
                          boardPayload: q.question!.boardPayload ?? null,
                        },
                        idx + 1,
                      )
                    }
                  >
                    <PenLine className="size-3" />
                    Write on Board
                  </Button>
                ) : null}
                {onWriteSolutionToBoard &&
                q.question?.boardPayload?.solutionSteps?.length ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="secondary"
                    className="gap-1"
                    onClick={() =>
                      onWriteSolutionToBoard({
                        id: q.question!.id,
                        stem: q.question!.stem,
                        subject: q.question!.subject,
                        maxMarks: q.maxMarks ?? q.question!.maxMarks,
                        options: q.question!.options,
                        boardPayload: q.question!.boardPayload ?? null,
                      })
                    }
                  >
                    <CheckCircle2 className="size-3" />
                    Write Solution
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => setReviewQuestion(q)}
                >
                  Review Responses
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <AttachQuestionBankDialog
        open={attachOpen}
        onOpenChange={setAttachOpen}
        organizationId={organizationId}
        attachedQuestionIds={new Set(questions.map((q) => q.questionId))}
        isSubmitting={isAttaching}
        onAttach={async (payload) => {
          await onAttachQuestion(payload);
          setAttachOpen(false);
        }}
        onWriteQuestionToBoard={
          onWriteQuestionToBoard
            ? (record: QuestionRecord) => {
                onWriteQuestionToBoard({
                  id: record.id,
                  stem: record.stem,
                  subject: record.subject,
                  maxMarks: record.maxMarks,
                  markScheme: record.markScheme,
                  options: record.options,
                  boardPayload: record.boardPayload ?? null,
                });
                setAttachOpen(false);
              }
            : undefined
        }
        onWriteSolutionToBoard={
          onWriteSolutionToBoard
            ? (record: QuestionRecord) => {
                onWriteSolutionToBoard({
                  id: record.id,
                  stem: record.stem,
                  subject: record.subject,
                  maxMarks: record.maxMarks,
                  markScheme: record.markScheme,
                  options: record.options,
                  boardPayload: record.boardPayload ?? null,
                });
                setAttachOpen(false);
              }
            : undefined
        }
      />

      {reviewQuestion ? (
        <TeacherResponsesSheet
          open={Boolean(reviewQuestion)}
          onOpenChange={(open) => {
            if (!open) setReviewQuestion(null);
          }}
          boardId={boardId}
          question={reviewQuestion}
        />
      ) : null}
    </div>
  );
}
