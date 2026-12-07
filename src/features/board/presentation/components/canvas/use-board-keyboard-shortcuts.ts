import { useEffect } from "react";
import type { BoardCanvasStroke } from "@/shared/domain";
import type { BoardToolId } from "../../../application/store/board-session.store";

const KEY_TO_TOOL: Record<string, BoardToolId> = {
  v: "select",
  h: "hand",
  p: "pen",
  m: "highlighter",
  e: "eraser",
  l: "line",
  a: "arrow",
  r: "rectangle",
  o: "circle",
  t: "text",
};

interface UseBoardKeyboardShortcutsParams {
  canEdit: boolean;
  selectedIds: Set<string>;
  strokesRef: React.RefObject<BoardCanvasStroke[]>;
  setSpacePressed: (pressed: boolean) => void;
  setSelectedIds: (ids: Set<string>) => void;
  setActiveTool: (tool: BoardToolId) => void;
  onUndo: () => void;
  onRedo: () => void;
  onStrokesReplaced: (strokes: BoardCanvasStroke[]) => void;
}

export function useBoardKeyboardShortcuts({
  canEdit,
  selectedIds,
  strokesRef,
  setSpacePressed,
  setSelectedIds,
  setActiveTool,
  onUndo,
  onRedo,
  onStrokesReplaced,
}: UseBoardKeyboardShortcutsParams) {
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) =>
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLElement && target.isContentEditable);

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;

      if (e.code === "Space") {
        e.preventDefault();
        setSpacePressed(true);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) onRedo();
        else onUndo();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        onRedo();
        return;
      }

      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        canEdit &&
        selectedIds.size > 0
      ) {
        e.preventDefault();
        const next = strokesRef.current.filter((s) => !selectedIds.has(s.id));
        setSelectedIds(new Set());
        onStrokesReplaced(next);
        return;
      }

      const mapped = KEY_TO_TOOL[e.key.toLowerCase()];
      if (mapped && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setActiveTool(mapped);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpacePressed(false);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [
    canEdit,
    onRedo,
    onStrokesReplaced,
    onUndo,
    selectedIds,
    setActiveTool,
    setSelectedIds,
    setSpacePressed,
    strokesRef,
  ]);
}
