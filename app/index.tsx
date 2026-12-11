import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useHomeViewModel } from '@/viewmodels/useHomeViewModel';

/**
 * Home screen (W-01): explains the phone setup and starts a measurement with the
 * phone's internal sensors. Styling is replaced by theme.ts in EPIC 06.
 */
export default function HomeScreen() {
  const { sensorStatus, unavailableMessage, canStartMeasurement } = useHomeViewModel();
  const safeArea = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      {/* Only the text scrolls (large text sizes); the start button stays pinned at the bottom. */}
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
        <View style={styles.intro}>
          <Text style={styles.lead}>
            Measures how high you raise your arm to the side, from 0° (arm down) to 90° (arm out), with two
            algorithms side by side.
          </Text>
        </View>

        <View style={styles.setup}>
          <Text style={styles.setupTitle}>Before you start</Text>
          <Text style={styles.body}>• Strap the phone to the outside of your upper arm.</Text>
          <Text style={styles.body}>• Top of the phone toward your shoulder.</Text>
          <Text style={styles.body}>• Screen facing outward, away from your body.</Text>
        </View>
      </ScrollView>

      <View style={[styles.action, { paddingBottom: safeArea.bottom + 16 }]}>
        {sensorStatus === 'checking' && (
          <View style={styles.checking}>
            <ActivityIndicator accessibilityLabel="Checking the motion sensors" />
            <Text style={styles.body}>Checking the motion sensors…</Text>
          </View>
        )}

        {sensorStatus === 'unavailable' && (
          <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>
            {unavailableMessage}
          </Text>
        )}

        {sensorStatus !== 'unavailable' && (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canStartMeasurement }}
            disabled={!canStartMeasurement}
            // navigate (not push): a double tap can't open two measurement screens,
            // each with its own sensor session.
            onPress={() => router.navigate('/measurement')}
            style={({ pressed }) => [
              styles.button,
              !canStartMeasurement && styles.buttonDisabled,
              pressed && styles.buttonPressed,
            ]}
          >
            <Text style={styles.buttonText}>Start measurement</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: 24,
    gap: 24,
  },
  intro: {
    gap: 8,
  },
  lead: {
    fontSize: 18,
    lineHeight: 26,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
  },
  setup: {
    gap: 4,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F2F4F7',
  },
  setupTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  action: {
    gap: 12,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  checking: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  error: {
    fontSize: 16,
    lineHeight: 22,
    color: '#B42318',
  },
  button: {
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#1D4ED8',
  },
  buttonDisabled: {
    backgroundColor: '#6B7280',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
});
