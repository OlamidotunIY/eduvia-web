/**
 * 1€ Filter (One Euro Filter) — Casiez, Roussel & Vogel (CHI 2012)
 * Tuned specifically for natural handwriting on high-DPI tablets:
 * Light enough to preserve every tight loop ('a', 'e', 'o') and sharp zigzag ('w', 'm', 'n'),
 * while removing micro-jitter at low speeds.
 */

class LowPassFilter {
  private y = 0;
  private s = 0;
  private initialized = false;

  filter(value: number, alpha: number): number {
    if (!this.initialized) {
      this.initialized = true;
      this.y = value;
      this.s = value;
      return value;
    }
    this.s = alpha * value + (1 - alpha) * this.s;
    this.y = value;
    return this.s;
  }

  lastRaw(): number {
    return this.y;
  }

  hasLast(): boolean {
    return this.initialized;
  }

  reset(): void {
    this.initialized = false;
  }
}

function computeAlpha(cutoffHz: number, dtSec: number): number {
  const tau = 1 / (2 * Math.PI * cutoffHz);
  return 1 / (1 + tau / dtSec);
}

export class OneEuroFilter1D {
  private readonly minCutoff: number;
  private readonly beta: number;
  private readonly dCutoff: number;
  private readonly xFilter = new LowPassFilter();
  private readonly dxFilter = new LowPassFilter();
  private lastTimestampMs: number | null = null;

  constructor(minCutoff = 5.5, beta = 0.08, dCutoff = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
  }

  filter(value: number, timestampMs: number): number {
    if (this.lastTimestampMs === null || !this.xFilter.hasLast()) {
      this.lastTimestampMs = timestampMs;
      this.dxFilter.filter(0, 1);
      return this.xFilter.filter(value, 1);
    }

    const dtSec = Math.max(1 / 240, (timestampMs - this.lastTimestampMs) / 1000);
    this.lastTimestampMs = timestampMs;

    const dValue = (value - this.xFilter.lastRaw()) / dtSec;
    const edValue = this.dxFilter.filter(
      dValue,
      computeAlpha(this.dCutoff, dtSec),
    );
    const cutoff = this.minCutoff + this.beta * Math.abs(edValue);
    return this.xFilter.filter(value, computeAlpha(cutoff, dtSec));
  }

  reset(): void {
    this.lastTimestampMs = null;
    this.xFilter.reset();
    this.dxFilter.reset();
  }
}

export interface LiveInkSample {
  x: number;
  y: number;
  pressure?: number;
}

export class OneEuroFilter2D {
  private readonly fx: OneEuroFilter1D;
  private readonly fy: OneEuroFilter1D;
  private readonly fp: OneEuroFilter1D;

  constructor(minCutoff = 5.5, beta = 0.08, dCutoff = 1.0) {
    this.fx = new OneEuroFilter1D(minCutoff, beta, dCutoff);
    this.fy = new OneEuroFilter1D(minCutoff, beta, dCutoff);
    this.fp = new OneEuroFilter1D(3.5, 0.02, 1.0);
  }

  filter(sample: LiveInkSample, timestampMs: number): LiveInkSample {
    const x = this.fx.filter(sample.x, timestampMs);
    const y = this.fy.filter(sample.y, timestampMs);
    if (sample.pressure === undefined) {
      return { x, y };
    }
    const pressure = Math.max(
      0.08,
      Math.min(1, this.fp.filter(sample.pressure, timestampMs)),
    );
    return { x, y, pressure };
  }

  reset(): void {
    this.fx.reset();
    this.fy.reset();
    this.fp.reset();
  }
}
