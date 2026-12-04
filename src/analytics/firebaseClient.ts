import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { firebaseConfig, isFirebaseConfigured } from '../firebaseConfig';

export interface FirebaseServices {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
}

let cachedServices: FirebaseServices | null = null;
let initFailed = false;

/**
 * Lazily initializes Firebase Web SDK.
 * Returns null quietly if firebaseConfig is empty or initialization fails,
 * ensuring the game always runs 100% smoothly offline or unconfigured.
 */
export function getFirebaseServices(): FirebaseServices | null {
  if (initFailed || !isFirebaseConfigured()) {
    return null;
  }
  if (cachedServices) {
    return cachedServices;
  }

  try {
    const existing = getApps();
    const app = existing.length > 0 ? existing[0] : initializeApp(firebaseConfig);
    const auth = getAuth(app);
    // Keep admin and anonymous sessions persistent across reloads
    void setPersistence(auth, browserLocalPersistence).catch(() => {
      // Ignore persistence fallback in restricted private browsing modes
    });
    const db = getFirestore(app);
    cachedServices = { app, auth, db };
    return cachedServices;
  } catch {
    initFailed = true;
    return null;
  }
}
