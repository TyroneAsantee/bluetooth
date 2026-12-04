import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

/**
 * Home screen. Placeholder until US-03.01 builds the real one;
 * the temporary button only proves the route to the measurement screen works.
 */
export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text>Home</Text>
      <Pressable style={styles.button} onPress={() => router.push('/measurement')}>
        <Text>Open measurement</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderRadius: 8,
  },
});
