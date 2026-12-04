import { Stack } from 'expo-router';

/** Root navigator: every screen in app/ is shown inside this stack, with its header title set here. */
export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Arm Elevation' }} />
      <Stack.Screen name="measurement" options={{ title: 'Measurement' }} />
    </Stack>
  );
}
