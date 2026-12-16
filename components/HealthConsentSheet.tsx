import { Modal, View, Text, Pressable, ActivityIndicator, Linking } from 'react-native';
import { useState } from 'react';
import { colors } from '../constants/colors';
import { config } from '../constants/config';
import { giveHealthDataConsent } from '../lib/firebase/firestore';

interface Props {
  visible: boolean;
  userId: string;
  onClose: () => void;
  onGranted: () => void;
}

/**
 * Explicit consent before the first mood check-in. Mood data may count as health data
 * (GDPR Art. 9(2)(a)); the Firestore rules refuse check-ins without this record.
 * Copy should be reviewed by a privacy professional before launch.
 */
export function HealthConsentSheet({ visible, userId, onClose, onGranted }: Props) {
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  async function agree() {
    setSaving(true);
    setFailed(false);
    try {
      await giveHealthDataConsent(userId);
      onGranted();
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(45,42,38,0.4)', justifyContent: 'flex-end' }} onPress={onClose}>
        <Pressable onPress={() => null} style={{ backgroundColor: colors.linen, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 28, gap: 16 }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
            Before your first check-in
          </Text>
          <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 30, color: colors.night, lineHeight: 36 }}>
            Your moods stay yours.
          </Text>
          <View style={{ gap: 10 }}>
            {[
              'We save your mood, energy, tags and notes so Siderea can show your patterns over time.',
              'This can count as health-related data. We only use it for your own insights — never for ads, never sold.',
              'You can withdraw anytime in Settings. All your check-ins are then deleted.',
            ].map(line => (
              <Text key={line} style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 23 }}>
                {line}
              </Text>
            ))}
          </View>
          <Pressable onPress={() => Linking.openURL(config.app.privacyUrl)} accessibilityRole="link">
            <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.twilight }}>Read the privacy policy</Text>
          </Pressable>
          {failed && (
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.mars }}>
              Could not save your choice. Check your connection and try again.
            </Text>
          )}
          <Pressable
            onPress={agree}
            disabled={saving}
            accessibilityRole="button"
            accessibilityLabel="I agree, start check-ins"
            style={({ pressed }) => ({ backgroundColor: colors.night, borderRadius: 100, paddingVertical: 16, alignItems: 'center', opacity: pressed ? 0.85 : 1, marginTop: 4 })}
          >
            {saving ? <ActivityIndicator color={colors.linen} /> : (
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 16, color: colors.linen }}>I agree, start check-ins</Text>
            )}
          </Pressable>
          <Pressable onPress={onClose} accessibilityRole="button" style={{ alignItems: 'center', paddingVertical: 8 }}>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.fog }}>Not now</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
