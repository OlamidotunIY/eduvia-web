import {
  ArrowLeft,
  Check,
  ClipboardList,
  CloudOff,
  Layers,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  NotebookPen,
  Unlock,
} from "lucide-react";
import { Link } from "react-router-dom";
import { lessonRoute } from "@/shared/constant/routes.constants";
import type { BoardMode } from "@/shared/domain";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import type {
  BoardDrawerTab,
  BoardSaveStatus,
} from "../../application/store/board-session.store";

const MODE_OPTIONS: Array<{ value: BoardMode; label: string }> = [
  { value: "teach", label: "Teach" },
  { value: "classwork", label: "Classwork" },
  { value: "assignment", label: "Assignment" },
  { value: "review", label: "Review" },
  { value: "locked", label: "Locked" },
];

interface BoardTopBarProps {
  lessonId: string;
  title: string;
  mode: BoardMode;
  isLocked: boolean;
  isConnected: boolean;
  saveStatus: BoardSaveStatus;
  canManageBoard: boolean;
  isFullscreen: boolean;
  activeDrawerTab: BoardDrawerTab;
  onModeChange: (mode: BoardMode) => void;
  onToggleLock: () => void;
  onSelectDrawerTab: (tab: BoardDrawerTab) => void;
  onToggleFullscreen: () => void;
}

export function BoardTopBar({
  lessonId,
  title,
  mode,
  isLocked,
  isConnected,
  saveStatus,
  canManageBoard,
  isFullscreen,
  activeDrawerTab,
  onModeChange,
  onToggleLock,
  onSelectDrawerTab,
  onToggleFullscreen,
}: BoardTopBarProps) {
  const toggleTab = (tab: Exclude<BoardDrawerTab, null>) => {
    onSelectDrawerTab(activeDrawerTab === tab ? null : tab);
  };

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border/70 bg-background/95 px-3 backdrop-blur">
      <div className="flex min-w-0 items-center gap-2.5">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          render={<Link to={lessonRoute(lessonId)} />}
          aria-label="Back to lesson"
          className="size-8 shrink-0"
        >
          <ArrowLeft className="size-4" />
        </Button>

        <h1 className="truncate text-sm font-semibold text-foreground">
          {title}
        </h1>

        <div className="hidden sm:flex items-center gap-1.5">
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

      <div className="flex items-center gap-1.5">
        {canManageBoard ? (
          <>
            <Select
              value={mode}
              onValueChange={(val) => {
                if (val) onModeChange(val as BoardMode);
              }}
            >
              <SelectTrigger className="h-8 w-32 text-xs font-medium">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MODE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant={isLocked ? "secondary" : "ghost"}
              size="icon-xs"
              onClick={onToggleLock}
              title={isLocked ? "Unlock board" : "Lock board"}
              className="size-8"
            >
              {isLocked ? (
                <Lock className="size-3.5 text-amber-500" />
              ) : (
                <Unlock className="size-3.5" />
              )}
            </Button>
          </>
        ) : (
          <Badge variant="secondary" className="capitalize text-xs">
            {mode}
          </Badge>
        )}

        <Button
          type="button"
          variant={activeDrawerTab === "plan" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => toggleTab("plan")}
          className="h-8 gap-1.5 text-xs"
        >
          <NotebookPen className="size-3.5" />
          <span className="hidden md:inline">Plan</span>
        </Button>

        <Button
          type="button"
          variant={activeDrawerTab === "classwork" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => toggleTab("classwork")}
          className="h-8 gap-1.5 text-xs"
        >
          <ClipboardList className="size-3.5" />
          <span className="hidden md:inline">Classwork</span>
        </Button>

        <Button
          type="button"
          variant={activeDrawerTab === "materials" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => toggleTab("materials")}
          className="h-8 gap-1.5 text-xs"
        >
          <Layers className="size-3.5" />
          <span className="hidden md:inline">Materials</span>
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={onToggleFullscreen}
          title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
          className="size-8"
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
