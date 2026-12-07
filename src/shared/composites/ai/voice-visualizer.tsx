import { useEffect, useRef } from "react";
import WaveSurfer from "wavesurfer.js";
import RecordPlugin from "wavesurfer.js/dist/plugins/record.esm.js";
import { cn } from "cn";

interface VoiceVisualizerProps {
  /** Active MediaRecorder instance whose MediaStream is visualized in real time. */
  mediaRecorder: MediaRecorder | null;
  /** Elapsed recording time in whole seconds. */
  elapsedSeconds?: number;
  /** True after recording stops while audio is being transcribed. */
  isTranscribing?: boolean;
  className?: string;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Full-width real-time scrolling audio waveform powered by `wavesurfer.js`,
 * rendered inside the composer input area during voice recording and transcription.
 */
export function VoiceVisualizer({
  mediaRecorder,
  elapsedSeconds = 0,
  isTranscribing = false,
  className,
}: VoiceVisualizerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const stream = mediaRecorder?.stream;
    if (!container || !stream || isTranscribing) return;

    const ws = WaveSurfer.create({
      container,
      waveColor: "#10b981",
      progressColor: "#10b981",
      cursorWidth: 0,
      height: 40,
      barWidth: 3,
      barGap: 3,
      barRadius: 3,
      interact: false,
    });

    const record = ws.registerPlugin(
      RecordPlugin.create({
        scrollingWaveform: true,
        scrollingWaveformWindow: 6,
        renderRecordedAudio: false,
      }),
    );

    const micStream = record.renderMicStream(stream);

    return () => {
      try {
        micStream.onDestroy();
      } catch {
        // Ignore already destroyed mic stream
      }
      ws.destroy();
    };
  }, [mediaRecorder, isTranscribing]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={
        isTranscribing
          ? "Transcribing recorded audio"
          : `Recording voice message, ${formatDuration(elapsedSeconds)}`
      }
      className={cn(
        "flex h-12 w-full items-center gap-3 px-4 pt-2 pb-1 select-none",
        className,
      )}
    >
      <div className="flex shrink-0 items-center gap-2">
        <span
          aria-hidden="true"
          className={cn(
            "size-2 rounded-full",
            isTranscribing
              ? "bg-primary/60 animate-pulse"
              : "bg-destructive animate-pulse",
          )}
        />
        <span className="min-w-[2.5rem] font-mono text-xs font-medium tabular-nums text-muted-foreground">
          {isTranscribing ? "AI" : formatDuration(elapsedSeconds)}
        </span>
      </div>

      <div className="flex h-10 min-w-0 flex-1 items-center overflow-hidden">
        {isTranscribing ? (
          <span className="text-sm text-muted-foreground animate-pulse">
            Transcribing and refining…
          </span>
        ) : (
          <div ref={containerRef} className="w-full" />
        )}
      </div>
    </div>
  );
}
