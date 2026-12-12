import { MeasurementRecorder } from '../MeasurementRecorder';
import type { AnglePoint, LocationPoint } from '../types';

function location(timestampMs: number, latitude = 59.35, longitude = 18.07): LocationPoint {
  return { timestampMs, latitude, longitude };
}

function point(timestampMs: number, degrees = 10): AnglePoint {
  return { timestampMs, algorithm1Degrees: degrees, algorithm2Degrees: degrees };
}

describe('MeasurementRecorder', () => {
  it('recordsPointsWhileRecording', () => {
    const recorder = new MeasurementRecorder();
    recorder.start(1000);
    expect(recorder.add(point(1020))).toBe(true);
    expect(recorder.add(point(1040))).toBe(true);
    expect(recorder.measurement()?.anglePoints).toEqual([point(1020), point(1040)]);
  });

  it('ignoresPointsAfterStop', () => {
    // A sensor callback can still arrive just after the user pressed Stop.
    const recorder = new MeasurementRecorder();
    recorder.start(1000);
    recorder.add(point(1020));
    recorder.stop(1030);
    expect(recorder.add(point(1040))).toBe(false);
    expect(recorder.measurement()?.anglePoints).toHaveLength(1);
  });

  it('ignoresPointsBeforeStart', () => {
    const recorder = new MeasurementRecorder();
    expect(recorder.add(point(500))).toBe(false);
    expect(recorder.measurement()).toBeNull();
    expect(recorder.isRecording).toBe(false);
  });

  it('startClearsThePreviousMeasurement', () => {
    const recorder = new MeasurementRecorder();
    recorder.start(1000);
    recorder.add(point(1020));
    recorder.stop(1100);
    recorder.start(5000);
    expect(recorder.measurement()).toEqual({ startedAtMs: 5000, stoppedAtMs: null, anglePoints: [], locationPoints: [] });
    expect(recorder.isRecording).toBe(true);
  });

  it('setsStartAndStopTimes', () => {
    const recorder = new MeasurementRecorder();
    recorder.start(1000);
    expect(recorder.measurement()?.stoppedAtMs).toBeNull();
    recorder.stop(11000);
    recorder.stop(99000); // a second stop changes nothing
    expect(recorder.measurement()).toMatchObject({ startedAtMs: 1000, stoppedAtMs: 11000 });
    expect(recorder.isRecording).toBe(false);
  });

  it('returnsACopyThatCannotChangeTheRecording', () => {
    const recorder = new MeasurementRecorder();
    recorder.start(1000);
    recorder.add(point(1020, 10));
    const copy = recorder.measurement();
    copy?.anglePoints.push(point(9999));
    if (copy) copy.anglePoints[0].algorithm1Degrees = 80;
    expect(recorder.measurement()?.anglePoints).toEqual([point(1020, 10)]);
  });

  it('recordsLocationsWhileRecording', () => {
    const recorder = new MeasurementRecorder();
    recorder.start(1000);
    expect(recorder.addLocation(location(1500))).toBe(true);
    expect(recorder.addLocation(location(2500))).toBe(true);
    expect(recorder.measurement()?.locationPoints).toEqual([location(1500), location(2500)]);
    expect(recorder.locationCount).toBe(2);
  });

  it('ignoresLocationsAfterStop', () => {
    const recorder = new MeasurementRecorder();
    recorder.start(1000);
    recorder.addLocation(location(1500));
    recorder.stop(2000);
    expect(recorder.addLocation(location(2500))).toBe(false);
    expect(recorder.measurement()?.locationPoints).toHaveLength(1);
  });

  it('ignoresInvalidLocations', () => {
    const recorder = new MeasurementRecorder();
    recorder.start(1000);
    expect(recorder.addLocation(location(1500, Number.NaN))).toBe(false);
    expect(recorder.locationCount).toBe(0);
  });

  it('startClearsTheLocations', () => {
    const recorder = new MeasurementRecorder();
    recorder.start(1000);
    recorder.addLocation(location(1500));
    recorder.stop(2000);
    recorder.start(5000);
    expect(recorder.measurement()?.locationPoints).toEqual([]);
  });
});
