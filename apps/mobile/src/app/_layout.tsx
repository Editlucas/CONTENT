import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { palette } from '@content-os/config/tokens';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.graphite },
        }}
      />
    </>
  );
}
