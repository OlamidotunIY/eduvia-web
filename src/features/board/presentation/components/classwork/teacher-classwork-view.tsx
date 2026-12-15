import {
  CheckCircle2,
  ClipboardList,
  LineChart,
  PenLine,
  Search,
  Trash2,
  Triangle,
} from "lucide-react";
import { useState } from "react";
import { useQuestionsQuery } from "@/features/question";
import type { BoardQuestion, QuestionRecord } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import type { BoardQuestionInput } from "../../../application/engine/handwriting-stroke-writer";
import { TeacherResponsesSheet } from "./board-classwork-dialogs";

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
  const [activeTab, setActiveTab] = useState<"bank" | "assigned">("bank");
  const [search, setSearch] = useState("");
  const [assignMode, setAssignMode] = useState<"classwork" | "assignment">(
    "classwork",
  );
  const [reviewQuestion, setReviewQuestion] = useState<BoardQuestion | null>(
    null,
  );

  const questionsQuery = useQuestionsQuery(organizationId, {
    search: search.trim() || undefined,
    take: 100,
  });

  const bankItems: QuestionRecord[] = questionsQuery.data ?? [];
  const attachedIds = new Set(questions.map((q) => q.questionId));

  const toInput = (q: QuestionRecord): BoardQuestionInput => ({
    id: q.id,
    stem: q.stem,
    subject: q.subject,
    maxMarks: q.maxMarks,
    markScheme: q.markScheme,
    options: q.options,
    boardPayload: q.boardPayload ?? null,
  });

  return (
    <div className="space-y-4">
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab((v as "bank" | "assigned") ?? "bank")}
      >
        <TabsList className="w-full justify-start">
          <TabsTrigger value="bank">
            Question Bank ({bankItems.length})
          </TabsTrigger>
          <TabsTrigger value="assigned">
            Assigned ({questions.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="bank" className="mt-3 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search questions (e.g. triangle, auger, clinometer, slope)..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <Select
              value={assignMode}
              onValueChange={(value) =>
                setAssignMode(
                  (value as "classwork" | "assignment") ?? "classwork",
                )
              }
            >
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="classwork">Classwork</SelectItem>
                <SelectItem value="assignment">Assignment</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="max-h-[52vh] space-y-2 overflow-y-auto pr-1">
            {questionsQuery.isLoading ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Loading Question Bank...
              </p>
            ) : bankItems.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No questions found matching your search.
              </p>
            ) : (
              bankItems.map((q) => {
                const alreadyAssigned = attachedIds.has(q.id);
                const hasSolution = Boolean(
                  q.boardPayload?.solutionSteps?.length || q.markScheme,
                );
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-border bg-card/60 p-3 space-y-2.5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className="text-[10px]">
                          {q.subject}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px]">
                          {q.maxMarks} marks
                        </Badge>
                        {q.boardPayload?.diagram ? (
                          <Badge
                            variant="secondary"
                            className="gap-1 text-[10px] text-teal-700 dark:text-teal-300"
                          >
                            <Triangle className="size-2.5" />
                            Triangle
                          </Badge>
                        ) : null}
                        {q.boardPayload?.solutionGraph ? (
                          <Badge
                            variant="secondary"
                            className="gap-1 text-[10px] text-blue-700 dark:text-blue-300"
                          >
                            <LineChart className="size-2.5" />
                            Graph
                          </Badge>
                        ) : null}
                        {hasSolution ? (
                          <Badge
                            variant="outline"
                            className="gap-1 text-[10px] text-emerald-700 dark:text-emerald-300"
                          >
                            <CheckCircle2 className="size-2.5" />
                            Solution
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-sm font-medium leading-snug text-foreground">
                        {q.stem}
                      </p>
                      {q.boardPayload?.sourceRef ? (
                        <p className="text-[11px] text-muted-foreground">
                          {q.boardPayload.sourceRef}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {onWriteQuestionToBoard ? (
                        <Button
                          type="button"
                          size="xs"
                          variant="default"
                          className="gap-1"
                          onClick={() => onWriteQuestionToBoard(toInput(q))}
                        >
                          <PenLine className="size-3" />
                          Write Question
                        </Button>
                      ) : null}
                      {onWriteSolutionToBoard && hasSolution ? (
                        <Button
                          type="button"
                          size="xs"
                          variant="secondary"
                          className="gap-1"
                          onClick={() => onWriteSolutionToBoard(toInput(q))}
                        >
                          <CheckCircle2 className="size-3" />
                          Write Solution
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        disabled={alreadyAssigned || isAttaching}
                        onClick={() =>
                          onAttachQuestion({
                            questionId: q.id,
                            mode: assignMode,
                            maxMarks: q.maxMarks,
                            showOptions: true,
                          })
                        }
                      >
                        {alreadyAssigned ? "Assigned" : `Assign (${assignMode})`}
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </TabsContent>

        <TabsContent value="assigned" className="mt-3 space-y-2.5">
          {questions.length === 0 ? (
            <div className="rounded-xl bg-secondary/45 p-5 text-center space-y-1.5">
              <ClipboardList className="mx-auto size-5 text-muted-foreground" />
              <p className="text-xs font-medium text-foreground">
                No assigned classwork yet
              </p>
              <p className="text-[11px] text-muted-foreground">
                You can write any question directly onto the board from the
                Question Bank tab, or assign questions here for student
                submissions.
              </p>
            </div>
          ) : (
            <div className="max-h-[52vh] space-y-2.5 overflow-y-auto pr-1">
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
                        Write Question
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
        </TabsContent>
      </Tabs>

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
