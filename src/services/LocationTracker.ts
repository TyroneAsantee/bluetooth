import * as Location from 'expo-location';
import { Linking } from 'react-native';

import type { LocationPermission, LocationPoint } from '@/models/types';

/** Ask for a position about once per second (Android; iOS decides its own pace, ~1/s at this accuracy). */
const POSITION_INTERVAL_MS = 1000;

/** Receives every new GPS position. */
export type LocationListener = (point: LocationPoint) => void;

/**
 * Talks to the phone's location service (expo-location): permission (W-10) and
 * position updates during a measurement (W-08). Only foreground ("While Using the App")
 * permission is used: a measurement stops when the app goes to the background, so
 * background location is never needed.
 */
export class LocationTracker {
  private subscription: { remove(): void } | null = null;
  /** Bumped by every start/stop, so a slow start can tell it has been cancelled. */
  private generation = 0;

  /** Reads the current permission without asking. */
  async getPermission(): Promise<LocationPermission> {
    return toLocationPermission(await Location.getForegroundPermissionsAsync());
  }

  /** Shows the system dialog if it hasn't been answered yet; otherwise just reports the answer. */
  async requestPermission(): Promise<LocationPermission> {
    return toLocationPermission(await Location.requestForegroundPermissionsAsync());
  }

  /** Whether location is switched on for the whole phone (Settings → Privacy & Security → Location Services). */
  async isLocationServicesOn(): Promise<boolean> {
    return Location.hasServicesEnabledAsync();
  }

  /**
   * Starts position updates at the highest accuracy and calls `onPosition` for each one.
   * Needs a granted permission; throws if the phone refuses. Restarts if already running.
   */
  async startTracking(onPosition: LocationListener): Promise<void> {
    this.stopTracking();
    const generation = this.generation;
    const subscription = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.Highest, timeInterval: POSITION_INTERVAL_MS, distanceInterval: 0 },
      (location) => {
        onPosition({
          timestampMs: location.timestamp,
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        });
      },
    );
    if (generation !== this.generation) {
      // stopTracking() was called while we were starting: don't leave updates running.
      subscription.remove();
      return;
    }
    this.subscription = subscription;
  }

  /** Stops position updates. Safe to call when not tracking. */
  stopTracking(): void {
    this.generation += 1;
    this.subscription?.remove();
    this.subscription = null;
  }

  /** Opens this app's page in the phone's Settings, where a denied permission can be changed. */
  async openSettings(): Promise<void> {
    await Linking.openSettings();
  }
}

function toLocationPermission(response: Location.LocationPermissionResponse): LocationPermission {
  if (response.granted) return 'granted';
  if (response.status === Location.PermissionStatus.UNDETERMINED) return 'notAsked';
  // Android may show the dialog again after a first "no"; iOS never does (canAskAgain false).
  if (response.canAskAgain) return 'notAsked';
  return 'denied';
}
