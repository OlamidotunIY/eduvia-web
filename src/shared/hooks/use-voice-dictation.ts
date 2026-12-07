import { useCallback, useEffect, useRef, useState } from 'react';
import {
  aiDictationWsConnection,
  buildUserSocketAuth,
  eventBus,
  WsEventType,
  type AiDictateErrorPayload,
  type AiDictateUpdatePayload,
} from '@/shared/api';
import { authStore } from '@/shared/store';

interface StartDictationOptions {
  orgId: string;
  draftPrefix?: string;
  contextHints?: string[];
  onTranscriptUpdate: (transcript: string, isFinal: boolean) => void;
  onError?: (message: string) => void;
}

const CHUNK_TIMESLICE_MS = 900;
const SEGMENT_ROTATION_MS = 22000;
const IDLE_AUDIO_LEVELS: [number, number, number] = [0.12, 0.12, 0.12];
const NOISE_FLOOR_RMS = 0.018;

type WebkitWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.byteLength; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function useVoiceDictation() {
  const [isDictating, setIsDictating] = useState(false);
  const [audioLevels, setAudioLevels] = useState<[number, number, number]>(
    IDLE_AUDIO_LEVELS,
  );

  const sessionIdRef = useRef<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const meterFrameRef = useRef<number | null>(null);
  const smoothedLevelsRef = useRef<[number, number, number]>([
    ...IDLE_AUDIO_LEVELS,
  ]);
  const lockedWordsRef = useRef<string[]>([]);
  const prevWordsRef = useRef<string[]>([]);
  const emitChainRef = useRef<Promise<void>>(Promise.resolve());
  const releaseSocketRef = useRef<(() => void) | null>(null);
  const unsubUpdateRef = useRef<(() => void) | null>(null);
  const unsubErrorRef = useRef<(() => void) | null>(null);
  const rotationTimerRef = useRef<number | null>(null);
  const stopFallbackTimerRef = useRef<number | null>(null);
  const rotatingRef = useRef(false);
  const stoppingRef = useRef(false);
  const pendingResetRef = useRef(false);
  const pendingFinalChunksRef = useRef<Blob[]>([]);
  const mimeTypeRef = useRef<string>('audio/webm');

  const stopAudioMeter = useCallback(() => {
    if (meterFrameRef.current !== null) {
      window.cancelAnimationFrame(meterFrameRef.current);
      meterFrameRef.current = null;
    }
    try {
      sourceNodeRef.current?.disconnect();
    } catch {
      // Ignore already disconnected node
    }
    sourceNodeRef.current = null;
    try {
      analyserRef.current?.disconnect();
    } catch {
      // Ignore already disconnected analyser
    }
    analyserRef.current = null;
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }
    smoothedLevelsRef.current = [...IDLE_AUDIO_LEVELS];
    setAudioLevels(IDLE_AUDIO_LEVELS);
  }, []);

  const startAudioMeter = useCallback(
    (stream: MediaStream) => {
      stopAudioMeter();
      try {
        const AudioCtx =
          window.AudioContext || (window as WebkitWindow).webkitAudioContext;
        if (!AudioCtx) return;

        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') {
          void ctx.resume().catch(() => undefined);
        }
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.65;

        const source = ctx.createMediaStreamSource(stream);
        source.connect(analyser);

        audioContextRef.current = ctx;
        analyserRef.current = analyser;
        sourceNodeRef.current = source;

        const timeData = new Uint8Array(analyser.fftSize);
        let lastUpdateMs = 0;

        const tick = (nowMs: number) => {
          if (!analyserRef.current) return;
          meterFrameRef.current = window.requestAnimationFrame(tick);
          if (nowMs - lastUpdateMs < 40) return;
          lastUpdateMs = nowMs;

          analyserRef.current.getByteTimeDomainData(timeData);
          let sumSq = 0;
          for (let i = 0; i < timeData.length; i += 1) {
            const centered = (timeData[i] - 128) / 128;
            sumSq += centered * centered;
          }
          const rms = Math.sqrt(sumSq / timeData.length);
          const gated = Math.max(0, rms - NOISE_FLOOR_RMS);
          const normalized = Math.min(1, gated * 7.5);

          // 3 bars: center responds strongest, side bars follow with subtle organic offset
          const targets: [number, number, number] =
            normalized < 0.03
              ? [0.12, 0.12, 0.12]
              : [
                  Math.min(1, Math.max(0.16, normalized * 0.78)),
                  Math.min(1, Math.max(0.2, normalized * 1.0)),
                  Math.min(1, Math.max(0.16, normalized * 0.72)),
                ];

          const next = targets.map((target, i) => {
            const prev = smoothedLevelsRef.current[i] ?? 0.12;
            const alpha = target > prev ? 0.55 : 0.3;
            return Number((prev * (1 - alpha) + target * alpha).toFixed(3));
          }) as [number, number, number];

          smoothedLevelsRef.current = next;
          setAudioLevels(next);
        };

        meterFrameRef.current = window.requestAnimationFrame(tick);
      } catch {
        // Fallback smoothly if Web Audio API is unavailable
      }
    },
    [stopAudioMeter],
  );

  const enqueueEmit = useCallback((task: () => Promise<void> | void) => {
    emitChainRef.current = emitChainRef.current
      .then(() => task())
      .catch(() => undefined);
  }, []);

  const cleanup = useCallback(() => {
    if (rotationTimerRef.current !== null) {
      window.clearInterval(rotationTimerRef.current);
      rotationTimerRef.current = null;
    }
    if (stopFallbackTimerRef.current !== null) {
      window.clearTimeout(stopFallbackTimerRef.current);
      stopFallbackTimerRef.current = null;
    }
    unsubUpdateRef.current?.();
    unsubUpdateRef.current = null;
    unsubErrorRef.current?.();
    unsubErrorRef.current = null;

    stopAudioMeter();

    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore already stopped recorder
      }
    }
    recorderRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    releaseSocketRef.current?.();
    releaseSocketRef.current = null;

    sessionIdRef.current = null;
    rotatingRef.current = false;
    stoppingRef.current = false;
    pendingResetRef.current = false;
    pendingFinalChunksRef.current = [];
    emitChainRef.current = Promise.resolve();
    setIsDictating(false);
  }, [stopAudioMeter]);

  useEffect(() => {
    return () => {
      if (sessionIdRef.current) {
        aiDictationWsConnection.emit('ai:dictate:cancel', {
          sessionId: sessionIdRef.current,
        });
      }
      cleanup();
    };
  }, [cleanup]);

  const startRecorderSegment = useCallback(
    (stream: MediaStream, sessionId: string, mimeType: string) => {
      const attachSegment = (
        activeStream: MediaStream,
        sid: string,
        mime: string,
      ) => {
        const recorder = new MediaRecorder(
          activeStream,
          mime ? { mimeType: mime } : undefined,
        );
        recorderRef.current = recorder;

        recorder.ondataavailable = (event) => {
          if (!event.data || event.data.size === 0) return;
          if (stoppingRef.current && !rotatingRef.current) {
            pendingFinalChunksRef.current.push(event.data);
            return;
          }
          const shouldReset = pendingResetRef.current;
          pendingResetRef.current = false;
          const chunkBlob = event.data;
          enqueueEmit(async () => {
            const audioBase64 = await blobToBase64(chunkBlob);
            if (!sessionIdRef.current) return;
            aiDictationWsConnection.emit('ai:dictate:chunk', {
              sessionId: sid,
              audioBase64,
              audioMimeType: mime,
              resetSegment: shouldReset,
            });
          });
        };

        recorder.onstop = () => {
          if (rotatingRef.current && streamRef.current && sessionIdRef.current) {
            rotatingRef.current = false;
            pendingResetRef.current = true;
            attachSegment(streamRef.current, sid, mime);
            return;
          }

          if (stoppingRef.current && sessionIdRef.current) {
            const finalBlob =
              pendingFinalChunksRef.current.length > 0
                ? new Blob(pendingFinalChunksRef.current, { type: mime })
                : null;
            pendingFinalChunksRef.current = [];

            enqueueEmit(async () => {
              const audioBase64 =
                finalBlob && finalBlob.size > 0
                  ? await blobToBase64(finalBlob)
                  : '';
              if (!sessionIdRef.current) return;
              aiDictationWsConnection.emit('ai:dictate:stop', {
                sessionId: sid,
                audioBase64,
                audioMimeType: mime,
              });
            });
          }
        };

        recorder.start(CHUNK_TIMESLICE_MS);
      };

      attachSegment(stream, sessionId, mimeType);
    },
    [enqueueEmit],
  );

  const startDictation = useCallback(
    async ({
      orgId,
      draftPrefix,
      contextHints,
      onTranscriptUpdate,
      onError,
    }: StartDictationOptions) => {
      if (isDictating) return;

      const accessToken = authStore.getState().accessToken;
      if (!accessToken) {
        onError?.('Authentication token is required for voice transcription.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;

        const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : 'audio/webm';
        mimeTypeRef.current = mimeType;

        const sessionId =
          typeof crypto !== 'undefined' && 'randomUUID' in crypto
            ? crypto.randomUUID()
            : `dict-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        sessionIdRef.current = sessionId;
        stoppingRef.current = false;
        rotatingRef.current = false;
        pendingResetRef.current = false;

        lockedWordsRef.current = [];
        prevWordsRef.current = [];

        unsubUpdateRef.current = eventBus.subscribe<AiDictateUpdatePayload>(
          WsEventType.AI_DICTATE_UPDATE,
          (payload) => {
            if (payload.sessionId !== sessionIdRef.current) return;
            const raw = payload.transcript.trim();
            if (payload.isFinal) {
              lockedWordsRef.current = [];
              prevWordsRef.current = [];
              if (raw) {
                onTranscriptUpdate(raw, true);
              }
              cleanup();
              return;
            }

            // Stabilize partial transcripts so earlier confirmed words never flicker
            const words = raw ? raw.split(/\s+/) : [];
            const prev = prevWordsRef.current;
            let commonLen = 0;
            while (
              commonLen < words.length &&
              commonLen < prev.length &&
              words[commonLen].toLowerCase() === prev[commonLen].toLowerCase()
            ) {
              commonLen += 1;
            }
            if (commonLen > lockedWordsRef.current.length) {
              lockedWordsRef.current = words.slice(0, commonLen);
            }
            prevWordsRef.current = words;

            const locked = lockedWordsRef.current;
            const tail = words.slice(locked.length);
            const stabilized = [...locked, ...tail].join(' ').trim();
            if (stabilized) {
              onTranscriptUpdate(stabilized, false);
            }
          },
        );

        unsubErrorRef.current = eventBus.subscribe<AiDictateErrorPayload>(
          WsEventType.AI_DICTATE_ERROR,
          (payload) => {
            if (payload.sessionId && payload.sessionId !== sessionIdRef.current) {
              return;
            }
            onError?.(payload.message || 'Voice transcription failed.');
            cleanup();
          },
        );

        releaseSocketRef.current = aiDictationWsConnection.retain({
          namespace: '/ai-dictation',
          auth: buildUserSocketAuth(accessToken),
        });

        await new Promise<void>((resolve, reject) => {
          if (aiDictationWsConnection.isConnected()) {
            resolve();
            return;
          }
          const timeoutId = window.setTimeout(() => {
            unsubStatus();
            reject(new Error('Timed out connecting to voice transcription.'));
          }, 6000);
          const unsubStatus = aiDictationWsConnection.subscribeStatus(() => {
            if (aiDictationWsConnection.isConnected()) {
              window.clearTimeout(timeoutId);
              unsubStatus();
              resolve();
            }
          });
        });

        aiDictationWsConnection.emit('ai:dictate:start', {
          sessionId,
          orgId,
          draftPrefix: draftPrefix ?? '',
          contextHints: contextHints ?? [],
          audioMimeType: mimeType,
        });

        startAudioMeter(stream);
        setIsDictating(true);
        startRecorderSegment(stream, sessionId, mimeType);

        // Rotate MediaRecorder segments cleanly at 22s for multi-minute dictations
        // while keeping full transcript context in eduvia-ai.
        rotationTimerRef.current = window.setInterval(() => {
          const activeRecorder = recorderRef.current;
          if (
            activeRecorder &&
            activeRecorder.state === 'recording' &&
            !stoppingRef.current
          ) {
            rotatingRef.current = true;
            activeRecorder.stop();
          }
        }, SEGMENT_ROTATION_MS);
      } catch (err) {
        cleanup();
        onError?.(
          err instanceof Error
            ? err.message
            : 'Microphone permission is required for voice transcription.',
        );
      }
    },
    [cleanup, isDictating, startAudioMeter, startRecorderSegment],
  );

  const stopDictation = useCallback(() => {
    if (!sessionIdRef.current || stoppingRef.current) {
      cleanup();
      return;
    }

    stoppingRef.current = true;
    rotatingRef.current = false;

    if (rotationTimerRef.current !== null) {
      window.clearInterval(rotationTimerRef.current);
      rotationTimerRef.current = null;
    }

    const activeRecorder = recorderRef.current;
    if (activeRecorder && activeRecorder.state !== 'inactive') {
      activeRecorder.stop();
    } else {
      aiDictationWsConnection.emit('ai:dictate:stop', {
        sessionId: sessionIdRef.current,
        audioBase64: '',
        audioMimeType: mimeTypeRef.current,
      });
    }

    stopFallbackTimerRef.current = window.setTimeout(() => {
      cleanup();
    }, 6000);
  }, [cleanup]);

  const cancelDictation = useCallback(() => {
    if (sessionIdRef.current) {
      aiDictationWsConnection.emit('ai:dictate:cancel', {
        sessionId: sessionIdRef.current,
      });
    }
    cleanup();
  }, [cleanup]);

  return {
    isDictating,
    audioLevels,
    startDictation,
    stopDictation,
    cancelDictation,
  };
}
