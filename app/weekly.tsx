import { ScrollView, View, Text, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useReadingStore } from '../lib/store/reading-store';
import { useJournalStore } from '../lib/store/journal-store';
import { colors } from '../constants/colors';

export default function WeeklyScreen() {
  const router = useRouter();
  const { weeklyReading } = useReadingStore();
  const { setActivePrompt } = useJournalStore();

  function handleWriteInJournal() {
    if (weeklyReading?.weeklyReflection) {
      setActivePrompt(weeklyReading.weeklyReflection);
    }
    router.push('/(tabs)/journal');
  }

  if (!weeklyReading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 32 }}>
          <ActivityIndicator color={colors.twilight} size="large" />
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.fog, textAlign: 'center' }}>
            Your weekly reading is being prepared…
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
      {/* Top nav */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 }}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, padding: 8 })}
        >
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.twilight }}>
            ← Back
          </Text>
        </Pressable>
        <View style={{ flex: 1 }} />
        {/* Share icon placeholder — Phase 5.2 */}
        <Pressable
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, padding: 8 })}
          onPress={() => { /* share: Phase 5.2 */ }}
        >
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 20, color: colors.fog }}>
            ↑
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, gap: 24, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* Date range */}
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
          {weeklyReading.dateRange}
        </Text>

        {/* Week title */}
        <Text style={{ fontFamily: 'CormorantGaramond-Italic', fontSize: 32, color: colors.night, lineHeight: 40 }}>
          {weeklyReading.weekTitle}
        </Text>

        {/* Overview */}
        <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 20, gap: 8 }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.twilight, letterSpacing: 2, textTransform: 'uppercase' }}>
            The Week Ahead
          </Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 26 }}>
            {weeklyReading.overview}
          </Text>
        </View>

        {/* Early Week */}
        <View style={{ gap: 8 }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.twilight, letterSpacing: 2, textTransform: 'uppercase' }}>
            Early Week · Mon–Wed
          </Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 26 }}>
            {weeklyReading.firstHalf}
          </Text>
        </View>

        {/* Later This Week */}
        <View style={{ gap: 8 }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.twilight, letterSpacing: 2, textTransform: 'uppercase' }}>
            Later This Week · Thu–Sun
          </Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 26 }}>
            {weeklyReading.secondHalf}
          </Text>
        </View>

        {/* Key Transit */}
        <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 20, gap: 8 }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.twilight, letterSpacing: 2, textTransform: 'uppercase' }}>
            Key Transit
          </Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 26 }}>
            {weeklyReading.keyTransit}
          </Text>
        </View>

        {/* Challenge + Opportunity side by side */}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1, backgroundColor: colors.amber + '18', borderRadius: 12, padding: 16, gap: 6 }}>
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 9, color: colors.amber, letterSpacing: 2, textTransform: 'uppercase' }}>
              The Challenge
            </Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.night, lineHeight: 22 }}>
              {weeklyReading.challenge}
            </Text>
          </View>
          <View style={{ flex: 1, backgroundColor: colors.sage + '18', borderRadius: 12, padding: 16, gap: 6 }}>
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 9, color: colors.sage, letterSpacing: 2, textTransform: 'uppercase' }}>
              The Opportunity
            </Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.night, lineHeight: 22 }}>
              {weeklyReading.opportunity}
            </Text>
          </View>
        </View>

        {/* Reflect */}
        <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 20, gap: 10 }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
            Reflect
          </Text>
          <Text style={{ fontFamily: 'CormorantGaramond-Italic', fontSize: 22, color: colors.night, lineHeight: 30 }}>
            {weeklyReading.weeklyReflection}
          </Text>
          <Pressable
            onPress={handleWriteInJournal}
            style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1, alignSelf: 'flex-start', marginTop: 4 })}
          >
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 13, color: colors.twilight }}>
              Write in journal →
            </Text>
          </Pressable>
        </View>

        {/* Weekly Intention */}
        <View style={{
          backgroundColor: colors.cloud,
          borderRadius: 12,
          padding: 24,
          alignItems: 'center',
          gap: 10,
        }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
            Weekly Intention
          </Text>
          <Text style={{ fontFamily: 'CormorantGaramond-Italic', fontSize: 24, color: colors.night, lineHeight: 32, textAlign: 'center' }}>
            "{weeklyReading.weeklyIntention}"
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
