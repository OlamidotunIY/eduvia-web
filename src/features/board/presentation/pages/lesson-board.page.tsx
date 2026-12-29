import { useQueryClient } from "@tanstack/react-query";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ArrowLeft, CheckCircle2, ChevronDown, X } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import {
  useClassroomDetailQuery,
  useClassroomStudentsQuery,
  useLessonQuery,
} from "@/features/classroom/application";
import {
  boardWsConnection,
  lessonWsConnection,
  useScopedWsConnection,
} from "@/shared/api";
import { lessonRoute } from "@/shared/constant/routes.constants";
import type {
  BoardCanvasStroke,
  BoardMode,
  BoardSurfaceStyle,
  CodeRunnerObject,
  GraphObject,
  LessonBoard,
  MediaObject,
  WhiteboardObject,
} from "@/shared/domain";
import { cn } from "@/shared/lib/utils";
import { useUserSettingsQuery } from "@/features/settings/application/use-user-settings";
import { sessionStore } from "@/shared/store";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/toast";
import {
  composeQuestionBoardStrokes,
  composeSolutionBoardPayload,
  findOpenPlacementInViewport,
  type BoardQuestionInput,
} from "../../application/engine/handwriting-stroke-writer";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  boardByLessonQueryKey,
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
  type BoardUiMode,
  type HistoryStack,
} from "../../application";
import { lessonBoardApi, lessonBoardRepository } from "../../infrastructure";
import { boardMathApi } from "../../infrastructure/rest/board-math.api";
import { BoardBottomActionBar } from "../components/board-bottom-action-bar";
import { BoardChatDrawerContent } from "../components/board-chat-drawer";
import { BoardModeSwitcher } from "../components/board-mode-switcher";
import { BoardPlanDrawerContent } from "../components/board-plan-panel";
import { BoardSideDrawer } from "../components/board-side-drawer";
import { BoardCanvasStage } from "../components/canvas/board-canvas-stage";
import { StudentBoardsGrid } from "../components/classwork/student-boards-grid";
import { StudentPaginatedBar } from "../components/classwork/student-paginated-bar";
import { TeacherClassworkView } from "../components/classwork/teacher-classwork-view";
import {
  isMobileOrTabletWebDevice,
  MobileBoardBlockedView,
} from "../components/mobile-board-blocked";
import { CodeStudioWorkspace } from "../components/code-studio/code-studio-workspace";
import { BoardVideoSidebar } from "../components/livekit/board-video-sidebar";
import { BoardParticipantsFloatingDock } from "../components/livekit/board-participants-panel";
import { BoardObjectsLayer } from "../components/objects/board-objects-layer";

const SAVE_DEBOUNCE_MS = 450;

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
  if (isMobileOrTabletWebDevice()) {
    return <MobileBoardBlockedView />;
  }
  return <LessonBoardContent />;
}

function LessonBoardContent() {
  const { lessonId = "" } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentUser = sessionStore((s) => s.currentUser);
  const userType = currentUser?.user?.userType;
  const currentUserId = currentUser?.user?.id ?? "";
  const orgId = currentUser?.activeOrganization?.id;

  const boardQuery = useBoardByLessonQuery(lessonId);
  const userSettingsQuery = useUserSettingsQuery();
  const board = boardQuery.data;
  const boardId = board?.id;

  const serverPermissions = (
    board as
      | (LessonBoard & {
          permissions?: {
            canManageBoard?: boolean;
            canWriteTeach?: boolean;
            isStudent?: boolean;
          };
        })
      | undefined
  )?.permissions;

  const canManageBoard =
    serverPermissions?.canManageBoard !== undefined
      ? Boolean(serverPermissions.canManageBoard)
      : userType !== "student" && userType !== "parent";

  const lessonQuery = useLessonQuery(orgId, lessonId);
  const classroomId = lessonQuery.data?.classroomId;
  const classroomQuery = useClassroomDetailQuery(orgId, classroomId);
  const studentsQuery = useClassroomStudentsQuery(orgId, classroomId);

  const activeStudents = useMemo(
    () =>
      (studentsQuery.data ?? []).filter((s) => s.status === "active"),
    [studentsQuery.data],
  );

  useScopedWsConnection(boardWsConnection, "/board", Boolean(boardId));
  useScopedWsConnection(lessonWsConnection, "/lesson", Boolean(lessonId));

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

  const surfaceStyle = boardSessionStore((s) => s.surfaceStyle);
  const surfaceView = boardSessionStore((s) => s.surfaceView);
  const saveStatus = boardSessionStore((s) => s.saveStatus);
  const activeDrawerTab = boardSessionStore((s) => s.activeDrawerTab);
  const initSession = boardSessionStore((s) => s.initSession);
  const setSurfaceStyle = boardSessionStore((s) => s.setSurfaceStyle);
  const setSurfaceView = boardSessionStore((s) => s.setSurfaceView);
  const writtenQuestions = boardSessionStore((s) => s.writtenQuestions);
  const recordWrittenQuestion = boardSessionStore((s) => s.recordWrittenQuestion);
  const dismissWrittenQuestion = boardSessionStore((s) => s.dismissWrittenQuestion);
  const [isWrittenMenuOpen, setIsWrittenMenuOpen] = useState(false);
  const setSaveStatus = boardSessionStore((s) => s.setSaveStatus);
  const setActiveDrawerTab = boardSessionStore((s) => s.setActiveDrawerTab);

  // Selected student board when expanded from the Classwork / Assignment student grid
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);
  const [studentPageIndex, setStudentPageIndex] = useState(0);
  const [isAttachQuestionOpen, setIsAttachQuestionOpen] = useState(false);
  const [isInsertGraphOpen, setIsInsertGraphOpen] = useState(false);
  const [graphEquationDraft, setGraphEquationDraft] = useState("y = x");
  const [isPlottingGraph, setIsPlottingGraph] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const liveKitDisconnectRef = useRef<(() => void) | null>(null);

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
  const pendingPersistRef = useRef<{
    boardId: string;
    strokes: BoardCanvasStroke[];
    objects: WhiteboardObject[];
    surfaceStyle: BoardSurfaceStyle;
  } | null>(null);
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
    const rawSurface = (board.canvasState?.surfaceStyle ??
      userSettingsQuery.data?.learningBoard?.defaultSurface) as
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
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      const pending = pendingPersistRef.current;
      if (pending) {
        pendingPersistRef.current = null;
        void lessonBoardApi.saveCanvasState(pending.boardId, {
          strokes: pending.strokes,
          objects: pending.objects,
          surfaceStyle: pending.surfaceStyle,
        });
      }
    };
  }, [boardId, setSurfaceStyle]);

  const flushPendingPersist = useCallback(async () => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const pending = pendingPersistRef.current;
    if (!pending) return;
    pendingPersistRef.current = null;
    try {
      await lessonBoardApi.saveCanvasState(pending.boardId, {
        strokes: pending.strokes,
        objects: pending.objects,
        surfaceStyle: pending.surfaceStyle,
      });
      setSaveStatus("saved");
    } catch {
      setSaveStatus("error");
    }
  }, [setSaveStatus]);

  const schedulePersist = useCallback(
    (
      nextStrokes: BoardCanvasStroke[],
      nextSurface: BoardSurfaceStyle,
      nextObjects?: WhiteboardObject[],
    ) => {
      if (!boardId) return;
      const objectsToSave = nextObjects ?? objectsRef.current;
      writeCachedBoardObjects(boardId, objectsToSave);

      // Keep React Query cache immediately in sync so leaving & re-joining never hydrates stale strokes
      if (lessonId) {
        queryClient.setQueryData<LessonBoard>(
          boardByLessonQueryKey(lessonId),
          (prev) =>
            prev
              ? {
                  ...prev,
                  canvasState: {
                    ...prev.canvasState,
                    strokes: nextStrokes,
                    objects: objectsToSave,
                    surfaceStyle: nextSurface,
                  },
                }
              : prev,
        );
      }

      pendingPersistRef.current = {
        boardId,
        strokes: nextStrokes,
        objects: objectsToSave,
        surfaceStyle: nextSurface,
      };

      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      setSaveStatus("saving");

      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null;
        void flushPendingPersist();
      }, SAVE_DEBOUNCE_MS);
    },
    [boardId, flushPendingPersist, lessonId, queryClient, setSaveStatus],
  );

  const activeUiMode: BoardUiMode = normalizeUiMode(board?.mode);
  const isShowingStudentGrid =
    canManageBoard &&
    (activeUiMode === "classwork" || activeUiMode === "assignment") &&
    expandedStudentId === null;

  const expandedStudent = useMemo(
    () =>
      expandedStudentId
        ? activeStudents.find((s) => s.studentId === expandedStudentId) ?? null
        : null,
    [activeStudents, expandedStudentId],
  );

  // Determine active stroke bucket:
  // - Teach mode: always "shared" (one unified board across all teachers & students)
  // - Classwork / Assignment: isolated per student and per question page
  const activeWorkspaceKey = useMemo(() => {
    if (activeUiMode === "teach") {
      return "shared";
    }
    const targetStudentId = !canManageBoard
      ? currentUserId || "student"
      : expandedStudentId;
    if (!targetStudentId) {
      return "shared";
    }
    return studentPageIndex > 0
      ? `${activeUiMode}:${targetStudentId}:page:${studentPageIndex}`
      : `${activeUiMode}:${targetStudentId}`;
  }, [activeUiMode, canManageBoard, currentUserId, expandedStudentId, studentPageIndex]);

  const visibleStrokes = useMemo(
    () =>
      allStrokes.filter((s) => getStrokeWorkspaceKey(s) === activeWorkspaceKey),
    [allStrokes, activeWorkspaceKey],
  );

  const visibleObjects = useMemo(
    () =>
      objects.filter((obj) => {
        const objWorkspace =
          (obj as WhiteboardObject & { workspaceKey?: string }).workspaceKey ??
          "shared";
        return objWorkspace === activeWorkspaceKey;
      }),
    [activeWorkspaceKey, objects],
  );

  // Record lesson attendance silently on board entry (backend only marks attendance inside scheduled window)
  useEffect(() => {
    if (!boardId) return;
    void lessonBoardApi.recordAttendanceJoin(boardId).catch(() => {});
  }, [boardId]);

  // Teacher's board is NEVER locked. Students are locked in Teach mode, unlocked in Classwork & Assignment.
  const canEditCanvas = Boolean(
    board &&
      (canManageBoard
        ? true
        : activeUiMode === "classwork" || activeUiMode === "assignment"),
  );

  const handleModeChange = (nextMode: BoardUiMode) => {
    setExpandedStudentId(null);
    setStudentPageIndex(0);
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
    setActiveDrawerTab(null);
  };

  const handleWriteQuestionToBoard = useCallback(
    (question: BoardQuestionInput, questionNumber?: number) => {
      if (!boardId) return;
      const currentViewport = boardSessionStore.getState().viewport;
      const canvasEl = document.querySelector("canvas");
      const canvasSize = {
        width: canvasEl?.clientWidth || window.innerWidth,
        height: canvasEl?.clientHeight || window.innerHeight - 64,
      };
      const estimatedHeight = question.boardPayload?.diagram ? 380 : 200;
      const placement = findOpenPlacementInViewport(
        visibleStrokes,
        visibleObjects,
        currentViewport,
        canvasSize,
        estimatedHeight,
      );
      if (placement.suggestedPanY !== undefined) {
        boardSessionStore
          .getState()
          .setViewport({ panY: placement.suggestedPanY }, { force: true });
      }
      const { strokes } = composeQuestionBoardStrokes(question, {
        originX: placement.originX,
        anchorY: placement.originY,
        maxWidth: placement.maxWidth,
        surfaceStyle,
        questionNumber,
      });
      if (strokes.length === 0) return;
      handleStrokesReplaced([...visibleStrokes, ...strokes]);
      recordWrittenQuestion(question);
      setIsAttachQuestionOpen(false);
      toast.add({
        title: question.boardPayload?.diagram
          ? "Question & right-angled triangle written to board"
          : "Question written to board",
        type: "success",
      });
    },
    [
      boardId,
      handleStrokesReplaced,
      recordWrittenQuestion,
      setIsAttachQuestionOpen,
      surfaceStyle,
      visibleObjects,
      visibleStrokes,
    ],
  );

  const handleWriteSolutionToBoard = useCallback(
    (question: BoardQuestionInput) => {
      if (!boardId) return;
      const currentViewport = boardSessionStore.getState().viewport;
      const canvasEl = document.querySelector("canvas");
      const canvasSize = {
        width: canvasEl?.clientWidth || window.innerWidth,
        height: canvasEl?.clientHeight || window.innerHeight - 64,
      };
      const estimatedHeight = 320;
      const placement = findOpenPlacementInViewport(
        visibleStrokes,
        visibleObjects,
        currentViewport,
        canvasSize,
        estimatedHeight,
      );
      if (placement.suggestedPanY !== undefined) {
        boardSessionStore
          .getState()
          .setViewport({ panY: placement.suggestedPanY }, { force: true });
      }
      const { strokes, graphObject } = composeSolutionBoardPayload(question, {
        originX: placement.originX,
        anchorY: placement.originY,
        maxWidth: placement.maxWidth,
        surfaceStyle,
      });
      if (strokes.length === 0 && !graphObject) {
        toast.add({
          title: "This question does not have a worked solution yet.",
          type: "error",
        });
        return;
      }
      if (strokes.length > 0) {
        handleStrokesReplaced([...visibleStrokes, ...strokes]);
      }
      if (graphObject) {
        handleUpsertBoardObject(graphObject);
      }
      setIsAttachQuestionOpen(false);
      toast.add({
        title: graphObject
          ? "Step-by-step solution & graph written to board"
          : "Step-by-step solution written to board",
        type: "success",
      });
    },
    [
      boardId,
      handleStrokesReplaced,
      handleUpsertBoardObject,
      setIsAttachQuestionOpen,
      surfaceStyle,
      visibleObjects,
      visibleStrokes,
    ],
  );

  const handleAttachMediaFile = useCallback(
    async (file: File, kind: "image" | "pdf") => {
      if (!boardId) return;
      setIsUploadingMedia(true);
      try {
        let url: string;
        try {
          url = await lessonBoardRepository.uploadFile(boardId, file);
        } catch {
          // Local data-URL fallback when cloud storage isn't configured in dev
          url = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result ?? ""));
            reader.onerror = () => reject(new Error("Failed to read file"));
            reader.readAsDataURL(file);
          });
        }
        const mediaObj = {
          id: crypto.randomUUID(),
          type: "media",
          mediaKind: kind,
          url,
          filename: file.name,
          workspaceKey: activeWorkspaceKey,
          position: { x: 160 + objectsRef.current.length * 24, y: 120 },
          dimensions:
            kind === "pdf"
              ? { width: 520, height: 420 }
              : { width: 420, height: 320 },
          createdAt: new Date().toISOString(),
        } as MediaObject & { workspaceKey?: string };
        handleUpsertBoardObject(mediaObj);
      } finally {
        setIsUploadingMedia(false);
      }
    },
    [activeWorkspaceKey, boardId, handleUpsertBoardObject],
  );

  const handleInsertCodeBlock = useCallback(() => {
    if (!boardId) return;
    const codeObj: CodeRunnerObject = {
      id: crypto.randomUUID(),
      type: "code_runner",
      language: "python",
      code: "",
      workspaceKey: activeWorkspaceKey,
      position: { x: 140 + objectsRef.current.length * 20, y: 100 },
      dimensions: { width: 540, height: 210 },
      createdAt: new Date().toISOString(),
    };
    handleUpsertBoardObject(codeObj);
    if (surfaceView === "code") {
      setSurfaceView("board");
    }
  }, [activeWorkspaceKey, boardId, handleUpsertBoardObject, setSurfaceView, surfaceView]);

  const handleInsertGraphSubmit = useCallback(async () => {
    if (!boardId || isPlottingGraph) return;
    const rawExpr = graphEquationDraft.trim() || "y = x";
    setIsPlottingGraph(true);
    try {
      let normalized = rawExpr;
      let viewport = { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };
      let keyPoints: GraphObject["keyPoints"];

      try {
        const analysis = await boardMathApi.analyzeGraph({ expression: rawExpr });
        normalized = analysis.normalizedExpression || rawExpr;
        viewport = {
          xMin: analysis.viewport.xMin ?? analysis.viewport.x_min ?? -10,
          xMax: analysis.viewport.xMax ?? analysis.viewport.x_max ?? 10,
          yMin: analysis.viewport.yMin ?? analysis.viewport.y_min ?? -10,
          yMax: analysis.viewport.yMax ?? analysis.viewport.y_max ?? 10,
        };
        keyPoints = {
          xIntercepts: analysis.xIntercepts,
          yIntercept: analysis.yIntercept,
          vertices: analysis.vertices,
        };
      } catch {
        // Offline / fallback plotting when backend math analysis isn't needed or available
      }

      const graphObj: GraphObject = {
        id: crypto.randomUUID(),
        type: "graph",
        equations: [normalized],
        viewport,
        keyPoints,
        showGrid: true,
        position: { x: 140, y: 100 },
        dimensions: { width: 620, height: 460 },
        createdAt: new Date().toISOString(),
      };
      handleUpsertBoardObject(graphObj);
      if (surfaceView === "code") {
        setSurfaceView("board");
      }
      setIsInsertGraphOpen(false);
    } finally {
      setIsPlottingGraph(false);
    }
  }, [
    boardId,
    graphEquationDraft,
    handleUpsertBoardObject,
    isPlottingGraph,
    setSurfaceView,
    surfaceView,
  ]);

  const handleLeaveSession = useCallback(() => {
    void flushPendingPersist();
    liveKitDisconnectRef.current?.();
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
    }
    navigate(lessonRoute(lessonId));
  }, [flushPendingPersist, lessonId, navigate]);

  const registerLiveKitDisconnect = useCallback((fn: () => void) => {
    liveKitDisconnectRef.current = fn;
  }, []);

  const currentUserDisplayName =
    [currentUser?.user?.firstName, currentUser?.user?.lastName]
      .filter(Boolean)
      .join(" ")
      .trim() ||
    currentUser?.user?.email ||
    "Participant";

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

  return (
    <div
      ref={boardRootRef}
      className={cn(
        "relative flex flex-col overflow-hidden bg-background",
        isFullscreen
          ? "fixed inset-0 z-40 h-screen w-screen"
          : "h-full min-h-0 w-full min-w-0 flex-1",
      )}
    >
      {/* Full-Bleed Live Classroom Stage (No Top Header) + Right-Side LiveKit Video Sidebar */}
      <main className="relative flex flex-1 min-h-0 min-w-0 w-full overflow-hidden">
        <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
          {isShowingStudentGrid ? (
            <StudentBoardsGrid
              mode={activeUiMode as "classwork" | "assignment"}
              students={activeStudents}
              allStrokes={allStrokes}
              allObjects={objects}
              surfaceStyle={surfaceStyle}
              onSelectStudent={(studentId) => setExpandedStudentId(studentId)}
            />
          ) : (
            <>
              {canManageBoard &&
              (activeUiMode === "classwork" || activeUiMode === "assignment") &&
              expandedStudentId ? (
                <div className="pointer-events-auto absolute top-4 left-4 z-20 flex items-center gap-2 rounded-full border border-border/80 bg-background/94 px-2 py-1 shadow-lg backdrop-blur-md">
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setExpandedStudentId(null)}
                    className="h-7 gap-1.5 rounded-full px-2.5 text-xs"
                  >
                    <ArrowLeft className="size-3.5" />
                    <span>All boards</span>
                  </Button>
                  <div className="h-4 w-px bg-border/70" />
                  <div className="flex items-center gap-2 pr-1.5">
                    <Avatar size="sm">
                      <AvatarImage
                        src={expandedStudent?.learner?.image ?? undefined}
                        alt={expandedStudent?.getDisplayName() ?? "Student"}
                      />
                      <AvatarFallback>
                        {(expandedStudent?.getDisplayName() ?? "S")
                          .slice(0, 2)
                          .toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="max-w-36 truncate text-xs font-medium text-foreground">
                      {expandedStudent?.getDisplayName() ?? "Student Board"}
                    </span>
                    <Badge variant="secondary" className="text-[10px] capitalize">
                      {activeUiMode}
                    </Badge>
                  </div>
                </div>
              ) : null}

              {surfaceView === "board" || surfaceView === "split" ? (
                <div
                  className={cn(
                    "relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden",
                    surfaceView === "split" && "border-r border-border/70",
                  )}
                >
                  {(activeUiMode === "classwork" ||
                    activeUiMode === "assignment") &&
                  !isShowingStudentGrid ? (
                    <StudentPaginatedBar
                      mode={activeUiMode}
                      questions={board?.questions ?? []}
                      pageIndex={studentPageIndex}
                      onPageChange={setStudentPageIndex}
                      canUploadAnswer={canEditCanvas}
                      isUploadingAnswer={isUploadingMedia}
                      onUploadAnswerFile={(file) =>
                        void handleAttachMediaFile(
                          file,
                          file.type === "application/pdf" ||
                            file.name.toLowerCase().endsWith(".pdf")
                            ? "pdf"
                            : "image",
                        )
                      }
                    />
                  ) : null}

                  <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
                  <BoardCanvasStage
                    strokes={visibleStrokes}
                    surfaceStyle={surfaceStyle}
                    canEdit={canEditCanvas}
                    hideControls={!canManageBoard && activeUiMode === "teach"}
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
                      objects={visibleObjects}
                      canEdit={canEditCanvas}
                      surfaceStyle={surfaceStyle}
                      onUpdateObject={handleUpsertBoardObject}
                      onDeleteObject={handleDeleteObject}
                    />
                  </BoardCanvasStage>
                  </div>

                  {/* 1-Click Write Solution HUD for questions written on this board */}
                  {canManageBoard && writtenQuestions.length > 0 ? (
                    <div className="pointer-events-auto absolute top-3 right-3 z-30 flex flex-col items-end gap-1.5">
                      {(() => {
                        const latest = writtenQuestions[0];
                        const hasSolution = Boolean(
                          latest.boardPayload?.solutionSteps?.length ||
                            latest.markScheme,
                        );
                        return (
                          <div className="flex items-center gap-1.5 rounded-full border border-border/80 bg-card/95 px-3 py-1.5 shadow-lg backdrop-blur-md">
                            <span className="max-w-[210px] truncate text-xs font-medium text-foreground">
                              {latest.stem}
                            </span>
                            {hasSolution ? (
                              <Button
                                type="button"
                                size="xs"
                                variant="default"
                                className="h-6 gap-1 rounded-full px-2.5 text-[11px]"
                                onClick={() =>
                                  handleWriteSolutionToBoard(latest)
                                }
                              >
                                <CheckCircle2 className="size-3" />
                                Write Solution
                              </Button>
                            ) : null}
                            {writtenQuestions.length > 1 ? (
                              <Button
                                type="button"
                                size="icon-xs"
                                variant="ghost"
                                className="size-6 rounded-full"
                                title="All questions written on this board"
                                onClick={() =>
                                  setIsWrittenMenuOpen((prev) => !prev)
                                }
                              >
                                <ChevronDown className="size-3.5" />
                              </Button>
                            ) : null}
                            <Button
                              type="button"
                              size="icon-xs"
                              variant="ghost"
                              className="size-6 rounded-full text-muted-foreground hover:text-foreground"
                              title="Dismiss"
                              onClick={() => dismissWrittenQuestion(latest.id)}
                            >
                              <X className="size-3" />
                            </Button>
                          </div>
                        );
                      })()}

                      {isWrittenMenuOpen && writtenQuestions.length > 1 ? (
                        <div className="w-80 max-h-64 overflow-y-auto rounded-xl border border-border bg-card/95 p-2 shadow-xl backdrop-blur-md space-y-1.5">
                          <div className="px-2 py-1 text-[11px] font-semibold text-muted-foreground">
                            Questions on this board ({writtenQuestions.length})
                          </div>
                          {writtenQuestions.map((wq) => {
                            const hasSol = Boolean(
                              wq.boardPayload?.solutionSteps?.length ||
                                wq.markScheme,
                            );
                            return (
                              <div
                                key={wq.id}
                                className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/80 p-2"
                              >
                                <p className="line-clamp-2 text-xs text-foreground">
                                  {wq.stem}
                                </p>
                                <div className="flex shrink-0 items-center gap-1">
                                  {hasSol ? (
                                    <Button
                                      type="button"
                                      size="xs"
                                      variant="secondary"
                                      className="h-6 px-2 text-[11px]"
                                      onClick={() => {
                                        handleWriteSolutionToBoard(wq);
                                        setIsWrittenMenuOpen(false);
                                      }}
                                    >
                                      Solution
                                    </Button>
                                  ) : null}
                                  <Button
                                    type="button"
                                    size="icon-xs"
                                    variant="ghost"
                                    className="size-6 text-muted-foreground"
                                    onClick={() =>
                                      dismissWrittenQuestion(wq.id)
                                    }
                                  >
                                    <X className="size-3" />
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {surfaceView === "code" || surfaceView === "split" ? (
                <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
                  {boardId ? (
                    <CodeStudioWorkspace
                      boardId={boardId}
                      workspaceKey={activeWorkspaceKey}
                      canEdit={canEditCanvas}
                    />
                  ) : null}
                </div>
              ) : null}
            </>
          )}

          {/* Floating Top-Right Participants Pill + Borderless Animated Dropdown */}
          <BoardParticipantsFloatingDock
            surfaceStyle={surfaceStyle}
            canManageBoard={canManageBoard}
          />

          {/* Bottom Dock: Left = 3-Mode Tabs, Right = Primary Classroom Action Bar (hidden for students in Teach mode) */}
          <div className="pointer-events-none absolute right-4 bottom-4 left-4 z-20 flex items-end justify-between gap-3">
            <BoardModeSwitcher
              mode={activeUiMode}
              canManageBoard={canManageBoard}
              onModeChange={handleModeChange}
            />

            {!(!canManageBoard && activeUiMode === "teach") ? (
            <div className="flex flex-1 justify-end">
              <BoardBottomActionBar
                canManageBoard={canManageBoard}
                canEdit={canEditCanvas && !isShowingStudentGrid}
                isConnected={isBoardWsConnected}
                saveStatus={saveStatus}
                surfaceStyle={surfaceStyle}
                surfaceView={surfaceView}
                activeDrawerTab={activeDrawerTab}
                isFullscreen={isFullscreen}
                questionCount={board.questions?.length ?? 0}
                isUploadingMedia={isUploadingMedia}
                onOpenAttachQuestion={() => setIsAttachQuestionOpen(true)}
                onSelectDrawerTab={setActiveDrawerTab}
                onAttachMediaFile={handleAttachMediaFile}
                onInsertCodeBlock={handleInsertCodeBlock}
                onInsertGraph={() => {
                  setGraphEquationDraft("y = x");
                  setIsInsertGraphOpen(true);
                }}
                onChangeSurfaceView={setSurfaceView}
                onSurfaceStyleChange={handleSurfaceStyleChange}
                onToggleFullscreen={handleToggleFullscreen}
                onLeaveSession={handleLeaveSession}
              />
            </div>
            ) : null}
          </div>
        </div>

        {/* Headless LiveKit connection (state is surfaced in the bottom toolbar + overlay) */}
        {boardId ? (
          <BoardVideoSidebar
            boardId={boardId}
            displayName={currentUserDisplayName}
            canManageBoard={canManageBoard}
            onRegisterDisconnect={registerLiveKitDisconnect}
          />
        ) : null}
      </main>

      {/* Question Bank & Board Writing Modal */}
      <Dialog
        open={isAttachQuestionOpen}
        onOpenChange={setIsAttachQuestionOpen}
      >
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Question Bank</DialogTitle>
            <DialogDescription>
              Pick any question to write directly onto the active viewport with
              its diagram or step-by-step solution.
            </DialogDescription>
          </DialogHeader>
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
            onWriteQuestionToBoard={handleWriteQuestionToBoard}
            onWriteSolutionToBoard={handleWriteSolutionToBoard}
          />
        </DialogContent>
      </Dialog>

      {/* Insert / Plot Interactive Graph Modal */}
      <Dialog open={isInsertGraphOpen} onOpenChange={setIsInsertGraphOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Insert Interactive Graph</DialogTitle>
            <DialogDescription>
              Enter an equation in terms of x to plot on the board&apos;s interactive graph.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleInsertGraphSubmit();
            }}
            className="space-y-3"
          >
            <Input
              value={graphEquationDraft}
              onChange={(e) => setGraphEquationDraft(e.target.value)}
              placeholder="e.g. y = 2x - 4 or x^2 - 4"
              className="font-mono"
              autoFocus
            />
            <div className="flex flex-wrap gap-1.5">
              {["y = 2x - 4", "y = x^2 - 4", "y = sin(x)"].map((preset) => (
                <Button
                  key={preset}
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => setGraphEquationDraft(preset)}
                  className="font-mono text-[11px]"
                >
                  {preset}
                </Button>
              ))}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsInsertGraphOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPlottingGraph}>
                {isPlottingGraph ? "Plotting…" : "Plot on Board"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Slide-Over Drawer: Editable Lesson Guide OR Classroom Chat */}
      <BoardSideDrawer
        activeTab={activeDrawerTab}
        onClose={() => setActiveDrawerTab(null)}
        guideContent={
          <BoardPlanDrawerContent
            organizationId={orgId}
            classroomId={classroomId}
            subjectName={null}
            plan={board.plan}
            attachedQuestions={board.questions ?? []}
            canEdit={canManageBoard}
            isSaving={savePlanMutation.isPending}
            isCompleting={completePlanMutation.isPending}
            variant="drawer"
            onSavePlan={(input) => savePlanMutation.mutate(input)}
            onCompletePlan={() => completePlanMutation.mutate()}
            onPinToTeachBoard={handlePinExampleToTeachBoard}
            onOpenQuestionPicker={() => {
              setActiveDrawerTab(null);
              setIsAttachQuestionOpen(true);
            }}
          />
        }
        chatContent={
          <BoardChatDrawerContent
            orgId={orgId || lessonQuery.data?.orgId}
            classroomId={classroomId}
            classroomName={classroomQuery.data?.name}
            onCloseDrawer={() => setActiveDrawerTab(null)}
          />
        }
      />
    </div>
  );
}
