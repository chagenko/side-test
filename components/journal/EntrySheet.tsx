import { Modal, View, Text, Pressable, ScrollView, Alert, Platform } from 'react-native';
import { colors } from '../../constants/colors';
import { MoodFaceIcon } from '../icons/MoodFaceIcon';
import type { JournalEntry, MoodType } from '../../types';

export function EntrySheet({ entry, mood, onClose, onDelete }: { entry: JournalEntry | null; mood?: MoodType; onClose: () => void; onDelete: (id: string) => void }) {
  if (!entry) return null;
  const d = new Date(`${entry.date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  function confirmDelete() {
    const run = () => onDelete(entry!.id);
    if (Platform.OS === 'web') { run(); return; }
    Alert.alert('Delete this entry?', 'This cannot be undone.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: run }]);
  }
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(45,42,38,0.35)', justifyContent: 'flex-end' }} onPress={onClose}>
        <Pressable onPress={() => null} style={{ backgroundColor: colors.linen, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '85%', padding: 26 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>{d}</Text>
            {mood && <MoodFaceIcon mood={mood} size={24} active />}
          </View>
          <ScrollView style={{ marginTop: 14 }} contentContainerStyle={{ gap: 12, paddingBottom: 12 }}>
            {entry.prompt && <Text style={{ fontFamily: 'CormorantGaramond-Italic', fontSize: 20, lineHeight: 26, color: colors.dusk }}>{entry.prompt}</Text>}
            <Text selectable style={{ fontFamily: 'Inter-Regular', fontSize: 16, lineHeight: 26, color: colors.night }}>{entry.content}</Text>
          </ScrollView>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
            <Pressable onPress={confirmDelete} accessibilityRole="button" hitSlop={8}><Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.mars }}>Delete</Text></Pressable>
            <Pressable onPress={onClose} accessibilityRole="button" hitSlop={8}><Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.night }}>Done</Text></Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
