import { useEffect, useRef, useState } from 'react';

import type { LocationPermission } from '@/models/types';

import { watchAppReturningToForeground } from '@/services/AppLifecycleWatcher';
import { LocationTracker } from '@/services/LocationTracker';
import { PhoneSensorSource, SensorUnavailableError } from '@/services/PhoneSensorSource';

/** What the home screen can show about the phone's motion sensors. */
export type SensorCheckStatus = 'checking' | 'ready' | 'unavailable';

/** State and actions for the home screen. */
export interface HomeViewModel {
  sensorStatus: SensorCheckStatus;
  /** Why a measurement can't start; null unless sensorStatus is 'unavailable'. */
  unavailableMessage: string | null;
  /** Location permission (W-10); null while it is being read. */
  locationPermission: LocationPermission | null;
  /** True when the user may start a measurement (sensors ready, not already starting). */
  canStartMeasurement: boolean;
  /**
   * Prepares a measurement: asks for location permission the first time (W-10).
   * Resolves whatever the answer is, because measuring works without GPS; the screen
   * then navigates to the measurement screen. Rejects if a start is already running,
   * so a double tap navigates only once.
   */
  startMeasurement: () => Promise<void>;
  /** Opens iOS Settings so a denied location permission can be changed. */
  openLocationSettings: () => void;
}

/**
 * ViewModel for the home screen: checks that the motion sensors can be used and
 * where the location permission stands. Navigation stays in the screen (STYLE.md).
 */
export function useHomeViewModel(): HomeViewModel {
  const [sensorStatus, setSensorStatus] = useState<SensorCheckStatus>('checking');
  const [unavailableMessage, setUnavailableMessage] = useState<string | null>(null);
  const [locationPermission, setLocationPermission] = useState<LocationPermission | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [locationTracker] = useState(() => new LocationTracker());
  // Set at once (unlike state), so two taps in the same frame can't both start.
  const isStartingNow = useRef(false);

  // Motion sensors: checked once when Home opens.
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

  // Location permission: read when Home opens and again whenever the app comes back
  // to the foreground (the user may have changed it in Settings).
  useEffect(() => {
    let isClosed = false;
    const readPermission = () => {
      locationTracker
        .getPermission()
        .then((permission) => {
          if (!isClosed) setLocationPermission(permission);
        })
        // If it can't be read, treat it as denied: measuring still works without GPS.
        .catch(() => {
          if (!isClosed) setLocationPermission('denied');
        });
    };
    readPermission();
    const stopWatching = watchAppReturningToForeground(readPermission);
    return () => {
      isClosed = true;
      stopWatching();
    };
  }, [locationTracker]);

  async function startMeasurement(): Promise<void> {
    if (isStartingNow.current) {
      throw new Error('A measurement is already being started.');
    }
    isStartingNow.current = true;
    setIsStarting(true);
    try {
      if (locationPermission === 'notAsked') {
        setLocationPermission(await locationTracker.requestPermission());
      }
    } catch {
      // A failed request must not block measuring (W-10: the app stays usable).
      setLocationPermission('denied');
    } finally {
      isStartingNow.current = false;
      setIsStarting(false);
    }
  }

  function openLocationSettings(): void {
    locationTracker.openSettings().catch(() => {
      // Nothing useful to show: the denied card already explains where to change it.
    });
  }

  return {
    sensorStatus,
    unavailableMessage,
    locationPermission,
    canStartMeasurement: sensorStatus === 'ready' && locationPermission !== null && !isStarting,
    startMeasurement,
    openLocationSettings,
  };
}
