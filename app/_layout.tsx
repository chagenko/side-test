import { useEffect } from 'react';
import { useResolvedScheme, useThemeStore } from '../lib/theme';
import { useScreenTracking } from '../lib/analytics';
import { usePushResponses } from '../lib/push';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { View, Text, Pressable } from 'react-native';
import { colors, applyColorScheme } from '../constants/colors';
import * as SplashScreen from 'expo-splash-screen';
import * as Font from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import '../global.css';
import { useAuth } from '../hooks/useAuth';
import { isSandbox } from '../lib/env';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useAuth(); // single, app-wide auth + live profile subscription
  useScreenTracking();
  usePushResponses();
  const scheme = useResolvedScheme();
  applyColorScheme(scheme); // before children render: inline styles read the live palette
  useEffect(() => { useThemeStore.getState().load(); }, []);
  const [fontsLoaded, fontError] = Font.useFonts({
    'CormorantGaramond-Regular': require('@expo-google-fonts/cormorant-garamond/400Regular/CormorantGaramond_400Regular.ttf'),
    'CormorantGaramond-Italic':  require('@expo-google-fonts/cormorant-garamond/400Regular_Italic/CormorantGaramond_400Regular_Italic.ttf'),
    'CormorantGaramond-Medium':  require('@expo-google-fonts/cormorant-garamond/500Medium/CormorantGaramond_500Medium.ttf'),
    'Inter-Regular':    require('@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf'),
    'Inter-Medium':     require('@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf'),
    'Inter-SemiBold':   require('@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf'),
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  // key={scheme}: remount so every screen re-reads the palette (inline styles, no StyleSheet cache)
  return (
    <View key={scheme} style={{ flex: 1, backgroundColor: colors.linen }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {isSandbox && (
        <View style={{ backgroundColor: colors.twilight, paddingTop: 44, paddingBottom: 4, alignItems: 'center' }} accessibilityRole="text">
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: 'white', letterSpacing: 1.5 }}>SANDBOX · TEST DATA · NO REAL PAYMENTS</Text>
        </View>
      )}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.linen } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="sign-in" />
      </Stack>
    </View>
  );
}

/**
 * App-wide error boundary (Expo Router picks up this export for every child route).
 * Keeps the Warm Celestial look instead of a red screen / white page.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  if (__DEV__) console.error(error);
  return (
    <View style={{ flex: 1, backgroundColor: colors.linen, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 }}>
      <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 32, color: colors.night, textAlign: 'center' }}>
        Something drifted off course.
      </Text>
      <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, textAlign: 'center', lineHeight: 24 }}>
        This screen ran into a problem. Your chart and journal are safe.
      </Text>
      <Pressable
        onPress={retry}
        style={({ pressed }) => ({ backgroundColor: colors.sage, borderRadius: 100, paddingVertical: 14, paddingHorizontal: 28, opacity: pressed ? 0.85 : 1 })}
      >
        <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: 'white' }}>Try again</Text>
      </Pressable>
    </View>
  );
}
