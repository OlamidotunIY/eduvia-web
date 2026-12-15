import { Mic, MicOff, Minimize2, Radio, Users, VolumeX } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Track } from "livekit-client";
import type { BoardSurfaceStyle } from "@/shared/domain";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import {
  boardLiveStore,
  type BoardLiveParticipant,
} from "../../../application/store/board-live.store";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function VideoTrackCanvas({
  track,
  isLocal,
}: {
  track: Track | null | undefined;
  isLocal: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !track) return;
    track.attach(el);
    return () => {
      track.detach(el);
    };
  }, [track]);

  if (!track) return null;
  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted={isLocal}
      className={cn("h-full w-full object-cover", isLocal && "-scale-x-100")}
    />
  );
}

/**
 * Compact avatar stack shown in the bottom toolbar. Clicking toggles the
 * participants overlay panel inside the board.
 */
export function BoardParticipantsAvatarGroup() {
  const participants = boardLiveStore((s) => s.participants);
  const isPanelOpen = boardLiveStore((s) => s.isPanelOpen);
  const togglePanel = boardLiveStore((s) => s.togglePanel);
  const connState = boardLiveStore((s) => s.connState);

  const visible = participants.slice(0, 3);
  const extra = participants.length - visible.length;

  return (
    <button
      type="button"
      onClick={togglePanel}
      title={
        isPanelOpen ? "Hide classroom participants" : "Show classroom participants"
      }
      aria-label="Toggle participants panel"
      aria-pressed={isPanelOpen}
      className={cn(
        "flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl px-2 transition-colors hover:bg-muted/70",
        isPanelOpen && "bg-primary/15",
      )}
    >
      {visible.length === 0 ? (
        <Users className="size-4 text-muted-foreground" />
      ) : (
        <span className="flex -space-x-2">
          {visible.map((p) => (
            <span
              key={p.identity}
              className={cn(
                "grid size-6 place-items-center rounded-full border-2 border-background bg-primary/15 text-[9px] font-semibold text-primary",
                p.isSpeaking && "ring-2 ring-emerald-500",
              )}
            >
              {getInitials(p.name)}
            </span>
          ))}
          {extra > 0 ? (
            <span className="grid size-6 place-items-center rounded-full border-2 border-background bg-muted text-[9px] font-semibold text-foreground">
              +{extra}
            </span>
          ) : null}
        </span>
      )}
      <span
        className={cn(
          "size-1.5 rounded-full",
          connState === "connected"
            ? "bg-emerald-500"
            : connState === "connecting"
              ? "animate-pulse bg-amber-500"
              : "bg-muted-foreground/50",
        )}
      />
    </button>
  );
}

function ParticipantTile({
  p,
  canManageBoard,
  onModerate,
}: {
  p: BoardLiveParticipant;
  canManageBoard: boolean;
  onModerate: (p: BoardLiveParticipant) => void;
}) {
  return (
    <div
      className={cn(
        "group relative aspect-video w-full overflow-hidden rounded-xl border bg-muted/40 transition-all",
        p.isSpeaking
          ? "border-emerald-500 ring-2 ring-emerald-500/35"
          : "border-border/70",
      )}
    >
      {p.isCamEnabled && p.videoTrack ? (
        <VideoTrackCanvas track={p.videoTrack} isLocal={p.isLocal} />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-muted/60 to-muted/90">
          <span className="grid size-12 place-items-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
            {getInitials(p.name)}
          </span>
        </div>
      )}

      <div className="absolute right-1.5 bottom-1.5 left-1.5 flex items-center justify-between gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[11px] text-white backdrop-blur-xs">
        <span className="truncate font-medium">
          {p.name}
          {p.isLocal ? " (You)" : ""}
        </span>
        {p.isMicEnabled ? (
          <Mic className="size-3 shrink-0 text-emerald-400" />
        ) : (
          <MicOff className="size-3 shrink-0 text-rose-400" />
        )}
      </div>

      {canManageBoard && !p.isLocal ? (
        <button
          type="button"
          onClick={() => onModerate(p)}
          title={
            p.isMicEnabled ? `Mute ${p.name}` : `Request ${p.name} to unmute`
          }
          className="absolute top-1.5 right-1.5 grid size-6 cursor-pointer place-items-center rounded-md bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-black/80"
        >
          {p.isMicEnabled ? (
            <VolumeX className="size-3 text-rose-400" />
          ) : (
            <Mic className="size-3 text-emerald-400" />
          )}
        </button>
      ) : null}
    </div>
  );
}

/**
 * Translucent participants grid overlaid on the board (~half width).
 * Background matches the active board surface so it feels part of the board.
 */
export function BoardParticipantsOverlay({
  surfaceStyle,
  canManageBoard,
}: {
  surfaceStyle: BoardSurfaceStyle;
  canManageBoard: boolean;
}) {
  const isPanelOpen = boardLiveStore((s) => s.isPanelOpen);
  const setPanelOpen = boardLiveStore((s) => s.setPanelOpen);
  const participants = boardLiveStore((s) => s.participants);
  const connState = boardLiveStore((s) => s.connState);
  const actions = boardLiveStore((s) => s.actions);

  if (!isPanelOpen) return null;

  const isDark = surfaceStyle === "blackboard";
  const surfaceClass = isDark
    ? "bg-[#0b1512]/85 text-slate-100 border-white/10"
    : surfaceStyle === "whiteboard" || surfaceStyle === "notebook"
      ? "bg-white/85 text-slate-900 border-slate-300/70"
      : "bg-background/85 text-foreground border-border/70";

  return (
    <section
      aria-label="Classroom participants"
      className={cn(
        "pointer-events-auto absolute top-3 right-3 bottom-24 z-40 flex w-[min(52%,720px)] min-w-[320px] flex-col overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-md",
        surfaceClass,
      )}
    >
      <header className="flex items-center justify-between gap-2 border-b border-current/10 px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2 text-xs font-semibold">
          <Radio
            className={cn(
              "size-3.5 shrink-0",
              connState === "connected"
                ? "text-emerald-500"
                : connState === "connecting"
                  ? "animate-pulse text-amber-500"
                  : "opacity-50",
            )}
          />
          <span className="truncate">
            {connState === "connected"
              ? `In class (${participants.length})`
              : connState === "connecting"
                ? "Joining audio…"
                : "Audio offline"}
          </span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={() => setPanelOpen(false)}
          title="Minimize"
          aria-label="Minimize participants panel"
          className="size-7 rounded-lg"
        >
          <Minimize2 className="size-3.5" />
        </Button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {participants.length === 0 ? (
          <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-current/20 p-4 text-center text-xs opacity-70">
            {connState === "unavailable"
              ? "LiveKit server offline — start Docker to enable audio/video"
              : "Connecting to classroom audio…"}
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3">
            {participants.map((p) => (
              <ParticipantTile
                key={p.identity}
                p={p}
                canManageBoard={canManageBoard}
                onModerate={(target) => actions?.moderate(target)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
