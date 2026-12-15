import { useEffect } from "react";
import type { BoardCanvasStroke } from "@/shared/domain";
import type { BoardToolId } from "../../../application/store/board-session.store";

const KEY_TO_TOOL: Record<string, BoardToolId> = {
  v: "pointer",
  l: "select",
  h: "hand",
  p: "pen",
  e: "eraser",
  s: "shape",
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
  onDuplicateSelection: () => void;
  onCopySelection: () => void;
  onCutSelection: () => void;
  onPasteClipboard: () => void;
  onClearSelection: () => void;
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
  onDuplicateSelection,
  onCopySelection,
  onCutSelection,
  onPasteClipboard,
  onClearSelection,
  onStrokesReplaced,
}: UseBoardKeyboardShortcutsParams) {
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target.isContentEditable
      ) {
        return true;
      }
      if (target.getAttribute("role") === "textbox") return true;
      return Boolean(
        target.closest(
          '.monaco-editor, .xterm, [data-board-interactive="true"]',
        ),
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;

      if (e.code === "Space") {
        e.preventDefault();
        setSpacePressed(true);
        return;
      }

      if (e.key === "Escape" && selectedIds.size > 0) {
        onClearSelection();
        return;
      }

      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) onRedo();
        else onUndo();
        return;
      }

      if (mod && key === "y") {
        e.preventDefault();
        onRedo();
        return;
      }

      if (mod && key === "c" && selectedIds.size > 0) {
        e.preventDefault();
        onCopySelection();
        return;
      }

      if (mod && key === "x" && canEdit && selectedIds.size > 0) {
        e.preventDefault();
        onCutSelection();
        return;
      }

      if (mod && key === "v" && canEdit) {
        e.preventDefault();
        onPasteClipboard();
        return;
      }

      if (mod && key === "d" && canEdit && selectedIds.size > 0) {
        e.preventDefault();
        onDuplicateSelection();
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
        onClearSelection();
        onStrokesReplaced(next);
        return;
      }

      const mapped = KEY_TO_TOOL[key];
      if (mapped && !mod && !e.altKey) {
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
    onClearSelection,
    onCopySelection,
    onCutSelection,
    onDuplicateSelection,
    onPasteClipboard,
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
