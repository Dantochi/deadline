// Desktop and web build of firebase.ts: the same project, with the sign-in kept in the browser's own storage
// (React Native's AsyncStorage persistence does not exist here).
import { getApps, initializeApp } from 'firebase/app';
import { browserLocalPersistence, initializeAuth, type Auth } from 'firebase/auth';
import { initializeFirestore, type Firestore } from 'firebase/firestore';
import { firebaseConfig, firebaseReady } from './firebase-config';

export { INSTALL_LINK, firebaseConfig, firebaseReady } from './firebase-config';

let services: { auth: Auth; db: Firestore } | null = null;
export function fb() {
  if (!firebaseReady) return null;
  if (!services) {
    const app = getApps()[0] ?? initializeApp(firebaseConfig);
    services = {
      auth: initializeAuth(app, { persistence: browserLocalPersistence }),
      db: initializeFirestore(app, { experimentalAutoDetectLongPolling: true }),
    };
  }
  return services;
}
