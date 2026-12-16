import { useEffect } from 'react';
import { Redirect } from 'expo-router';
import { useUserStore } from '../lib/store/user-store';
import { View, ActivityIndicator } from 'react-native';
import { colors } from '../constants/colors';

export default function Index() {
  // Auth listener lives in app/_layout.tsx (always mounted)
  const { user, isLoaded } = useUserStore();

  if (!isLoaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.linen }}>
        <ActivityIndicator color={colors.twilight} />
      </View>
    );
  }

  if (!user || !user.onboardingComplete) {
    return <Redirect href="/onboarding/welcome" />;
  }

  return <Redirect href="/(tabs)/today" />;
}
