import { Tabs, Redirect, type Href } from 'expo-router';
import { useUserStore } from '../../lib/store/user-store';
import { needsPrivacyConsent } from '../../lib/privacy';
import { View } from 'react-native';
import { GuestSaveNudge } from '../../components/GuestSaveNudge';
import { AppToast } from '../../components/AppToast';
import { colors } from '../../constants/colors';
import { StarIcon } from '../../components/icons/StarIcon';
import { ChartIcon } from '../../components/icons/ChartIcon';
import { JournalIcon } from '../../components/icons/JournalIcon';
import { SettingsIcon } from '../../components/icons/SettingsIcon';

export default function TabLayout() {
  const { user, isLoaded } = useUserStore();
  // Users from before the privacy screen (or after a text change) decide once, then never again
  if (isLoaded && user?.uid && user.onboardingComplete && needsPrivacyConsent(user)) {
    return <Redirect href={'/onboarding/privacy?mode=update' as Href} />;
  }
  return (
    <View style={{ flex: 1 }}>
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.night,
        tabBarInactiveTintColor: colors.fog,
        tabBarStyle: {
          backgroundColor: colors.linen,
          borderTopColor: colors.mist,
          borderTopWidth: 1,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          letterSpacing: 1.5,
          textTransform: 'uppercase',
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="today"
        options={{
          title: 'Today',
          tabBarIcon: ({ color }) => <StarIcon size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="chart"
        options={{
          title: 'Chart',
          tabBarIcon: ({ color }) => <ChartIcon size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="journal"
        options={{
          title: 'Journal',
          tabBarIcon: ({ color }) => <JournalIcon size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color }) => <SettingsIcon size={22} color={color} />,
        }}
      />
    </Tabs>
      <GuestSaveNudge />
      <AppToast />
    </View>
  );
}
