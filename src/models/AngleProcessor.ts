import { ComplementaryFilter } from './ComplementaryFilter';
import { accelerometerElevationDegrees, gyroscopeAngleChangeDegrees } from './elevationMath';
import { EwmaFilter } from './EwmaFilter';
import type { AnglePoint, SensorReading } from './types';

/**
 * Runs each sensor reading through both algorithms and returns an AnglePoint.
 * It only wires the steps together:
 * - algorithm 1: accelerometer angle → EwmaFilter (W-02)
 * - algorithm 2: accelerometer angle + gyroscope change → ComplementaryFilter (W-03)
 *
 * Both filters get the raw accelerometer angle; algorithm 2 does its own smoothing.
 */
export class AngleProcessor {
  private previousTimestampMs: number | null = null;

  constructor(
    private readonly ewma: EwmaFilter = new EwmaFilter(),
    private readonly complementary: ComplementaryFilter = new ComplementaryFilter(),
  ) {}

  /** Turns one reading into both algorithms' angles. Call in timestamp order. */
  process(reading: SensorReading): AnglePoint {
    const elapsedSeconds =
      this.previousTimestampMs === null ? 0 : (reading.timestampMs - this.previousTimestampMs) / 1000;
    // A broken timestamp must not become the reference, or every later Δt would be NaN
    // and algorithm 2 would stay frozen for the rest of the measurement.
    if (Number.isFinite(reading.timestampMs)) {
      this.previousTimestampMs = reading.timestampMs;
    }

    const accelerometerDegrees = accelerometerElevationDegrees(reading.acceleration);
    const gyroscopeChange = gyroscopeAngleChangeDegrees(reading.angularVelocity, elapsedSeconds);

    return {
      timestampMs: reading.timestampMs,
      algorithm1Degrees: this.ewma.filter(accelerometerDegrees),
      algorithm2Degrees: this.complementary.filter(accelerometerDegrees, gyroscopeChange, elapsedSeconds),
    };
  }

  /** Starts both algorithms over (new measurement). */
  reset(): void {
    this.previousTimestampMs = null;
    this.ewma.reset();
    this.complementary.reset();
  }
}
