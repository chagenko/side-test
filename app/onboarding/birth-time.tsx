import { View, Text, Pressable, Switch, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useUserStore } from '../../lib/store/user-store';
import { colors } from '../../constants/colors';
import { OnboardingProgress } from '../../components/OnboardingProgress';
import { BackButton } from '../../components/BackButton';

let DateTimePicker: React.ComponentType<{
  value: Date;
  mode: 'time';
  display: string;
  onChange: (event: unknown, date?: Date) => void;
  textColor?: string;
  themeVariant?: string;
}> | null = null;

if (Platform.OS !== 'web') {
  DateTimePicker = require('@react-native-community/datetimepicker').default;
}

export default function BirthTimeScreen() {
  const router = useRouter();
  const { updateUser } = useUserStore();
  const [timeUnknown, setTimeUnknown] = useState(false);
  const [time, setTime] = useState(new Date(0, 0, 0, 12, 0));
  const [webTime, setWebTime] = useState('12:00');
  const webInputRef = useRef<HTMLInputElement>(null);

  function handleContinue() {
    let birthTime: string | undefined;
    if (!timeUnknown) {
      birthTime = Platform.OS === 'web'
        ? webTime
        : `${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`;
    }
    updateUser({ birthTime });
    router.push('/onboarding/birth-place');
  }

  const displayTime = Platform.OS === 'web'
    ? webTime
    : `${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
      <View style={{ flex: 1, paddingHorizontal: 32 }}>
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 16, marginBottom: 24 }}>
          <BackButton />
          <View style={{ flex: 1, alignItems: 'center', marginRight: 40 }}>
            <OnboardingProgress current={5} total={7} />
          </View>
        </View>

        {/* Title */}
        <View style={{ gap: 8, marginBottom: 32 }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
            Birth Time
          </Text>
          <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 38, color: colors.night, lineHeight: 46 }}>
            What time{'\n'}were you born?
          </Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
            Used to calculate your Rising sign and houses.
          </Text>
        </View>

        {/* Unknown toggle */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: colors.cloud,
          borderRadius: 14,
          padding: 16,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: colors.mist,
        }}>
          <View style={{ flex: 1, marginRight: 16 }}>
            <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: colors.night }}>
              I don't know my birth time
            </Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.fog, marginTop: 2 }}>
              We'll use noon — Rising won't be exact
            </Text>
          </View>
          <Switch
            value={timeUnknown}
            onValueChange={setTimeUnknown}
            trackColor={{ true: colors.sage, false: colors.mist }}
            thumbColor={colors.linen}
          />
        </View>

        {/* Time picker */}
        {!timeUnknown && (
          Platform.OS === 'web' ? (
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
                Selected time
              </Text>
              <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 48, color: colors.night, lineHeight: 56, letterSpacing: 2 }}>
                {displayTime}
              </Text>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.twilight, marginTop: 2 }}>
                Tap to change
              </Text>
              {/* @ts-ignore — web only */}
              <input
                ref={webInputRef}
                type="time"
                value={webTime}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setWebTime(e.target.value)}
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
                  value={time}
                  mode="time"
                  display="spinner"
                  onChange={(_, selected) => selected && setTime(selected)}
                  textColor={colors.night}
                  themeVariant="light"
                />
              )}
            </View>
          )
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
