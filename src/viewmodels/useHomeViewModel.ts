import { useEffect, useState } from 'react';

import { PhoneSensorSource, SensorUnavailableError } from '@/services/PhoneSensorSource';

/** What the home screen can show about the phone's motion sensors. */
export type SensorCheckStatus = 'checking' | 'ready' | 'unavailable';

/** State for the home screen. */
export interface HomeViewModel {
  sensorStatus: SensorCheckStatus;
  /** Why a measurement can't start; null unless sensorStatus is 'unavailable'. */
  unavailableMessage: string | null;
  /** True when the user may start a measurement. */
  canStartMeasurement: boolean;
}

/**
 * ViewModel for the home screen: checks once that the accelerometer and gyroscope
 * can be used, so the start button is only offered when a measurement can work.
 * Navigation to the measurement screen stays in the screen (STYLE.md).
 */
export function useHomeViewModel(): HomeViewModel {
  const [sensorStatus, setSensorStatus] = useState<SensorCheckStatus>('checking');
  const [unavailableMessage, setUnavailableMessage] = useState<string | null>(null);

  useEffect(() => {
    // Guards against the screen closing before the check finishes.
    let isClosed = false;

    new PhoneSensorSource()
      .ensureAvailable()
      .then(() => {
        if (!isClosed) setSensorStatus('ready');
      })
      .catch((error: unknown) => {
        if (isClosed) return;
        setUnavailableMessage(
          error instanceof SensorUnavailableError
            ? `This phone's ${error.sensor} can't be used, so the arm angle can't be measured.`
            : "The phone's motion sensors could not be checked.",
        );
        setSensorStatus('unavailable');
      });

    return () => {
      isClosed = true;
    };
  }, []);

  return {
    sensorStatus,
    unavailableMessage,
    canStartMeasurement: sensorStatus === 'ready',
  };
}
