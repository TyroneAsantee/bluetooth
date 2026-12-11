import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AngleGraph } from '@/components/AngleGraph';
import type { AnglePoint } from '@/models/types';
import { useMeasurementViewModel } from '@/viewmodels/useMeasurementViewModel';

/**
 * Measurement screen: records while open (W-04) with a live graph (W-07), Stop ends it
 * (W-05), then shows the full graph and a summary. EPIC 04 adds the map, EPIC 05 export.
 * Styling is replaced by theme.ts in EPIC 06.
 */
export default function MeasurementScreen() {
  const {
    status,
    latestAngle,
    elapsedSeconds,
    recordedPoints,
    recordingStartedAtMs,
    summary,
    errorMessage,
    stopMeasurement,
  } = useMeasurementViewModel();

  if (status === 'error') {
    return (
      <View style={styles.centered}>
        <Text accessibilityRole="alert" style={styles.error}>
          {errorMessage}
        </Text>
      </View>
    );
  }

  if (status === 'starting' || latestAngle === null) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator accessibilityLabel="Starting the motion sensors" />
        <Text style={styles.body}>Starting sensors…</Text>
      </View>
    );
  }

  if (status === 'stopped' && summary !== null) {
    return (
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.container}>
        <Text style={styles.heading}>Measurement finished</Text>
        {summary.stoppedByBackground && (
          <Text style={styles.note}>The app went to the background, so the recording stopped there.</Text>
        )}
        <AngleReadout angle={latestAngle} label="Last angle" />
        <AngleGraph points={summary.measurement.anglePoints} startedAtMs={summary.measurement.startedAtMs} />
        <View style={styles.summary}>
          <SummaryRow label="Duration" value={`${summary.durationSeconds.toFixed(1)} s`} />
          <SummaryRow label="Readings" value={`${summary.readingCount}`} />
          <SummaryRow label="Readings per second" value={summary.readingsPerSecond.toFixed(0)} />
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          style={({ pressed }) => [styles.button, styles.secondaryButton, pressed && styles.buttonPressed]}
        >
          <Text style={[styles.buttonText, styles.secondaryButtonText]}>Done</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.container}>
      <View style={styles.recordingRow}>
        <Text style={styles.recording}>● Recording</Text>
        <Text style={styles.elapsed}>{elapsedSeconds.toFixed(1)} s</Text>
      </View>
      <AngleReadout angle={latestAngle} label="Live angle" />
      {recordingStartedAtMs !== null && <AngleGraph points={recordedPoints} startedAtMs={recordingStartedAtMs} />}
      <Pressable
        accessibilityRole="button"
        onPress={stopMeasurement}
        style={({ pressed }) => [styles.button, styles.stopButton, pressed && styles.buttonPressed]}
      >
        <Text style={styles.buttonText}>Stop</Text>
      </Pressable>
    </ScrollView>
  );
}

/** Both algorithms' angles side by side. */
function AngleReadout({ angle, label }: { angle: AnglePoint; label: string }) {
  return (
    <View style={styles.readout}>
      <Text style={styles.caption}>{label}</Text>
      <View style={styles.angles}>
        <View style={styles.angleColumn}>
          <Text style={styles.label}>Algorithm 1</Text>
          <Text style={styles.caption}>accelerometer + EWMA</Text>
          <Text style={styles.angle}>{angle.algorithm1Degrees.toFixed(0)}°</Text>
        </View>
        <View style={styles.angleColumn}>
          <Text style={styles.label}>Algorithm 2</Text>
          <Text style={styles.caption}>complementary filter</Text>
          <Text style={styles.angle}>{angle.algorithm2Degrees.toFixed(0)}°</Text>
        </View>
      </View>
    </View>
  );
}

/** One label/value line in the results summary. */
function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.body}>{label}</Text>
      <Text style={[styles.body, styles.summaryValue]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  container: {
    flexGrow: 1,
    padding: 24,
    gap: 24,
  },
  heading: {
    fontSize: 22,
    fontWeight: '700',
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
  },
  note: {
    fontSize: 15,
    lineHeight: 21,
    color: '#92400E',
  },
  error: {
    fontSize: 16,
    lineHeight: 22,
    color: '#B42318',
    textAlign: 'center',
  },
  recordingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recording: {
    fontSize: 16,
    fontWeight: '600',
    color: '#B42318',
  },
  elapsed: {
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  readout: {
    gap: 8,
    alignItems: 'center',
  },
  angles: {
    flexDirection: 'row',
    gap: 32,
  },
  angleColumn: {
    alignItems: 'center',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
  },
  caption: {
    fontSize: 12,
    color: '#4B5563',
  },
  angle: {
    fontSize: 56,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  summary: {
    gap: 8,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F2F4F7',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryValue: {
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  button: {
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 12,
  },
  stopButton: {
    backgroundColor: '#B42318',
  },
  secondaryButton: {
    backgroundColor: '#E5E7EB',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: '#111827',
  },
});
