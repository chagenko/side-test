import { useRef, useState } from 'react';
import { Modal, View, Text, Pressable, ActivityIndicator, Platform, Share } from 'react-native';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { colors } from '../../constants/colors';
import { track } from '../../lib/analytics';
import { StoryCard, storyText, STORY_W, STORY_H, type StoryCardData } from './StoryCard';

const PREVIEW_W = 252;
const SCALE = PREVIEW_W / STORY_W;

interface Props {
  visible: boolean;
  onClose: () => void;
  card: StoryCardData;
  source: string;   // analytics: where the share started (reveal, chart, today, soulseason)
}

/** Preview + share of a 9:16 story image. Falls back to text sharing where images can't be shared. */
export function ShareSheet({ visible, onClose, card, source }: Props) {
  const ref = useRef<View>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function share() {
    if (busy) return;
    setBusy(true);
    setNote(null);
    track('share_started', { kind: card.kind, source });
    try {
      if (Platform.OS !== 'web' && (await Sharing.isAvailableAsync()) && ref.current) {
        const uri = await captureRef(ref, { format: 'png', quality: 1, result: 'tmpfile' });
        await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Share' });
        track('share_completed', { kind: card.kind, source, mode: 'image' });
        onClose();
        return;
      }
      await Share.share({ message: storyText(card) });
      track('share_completed', { kind: card.kind, source, mode: 'text' });
    } catch {
      setNote('Sharing did not work. Try a screenshot of the preview instead.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} onShow={() => track('share_opened', { kind: card.kind, source })}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 }} accessibilityLabel="Close">
        <Pressable onPress={() => null} style={{ alignItems: 'center', gap: 18 }}>
          {/* Card is laid out at full size (sharp capture) and scaled down for the preview */}
          <View style={{ width: PREVIEW_W, height: STORY_H * SCALE, borderRadius: 18, overflow: 'hidden' }}>
            <View style={{ width: STORY_W, height: STORY_H, transform: [{ translateX: -(STORY_W - PREVIEW_W) / 2 }, { translateY: -(STORY_H - STORY_H * SCALE) / 2 }, { scale: SCALE }] }}>
              <StoryCard ref={ref} data={card} />
            </View>
          </View>
          {note && <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: 'white', textAlign: 'center', maxWidth: 280 }}>{note}</Text>}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Pressable onPress={onClose} accessibilityRole="button" style={({ pressed }) => ({ paddingVertical: 14, paddingHorizontal: 22, borderRadius: 100, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)', opacity: pressed ? 0.7 : 1 })}>
              <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: 'white' }}>Close</Text>
            </Pressable>
            <Pressable onPress={share} accessibilityRole="button" style={({ pressed }) => ({ paddingVertical: 14, paddingHorizontal: 26, borderRadius: 100, backgroundColor: 'white', minWidth: 150, alignItems: 'center', opacity: pressed ? 0.85 : 1 })}>
              {busy ? <ActivityIndicator color={colors.twilight} /> : <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: '#2D2A26' }}>Share ↗</Text>}
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
