import { EWMA_ALPHA, EwmaFilter } from '../EwmaFilter';

describe('EwmaFilter', () => {
  it('passesFirstValueThrough', () => {
    const filter = new EwmaFilter(0.1);
    expect(filter.filter(42)).toBe(42);
  });

  it('appliesTheEwmaFormula', () => {
    const filter = new EwmaFilter(0.1);
    filter.filter(0);
    // y(1) = 0.1 · 10 + 0.9 · 0 = 1
    expect(filter.filter(10)).toBeCloseTo(1, 10);
    // y(2) = 0.1 · 10 + 0.9 · 1 = 1.9
    expect(filter.filter(10)).toBeCloseTo(1.9, 10);
  });

  it('doesNotFilterWhenAlphaIsOne', () => {
    const filter = new EwmaFilter(1);
    filter.filter(5);
    expect(filter.filter(80)).toBe(80);
  });

  it('approachesASteadyInput', () => {
    const filter = new EwmaFilter(0.1);
    filter.filter(0);
    let output = 0;
    for (let i = 0; i < 100; i++) {
      output = filter.filter(90);
    }
    expect(output).toBeCloseTo(90, 2);
  });

  it('startsOverAfterReset', () => {
    const filter = new EwmaFilter(0.1);
    filter.filter(0);
    filter.filter(10);
    filter.reset();
    expect(filter.filter(50)).toBe(50);
  });

  it('usesTheDefaultAlphaWhenNoneIsGiven', () => {
    const filter = new EwmaFilter();
    filter.filter(0);
    expect(filter.filter(10)).toBeCloseTo(EWMA_ALPHA * 10, 10);
  });

  it('skipsInvalidInputWithoutLosingHistory', () => {
    const filter = new EwmaFilter(0.1);
    filter.filter(0);
    expect(filter.filter(Number.NaN)).toBe(0);
    // y = 0.1 · 10 + 0.9 · 0 = 1, as if the NaN never arrived
    expect(filter.filter(10)).toBeCloseTo(1, 10);
  });

  it('rejectsAlphaOutsideZeroToOne', () => {
    expect(() => new EwmaFilter(0)).toThrow(RangeError);
    expect(() => new EwmaFilter(1.5)).toThrow(RangeError);
  });
});
