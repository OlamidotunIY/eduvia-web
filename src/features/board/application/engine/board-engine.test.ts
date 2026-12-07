import { describe, expect, it } from "vitest";
import {
  BoardHistoryManager,
  clampZoom,
  computeFitViewport,
  findTopmostStrokeAt,
  screenToWorld,
  selectStrokesInRect,
  translateStroke,
  worldToScreen,
  zoomAtPoint,
} from "./index";

describe("Board Engine (viewport-transform, history-manager, selection-controller)", () => {
  it("converts screenToWorld and worldToScreen losslessly", () => {
    const vp = { panX: 120, panY: -45, zoom: 1.5 };
    const world = screenToWorld({ x: 420, y: 255 }, vp);
    expect(world).toEqual({ x: 200, y: 200 });
    expect(worldToScreen(world, vp)).toEqual({ x: 420, y: 255 });
  });

  it("keeps cursor world point stationary during zoomAtPoint", () => {
    const vp = { panX: 50, panY: 30, zoom: 1 };
    const cursor = { x: 300, y: 200 };
    const worldBefore = screenToWorld(cursor, vp);
    const nextVp = zoomAtPoint(vp, cursor, 2);
    const worldAfter = screenToWorld(cursor, nextVp);
    expect(worldAfter.x).toBeCloseTo(worldBefore.x, 5);
    expect(worldAfter.y).toBeCloseTo(worldBefore.y, 5);
    expect(clampZoom(99)).toBe(4);
    expect(clampZoom(0.01)).toBe(0.25);
  });

  it("computes fit viewport centered on content bounds", () => {
    const vp = computeFitViewport(
      { minX: 0, minY: 0, maxX: 400, maxY: 200 },
      { width: 800, height: 600 },
    );
    expect(vp.zoom).toBeGreaterThan(0);
    const center = worldToScreen({ x: 200, y: 100 }, vp);
    expect(center.x).toBeCloseTo(400, 3);
    expect(center.y).toBeCloseTo(300, 3);
  });

  it("manages deterministic undo/redo stacks in BoardHistoryManager", () => {
    const mgr = new BoardHistoryManager<string[]>(["a"]);
    expect(mgr.canUndo).toBe(false);
    mgr.push(["a", "b"]);
    mgr.push(["a", "b", "c"]);
    expect(mgr.canUndo).toBe(true);
    expect(mgr.undo()).toEqual(["a", "b"]);
    expect(mgr.canRedo).toBe(true);
    expect(mgr.redo()).toEqual(["a", "b", "c"]);
  });

  it("hit-tests, marquee-selects, and translates strokes accurately", () => {
    const stroke = {
      id: "s1",
      points: [
        { x: 10, y: 10 },
        { x: 110, y: 10 },
      ],
      colorIndex: 0,
      strokeWidth: 3,
      isHighlighter: false,
    };
    expect(findTopmostStrokeAt({ x: 60, y: 12 }, [stroke])?.id).toBe("s1");
    expect(findTopmostStrokeAt({ x: 60, y: 80 }, [stroke])).toBeNull();
    expect(
      selectStrokesInRect({ minX: 0, minY: 0, maxX: 50, maxY: 50 }, [stroke]),
    ).toEqual(["s1"]);
    const moved = translateStroke(stroke, 25, -5);
    expect(moved.points[0]).toEqual({ x: 35, y: 5 });
  });
});
