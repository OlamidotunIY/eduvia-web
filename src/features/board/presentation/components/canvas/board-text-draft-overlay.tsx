import { worldToScreen, type Point2D, type ViewportState } from "../../../application/engine-switch";

export interface BoardTextDraft {
  world: Point2D;
  value: string;
}

interface BoardTextDraftOverlayProps {
  draft: BoardTextDraft | null;
  viewport: ViewportState;
  inkColor: string;
  onChange: (value: string) => void;
  onCommit: () => void;
  onCancel: () => void;
}

export function BoardTextDraftOverlay({
  draft,
  viewport,
  inkColor,
  onChange,
  onCommit,
  onCancel,
}: BoardTextDraftOverlayProps) {
  if (!draft) return null;
  const screen = worldToScreen(draft.world, viewport);

  return (
    <textarea
      autoFocus
      rows={2}
      value={draft.value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onCommit}
      onKeyDown={(e) => {
        if (e.key === "Escape") onCancel();
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          onCommit();
        }
      }}
      placeholder="Type text…"
      style={{
        left: screen.x,
        top: screen.y,
        color: inkColor,
      }}
      className="absolute z-20 min-w-44 rounded-lg border border-primary/50 bg-background/90 px-2 py-1 text-sm font-medium shadow-md outline-none"
    />
  );
}
