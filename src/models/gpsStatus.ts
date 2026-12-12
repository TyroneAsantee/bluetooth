/**
 * The newest position may be at most this old to count as a fix. iOS sends no
 * "signal lost" event; positions simply stop arriving (normally about one per second).
 */
export const GPS_FIX_MAX_AGE_MS = 5000;

/**
 * What the measurement screen says about GPS (W-08, W-11):
 * - permissionOff: the app may not use location,
 * - servicesOff: location is switched off for the whole phone,
 * - waitingForFix: tracking, but no position yet,
 * - fix: positions are arriving,
 * - lost: there were positions, but none for GPS_FIX_MAX_AGE_MS,
 * - unavailable: the phone refused to start position updates for another reason.
 */
export type GpsStatus = 'permissionOff' | 'servicesOff' | 'unavailable' | 'waitingForFix' | 'fix' | 'lost';

/** What determineGpsStatus needs to know. */
export interface GpsStatusInput {
  permissionGranted: boolean;
  servicesOn: boolean;
  /** True if starting position updates failed (not permission, not services). */
  trackingFailed: boolean;
  /** When the newest position arrived (wall-clock ms); null if none yet. */
  lastPositionAtMs: number | null;
  nowMs: number;
}

/** Works out the GPS state from the permission, the phone's switch and the newest position's age. */
export function determineGpsStatus(input: GpsStatusInput): GpsStatus {
  if (!input.permissionGranted) return 'permissionOff';
  if (!input.servicesOn) return 'servicesOff';
  if (input.trackingFailed) return 'unavailable';
  if (input.lastPositionAtMs === null) return 'waitingForFix';
  return input.nowMs - input.lastPositionAtMs <= GPS_FIX_MAX_AGE_MS ? 'fix' : 'lost';
}
