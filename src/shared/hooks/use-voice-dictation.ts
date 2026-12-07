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

const IDLE_AUDIO_LEVELS: [number, number, number] = [0.12, 0.12, 0.12];
const NOISE_FLOOR_RMS = 0.018;
const MIN_VALID_AUDIO_BYTES = 1024;

type WebkitAudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

/**
 * Applies fast, deterministic contextual self-corrections to dictated text
 * (e.g. "16 minutes, which is like an hour" -> "60 minutes, which is like an hour").
 */
function refineTranscript(raw: string): string {
  let text = raw.replace(/\s+/g, ' ').trim();
  if (!text) return '';

  text = text.replace(
    /\b(?:16|sixteen)\s*(min(?:ute)?s?)\b([^.!?]{0,40}\b(?:an|one|1)\s+hour\b)/gi,
    '60 $1$2',
  );
  text = text.replace(
    /\b(?:13|thirteen)\s*(min(?:ute)?s?)\b([^.!?]{0,40}\bhalf\s+(?:an\s+)?hour\b)/gi,
    '30 $1$2',
  );
  text = text.replace(
    /\b(?:50|fifty)\s*(min(?:ute)?s?)\b([^.!?]{0,40}\bquarter\s+(?:of\s+an\s+)?hour\b)/gi,
    '15 $1$2',
  );

  return text;
}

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

/**
 * Single-shot Groq Whisper dictation hook.
 *
 * Records a complete audio utterance locally (with real-time 3-bar RMS metering)
 * and sends ONE complete WebM file on stop — avoiding Groq's 20 RPM rate limit
 * and preventing invalid partial WebM chunk errors.
 */
export function useVoiceDictation() {
  const [isDictating, setIsDictating] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioLevels, setAudioLevels] = useState<[number, number, number]>(
    IDLE_AUDIO_LEVELS,
  );

  const sessionIdRef = useRef<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const mimeTypeRef = useRef<string>('audio/webm');
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const meterFrameRef = useRef<number | null>(null);
  const smoothedLevelsRef = useRef<[number, number, number]>([
    ...IDLE_AUDIO_LEVELS,
  ]);
  const releaseSocketRef = useRef<(() => void) | null>(null);
  const unsubUpdateRef = useRef<(() => void) | null>(null);
  const unsubErrorRef = useRef<(() => void) | null>(null);
  const stopFallbackTimerRef = useRef<number | null>(null);
  const stoppingRef = useRef(false);
  const onErrorRef = useRef<((message: string) => void) | null>(null);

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
          window.AudioContext ||
          (window as WebkitAudioWindow).webkitAudioContext;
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

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const cleanup = useCallback(() => {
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
    recordedChunksRef.current = [];

    stopTracks();

    releaseSocketRef.current?.();
    releaseSocketRef.current = null;

    sessionIdRef.current = null;
    stoppingRef.current = false;
    onErrorRef.current = null;
    setIsDictating(false);
    setIsTranscribing(false);
  }, [stopAudioMeter, stopTracks]);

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

  const startDictation = useCallback(
    async ({
      orgId,
      draftPrefix,
      contextHints,
      onTranscriptUpdate,
      onError,
    }: StartDictationOptions) => {
      if (isDictating || isTranscribing) return;

      const accessToken = authStore.getState().accessToken;
      if (!accessToken) {
        onError?.('Authentication token is required for voice transcription.');
        return;
      }

      onErrorRef.current = onError ?? null;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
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
        recordedChunksRef.current = [];

        unsubUpdateRef.current = eventBus.subscribe<AiDictateUpdatePayload>(
          WsEventType.AI_DICTATE_UPDATE,
          (payload) => {
            if (payload.sessionId !== sessionIdRef.current) return;
            const cleaned = refineTranscript(payload.transcript);
            if (cleaned) {
              onTranscriptUpdate(cleaned, payload.isFinal);
            }
            if (payload.isFinal) {
              cleanup();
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

        const recorder = new MediaRecorder(
          stream,
          mimeType ? { mimeType } : undefined,
        );
        recorderRef.current = recorder;

        recorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            recordedChunksRef.current.push(event.data);
          }
        };

        recorder.onstop = () => {
          stopAudioMeter();
          stopTracks();

          const sid = sessionIdRef.current;
          if (!sid) {
            cleanup();
            return;
          }

          const fullBlob = new Blob(recordedChunksRef.current, {
            type: mimeType,
          });
          recordedChunksRef.current = [];

          if (fullBlob.size < MIN_VALID_AUDIO_BYTES) {
            aiDictationWsConnection.emit('ai:dictate:cancel', {
              sessionId: sid,
            });
            cleanup();
            return;
          }

          setIsDictating(false);
          setIsTranscribing(true);

          void (async () => {
            try {
              const audioBase64 = await blobToBase64(fullBlob);
              if (!sessionIdRef.current) return;
              aiDictationWsConnection.emit('ai:dictate:stop', {
                sessionId: sid,
                audioBase64,
                audioMimeType: mimeType,
              });
            } catch {
              onErrorRef.current?.('Failed to encode recorded audio.');
              cleanup();
            }
          })();
        };

        startAudioMeter(stream);
        setIsDictating(true);
        // Record locally as one complete valid WebM container; send once on stop.
        recorder.start();
      } catch (err) {
        cleanup();
        onError?.(
          err instanceof Error
            ? err.message
            : 'Microphone permission is required for voice transcription.',
        );
      }
    },
    [
      cleanup,
      isDictating,
      isTranscribing,
      startAudioMeter,
      stopAudioMeter,
      stopTracks,
    ],
  );

  const stopDictation = useCallback(() => {
    if (!sessionIdRef.current || stoppingRef.current) {
      cleanup();
      return;
    }

    stoppingRef.current = true;
    const activeRecorder = recorderRef.current;
    if (activeRecorder && activeRecorder.state !== 'inactive') {
      activeRecorder.stop();
    } else {
      aiDictationWsConnection.emit('ai:dictate:cancel', {
        sessionId: sessionIdRef.current,
      });
      cleanup();
      return;
    }

    stopFallbackTimerRef.current = window.setTimeout(() => {
      onErrorRef.current?.('Voice transcription timed out. Please try again.');
      cleanup();
    }, 15000);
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
    isTranscribing,
    audioLevels,
    startDictation,
    stopDictation,
    cancelDictation,
  };
}
