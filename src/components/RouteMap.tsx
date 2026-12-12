import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import type { MapRegion } from '@/models/routeRegion';
import type { LocationPoint } from '@/models/types';

const ROUTE_COLOR = '#1D4ED8';
const MAP_HEIGHT = 260;

interface RouteMapProps {
  /** Recorded GPS positions, in time order. */
  points: readonly LocationPoint[];
  /** Where the map starts (from models/routeRegion.ts); null when there are no positions. */
  region: MapRegion | null;
}

/**
 * The recorded route on a map (W-09): a line through all positions, a green start and
 * a red end marker. Without positions it shows a designed empty state instead (NIT-845).
 * On iOS this is Apple Maps (no API key needed).
 */
export function RouteMap({ points, region }: RouteMapProps) {
  if (region === null || points.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>No route recorded</Text>
        <Text style={styles.emptyBody}>
          Location was off, or no GPS position arrived during the measurement. The angles were recorded as
          normal.
        </Text>
      </View>
    );
  }

  const coordinates = points.map((point) => ({ latitude: point.latitude, longitude: point.longitude }));
  const start = coordinates[0];
  const end = coordinates[coordinates.length - 1];

  return (
    <View style={styles.mapFrame} accessible accessibilityLabel={`Map of the recorded route, ${points.length} positions`}>
      <MapView style={styles.map} initialRegion={region} pitchEnabled={false} rotateEnabled={false}>
        {coordinates.length > 1 && (
          <Polyline coordinates={coordinates} strokeColor={ROUTE_COLOR} strokeWidth={4} />
        )}
        <Marker coordinate={start} pinColor="green" title="Start" />
        {coordinates.length > 1 && <Marker coordinate={end} pinColor="red" title="End" />}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  mapFrame: {
    height: MAP_HEIGHT,
    borderRadius: 12,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
  empty: {
    gap: 4,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#FFFAEB',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptyBody: {
    fontSize: 15,
    lineHeight: 21,
  },
});
