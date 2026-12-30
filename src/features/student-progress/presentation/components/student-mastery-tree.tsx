/**
 * Purpose:
 *   Displays a student's curriculum mastery progress as a Duolingo-style
 *   winding unit/strand path graph instead of a flat table or card grid.
 *
 * Responsibilities:
 *   - Group mastery nodes by subject/unit with per-unit progress badges.
 *   - Render a smooth alternating S-curve path connecting circular status nodes.
 *   - Support search, status filtering, and opening the teacher override dialog.
 *
 * Non-responsibilities:
 *   - Does not compute curriculum resolution or mastery scores (provided by API).
 *   - Does not mutate mastery directly outside `TeacherOverrideDialog`.
 *
 * Collaborators:
 *   - `useStudentMasteryGraphQuery` fetches node mastery records.
 *   - `TeacherOverrideDialog` edits a selected node's status/override.
 *   - Mirrors Mobile `lib/features/progress/presentation/widgets/mastery_path_graph.dart`.
 */
import { useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  CircleDashed,
  Clock,
  Edit3,
  Search,
  Sparkles,
} from "lucide-react";
import type { StudentMasteryNode } from "@/shared/domain";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Skeleton } from "@/shared/ui/skeleton";
import { useStudentMasteryGraphQuery } from "../../application";
import { TeacherOverrideDialog } from "./teacher-override-dialog";

interface StudentMasteryTreeProps {
  studentId: string;
  orgId?: string;
  canOverride?: boolean;
}

const PATH_OFFSETS_PX = [0, -52, -78, -42, 0, 52, 78, 42] as const;

export function StudentMasteryTree({
  studentId,
  orgId,
  canOverride = true,
}: StudentMasteryTreeProps) {
  const { data: nodes, isLoading } = useStudentMasteryGraphQuery(
    studentId,
    orgId,
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedNode, setSelectedNode] = useState<StudentMasteryNode | null>(
    null,
  );
  const [isOverrideOpen, setIsOverrideOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const allowOverride = Boolean(canOverride && orgId);

  const filteredNodes = useMemo(() => {
    if (!nodes) return [];
    const q = searchQuery.trim().toLowerCase();
    return nodes.filter((n) => {
      const matchesSearch =
        q === "" ||
        (n.topicName ?? "").toLowerCase().includes(q) ||
        (n.curriculumCode ?? "").toLowerCase().includes(q) ||
        (n.subjectName ?? "").toLowerCase().includes(q) ||
        n.nodeId.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "all" || n.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [nodes, searchQuery, statusFilter]);

  const groupedUnits = useMemo(() => {
    const map = new Map<string, StudentMasteryNode[]>();
    for (const node of filteredNodes) {
      const unitTitle = node.subjectName?.trim() || "General Strand";
      const list = map.get(unitTitle);
      if (list) list.push(node);
      else map.set(unitTitle, [node]);
    }
    return Array.from(map.entries());
  }, [filteredNodes]);

  const handleOpenOverride = (node: StudentMasteryNode) => {
    setSelectedNode(node);
    if (allowOverride) {
      setIsOverrideOpen(true);
    } else {
      setIsDetailOpen(true);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full rounded-lg" />
        <Skeleton className="h-16 w-full rounded-2xl" />
        <div className="flex flex-col items-center gap-6 py-6">
          <Skeleton className="size-16 rounded-full" />
          <Skeleton className="size-16 rounded-full -translate-x-12" />
          <Skeleton className="size-16 rounded-full translate-x-10" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-5">
      {/* Controls: Search and Status Filters */}
      <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative max-w-md flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search topics by name, subject, or code..."
            className="h-9 pl-9 text-xs"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: "all", label: `All (${nodes?.length ?? 0})`, className: "" },
            {
              id: "mastered",
              label: "Mastered",
              className: "text-emerald-600 dark:text-emerald-400",
            },
            {
              id: "in_progress",
              label: "In Progress",
              className: "text-blue-600 dark:text-blue-400",
            },
            {
              id: "not_started",
              label: "Not Started",
              className: "text-muted-foreground",
            },
          ].map((tab) => (
            <Button
              key={tab.id}
              variant={statusFilter === tab.id ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setStatusFilter(tab.id)}
              className={cn("h-8 text-xs font-medium", tab.className)}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Winding Unit Path Graph */}
      {groupedUnits.length === 0 ? (
        <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-10 text-center">
          <BookOpen className="mb-2 size-6 text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground">
            No curriculum topics found
          </p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            Topics will appear on the mastery path as soon as the classroom&apos;s curriculum resolves or filters are cleared.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {groupedUnits.map(([unitTitle, unitNodes]) => {
            const masteredCount = unitNodes.filter(
              (n) => n.status === "mastered",
            ).length;
            const unitPct = Math.round(
              (masteredCount / Math.max(1, unitNodes.length)) * 100,
            );

            return (
              <section key={unitTitle} className="flex flex-col items-center">
                {/* Unit Header Banner */}
                <div className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card px-5 py-3.5 shadow-xs">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Sparkles className="size-4 shrink-0 text-primary" />
                      <h3 className="truncate text-sm font-semibold text-foreground">
                        {unitTitle}
                      </h3>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {masteredCount} of {unitNodes.length} topic
                      {unitNodes.length === 1 ? "" : "s"} mastered
                    </p>
                  </div>
                  <Badge variant="secondary" className="shrink-0 font-mono text-xs">
                    {unitPct}%
                  </Badge>
                </div>

                {/* Winding S-Curve Nodes */}
                <div className="relative flex w-full max-w-md flex-col items-center py-6">
                  {unitNodes.map((node, index) => {
                    const offset =
                      PATH_OFFSETS_PX[index % PATH_OFFSETS_PX.length];
                    const nextOffset =
                      index < unitNodes.length - 1
                        ? PATH_OFFSETS_PX[(index + 1) % PATH_OFFSETS_PX.length]
                        : null;
                    const isMastered = node.status === "mastered";
                    const isInProgress = node.status === "in_progress";
                    const scoreLabel =
                      typeof node.score === "number"
                        ? `${Math.round(node.score)}%`
                        : null;

                    return (
                      <div
                        key={node.nodeId}
                        className="relative flex w-full flex-col items-center"
                      >
                        {/* Curved connector line to next node */}
                        {nextOffset !== null ? (
                          <svg
                            viewBox="0 0 260 64"
                            className="pointer-events-none h-16 w-64 overflow-visible"
                            style={{ marginBottom: "-8px", marginTop: "48px", position: "absolute", top: 0 }}
                            aria-hidden="true"
                          >
                            <path
                              d={`M ${130 + offset} 0 C ${130 + offset} 34, ${130 + nextOffset} 30, ${130 + nextOffset} 64`}
                              fill="none"
                              strokeWidth="5"
                              strokeLinecap="round"
                              className={
                                isMastered
                                  ? "stroke-emerald-500/45"
                                  : isInProgress
                                    ? "stroke-primary/40"
                                    : "stroke-border"
                              }
                            />
                          </svg>
                        ) : null}

                        <div
                          className="relative z-10 flex flex-col items-center gap-1.5 pb-12"
                          style={{ transform: `translateX(${offset}px)` }}
                        >
                          <button
                            type="button"
                            onClick={() => handleOpenOverride(node)}
                            title={
                              allowOverride
                                ? "Inspect or override mastery status"
                                : "View topic mastery details"
                            }
                            className={cn(
                              "group relative flex size-16 items-center justify-center rounded-full border-4 shadow-md transition-transform hover:scale-105 cursor-pointer",
                              isMastered &&
                                "border-emerald-300 bg-emerald-500 text-white dark:border-emerald-700",
                              isInProgress &&
                                "border-primary/40 bg-primary text-primary-foreground ring-4 ring-primary/15",
                              !isMastered &&
                                !isInProgress &&
                                "border-dashed border-border bg-muted text-muted-foreground",
                            )}
                          >
                            {isMastered ? (
                              <Check className="size-7 stroke-[2.75]" />
                            ) : isInProgress ? (
                              <Clock className="size-6" />
                            ) : (
                              <CircleDashed className="size-6" />
                            )}
                            {allowOverride ? (
                              <span className="absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full border border-border bg-popover text-popover-foreground opacity-0 shadow-xs transition-opacity group-hover:opacity-100">
                                <Edit3 className="size-3" />
                              </span>
                            ) : null}
                          </button>

                          <div className="max-w-44 text-center">
                            <p className="line-clamp-2 text-xs font-semibold leading-tight text-foreground">
                              {node.topicName || node.curriculumCode || node.nodeId}
                            </p>
                            <div className="mt-0.5 flex items-center justify-center gap-1.5">
                              {node.curriculumCode ? (
                                <span className="font-mono text-[10px] text-muted-foreground">
                                  {node.curriculumCode}
                                </span>
                              ) : null}
                              {scoreLabel ? (
                                <span className="text-[10px] font-semibold text-primary">
                                  {scoreLabel}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {allowOverride && orgId ? (
        <TeacherOverrideDialog
          open={isOverrideOpen}
          onOpenChange={setIsOverrideOpen}
          node={selectedNode}
          studentId={studentId}
          orgId={orgId}
        />
      ) : null}

      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {selectedNode?.topicName ||
                selectedNode?.curriculumCode ||
                selectedNode?.nodeId}
            </DialogTitle>
            <DialogDescription>
              {selectedNode?.subjectName || "General Strand"}
            </DialogDescription>
          </DialogHeader>
          {selectedNode ? (
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 p-3">
                <span className="text-muted-foreground">Mastery score</span>
                <span className="text-lg font-bold text-foreground">
                  {Math.round(selectedNode.score)}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Status</span>
                <Badge variant="secondary" className="capitalize">
                  {selectedNode.status.replace("_", " ")}
                </Badge>
              </div>
              {selectedNode.curriculumCode ? (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Curriculum code</span>
                  <span className="font-mono text-xs text-foreground">
                    {selectedNode.curriculumCode}
                  </span>
                </div>
              ) : null}
              {selectedNode.lastEvaluatedAt ? (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Last evaluated</span>
                  <span className="text-xs text-foreground">
                    {new Date(selectedNode.lastEvaluatedAt).toLocaleDateString()}
                  </span>
                </div>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
