import { Users } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useParams } from "react-router-dom";
import {
  useClassroomDetailQuery,
  useClassroomStudentsQuery,
  useLessonQuery,
  useOrganizationSubjectsQuery,
} from "@/features/classroom/application";
import {
  boardWsConnection,
  lessonWsConnection,
  useScopedWsConnection,
} from "@/shared/api";
import type {
  BoardCanvasStroke,
  BoardMode,
  BoardSurfaceStyle,
  WhiteboardObject,
} from "@/shared/domain";
import { cn } from "@/shared/lib/utils";
import { sessionStore } from "@/shared/store";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  boardRealtimeService,
  boardSessionStore,
  canRedo,
  canUndo,
  createHistory,
  emitBoardCanvasReplace,
  emitBoardClear,
  emitBoardObjectDelete,
  emitBoardObjectUpsert,
  emitBoardStroke,
  emitBoardSurfaceStyle,
  joinBoardRoom,
  joinLessonRoom,
  pushSnapshot,
  redoSnapshot,
  undoSnapshot,
  useAttachBoardQuestionMutation,
  useBoardByLessonQuery,
  useCompleteBoardPlanMutation,
  useRemoveBoardQuestionMutation,
  useSaveBoardPlanMutation,
  useSwitchBoardModeMutation,
  useUploadBoardMaterialMutation,
  type BoardUiMode,
  type HistoryStack,
} from "../../application";
import { lessonBoardApi } from "../../infrastructure";
import { BoardMaterialsPanel } from "../components/board-materials-panel";
import { BoardPlanDrawerContent } from "../components/board-plan-panel";
import { BoardSideDrawer } from "../components/board-side-drawer";
import { BoardTopBar } from "../components/board-top-bar";
import { BoardCanvasStage } from "../components/canvas/board-canvas-stage";
import { StudentClassworkView } from "../components/classwork/student-classwork-view";
import { TeacherClassworkView } from "../components/classwork/teacher-classwork-view";
import { BoardObjectsLayer } from "../components/objects/board-objects-layer";

const SAVE_DEBOUNCE_MS = 1200;

function readCachedBoardObjects(boardId: string): WhiteboardObject[] {
  try {
    const raw = window.localStorage.getItem(`eduvia.board.objects.${boardId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WhiteboardObject[]) : [];
  } catch {
    return [];
  }
}

function writeCachedBoardObjects(boardId: string, objs: WhiteboardObject[]) {
  try {
    window.localStorage.setItem(
      `eduvia.board.objects.${boardId}`,
      JSON.stringify(objs),
    );
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Enforce a single GraphObject instance per board:
 * - If a new GraphObject is plotted while one already exists, merge its equations into the existing graph
 *   and keep the existing graph's position, dimensions, and pinned state intact.
 * - If updating the same object by id, replace it in place.
 */
function mergeUpsertBoardObject(
  prev: WhiteboardObject[],
  incoming: WhiteboardObject,
): { nextObjects: WhiteboardObject[]; emitted: WhiteboardObject } {
  if (incoming.type === "graph") {
    const existingGraph = prev.find((o) => o.type === "graph");
    if (existingGraph && existingGraph.type === "graph") {
      if (existingGraph.id === incoming.id) {
        return {
          nextObjects: prev.map((o) => (o.id === incoming.id ? incoming : o)),
          emitted: incoming,
        };
      }
      const existingSet = new Set(
        existingGraph.equations.map((eq) => eq.trim().toLowerCase()),
      );
      const mergedEquations = [...existingGraph.equations];
      for (const eq of incoming.equations) {
        const trimmed = eq.trim();
        if (trimmed && !existingSet.has(trimmed.toLowerCase())) {
          mergedEquations.push(trimmed);
          existingSet.add(trimmed.toLowerCase());
        }
      }
      const mergedGraph: WhiteboardObject = {
        ...existingGraph,
        equations: mergedEquations,
      };
      return {
        nextObjects: prev.map((o) =>
          o.id === existingGraph.id ? mergedGraph : o,
        ),
        emitted: mergedGraph,
      };
    }
  }

  const exists = prev.some((o) => o.id === incoming.id);
  return {
    nextObjects: exists
      ? prev.map((o) => (o.id === incoming.id ? incoming : o))
      : [...prev, incoming],
    emitted: incoming,
  };
}

interface TaggedStroke extends BoardCanvasStroke {
  workspaceKey?: string;
}

function getStrokeWorkspaceKey(stroke: BoardCanvasStroke): string {
  return (stroke as TaggedStroke).workspaceKey ?? "shared";
}

function normalizeUiMode(rawMode?: string): BoardUiMode {
  if (rawMode === "classwork") return "classwork";
  if (rawMode === "assignment") return "assignment";
  return "teach";
}

export function LessonBoardPage() {
  const { lessonId = "" } = useParams<{ lessonId: string }>();
  const currentUser = sessionStore((s) => s.currentUser);
  const userType = currentUser?.user?.userType;
  const currentUserId = currentUser?.user?.id ?? "";
  const orgId = currentUser?.activeOrganization?.id;
  const canManageBoard = userType !== "student" && userType !== "parent";

  const boardQuery = useBoardByLessonQuery(lessonId);
  const board = boardQuery.data;
  const boardId = board?.id;

  const lessonQuery = useLessonQuery(orgId, lessonId);
  const classroomId = lessonQuery.data?.classroomId;
  const classroomQuery = useClassroomDetailQuery(orgId, classroomId);
  const subjectsQuery = useOrganizationSubjectsQuery(orgId);
  const studentsQuery = useClassroomStudentsQuery(orgId, classroomId);

  const activeStudents = useMemo(
    () =>
      (studentsQuery.data ?? []).filter((s) => s.status === "active"),
    [studentsQuery.data],
  );

  const subjectName = classroomQuery.data?.subjectId
    ? (subjectsQuery.data?.find(
        (item) => item.id === classroomQuery.data?.subjectId,
      )?.name ?? null)
    : null;

  useScopedWsConnection(boardWsConnection, "/board", Boolean(boardId));
  useScopedWsConnection(lessonWsConnection, "/lessons", Boolean(lessonId));

  const isBoardWsConnected = useSyncExternalStore(
    boardWsConnection.subscribeStatus,
    boardWsConnection.isConnected,
    () => false,
  );

  const switchModeMutation = useSwitchBoardModeMutation(boardId, lessonId);
  const savePlanMutation = useSaveBoardPlanMutation(boardId, lessonId);
  const completePlanMutation = useCompleteBoardPlanMutation(boardId, lessonId);
  const attachQuestionMutation = useAttachBoardQuestionMutation(
    boardId,
    lessonId,
  );
  const removeQuestionMutation = useRemoveBoardQuestionMutation(
    boardId,
    lessonId,
  );
  const uploadMaterialMutation = useUploadBoardMaterialMutation(
    boardId,
    lessonId,
  );

  const surfaceStyle = boardSessionStore((s) => s.surfaceStyle);
  const saveStatus = boardSessionStore((s) => s.saveStatus);
  const activeDrawerTab = boardSessionStore((s) => s.activeDrawerTab);
  const initSession = boardSessionStore((s) => s.initSession);
  const setSurfaceStyle = boardSessionStore((s) => s.setSurfaceStyle);
  const setSaveStatus = boardSessionStore((s) => s.setSaveStatus);
  const setActiveDrawerTab = boardSessionStore((s) => s.setActiveDrawerTab);

  // Local Plan mode toggle (Plan is teacher-only UI workspace; Teach/Classwork/Assignment sync to backend)
  const [isPlanModeActive, setIsPlanModeActive] = useState(false);
  // Multi-student switcher for Classwork & Assignment modes ("shared" or studentId)
  const [selectedStudentId, setSelectedStudentId] = useState<string>("shared");

  const [history, setHistory] = useState<HistoryStack<BoardCanvasStroke[]>>(() =>
    createHistory([]),
  );
  const [objects, setObjects] = useState<WhiteboardObject[]>([]);
  const objectsRef = useRef<WhiteboardObject[]>([]);
  useEffect(() => {
    objectsRef.current = objects;
  }, [objects]);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const boardRootRef = useRef<HTMLDivElement | null>(null);
  const allStrokes = history.present;
  const saveTimerRef = useRef<number | null>(null);
  const hydratedBoardIdRef = useRef<string | null>(null);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Hydrate board session once per boardId
  useEffect(() => {
    if (!board || hydratedBoardIdRef.current === board.id) return;
    hydratedBoardIdRef.current = board.id;

    const initialStrokes = board.canvasState?.strokes ?? [];
    const serverObjects = board.canvasState?.objects;
    const initialObjects =
      serverObjects !== undefined
        ? serverObjects
        : readCachedBoardObjects(board.id);
    const rawSurface = board.canvasState?.surfaceStyle as
      | BoardSurfaceStyle
      | undefined;
    const initialSurface: BoardSurfaceStyle =
      !rawSurface || rawSurface === "blank" ? "whiteboard" : rawSurface;

    initSession(board.id, initialSurface);
    queueMicrotask(() => {
      setHistory(createHistory(initialStrokes));
      setObjects(initialObjects);
    });
  }, [board, initSession]);

  // Join WebSocket rooms & subscribe to remote board updates
  useEffect(() => {
    if (!lessonId) return;
    joinLessonRoom(lessonId);
  }, [lessonId]);

  useEffect(() => {
    if (!boardId) return;
    joinBoardRoom(boardId);

    const unsubscribe = boardRealtimeService.subscribeCanvas(boardId, {
      onRemoteStroke: (stroke) => {
        setHistory((prev) =>
          prev.present.some((s) => s.id === stroke.id)
            ? prev
            : { ...prev, present: [...prev.present, stroke] },
        );
      },
      onRemoteCanvasReplace: (nextStrokes) => {
        setHistory(createHistory(nextStrokes));
      },
      onRemoteClear: () => {
        setHistory(createHistory([]));
      },
      onRemoteSurfaceChange: (style) => {
        setSurfaceStyle(style === "blank" ? "whiteboard" : style);
      },
      onRemoteObjectUpserted: (obj) => {
        setObjects((prev) => {
          const { nextObjects } = mergeUpsertBoardObject(prev, obj);
          return nextObjects;
        });
      },
      onRemoteObjectDeleted: (objectId) => {
        setObjects((prev) => prev.filter((o) => o.id !== objectId));
      },
    });

    return () => {
      unsubscribe();
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [boardId, setSurfaceStyle]);

  const schedulePersist = useCallback(
    (
      nextStrokes: BoardCanvasStroke[],
      nextSurface: BoardSurfaceStyle,
      nextObjects?: WhiteboardObject[],
    ) => {
      if (!boardId) return;
      const objectsToSave = nextObjects ?? objectsRef.current;
      writeCachedBoardObjects(boardId, objectsToSave);
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      setSaveStatus("saving");

      saveTimerRef.current = window.setTimeout(async () => {
        try {
          await lessonBoardApi.saveCanvasState(boardId, {
            strokes: nextStrokes,
            objects: objectsToSave,
            surfaceStyle: nextSurface,
          });
          setSaveStatus("saved");
        } catch {
          setSaveStatus("error");
        }
      }, SAVE_DEBOUNCE_MS);
    },
    [boardId, setSaveStatus],
  );

  const backendMode = normalizeUiMode(board?.mode);
  const activeUiMode: BoardUiMode =
    canManageBoard && isPlanModeActive ? "plan" : backendMode;

  // Determine active stroke bucket:
  // - Teach mode: always "shared"
  // - Classwork / Assignment: students write on their own isolated board; teachers can view Shared or any Student's board
  const activeWorkspaceKey = useMemo(() => {
    if (activeUiMode === "teach" || activeUiMode === "plan") {
      return "shared";
    }
    if (!canManageBoard) {
      return `${activeUiMode}:${currentUserId || "student"}`;
    }
    if (selectedStudentId === "shared") {
      return "shared";
    }
    return `${activeUiMode}:${selectedStudentId}`;
  }, [activeUiMode, canManageBoard, currentUserId, selectedStudentId]);

  const visibleStrokes = useMemo(
    () =>
      allStrokes.filter((s) => getStrokeWorkspaceKey(s) === activeWorkspaceKey),
    [allStrokes, activeWorkspaceKey],
  );

  // Teacher's board is NEVER locked. Students are locked in Teach mode, unlocked in Classwork & Assignment.
  const canEditCanvas = Boolean(
    board &&
      (canManageBoard
        ? activeUiMode !== "plan"
        : activeUiMode === "classwork" || activeUiMode === "assignment"),
  );

  const handleModeChange = (nextMode: BoardUiMode) => {
    if (nextMode === "plan") {
      setIsPlanModeActive(true);
      setActiveDrawerTab(null);
      return;
    }
    setIsPlanModeActive(false);
    switchModeMutation.mutate({ mode: nextMode as BoardMode });
  };

  const handleStrokeCommitted = useCallback(
    (stroke: BoardCanvasStroke) => {
      if (!boardId) return;
      const tagged: TaggedStroke = {
        ...stroke,
        workspaceKey: activeWorkspaceKey,
      };
      const next = [...allStrokes, tagged];
      setHistory((prev) => pushSnapshot(prev, next));
      emitBoardStroke(boardId, tagged);
      schedulePersist(next, surfaceStyle);
    },
    [activeWorkspaceKey, allStrokes, boardId, schedulePersist, surfaceStyle],
  );

  const handleStrokesReplaced = useCallback(
    (nextVisible: BoardCanvasStroke[]) => {
      if (!boardId) return;
      const otherWorkspaceStrokes = allStrokes.filter(
        (s) => getStrokeWorkspaceKey(s) !== activeWorkspaceKey,
      );
      const taggedVisible: TaggedStroke[] = nextVisible.map((s) => ({
        ...s,
        workspaceKey: activeWorkspaceKey,
      }));
      const merged = [...otherWorkspaceStrokes, ...taggedVisible];
      setHistory((prev) => pushSnapshot(prev, merged));
      emitBoardCanvasReplace(boardId, merged);
      schedulePersist(merged, surfaceStyle);
    },
    [activeWorkspaceKey, allStrokes, boardId, schedulePersist, surfaceStyle],
  );

  const handleUndo = useCallback(() => {
    if (!boardId || !canUndo(history)) return;
    const nextStack = undoSnapshot(history);
    setHistory(nextStack);
    emitBoardCanvasReplace(boardId, nextStack.present);
    schedulePersist(nextStack.present, surfaceStyle);
  }, [boardId, history, schedulePersist, surfaceStyle]);

  const handleRedo = useCallback(() => {
    if (!boardId || !canRedo(history)) return;
    const nextStack = redoSnapshot(history);
    setHistory(nextStack);
    emitBoardCanvasReplace(boardId, nextStack.present);
    schedulePersist(nextStack.present, surfaceStyle);
  }, [boardId, history, schedulePersist, surfaceStyle]);

  const handleClearCanvas = useCallback(() => {
    if (!boardId) return;
    const remaining = allStrokes.filter(
      (s) => getStrokeWorkspaceKey(s) !== activeWorkspaceKey,
    );
    setHistory((prev) => pushSnapshot(prev, remaining));
    if (remaining.length === 0) {
      emitBoardClear(boardId);
    } else {
      emitBoardCanvasReplace(boardId, remaining);
    }
    schedulePersist(remaining, surfaceStyle);
  }, [activeWorkspaceKey, allStrokes, boardId, schedulePersist, surfaceStyle]);

  const handleSurfaceStyleChange = useCallback(
    (style: BoardSurfaceStyle) => {
      setSurfaceStyle(style);
      if (boardId) {
        emitBoardSurfaceStyle(boardId, style);
        schedulePersist(allStrokes, style);
      }
    },
    [allStrokes, boardId, schedulePersist, setSurfaceStyle],
  );

  const handleUpsertBoardObject = useCallback(
    (incoming: WhiteboardObject) => {
      if (!boardId) return;
      const { nextObjects, emitted } = mergeUpsertBoardObject(
        objectsRef.current,
        incoming,
      );
      objectsRef.current = nextObjects;
      setObjects(nextObjects);
      emitBoardObjectUpsert(boardId, emitted);
      schedulePersist(allStrokes, surfaceStyle, nextObjects);
    },
    [allStrokes, boardId, schedulePersist, surfaceStyle],
  );

  const handleAddStickyNote = (text: string) => {
    if (!boardId) return;
    const obj = {
      id: crypto.randomUUID(),
      type: "text",
      position: {
        x: 120 + objects.length * 24,
        y: 120 + objects.length * 24,
      },
      dimensions: { width: 260, height: 140 },
      content: text,
      color: "#fef08a",
      createdAt: new Date().toISOString(),
    } as WhiteboardObject;
    handleUpsertBoardObject(obj);
  };

  const handlePinExampleToTeachBoard = (text: string) => {
    handleAddStickyNote(text);
    if (isPlanModeActive) {
      setIsPlanModeActive(false);
      switchModeMutation.mutate({ mode: "teach" });
    }
  };

  const handleDeleteObject = useCallback(
    (objectId: string) => {
      if (!boardId) return;
      const target = objectsRef.current.find((o) => o.id === objectId);
      if (target?.type === "graph" && target.pinned) return;
      const nextObjects = objectsRef.current.filter((o) => o.id !== objectId);
      objectsRef.current = nextObjects;
      setObjects(nextObjects);
      emitBoardObjectDelete(boardId, objectId);
      schedulePersist(allStrokes, surfaceStyle, nextObjects);
    },
    [allStrokes, boardId, schedulePersist, surfaceStyle],
  );

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  };

  if (boardQuery.isLoading || !board) {
    return (
      <div className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col bg-background p-4 gap-4">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="flex-1 w-full rounded-2xl" />
      </div>
    );
  }

  const lessonTitle = classroomQuery.data?.name
    ? `${classroomQuery.data.name}${subjectName ? ` · ${subjectName}` : ""}`
    : "Lesson Board";

  const showStudentSwitcher =
    canManageBoard &&
    (activeUiMode === "classwork" || activeUiMode === "assignment");

  return (
    <div
      ref={boardRootRef}
      className={cn(
        "flex flex-col overflow-hidden bg-background",
        isFullscreen
          ? "fixed inset-0 z-40 h-screen w-screen"
          : "h-full min-h-0 w-full min-w-0 flex-1",
      )}
    >
      <BoardTopBar
        lessonId={lessonId}
        title={lessonTitle}
        mode={activeUiMode}
        isConnected={isBoardWsConnected}
        saveStatus={saveStatus}
        canManageBoard={canManageBoard}
        isFullscreen={isFullscreen}
        activeDrawerTab={activeDrawerTab}
        questionCount={board.questions?.length ?? 0}
        onModeChange={handleModeChange}
        onSelectDrawerTab={setActiveDrawerTab}
        onToggleFullscreen={handleToggleFullscreen}
      />

      {/* Multi-student switcher bar in Classwork & Assignment modes */}
      {showStudentSwitcher ? (
        <div className="flex h-10 w-full min-w-0 shrink-0 items-center gap-2 overflow-x-auto border-b border-border/60 bg-muted/25 px-3 text-xs">
          <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-muted-foreground">
            <Users className="size-3.5 text-primary" />
            <span>
              {activeUiMode === "classwork"
                ? "Live Student Boards:"
                : "Student Assignment Boards:"}
            </span>
          </span>

          <button
            type="button"
            onClick={() => setSelectedStudentId("shared")}
            className={cn(
              "shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
              selectedStudentId === "shared"
                ? "bg-primary text-primary-foreground"
                : "bg-background text-muted-foreground hover:text-foreground border border-border/60",
            )}
          >
            Shared Board
          </button>

          {activeStudents.map((enrollment) => {
            const label =
              [enrollment.learner?.firstName, enrollment.learner?.lastName]
                .filter(Boolean)
                .join(" ")
                .trim() ||
              enrollment.learner?.email ||
              `Student ${enrollment.studentId.slice(0, 6)}`;
            const isSelected = selectedStudentId === enrollment.studentId;
            return (
              <button
                key={enrollment.studentId}
                type="button"
                onClick={() => setSelectedStudentId(enrollment.studentId)}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                  isSelected
                    ? "bg-primary text-primary-foreground"
                    : "bg-background text-muted-foreground hover:text-foreground border border-border/60",
                )}
              >
                {label}
              </button>
            );
          })}

          {activeStudents.length === 0 ? (
            <span className="text-[11px] text-muted-foreground">
              No enrolled learners yet — students will appear here automatically.
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Main Workspace: Full Plan Mode OR Full-Bleed Canvas Stage */}
      <main className="relative flex flex-1 min-h-0 min-w-0 w-full overflow-hidden">
        {activeUiMode === "plan" ? (
          <div className="flex-1 min-h-0 w-full overflow-y-auto bg-background">
            <BoardPlanDrawerContent
              organizationId={orgId}
              classroomId={classroomId}
              subjectName={subjectName}
              plan={board.plan}
              attachedQuestions={board.questions ?? []}
              canEdit={canManageBoard}
              isSaving={savePlanMutation.isPending}
              isCompleting={completePlanMutation.isPending}
              variant="workspace"
              onSavePlan={(input) => savePlanMutation.mutate(input)}
              onCompletePlan={() => completePlanMutation.mutate()}
              onPinToTeachBoard={handlePinExampleToTeachBoard}
              onOpenQuestionPicker={(targetMode) => {
                setIsPlanModeActive(false);
                switchModeMutation.mutate({ mode: targetMode });
                setActiveDrawerTab("questions");
              }}
            />
          </div>
        ) : (
          <BoardCanvasStage
            strokes={visibleStrokes}
            surfaceStyle={surfaceStyle}
            canEdit={canEditCanvas}
            canUndo={canUndo(history)}
            canRedo={canRedo(history)}
            onStrokeCommitted={handleStrokeCommitted}
            onStrokesReplaced={handleStrokesReplaced}
            onClearCanvas={handleClearCanvas}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onSurfaceStyleChange={handleSurfaceStyleChange}
            onUpsertBoardObject={handleUpsertBoardObject}
          >
            <BoardObjectsLayer
              objects={objects}
              canEdit={canEditCanvas}
              onUpdateObject={handleUpsertBoardObject}
              onDeleteObject={handleDeleteObject}
            />
          </BoardCanvasStage>
        )}
      </main>

      <BoardSideDrawer
        activeTab={activeDrawerTab}
        onClose={() => setActiveDrawerTab(null)}
        planContent={
          <BoardPlanDrawerContent
            organizationId={orgId}
            classroomId={classroomId}
            subjectName={subjectName}
            plan={board.plan}
            attachedQuestions={board.questions ?? []}
            canEdit={canManageBoard}
            isSaving={savePlanMutation.isPending}
            isCompleting={completePlanMutation.isPending}
            variant="drawer"
            onSavePlan={(input) => savePlanMutation.mutate(input)}
            onCompletePlan={() => completePlanMutation.mutate()}
            onPinToTeachBoard={handlePinExampleToTeachBoard}
            onOpenQuestionPicker={() => setActiveDrawerTab("questions")}
          />
        }
        questionsContent={
          canManageBoard ? (
            <TeacherClassworkView
              boardId={board.id}
              organizationId={orgId || ""}
              questions={board.questions ?? []}
              isAttaching={attachQuestionMutation.isPending}
              onAttachQuestion={async (input) => {
                await attachQuestionMutation.mutateAsync(input);
              }}
              onRemoveQuestion={(boardQuestionId) =>
                removeQuestionMutation.mutate(boardQuestionId)
              }
            />
          ) : (
            <StudentClassworkView
              boardId={board.id}
              mode={board.mode as BoardMode}
              isLocked={activeUiMode === "teach"}
              questions={board.questions ?? []}
            />
          )
        }
        materialsContent={
          <BoardMaterialsPanel
            sections={board.sections ?? []}
            canManageBoard={canManageBoard}
            isUploading={uploadMaterialMutation.isPending}
            onUploadFile={async (file) => {
              await uploadMaterialMutation.mutateAsync({ file });
            }}
            onAddStickyNote={handleAddStickyNote}
          />
        }
      />
    </div>
  );
}
