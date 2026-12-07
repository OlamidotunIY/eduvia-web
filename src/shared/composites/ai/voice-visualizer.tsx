import { useEffect, useRef, useState } from "react";
import { LiveAudioVisualizer } from "react-audio-visualize";
import { cn } from "cn";

interface VoiceVisualizerProps {
  /** Active MediaRecorder instance being visualized in real time. */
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
 * Full-width real Canvas audio visualizer powered by `react-audio-visualize`,
 * rendered inside the composer input area during voice recording and transcription.
 */
export function VoiceVisualizer({
  mediaRecorder,
  elapsedSeconds = 0,
  isTranscribing = false,
  className,
}: VoiceVisualizerProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canvasWidth, setCanvasWidth] = useState(480);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => {
      const next = Math.max(120, Math.floor(el.getBoundingClientRect().width));
      setCanvasWidth(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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

      <div
        ref={trackRef}
        className="flex h-10 min-w-0 flex-1 items-center overflow-hidden"
      >
        {isTranscribing ? (
          <span className="text-sm text-muted-foreground animate-pulse">
            Transcribing and refining…
          </span>
        ) : mediaRecorder ? (
          <LiveAudioVisualizer
            mediaRecorder={mediaRecorder}
            width={canvasWidth}
            height={40}
            barWidth={3}
            gap={3}
            barColor="#10b981"
            backgroundColor="transparent"
            fftSize={512}
            minDecibels={-75}
            maxDecibels={-15}
            smoothingTimeConstant={0.65}
          />
        ) : null}
      </div>
    </div>
  );
}
