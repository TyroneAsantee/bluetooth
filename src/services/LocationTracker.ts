import * as Location from 'expo-location';
import { Linking } from 'react-native';

import type { LocationPermission } from '@/models/types';

/**
 * Talks to the phone's location service (expo-location). This story covers the
 * permission (W-10); US-04.02 adds position updates and no-fix detection.
 * Only foreground ("While Using the App") permission is used: a measurement stops
 * when the app goes to the background, so background location is never needed.
 */
export class LocationTracker {
  /** Reads the current permission without asking. */
  async getPermission(): Promise<LocationPermission> {
    return toLocationPermission(await Location.getForegroundPermissionsAsync());
  }

  /** Shows the system dialog if it hasn't been answered yet; otherwise just reports the answer. */
  async requestPermission(): Promise<LocationPermission> {
    return toLocationPermission(await Location.requestForegroundPermissionsAsync());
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
