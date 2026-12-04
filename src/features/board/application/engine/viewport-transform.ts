export interface ViewportState {
  panX: number;
  panY: number;
  zoom: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export const MIN_BOARD_ZOOM = 0.25;
export const MAX_BOARD_ZOOM = 4;

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1;
  return Math.min(MAX_BOARD_ZOOM, Math.max(MIN_BOARD_ZOOM, zoom));
}

export function screenToWorld(
  screenPoint: Point2D,
  viewport: ViewportState,
): Point2D {
  const safeZoom = clampZoom(viewport.zoom);
  return {
    x: (screenPoint.x - viewport.panX) / safeZoom,
    y: (screenPoint.y - viewport.panY) / safeZoom,
  };
}

export function worldToScreen(
  worldPoint: Point2D,
  viewport: ViewportState,
): Point2D {
  const safeZoom = clampZoom(viewport.zoom);
  return {
    x: worldPoint.x * safeZoom + viewport.panX,
    y: worldPoint.y * safeZoom + viewport.panY,
  };
}

/**
 * Zooms smoothly around a specific screen-space anchor (e.g. cursor position)
 * so the world point under the cursor stays stationary.
 */
export function zoomAtPoint(
  viewport: ViewportState,
  anchorScreen: Point2D,
  nextZoomRaw: number,
): ViewportState {
  const nextZoom = clampZoom(nextZoomRaw);
  const worldBefore = screenToWorld(anchorScreen, viewport);
  return {
    zoom: nextZoom,
    panX: anchorScreen.x - worldBefore.x * nextZoom,
    panY: anchorScreen.y - worldBefore.y * nextZoom,
  };
}

export function computeFitViewport(
  contentBounds: { minX: number; minY: number; maxX: number; maxY: number },
  containerSize: { width: number; height: number },
  padding = 48,
): ViewportState {
  const contentW = Math.max(1, contentBounds.maxX - contentBounds.minX);
  const contentH = Math.max(1, contentBounds.maxY - contentBounds.minY);
  const availW = Math.max(1, containerSize.width - padding * 2);
  const availH = Math.max(1, containerSize.height - padding * 2);
  const zoom = clampZoom(Math.min(availW / contentW, availH / contentH, 1.25));
  const centerX = (contentBounds.minX + contentBounds.maxX) / 2;
  const centerY = (contentBounds.minY + contentBounds.maxY) / 2;

  return {
    zoom,
    panX: containerSize.width / 2 - centerX * zoom,
    panY: containerSize.height / 2 - centerY * zoom,
  };
}
