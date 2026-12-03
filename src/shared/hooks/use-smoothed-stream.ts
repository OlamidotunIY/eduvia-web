import { useEffect, useState } from "react";

/**
 * Smoothly paces rapidly arriving SSE deltas onto screen so streamed responses
 * glide word-by-word instead of snapping in large bursts.
 * Initial non-streaming history messages render immediately at full length.
 */
export function useSmoothedStream(
  targetText: string,
  isStreaming: boolean,
): string {
  const [displayedLength, setDisplayedLength] = useState<number>(() =>
    isStreaming ? 0 : targetText.length,
  );

  useEffect(() => {
    const targetLen = targetText.length;
    if (displayedLength === targetLen) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    const timer = window.setTimeout(() => {
      rafId = window.requestAnimationFrame(() => {
        if (prefersReducedMotion) {
          setDisplayedLength(targetLen);
          return;
        }
        setDisplayedLength((prev) => {
          if (prev > targetLen) {
            return Math.min(targetLen, 2);
          }
          const remaining = targetLen - prev;
          if (remaining <= 0) return prev;
          const step = isStreaming
            ? Math.max(1, Math.min(12, Math.ceil(remaining * 0.05)))
            : Math.max(3, Math.min(20, Math.ceil(remaining * 0.14)));
          return Math.min(targetLen, prev + step);
        });
      });
    }, 24);

    return () => {
      window.clearTimeout(timer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [displayedLength, isStreaming, targetText]);

  return targetText.slice(0, displayedLength);
}
