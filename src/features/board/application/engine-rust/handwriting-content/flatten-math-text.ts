/**
 * Strips inline LaTeX math delimiters (`$...$`, `\(...\)`) and converts common tokens
 * (`\theta`, `\frac{a}{b}`, `\sqrt{x}`, `^2`, `^\circ`) into clean Unicode prose via
 * Rust's `board-math::flatten_math_text`.
 */
import { requireRustBoardEngine } from "../runtime";

export function flattenMathText(input: string): string {
  return requireRustBoardEngine().flattenMath(input); // Delegate delimiter stripping and token normalization to Rust.
}
