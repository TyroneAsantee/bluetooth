import type { LocationPoint } from './types';

/** Extra space around the route, as a share of its size on each axis (0.2 = 20 %). */
export const ROUTE_MARGIN = 0.2;

/** The map never zooms in closer than this, so a route where you stood still stays readable. */
export const MIN_SPAN_METRES = 100;

/** One degree of latitude is about this long everywhere on Earth. */
const METRES_PER_DEGREE_LATITUDE = 111_320;

/** The part of the map to show: a centre plus how many degrees it spans (react-native-maps' Region). */
export interface MapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

/**
 * Works out where the route map should start (W-09): centred on the recorded positions,
 * spanning all of them plus ROUTE_MARGIN, and at least MIN_SPAN_METRES across.
 * Returns null when there is no valid position to show.
 */
export function routeRegion(points: readonly LocationPoint[]): MapRegion | null {
  const valid = points.filter((point) => Number.isFinite(point.latitude) && Number.isFinite(point.longitude));
  if (valid.length === 0) {
    return null;
  }

  const latitudes = valid.map((point) => point.latitude);
  const longitudes = valid.map((point) => point.longitude);
  const minLatitude = Math.min(...latitudes);
  const maxLatitude = Math.max(...latitudes);
  const minLongitude = Math.min(...longitudes);
  const maxLongitude = Math.max(...longitudes);
  const centreLatitude = (minLatitude + maxLatitude) / 2;

  // A degree of longitude shrinks toward the poles: cos(59°) ≈ 0.5 in Stockholm.
  const metresPerDegreeLongitude = METRES_PER_DEGREE_LATITUDE * Math.cos((centreLatitude * Math.PI) / 180);
  const minLatitudeDelta = MIN_SPAN_METRES / METRES_PER_DEGREE_LATITUDE;
  const minLongitudeDelta = MIN_SPAN_METRES / Math.max(metresPerDegreeLongitude, 1);

  return {
    latitude: centreLatitude,
    longitude: (minLongitude + maxLongitude) / 2,
    latitudeDelta: Math.max((maxLatitude - minLatitude) * (1 + 2 * ROUTE_MARGIN), minLatitudeDelta),
    longitudeDelta: Math.max((maxLongitude - minLongitude) * (1 + 2 * ROUTE_MARGIN), minLongitudeDelta),
  };
}
