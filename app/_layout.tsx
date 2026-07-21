
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { Colors } from '../src/constants/theme';
import { DialogProvider } from '../src/components/ui/Dialog';

if (__DEV__) {
  console.log('[router] Root layout module loaded', {
    appRoot: process.env.EXPO_ROUTER_APP_ROOT,
    absAppRoot: process.env.EXPO_ROUTER_ABS_APP_ROOT,
    importMode: process.env.EXPO_ROUTER_IMPORT_MODE,
  });
}

export default function RootLayout() {
  return (
    <DialogProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.white },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="phone-input" />
        <Stack.Screen name="otp-verification" />
        <Stack.Screen name="registration" />
        <Stack.Screen name="(tabs)" />
      </Stack>
      {/* translucent={false} reserves space for the status bar so full-screen
          modals (e.g. the Paystack checkout WebView, which uses RN SafeAreaView
          that is a no-op on Android) don't render under the status bar. */}
      <StatusBar style="dark" translucent={false} backgroundColor={Colors.white} />
    </DialogProvider>
  );
}
