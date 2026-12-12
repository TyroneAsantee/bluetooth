/** A value along the phone's three axes: x to the right, y to the top, z out of the screen. */
export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

/**
 * One combined reading from the phone's accelerometer and gyroscope.
 * Produced by PhoneSensorSource, which converts the units before emitting.
 */
export interface SensorReading {
  /** Wall-clock time in milliseconds since 1970 (same clock as GPS positions). */
  timestampMs: number;
  /** Acceleration including gravity, in g. Lying flat face up reads about (0, 0, +1). */
  acceleration: Vector3;
  /** Angular velocity around each axis, in degrees per second. */
  angularVelocity: Vector3;
}

/** Both algorithms' elevation for one sensor reading. Angles in degrees: 0° = arm down, 90° = arm out. */
export interface AnglePoint {
  /** Same clock as SensorReading.timestampMs. */
  timestampMs: number;
  /** Algorithm 1: accelerometer angle smoothed with EWMA (W-02). */
  algorithm1Degrees: number;
  /** Algorithm 2: complementary filter of accelerometer and gyroscope (W-03). */
  algorithm2Degrees: number;
}

/** One GPS position (W-08). */
export interface LocationPoint {
  /** When the phone determined the position, wall-clock ms (same clock as AnglePoint). */
  timestampMs: number;
  /** Degrees, north positive. */
  latitude: number;
  /** Degrees, east positive. */
  longitude: number;
}

/** One recording session (W-04, W-08). */
export interface Measurement {
  /** When recording started, wall-clock ms. */
  startedAtMs: number;
  /** When recording stopped, wall-clock ms; null while still recording. */
  stoppedAtMs: number | null;
  /** Both algorithms' angles for every sensor reading, in time order. */
  anglePoints: AnglePoint[];
  /** GPS positions (about one per second), in time order; empty without permission or fix. */
  locationPoints: LocationPoint[];
}

/**
 * Where the location permission stands (W-10):
 * - notAsked: the system dialog hasn't been answered yet (or, on Android, may be shown again),
 * - granted: "While Using the App" (or Android's equivalent),
 * - denied: refused; on iOS the dialog is never shown again, only Settings can change it.
 */
export type LocationPermission = 'notAsked' | 'granted' | 'denied';
