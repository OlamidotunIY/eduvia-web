import { cn } from "cn";

interface VoiceVisualizerProps {
  /** Normalized 0..1 audio RMS samples scrolling left-to-right. */
  bars: readonly number[];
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
 * Full-width live audio waveform visualization rendered inside the composer
 * input area during voice recording and transcription.
 */
export function VoiceVisualizer({
  bars,
  elapsedSeconds = 0,
  isTranscribing = false,
  className,
}: VoiceVisualizerProps) {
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

      {isTranscribing ? (
        <div className="flex flex-1 items-center gap-2 text-sm text-muted-foreground">
          <span className="animate-pulse">Transcribing and refining…</span>
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="flex h-8 flex-1 items-center justify-between gap-[3px] overflow-hidden"
        >
          {bars.map((level, index) => {
            const clamped = Math.max(0.08, Math.min(1, level));
            const heightPx = Math.round(4 + clamped * 26);
            return (
              <span
                key={index}
                className="w-[3px] shrink-0 rounded-full bg-primary transition-[height,opacity] duration-75 ease-out"
                style={{
                  height: `${heightPx}px`,
                  opacity: Number((0.3 + clamped * 0.7).toFixed(2)),
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
