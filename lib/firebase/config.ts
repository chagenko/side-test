import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { Platform } from 'react-native';
import * as FirebaseAuth from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFunctions } from 'firebase/functions';

const firebaseConfig = {
  apiKey:            process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain:        process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId:         process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket:     process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId:             process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

/**
 * Offline: on web, Firestore persists to IndexedDB (reads work offline, writes sync later).
 * On iOS/Android the JS SDK has no persistent cache; writes still queue in memory while the
 * app runs and sync when the connection returns.
 */
function createDb() {
  if (Platform.OS !== 'web') return getFirestore(app);
  try {
    return initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  } catch {
    return getFirestore(app);
  }
}

export const db        = createDb();
/**
 * On native, Firebase Auth defaults to in-memory persistence: users would be logged out
 * on every app restart. getReactNativePersistence only exists in the RN build of
 * firebase/auth (Metro picks it), so it is looked up at runtime instead of typed.
 */
function createAuth(): FirebaseAuth.Auth {
  if (Platform.OS === 'web') return FirebaseAuth.getAuth(app);
  const rn = FirebaseAuth as unknown as {
    getReactNativePersistence?: (storage: typeof AsyncStorage) => FirebaseAuth.Persistence;
  };
  try {
    return FirebaseAuth.initializeAuth(app, rn.getReactNativePersistence
      ? { persistence: rn.getReactNativePersistence(AsyncStorage) }
      : undefined);
  } catch {
    return FirebaseAuth.getAuth(app); // already initialised (fast refresh)
  }
}

export const auth      = createAuth();
export const functions = getFunctions(app, 'europe-west1');

export default app;
