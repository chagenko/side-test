import { View, Text, Pressable, TextInput, KeyboardAvoidingView, Platform, ScrollView, NativeSyntheticEvent, TextInputKeyPressEventData } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useUserStore } from '../../lib/store/user-store';
import { colors } from '../../constants/colors';
import { BackButton } from '../../components/BackButton';
import { OnboardingProgress } from '../../components/OnboardingProgress';
import { sunSign, validateDate, validateTime } from '../../lib/birth-input';

/**
 * Birth date AND time in one step.
 * Best practice for a memorable date: typed segments in the user's locale order with a number
 * keypad and auto-advance (no scrolling through decades, no calendar). Time is optional.
 */

type Part = 'day' | 'month' | 'year';

function localeDateOrder(): Part[] {
  try {
    const parts = new Intl.DateTimeFormat(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' })
      .formatToParts(new Date(2000, 10, 22)).map(p => p.type).filter((t): t is Part => t === 'day' || t === 'month' || t === 'year');
    return parts.length === 3 ? parts : ['day', 'month', 'year'];
  } catch {
    return ['day', 'month', 'year'];
  }
}

function uses12h(): boolean {
  try { return new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12 === true; } catch { return false; }
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function Segment({ value, onChange, placeholder, width, inputRef, onFull, onBackEmpty, label }: {
  value: string; onChange: (v: string) => void; placeholder: string; width: number; label: string;
  inputRef: React.RefObject<TextInput | null>; onFull?: () => void; onBackEmpty?: () => void;
}) {
  const max = placeholder.length;
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontFamily: 'Inter-Medium', fontSize: 12, color: colors.fog }}>{label}</Text>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={t => {
          const v = t.replace(/\D/g, '').slice(0, max);
          onChange(v);
          if (v.length === max) onFull?.();
        }}
        onKeyPress={(e: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
          if (e.nativeEvent.key === 'Backspace' && value === '') onBackEmpty?.();
        }}
        placeholder={placeholder}
        placeholderTextColor={colors.mist}
        keyboardType="number-pad"
        inputMode="numeric"
        maxLength={max}
        accessibilityLabel={label}
        selectTextOnFocus
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          width, textAlign: 'center', backgroundColor: colors.cloud, borderRadius: 12, paddingVertical: 14,
          // Inter for digits: Cormorant uses old-style figures ("o9") that read badly in inputs
          fontFamily: 'Inter-Medium', fontSize: 22, letterSpacing: 1, color: colors.night,
          borderWidth: 1.5, borderColor: focused ? colors.twilight : value ? colors.sage : colors.mist,
          ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
        }}
      />
    </View>
  );
}

export default function BirthMomentScreen() {
  const router = useRouter();
  const { user, updateUser } = useUserStore();
  const order = useMemo(localeDateOrder, []);
  const twelve = useMemo(uses12h, []);

  const [prevY, prevM, prevD] = (user?.birthDate ?? '').split('-');
  const [day, setDay] = useState(prevD ?? '');
  const [month, setMonth] = useState(prevM ?? '');
  const [year, setYear] = useState(prevY ?? '');
  const [hour, setHour] = useState('');
  const [minute, setMinute] = useState('');
  const [pm, setPm] = useState<boolean>(false);
  const [timeUnknown, setTimeUnknown] = useState(false);

  const refs: Record<Part | 'hour' | 'minute', React.RefObject<TextInput | null>> = {
    day: useRef<TextInput>(null), month: useRef<TextInput>(null), year: useRef<TextInput>(null),
    hour: useRef<TextInput>(null), minute: useRef<TextInput>(null),
  };
  const sequence: (Part | 'hour' | 'minute')[] = [...order, 'hour', 'minute'];
  const next = (k: Part | 'hour' | 'minute') => refs[sequence[sequence.indexOf(k) + 1]]?.current?.focus();
  const prev = (k: Part | 'hour' | 'minute') => refs[sequence[sequence.indexOf(k) - 1]]?.current?.focus();

  const { iso, error } = validateDate(day, month, year);
  const time = timeUnknown ? null : validateTime(hour, minute, twelve ? pm : null);
  const timeIncomplete = !timeUnknown && (hour !== '' || minute !== '') && !time;
  const canContinue = !!iso && (timeUnknown || !!time);

  const preview = iso ? `${Number(day)} ${MONTHS[Number(month) - 1]} ${year} · Sun in ${sunSign(Number(month), Number(day))}` : null;

  function handleContinue() {
    if (!canContinue || !iso) return;
    updateUser({ birthDate: iso, birthTime: timeUnknown ? undefined : time ?? undefined });
    router.push('/onboarding/birth-place');
  }

  const seg = (k: Part) => {
    const cfg = { day: { v: day, set: setDay, ph: 'DD', w: 72, label: 'Day' }, month: { v: month, set: setMonth, ph: 'MM', w: 72, label: 'Month' }, year: { v: year, set: setYear, ph: 'YYYY', w: 108, label: 'Year' } }[k];
    return <Segment key={k} value={cfg.v} onChange={cfg.set} placeholder={cfg.ph} width={cfg.w} label={cfg.label} inputRef={refs[k]} onFull={() => next(k)} onBackEmpty={() => prev(k)} />;
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 32, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 16, marginBottom: 24 }}>
            <BackButton />
            <View style={{ flex: 1, alignItems: 'center', marginRight: 40 }}>
              <OnboardingProgress current={4} total={6} />
            </View>
          </View>

          <View style={{ gap: 8, marginBottom: 28 }}>
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>Birth date and time</Text>
            <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 38, color: colors.night, lineHeight: 46 }}>When were{'\n'}you born?</Text>
          </View>

          {/* Date */}
          <View style={{ flexDirection: 'row', gap: 12 }}>{order.map(seg)}</View>
          <View style={{ minHeight: 26, marginTop: 10 }}>
            {error ? <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.mars }}>{error}</Text>
              : preview ? <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.sage }}>{preview}</Text> : null}
          </View>

          {/* Time */}
          <View style={{ marginTop: 22, gap: 10 }}>
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>Time of birth</Text>
            {!timeUnknown && (
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
                <Segment value={hour} onChange={setHour} placeholder="HH" width={72} label="Hour" inputRef={refs.hour} onFull={() => next('hour')} onBackEmpty={() => prev('hour')} />
                <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 28, color: colors.fog, paddingBottom: 12 }}>:</Text>
                <Segment value={minute} onChange={setMinute} placeholder="MM" width={72} label="Minute" inputRef={refs.minute} onBackEmpty={() => prev('minute')} />
                {twelve && (
                  <View style={{ flexDirection: 'row', marginLeft: 6, borderRadius: 12, borderWidth: 1.5, borderColor: colors.mist, overflow: 'hidden', marginBottom: 2 }}>
                    {(['AM', 'PM'] as const).map(p => {
                      const on = (p === 'PM') === pm;
                      return (
                        <Pressable key={p} onPress={() => setPm(p === 'PM')} accessibilityRole="button" accessibilityState={{ selected: on }}
                          style={{ paddingVertical: 14, paddingHorizontal: 12, backgroundColor: on ? colors.night : colors.cloud }}>
                          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 13, color: on ? colors.linen : colors.dusk }}>{p}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            )}
            {timeIncomplete && <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.mars }}>Please enter a valid time{twelve ? ' (1–12)' : ' (00:00–23:59)'}.</Text>}

            <Pressable
              onPress={() => setTimeUnknown(u => !u)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: timeUnknown }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}
            >
              <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: timeUnknown ? colors.sage : colors.mist, backgroundColor: timeUnknown ? colors.sage : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {timeUnknown && <Text style={{ color: 'white', fontFamily: 'Inter-SemiBold', fontSize: 13, lineHeight: 15 }}>✓</Text>}
              </View>
              <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: colors.night }}>I don't know my birth time</Text>
            </Pressable>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, lineHeight: 20, color: colors.dusk }}>
              {timeUnknown
                ? "No problem. We'll use 12:00 noon. Your Sun and most planets stay accurate; your Rising sign and houses need the exact time. You can add it later in Settings."
                : 'Your birth certificate or family usually knows. Even an approximate time helps.'}
            </Text>
          </View>
        </ScrollView>

        <View style={{ paddingHorizontal: 32, paddingBottom: 32 }}>
          <Pressable
            onPress={handleContinue}
            disabled={!canContinue}
            accessibilityRole="button"
            style={({ pressed }) => ({ backgroundColor: canContinue ? colors.night : colors.mist, borderRadius: 100, paddingVertical: 16, alignItems: 'center', opacity: pressed ? 0.85 : 1 })}
          >
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 16, color: canContinue ? colors.linen : colors.fog }}>Continue</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
