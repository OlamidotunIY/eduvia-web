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

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
  readonly message?: string;
}

interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

type BrowserSpeechWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

/**
 * Applies fast, deterministic contextual self-corrections to dictated text
 * (e.g. "16 minutes, which is like an hour" -> "60 minutes, which is like an hour").
 */
function refineTranscript(raw: string): string {
  let text = raw.replace(/\s+/g, ' ').trim();
  if (!text) return '';

  // Fix common teen/tens speech recognition confusions when clarified in the same sentence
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

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as BrowserSpeechWindow;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function useVoiceDictation() {
  const [isDictating, setIsDictating] = useState(false);
  const [audioLevels, setAudioLevels] = useState<[number, number, number]>(
    IDLE_AUDIO_LEVELS,
  );

  // Shared audio stream + 3-bar RMS meter refs
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const meterFrameRef = useRef<number | null>(null);
  const smoothedLevelsRef = useRef<[number, number, number]>([
    ...IDLE_AUDIO_LEVELS,
  ]);

  // Native Web Speech API refs (primary engine — zero AI API calls / rate limits)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const committedTextRef = useRef<string>('');
  const latestTranscriptRef = useRef<string>('');
  const onTranscriptUpdateRef = useRef<
    ((transcript: string, isFinal: boolean) => void) | null
  >(null);
  const onErrorRef = useRef<((message: string) => void) | null>(null);
  const stoppingRef = useRef(false);

  // Single-shot MediaRecorder fallback refs (only for browsers without Web Speech API)
  const sessionIdRef = useRef<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const mimeTypeRef = useRef<string>('audio/webm');
  const releaseSocketRef = useRef<(() => void) | null>(null);
  const unsubUpdateRef = useRef<(() => void) | null>(null);
  const unsubErrorRef = useRef<(() => void) | null>(null);
  const stopFallbackTimerRef = useRef<number | null>(null);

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
          (window as BrowserSpeechWindow).webkitAudioContext;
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

  const cleanup = useCallback(() => {
    if (stopFallbackTimerRef.current !== null) {
      window.clearTimeout(stopFallbackTimerRef.current);
      stopFallbackTimerRef.current = null;
    }

    if (recognitionRef.current) {
      recognitionRef.current.onresult = null;
      recognitionRef.current.onerror = null;
      recognitionRef.current.onend = null;
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore already stopped recognition
      }
      recognitionRef.current = null;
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

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    releaseSocketRef.current?.();
    releaseSocketRef.current = null;

    sessionIdRef.current = null;
    stoppingRef.current = false;
    committedTextRef.current = '';
    latestTranscriptRef.current = '';
    onTranscriptUpdateRef.current = null;
    onErrorRef.current = null;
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

  const startBrowserSpeechRecognition = useCallback(
    (RecognitionCtor: SpeechRecognitionConstructor, stream: MediaStream) => {
      const recognition = new RecognitionCtor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = navigator.language || 'en-US';
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        let interim = '';
        let newlyCommitted = '';

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const alt = result?.[0];
          const transcript = alt?.transcript?.trim() ?? '';
          if (!transcript) continue;

          if (result.isFinal) {
            newlyCommitted = newlyCommitted
              ? `${newlyCommitted} ${transcript}`
              : transcript;
          } else {
            interim = interim ? `${interim} ${transcript}` : transcript;
          }
        }

        if (newlyCommitted) {
          committedTextRef.current = refineTranscript(
            committedTextRef.current
              ? `${committedTextRef.current} ${newlyCommitted}`
              : newlyCommitted,
          );
        }

        const combined = refineTranscript(
          [committedTextRef.current, interim].filter(Boolean).join(' '),
        );
        if (combined) {
          latestTranscriptRef.current = combined;
          onTranscriptUpdateRef.current?.(combined, false);
        }
      };

      recognition.onerror = (event) => {
        // Transient browser events — ignore silently while listening
        if (event.error === 'no-speech' || event.error === 'aborted') {
          return;
        }
        const message =
          event.error === 'not-allowed' || event.error === 'service-not-allowed'
            ? 'Microphone permission is required for voice dictation.'
            : event.error === 'audio-capture'
              ? 'No working microphone was detected.'
              : event.error === 'network'
                ? 'Browser speech service could not be reached. Check your connection.'
                : 'Voice dictation encountered an error.';
        onErrorRef.current?.(message);
        cleanup();
      };

      recognition.onend = () => {
        if (stoppingRef.current) {
          const finalText = refineTranscript(
            latestTranscriptRef.current || committedTextRef.current,
          );
          if (finalText) {
            onTranscriptUpdateRef.current?.(finalText, true);
          }
          cleanup();
          return;
        }

        // Browser SpeechRecognition auto-ends after silence; seamlessly resume
        if (recognitionRef.current === recognition) {
          try {
            recognition.start();
          } catch {
            cleanup();
          }
        }
      };

      recognitionRef.current = recognition;
      startAudioMeter(stream);
      setIsDictating(true);
      recognition.start();
    },
    [cleanup, startAudioMeter],
  );

  const startSingleShotBackendFallback = useCallback(
    async (
      stream: MediaStream,
      {
        orgId,
        draftPrefix,
        contextHints,
        onTranscriptUpdate,
        onError,
      }: StartDictationOptions,
    ) => {
      const accessToken = authStore.getState().accessToken;
      if (!accessToken) {
        onError?.('Authentication token is required for voice transcription.');
        cleanup();
        return;
      }

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';
      mimeTypeRef.current = mimeType;

      const sessionId =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `dict-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      sessionIdRef.current = sessionId;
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
        if (!sessionIdRef.current) return;
        const fullBlob = new Blob(recordedChunksRef.current, {
          type: mimeType,
        });
        recordedChunksRef.current = [];
        void (async () => {
          const audioBase64 =
            fullBlob.size > 0 ? await blobToBase64(fullBlob) : '';
          if (!sessionIdRef.current) return;
          aiDictationWsConnection.emit('ai:dictate:stop', {
            sessionId,
            audioBase64,
            audioMimeType: mimeType,
          });
        })();
      };

      startAudioMeter(stream);
      setIsDictating(true);
      recorder.start();
    },
    [cleanup, startAudioMeter],
  );

  const startDictation = useCallback(
    async (options: StartDictationOptions) => {
      if (isDictating) return;

      stoppingRef.current = false;
      committedTextRef.current = '';
      latestTranscriptRef.current = '';
      onTranscriptUpdateRef.current = options.onTranscriptUpdate;
      onErrorRef.current = options.onError ?? null;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        streamRef.current = stream;

        const RecognitionCtor = getSpeechRecognitionCtor();
        if (RecognitionCtor) {
          startBrowserSpeechRecognition(RecognitionCtor, stream);
          return;
        }

        // Single-shot fallback only for browsers without Web Speech API (e.g. Firefox)
        await startSingleShotBackendFallback(stream, options);
      } catch (err) {
        cleanup();
        options.onError?.(
          err instanceof Error
            ? err.message
            : 'Microphone permission is required for voice dictation.',
        );
      }
    },
    [
      cleanup,
      isDictating,
      startBrowserSpeechRecognition,
      startSingleShotBackendFallback,
    ],
  );

  const stopDictation = useCallback(() => {
    if (stoppingRef.current) {
      cleanup();
      return;
    }
    stoppingRef.current = true;

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        cleanup();
      }
      stopFallbackTimerRef.current = window.setTimeout(() => {
        cleanup();
      }, 1500);
      return;
    }

    if (sessionIdRef.current) {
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
      return;
    }

    cleanup();
  }, [cleanup]);

  const cancelDictation = useCallback(() => {
    stoppingRef.current = true;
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
