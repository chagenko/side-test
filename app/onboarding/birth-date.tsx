import { localDay } from '../../lib/date';
import { View, Text, Pressable, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useUserStore } from '../../lib/store/user-store';
import { colors } from '../../constants/colors';
import { OnboardingProgress } from '../../components/OnboardingProgress';
import { BackButton } from '../../components/BackButton';

let DateTimePicker: React.ComponentType<{
  value: Date;
  mode: 'date';
  display: string;
  onChange: (event: unknown, date?: Date) => void;
  maximumDate: Date;
  minimumDate: Date;
  textColor?: string;
  themeVariant?: string;
}> | null = null;

if (Platform.OS !== 'web') {
  DateTimePicker = require('@react-native-community/datetimepicker').default;
}

export default function BirthDateScreen() {
  const router = useRouter();
  const { updateUser } = useUserStore();
  // Noon avoids any day shift; the day itself is read in LOCAL time below
  const [date, setDate] = useState(new Date(1992, 0, 1, 12));
  const webInputRef = useRef<HTMLInputElement>(null);

  function handleContinue() {
    // toISOString() is UTC: in Germany a picker value of 00:00 became the PREVIOUS day → wrong chart
    updateUser({ birthDate: localDay(date) });
    router.push('/onboarding/birth-time');
  }

  const webDateValue = localDay(date);
  const displayDate = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
      <View style={{ flex: 1, paddingHorizontal: 32 }}>
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 16, marginBottom: 24 }}>
          <BackButton />
          <View style={{ flex: 1, alignItems: 'center', marginRight: 40 }}>
            <OnboardingProgress current={3} total={6} />
          </View>
        </View>

        {/* Title */}
        <View style={{ gap: 8, marginBottom: 32 }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
            Birth Date
          </Text>
          <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 38, color: colors.night, lineHeight: 46 }}>
            When were{'\n'}you born?
          </Text>
        </View>

        {/* Date picker */}
        {Platform.OS === 'web' ? (
          /* Web: tap the styled card to open the native date picker */
          <Pressable
            onPress={() => webInputRef.current?.showPicker?.()}
            style={{
              backgroundColor: colors.cloud,
              borderRadius: 16,
              padding: 20,
              borderWidth: 1.5,
              borderColor: colors.mist,
              gap: 4,
            }}
          >
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 10, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
              Selected date
            </Text>
            <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 28, color: colors.night, lineHeight: 36 }}>
              {displayDate}
            </Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.twilight, marginTop: 2 }}>
              Tap to change
            </Text>
            {/* Hidden native input */}
            {/* @ts-ignore — web only */}
            <input
              ref={webInputRef}
              type="date"
              value={webDateValue}
              min="1920-01-01"
              max={localDay()}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                const d = new Date(e.target.value + 'T12:00:00');
                if (!isNaN(d.getTime())) setDate(d);
              }}
              style={{
                position: 'absolute',
                opacity: 0,
                width: '100%',
                height: '100%',
                top: 0,
                left: 0,
                cursor: 'pointer',
              }}
            />
          </Pressable>
        ) : (
          <View style={{ backgroundColor: colors.cloud, borderRadius: 16, overflow: 'hidden', borderWidth: 1.5, borderColor: colors.mist }}>
            {DateTimePicker && (
              <DateTimePicker
                value={date}
                mode="date"
                display="spinner"
                onChange={(_, selected) => selected && setDate(selected)}
                maximumDate={new Date()}
                minimumDate={new Date(1920, 0, 1)}
                textColor={colors.night}
                themeVariant="light"
              />
            )}
          </View>
        )}
      </View>

      <View style={{ paddingHorizontal: 32, paddingBottom: 32 }}>
        <Pressable
          onPress={handleContinue}
          style={({ pressed }) => ({
            backgroundColor: colors.night,
            borderRadius: 100,
            paddingVertical: 16,
            alignItems: 'center',
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 16, color: colors.linen }}>
            Continue
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
