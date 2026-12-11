import { buildGraphGeometry, MAX_POINTS_PER_LINE } from '../graphGeometry';
import type { AnglePoint } from '../types';

const SIZE = { width: 300, height: 120 };
const START = 1_000_000;

function point(secondsAfterStart: number, algorithm1Degrees: number, algorithm2Degrees = algorithm1Degrees): AnglePoint {
  return { timestampMs: START + secondsAfterStart * 1000, algorithm1Degrees, algorithm2Degrees };
}

/** Reads the coordinates back out of an "M x y L x y …" path. */
function coordinates(path: string): Array<[number, number]> {
  return path
    .split(/[ML]/)
    .filter((part) => part.trim() !== '')
    .map((part) => part.trim().split(' ').map(Number) as [number, number]);
}

describe('buildGraphGeometry', () => {
  it('placesTheFirstPointAtTheLeftEdge', () => {
    const geometry = buildGraphGeometry([point(0, 0)], START, SIZE);
    expect(coordinates(geometry.algorithm1Path)[0][0]).toBe(0);
  });

  it('placesZeroDegreesAtTheBottom', () => {
    const geometry = buildGraphGeometry([point(0, 0)], START, SIZE);
    expect(coordinates(geometry.algorithm1Path)[0][1]).toBe(SIZE.height);
  });

  it('placesNinetyDegreesAtThreeQuartersHeight', () => {
    // Axis 0–120°: 90° is three quarters of the way up, i.e. a quarter from the top.
    const geometry = buildGraphGeometry([point(0, 90)], START, SIZE);
    expect(coordinates(geometry.algorithm1Path)[0][1]).toBe(SIZE.height / 4);
  });

  it('drawsEachAlgorithmOnItsOwnLine', () => {
    const geometry = buildGraphGeometry([point(0, 0, 60)], START, SIZE);
    expect(coordinates(geometry.algorithm1Path)[0][1]).toBe(120);
    expect(coordinates(geometry.algorithm2Path)[0][1]).toBe(60);
  });

  it('showsAtLeastTenSeconds', () => {
    // 5 s into a recording, the newest point sits halfway across a 10 s axis.
    const geometry = buildGraphGeometry([point(0, 0), point(5, 0)], START, SIZE);
    expect(geometry.maxSeconds).toBe(10);
    expect(coordinates(geometry.algorithm1Path)[1][0]).toBe(150);
  });

  it('stretchesTheTimeAxisForLongRecordings', () => {
    const geometry = buildGraphGeometry([point(0, 0), point(30, 0)], START, SIZE);
    expect(geometry.maxSeconds).toBe(30);
    expect(coordinates(geometry.algorithm1Path)[1][0]).toBe(SIZE.width);
  });

  it('growsTheAngleAxisForOvershoot', () => {
    const geometry = buildGraphGeometry([point(0, 130)], START, SIZE);
    expect(geometry.maxDegrees).toBe(150);
    expect(geometry.angleTicks.map((tick) => tick.degrees)).toEqual([0, 30, 60, 90, 120, 150]);
  });

  it('thinsLongRecordingsButKeepsTheLastPoint', () => {
    const points = Array.from({ length: 1501 }, (_, index) => point(index * 0.02, index % 90));
    const geometry = buildGraphGeometry(points, START, SIZE);
    const drawn = coordinates(geometry.algorithm1Path);
    expect(drawn.length).toBeLessThanOrEqual(MAX_POINTS_PER_LINE + 1);
    expect(drawn[drawn.length - 1][0]).toBe(SIZE.width);
  });

  it('skipsPointsWithInvalidAngles', () => {
    const geometry = buildGraphGeometry([point(0, 0), point(1, Number.NaN, 10), point(2, 30)], START, SIZE);
    expect(coordinates(geometry.algorithm1Path)).toHaveLength(2);
    const onlyAlgorithm2Broken = buildGraphGeometry([point(0, 0), point(1, 10, Number.NaN), point(2, 30)], START, SIZE);
    expect(coordinates(onlyAlgorithm2Broken.algorithm2Path)).toHaveLength(2);
  });

  it('returnsEmptyPathsWithoutPoints', () => {
    const geometry = buildGraphGeometry([], START, SIZE);
    expect(geometry.algorithm1Path).toBe('');
    expect(geometry.algorithm2Path).toBe('');
    expect(geometry.maxSeconds).toBe(10);
    expect(geometry.maxDegrees).toBe(120);
  });
});
