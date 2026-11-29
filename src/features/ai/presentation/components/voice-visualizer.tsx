import { cn } from 'cn';

interface VoiceVisualizerProps {
  levels?: readonly [number, number, number, number];
  className?: string;
}

const DEFAULT_LEVELS: readonly [number, number, number, number] = [
  0.22, 0.34, 0.26, 0.2,
];

/**
 * Compact 4-bar live microphone level visualizer used inside the dictation toggle button.
 */
export function VoiceVisualizer({
  levels = DEFAULT_LEVELS,
  className,
}: VoiceVisualizerProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex h-4 items-center justify-center gap-[2.5px]',
        className,
      )}
    >
      {levels.map((level, index) => {
        const clamped = Math.max(0.18, Math.min(1, level));
        const heightPx = Math.round(3 + clamped * 11);
        return (
          <span
            key={index}
            style={{ height: `${heightPx}px` }}
            className="w-[2.5px] rounded-full bg-current transition-[height] duration-100 ease-out will-change-[height]"
          />
        );
      })}
    </span>
  );
}
