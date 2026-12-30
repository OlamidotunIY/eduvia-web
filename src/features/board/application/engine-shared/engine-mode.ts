/**
 * Purpose:
 *   Central runtime switch choosing between the Rust/WASM board engine (`"rust"`)
 *   and the preserved legacy TypeScript board engine (`"legacy"`).
 *
 * Responsibilities:
 *   - Read `VITE_BOARD_ENGINE` at build time, with optional `localStorage` override
 *     (`eduvia.boardEngine`) for instant live rollback/testing without rebuilding.
 *
 * Non-responsibilities:
 *   - Does not load the WASM module itself (handled by `engine-rust/runtime.ts`).
 *
 * Collaborators:
 *   - `application/engine-switch.ts`
 */
export type BoardEngineMode = "rust" | "legacy";

const STORAGE_KEY = "eduvia.boardEngine";

function parseMode(raw: unknown): BoardEngineMode | null {
  if (raw === "rust" || raw === "legacy") return raw;
  return null;
}

/**
 * Resolves the active board engine mode:
 *   1. `localStorage["eduvia.boardEngine"]` override (useful for QA rollback)
 *   2. `import.meta.env.VITE_BOARD_ENGINE` (`"rust"` | `"legacy"`)
 *   3. Default `"rust"` (automatically falls back to legacy before WASM finishes init).
 */
export function getActiveBoardEngineMode(): BoardEngineMode {
  if (typeof window !== "undefined") {
    try {
      const override = parseMode(window.localStorage.getItem(STORAGE_KEY));
      if (override) return override;
    } catch {
      // Ignore storage access errors in restricted browsing modes.
    }
  }
  const fromEnv = parseMode(import.meta.env.VITE_BOARD_ENGINE);
  return fromEnv ?? "rust";
}

/**
 * Persists a runtime engine override (`"rust"` or `"legacy"`), or clears it when `null`.
 */
export function setActiveBoardEngineMode(mode: BoardEngineMode | null): void {
  if (typeof window === "undefined") return;
  try {
    if (mode === null) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, mode);
    }
  } catch {
    // Ignore storage access errors.
  }
}
