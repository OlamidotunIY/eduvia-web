import { useCallback, useEffect, useRef, useState } from 'react';
import { apiClient } from '@/shared/api';

function extractErrorMessage(err: unknown): string {
  if (typeof err === 'object' && err !== null) {
    const maybeResp = (err as { response?: { data?: { message?: unknown } } })
      .response;
    const msg = maybeResp?.data?.message;
    if (typeof msg === 'string' && msg.trim()) return msg;
    if (Array.isArray(msg) && typeof msg[0] === 'string') return msg[0];
  }
  if (err instanceof Error && err.message.trim()) return err.message;
  return 'Voice transcription failed. Please try again.';
}

interface StartDictationOptions {
  orgId: string;
  draftPrefix?: string;
  contextHints?: string[];
  onTranscriptUpdate: (transcript: string, isFinal: boolean) => void;
  onError?: (message: string) => void;
}

interface DictateHttpResponse {
  transcript: string;
  rawSegment: string;
  sttProvider: string;
}

const MIN_VALID_AUDIO_BYTES = 1024;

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
 * Single-shot voice dictation hook powered by MediaRecorder + reliable HTTP upload.
 *
 * Exposes the live `mediaRecorder` instance for `react-audio-visualize`, and sends
 * ONE complete WebM file to `POST /organizations/:orgId/ai/dictate` on stop.
 */
export function useVoiceDictation() {
  const [isDictating, setIsDictating] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(
    null,
  );

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const elapsedTimerRef = useRef<number | null>(null);
  const startedAtMsRef = useRef<number>(0);
  const cancelledRef = useRef(false);
  const stoppingRef = useRef(false);

  const stopElapsedTimer = useCallback(() => {
    if (elapsedTimerRef.current !== null) {
      window.clearInterval(elapsedTimerRef.current);
      elapsedTimerRef.current = null;
    }
  }, []);

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const cleanup = useCallback(() => {
    stopElapsedTimer();
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore already stopped recorder
      }
    }
    recorderRef.current = null;
    recordedChunksRef.current = [];
    setMediaRecorder(null);
    stopTracks();
    stoppingRef.current = false;
    setRecordingSeconds(0);
    setIsDictating(false);
    setIsTranscribing(false);
  }, [stopElapsedTimer, stopTracks]);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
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

      cancelledRef.current = false;
      stoppingRef.current = false;
      recordedChunksRef.current = [];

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
          stopElapsedTimer();
          setMediaRecorder(null);
          stopTracks();

          if (cancelledRef.current) {
            recordedChunksRef.current = [];
            cleanup();
            return;
          }

          const fullBlob = new Blob(recordedChunksRef.current, {
            type: mimeType,
          });
          recordedChunksRef.current = [];

          if (fullBlob.size < MIN_VALID_AUDIO_BYTES) {
            cleanup();
            return;
          }

          setIsDictating(false);
          setIsTranscribing(true);

          void (async () => {
            try {
              const audioBase64 = await blobToBase64(fullBlob);
              const { data } = await apiClient.post<DictateHttpResponse>(
                `/organizations/${orgId}/ai/dictate`,
                {
                  audioBase64,
                  audioMimeType: mimeType,
                  draftPrefix: draftPrefix ?? '',
                  contextHints: contextHints ?? [],
                },
                { timeout: 30000 },
              );
              const cleaned = data.transcript?.trim() ?? '';
              if (cleaned) {
                onTranscriptUpdate(cleaned, true);
              }
            } catch (err) {
              onError?.(extractErrorMessage(err));
            } finally {
              cleanup();
            }
          })();
        };

        startedAtMsRef.current = Date.now();
        setRecordingSeconds(0);
        elapsedTimerRef.current = window.setInterval(() => {
          setRecordingSeconds(
            Math.floor((Date.now() - startedAtMsRef.current) / 1000),
          );
        }, 500);

        setMediaRecorder(recorder);
        setIsDictating(true);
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
    [cleanup, isDictating, isTranscribing, stopElapsedTimer, stopTracks],
  );

  const stopDictation = useCallback(() => {
    if (stoppingRef.current) return;
    stoppingRef.current = true;

    const activeRecorder = recorderRef.current;
    if (activeRecorder && activeRecorder.state !== 'inactive') {
      activeRecorder.stop();
    } else {
      cleanup();
    }
  }, [cleanup]);

  const cancelDictation = useCallback(() => {
    cancelledRef.current = true;
    cleanup();
  }, [cleanup]);

  return {
    isDictating,
    isTranscribing,
    recordingSeconds,
    mediaRecorder,
    startDictation,
    stopDictation,
    cancelDictation,
  };
}
