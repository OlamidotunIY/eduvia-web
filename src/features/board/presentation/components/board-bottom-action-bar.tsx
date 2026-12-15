import {
  BookOpenText,
  Check,
  CloudOff,
  Code2,
  Columns2,
  FileQuestion,
  FileText,
  ImagePlus,
  LineChart,
  Loader2,
  Lock,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  Minus,
  PenLine,
  PhoneOff,
  Plus,
  RotateCcw,
  Settings,
  TerminalSquare,
  Unlock,
  Video,
  VideoOff,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { BoardSurfaceStyle } from "@/shared/domain";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import {
  boardSessionStore,
  type BoardDrawerTab,
  type BoardSaveStatus,
  type BoardSurfaceView,
} from "../../application/store/board-session.store";
import {
  boardLiveStore,
} from "../../application/store/board-live.store";

const SURFACE_OPTIONS: Array<{ value: BoardSurfaceStyle; label: string }> = [
  { value: "whiteboard", label: "Whiteboard" },
  { value: "blackboard", label: "Blackboard" },
  { value: "notebook", label: "Notebook" },
  { value: "grid", label: "Grid" },
];

const VIEW_OPTIONS: Array<{
  value: BoardSurfaceView;
  label: string;
  icon: typeof PenLine;
}> = [
  { value: "board", label: "Board Only", icon: PenLine },
  { value: "code", label: "Code Studio", icon: TerminalSquare },
  { value: "split", label: "Split Screen", icon: Columns2 },
];

interface BoardBottomActionBarProps {
  canManageBoard: boolean;
  canEdit: boolean;
  isConnected: boolean;
  saveStatus: BoardSaveStatus;
  surfaceStyle: BoardSurfaceStyle;
  surfaceView: BoardSurfaceView;
  activeDrawerTab: BoardDrawerTab;
  isFullscreen: boolean;
  questionCount: number;
  isUploadingMedia: boolean;
  onOpenAttachQuestion: () => void;
  onSelectDrawerTab: (tab: BoardDrawerTab) => void;
  onAttachMediaFile: (file: File, kind: "image" | "pdf") => Promise<void>;
  onInsertCodeBlock: () => void;
  onInsertGraph: () => void;
  onChangeSurfaceView: (view: BoardSurfaceView) => void;
  onSurfaceStyleChange: (style: BoardSurfaceStyle) => void;
  onToggleFullscreen: () => void;
  onLeaveSession: () => void;
}

type BottomPopover = "insert" | "surface" | "settings" | null;

export function BoardBottomActionBar({
  canManageBoard,
  canEdit,
  isConnected,
  saveStatus,
  surfaceStyle,
  surfaceView,
  activeDrawerTab,
  isFullscreen,
  questionCount,
  isUploadingMedia,
  onOpenAttachQuestion,
  onSelectDrawerTab,
  onAttachMediaFile,
  onInsertCodeBlock,
  onInsertGraph,
  onChangeSurfaceView,
  onSurfaceStyleChange,
  onToggleFullscreen,
  onLeaveSession,
}: BoardBottomActionBarProps) {
  const [openPopover, setOpenPopover] = useState<BottomPopover>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  const viewport = boardSessionStore((s) => s.viewport);
  const setViewport = boardSessionStore((s) => s.setViewport);
  const resetViewport = boardSessionStore((s) => s.resetViewport);
  const isViewportLocked = boardSessionStore((s) => s.isViewportLocked);
  const toggleViewportLocked = boardSessionStore((s) => s.toggleViewportLocked);
  const localMicOn = boardLiveStore((s) => s.localMicOn);
  const localCamOn = boardLiveStore((s) => s.localCamOn);
  const liveConnState = boardLiveStore((s) => s.connState);
  const liveActions = boardLiveStore((s) => s.actions);

  useEffect(() => {
    if (!openPopover) return;
    const onOutside = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenPopover(null);
    };
    document.addEventListener("pointerdown", onOutside, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onOutside, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [openPopover]);

  const toggleDrawer = (tab: Exclude<BoardDrawerTab, null>) => {
    setOpenPopover(null);
    onSelectDrawerTab(activeDrawerTab === tab ? null : tab);
  };

  const handleFilePicked = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: "image" | "pdf",
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setOpenPopover(null);
    await onAttachMediaFile(file, kind);
  };

  const zoomPercent = Math.round(viewport.zoom * 100);
  const ActiveViewIcon =
    VIEW_OPTIONS.find((v) => v.value === surfaceView)?.icon ?? PenLine;

  return (
    <div
      ref={rootRef}
      className="pointer-events-auto relative flex flex-col items-center"
    >
      {/* Hidden File Inputs for Image & PDF Attachment */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleFilePicked(e, "image")}
      />
      <input
        ref={pdfInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => void handleFilePicked(e, "pdf")}
      />

      {/* Main Compact Bottom-Center Action Dock */}
      <div className="flex items-center gap-1 rounded-2xl border border-border/75 bg-background/94 px-2 py-1.5 shadow-xl backdrop-blur-md">
        {/* Single Insert (+) menu anchored at the start of the toolbar */}
        {canManageBoard || canEdit ? (
          <div className="relative flex items-center">
            {openPopover === "insert" ? (
              <div className="absolute left-0 bottom-full z-30 mb-2.5 w-60 space-y-0.5 rounded-xl border border-border/80 bg-popover/98 p-1.5 shadow-xl backdrop-blur-md">
                {canManageBoard ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => {
                      setOpenPopover(null);
                      onOpenAttachQuestion();
                    }}
                    className="h-9 w-full justify-start gap-2.5 rounded-lg px-2.5 text-xs font-medium"
                  >
                    <FileQuestion className="size-4 text-primary" />
                    <span className="flex-1 text-left">Question bank</span>
                    {questionCount > 0 ? (
                      <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-semibold text-primary-foreground">
                        {questionCount}
                      </span>
                    ) : null}
                  </Button>
                ) : null}
                {canEdit ? (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      disabled={isUploadingMedia}
                      onClick={() => imageInputRef.current?.click()}
                      className="h-9 w-full justify-start gap-2.5 rounded-lg px-2.5 text-xs font-medium"
                    >
                      {isUploadingMedia ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <ImagePlus className="size-4 text-sky-500" />
                      )}
                      <span>Image</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      disabled={isUploadingMedia}
                      onClick={() => pdfInputRef.current?.click()}
                      className="h-9 w-full justify-start gap-2.5 rounded-lg px-2.5 text-xs font-medium"
                    >
                      <FileText className="size-4 text-amber-500" />
                      <span>PDF document</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => {
                        setOpenPopover(null);
                        onInsertCodeBlock();
                      }}
                      className="h-9 w-full justify-start gap-2.5 rounded-lg px-2.5 text-xs font-medium"
                    >
                      <Code2 className="size-4 text-violet-500" />
                      <span>Code block</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => {
                        setOpenPopover(null);
                        onInsertGraph();
                      }}
                      className="h-9 w-full justify-start gap-2.5 rounded-lg px-2.5 text-xs font-medium"
                    >
                      <LineChart className="size-4 text-emerald-500" />
                      <span>Interactive graph</span>
                    </Button>
                  </>
                ) : null}
              </div>
            ) : null}

            <Button
              type="button"
              variant={openPopover === "insert" ? "secondary" : "ghost"}
              size="icon-xs"
              onClick={() =>
                setOpenPopover((p) => (p === "insert" ? null : "insert"))
              }
              title="Add to board"
              aria-label="Add to board"
              className={cn(
                "relative size-8.5 rounded-xl",
                openPopover === "insert" &&
                  "bg-primary/15 text-primary hover:bg-primary/20",
              )}
            >
              <Plus className="size-4.5" />
              {questionCount > 0 && canManageBoard ? (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-semibold text-primary-foreground">
                  {questionCount}
                </span>
              ) : null}
            </Button>
          </div>
        ) : null}

        {/* Lesson Guide (Editable Drawer — replaces Plan mode) */}
        {canManageBoard ? (
          <Button
            type="button"
            variant={activeDrawerTab === "guide" ? "secondary" : "ghost"}
            size="icon-xs"
            onClick={() => toggleDrawer("guide")}
            title="Lesson Guide (editable)"
            aria-label="Lesson Guide"
            className={cn(
              "size-8.5 rounded-xl",
              activeDrawerTab === "guide" &&
                "bg-primary/15 text-primary hover:bg-primary/20",
            )}
          >
            <BookOpenText className="size-4" />
          </Button>
        ) : null}

        {/* Surface Switcher: Board | Code Studio | Split Screen */}
        <div className="relative flex items-center">
          {openPopover === "surface" ? (
            <div className="absolute bottom-full left-1/2 z-30 mb-2.5 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-border/80 bg-popover/98 p-1.5 shadow-xl backdrop-blur-md">
              {VIEW_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = surfaceView === opt.value;
                return (
                  <Button
                    key={opt.value}
                    type="button"
                    variant={active ? "secondary" : "ghost"}
                    size="xs"
                    onClick={() => {
                      onChangeSurfaceView(opt.value);
                      setOpenPopover(null);
                    }}
                    className={cn(
                      "h-8 gap-1.5 rounded-lg px-2.5 text-xs font-medium",
                      active && "bg-primary/15 text-primary hover:bg-primary/20",
                    )}
                  >
                    <Icon className="size-3.5" />
                    <span>{opt.label}</span>
                  </Button>
                );
              })}
            </div>
          ) : null}

          <Button
            type="button"
            variant={
              openPopover === "surface" || surfaceView !== "board"
                ? "secondary"
                : "ghost"
            }
            size="icon-xs"
            onClick={() =>
              setOpenPopover((p) => (p === "surface" ? null : "surface"))
            }
            title="Switch workspace: Board, Code Studio, or Split Screen"
            aria-label="Switch workspace surface"
            className={cn(
              "size-8.5 rounded-xl",
              (openPopover === "surface" || surfaceView !== "board") &&
                "bg-primary/15 text-primary hover:bg-primary/20",
            )}
          >
            <ActiveViewIcon className="size-4" />
          </Button>
        </div>

        <div className="mx-0.5 h-5 w-px bg-border/70" />

        {/* Classroom Chat Drawer */}
        <Button
          type="button"
          variant={activeDrawerTab === "chat" ? "secondary" : "ghost"}
          size="icon-xs"
          onClick={() => toggleDrawer("chat")}
          title="Classroom Chat"
          aria-label="Classroom Chat"
          className={cn(
            "size-8.5 rounded-xl",
            activeDrawerTab === "chat" &&
              "bg-primary/15 text-primary hover:bg-primary/20",
          )}
        >
          <MessageSquare className="size-4" />
        </Button>

        {/* Lock / Unlock Board Width (keeps horizontal position & zoom fixed, vertical scroll active) */}
        {surfaceStyle !== "notebook" ? (
          <Button
            type="button"
            variant={isViewportLocked ? "secondary" : "ghost"}
            size="icon-xs"
            onClick={toggleViewportLocked}
            title={
              isViewportLocked
                ? "Width locked (vertical scroll active) — click to unlock horizontal panning & zoom"
                : "Lock board width (disable horizontal scroll & zoom, keep vertical scroll)"
            }
            aria-label={isViewportLocked ? "Unlock board width" : "Lock board width"}
            className={cn(
              "size-8.5 rounded-xl",
              isViewportLocked &&
                "bg-amber-500/15 text-amber-600 hover:bg-amber-500/25 dark:text-amber-400",
            )}
          >
            {isViewportLocked ? (
              <Lock className="size-4" />
            ) : (
              <Unlock className="size-4" />
            )}
          </Button>
        ) : null}

        {/* Dedicated Fullscreen Toggle */}
        <Button
          type="button"
          variant={isFullscreen ? "secondary" : "ghost"}
          size="icon-xs"
          onClick={() => {
            setOpenPopover(null);
            onToggleFullscreen();
          }}
          title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          className={cn(
            "size-8.5 rounded-xl",
            isFullscreen && "bg-primary/15 text-primary hover:bg-primary/20",
          )}
        >
          {isFullscreen ? (
            <Minimize2 className="size-4" />
          ) : (
            <Maximize2 className="size-4" />
          )}
        </Button>

        {/* Board Settings Gear (Surface + Zoom + Live Status) */}
        <div className="relative flex items-center">
          {openPopover === "settings" ? (
            <div className="absolute right-0 bottom-full z-30 mb-2.5 w-64 space-y-3 rounded-xl border border-border/80 bg-popover/98 p-3 text-xs shadow-xl backdrop-blur-md">
              {/* Status Row */}
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      isConnected ? "bg-emerald-500" : "bg-amber-500",
                    )}
                  />
                  {isConnected ? "Live Connected" : "Reconnecting…"}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  {saveStatus === "saving" ? (
                    <>
                      <Loader2 className="size-3 animate-spin" />
                      Saving
                    </>
                  ) : saveStatus === "error" ? (
                    <>
                      <CloudOff className="size-3 text-destructive" />
                      Error
                    </>
                  ) : (
                    <>
                      <Check className="size-3 text-emerald-500" />
                      Saved
                    </>
                  )}
                </span>
              </div>

              {/* Board Surface */}
              {canEdit ? (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Board Surface
                  </span>
                  <div className="grid grid-cols-2 gap-1">
                    {SURFACE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onSurfaceStyleChange(opt.value)}
                        className={cn(
                          "rounded-lg border px-2 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer",
                          surfaceStyle === opt.value
                            ? "border-primary bg-primary/12 text-primary"
                            : "border-border/70 bg-background text-foreground hover:bg-muted/60",
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Zoom Controls */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Canvas Zoom
                </span>
                {surfaceStyle === "notebook" ? (
                  <div className="rounded-lg bg-muted/50 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                    100% · Vertical Notebook Scroll
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1 rounded-lg border border-border/70 bg-background p-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={isViewportLocked}
                        onClick={() => setViewport({ zoom: viewport.zoom / 1.2 })}
                        aria-label="Zoom out"
                        className="size-7"
                      >
                        <Minus className="size-3.5" />
                      </Button>
                      <button
                        type="button"
                        disabled={isViewportLocked}
                        onClick={resetViewport}
                        className="min-w-12 rounded px-1.5 py-0.5 text-center font-mono text-xs font-medium hover:bg-muted cursor-pointer disabled:opacity-50"
                        title="Reset zoom to 100%"
                      >
                        {zoomPercent}%
                      </button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={isViewportLocked}
                        onClick={() => setViewport({ zoom: viewport.zoom * 1.2 })}
                        aria-label="Zoom in"
                        className="size-7"
                      >
                        <Plus className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={isViewportLocked}
                        onClick={resetViewport}
                        aria-label="Reset viewport"
                        title="Reset pan & zoom"
                        className="size-7"
                      >
                        <RotateCcw className="size-3" />
                      </Button>
                    </div>
                    <Button
                      type="button"
                      variant={isViewportLocked ? "secondary" : "outline"}
                      size="xs"
                      onClick={toggleViewportLocked}
                      className={cn(
                        "h-8 w-full justify-center gap-1.5 rounded-lg text-xs",
                        isViewportLocked &&
                          "border-amber-500/40 bg-amber-500/15 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300",
                      )}
                    >
                      {isViewportLocked ? (
                        <>
                          <Lock className="size-3.5" />
                          <span>Width Locked (Unlock)</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="size-3.5" />
                          <span>Lock Board Width</span>
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ) : null}

          <Button
            type="button"
            variant={openPopover === "settings" ? "secondary" : "ghost"}
            size="icon-xs"
            onClick={() =>
              setOpenPopover((p) => (p === "settings" ? null : "settings"))
            }
            title="Board settings, surface & zoom"
            aria-label="Board settings"
            className={cn(
              "size-8.5 rounded-xl",
              openPopover === "settings" &&
                "bg-primary/15 text-primary hover:bg-primary/20",
            )}
          >
            <Settings className="size-4" />
          </Button>
        </div>

        <div className="mx-0.5 h-5 w-px bg-border/70" />

        {/* Live Audio / Video controls */}
        <Button
          type="button"
          variant={localMicOn ? "secondary" : "destructive"}
          size="icon-xs"
          disabled={liveConnState !== "connected"}
          onClick={() => liveActions?.toggleMic()}
          title={localMicOn ? "Mute microphone" : "Unmute microphone"}
          aria-label={localMicOn ? "Mute microphone" : "Unmute microphone"}
          className="size-8.5 rounded-xl"
        >
          {localMicOn ? (
            <Mic className="size-4" />
          ) : (
            <MicOff className="size-4" />
          )}
        </Button>
        <Button
          type="button"
          variant={localCamOn ? "secondary" : "ghost"}
          size="icon-xs"
          disabled={liveConnState !== "connected"}
          onClick={() => liveActions?.toggleCam()}
          title={localCamOn ? "Turn off camera" : "Turn on camera"}
          aria-label={localCamOn ? "Turn off camera" : "Turn on camera"}
          className="size-8.5 rounded-xl"
        >
          {localCamOn ? (
            <Video className="size-4" />
          ) : (
            <VideoOff className="size-4" />
          )}
        </Button>

        <div className="mx-0.5 h-5 w-px bg-border/70" />

        {/* Leave Session (terminates only for the clicking user) */}
        <Button
          type="button"
          variant="destructive"
          size="icon-xs"
          onClick={() => {
            setOpenPopover(null);
            onLeaveSession();
          }}
          title="Leave live classroom session (only for you)"
          aria-label="Leave session"
          className="size-8.5 rounded-xl"
        >
          <PhoneOff className="size-4" />
        </Button>
      </div>
    </div>
  );
}
