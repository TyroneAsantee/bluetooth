import type { AnglePoint, LocationPoint, Measurement } from './types';

/**
 * Collects AnglePoints and LocationPoints for one measurement (W-04, W-05, W-08).
 * Plain class, no React, so the recording rules can be unit-tested:
 * - start() clears the previous measurement,
 * - points are only kept between start() and stop() (late callbacks are ignored),
 * - measurement() returns a copy, so readers can't change the recording.
 */
export class MeasurementRecorder {
  private startedAtMs: number | null = null;
  private stoppedAtMs: number | null = null;
  private anglePoints: AnglePoint[] = [];
  private locationPoints: LocationPoint[] = [];

  /** True between start() and stop(). */
  get isRecording(): boolean {
    return this.startedAtMs !== null && this.stoppedAtMs === null;
  }

  /** Number of GPS positions recorded so far (cheap; no copy). */
  get locationCount(): number {
    return this.locationPoints.length;
  }

  /** Starts a new measurement, throwing away any previous one. */
  start(nowMs: number): void {
    this.startedAtMs = nowMs;
    this.stoppedAtMs = null;
    this.anglePoints = [];
    this.locationPoints = [];
  }

  /** Adds an angle point if recording; returns false (and keeps nothing) otherwise. */
  add(point: AnglePoint): boolean {
    if (!this.isRecording) {
      return false;
    }
    this.anglePoints.push(point);
    return true;
  }

  /** Adds a GPS position if recording and valid; returns false (and keeps nothing) otherwise. */
  addLocation(point: LocationPoint): boolean {
    if (!this.isRecording || !Number.isFinite(point.latitude) || !Number.isFinite(point.longitude)) {
      return false;
    }
    this.locationPoints.push(point);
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
      locationPoints: this.locationPoints.map((point) => ({ ...point })),
    };
  }
}
