import { StyleSheet, Text, View } from 'react-native';

/** Measurement screen. Placeholder until US-03.02 adds the live graph, stop, map and export. */
export default function MeasurementScreen() {
  return (
    <View style={styles.container}>
      <Text>Measurement</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
