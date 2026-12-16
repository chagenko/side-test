import { Modal, View, Text, Pressable, Platform } from 'react-native';
import { colors } from '../constants/colors';

interface Props {
  visible: boolean;
  onOpenPaywall: () => void;
  onDismiss: () => void;
}

export function PremiumNudgeSheet({ visible, onOpenPaywall, onDismiss }: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onDismiss}
    >
      {/* Translucent overlay — tapping outside dismisses */}
      <Pressable
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}
        onPress={onDismiss}
      >
        {/* Card — stop propagation so tapping inside doesn't dismiss */}
        <Pressable
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingHorizontal: 28,
            paddingTop: 20,
            paddingBottom: Platform.OS === 'ios' ? 44 : 28,
            gap: 16,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: 0.08,
            shadowRadius: 16,
            elevation: 12,
          }}
          onPress={() => { /* prevent outer press */ }}
        >
          {/* Drag handle */}
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.mist, alignSelf: 'center', marginBottom: 4 }} />

          {/* Copy */}
          <View style={{ gap: 10 }}>
            <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 24, color: colors.night, lineHeight: 30 }}>
              You're building a great habit
            </Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 24 }}>
              Unlock the full Siderea experience to go deeper with your chart and get readings written just for you.
            </Text>
          </View>

          {/* CTAs */}
          <View style={{ gap: 10 }}>
            <Pressable
              onPress={onOpenPaywall}
              style={({ pressed }) => ({
                backgroundColor: colors.night,
                borderRadius: 100,
                paddingVertical: 16,
                alignItems: 'center',
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 16, color: colors.linen }}>
                Try 7 Days Free
              </Text>
            </Pressable>

            <Pressable
              onPress={onDismiss}
              style={({ pressed }) => ({
                alignItems: 'center',
                paddingVertical: 10,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.fog }}>
                Maybe Later
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
