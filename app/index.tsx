import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { LocationPermission } from '@/models/types';
import { useHomeViewModel } from '@/viewmodels/useHomeViewModel';

/**
 * Home screen (W-01): explains the phone setup, shows the location permission (W-10)
 * and starts a measurement with the phone's internal sensors.
 * Styling is replaced by theme.ts in EPIC 06.
 */
export default function HomeScreen() {
  const {
    sensorStatus,
    unavailableMessage,
    locationPermission,
    canStartMeasurement,
    startMeasurement,
    openLocationSettings,
  } = useHomeViewModel();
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

        {locationPermission !== null && (
          <LocationCard permission={locationPermission} onOpenSettings={openLocationSettings} />
        )}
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
            onPress={() => {
              // First Start: the ViewModel shows the location dialog; measuring starts whatever the answer.
              startMeasurement()
                // navigate (not push): even so, a second tap can't open two measurement screens.
                .then(() => router.navigate('/measurement'))
                // Rejected = a start was already running (double tap); that one navigates.
                .catch(() => undefined);
            }}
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

/** The location permission card: one designed message per state (W-10). */
function LocationCard({
  permission,
  onOpenSettings,
}: {
  permission: LocationPermission;
  onOpenSettings: () => void;
}) {
  if (permission === 'granted') {
    return (
      <View style={[styles.locationCard, styles.locationGranted]}>
        <Text style={styles.setupTitle}>✓ Location on</Text>
        <Text style={styles.body}>Your route will be recorded and shown on a map.</Text>
      </View>
    );
  }
  if (permission === 'notAsked') {
    return (
      <View style={styles.locationCard}>
        <Text style={styles.setupTitle}>Location</Text>
        <Text style={styles.body}>
          Your route is recorded and shown on a map. You'll be asked for permission when you start.
        </Text>
      </View>
    );
  }
  return (
    <View style={[styles.locationCard, styles.locationDenied]}>
      <Text style={styles.setupTitle}>Location is off</Text>
      <Text style={styles.body}>
        Measurements still work, but without a route on the map or coordinates in the CSV file.
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={onOpenSettings}
        style={({ pressed }) => [styles.settingsButton, pressed && styles.buttonPressed]}
      >
        <Text style={styles.settingsButtonText}>Open Settings</Text>
      </Pressable>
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
  locationCard: {
    gap: 4,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F2F4F7',
  },
  locationGranted: {
    backgroundColor: '#ECFDF3',
  },
  locationDenied: {
    backgroundColor: '#FFFAEB',
  },
  settingsButton: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D0D5DD',
  },
  settingsButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1D4ED8',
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
