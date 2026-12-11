/**
 * Default weight of the accelerometer in algorithm 2.
 *
 * At ~50 readings per second, α = 0.02 lets the accelerometer pull the angle back over
 * roughly 1 s (time constant ≈ Δt · (1 − α) / α): long enough to ignore the
 * accelerometer's jumps during a quick movement, short enough to cancel gyroscope drift.
 * Confirmed on the phone (2026-12-11): no visible drift held still for 30 s, and it
 * follows a 1 s raise faster than algorithm 1. See SPEC.md section 4.
 */
export const COMPLEMENTARY_ALPHA = 0.02;

/**
 * A gap between readings longer than this restarts the filter from the accelerometer
 * angle, because integrating the gyroscope over a long gap would be a guess.
 */
export const MAX_READING_GAP_SECONDS = 0.5;

/**
 * Complementary filter (W-03): y(n) = α·x1(n) + (1 − α)·x2(n), where x1 is the
 * accelerometer angle and x2(n) = y(n − 1) + Δθ is the previous output moved by the
 * gyroscope's angle change. The gyroscope gives fast, smooth changes; the small α share
 * of the accelerometer slowly corrects the gyroscope's drift.
 */
export class ComplementaryFilter {
  private previousOutput: number | null = null;

  /** @param alpha Weight of the accelerometer angle, 0 < α ≤ 1. */
  constructor(private readonly alpha: number = COMPLEMENTARY_ALPHA) {
    if (!(alpha > 0 && alpha <= 1)) {
      throw new RangeError(`Complementary filter alpha must be in (0, 1], got ${alpha}`);
    }
  }

  /**
   * Adds one reading and returns the filtered angle y(n) in degrees.
   *
   * @param accelerometerDegrees x1(n): the raw accelerometer angle.
   * @param gyroscopeChangeDegrees Δθ: the gyroscope's angle change since the previous reading.
   * @param elapsedSeconds Time since the previous reading; ≤ 0 or above MAX_READING_GAP_SECONDS restarts the filter.
   */
  filter(accelerometerDegrees: number, gyroscopeChangeDegrees: number, elapsedSeconds: number): number {
    if (!Number.isFinite(accelerometerDegrees) || !Number.isFinite(gyroscopeChangeDegrees)) {
      // A broken reading is skipped, like in EwmaFilter.
      return this.previousOutput ?? Number.NaN;
    }
    const canIntegrate =
      this.previousOutput !== null && elapsedSeconds > 0 && elapsedSeconds <= MAX_READING_GAP_SECONDS;

    const output =
      this.previousOutput !== null && canIntegrate
        ? this.alpha * accelerometerDegrees + (1 - this.alpha) * (this.previousOutput + gyroscopeChangeDegrees)
        : accelerometerDegrees;
    this.previousOutput = output;
    return output;
  }

  /** Forgets the history, so the next reading starts at the accelerometer angle. */
  reset(): void {
    this.previousOutput = null;
  }
}
