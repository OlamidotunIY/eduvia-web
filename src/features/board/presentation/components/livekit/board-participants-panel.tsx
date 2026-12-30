import { Mic, MicOff, Radio, Users, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Switch } from "@/shared/ui/switch";
import type { Track } from "livekit-client";
import type { BoardSurfaceStyle } from "@/shared/domain";
import { cn } from "@/shared/lib/utils";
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

function ParticipantDropdownCard({
  p,
  canManageBoard,
  isDarkSurface,
  onModerate,
}: {
  p: BoardLiveParticipant;
  canManageBoard: boolean;
  isDarkSurface: boolean;
  onModerate: (p: BoardLiveParticipant) => void;
}) {
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-xl transition-all",
        isDarkSurface ? "bg-white/6" : "bg-black/[0.04]",
        p.isSpeaking && "ring-2 ring-emerald-500/80",
      )}
    >
      {p.isCamEnabled && p.videoTrack ? (
        <div className="relative aspect-video w-full overflow-hidden">
          <VideoTrackCanvas track={p.videoTrack} isLocal={p.isLocal} />
          <div className="absolute right-1.5 bottom-1.5 left-1.5 flex items-center justify-between gap-1.5 rounded-lg bg-black/55 px-2 py-1 text-[11px] text-white backdrop-blur-xs">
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
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2.5 px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-semibold text-primary",
                p.isSpeaking && "ring-2 ring-emerald-500",
              )}
            >
              {getInitials(p.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium">
                {p.name}
                {p.isLocal ? " (You)" : ""}
              </p>
              <p className="text-[10px] opacity-65">
                {p.isSpeaking
                  ? "Speaking"
                  : p.isMicEnabled
                    ? "Mic on"
                    : "Muted"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {p.isMicEnabled ? (
              <Mic className="size-3.5 text-emerald-500" />
            ) : (
              <MicOff className="size-3.5 text-rose-500" />
            )}
          </div>
        </div>
      )}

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
 * Floating top-right classroom participants toolbar & borderless dropdown list.
 * - Lives independently at the top of the board stage
 * - Clicking the avatar group toggles the vertical scrollable list dropdown
 * - Clicking outside on the board or clicking the avatar group again closes it
 */
export function BoardParticipantsFloatingDock({
  surfaceStyle,
  canManageBoard,
}: {
  surfaceStyle: BoardSurfaceStyle;
  canManageBoard: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const participants = boardLiveStore((s) => s.participants);
  const isPanelOpen = boardLiveStore((s) => s.isPanelOpen);
  const setPanelOpen = boardLiveStore((s) => s.setPanelOpen);
  const togglePanel = boardLiveStore((s) => s.togglePanel);
  const connState = boardLiveStore((s) => s.connState);
  const actions = boardLiveStore((s) => s.actions);
  const [showSelfView, setShowSelfView] = useState(false);

  const displayedParticipants = showSelfView
    ? participants
    : participants.filter((p) => !p.isLocal);

  useEffect(() => {
    if (!isPanelOpen) return;
    const onOutsidePointer = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setPanelOpen(false);
      }
    };
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPanelOpen(false);
    };
    document.addEventListener("pointerdown", onOutsidePointer, true);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("pointerdown", onOutsidePointer, true);
      document.removeEventListener("keydown", onEscape);
    };
  }, [isPanelOpen, setPanelOpen]);

  const visible = participants.slice(0, 3);
  const extra = participants.length - visible.length;
  const isDarkSurface = surfaceStyle === "blackboard";

  const surfaceToneClass = isDarkSurface
    ? "bg-[#0b1512]/80 text-slate-100"
    : surfaceStyle === "whiteboard" || surfaceStyle === "notebook"
      ? "bg-white/82 text-slate-900"
      : "bg-background/82 text-foreground";

  return (
    <div
      ref={containerRef}
      className="pointer-events-auto absolute top-4 right-4 z-30 flex flex-col items-end"
    >
      {/* Floating Top Avatar Group Pill */}
      <button
        type="button"
        onClick={togglePanel}
        title={
          isPanelOpen
            ? "Hide classroom participants"
            : "Show classroom participants"
        }
        aria-label="Toggle participants dropdown"
        aria-expanded={isPanelOpen}
        className={cn(
          "flex h-9 cursor-pointer items-center gap-2 rounded-full px-2.5 shadow-lg backdrop-blur-md transition-all hover:scale-[1.02]",
          surfaceToneClass,
          isPanelOpen && "ring-2 ring-primary/40",
        )}
      >
        {visible.length === 0 ? (
          <Users className="size-4 opacity-70" />
        ) : (
          <span className="flex -space-x-2">
            {visible.map((p) => (
              <span
                key={p.identity}
                className={cn(
                  "grid size-6 place-items-center rounded-full bg-primary/20 text-[10px] font-semibold text-primary ring-2 ring-background/80",
                  p.isSpeaking && "ring-emerald-500",
                )}
              >
                {getInitials(p.name)}
              </span>
            ))}
            {extra > 0 ? (
              <span className="grid size-6 place-items-center rounded-full bg-muted text-[10px] font-semibold text-foreground ring-2 ring-background/80">
                +{extra}
              </span>
            ) : null}
          </span>
        )}

        <span className="flex items-center gap-1.5 text-xs font-medium">
          <span>{participants.length}</span>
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
        </span>
      </button>

      {/* Borderless Blended Scrollable Dropdown List */}
      {isPanelOpen ? (
        <section
          aria-label="Classroom participants"
          className={cn(
            "mt-2 w-72 sm:w-80 origin-top-right overflow-hidden rounded-2xl shadow-2xl backdrop-blur-md animate-in fade-in-0 slide-in-from-top-2 zoom-in-95 duration-150",
            surfaceToneClass,
          )}
        >
          <div className="flex items-center justify-between gap-2 px-3.5 pt-3 pb-1.5 text-[11px] font-medium opacity-80">
            <div className="flex min-w-0 items-center gap-2">
              <Radio
                className={cn(
                  "size-3 shrink-0",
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
            <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[10px]">
              <span className="opacity-80">Self</span>
              <Switch
                checked={showSelfView}
                onCheckedChange={setShowSelfView}
                aria-label="Show self view"
                className="scale-75"
              />
            </label>
          </div>

          <div className="max-h-[min(62vh,520px)] space-y-2 overflow-y-auto px-2.5 pt-1 pb-2.5">
            {displayedParticipants.length === 0 ? (
              <div className="flex h-28 items-center justify-center rounded-xl px-4 text-center text-xs opacity-65">
                {connState === "unavailable"
                  ? "LiveKit server offline — start Docker to enable audio/video"
                  : participants.length > 0 && !showSelfView
                    ? "Waiting for other participants to join…"
                    : "Connecting to classroom audio…"}
              </div>
            ) : (
              displayedParticipants.map((p) => (
                <ParticipantDropdownCard
                  key={p.identity}
                  p={p}
                  canManageBoard={canManageBoard}
                  isDarkSurface={isDarkSurface}
                  onModerate={(target) => actions?.moderate(target)}
                />
              ))
            )}
          </div>
        </section>
      ) : null}
    </div>
  );
}
