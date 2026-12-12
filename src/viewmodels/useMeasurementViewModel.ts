import { useEffect, useRef, useState } from 'react';

import { AngleProcessor } from '@/models/AngleProcessor';
import { determineGpsStatus } from '@/models/gpsStatus';
import type { GpsStatus } from '@/models/gpsStatus';
import { MeasurementRecorder } from '@/models/MeasurementRecorder';
import { routeRegion } from '@/models/routeRegion';
import type { MapRegion } from '@/models/routeRegion';
import type { AnglePoint, Measurement } from '@/models/types';
import { watchAppGoingToBackground } from '@/services/AppLifecycleWatcher';
import { LocationTracker } from '@/services/LocationTracker';
import { PhoneSensorSource, SensorUnavailableError } from '@/services/PhoneSensorSource';

/** How often the screen is refreshed while recording (sensors run at ~50 Hz). */
const SCREEN_REFRESH_MS = 200;

/** If no reading has arrived this long after starting, the sensors are treated as not working. */
const FIRST_READING_TIMEOUT_MS = 3000;

/** The measurement screen's states (STYLE.md "UI states"). */
export type MeasurementStatus = 'starting' | 'recording' | 'stopped' | 'error';

/** The finished measurement plus the numbers the results view shows. */
export interface MeasurementSummary {
  measurement: Measurement;
  durationSeconds: number;
  readingCount: number;
  readingsPerSecond: number;
  /** Number of GPS positions recorded (W-08). */
  positionCount: number;
  /** Where the route map starts (W-09); null when no position was recorded. */
  routeRegion: MapRegion | null;
  /** True when the app went to the background and stopped the recording itself. */
  stoppedByBackground: boolean;
}

/** State and actions for the measurement screen. */
export interface MeasurementViewModel {
  status: MeasurementStatus;
  /** Both algorithms' newest angle; null until the first reading. */
  latestAngle: AnglePoint | null;
  /** Seconds since recording started (updated a few times per second). */
  elapsedSeconds: number;
  /** All points recorded so far, for the live graph (a new copy a few times per second). */
  recordedPoints: AnglePoint[];
  /** When recording started (the graph's time zero); null before it starts. */
  recordingStartedAtMs: number | null;
  /** GPS state while recording (W-11); a GPS problem never stops the angle recording. */
  gpsStatus: GpsStatus;
  /** GPS positions recorded so far. */
  positionCount: number;
  /** Set once the measurement has stopped. */
  summary: MeasurementSummary | null;
  errorMessage: string | null;
  /** Ends the recording and stops the sensors (W-05). */
  stopMeasurement: () => void;
}

/**
 * ViewModel for the measurement screen. Opening the screen starts a new measurement:
 * every sensor reading goes through AngleProcessor into the MeasurementRecorder (W-04),
 * and GPS positions are recorded next to it when allowed (W-08, W-11).
 * Stop, or the app going to the background, ends it; leaving the screen while
 * recording throws it away. The live graph redraws a few times per second; after stop it
 * shows the whole recording. Export (EPIC 05) builds on the summary.
 */
export function useMeasurementViewModel(): MeasurementViewModel {
  const [status, setStatus] = useState<MeasurementStatus>('starting');
  const [latestAngle, setLatestAngle] = useState<AnglePoint | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [recordedPoints, setRecordedPoints] = useState<AnglePoint[]>([]);
  const [recordingStartedAtMs, setRecordingStartedAtMs] = useState<number | null>(null);
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>('waitingForFix');
  const [positionCount, setPositionCount] = useState(0);
  const [summary, setSummary] = useState<MeasurementSummary | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Live objects for this screen visit. Refs, not state: they change ~50×/s and must not re-render.
  const sourceRef = useRef<PhoneSensorSource | null>(null);
  const locationTrackerRef = useRef<LocationTracker | null>(null);
  const recorderRef = useRef<MeasurementRecorder | null>(null);
  const newestAngle = useRef<AnglePoint | null>(null);

  /** Ends the recording once; later calls (double tap, background after stop) do nothing. */
  function finishRecording(stoppedByBackground: boolean): void {
    const recorder = recorderRef.current;
    if (recorder === null || !recorder.isRecording) return;

    sourceRef.current?.stop();
    locationTrackerRef.current?.stopTracking();
    recorder.stop(Date.now());
    const measurement = recorder.measurement();
    if (measurement === null || measurement.stoppedAtMs === null) return;

    const readingCount = measurement.anglePoints.length;
    if (readingCount === 0) {
      // Stopped (e.g. app went to the background) before the sensors sent anything.
      setErrorMessage('The measurement stopped before any readings arrived. Go back and start again.');
      setStatus('error');
      return;
    }
    const durationSeconds = (measurement.stoppedAtMs - measurement.startedAtMs) / 1000;
    setSummary({
      measurement,
      durationSeconds,
      readingCount,
      readingsPerSecond: durationSeconds > 0 ? readingCount / durationSeconds : 0,
      positionCount: measurement.locationPoints.length,
      routeRegion: routeRegion(measurement.locationPoints),
      stoppedByBackground,
    });
    setLatestAngle(newestAngle.current);
    setElapsedSeconds(durationSeconds);
    setStatus('stopped');
  }

  // Start a new measurement when the screen opens; clean up when it closes.
  useEffect(() => {
    const source = new PhoneSensorSource();
    const angleProcessor = new AngleProcessor();
    const recorder = new MeasurementRecorder();
    const locationTracker = new LocationTracker();
    sourceRef.current = source;
    locationTrackerRef.current = locationTracker;
    recorderRef.current = recorder;
    newestAngle.current = null;

    // Guards against the screen closing while the availability check is still running.
    let isClosed = false;
    let firstReadingTimer: ReturnType<typeof setTimeout> | undefined;
    let recordingStartedAtMs = 0;

    // GPS facts for determineGpsStatus; written by startLocation(), read by the refresh timer.
    let locationChecked = false;
    let permissionGranted = false;
    let servicesOn = false;
    let trackingFailed = false;
    let lastPositionAtMs: number | null = null;

    /** Starts GPS next to the sensors (W-08). Failures only change the GPS line (W-11). */
    async function startLocation(): Promise<void> {
      try {
        permissionGranted = (await locationTracker.getPermission()) === 'granted';
        if (permissionGranted) {
          servicesOn = await locationTracker.isLocationServicesOn();
        }
        locationChecked = true;
        if (!permissionGranted || !servicesOn || isClosed || !recorder.isRecording) return;
        await locationTracker.startTracking((position) => {
          if (recorder.addLocation(position)) {
            // Age is measured from arrival: iOS's first fix can carry an older, cached timestamp.
            lastPositionAtMs = Date.now();
          }
        });
        // Stopped or left while tracking was starting: don't leave it running.
        if (isClosed || !recorder.isRecording) locationTracker.stopTracking();
      } catch (error: unknown) {
        // Rare (permission and services were just checked). Shown as its own GPS state;
        // the angle recording continues (W-11).
        console.warn('GPS could not be started', error);
        trackingFailed = true;
        locationChecked = true;
      }
    }

    source
      .ensureAvailable()
      .then(() => {
        if (isClosed) return;
        recordingStartedAtMs = Date.now();
        recorder.start(recordingStartedAtMs);
        setRecordingStartedAtMs(recordingStartedAtMs);
        source.start((reading) => {
          const point = angleProcessor.process(reading);
          // add() returns false after stop, so late callbacks don't change the screen either.
          if (recorder.add(point)) {
            newestAngle.current = point;
          }
        });
        setStatus('recording');
        void startLocation();
        firstReadingTimer = setTimeout(() => {
          // Nothing to do if readings arrived, or the user already stopped / left.
          if (isClosed || !recorder.isRecording || newestAngle.current !== null) return;
          source.stop();
          locationTracker.stopTracking();
          recorder.stop(Date.now());
          setErrorMessage('The motion sensors are not sending any data. Go back and try again.');
          setStatus('error');
        }, FIRST_READING_TIMEOUT_MS);
      })
      .catch((error: unknown) => {
        if (isClosed) return;
        setErrorMessage(
          error instanceof SensorUnavailableError
            ? `This phone's ${error.sensor} can't be used, so the arm angle can't be measured.`
            : 'The motion sensors could not be started.',
        );
        setStatus('error');
      });

    // Refresh the live values a few times per second instead of on every reading.
    const refreshTimer = setInterval(() => {
      if (!recorder.isRecording) return;
      setLatestAngle(newestAngle.current);
      setElapsedSeconds((Date.now() - recordingStartedAtMs) / 1000);
      // A new array each time, so React sees the change and redraws the graph.
      setRecordedPoints(recorder.measurement()?.anglePoints ?? []);
      setPositionCount(recorder.locationCount);
      setGpsStatus(
        locationChecked
          ? determineGpsStatus({ permissionGranted, servicesOn, trackingFailed, lastPositionAtMs, nowMs: Date.now() })
          : 'waitingForFix',
      );
    }, SCREEN_REFRESH_MS);

    return () => {
      isClosed = true;
      clearInterval(refreshTimer);
      clearTimeout(firstReadingTimer);
      // Leaving the screen while recording throws the measurement away.
      source.stop();
      locationTracker.stopTracking();
      recorder.stop(Date.now());
    };
  }, []);

  // Decision 2026-12-11 (SPEC.md section 6): going to the background stops the measurement.
  useEffect(() => watchAppGoingToBackground(() => finishRecording(true)), []);

  return {
    status,
    latestAngle,
    elapsedSeconds,
    recordedPoints,
    recordingStartedAtMs,
    gpsStatus,
    positionCount,
    summary,
    errorMessage,
    stopMeasurement: () => finishRecording(false),
  };
}
