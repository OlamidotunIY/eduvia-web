/**
 * Formats a diagram side-length or radius variable for clean textbook display.
 *
 * Pure numeric entries automatically receive the diagram's default unit (e.g., `cm`),
 * producing crisp labels like `12 cm` without redundant variable prefixes (`b = 12`).
 * Entries that already include custom units or algebraic expressions (e.g., `5 m`, `2x + 1`)
 * are preserved verbatim. Unset variables display their bare symbol (`a`, `b`, `c`, `r`).
 */
export function formatLengthDisplay(
  symbol: string,
  variables: Record<string, string>,
  defaultUnit = "cm",
): string {
  const raw = variables[symbol]?.trim(); // Read and trim the assigned value for this side/length symbol.
  if (!raw) return symbol; // Return the bare variable symbol when no value is defined.
  if (/^-?\d+(?:\.\d+)?$/.test(raw)) { // Detect plain numeric strings that lack an explicit unit.
    return defaultUnit ? `${raw} ${defaultUnit}` : raw; // Append defaultUnit when configured, else keep raw number.
  }
  return raw; // Preserve custom units (e.g., "5 m") or algebraic expressions untouched.
}
