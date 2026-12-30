import { Mic } from "lucide-react";
import {
  ConnectionState,
  Room,
  RoomEvent,
  Track,
  type Participant,
  type RemoteTrack,
} from "livekit-client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AUDIO_VIDEO_PREFS_EVENT,
  loadLocalAudioVideoPrefs,
  type AudioVideoPrefs,
} from "@/features/settings/application/audio-video-prefs";
import { activeSessionStore } from "@/shared/store";
import { Button } from "@/shared/ui/button";
import { boardLiveKitApi } from "../../../infrastructure/rest/board-livekit.api";
import {
  boardLiveStore,
  resetBoardLiveStore,
  type BoardLiveParticipant,
} from "../../../application/store/board-live.store";

type ParticipantSnapshot = BoardLiveParticipant;


interface BoardVideoSidebarProps {
  boardId: string;
  displayName: string;
  canManageBoard: boolean;
  onRegisterDisconnect?: (fn: () => void) => void;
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
  const [connState, setConnState] = useState<
    "idle" | "connecting" | "connected" | "unavailable"
  >("idle");
  const [participants, setParticipants] = useState<ParticipantSnapshot[]>([]);
  const [localMicOn, setLocalMicOn] = useState(false);
  const [localCamOn, setLocalCamOn] = useState(false);
  const [unmutePrompt, setUnmutePrompt] = useState(false);

  const [avPrefs, setAvPrefs] = useState<AudioVideoPrefs>(() =>
    loadLocalAudioVideoPrefs(),
  );
  const avPrefsRef = useRef(avPrefs);
  useEffect(() => {
    avPrefsRef.current = avPrefs;
  }, [avPrefs]);

  // Listen for live Audio & Video settings updates from Settings dialog
  useEffect(() => {
    const onPrefsChanged = (ev: Event) => {
      const detail = (ev as CustomEvent<AudioVideoPrefs>).detail;
      setAvPrefs(detail ?? loadLocalAudioVideoPrefs());
    };
    window.addEventListener(AUDIO_VIDEO_PREFS_EVENT, onPrefsChanged);
    return () =>
      window.removeEventListener(AUDIO_VIDEO_PREFS_EVENT, onPrefsChanged);
  }, []);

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
        // Respect DB-persisted A/V preferences: mic & camera start OFF by default on join
        // unless the user explicitly enabled autoJoinAudio / autoJoinVideo in Settings.
        const avWithJoin = latestAv as typeof latestAv & {
          autoJoinAudio?: boolean;
          autoJoinVideo?: boolean;
        };
        if (avWithJoin.autoJoinAudio === true) {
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
        }
        if (avWithJoin.autoJoinVideo === true) {
          try {
            await room.localParticipant.setCameraEnabled(true, {
              ...(latestAv.camera && latestAv.camera !== "default"
                ? { deviceId: latestAv.camera }
                : {}),
            });
          } catch {
            // User can click Camera button to grant permission
          }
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

  // Mirror LiveKit state into the shared board & global active-session stores
  useEffect(() => {
    boardLiveStore.setState({
      connState,
      participants,
      localMicOn,
      localCamOn,
    });
    activeSessionStore.getState().setConnState(connState);
    activeSessionStore.getState().setMicOn(localMicOn);
  }, [connState, participants, localMicOn, localCamOn]);

  const actionsRef = useRef<{
    toggleMic: () => void;
    toggleCam: () => void;
    moderate: (participant: BoardLiveParticipant) => void;
    disconnect: () => void;
  }>({
    toggleMic: () => {},
    toggleCam: () => {},
    moderate: () => {},
    disconnect: () => {},
  });
  useEffect(() => {
    actionsRef.current = {
      toggleMic: () => void toggleMic(),
      toggleCam: () => void toggleCam(),
      moderate: (p) => void handleTeacherMuteStudent(p),
      disconnect: () => {
        void roomRef.current?.disconnect();
      },
    };
  });

  useEffect(() => {
    boardLiveStore.setState({
      actions: {
        toggleMic: () => actionsRef.current.toggleMic(),
        toggleCam: () => actionsRef.current.toggleCam(),
        moderate: (p) => actionsRef.current.moderate(p),
      },
    });
    activeSessionStore.getState().registerControls({
      toggleMic: () => actionsRef.current.toggleMic(),
      disconnect: () => actionsRef.current.disconnect(),
    });
    return () => {
      resetBoardLiveStore();
      activeSessionStore.getState().registerControls(null);
      activeSessionStore.getState().setConnState("idle");
      activeSessionStore.getState().setMicOn(false);
    };
  }, []);

  return (
    <>
      {/* Hidden audio playback mount for remote participants */}
      <div ref={audioContainerRef} className="hidden" aria-hidden="true" />

      {/* Student prompt when teacher requests unmute */}
      {unmutePrompt ? (
        <div className="fixed top-16 right-4 z-40 flex items-center gap-2 rounded-xl border border-primary/40 bg-popover/96 px-3 py-2 text-xs shadow-xl backdrop-blur-md">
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
    </>
  );
}
