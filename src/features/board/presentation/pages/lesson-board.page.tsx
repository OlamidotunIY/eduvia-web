import { useCallback, useEffect, useRef, useState } from "react";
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
  BoardHistoryManager,
  boardSessionStore,
  emitBoardCanvasReplace,
  emitBoardClear,
  emitBoardObjectDelete,
  emitBoardObjectUpsert,
  emitBoardStroke,
  emitBoardSurfaceStyle,
  joinBoardRoom,
  joinLessonRoom,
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
} from "../../application";
import { lessonBoardRepository } from "../../infrastructure";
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
  const canManageBoard = userType !== "student" && userType !== "parent";

  const lessonQuery = useLessonQuery(lessonId);
  const boardQuery = useBoardByLessonQuery(lessonId);
  const board = boardQuery.data;
  const boardId = board?.id;

  const isBoardWsConnected = useScopedWsConnection(
    boardWsConnection,
    Boolean(boardId),
  );
  useScopedWsConnection(lessonWsConnection, Boolean(lessonId));

  const switchModeMutation = useSwitchBoardModeMutation(lessonId);
  const toggleLockMutation = useToggleBoardLockMutation(lessonId);
  const savePlanMutation = useSaveBoardPlanMutation(lessonId);
  const completePlanMutation = useCompleteBoardPlanMutation(lessonId);
  const addSectionMutation = useAddBoardSectionMutation(lessonId);
  const removeSectionMutation = useRemoveBoardSectionMutation(lessonId);
  const attachQuestionMutation = useAttachBoardQuestionMutation(lessonId);
  const removeQuestionMutation = useRemoveBoardQuestionMutation(lessonId);
  const uploadMaterialMutation = useUploadBoardMaterialMutation(lessonId);

  const surfaceStyle = boardSessionStore((s) => s.surfaceStyle);
  const saveStatus = boardSessionStore((s) => s.saveStatus);
  const activeDrawerTab = boardSessionStore((s) => s.activeDrawerTab);
  const initSession = boardSessionStore((s) => s.initSession);
  const setSurfaceStyle = boardSessionStore((s) => s.setSurfaceStyle);
  const setSaveStatus = boardSessionStore((s) => s.setSaveStatus);
  const setActiveDrawerTab = boardSessionStore((s) => s.setActiveDrawerTab);

  const [strokes, setStrokes] = useState<BoardCanvasStroke[]>([]);
  const [objects, setObjects] = useState<WhiteboardObject[]>([]);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const historyRef = useRef<BoardHistoryManager<BoardCanvasStroke[]>>(
    new BoardHistoryManager([]),
  );
  const [historyMeta, setHistoryMeta] = useState({
    canUndo: false,
    canRedo: false,
  });
  const syncHistoryMeta = useCallback(() => {
    setHistoryMeta({
      canUndo: historyRef.current.canUndo,
      canRedo: historyRef.current.canRedo,
    });
  }, []);
  const saveTimerRef = useRef<number | null>(null);
  const hydratedBoardIdRef = useRef<string | null>(null);

  // Hydrate board session once per boardId
  useEffect(() => {
    if (!board || hydratedBoardIdRef.current === board.id) return;
    hydratedBoardIdRef.current = board.id;

    const initialStrokes = board.canvasState?.strokes ?? [];
    const initialObjects = board.canvasState?.objects ?? [];
    const initialSurface =
      (board.canvasState?.surfaceStyle as BoardSurfaceStyle | undefined) ??
      "blank";

    initSession(board.id, initialSurface);
    historyRef.current.reset(initialStrokes);
    queueMicrotask(() => {
      setStrokes(initialStrokes);
      setObjects(initialObjects);
      syncHistoryMeta();
    });
  }, [board, initSession, syncHistoryMeta]);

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
        setStrokes((prev) =>
          prev.some((s) => s.id === stroke.id) ? prev : [...prev, stroke],
        );
      },
      onRemoteCanvasReplace: (nextStrokes) => {
        historyRef.current.reset(nextStrokes);
        setStrokes(nextStrokes);
        syncHistoryMeta();
      },
      onRemoteClear: () => {
        historyRef.current.reset([]);
        setStrokes([]);
        syncHistoryMeta();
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
  }, [boardId, setSurfaceStyle, syncHistoryMeta]);

  const schedulePersist = useCallback(
    (
      nextStrokes: BoardCanvasStroke[],
      nextObjects: WhiteboardObject[],
      nextSurface: BoardSurfaceStyle,
    ) => {
      if (!boardId) return;
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      setSaveStatus("saving");

      saveTimerRef.current = window.setTimeout(async () => {
        try {
          await lessonBoardRepository.saveCanvasState(boardId, {
            strokes: nextStrokes,
            objects: nextObjects,
            surfaceStyle: nextSurface,
            version: 2,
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
      historyRef.current.push(next);
      setStrokes(next);
      syncHistoryMeta();
      emitBoardStroke(boardId, stroke);
      schedulePersist(next, objects, surfaceStyle);
    },
    [boardId, objects, schedulePersist, strokes, surfaceStyle, syncHistoryMeta],
  );

  const handleStrokesReplaced = useCallback(
    (next: BoardCanvasStroke[]) => {
      if (!boardId) return;
      historyRef.current.push(next);
      setStrokes(next);
      syncHistoryMeta();
      emitBoardCanvasReplace(boardId, next);
      schedulePersist(next, objects, surfaceStyle);
    },
    [boardId, objects, schedulePersist, surfaceStyle, syncHistoryMeta],
  );

  const handleUndo = useCallback(() => {
    if (!boardId || !historyRef.current.canUndo) return;
    const prev = historyRef.current.undo();
    if (!prev) return;
    setStrokes(prev);
    syncHistoryMeta();
    emitBoardCanvasReplace(boardId, prev);
    schedulePersist(prev, objects, surfaceStyle);
  }, [boardId, objects, schedulePersist, surfaceStyle, syncHistoryMeta]);

  const handleRedo = useCallback(() => {
    if (!boardId || !historyRef.current.canRedo) return;
    const next = historyRef.current.redo();
    if (!next) return;
    setStrokes(next);
    syncHistoryMeta();
    emitBoardCanvasReplace(boardId, next);
    schedulePersist(next, objects, surfaceStyle);
  }, [boardId, objects, schedulePersist, surfaceStyle, syncHistoryMeta]);

  const handleClearCanvas = useCallback(() => {
    if (!boardId) return;
    historyRef.current.push([]);
    setStrokes([]);
    syncHistoryMeta();
    emitBoardClear(boardId);
    schedulePersist([], objects, surfaceStyle);
  }, [boardId, objects, schedulePersist, surfaceStyle, syncHistoryMeta]);

  const handleSurfaceStyleChange = useCallback(
    (style: BoardSurfaceStyle) => {
      setSurfaceStyle(style);
      if (boardId) {
        emitBoardSurfaceStyle(boardId, style);
        schedulePersist(strokes, objects, style);
      }
    },
    [boardId, objects, schedulePersist, setSurfaceStyle, strokes],
  );

  const handleAddStickyNote = (text: string) => {
    if (!boardId) return;
    const obj: WhiteboardObject = {
      id: crypto.randomUUID(),
      type: "sticky",
      x: 120 + objects.length * 24,
      y: 120 + objects.length * 24,
      width: 220,
      height: 140,
      text,
      color: "#fef08a",
    } as WhiteboardObject;
    const nextObjects = [...objects, obj];
    setObjects(nextObjects);
    emitBoardObjectUpsert(boardId, obj);
    schedulePersist(strokes, nextObjects, surfaceStyle);
  };

  const handleDeleteObject = (objectId: string) => {
    if (!boardId) return;
    const nextObjects = objects.filter((o) => o.id !== objectId);
    setObjects(nextObjects);
    emitBoardObjectDelete(boardId, objectId);
    schedulePersist(strokes, nextObjects, surfaceStyle);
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

  const lessonTitle =
    lessonQuery.data?.title ||
    lessonQuery.data?.topic ||
    `Lesson Board`;

  const { canUndo, canRedo } = historyMeta;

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
        onModeChange={(mode) =>
          switchModeMutation.mutate({ boardId: board.id, mode })
        }
        onToggleLock={() =>
          toggleLockMutation.mutate({
            boardId: board.id,
            locked: !board.isLocked,
          })
        }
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
            boardId: board.id,
            type: "note",
            title: `Section ${(board.sections?.length ?? 0) + 1}`,
            content: "",
          })
        }
        onRemoveSection={(sectionId) =>
          removeSectionMutation.mutate({ boardId: board.id, sectionId })
        }
      />

      <main className="relative flex flex-1 min-h-0 overflow-hidden">
        <BoardCanvasStage
          strokes={strokes}
          surfaceStyle={surfaceStyle}
          canEdit={canEditCanvas}
          canUndo={canUndo}
          canRedo={canRedo}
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
            onSavePlan={(input) =>
              savePlanMutation.mutate({ boardId: board.id, ...input })
            }
            onCompletePlan={() => completePlanMutation.mutate(board.id)}
          />
        }
        classworkContent={
          canManageBoard ? (
            <TeacherClassworkView
              boardId={board.id}
              organizationId={
                board.orgId || currentUser?.activeOrganization?.id || ""
              }
              questions={board.questions ?? []}
              isAttaching={attachQuestionMutation.isPending}
              onAttachQuestion={async (input) => {
                await attachQuestionMutation.mutateAsync({
                  boardId: board.id,
                  ...input,
                });
              }}
              onRemoveQuestion={(boardQuestionId) =>
                removeQuestionMutation.mutate({
                  boardId: board.id,
                  boardQuestionId,
                })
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
              await uploadMaterialMutation.mutateAsync({
                boardId: board.id,
                file,
              });
            }}
            onAddStickyNote={handleAddStickyNote}
          />
        }
      />
    </div>
  );
}
