/**
 * Formats a diagram angle variable for clean textbook display on geometry shapes.
 *
 * Angles are always displayed strictly as `<value>°` (never `θ = 32` or `32 degrees`).
 * Trailing unit words such as `degree`, `degrees`, `deg`, or duplicate `°` symbols are
 * stripped before appending a single degree sign. When the variable has no assigned value
 * yet, the raw Greek symbol (e.g., `θ` or `φ`) is returned directly as the placeholder.
 */
export function formatAngleDisplay(
  symbol: string,
  variables: Record<string, string>,
): string {
  const raw = variables[symbol]?.trim(); // Look up and trim any teacher-entered value for this angle symbol.
  if (!raw) return symbol; // Show the placeholder symbol when no angle value has been set yet.
  const cleaned = raw.replace(/\s*(degrees?|deg|°)\s*$/i, "").trim(); // Remove trailing degree words or duplicate symbols.
  return cleaned ? `${cleaned}°` : symbol; // Return "<value>°", or fall back to symbol if input was only units.
}
