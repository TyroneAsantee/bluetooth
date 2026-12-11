/**
 * Default smoothing factor for algorithm 1.
 *
 * At ~50 readings per second, α = 0.1 averages over roughly the last 0.2 s: it removes
 * sensor jitter but still follows the quick 1 s movement. A smaller α is smoother but
 * lags more. Confirmed on the phone (2026-12-11): steady when held still, still follows
 * the arm. See SPEC.md section 4.
 */
export const EWMA_ALPHA = 0.1;

/**
 * Exponentially weighted moving average (W-02): y(n) = α·x(n) + (1 − α)·y(n − 1).
 * The first value passes through unchanged, so the output starts at the real angle
 * instead of climbing up from 0.
 */
export class EwmaFilter {
  private previousOutput: number | null = null;

  /** @param alpha Weight of the newest value, 0 < α ≤ 1 (1 = no filtering). */
  constructor(private readonly alpha: number = EWMA_ALPHA) {
    if (!(alpha > 0 && alpha <= 1)) {
      throw new RangeError(`EWMA alpha must be in (0, 1], got ${alpha}`);
    }
  }

  /**
   * Adds the next input value x(n) and returns the filtered value y(n).
   * A non-finite input (NaN, ±Infinity from a broken reading) is skipped: it would
   * otherwise stay in y(n − 1) and turn every later output into NaN.
   */
  filter(input: number): number {
    if (!Number.isFinite(input)) {
      return this.previousOutput ?? Number.NaN;
    }
    const output =
      this.previousOutput === null
        ? input
        : this.alpha * input + (1 - this.alpha) * this.previousOutput;
    this.previousOutput = output;
    return output;
  }

  /** Forgets the history, so the next value passes through unchanged (new measurement). */
  reset(): void {
    this.previousOutput = null;
  }
}
