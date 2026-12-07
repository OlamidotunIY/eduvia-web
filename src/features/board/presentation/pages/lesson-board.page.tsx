import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useParams } from "react-router-dom";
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
import { sessionStore } from "@/shared/store";
import { Skeleton } from "@/shared/ui/skeleton";
import { useLessonQuery } from "@/features/classroom/application";
import { BoardPlanDrawerContent } from "@/features/classroom/presentation/components/board-plan-panel";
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
  useAddBoardSectionMutation,
  useAttachBoardQuestionMutation,
  useBoardByLessonQuery,
  useCompleteBoardPlanMutation,
  useRemoveBoardQuestionMutation,
  useRemoveBoardSectionMutation,
  useSaveBoardPlanMutation,
  useSwitchBoardModeMutation,
  useToggleBoardLockMutation,
  useUploadBoardMaterialMutation,
  type HistoryStack,
} from "../../application";
import { lessonBoardApi } from "../../infrastructure";
import { BoardMaterialsPanel } from "../components/board-materials-panel";
import { BoardSectionTabs } from "../components/board-section-tabs";
import { BoardSideDrawer } from "../components/board-side-drawer";
import { BoardTopBar } from "../components/board-top-bar";
import { BoardCanvasStage } from "../components/canvas/board-canvas-stage";
import { StudentClassworkView } from "../components/classwork/student-classwork-view";
import { TeacherClassworkView } from "../components/classwork/teacher-classwork-view";
import { BoardObjectsLayer } from "../components/objects/board-objects-layer";

const SAVE_DEBOUNCE_MS = 1200;

export function LessonBoardPage() {
  const { lessonId = "" } = useParams<{ lessonId: string }>();
  const currentUser = sessionStore((s) => s.currentUser);
  const userType = currentUser?.user?.userType;
  const orgId = currentUser?.activeOrganization?.id;
  const canManageBoard = userType !== "student" && userType !== "parent";

  const boardQuery = useBoardByLessonQuery(lessonId);
  const board = boardQuery.data;
  const boardId = board?.id;
  const resolvedOrgId = board?.orgId || orgId;

  const lessonQuery = useLessonQuery(resolvedOrgId, lessonId);

  useScopedWsConnection(boardWsConnection, "/board", Boolean(boardId));
  useScopedWsConnection(lessonWsConnection, "/lessons", Boolean(lessonId));

  const isBoardWsConnected = useSyncExternalStore(
    (cb) => boardWsConnection.subscribeConnectionChange(cb),
    () => boardWsConnection.isConnected,
    () => false,
  );

  const switchModeMutation = useSwitchBoardModeMutation(
    resolvedOrgId,
    boardId,
    lessonId,
  );
  const toggleLockMutation = useToggleBoardLockMutation(
    resolvedOrgId,
    boardId,
    lessonId,
  );
  const savePlanMutation = useSaveBoardPlanMutation(
    resolvedOrgId,
    boardId,
    lessonId,
  );
  const completePlanMutation = useCompleteBoardPlanMutation(
    resolvedOrgId,
    boardId,
    lessonId,
  );
  const addSectionMutation = useAddBoardSectionMutation(
    resolvedOrgId,
    boardId,
    lessonId,
  );
  const removeSectionMutation = useRemoveBoardSectionMutation(
    resolvedOrgId,
    boardId,
    lessonId,
  );
  const attachQuestionMutation = useAttachBoardQuestionMutation(
    resolvedOrgId,
    boardId,
    lessonId,
  );
  const removeQuestionMutation = useRemoveBoardQuestionMutation(
    resolvedOrgId,
    boardId,
    lessonId,
  );
  const uploadMaterialMutation = useUploadBoardMaterialMutation(
    resolvedOrgId,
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

  const [history, setHistory] = useState<HistoryStack<BoardCanvasStroke[]>>(() =>
    createHistory([]),
  );
  const [objects, setObjects] = useState<WhiteboardObject[]>([]);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const strokes = history.present;
  const saveTimerRef = useRef<number | null>(null);
  const hydratedBoardIdRef = useRef<string | null>(null);

  // Hydrate board session once per boardId
  useEffect(() => {
    if (!board || hydratedBoardIdRef.current === board.id) return;
    hydratedBoardIdRef.current = board.id;

    const initialStrokes = board.canvasState?.strokes ?? [];
    const initialSurface =
      (board.canvasState?.surfaceStyle as BoardSurfaceStyle | undefined) ??
      "blank";

    initSession(board.id, initialSurface);
    queueMicrotask(() => {
      setHistory(createHistory(initialStrokes));
      setObjects([]);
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
        setSurfaceStyle(style);
      },
      onRemoteObjectUpserted: (obj) => {
        setObjects((prev) => {
          const exists = prev.some((o) => o.id === obj.id);
          return exists
            ? prev.map((o) => (o.id === obj.id ? obj : o))
            : [...prev, obj];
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
    (nextStrokes: BoardCanvasStroke[], nextSurface: BoardSurfaceStyle) => {
      if (!boardId) return;
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      setSaveStatus("saving");

      saveTimerRef.current = window.setTimeout(async () => {
        try {
          await lessonBoardApi.saveCanvasState(boardId, {
            strokes: nextStrokes,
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

  const canEditCanvas = Boolean(
    board &&
      (canManageBoard
        ? !board.isLocked
        : !board.isLocked &&
          (board.mode === "classwork" || board.mode === "assignment")),
  );

  const handleStrokeCommitted = useCallback(
    (stroke: BoardCanvasStroke) => {
      if (!boardId) return;
      const next = [...strokes, stroke];
      setHistory((prev) => pushSnapshot(prev, next));
      emitBoardStroke(boardId, stroke);
      schedulePersist(next, surfaceStyle);
    },
    [boardId, schedulePersist, strokes, surfaceStyle],
  );

  const handleStrokesReplaced = useCallback(
    (next: BoardCanvasStroke[]) => {
      if (!boardId) return;
      setHistory((prev) => pushSnapshot(prev, next));
      emitBoardCanvasReplace(boardId, next);
      schedulePersist(next, surfaceStyle);
    },
    [boardId, schedulePersist, surfaceStyle],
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
    setHistory((prev) => pushSnapshot(prev, []));
    emitBoardClear(boardId);
    schedulePersist([], surfaceStyle);
  }, [boardId, schedulePersist, surfaceStyle]);

  const handleSurfaceStyleChange = useCallback(
    (style: BoardSurfaceStyle) => {
      setSurfaceStyle(style);
      if (boardId) {
        emitBoardSurfaceStyle(boardId, style);
        schedulePersist(strokes, style);
      }
    },
    [boardId, schedulePersist, setSurfaceStyle, strokes],
  );

  const handleAddStickyNote = (text: string) => {
    if (!boardId) return;
    const obj = {
      id: crypto.randomUUID(),
      type: "sticky",
      x: 120 + objects.length * 24,
      y: 120 + objects.length * 24,
      width: 220,
      height: 140,
      text,
      color: "#fef08a",
      authorType: canManageBoard ? "teacher" : "student",
      authorId: currentUser?.user?.id ?? "",
      createdAt: new Date().toISOString(),
    } as unknown as WhiteboardObject;
    setObjects((prev) => [...prev, obj]);
    emitBoardObjectUpsert(boardId, obj);
  };

  const handleDeleteObject = (objectId: string) => {
    if (!boardId) return;
    setObjects((prev) => prev.filter((o) => o.id !== objectId));
    emitBoardObjectDelete(boardId, objectId);
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      void document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  if (boardQuery.isLoading || !board) {
    return (
      <div className="flex h-screen w-screen flex-col bg-background p-4 gap-4">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="flex-1 w-full rounded-2xl" />
      </div>
    );
  }

  const lessonTitle = lessonQuery.data?.scheduledAt
    ? `Lesson Board · ${new Date(lessonQuery.data.scheduledAt).toLocaleDateString()}`
    : "Lesson Board";

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background">
      <BoardTopBar
        lessonId={lessonId}
        title={lessonTitle}
        mode={board.mode as BoardMode}
        isLocked={board.isLocked}
        isConnected={isBoardWsConnected}
        saveStatus={saveStatus}
        canManageBoard={canManageBoard}
        isFullscreen={isFullscreen}
        activeDrawerTab={activeDrawerTab}
        onModeChange={(mode) => switchModeMutation.mutate({ mode })}
        onToggleLock={() => toggleLockMutation.mutate(!board.isLocked)}
        onSelectDrawerTab={setActiveDrawerTab}
        onToggleFullscreen={handleToggleFullscreen}
      />

      <BoardSectionTabs
        sections={board.sections ?? []}
        activeSectionId={activeSectionId}
        canManageBoard={canManageBoard}
        onSelectSection={setActiveSectionId}
        onAddSection={() =>
          addSectionMutation.mutate({
            type: "text",
            content: `Section ${(board.sections?.length ?? 0) + 1}`,
          })
        }
        onRemoveSection={(sectionId) => removeSectionMutation.mutate(sectionId)}
      />

      <main className="relative flex flex-1 min-h-0 overflow-hidden">
        <BoardCanvasStage
          strokes={strokes}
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
        >
          <BoardObjectsLayer
            objects={objects}
            canEdit={canEditCanvas}
            onDeleteObject={handleDeleteObject}
          />
        </BoardCanvasStage>
      </main>

      <BoardSideDrawer
        activeTab={activeDrawerTab}
        onClose={() => setActiveDrawerTab(null)}
        planContent={
          <BoardPlanDrawerContent
            plan={board.plan}
            canEdit={canManageBoard}
            isSaving={savePlanMutation.isPending}
            isCompleting={completePlanMutation.isPending}
            onSavePlan={(input) => savePlanMutation.mutate(input)}
            onCompletePlan={() => completePlanMutation.mutate()}
          />
        }
        classworkContent={
          canManageBoard ? (
            <TeacherClassworkView
              boardId={board.id}
              organizationId={resolvedOrgId || ""}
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
              isLocked={board.isLocked}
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
