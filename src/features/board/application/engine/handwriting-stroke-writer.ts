import type {
  BoardCanvasPoint,
  BoardCanvasStroke,
  BoardDiagramMeta,
  BoardSurfaceStyle,
  GraphObject,
  QuestionBoardDiagramSpec,
  QuestionBoardPayload,
  QuestionOption,
  WhiteboardObject,
} from "@/shared/domain";
import { findPlacementViaEngine } from "./board-engine.adapter";
import type { ViewportState } from "./viewport-transform";

/**
 * Pluggable handwriting style contract.
 * Currently ships with a crisp default teacher neat-print style;
 * when the full board engine is built, multiple teacher-selectable
 * handwritings can register against this exact interface.
 */
export interface HandwritingStyle {
  id: string;
  name: string;
  /** Horizontal shear applied per unit of height (positive leans right like natural handwriting) */
  slant: number;
  /** Default stroke width in world px */
  strokeWidth: number;
  /** Subtle organic hand-tremor amplitude in world px */
  jitter: number;
  /** Character advance multiplier relative to fontSize */
  charAdvance: number;
  /** Line height multiplier relative to fontSize */
  lineHeight: number;
  /** Word space width multiplier relative to fontSize */
  spaceWidth: number;
}

export const DEFAULT_HANDWRITING_STYLE: HandwritingStyle = {
  id: "eduvia-teacher-print-v1",
  name: "Teacher Print (Default)",
  slant: 0.05,
  strokeWidth: 1.85,
  jitter: 0.08,
  charAdvance: 0.72,
  lineHeight: 1.72,
  spaceWidth: 0.56,
};

type Polyline = Array<[number, number]>;
type GlyphStrokes = Polyline[];

/**
 * Single-stroke vector glyph dictionary in normalized [0..1] x [0..1] box
 * (cap top ≈ 0.08, x-height ≈ 0.38, baseline ≈ 0.78, descender ≈ 1.00).
 */
const VECTOR_GLYPHS: Record<string, GlyphStrokes> = {
  // Uppercase A-Z
  A: [
    [[0.08, 0.78], [0.46, 0.08], [0.84, 0.78]],
    [[0.22, 0.54], [0.70, 0.54]],
  ],
  B: [
    [[0.14, 0.08], [0.14, 0.78]],
    [[0.14, 0.08], [0.58, 0.08], [0.74, 0.16], [0.74, 0.32], [0.58, 0.42], [0.14, 0.42]],
    [[0.58, 0.42], [0.78, 0.50], [0.78, 0.68], [0.58, 0.78], [0.14, 0.78]],
  ],
  C: [
    [[0.80, 0.20], [0.64, 0.08], [0.36, 0.08], [0.16, 0.24], [0.14, 0.54], [0.28, 0.74], [0.58, 0.78], [0.80, 0.66]],
  ],
  D: [
    [[0.14, 0.08], [0.14, 0.78]],
    [[0.14, 0.08], [0.52, 0.08], [0.74, 0.22], [0.78, 0.44], [0.72, 0.66], [0.52, 0.78], [0.14, 0.78]],
  ],
  E: [
    [[0.16, 0.08], [0.16, 0.78]],
    [[0.16, 0.08], [0.78, 0.08]],
    [[0.16, 0.42], [0.66, 0.42]],
    [[0.16, 0.78], [0.80, 0.78]],
  ],
  F: [
    [[0.16, 0.08], [0.16, 0.78]],
    [[0.16, 0.08], [0.78, 0.08]],
    [[0.16, 0.44], [0.64, 0.44]],
  ],
  G: [
    [[0.80, 0.20], [0.62, 0.08], [0.34, 0.08], [0.16, 0.24], [0.14, 0.56], [0.30, 0.76], [0.62, 0.78], [0.80, 0.64], [0.80, 0.46], [0.50, 0.46]],
  ],
  H: [
    [[0.16, 0.08], [0.16, 0.78]],
    [[0.78, 0.08], [0.78, 0.78]],
    [[0.16, 0.42], [0.78, 0.42]],
  ],
  I: [
    [[0.26, 0.08], [0.68, 0.08]],
    [[0.47, 0.08], [0.47, 0.78]],
    [[0.26, 0.78], [0.68, 0.78]],
  ],
  J: [
    [[0.24, 0.08], [0.74, 0.08]],
    [[0.58, 0.08], [0.58, 0.60], [0.48, 0.76], [0.28, 0.78], [0.14, 0.66]],
  ],
  K: [
    [[0.16, 0.08], [0.16, 0.78]],
    [[0.76, 0.08], [0.18, 0.46], [0.80, 0.78]],
  ],
  L: [
    [[0.16, 0.08], [0.16, 0.78], [0.78, 0.78]],
  ],
  M: [
    [[0.10, 0.78], [0.14, 0.08], [0.48, 0.54], [0.82, 0.08], [0.86, 0.78]],
  ],
  N: [
    [[0.16, 0.78], [0.16, 0.08], [0.78, 0.78], [0.78, 0.08]],
  ],
  O: [
    [[0.46, 0.08], [0.20, 0.20], [0.14, 0.44], [0.20, 0.68], [0.46, 0.78], [0.74, 0.68], [0.80, 0.44], [0.74, 0.20], [0.46, 0.08]],
  ],
  P: [
    [[0.16, 0.08], [0.16, 0.78]],
    [[0.16, 0.08], [0.60, 0.08], [0.76, 0.18], [0.76, 0.36], [0.60, 0.46], [0.16, 0.46]],
  ],
  Q: [
    [[0.46, 0.08], [0.20, 0.20], [0.14, 0.44], [0.20, 0.68], [0.46, 0.78], [0.74, 0.68], [0.80, 0.44], [0.74, 0.20], [0.46, 0.08]],
    [[0.56, 0.60], [0.84, 0.84]],
  ],
  R: [
    [[0.16, 0.08], [0.16, 0.78]],
    [[0.16, 0.08], [0.58, 0.08], [0.74, 0.18], [0.74, 0.34], [0.58, 0.44], [0.16, 0.44]],
    [[0.46, 0.44], [0.80, 0.78]],
  ],
  S: [
    [[0.76, 0.18], [0.58, 0.08], [0.30, 0.10], [0.18, 0.22], [0.24, 0.38], [0.64, 0.48], [0.78, 0.62], [0.66, 0.76], [0.36, 0.78], [0.16, 0.68]],
  ],
  T: [
    [[0.10, 0.08], [0.86, 0.08]],
    [[0.48, 0.08], [0.48, 0.78]],
  ],
  U: [
    [[0.16, 0.08], [0.16, 0.56], [0.28, 0.74], [0.48, 0.78], [0.68, 0.74], [0.78, 0.56], [0.78, 0.08]],
  ],
  V: [
    [[0.12, 0.08], [0.48, 0.78], [0.84, 0.08]],
  ],
  W: [
    [[0.08, 0.08], [0.26, 0.78], [0.48, 0.34], [0.70, 0.78], [0.88, 0.08]],
  ],
  X: [
    [[0.14, 0.08], [0.80, 0.78]],
    [[0.80, 0.08], [0.14, 0.78]],
  ],
  Y: [
    [[0.14, 0.08], [0.48, 0.44], [0.82, 0.08]],
    [[0.48, 0.44], [0.48, 0.78]],
  ],
  Z: [
    [[0.16, 0.08], [0.80, 0.08], [0.16, 0.78], [0.82, 0.78]],
  ],

  // Lowercase a-z
  a: [
    [[0.22, 0.44], [0.44, 0.36], [0.68, 0.42], [0.72, 0.78]],
    [[0.70, 0.54], [0.40, 0.52], [0.18, 0.62], [0.22, 0.76], [0.50, 0.78], [0.72, 0.68]],
  ],
  b: [
    [[0.18, 0.08], [0.18, 0.78]],
    [[0.18, 0.48], [0.44, 0.36], [0.70, 0.44], [0.74, 0.62], [0.60, 0.76], [0.34, 0.78], [0.18, 0.68]],
  ],
  c: [
    [[0.74, 0.44], [0.54, 0.36], [0.28, 0.42], [0.18, 0.58], [0.28, 0.74], [0.54, 0.78], [0.76, 0.70]],
  ],
  d: [
    [[0.74, 0.08], [0.74, 0.78]],
    [[0.74, 0.48], [0.48, 0.36], [0.22, 0.44], [0.18, 0.62], [0.32, 0.76], [0.58, 0.78], [0.74, 0.68]],
  ],
  e: [
    [[0.18, 0.56], [0.74, 0.54], [0.70, 0.40], [0.46, 0.36], [0.22, 0.46], [0.18, 0.64], [0.34, 0.78], [0.66, 0.76]],
  ],
  f: [
    [[0.68, 0.14], [0.52, 0.08], [0.38, 0.18], [0.36, 0.78]],
    [[0.18, 0.40], [0.64, 0.40]],
  ],
  g: [
    [[0.72, 0.40], [0.48, 0.36], [0.22, 0.44], [0.20, 0.62], [0.36, 0.74], [0.60, 0.72], [0.72, 0.58]],
    [[0.72, 0.38], [0.72, 0.88], [0.56, 1.00], [0.28, 0.98], [0.18, 0.90]],
  ],
  h: [
    [[0.18, 0.08], [0.18, 0.78]],
    [[0.18, 0.50], [0.42, 0.36], [0.68, 0.42], [0.74, 0.58], [0.74, 0.78]],
  ],
  i: [
    [[0.46, 0.38], [0.46, 0.78]],
    [[0.45, 0.20], [0.48, 0.23]],
  ],
  j: [
    [[0.56, 0.38], [0.56, 0.88], [0.44, 1.00], [0.24, 0.98]],
    [[0.55, 0.20], [0.58, 0.23]],
  ],
  k: [
    [[0.18, 0.08], [0.18, 0.78]],
    [[0.72, 0.38], [0.20, 0.58], [0.76, 0.78]],
  ],
  l: [
    [[0.44, 0.08], [0.44, 0.74], [0.56, 0.78]],
  ],
  m: [
    [[0.10, 0.38], [0.10, 0.78]],
    [[0.10, 0.48], [0.28, 0.36], [0.46, 0.46], [0.46, 0.78]],
    [[0.46, 0.48], [0.64, 0.36], [0.84, 0.46], [0.84, 0.78]],
  ],
  n: [
    [[0.18, 0.38], [0.18, 0.78]],
    [[0.18, 0.48], [0.42, 0.36], [0.70, 0.44], [0.74, 0.78]],
  ],
  o: [
    [[0.46, 0.36], [0.22, 0.46], [0.18, 0.62], [0.32, 0.76], [0.58, 0.76], [0.74, 0.62], [0.70, 0.44], [0.46, 0.36]],
  ],
  p: [
    [[0.18, 0.38], [0.18, 1.00]],
    [[0.18, 0.48], [0.44, 0.36], [0.70, 0.44], [0.74, 0.62], [0.58, 0.76], [0.32, 0.78], [0.18, 0.68]],
  ],
  q: [
    [[0.72, 0.38], [0.72, 1.00]],
    [[0.72, 0.48], [0.48, 0.36], [0.22, 0.44], [0.18, 0.62], [0.34, 0.76], [0.60, 0.76], [0.72, 0.66]],
  ],
  r: [
    [[0.22, 0.38], [0.22, 0.78]],
    [[0.22, 0.52], [0.42, 0.38], [0.68, 0.38]],
  ],
  s: [
    [[0.70, 0.42], [0.48, 0.36], [0.24, 0.42], [0.24, 0.52], [0.64, 0.60], [0.72, 0.70], [0.52, 0.78], [0.22, 0.74]],
  ],
  t: [
    [[0.42, 0.16], [0.42, 0.72], [0.56, 0.78], [0.70, 0.74]],
    [[0.22, 0.38], [0.66, 0.38]],
  ],
  u: [
    [[0.18, 0.38], [0.18, 0.64], [0.30, 0.76], [0.54, 0.76], [0.72, 0.62]],
    [[0.72, 0.38], [0.72, 0.78]],
  ],
  v: [
    [[0.16, 0.38], [0.46, 0.78], [0.76, 0.38]],
  ],
  w: [
    [[0.10, 0.38], [0.26, 0.78], [0.46, 0.50], [0.66, 0.78], [0.84, 0.38]],
  ],
  x: [
    [[0.18, 0.38], [0.74, 0.78]],
    [[0.74, 0.38], [0.18, 0.78]],
  ],
  y: [
    [[0.18, 0.38], [0.46, 0.74]],
    [[0.76, 0.38], [0.34, 1.00]],
  ],
  z: [
    [[0.18, 0.38], [0.74, 0.38], [0.18, 0.78], [0.76, 0.78]],
  ],

  // Digits 0-9
  "0": [
    [[0.46, 0.08], [0.20, 0.22], [0.16, 0.46], [0.22, 0.70], [0.46, 0.78], [0.72, 0.68], [0.76, 0.44], [0.70, 0.20], [0.46, 0.08]],
  ],
  "1": [
    [[0.28, 0.22], [0.48, 0.08], [0.48, 0.78]],
    [[0.26, 0.78], [0.72, 0.78]],
  ],
  "2": [
    [[0.18, 0.24], [0.28, 0.12], [0.48, 0.08], [0.68, 0.14], [0.76, 0.28], [0.68, 0.42], [0.42, 0.60], [0.16, 0.78]],
    [[0.16, 0.78], [0.80, 0.78]],
  ],
  "3": [
    [[0.20, 0.18], [0.42, 0.08], [0.66, 0.14], [0.72, 0.28], [0.56, 0.40], [0.38, 0.42]],
    [[0.44, 0.42], [0.68, 0.48], [0.76, 0.62], [0.64, 0.76], [0.42, 0.78], [0.18, 0.70]],
  ],
  "4": [
    [[0.62, 0.08], [0.16, 0.54], [0.82, 0.54]],
    [[0.62, 0.08], [0.62, 0.78]],
  ],
  "5": [
    [[0.74, 0.08], [0.24, 0.08]],
    [[0.24, 0.08], [0.20, 0.40]],
    [[0.20, 0.40], [0.44, 0.34], [0.68, 0.42], [0.76, 0.58], [0.64, 0.74], [0.42, 0.78], [0.18, 0.72]],
  ],
  "6": [
    [[0.68, 0.12], [0.42, 0.08], [0.20, 0.26], [0.16, 0.56], [0.30, 0.76], [0.60, 0.76], [0.76, 0.60], [0.66, 0.42], [0.36, 0.40], [0.18, 0.54]],
  ],
  "7": [
    [[0.16, 0.08], [0.78, 0.08], [0.34, 0.78]],
  ],
  "8": [
    [[0.46, 0.42], [0.22, 0.32], [0.22, 0.16], [0.46, 0.08], [0.70, 0.16], [0.70, 0.32], [0.46, 0.42], [0.18, 0.54], [0.18, 0.70], [0.46, 0.78], [0.74, 0.70], [0.74, 0.54], [0.46, 0.42]],
  ],
  "9": [
    [[0.74, 0.34], [0.56, 0.46], [0.28, 0.44], [0.16, 0.28], [0.26, 0.10], [0.56, 0.08], [0.74, 0.24], [0.72, 0.60], [0.54, 0.76], [0.24, 0.76]],
  ],

  // Punctuation & Math Symbols
  ".": [[[0.44, 0.72], [0.50, 0.78]]],
  ",": [[[0.50, 0.70], [0.40, 0.90]]],
  ":": [
    [[0.46, 0.40], [0.50, 0.44]],
    [[0.46, 0.70], [0.50, 0.74]],
  ],
  ";": [
    [[0.46, 0.40], [0.50, 0.44]],
    [[0.50, 0.70], [0.40, 0.90]],
  ],
  "!": [
    [[0.48, 0.08], [0.48, 0.58]],
    [[0.46, 0.72], [0.50, 0.78]],
  ],
  "?": [
    [[0.22, 0.22], [0.40, 0.08], [0.66, 0.12], [0.74, 0.28], [0.56, 0.42], [0.46, 0.54]],
    [[0.46, 0.72], [0.50, 0.78]],
  ],
  "-": [[[0.20, 0.48], [0.76, 0.48]]],
  "–": [[[0.18, 0.48], [0.78, 0.48]]],
  "—": [[[0.12, 0.48], [0.84, 0.48]]],
  "+": [
    [[0.20, 0.48], [0.76, 0.48]],
    [[0.48, 0.22], [0.48, 0.74]],
  ],
  "=": [
    [[0.18, 0.38], [0.78, 0.38]],
    [[0.18, 0.58], [0.78, 0.58]],
  ],
  "/": [[[0.72, 0.08], [0.22, 0.82]]],
  "(": [[[0.62, 0.06], [0.36, 0.28], [0.32, 0.50], [0.38, 0.72], [0.62, 0.90]]],
  ")": [[[0.34, 0.06], [0.60, 0.28], [0.64, 0.50], [0.58, 0.72], [0.34, 0.90]]],
  "[": [[[0.64, 0.06], [0.34, 0.06], [0.34, 0.88], [0.64, 0.88]]],
  "]": [[[0.34, 0.06], [0.64, 0.06], [0.64, 0.88], [0.34, 0.88]]],
  "'": [[[0.48, 0.08], [0.44, 0.26]]],
  "’": [[[0.48, 0.08], [0.44, 0.26]]],
  '"': [
    [[0.34, 0.08], [0.32, 0.26]],
    [[0.58, 0.08], [0.56, 0.26]],
  ],
  "“": [
    [[0.34, 0.08], [0.32, 0.26]],
    [[0.58, 0.08], [0.56, 0.26]],
  ],
  "”": [
    [[0.34, 0.08], [0.32, 0.26]],
    [[0.58, 0.08], [0.56, 0.26]],
  ],
  "_": [[[0.12, 0.84], [0.84, 0.84]]],
  "%": [
    [[0.74, 0.12], [0.22, 0.76]],
    [[0.26, 0.14], [0.16, 0.24], [0.26, 0.34], [0.36, 0.24], [0.26, 0.14]],
    [[0.70, 0.56], [0.60, 0.66], [0.70, 0.76], [0.80, 0.66], [0.70, 0.56]],
  ],
  "$": [
    [[0.72, 0.20], [0.48, 0.12], [0.24, 0.22], [0.28, 0.38], [0.66, 0.48], [0.74, 0.64], [0.48, 0.76], [0.22, 0.66]],
    [[0.48, 0.04], [0.48, 0.84]],
  ],
  "°": [
    [[0.46, 0.08], [0.32, 0.16], [0.34, 0.30], [0.48, 0.34], [0.60, 0.24], [0.58, 0.12], [0.46, 0.08]],
  ],
  "θ": [
    [[0.48, 0.08], [0.24, 0.22], [0.18, 0.46], [0.24, 0.70], [0.48, 0.78], [0.72, 0.68], [0.78, 0.44], [0.72, 0.20], [0.48, 0.08]],
    [[0.20, 0.44], [0.76, 0.44]],
  ],
  "φ": [
    [[0.48, 0.26], [0.24, 0.36], [0.20, 0.56], [0.36, 0.70], [0.64, 0.68], [0.76, 0.52], [0.68, 0.34], [0.48, 0.26]],
    [[0.52, 0.08], [0.44, 0.94]],
  ],
  "α": [
    [[0.76, 0.38], [0.56, 0.70], [0.34, 0.76], [0.18, 0.62], [0.22, 0.42], [0.42, 0.36], [0.62, 0.52], [0.78, 0.76]],
  ],
  "β": [
    [[0.22, 0.94], [0.28, 0.14], [0.54, 0.08], [0.72, 0.20], [0.66, 0.36], [0.40, 0.42], [0.70, 0.50], [0.72, 0.68], [0.48, 0.78], [0.26, 0.74]],
  ],
  "²": [
    [[0.24, 0.14], [0.46, 0.06], [0.66, 0.14], [0.62, 0.26], [0.24, 0.40], [0.68, 0.40]],
  ],
  "¹": [
    [[0.36, 0.14], [0.50, 0.06], [0.50, 0.40]],
  ],
  "⁻": [
    [[0.24, 0.24], [0.68, 0.24]],
  ],
  "₁": [
    [[0.40, 0.64], [0.52, 0.56], [0.52, 0.90]],
  ],
  "₂": [
    [[0.28, 0.64], [0.48, 0.56], [0.66, 0.64], [0.28, 0.90], [0.68, 0.90]],
  ],
  "√": [
    [[0.10, 0.54], [0.24, 0.50], [0.38, 0.78], [0.64, 0.08], [0.88, 0.08]],
  ],
  "≈": [
    [[0.16, 0.40], [0.34, 0.30], [0.60, 0.46], [0.78, 0.36]],
    [[0.16, 0.60], [0.34, 0.50], [0.60, 0.66], [0.78, 0.56]],
  ],
  "≠": [
    [[0.18, 0.38], [0.78, 0.38]],
    [[0.18, 0.58], [0.78, 0.58]],
    [[0.68, 0.20], [0.28, 0.76]],
  ],
  "×": [
    [[0.22, 0.28], [0.74, 0.72]],
    [[0.74, 0.28], [0.22, 0.72]],
  ],
  "÷": [
    [[0.18, 0.48], [0.78, 0.48]],
    [[0.46, 0.26], [0.50, 0.30]],
    [[0.46, 0.68], [0.50, 0.72]],
  ],
  "∠": [
    [[0.78, 0.18], [0.16, 0.74], [0.80, 0.74]],
  ],
  "→": [
    [[0.14, 0.48], [0.80, 0.48]],
    [[0.60, 0.30], [0.80, 0.48], [0.60, 0.66]],
  ],
  ">": [[[0.24, 0.22], [0.74, 0.48], [0.24, 0.74]]],
  "<": [[[0.74, 0.22], [0.24, 0.48], [0.74, 0.74]]],
  "•": [
    [[0.46, 0.44], [0.52, 0.48], [0.46, 0.52], [0.40, 0.48], [0.46, 0.44]],
  ],
};

function seededNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

function wrapTextLines(text: string, maxCharsPerLine: number): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = "";
    for (const word of words) {
      if (!current) {
        current = word;
      } else if (current.length + 1 + word.length <= maxCharsPerLine) {
        current = `${current} ${word}`;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export interface WriteTextStrokesOptions {
  originX: number;
  originY: number;
  fontSize?: number;
  maxWidth?: number;
  color: string;
  colorIndex?: number;
  style?: HandwritingStyle;
}

/**
 * Converts one or more lines of text into real `BoardCanvasStroke[]` handwriting strokes.
 */
export function writeTextToBoardStrokes(
  lines: string[],
  options: WriteTextStrokesOptions,
): { strokes: BoardCanvasStroke[]; endY: number } {
  const style = options.style ?? DEFAULT_HANDWRITING_STYLE;
  const fontSize = options.fontSize ?? 20;
  const maxWidth = options.maxWidth ?? 780;
  const advance = fontSize * style.charAdvance;
  const maxChars = Math.max(20, Math.floor(maxWidth / advance));
  const lineStep = fontSize * style.lineHeight;

  const wrapped: string[] = [];
  for (const line of lines) {
    if (!line.trim()) {
      wrapped.push("");
    } else {
      wrapped.push(...wrapTextLines(line, maxChars));
    }
  }

  const strokes: BoardCanvasStroke[] = [];
  let cursorY = options.originY;
  let noiseSeed = 1;

  for (const line of wrapped) {
    let cursorX = options.originX;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === " ") {
        cursorX += fontSize * style.spaceWidth;
        continue;
      }

      const glyph = VECTOR_GLYPHS[ch] ?? VECTOR_GLYPHS[ch.toUpperCase()];
      if (glyph) {
        for (const poly of glyph) {
          const pts: BoardCanvasPoint[] = poly.map(([nx, ny]) => {
            noiseSeed++;
            const jx = seededNoise(noiseSeed) * style.jitter;
            const jy = seededNoise(noiseSeed + 37) * style.jitter;
            const slantOffset = (0.78 - ny) * fontSize * style.slant;
            return {
              x: Math.round((cursorX + nx * fontSize + slantOffset + jx) * 10) / 10,
              y: Math.round((cursorY + ny * fontSize + jy) * 10) / 10,
            };
          });

          strokes.push({
            id: crypto.randomUUID(),
            points: pts,
            colorIndex: options.colorIndex ?? 0,
            color: options.color,
            strokeWidth: style.strokeWidth,
            isHighlighter: false,
            kind: "freehand",
            penStyle: "handwriting",
          });
        }
      }

      const narrow =
        ch === "i" ||
        ch === "l" ||
        ch === "1" ||
        ch === "." ||
        ch === "," ||
        ch === ":" ||
        ch === ";" ||
        ch === "'" ||
        ch === "’" ||
        ch === "!";
      const wide = ch === "m" || ch === "w" || ch === "M" || ch === "W";
      cursorX += narrow ? advance * 0.6 : wide ? advance * 1.18 : advance;
    }
    cursorY += lineStep;
  }

  return { strokes, endY: cursorY };
}

export interface ViewportPlacementResult {
  originX: number;
  originY: number;
  maxWidth: number;
  suggestedPanY?: number;
}

/**
 * Finds an unwritten open region inside the active visible viewport.
 * Never overlaps existing strokes or whiteboard objects.
 * If the active viewport does not have enough room left, returns a `suggestedPanY`
 * so the board can smoothly auto-scroll to fresh unwritten space below.
 */
export function findOpenPlacementInViewport(
  existingStrokes: BoardCanvasStroke[],
  existingObjects: WhiteboardObject[],
  viewport: ViewportState,
  canvasSize: { width: number; height: number },
  estimatedHeight = 260,
): ViewportPlacementResult {
  if (existingObjects.length === 0) {
    try {
      const fromWasm = findPlacementViaEngine(
        existingStrokes,
        viewport,
        canvasSize.width,
        canvasSize.height,
        estimatedHeight,
      );
      if (fromWasm) return fromWasm;
    } catch {
      // Fall back to TS path if WASM rejects a legacy payload shape
    }
  }
  const zoom = Math.max(0.25, viewport.zoom || 1);
  const viewW = Math.max(480, canvasSize.width || 1100);
  const viewH = Math.max(360, canvasSize.height || 680);

  const worldLeft = -viewport.panX / zoom;
  const worldTop = -viewport.panY / zoom;
  const worldWidth = viewW / zoom;
  const worldHeight = viewH / zoom;
  const worldBottom = worldTop + worldHeight;

  // Leave generous margin for left floating toolbar & bottom floating action bar
  const padLeft = Math.max(92, 92 / zoom);
  const padRight = Math.max(48, 48 / zoom);
  const padTop = Math.max(48, 48 / zoom);
  const padBottom = Math.max(96, 96 / zoom);

  const originX = Math.round(worldLeft + padLeft);
  const maxWidth = Math.max(
    360,
    Math.min(780, Math.round(worldWidth - padLeft - padRight)),
  );
  const colRight = originX + maxWidth;

  // Find lowest occupied Y in this writing column inside (or overlapping) the active viewport
  let maxYInViewport = -Infinity;
  let globalMaxYInColumn = -Infinity;

  const inspectBox = (minX: number, minY: number, maxX: number, maxY: number) => {
    if (maxX < originX - 24 || minX > colRight + 24) return;
    if (maxY > globalMaxYInColumn) globalMaxYInColumn = maxY;
    if (maxY >= worldTop && minY <= worldBottom) {
      if (maxY > maxYInViewport) maxYInViewport = maxY;
    }
  };

  for (const stroke of existingStrokes) {
    if (!stroke.points.length) continue;
    let sMinX = Infinity;
    let sMinY = Infinity;
    let sMaxX = -Infinity;
    let sMaxY = -Infinity;
    for (const pt of stroke.points) {
      if (pt.x < sMinX) sMinX = pt.x;
      if (pt.y < sMinY) sMinY = pt.y;
      if (pt.x > sMaxX) sMaxX = pt.x;
      if (pt.y > sMaxY) sMaxY = pt.y;
    }
    inspectBox(sMinX, sMinY, sMaxX, sMaxY);
  }

  for (const obj of existingObjects) {
    const record = obj as unknown as {
      position?: { x?: number; y?: number };
      dimensions?: { width?: number; height?: number };
    };
    if (record.position) {
      const ox = record.position.x ?? 0;
      const oy = record.position.y ?? 0;
      const ow = record.dimensions?.width ?? 240;
      const oh = record.dimensions?.height ?? 160;
      inspectBox(ox, oy, ox + ow, oy + oh);
    }
  }

  const gapY = 48;
  const candidateY =
    Number.isFinite(maxYInViewport) && maxYInViewport > worldTop
      ? Math.round(maxYInViewport + gapY)
      : Math.round(worldTop + padTop);

  // If candidate fits comfortably inside the active viewport, stay right here!
  if (candidateY + Math.min(estimatedHeight, worldHeight * 0.55) <= worldBottom - padBottom) {
    return { originX, originY: candidateY, maxWidth };
  }

  // Otherwise, place cleanly below all ink in this column and auto-scroll viewport there
  const nextY = Number.isFinite(globalMaxYInColumn)
    ? Math.round(Math.max(candidateY, globalMaxYInColumn + gapY))
    : Math.round(worldBottom + padTop);
  const targetWorldTop = nextY - padTop;
  const suggestedPanY = -targetWorldTop * zoom;

  return {
    originX,
    originY: nextY,
    maxWidth,
    suggestedPanY,
  };
}

/**
 * Finds a clean vertical Y coordinate below existing strokes on the active workspace
 * so newly written questions and solutions never overlap prior board ink.
 */
export function computeNextBoardAnchorY(
  existingStrokes: BoardCanvasStroke[],
  defaultStartY = 72,
  gapY = 56,
): number {
  let maxY = 0;
  for (const stroke of existingStrokes) {
    for (const pt of stroke.points) {
      if (Number.isFinite(pt.y) && pt.y > maxY) {
        maxY = pt.y;
      }
    }
  }
  if (maxY <= 0) return defaultStartY;
  return Math.round(maxY + gapY);
}

/**
 * Builds a real parameterized `rightTriangle` BoardCanvasStroke with `BoardDiagramMeta`
 * so `smart-diagram-renderer.ts` draws the 90° corner square, angle arcs in `°`,
 * and rotated side labels directly on the canvas.
 */
export function buildRightTriangleBoardStroke(
  diagram: QuestionBoardDiagramSpec,
  origin: { x: number; y: number },
  options: { color: string; colorIndex?: number; height?: number },
): { stroke: BoardCanvasStroke; bottomY: number } {
  const height = options.height ?? 190;
  const aspect = Math.max(0.65, Math.min(2.3, diagram.aspectRatio ?? 1.35));
  const width = Math.round(height * aspect);
  const contextId = crypto.randomUUID();

  const diagramMeta: BoardDiagramMeta = {
    diagramType: "rightTriangle",
    contextId,
    showLabels: diagram.showLabels ?? true,
    showTrigRoles: diagram.showTrigRoles ?? true,
    defaultUnit: diagram.defaultUnit ?? "cm",
    rightAngleVertexIndex: diagram.rightAngleVertexIndex ?? 1,
    variables: { ...(diagram.variables ?? {}) },
    angleSymbols: diagram.angleSymbols ?? ["θ", "φ"],
  };

  const minX = origin.x;
  const minY = origin.y;
  const maxX = origin.x + width;
  const maxY = origin.y + height;

  const stroke: BoardCanvasStroke = {
    id: crypto.randomUUID(),
    points: [
      { x: minX, y: minY },
      { x: maxX, y: maxY },
    ],
    colorIndex: options.colorIndex ?? 0,
    color: options.color,
    strokeWidth: 2.4,
    isHighlighter: false,
    kind: "rightTriangle",
    penStyle: "ballpoint",
    diagramMeta,
  };

  return { stroke, bottomY: maxY + 36 };
}

export interface BoardQuestionInput {
  id: string;
  stem: string;
  subject?: string;
  maxMarks?: number;
  markScheme?: string | null;
  options?: Array<Pick<QuestionOption, "key" | "text">>;
  boardPayload?: QuestionBoardPayload | null;
}

export function getBoardInkColors(surfaceStyle: BoardSurfaceStyle): {
  questionColor: string;
  diagramColor: string;
  solutionColor: string;
  answerColor: string;
} {
  if (surfaceStyle === "blackboard") {
    return {
      questionColor: "#f8fafc",
      diagramColor: "#fde047",
      solutionColor: "#38bdf8",
      answerColor: "#4ade80",
    };
  }
  return {
    questionColor: "#0f172a",
    diagramColor: "#0f766e",
    solutionColor: "#1d4ed8",
    answerColor: "#15803d",
  };
}

/**
 * Composes handwriting strokes (+ parameterized right triangle if present) for writing
 * a Question Bank item directly onto the whiteboard canvas (never a UI card/box).
 */
export function composeQuestionBoardStrokes(
  question: BoardQuestionInput,
  options: {
    anchorY: number;
    originX?: number;
    maxWidth?: number;
    surfaceStyle: BoardSurfaceStyle;
    style?: HandwritingStyle;
    questionNumber?: number;
  },
): { strokes: BoardCanvasStroke[]; nextAnchorY: number } {
  const originX = options.originX ?? 92;
  const maxWidth = options.maxWidth ?? 720;
  const inks = getBoardInkColors(options.surfaceStyle);
  const strokes: BoardCanvasStroke[] = [];

  const qLabel = options.questionNumber
    ? `Q${options.questionNumber}.`
    : "Question:";
  const metaSuffix = question.maxMarks ? ` (${question.maxMarks} marks)` : "";
  const headerLines = [`${qLabel}${metaSuffix}`];
  const headerRes = writeTextToBoardStrokes(headerLines, {
    originX,
    originY: options.anchorY,
    fontSize: 22,
    maxWidth,
    color: inks.diagramColor,
    style: options.style,
  });
  strokes.push(...headerRes.strokes);

  const stemLines = [question.stem];
  if (question.options && question.options.length > 0) {
    for (const opt of question.options) {
      stemLines.push(`  (${opt.key}) ${opt.text}`);
    }
  }

  const stemRes = writeTextToBoardStrokes(stemLines, {
    originX,
    originY: headerRes.endY + 6,
    fontSize: 22,
    maxWidth,
    color: inks.questionColor,
    style: options.style,
  });
  strokes.push(...stemRes.strokes);

  let bottomY = stemRes.endY + 14;

  if (question.boardPayload?.diagram) {
    const triRes = buildRightTriangleBoardStroke(
      question.boardPayload.diagram,
      { x: originX + 48, y: bottomY + 16 },
      { color: inks.diagramColor, height: 185 },
    );
    strokes.push(triRes.stroke);
    bottomY = triRes.bottomY;
  }

  return { strokes, nextAnchorY: bottomY + 24 };
}

/**
 * Composes step-by-step handwriting strokes (+ optional auto-plotted GraphObject)
 * for writing a Question's worked solution directly onto the whiteboard canvas.
 */
export function composeSolutionBoardPayload(
  question: BoardQuestionInput,
  options: {
    anchorY: number;
    originX?: number;
    maxWidth?: number;
    surfaceStyle: BoardSurfaceStyle;
    style?: HandwritingStyle;
  },
): {
  strokes: BoardCanvasStroke[];
  graphObject?: GraphObject;
  nextAnchorY: number;
} {
  const originX = options.originX ?? 92;
  const maxWidth = options.maxWidth ?? 720;
  const inks = getBoardInkColors(options.surfaceStyle);
  const strokes: BoardCanvasStroke[] = [];

  const steps: string[] =
    question.boardPayload?.solutionSteps &&
    question.boardPayload.solutionSteps.length > 0
      ? question.boardPayload.solutionSteps
      : question.markScheme
        ? question.markScheme
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean)
        : [];

  if (steps.length === 0) {
    return { strokes: [], nextAnchorY: options.anchorY };
  }

  const headerRes = writeTextToBoardStrokes(["Solution:"], {
    originX,
    originY: options.anchorY,
    fontSize: 22,
    maxWidth,
    color: inks.solutionColor,
    style: options.style,
  });
  strokes.push(...headerRes.strokes);

  const stepsRes = writeTextToBoardStrokes(steps, {
    originX: originX + 12,
    originY: headerRes.endY + 6,
    fontSize: 21,
    maxWidth: Math.max(340, maxWidth - 12),
    color: inks.solutionColor,
    style: options.style,
  });
  strokes.push(...stepsRes.strokes);

  let bottomY = stepsRes.endY + 10;

  if (question.boardPayload?.finalAnswer) {
    const ansRes = writeTextToBoardStrokes(
      [`Final Answer: ${question.boardPayload.finalAnswer}`],
      {
        originX,
        originY: bottomY,
        fontSize: 22,
        maxWidth,
        color: inks.answerColor,
        style: options.style,
      },
    );
    strokes.push(...ansRes.strokes);
    bottomY = ansRes.endY + 12;
  }

  let graphObject: GraphObject | undefined;
  const solGraph = question.boardPayload?.solutionGraph;
  if (solGraph && solGraph.equations.length > 0) {
    graphObject = {
      id: crypto.randomUUID(),
      type: "graph",
      equations: solGraph.equations,
      viewport: {
        xMin: solGraph.xMin ?? -10,
        xMax: solGraph.xMax ?? 10,
        yMin: solGraph.yMin ?? -10,
        yMax: solGraph.yMax ?? 10,
      },
      showGrid: true,
      position: { x: originX + maxWidth + 36, y: Math.max(48, options.anchorY) },
      dimensions: { width: 520, height: 390 },
      createdAt: new Date().toISOString(),
    };
  }

  return { strokes, graphObject, nextAnchorY: bottomY + 24 };
}
