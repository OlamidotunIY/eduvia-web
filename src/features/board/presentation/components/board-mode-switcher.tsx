import { cn } from "@/shared/lib/utils";
import type { BoardUiMode } from "../../application/store/board-session.store";

const MODE_TABS: Array<{ value: BoardUiMode; label: string }> = [
  { value: "teach", label: "Teach" },
  { value: "classwork", label: "Classwork" },
  { value: "assignment", label: "Assignment" },
];

interface BoardModeSwitcherProps {
  mode: BoardUiMode;
  canManageBoard: boolean;
  onModeChange: (mode: BoardUiMode) => void;
}

export function BoardModeSwitcher({
  mode,
  canManageBoard,
  onModeChange,
}: BoardModeSwitcherProps) {
  return (
    <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-border/75 bg-background/94 p-1 shadow-lg backdrop-blur-md">
      {canManageBoard ? (
        <div className="flex items-center gap-0.5">
          {MODE_TABS.map((tab) => {
            const active = mode === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => onModeChange(tab.value)}
                className={cn(
                  "rounded-xl px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      ) : (
        <span className="rounded-xl bg-primary/12 px-2.5 py-1 text-xs font-medium capitalize text-primary">
          {mode}
        </span>
      )}
    </div>
  );
}
