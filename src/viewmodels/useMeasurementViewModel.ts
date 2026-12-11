import { useEffect, useRef, useState } from 'react';

import type { SensorReading } from '@/models/types';
import { PhoneSensorSource, SensorUnavailableError } from '@/services/PhoneSensorSource';

/** How often the screen is refreshed with the newest reading (sensors run at ~50 Hz). */
const SCREEN_REFRESH_MS = 200;

/** If no reading has arrived this long after starting, the sensors are treated as not working. */
const FIRST_READING_TIMEOUT_MS = 3000;

/** What the measurement screen can show. */
export type MeasurementStatus = 'starting' | 'running' | 'error';

/** State and actions for the measurement screen. */
export interface MeasurementViewModel {
  status: MeasurementStatus;
  latestReading: SensorReading | null;
  errorMessage: string | null;
}

/**
 * ViewModel for the measurement screen. For now it starts the phone's sensors when
 * the screen opens, stops them when it closes, and exposes the latest reading.
 * US-03.02 adds recording, stop and the two algorithms.
 */
export function useMeasurementViewModel(): MeasurementViewModel {
  const [status, setStatus] = useState<MeasurementStatus>('starting');
  const [latestReading, setLatestReading] = useState<SensorReading | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const newestReading = useRef<SensorReading | null>(null);

  useEffect(() => {
    const source = new PhoneSensorSource();
    // Guards against the screen closing while the availability check is still running.
    let isClosed = false;
    let firstReadingTimer: ReturnType<typeof setTimeout> | undefined;

    source
      .ensureAvailable()
      .then(() => {
        if (isClosed) return;
        source.start((reading) => {
          newestReading.current = reading;
        });
        setStatus('running');
        firstReadingTimer = setTimeout(() => {
          if (isClosed || newestReading.current !== null) return;
          source.stop();
          setErrorMessage('The motion sensors are not sending any data. Close this screen and try again.');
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

    // Re-render a few times per second instead of on every reading.
    const refreshTimer = setInterval(() => {
      setLatestReading(newestReading.current);
    }, SCREEN_REFRESH_MS);

    return () => {
      isClosed = true;
      clearInterval(refreshTimer);
      clearTimeout(firstReadingTimer);
      source.stop();
    };
  }, []);

  return { status, latestReading, errorMessage };
}
