import { determineGpsStatus, GPS_FIX_MAX_AGE_MS } from '../gpsStatus';

const NOW = 1_000_000;
const OK = { permissionGranted: true, servicesOn: true, trackingFailed: false, nowMs: NOW };

describe('determineGpsStatus', () => {
  it('reportsPermissionOff', () => {
    expect(
      determineGpsStatus({ ...OK, permissionGranted: false, servicesOn: false, lastPositionAtMs: null }),
    ).toBe('permissionOff');
  });

  it('reportsServicesOff', () => {
    expect(determineGpsStatus({ ...OK, servicesOn: false, lastPositionAtMs: null })).toBe('servicesOff');
  });

  it('reportsUnavailableWhenTrackingFailed', () => {
    expect(determineGpsStatus({ ...OK, trackingFailed: true, lastPositionAtMs: null })).toBe('unavailable');
  });

  it('waitsForTheFirstFix', () => {
    expect(determineGpsStatus({ ...OK, lastPositionAtMs: null })).toBe('waitingForFix');
  });

  it('reportsAFixWhilePositionsArrive', () => {
    expect(determineGpsStatus({ ...OK, lastPositionAtMs: NOW - 1000 })).toBe('fix');
    expect(determineGpsStatus({ ...OK, lastPositionAtMs: NOW - GPS_FIX_MAX_AGE_MS })).toBe('fix');
  });

  it('reportsLostAfterFiveSecondsWithoutAPosition', () => {
    expect(determineGpsStatus({ ...OK, lastPositionAtMs: NOW - GPS_FIX_MAX_AGE_MS - 1 })).toBe('lost');
  });

  it('reportsAFixAgainWhenPositionsReturn', () => {
    const lostAt = NOW + 10_000;
    expect(determineGpsStatus({ ...OK, lastPositionAtMs: NOW, nowMs: lostAt })).toBe('lost');
    expect(determineGpsStatus({ ...OK, lastPositionAtMs: lostAt, nowMs: lostAt + 200 })).toBe('fix');
  });
});
