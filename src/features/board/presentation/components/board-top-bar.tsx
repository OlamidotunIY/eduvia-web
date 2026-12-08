import {
  ArrowLeft,
  BookOpenText,
  Check,
  CloudOff,
  FileQuestion,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { lessonRoute } from "@/shared/constant/routes.constants";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import type {
  BoardDrawerTab,
  BoardSaveStatus,
  BoardUiMode,
} from "../../application/store/board-session.store";

const MODE_OPTIONS: Array<{ value: BoardUiMode; label: string }> = [
  { value: "plan", label: "Plan" },
  { value: "teach", label: "Teach" },
  { value: "classwork", label: "Classwork" },
  { value: "assignment", label: "Assignment" },
];

interface BoardTopBarProps {
  lessonId: string;
  title: string;
  mode: BoardUiMode;
  isConnected: boolean;
  saveStatus: BoardSaveStatus;
  canManageBoard: boolean;
  isFullscreen: boolean;
  activeDrawerTab: BoardDrawerTab;
  questionCount: number;
  onModeChange: (mode: BoardUiMode) => void;
  onSelectDrawerTab: (tab: BoardDrawerTab) => void;
  onToggleFullscreen: () => void;
}

export function BoardTopBar({
  lessonId,
  title,
  mode,
  isConnected,
  saveStatus,
  canManageBoard,
  isFullscreen,
  activeDrawerTab,
  questionCount,
  onModeChange,
  onSelectDrawerTab,
  onToggleFullscreen,
}: BoardTopBarProps) {
  const toggleTab = (tab: Exclude<BoardDrawerTab, null>) => {
    onSelectDrawerTab(activeDrawerTab === tab ? null : tab);
  };

  return (
    <header className="flex h-12 w-full min-w-0 shrink-0 items-center justify-between gap-2 border-b border-border/70 bg-background/95 px-3 backdrop-blur">
      {/* Left: Back + Title + Status */}
      <div className="flex min-w-0 items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          nativeButton={false}
          render={<Link to={lessonRoute(lessonId)} />}
          aria-label="Back to lesson"
          className="size-8 shrink-0"
        >
          <ArrowLeft className="size-4" />
        </Button>

        <h1 className="truncate text-sm font-semibold text-foreground">
          {title}
        </h1>

        <div className="hidden lg:flex items-center gap-1.5 shrink-0">
          <Badge
            variant="outline"
            className={cn(
              "gap-1.5 text-[11px] font-medium",
              isConnected
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
            )}
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                isConnected ? "bg-emerald-500" : "bg-amber-500",
              )}
            />
            {isConnected ? "Live" : "Reconnecting"}
          </Badge>

          {saveStatus === "saving" ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <Loader2 className="size-3 animate-spin" />
              Saving…
            </span>
          ) : saveStatus === "saved" ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <Check className="size-3 text-emerald-500" />
              Saved
            </span>
          ) : saveStatus === "error" ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-destructive">
              <CloudOff className="size-3" />
              Save failed
            </span>
          ) : null}
        </div>
      </div>

      {/* Center: 4 Clean Modes (Teachers) or Mode Badge (Students) */}
      <div className="flex shrink-0 items-center">
        {canManageBoard ? (
          <div
            role="tablist"
            aria-label="Board mode"
            className="inline-flex items-center rounded-lg border border-border/70 bg-muted/40 p-0.5"
          >
            {MODE_OPTIONS.map((opt) => {
              const active = mode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onModeChange(opt.value)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                    active
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        ) : (
          <Badge variant="secondary" className="capitalize text-xs">
            {mode === "teach" ? "Teach · View Only" : mode}
          </Badge>
        )}
      </div>

      {/* Right: Teacher Guide Drawer + Universal Questions + Materials + Fullscreen */}
      <div className="flex shrink-0 items-center gap-1">
        {canManageBoard && mode !== "plan" ? (
          <Button
            type="button"
            variant={activeDrawerTab === "plan" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => toggleTab("plan")}
            className="h-8 gap-1.5 px-2.5 text-xs"
            title="Open Teacher Lesson Guide while teaching"
          >
            <BookOpenText className="size-3.5" />
            <span className="hidden xl:inline">Guide</span>
          </Button>
        ) : null}

        <Button
          type="button"
          variant={activeDrawerTab === "questions" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => toggleTab("questions")}
          className="h-8 gap-1.5 px-2.5 text-xs"
          title="Attach or view questions on this board"
        >
          <FileQuestion className="size-3.5" />
          <span className="hidden xl:inline">Questions</span>
          {questionCount > 0 ? (
            <span className="rounded-full bg-primary/15 px-1.5 text-[10px] font-semibold text-primary">
              {questionCount}
            </span>
          ) : null}
        </Button>

        <Button
          type="button"
          variant={activeDrawerTab === "materials" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => toggleTab("materials")}
          className="h-8 gap-1.5 px-2.5 text-xs"
          title="Board materials & sticky notes"
        >
          <Layers className="size-3.5" />
          <span className="hidden xl:inline">Materials</span>
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={onToggleFullscreen}
          title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
          className="size-8 shrink-0"
        >
          {isFullscreen ? (
            <Minimize2 className="size-3.5" />
          ) : (
            <Maximize2 className="size-3.5" />
          )}
        </Button>
      </div>
    </header>
  );
}
