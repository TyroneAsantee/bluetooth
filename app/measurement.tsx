import { StyleSheet, Text, View } from 'react-native';

import type { Vector3 } from '@/models/types';
import { useMeasurementViewModel } from '@/viewmodels/useMeasurementViewModel';

/**
 * Measurement screen. For now it shows both algorithms' angles and the raw sensor values so
 * they can be checked on the phone; US-03.02 adds the live graph, stop, map and export.
 */
export default function MeasurementScreen() {
  const { status, latestReading, latestAngle, errorMessage } = useMeasurementViewModel();

  if (status === 'error') {
    return (
      <View style={styles.container}>
        <Text>{errorMessage}</Text>
      </View>
    );
  }

  if (status === 'starting' || latestReading === null || latestAngle === null) {
    return (
      <View style={styles.container}>
        <Text>Starting sensors…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.angles}>
        <View style={styles.angleColumn}>
          <Text style={styles.label}>Algorithm 1</Text>
          <Text style={styles.caption}>accelerometer + EWMA</Text>
          <Text style={styles.angle}>{latestAngle.algorithm1Degrees.toFixed(0)}°</Text>
        </View>
        <View style={styles.angleColumn}>
          <Text style={styles.label}>Algorithm 2</Text>
          <Text style={styles.caption}>complementary filter</Text>
          <Text style={styles.angle}>{latestAngle.algorithm2Degrees.toFixed(0)}°</Text>
        </View>
      </View>
      <Text style={styles.label}>Acceleration (g)</Text>
      <Text style={styles.values}>{formatVector(latestReading.acceleration, 2)}</Text>
      <Text style={styles.label}>Rotation (°/s)</Text>
      <Text style={styles.values}>{formatVector(latestReading.angularVelocity, 0)}</Text>
    </View>
  );
}

function formatVector(vector: Vector3, decimals: number): string {
  return `x ${vector.x.toFixed(decimals)}   y ${vector.y.toFixed(decimals)}   z ${vector.z.toFixed(decimals)}`;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 24,
  },
  label: {
    marginTop: 16,
    fontWeight: '600',
  },
  angles: {
    flexDirection: 'row',
    gap: 32,
  },
  angleColumn: {
    alignItems: 'center',
  },
  caption: {
    fontSize: 12,
  },
  angle: {
    fontSize: 56,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  values: {
    fontVariant: ['tabular-nums'],
  },
});
