// Firebase is used for the optional accountability partner (accounts, usernames, a weekly summary) and, when
// turned on in Settings, for Gemini reading a spoken task (lib/ai). Everything else stays on the phone.
// The project's identity lives in firebase-config.ts.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApps, initializeApp } from 'firebase/app';
import { getReactNativePersistence, initializeAuth, type Auth } from '@firebase/auth';
import { initializeFirestore, type Firestore } from 'firebase/firestore';
import { firebaseConfig, firebaseReady } from './firebase-config';

export { INSTALL_LINK, firebaseConfig, firebaseReady } from './firebase-config';

let services: { auth: Auth; db: Firestore } | null = null;
export function fb() {
  if (!firebaseReady) return null;
  if (!services) {
    const app = getApps()[0] ?? initializeApp(firebaseConfig);
    services = {
      auth: initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) }),
      db: initializeFirestore(app, { experimentalAutoDetectLongPolling: true }),
    };
  }
  return services;
}
