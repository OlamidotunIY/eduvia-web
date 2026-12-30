/**
 * Purpose:
 *   Renders a PDF document directly onto the lesson board canvas as a borderless,
 *   flat paper sheet using `pdfjs-dist` (no card container, no gray iframe chrome).
 *
 * Responsibilities:
 *   - Loads the PDF from `url` via the bundled `pdf.worker.min.mjs` worker.
 *   - Renders the active page onto a crisp HiDPI `<canvas>` sized to `width`.
 *   - Exposes minimal floating controls on hover (or faint pin badge when pinned):
 *     page navigation (`< 1 / N >`), Pin/Unpin, Open in new tab, and Delete.
 *
 * What it deliberately does NOT do:
 *   - Does not wrap the PDF in a bordered card or persistent header bar.
 *   - Does not mutate board persistence directly (delegates via callbacks).
 */

import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
  Pin,
  PinOff,
  Trash2,
} from "lucide-react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { MediaObject } from "@/shared/domain";
import { Button } from "@/shared/ui/button";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface BoardPdfSurfaceProps {
  media: MediaObject;
  width: number;
  canEdit: boolean;
  onTogglePin?: () => void;
  onDelete?: () => void;
  dragHandle?: ReactNode;
  resizeHandle?: ReactNode;
}

export function BoardPdfSurface({
  media,
  width,
  canEdit,
  onTogglePin,
  onDelete,
  dragHandle,
  resizeHandle,
}: BoardPdfSurfaceProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const isPinned = Boolean(media.pinned);

  // Load PDF document once per URL change.
  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);
    setPageNumber(1);
    setPageCount(0);

    const loadingTask = pdfjsLib.getDocument({ url: media.url });
    loadingTask.promise
      .then((doc) => {
        if (cancelled) {
          void doc.destroy();
          return;
        }
        pdfDocRef.current = doc;
        setPageCount(doc.numPages);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : "Could not load PDF.");
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
      void loadingTask.destroy();
      const doc = pdfDocRef.current;
      pdfDocRef.current = null;
      if (doc) void doc.destroy();
    };
  }, [media.url]);

  // Render active page cleanly onto the borderless canvas whenever page or width changes.
  useEffect(() => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas || pageCount === 0) return;

    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    doc
      .getPage(Math.min(Math.max(1, pageNumber), pageCount))
      .then((page) => {
        if (cancelled) return;
        const baseViewport = page.getViewport({ scale: 1 });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetCssW = Math.max(240, width);
        const cssScale = targetCssW / baseViewport.width;
        const viewport = page.getViewport({ scale: cssScale * dpr });
        const targetCssH = baseViewport.height * cssScale;

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        canvas.style.width = `${targetCssW}px`;
        canvas.style.height = `${targetCssH}px`;

        renderTask = page.render({ canvas, viewport });
        return renderTask.promise;
      })
      .catch(() => {
        // Ignore cancelled render task noise during rapid resize/page flips.
      });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pageNumber, pageCount, width]);

  return (
    <div className="relative w-full select-none">
      {/* Subtle floating drag handle when unpinned */}
      {!isPinned ? dragHandle : null}

      {/* Minimal floating controls pill — shown on hover (or subtle pin icon when pinned) */}
      <div
        className={
          isPinned
            ? "absolute top-2 right-2 z-20 flex items-center gap-0.5 rounded-full bg-background/85 px-1.5 py-0.5 text-[11px] shadow-sm backdrop-blur-sm transition-opacity opacity-70 group-hover:opacity-100"
            : "absolute top-2 right-2 z-20 flex items-center gap-0.5 rounded-full bg-background/85 px-1.5 py-0.5 text-[11px] shadow-sm backdrop-blur-sm transition-opacity opacity-0 group-hover:opacity-100"
        }
      >
        {pageCount > 1 ? (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              disabled={pageNumber <= 1}
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
              aria-label="Previous PDF page"
              className="size-6 rounded-full"
            >
              <ChevronLeft className="size-3.5" />
            </Button>
            <span className="px-1 font-medium tabular-nums text-foreground">
              {pageNumber}/{pageCount}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              disabled={pageNumber >= pageCount}
              onClick={() => setPageNumber((p) => Math.min(pageCount, p + 1))}
              aria-label="Next PDF page"
              className="size-6 rounded-full"
            >
              <ChevronRight className="size-3.5" />
            </Button>
          </>
        ) : null}

        {canEdit && onTogglePin ? (
          <Button
            type="button"
            variant={isPinned ? "secondary" : "ghost"}
            size="icon-xs"
            onClick={onTogglePin}
            title={isPinned ? "Unpin PDF" : "Pin PDF to board"}
            aria-label={isPinned ? "Unpin PDF" : "Pin PDF to board"}
            className="size-6 rounded-full"
          >
            {isPinned ? (
              <PinOff className="size-3 text-primary" />
            ) : (
              <Pin className="size-3" />
            )}
          </Button>
        ) : isPinned ? (
          <span
            title="Pinned on this board"
            className="inline-flex size-6 items-center justify-center text-primary"
          >
            <Pin className="size-3" />
          </span>
        ) : null}

        <a
          href={media.url}
          target="_blank"
          rel="noreferrer"
          title={`Open ${media.filename}`}
          aria-label={`Open ${media.filename}`}
          className="grid size-6 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ExternalLink className="size-3" />
        </a>

        {canEdit && onDelete && !isPinned ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={onDelete}
            title="Remove PDF"
            aria-label="Remove PDF"
            className="size-6 rounded-full text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="size-3" />
          </Button>
        ) : null}
      </div>

      {/* Pure borderless PDF page surface directly on the board */}
      {isLoading ? (
        <div
          style={{ width, height: Math.round(width * 1.29) }}
          className="flex items-center justify-center bg-white/95 text-xs text-muted-foreground shadow-sm"
        >
          <Loader2 className="mr-2 size-4 animate-spin" />
          <span>Loading PDF…</span>
        </div>
      ) : loadError ? (
        <div
          style={{ width }}
          className="flex flex-col items-center justify-center gap-2 bg-white/95 px-4 py-10 text-center text-xs text-muted-foreground shadow-sm"
        >
          <span className="font-medium text-foreground">{media.filename}</span>
          <span>{loadError}</span>
          <a
            href={media.url}
            target="_blank"
            rel="noreferrer"
            className="underline text-primary"
          >
            Open PDF directly
          </a>
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          className="block bg-white shadow-sm"
        />
      )}

      {/* Subtle corner resize handle when unpinned */}
      {!isPinned ? resizeHandle : null}
    </div>
  );
}
