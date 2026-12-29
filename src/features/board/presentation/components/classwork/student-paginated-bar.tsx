import { useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  ImagePlus,
  Loader2,
  Upload,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import type { BoardQuestionItem } from "@/features/board/domain";

export interface StudentPaginatedBarProps {
  mode: "classwork" | "assignment";
  questions: BoardQuestionItem[];
  pageIndex: number;
  onPageChange: (nextIndex: number) => void;
  canUploadAnswer: boolean;
  isUploadingAnswer: boolean;
  onUploadAnswerFile: (file: File) => void;
}

export function StudentPaginatedBar({
  mode,
  questions,
  pageIndex,
  onPageChange,
  canUploadAnswer,
  isUploadingAnswer,
  onUploadAnswerFile,
}: StudentPaginatedBarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const totalPages = Math.max(1, questions.length);
  const clampedIndex = Math.min(Math.max(0, pageIndex), totalPages - 1);
  const currentQuestion = questions[clampedIndex];

  return (
    <div className="shrink-0 border-b border-border/70 bg-card/90 backdrop-blur-md">
      {/* Top Page Navigation Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-2 text-xs"
            disabled={clampedIndex <= 0}
            onClick={() => onPageChange(clampedIndex - 1)}
          >
            <ChevronLeft className="size-3.5" />
            Prev
          </Button>

          <div className="flex items-center gap-1 overflow-x-auto max-w-[46vw] px-1">
            {Array.from({ length: totalPages }, (_, idx) => {
              const active = idx === clampedIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onPageChange(idx)}
                  className={`h-7 min-w-7 rounded-md px-2 text-xs font-medium transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {questions.length > 0 ? `Q${idx + 1}` : `Page ${idx + 1}`}
                </button>
              );
            })}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-2 text-xs"
            disabled={clampedIndex >= totalPages - 1}
            onClick={() => onPageChange(clampedIndex + 1)}
          >
            Next
            <ChevronRight className="size-3.5" />
          </Button>

          <span className="ml-1 hidden text-xs text-muted-foreground sm:inline">
            Page {clampedIndex + 1} of {totalPages}
          </span>
        </div>

        {canUploadAnswer && (
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf,.pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onUploadAnswerFile(file);
                }
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={isUploadingAnswer}
              onClick={() => fileInputRef.current?.click()}
              className="h-7 gap-1.5 text-xs font-medium"
            >
              {isUploadingAnswer ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <ImagePlus className="size-3.5 text-primary" />
              )}
              {isUploadingAnswer ? "Uploading…" : "Upload handwritten answer"}
            </Button>
          </div>
        )}
      </div>

      {/* Question Prompt Header for Current Page */}
      {currentQuestion ? (
        <div className="border-t border-border/50 bg-muted/30 px-4 py-2.5 text-left">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-md bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                  {mode === "assignment" ? "Assignment" : "Classwork"} · Q
                  {clampedIndex + 1}
                </span>
                {typeof currentQuestion.maxMarks === "number" && (
                  <span className="text-[11px] text-muted-foreground">
                    {currentQuestion.maxMarks} marks
                  </span>
                )}
              </div>
              <p className="text-sm font-medium leading-snug text-foreground">
                {currentQuestion.stem || currentQuestion.title || "Answer this question below or upload a photo of your handwritten work."}
              </p>
            </div>
            {canUploadAnswer && (
              <span className="hidden shrink-0 items-center gap-1 text-[11px] text-muted-foreground md:inline-flex">
                <Upload className="size-3" />
                Write below or upload photo
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="border-t border-border/50 bg-muted/20 px-4 py-2 text-xs text-muted-foreground flex items-center gap-2">
          <FileText className="size-3.5 shrink-0 text-primary" />
          <span>
            {mode === "assignment" ? "Assignment" : "Classwork"} workspace — vertical page view (write below or upload a handwritten answer).
          </span>
        </div>
      )}
    </div>
  );
}
