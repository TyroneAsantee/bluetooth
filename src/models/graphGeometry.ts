import type { AnglePoint } from './types';

/** The time axis shows at least this many seconds, so a new recording fills it from the left. */
export const MIN_TIME_AXIS_SECONDS = 10;

/** The angle axis shows at least 0–120°: room above 90° without wasting space. */
export const MIN_ANGLE_AXIS_DEGREES = 120;

/** Gridlines every 30°, and the angle axis grows in steps of 30° for overshoot. */
export const ANGLE_TICK_STEP_DEGREES = 30;

/**
 * Longer recordings are thinned to about this many points per line: ~50 readings/s
 * over 30 s is 1500 points, more than the screen has pixels. The CSV keeps every reading.
 */
export const MAX_POINTS_PER_LINE = 600;

/** Size of the plotting area in pixels. */
export interface GraphSize {
  width: number;
  height: number;
}

/** A horizontal gridline. */
export interface AngleTick {
  degrees: number;
  /** Pixels from the top of the plotting area. */
  y: number;
}

/** Everything the graph component needs to draw. */
export interface GraphGeometry {
  /** SVG path ("M x y L x y …") for algorithm 1; empty without points. */
  algorithm1Path: string;
  /** SVG path for algorithm 2; empty without points. */
  algorithm2Path: string;
  /** Right end of the time axis, in seconds. */
  maxSeconds: number;
  /** Top of the angle axis, in degrees. */
  maxDegrees: number;
  angleTicks: AngleTick[];
}

/**
 * Turns recorded angles into pixel coordinates for the graph (W-07): time from the
 * start of the measurement runs left to right, 0° is at the bottom (screen y grows downward).
 */
export function buildGraphGeometry(
  points: readonly AnglePoint[],
  startedAtMs: number,
  size: GraphSize,
): GraphGeometry {
  const validPoints = points.filter(
    (point) => Number.isFinite(point.algorithm1Degrees) && Number.isFinite(point.algorithm2Degrees),
  );

  const lastPoint = validPoints[validPoints.length - 1];
  const elapsedSeconds = lastPoint === undefined ? 0 : (lastPoint.timestampMs - startedAtMs) / 1000;
  const maxSeconds = Math.max(MIN_TIME_AXIS_SECONDS, elapsedSeconds);

  const highestAngle = validPoints.reduce(
    (highest, point) => Math.max(highest, point.algorithm1Degrees, point.algorithm2Degrees),
    0,
  );
  const maxDegrees = Math.max(
    MIN_ANGLE_AXIS_DEGREES,
    Math.ceil(highestAngle / ANGLE_TICK_STEP_DEGREES) * ANGLE_TICK_STEP_DEGREES,
  );

  const toX = (timestampMs: number) => (((timestampMs - startedAtMs) / 1000) / maxSeconds) * size.width;
  const toY = (degrees: number) => size.height - (degrees / maxDegrees) * size.height;

  const shown = thin(validPoints, MAX_POINTS_PER_LINE);
  const pathFor = (angleOf: (point: AnglePoint) => number) =>
    shown
      .map((point, index) => `${index === 0 ? 'M' : 'L'}${round(toX(point.timestampMs))} ${round(toY(angleOf(point)))}`)
      .join(' ');

  const angleTicks: AngleTick[] = [];
  for (let degrees = 0; degrees <= maxDegrees; degrees += ANGLE_TICK_STEP_DEGREES) {
    angleTicks.push({ degrees, y: toY(degrees) });
  }

  return {
    algorithm1Path: pathFor((point) => point.algorithm1Degrees),
    algorithm2Path: pathFor((point) => point.algorithm2Degrees),
    maxSeconds,
    maxDegrees,
    angleTicks,
  };
}

/** Keeps every n-th point so at most `maxPoints` remain, always including the newest one. */
function thin(points: readonly AnglePoint[], maxPoints: number): AnglePoint[] {
  if (points.length <= maxPoints) {
    return [...points];
  }
  const step = Math.ceil(points.length / maxPoints);
  const kept = points.filter((_, index) => index % step === 0);
  const last = points[points.length - 1];
  if (kept[kept.length - 1] !== last) {
    kept.push(last);
  }
  return kept;
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}
