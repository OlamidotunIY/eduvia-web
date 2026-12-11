import {
  BarChart3,
  BookOpen,
  Eye,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import type { QuestionRecord } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/shared/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

interface QuestionCardProps {
  question: QuestionRecord;
  canPublish: boolean;
  canDelete: boolean;
  isPublishPending?: boolean;
  isDeletePending?: boolean;
  onOpen: (question: QuestionRecord) => void;
  onPreview: (question: QuestionRecord) => void;
  onPublish: (id: string) => void;
  onUnpublish: (id: string) => void;
  onDelete: (id: string) => void;
}

function getQuestionTypeLabel(type: QuestionRecord["type"]): string {
  if (type === "mcq") return "Multiple choice";
  if (type === "short_answer") return "Short answer";
  return "Long answer";
}

/** Borderless preview card for a Question Bank item displaying stem, options, metadata, and actions. */
export function QuestionCard({
  question,
  canPublish,
  canDelete,
  isPublishPending = false,
  isDeletePending = false,
  onOpen,
  onPreview,
  onPublish,
  onUnpublish,
  onDelete,
}: QuestionCardProps) {
  const isPlatform = question.ownerType === "platform";

  return (
    <Card
      size="sm"
      variant="borderless"
      role="button"
      tabIndex={0}
      onClick={() => onOpen(question)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(question);
        }
      }}
      className="h-full justify-between gap-4 transition-colors hover:bg-muted/75 dark:hover:bg-card/65 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
    >
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <Badge
            variant="outline"
            className={
              isPlatform
                ? "rounded-full border-muted-foreground/30 bg-muted/40 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                : "rounded-full border-primary/40 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary"
            }
          >
            {isPlatform ? "Platform" : "Organization"}
          </Badge>
          <Badge
            variant="secondary"
            className="gap-1 rounded-md bg-muted px-2 py-0.5 text-[11px] font-normal text-foreground"
          >
            <BookOpen className="size-3 text-muted-foreground" />
            <span className="truncate max-w-40">{question.subject}</span>
          </Badge>
          {question.examBoard ? (
            <Badge
              variant="secondary"
              className="rounded-md bg-muted/60 px-2 py-0.5 text-[10px] font-normal text-muted-foreground"
            >
              {question.examBoard}
            </Badge>
          ) : null}
        </div>
        <CardAction>
          <Badge
            variant="outline"
            className={
              question.isPublished
                ? "rounded-full border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
                : "rounded-full border-muted-foreground/20 bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
            }
          >
            {question.isPublished ? "Published" : "Draft"}
          </Badge>
        </CardAction>
      </CardHeader>

      <CardContent className="gap-3 text-xs">
        <p className="line-clamp-3 text-sm font-medium leading-relaxed text-foreground">
          {question.stem}
        </p>

        {question.type === "mcq" && question.options.length > 0 ? (
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {question.options.slice(0, 4).map((option) => (
              <div
                key={option.key}
                className="flex items-center gap-1.5 rounded-md bg-muted/45 px-2.5 py-1 text-[11px] text-muted-foreground"
              >
                <span className="shrink-0 font-semibold text-foreground">
                  {option.key}.
                </span>
                <span className="truncate">{option.text}</span>
              </div>
            ))}
          </div>
        ) : null}

        {question.tags.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {question.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-muted/50 px-2 py-0.5 text-[10px] text-muted-foreground"
              >
                #{tag}
              </span>
            ))}
            {question.tags.length > 3 ? (
              <span className="text-[10px] text-muted-foreground">
                +{question.tags.length - 3} more
              </span>
            ) : null}
          </div>
        ) : null}
      </CardContent>

      <CardFooter
        className="justify-between border-t border-border/50 pt-3"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
          <span className="font-medium text-foreground">
            {getQuestionTypeLabel(question.type)}
          </span>
          <span className="inline-flex items-center gap-1">
            <BarChart3 className="size-3" />
            {question.difficultyLevel} / 5
          </span>
          <span>
            {question.maxMarks} {question.maxMarks === 1 ? "pt" : "pts"}
          </span>
          {question.usageCount > 0 ? (
            <span>Used {question.usageCount}×</span>
          ) : null}
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="size-7 text-muted-foreground hover:text-foreground"
            title="Preview question"
            aria-label="Preview question"
            onClick={() => onPreview(question)}
          >
            <Eye className="size-4" />
          </Button>

          {!isPlatform ? (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="size-7 text-muted-foreground hover:text-foreground"
                title="Edit question"
                aria-label="Edit question"
                onClick={() => onOpen(question)}
              >
                <Pencil className="size-3.5" />
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      className="size-7 text-muted-foreground hover:text-foreground"
                      aria-label="Question actions"
                    />
                  }
                >
                  <MoreHorizontal className="size-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  {question.isPublished ? (
                    <DropdownMenuItem
                      disabled={!canPublish || isPublishPending}
                      onClick={() => onUnpublish(question.id)}
                    >
                      Unpublish
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem
                      disabled={!canPublish || isPublishPending}
                      onClick={() => onPublish(question.id)}
                    >
                      Publish
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    disabled={
                      !canDelete || question.usageCount > 0 || isDeletePending
                    }
                    onClick={() => onDelete(question.id)}
                  >
                    <Trash2 className="size-3.5" /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : null}
        </div>
      </CardFooter>
    </Card>
  );
}
