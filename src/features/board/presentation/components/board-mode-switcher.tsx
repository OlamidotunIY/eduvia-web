import { Users } from "lucide-react";
import type { ClassroomStudent } from "@/shared/domain";
import { cn } from "@/shared/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import type { BoardUiMode } from "../../application/store/board-session.store";

const MODE_TABS: Array<{ value: BoardUiMode; label: string }> = [
  { value: "teach", label: "Teach" },
  { value: "classwork", label: "Classwork" },
  { value: "assignment", label: "Assignment" },
];

interface BoardModeSwitcherProps {
  mode: BoardUiMode;
  canManageBoard: boolean;
  students: ClassroomStudent[];
  selectedStudentId: string;
  onModeChange: (mode: BoardUiMode) => void;
  onSelectStudent: (studentId: string) => void;
}

export function BoardModeSwitcher({
  mode,
  canManageBoard,
  students,
  selectedStudentId,
  onModeChange,
  onSelectStudent,
}: BoardModeSwitcherProps) {
  const showStudentPicker =
    canManageBoard && (mode === "classwork" || mode === "assignment");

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

      {showStudentPicker ? (
        <>
          <div className="h-4 w-px bg-border/70" />
          <div className="flex items-center gap-1 pl-0.5">
            <Users className="size-3.5 shrink-0 text-primary" />
            <Select
              value={selectedStudentId}
              onValueChange={(val) => {
                if (val) onSelectStudent(val);
              }}
            >
              <SelectTrigger className="h-7 min-w-28 max-w-44 border-0 bg-transparent px-1.5 text-xs shadow-none">
                <SelectValue placeholder="Shared Board" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="shared">Shared Board</SelectItem>
                {students.map((enrollment) => {
                  const label =
                    [enrollment.learner?.firstName, enrollment.learner?.lastName]
                      .filter(Boolean)
                      .join(" ")
                      .trim() ||
                    enrollment.learner?.email ||
                    `Student ${enrollment.studentId.slice(0, 6)}`;
                  return (
                    <SelectItem
                      key={enrollment.studentId}
                      value={enrollment.studentId}
                    >
                      {label}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
        </>
      ) : null}
    </div>
  );
}
