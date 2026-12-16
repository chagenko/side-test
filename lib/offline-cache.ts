import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Last-known-good cache for what the user sees most (today's reading, natal chart).
 * Cache-first paint + network refresh: the app never shows an empty screen offline.
 * Small JSON only; never store secrets here.
 */
const PREFIX = 'siderea_cache_v1:';

export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch { /* storage full or unavailable: cache is optional */ }
}

/** Remove everything on sign-out / account deletion (other people may use the device). */
export async function cacheClear(): Promise<void> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    await AsyncStorage.multiRemove(keys.filter(k => k.startsWith(PREFIX)));
  } catch { /* no-op */ }
}
