import type { Vector3 } from './types';

const DEGREES_PER_RADIAN = 180 / Math.PI;

/**
 * Arm elevation in degrees from one accelerometer reading (in g): the angle between
 * the phone's y axis and "up" as seen by gravity.
 *
 * Setup (SPEC.md section 2): the phone is strapped to the upper arm with its top
 * pointing toward the shoulder, so with the arm hanging down y ≈ +1 g → 0°, and with
 * the arm out to the side y ≈ 0 → 90°.
 *
 * Only the tilt of the y axis is used, so rotating the phone around the arm does not
 * change the result. atan2 is used instead of acos(y / |a|) because it stays accurate
 * near 0° and 90° and does not need the vector to be exactly 1 g long.
 */
export function accelerometerElevationDegrees(acceleration: Vector3): number {
  const acrossArm = Math.hypot(acceleration.x, acceleration.z);
  return Math.atan2(acrossArm, acceleration.y) * DEGREES_PER_RADIAN;
}

/**
 * The arm turns around the phone's x axis when it is raised to the side, as long as the
 * screen faces outward, away from the body (SPEC.md section 2). With the top toward the
 * shoulder, raising the arm is a negative rotation around x, so the sign is flipped to
 * make "arm goes up" a positive change. Derived from the setup and confirmed on the
 * phone (2026-12-11): raising the arm makes algorithm 2 go up.
 */
const ELEVATION_ROTATION_SIGN = -1;

/**
 * How much the arm's elevation changed between two readings, in degrees, from the
 * gyroscope: Δθ = −ω_x · Δt. Used by algorithm 2 (W-03).
 *
 * @param angularVelocity Rotation in degrees per second (from PhoneSensorSource).
 * @param elapsedSeconds Time between this reading and the previous one.
 */
export function gyroscopeAngleChangeDegrees(angularVelocity: Vector3, elapsedSeconds: number): number {
  return ELEVATION_ROTATION_SIGN * angularVelocity.x * elapsedSeconds;
}
