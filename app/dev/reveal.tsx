import { View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { gradients } from '../../constants/colors';
import { BirthChartReveal } from '../../components/BirthChartReveal';

/**
 * DEV ONLY: replay the birth-chart reveal without signing up.
 * /dev/reveal?sun=Capricorn&moon=Taurus&rising=Leo&delay=600   (delay = simulated chart calculation, ms)
 */
export default function RevealPreview() {
  const p = useLocalSearchParams<{ sun?: string; moon?: string; rising?: string; delay?: string; locked?: string }>();
  const [locked, setLocked] = useState(p.locked === '1');
  const [run, setRun] = useState(0);
  const [moon, setMoon] = useState<string | null>(null);
  const [rising, setRising] = useState<string | null>(null);

  useEffect(() => {
    setMoon(null); setRising(null);
    const t = setTimeout(() => { setMoon(p.moon ?? 'Taurus'); setRising(p.rising ?? 'Leo'); }, Number(p.delay ?? 600));
    return () => clearTimeout(t);
  }, [run, p.moon, p.rising, p.delay]);

  if (!__DEV__) return <Redirect href="/" />;

  return (
    <LinearGradient colors={gradients.dawn} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1, padding: 32, justifyContent: 'center' }}>
        <BirthChartReveal key={run} sun={p.sun ?? 'Capricorn'} moon={moon} rising={rising} locked={locked} />
        {locked && (
          <Pressable onPress={() => setLocked(false)} style={{ marginTop: 24, alignSelf: 'center', padding: 12 }}>
            <Text style={{ color: 'white', fontFamily: 'Inter-SemiBold' }}>Simulate: account created → unlock</Text>
          </Pressable>
        )}
        <Pressable onPress={() => setRun(r => r + 1)} style={{ marginTop: 32, alignSelf: 'center', padding: 12 }}>
          <Text style={{ color: 'white', fontFamily: 'Inter-Medium' }}>Replay</Text>
        </Pressable>
      </SafeAreaView>
    </LinearGradient>
  );
}
