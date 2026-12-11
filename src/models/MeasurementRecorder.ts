import type { AnglePoint, Measurement } from './types';

/**
 * Collects AnglePoints for one measurement (W-04, W-05). Plain class, no React, so the
 * recording rules can be unit-tested:
 * - start() clears the previous measurement,
 * - points are only kept between start() and stop() (late sensor callbacks are ignored),
 * - measurement() returns a copy, so readers can't change the recording.
 */
export class MeasurementRecorder {
  private startedAtMs: number | null = null;
  private stoppedAtMs: number | null = null;
  private anglePoints: AnglePoint[] = [];

  /** True between start() and stop(). */
  get isRecording(): boolean {
    return this.startedAtMs !== null && this.stoppedAtMs === null;
  }

  /** Starts a new measurement, throwing away any previous one. */
  start(nowMs: number): void {
    this.startedAtMs = nowMs;
    this.stoppedAtMs = null;
    this.anglePoints = [];
  }

  /** Adds a point if recording; returns false (and keeps nothing) otherwise. */
  add(point: AnglePoint): boolean {
    if (!this.isRecording) {
      return false;
    }
    this.anglePoints.push(point);
    return true;
  }

  /** Ends the measurement. Does nothing if not recording. */
  stop(nowMs: number): void {
    if (this.isRecording) {
      this.stoppedAtMs = nowMs;
    }
  }

  /** A copy of the current measurement, or null if none was started. */
  measurement(): Measurement | null {
    if (this.startedAtMs === null) {
      return null;
    }
    return {
      startedAtMs: this.startedAtMs,
      stoppedAtMs: this.stoppedAtMs,
      anglePoints: this.anglePoints.map((point) => ({ ...point })),
    };
  }
}
