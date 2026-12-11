import { AngleProcessor } from '../AngleProcessor';
import { ComplementaryFilter } from '../ComplementaryFilter';
import { EwmaFilter } from '../EwmaFilter';
import type { SensorReading, Vector3 } from '../types';

const ARM_DOWN: Vector3 = { x: 0, y: 1, z: 0 };
const ARM_OUT: Vector3 = { x: 0, y: 0, z: -1 };
const STILL: Vector3 = { x: 0, y: 0, z: 0 };

function reading(timestampMs: number, acceleration: Vector3, angularVelocity: Vector3 = STILL): SensorReading {
  return { timestampMs, acceleration, angularVelocity };
}

describe('AngleProcessor', () => {
  it('returnsBothAlgorithmsWithTheTimestamp', () => {
    const processor = new AngleProcessor();
    const point = processor.process(reading(1000, ARM_OUT));
    expect(point.timestampMs).toBe(1000);
    expect(point.algorithm1Degrees).toBeCloseTo(90, 5);
    expect(point.algorithm2Degrees).toBeCloseTo(90, 5);
  });

  it('feedsTheGyroscopeChangeIntoAlgorithmTwo', () => {
    // α = 0.5 for easy numbers. Raising the arm: ω_x = −100 °/s for 0.1 s → +10°.
    const processor = new AngleProcessor(new EwmaFilter(1), new ComplementaryFilter(0.5));
    processor.process(reading(0, ARM_DOWN));
    const point = processor.process(reading(100, ARM_DOWN, { x: -100, y: 0, z: 0 }));
    // y = 0.5 · 0 + 0.5 · (0 + 10) = 5
    expect(point.algorithm2Degrees).toBeCloseTo(5, 5);
    // Algorithm 1 only sees the accelerometer, which still says arm down.
    expect(point.algorithm1Degrees).toBeCloseTo(0, 5);
  });

  it('recoversFromABrokenTimestamp', () => {
    const processor = new AngleProcessor(new EwmaFilter(1), new ComplementaryFilter(0.5));
    processor.process(reading(0, ARM_DOWN));
    processor.process(reading(Number.NaN, ARM_DOWN));
    // The next good reading still integrates against the last good timestamp (0 → 100 ms).
    const point = processor.process(reading(100, ARM_DOWN, { x: -100, y: 0, z: 0 }));
    expect(point.algorithm2Degrees).toBeCloseTo(5, 5);
  });

  it('startsOverAfterReset', () => {
    const processor = new AngleProcessor();
    processor.process(reading(0, ARM_DOWN));
    processor.process(reading(20, ARM_DOWN));
    processor.reset();
    const point = processor.process(reading(5000, ARM_OUT));
    // Both start at the new accelerometer angle instead of blending with 0°.
    expect(point.algorithm1Degrees).toBeCloseTo(90, 5);
    expect(point.algorithm2Degrees).toBeCloseTo(90, 5);
  });
});
