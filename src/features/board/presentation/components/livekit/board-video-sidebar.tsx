import {
  ChevronLeft,
  ChevronRight,
  Mic,
  MicOff,
  Radio,
  Users,
  Video,
  VideoOff,
  VolumeX,
} from "lucide-react";
import {
  ConnectionState,
  Room,
  RoomEvent,
  Track,
  type Participant,
  type RemoteTrack,
} from "livekit-client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useUserSettingsQuery } from "@/features/settings/application/use-user-settings";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { boardLiveKitApi } from "../../../infrastructure/rest/board-livekit.api";

interface ParticipantSnapshot {
  identity: string;
  name: string;
  isLocal: boolean;
  isSpeaking: boolean;
  isMicEnabled: boolean;
  isCamEnabled: boolean;
  audioTrackSid?: string;
  videoTrack?: Track | null;
}

interface BoardVideoSidebarProps {
  boardId: string;
  displayName: string;
  canManageBoard: boolean;
  onRegisterDisconnect?: (fn: () => void) => void;
}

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
      className={cn(
        "h-full w-full object-cover",
        isLocal && "-scale-x-100",
      )}
    />
  );
}

/**
 * Audio-first collapsible LiveKit participant sidebar for the Live Classroom.
 * - Crystal-clear audio defaults (echoCancellation, noiseSuppression, autoGainControl)
 * - Live speaking rings, local Mic/Cam controls, and Teacher Mute / Unmute-Request controls
 */
export function BoardVideoSidebar({
  boardId,
  displayName,
  canManageBoard,
  onRegisterDisconnect,
}: BoardVideoSidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [connState, setConnState] = useState<
    "idle" | "connecting" | "connected" | "unavailable"
  >("idle");
  const [participants, setParticipants] = useState<ParticipantSnapshot[]>([]);
  const [localMicOn, setLocalMicOn] = useState(false);
  const [localCamOn, setLocalCamOn] = useState(false);
  const [unmutePrompt, setUnmutePrompt] = useState(false);

  const settingsQuery = useUserSettingsQuery();
  const avPrefs = useMemo(() => {
    const raw = (settingsQuery.data?.audioVideo ?? {}) as Record<
      string,
      unknown
    >;
    return {
      camera: typeof raw.camera === "string" ? raw.camera : "default",
      microphone:
        typeof raw.microphone === "string" ? raw.microphone : "default",
      speakers: typeof raw.speakers === "string" ? raw.speakers : "default",
      noiseSuppression:
        typeof raw.noiseSuppression === "boolean"
          ? raw.noiseSuppression
          : true,
      echoCancellation:
        typeof raw.echoCancellation === "boolean"
          ? raw.echoCancellation
          : true,
      autoGain: typeof raw.autoGain === "boolean" ? raw.autoGain : true,
    };
  }, [settingsQuery.data]);
  const avPrefsRef = useRef(avPrefs);
  useEffect(() => {
    avPrefsRef.current = avPrefs;
  }, [avPrefs]);

  const roomRef = useRef<Room | null>(null);
  const audioContainerRef = useRef<HTMLDivElement | null>(null);

  const syncParticipants = useCallback((room: Room) => {
    const mapParticipant = (
      p: Participant,
      isLocal: boolean,
    ): ParticipantSnapshot => {
      const audioPub = p.getTrackPublication(Track.Source.Microphone);
      const videoPub = p.getTrackPublication(Track.Source.Camera);
      return {
        identity: p.identity,
        name: p.name || p.identity,
        isLocal,
        isSpeaking: p.isSpeaking,
        isMicEnabled: Boolean(audioPub && !audioPub.isMuted),
        isCamEnabled: Boolean(videoPub && !videoPub.isMuted && videoPub.track),
        audioTrackSid: audioPub?.trackSid,
        videoTrack:
          videoPub && !videoPub.isMuted ? (videoPub.track ?? null) : null,
      };
    };

    const next: ParticipantSnapshot[] = [
      mapParticipant(room.localParticipant, true),
      ...Array.from(room.remoteParticipants.values()).map((rp) =>
        mapParticipant(rp, false),
      ),
    ];
    setParticipants(next);
    setLocalMicOn(room.localParticipant.isMicrophoneEnabled);
    setLocalCamOn(room.localParticipant.isCameraEnabled);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const initAv = avPrefsRef.current;
    const room = new Room({
      adaptiveStream: true,
      dynacast: true,
      audioCaptureDefaults: {
        ...(initAv.microphone && initAv.microphone !== "default"
          ? { deviceId: initAv.microphone }
          : {}),
        echoCancellation: initAv.echoCancellation,
        noiseSuppression: initAv.noiseSuppression,
        autoGainControl: initAv.autoGain,
      },
      videoCaptureDefaults: {
        ...(initAv.camera && initAv.camera !== "default"
          ? { deviceId: initAv.camera }
          : {}),
      },
      ...(initAv.speakers && initAv.speakers !== "default"
        ? { audioOutput: { deviceId: initAv.speakers } }
        : {}),
    });
    roomRef.current = room;

    const attachAudioTrack = (track: RemoteTrack) => {
      if (track.kind !== Track.Kind.Audio || !audioContainerRef.current) return;
      const el = track.attach();
      el.autoplay = true;
      audioContainerRef.current.appendChild(el);
    };

    const detachTrack = (track: RemoteTrack) => {
      track.detach().forEach((el) => el.remove());
    };

    const handleRefresh = () => syncParticipants(room);

    room.on(RoomEvent.ParticipantConnected, handleRefresh);
    room.on(RoomEvent.ParticipantDisconnected, handleRefresh);
    room.on(RoomEvent.ActiveSpeakersChanged, handleRefresh);
    room.on(RoomEvent.TrackMuted, handleRefresh);
    room.on(RoomEvent.TrackUnmuted, handleRefresh);
    room.on(RoomEvent.LocalTrackPublished, handleRefresh);
    room.on(RoomEvent.LocalTrackUnpublished, handleRefresh);
    room.on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
      attachAudioTrack(track);
      handleRefresh();
    });
    room.on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
      detachTrack(track);
      handleRefresh();
    });
    room.on(RoomEvent.ConnectionStateChanged, (state: ConnectionState) => {
      if (state === ConnectionState.Connected) setConnState("connected");
      else if (state === ConnectionState.Reconnecting) setConnState("connecting");
    });
    room.on(RoomEvent.DataReceived, (payload: Uint8Array) => {
      try {
        const msg = JSON.parse(new TextDecoder().decode(payload)) as {
          type?: string;
          targetIdentity?: string;
        };
        if (
          msg.type === "eduvia:request-unmute" &&
          msg.targetIdentity === room.localParticipant.identity
        ) {
          setUnmutePrompt(true);
        }
      } catch {
        // ignore non-JSON data packets
      }
    });

    onRegisterDisconnect?.(() => {
      void room.disconnect();
    });

    const connect = async () => {
      setConnState("connecting");
      try {
        const { token, url } = await boardLiveKitApi.issueToken(
          boardId,
          displayName,
        );
        if (cancelled) return;
        await room.connect(url, token);
        if (cancelled) {
          await room.disconnect();
          return;
        }
        setConnState("connected");
        // Apply preferred speaker output device from Audio & Video settings
        const latestAv = avPrefsRef.current;
        if (latestAv.speakers && latestAv.speakers !== "default") {
          void room
            .switchActiveDevice("audiooutput", latestAv.speakers)
            .catch(() => {});
        }
        // Audio-first: try enabling microphone automatically with user's chosen device & DSP prefs
        try {
          await room.localParticipant.setMicrophoneEnabled(true, {
            ...(latestAv.microphone && latestAv.microphone !== "default"
              ? { deviceId: latestAv.microphone }
              : {}),
            echoCancellation: latestAv.echoCancellation,
            noiseSuppression: latestAv.noiseSuppression,
            autoGainControl: latestAv.autoGain,
          });
        } catch {
          // User can click Mic button to grant permission
        }
        syncParticipants(room);
      } catch {
        if (!cancelled) {
          setConnState("unavailable");
        }
      }
    };

    void connect();

    return () => {
      cancelled = true;
      void room.disconnect();
      roomRef.current = null;
    };
  }, [boardId, displayName, onRegisterDisconnect, syncParticipants]);

  // Live-apply Audio & Video Settings changes (camera, mic, speakers, noise suppression/AEC/AGC) mid-lesson
  useEffect(() => {
    const room = roomRef.current;
    if (!room || connState !== "connected") return;
    if (avPrefs.microphone && avPrefs.microphone !== "default") {
      void room
        .switchActiveDevice("audioinput", avPrefs.microphone)
        .catch(() => {});
    }
    if (avPrefs.camera && avPrefs.camera !== "default") {
      void room
        .switchActiveDevice("videoinput", avPrefs.camera)
        .catch(() => {});
    }
    if (avPrefs.speakers && avPrefs.speakers !== "default") {
      void room
        .switchActiveDevice("audiooutput", avPrefs.speakers)
        .catch(() => {});
    }
    const micPub = room.localParticipant.getTrackPublication(
      Track.Source.Microphone,
    );
    const mediaTrack = micPub?.track?.mediaStreamTrack;
    if (mediaTrack) {
      void mediaTrack
        .applyConstraints({
          noiseSuppression: avPrefs.noiseSuppression,
          echoCancellation: avPrefs.echoCancellation,
          autoGainControl: avPrefs.autoGain,
        })
        .catch(() => {});
    }
  }, [avPrefs, connState]);

  const toggleMic = async () => {
    const room = roomRef.current;
    if (!room || connState !== "connected") return;
    try {
      const next = !room.localParticipant.isMicrophoneEnabled;
      await room.localParticipant.setMicrophoneEnabled(
        next,
        next
          ? {
              ...(avPrefs.microphone && avPrefs.microphone !== "default"
                ? { deviceId: avPrefs.microphone }
                : {}),
              echoCancellation: avPrefs.echoCancellation,
              noiseSuppression: avPrefs.noiseSuppression,
              autoGainControl: avPrefs.autoGain,
            }
          : undefined,
      );
      if (next) setUnmutePrompt(false);
      syncParticipants(room);
    } catch {
      // ignore mic permission denial
    }
  };

  const toggleCam = async () => {
    const room = roomRef.current;
    if (!room || connState !== "connected") return;
    try {
      const next = !room.localParticipant.isCameraEnabled;
      await room.localParticipant.setCameraEnabled(
        next,
        next && avPrefs.camera && avPrefs.camera !== "default"
          ? { deviceId: avPrefs.camera }
          : undefined,
      );
      syncParticipants(room);
    } catch {
      // ignore camera permission denial
    }
  };

  const handleTeacherMuteStudent = async (p: ParticipantSnapshot) => {
    if (!canManageBoard || p.isLocal) return;
    if (p.isMicEnabled && p.audioTrackSid) {
      await boardLiveKitApi.muteParticipant(boardId, {
        targetIdentity: p.identity,
        trackSid: p.audioTrackSid,
        muted: true,
      });
    } else if (!p.isMicEnabled && roomRef.current) {
      const encoded = new TextEncoder().encode(
        JSON.stringify({
          type: "eduvia:request-unmute",
          targetIdentity: p.identity,
        }),
      );
      await roomRef.current.localParticipant.publishData(encoded, {
        reliable: true,
      });
    }
  };

  return (
    <>
      {/* Hidden audio playback mount for remote participants */}
      <div ref={audioContainerRef} className="hidden" aria-hidden="true" />

      {/* Student prompt when teacher requests unmute */}
      {unmutePrompt ? (
        <div className="fixed top-4 right-52 z-40 flex items-center gap-2 rounded-xl border border-primary/40 bg-popover/96 px-3 py-2 text-xs shadow-xl backdrop-blur-md">
          <Mic className="size-3.5 text-primary" />
          <span>Teacher requested you to unmute</span>
          <Button
            type="button"
            size="xs"
            onClick={() => void toggleMic()}
            className="h-6 rounded-lg px-2 text-[11px]"
          >
            Unmute
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => setUnmutePrompt(false)}
            className="h-6 rounded-lg px-1.5 text-[11px]"
          >
            Dismiss
          </Button>
        </div>
      ) : null}

      {/* Right-Edge Collapsible Video/Audio Sidebar */}
      <aside
        className={cn(
          "relative flex h-full shrink-0 flex-col border-l border-border/60 bg-background/95 backdrop-blur-md transition-all duration-200",
          isCollapsed ? "w-12" : "w-48",
        )}
      >
        {/* Header / Collapse Toggle */}
        <div className="flex items-center justify-between border-b border-border/60 px-2 py-2">
          {!isCollapsed ? (
            <div className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium">
              <Radio
                className={cn(
                  "size-3.5 shrink-0",
                  connState === "connected"
                    ? "text-emerald-500"
                    : connState === "connecting"
                      ? "animate-pulse text-amber-500"
                      : "text-muted-foreground",
                )}
              />
              <span className="truncate">
                {connState === "connected"
                  ? `Live (${participants.length})`
                  : connState === "connecting"
                    ? "Joining audio…"
                    : "Audio Offline"}
              </span>
            </div>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => setIsCollapsed((c) => !c)}
            title={isCollapsed ? "Expand video sidebar" : "Collapse video sidebar"}
            aria-label="Toggle video sidebar"
            className="size-7 rounded-lg"
          >
            {isCollapsed ? (
              <ChevronLeft className="size-3.5" />
            ) : (
              <ChevronRight className="size-3.5" />
            )}
          </Button>
        </div>

        {/* Participant Video / Audio Tiles */}
        {isCollapsed ? (
          <div className="flex flex-1 flex-col items-center gap-2 py-3">
            <span
              title={`${participants.length} in room`}
              className="flex flex-col items-center gap-0.5 text-[10px] font-medium text-muted-foreground"
            >
              <Users className="size-4" />
              {participants.length}
            </span>
          </div>
        ) : (
          <div className="flex-1 space-y-2 overflow-y-auto p-2">
            {participants.length === 0 ? (
              <div className="flex h-28 flex-col items-center justify-center rounded-xl border border-dashed border-border/70 p-3 text-center text-[11px] text-muted-foreground">
                {connState === "unavailable"
                  ? "LiveKit server offline — start Docker to enable audio/video"
                  : "Connecting to classroom audio…"}
              </div>
            ) : (
              participants.map((p) => (
                <div
                  key={p.identity}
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
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-muted/60 to-muted/90">
                      <span className="grid size-10 place-items-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                        {getInitials(p.name)}
                      </span>
                    </div>
                  )}

                  {/* Bottom Name + Mic Status Overlay */}
                  <div className="absolute right-1.5 bottom-1.5 left-1.5 flex items-center justify-between gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] text-white backdrop-blur-xs">
                    <span className="truncate font-medium">
                      {p.name}
                      {p.isLocal ? " (You)" : ""}
                    </span>
                    {p.isMicEnabled ? (
                      <Mic className="size-2.5 shrink-0 text-emerald-400" />
                    ) : (
                      <MicOff className="size-2.5 shrink-0 text-rose-400" />
                    )}
                  </div>

                  {/* Teacher Moderation Control on Student Tiles */}
                  {canManageBoard && !p.isLocal ? (
                    <button
                      type="button"
                      onClick={() => void handleTeacherMuteStudent(p)}
                      title={
                        p.isMicEnabled
                          ? `Mute ${p.name}`
                          : `Request ${p.name} to unmute`
                      }
                      className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-md bg-black/60 text-white opacity-0 transition-opacity hover:bg-black/80 group-hover:opacity-100 cursor-pointer"
                    >
                      {p.isMicEnabled ? (
                        <VolumeX className="size-3 text-rose-400" />
                      ) : (
                        <Mic className="size-3 text-emerald-400" />
                      )}
                    </button>
                  ) : null}
                </div>
              ))
            )}
          </div>
        )}

        {/* Self Audio/Video Controls Footer */}
        <div
          className={cn(
            "flex items-center justify-center gap-1.5 border-t border-border/60 p-2",
            isCollapsed && "flex-col",
          )}
        >
          <Button
            type="button"
            variant={localMicOn ? "secondary" : "destructive"}
            size="icon-xs"
            disabled={connState !== "connected"}
            onClick={() => void toggleMic()}
            title={localMicOn ? "Mute microphone" : "Unmute microphone"}
            aria-label={localMicOn ? "Mute microphone" : "Unmute microphone"}
            className="size-8 rounded-xl"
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
            disabled={connState !== "connected"}
            onClick={() => void toggleCam()}
            title={localCamOn ? "Turn off camera" : "Turn on camera"}
            aria-label={localCamOn ? "Turn off camera" : "Turn on camera"}
            className="size-8 rounded-xl"
          >
            {localCamOn ? (
              <Video className="size-4" />
            ) : (
              <VideoOff className="size-4" />
            )}
          </Button>
        </div>
      </aside>
    </>
  );
}
