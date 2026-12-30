/**
 * Purpose:
 *   Persistent floating dock displayed when a user navigates away from an active
 *   LiveKit lesson board so audio stays connected with quick return/mute/hang-up controls.
 *
 * Responsibilities:
 *   - Render a compact bottom-right floating pill with live status dot, lesson title,
 *     elapsed duration timer, microphone toggle, return-to-board action, and Hang Up button.
 *   - Hide automatically when the user is currently viewing the active lesson's board route.
 *
 * Non-responsibilities:
 *   - Does not instantiate or connect LiveKit rooms directly (delegates to `activeSessionStore`).
 *   - Does not mutate board state or lesson lifecycle status.
 *
 * Collaborators:
 *   - `activeSessionStore` (`@/shared/store`) provides session state and actions.
 *   - `MainLayout` mounts this component globally inside the app shell.
 */
import { ArrowUpRight, Mic, MicOff, PhoneOff } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { lessonBoardRoute } from "@/shared/constant/routes.constants";
import { activeSessionStore } from "@/shared/store";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

function formatElapsed(startedAt: number, now: number): string {
  const totalSeconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}

export function ActiveSessionDock() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const session = activeSessionStore((s) => s.session);
  const connState = activeSessionStore((s) => s.connState);
  const micOn = activeSessionStore((s) => s.micOn);
  const toggleMic = activeSessionStore((s) => s.toggleMic);
  const endSession = activeSessionStore((s) => s.endSession);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!session) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [session]);

  if (!session) return null;

  const boardPath = lessonBoardRoute(session.lessonId);
  if (pathname === boardPath) return null;

  const isConnected = connState === "connected";

  return (
    <div
      role="region"
      aria-label="Active lesson call"
      className="fixed right-4 bottom-4 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-border/80 bg-popover/96 py-1.5 pr-1.5 pl-3 text-popover-foreground shadow-xl backdrop-blur-md"
    >
      <button
        type="button"
        onClick={() => navigate(boardPath)}
        className="flex min-w-0 items-center gap-2 text-left transition-opacity hover:opacity-85 cursor-pointer"
        title="Return to lesson board"
      >
        <span
          className={cn(
            "size-2 shrink-0 rounded-full",
            isConnected
              ? "animate-pulse bg-emerald-500"
              : connState === "connecting"
                ? "animate-pulse bg-amber-500"
                : "bg-muted-foreground",
          )}
        />
        <span className="max-w-44 truncate text-xs font-semibold">
          {session.lessonTitle}
        </span>
        <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
          {formatElapsed(session.startedAt, now)}
        </span>
      </button>

      <div className="mx-0.5 h-4 w-px bg-border/70" />

      <Button
        type="button"
        variant={micOn ? "secondary" : "ghost"}
        size="icon-xs"
        disabled={!isConnected}
        onClick={toggleMic}
        title={micOn ? "Mute microphone" : "Unmute microphone"}
        aria-label={micOn ? "Mute microphone" : "Unmute microphone"}
        className={cn(
          "size-7 rounded-full",
          !micOn && "text-muted-foreground",
        )}
      >
        {micOn ? <Mic className="size-3.5" /> : <MicOff className="size-3.5" />}
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="xs"
        onClick={() => navigate(boardPath)}
        className="h-7 gap-1 rounded-full px-2 text-xs font-medium"
      >
        <span className="hidden sm:inline">Return</span>
        <ArrowUpRight className="size-3.5" />
      </Button>

      <Button
        type="button"
        variant="destructive"
        size="icon-xs"
        onClick={endSession}
        title="Hang up and leave call"
        aria-label="Hang up and leave call"
        className="size-7 rounded-full"
      >
        <PhoneOff className="size-3.5" />
      </Button>
    </div>
  );
}
