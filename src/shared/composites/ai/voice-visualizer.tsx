import { cn } from "cn";

interface VoiceVisualizerProps {
  levels?: readonly [number, number, number];
  className?: string;
}

const DEFAULT_LEVELS: readonly [number, number, number] = [0.14, 0.14, 0.14];

/**
 * Compact 3-bar live microphone amplitude visualizer driven by time-domain RMS audio.
 */
export function VoiceVisualizer({
  levels = DEFAULT_LEVELS,
  className,
}: VoiceVisualizerProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex h-5 items-center justify-center gap-[3px]",
        className,
      )}
    >
      {levels.map((level, index) => {
        const clamped = Math.max(0.12, Math.min(1, level));
        const heightPx = Math.round(3 + clamped * 14);
        return (
          <span
            key={index}
            style={{ height: `${heightPx}px` }}
            className="w-[3px] rounded-full bg-current transition-[height] duration-75 ease-out will-change-[height]"
          />
        );
      })}
    </span>
  );
}
