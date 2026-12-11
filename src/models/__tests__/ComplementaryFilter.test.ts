import { COMPLEMENTARY_ALPHA, ComplementaryFilter, MAX_READING_GAP_SECONDS } from '../ComplementaryFilter';

const STEP = 0.02; // 50 Hz

describe('ComplementaryFilter', () => {
  it('startsAtTheAccelerometerAngle', () => {
    const filter = new ComplementaryFilter(0.02);
    expect(filter.filter(30, 5, 0)).toBe(30);
  });

  it('appliesTheComplementaryFormula', () => {
    const filter = new ComplementaryFilter(0.1);
    filter.filter(10, 0, 0);
    // y = 0.1 · 20 + 0.9 · (10 + 2) = 2 + 10.8 = 12.8
    expect(filter.filter(20, 2, STEP)).toBeCloseTo(12.8, 10);
  });

  it('ignoresAccelerometerJumpsDuringFastMovement', () => {
    // Arm raised 0° → 90° in 1 s (90 °/s). The gyroscope measures it exactly; the
    // accelerometer sees the true angle plus ±20° jumps from the arm's own acceleration.
    const filter = new ComplementaryFilter(0.02);
    filter.filter(0, 0, 0);
    let output = 0;
    let trueAngle = 0;
    for (let i = 1; i <= 50; i++) {
      trueAngle = 90 * i * STEP;
      const jump = i % 2 === 0 ? 20 : -20;
      output = filter.filter(trueAngle + jump, 90 * STEP, STEP);
      // Never more than 1° off, while the accelerometer alone is 20° off.
      expect(Math.abs(output - trueAngle)).toBeLessThan(1);
    }
    expect(output).toBeCloseTo(90, 0);
  });

  it('pullsGyroscopeDriftBackToTheAccelerometer', () => {
    // Phone held still at 45°, gyroscope wrongly reports 1 °/s for 30 s.
    const filter = new ComplementaryFilter(0.02);
    filter.filter(45, 0, 0);
    let output = 45;
    for (let i = 0; i < 30 * 50; i++) {
      output = filter.filter(45, 1 * STEP, STEP);
    }
    // Pure integration would have drifted to 75°; the filter settles about 1° above.
    expect(Math.abs(output - 45)).toBeLessThan(1.5);
  });

  it('restartsAfterAGap', () => {
    const filter = new ComplementaryFilter(0.02);
    filter.filter(10, 0, 0);
    expect(filter.filter(50, 3, MAX_READING_GAP_SECONDS + 0.1)).toBe(50);
  });

  it('restartsWhenTimeDoesNotMoveForward', () => {
    const filter = new ComplementaryFilter(0.02);
    filter.filter(10, 0, 0);
    expect(filter.filter(50, 3, 0)).toBe(50);
    expect(filter.filter(60, 3, -STEP)).toBe(60);
  });

  it('startsOverAfterReset', () => {
    const filter = new ComplementaryFilter(0.02);
    filter.filter(10, 0, 0);
    filter.filter(12, 1, STEP);
    filter.reset();
    expect(filter.filter(70, 5, STEP)).toBe(70);
  });

  it('skipsInvalidInputWithoutLosingHistory', () => {
    const filter = new ComplementaryFilter(0.1);
    filter.filter(10, 0, 0);
    expect(filter.filter(Number.NaN, 0, STEP)).toBe(10);
    expect(filter.filter(20, 2, STEP)).toBeCloseTo(12.8, 10);
  });

  it('usesTheDefaultAlphaWhenNoneIsGiven', () => {
    const filter = new ComplementaryFilter();
    filter.filter(0, 0, 0);
    expect(filter.filter(10, 0, STEP)).toBeCloseTo(COMPLEMENTARY_ALPHA * 10, 10);
  });

  it('rejectsAlphaOutsideZeroToOne', () => {
    expect(() => new ComplementaryFilter(0)).toThrow(RangeError);
    expect(() => new ComplementaryFilter(1.5)).toThrow(RangeError);
  });
});
