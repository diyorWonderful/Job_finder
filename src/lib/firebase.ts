import type { FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import { isBackendReady } from './backendStatus';

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  messagingSenderId?: string;
}

let appPromise: Promise<FirebaseApp | null> | null = null;
let authPromise: Promise<Auth | null> | null = null;
let dbPromise: Promise<Firestore | null> | null = null;
let authEmulatorConnected = false;
let firestoreEmulatorConnected = false;

export function isFirebaseConfigured(): boolean {
  return isBackendReady();
}

export function getFirebaseConfig(): FirebaseWebConfig | null {
  if (!isBackendReady()) return null;
  const apiKey = String(import.meta.env.VITE_FIREBASE_API_KEY ?? '').trim();
  const authDomain = String(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? '').trim();
  const projectId = String(import.meta.env.VITE_FIREBASE_PROJECT_ID ?? '').trim();
  const appId = String(import.meta.env.VITE_FIREBASE_APP_ID ?? '').trim();
  const messagingSenderId = String(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '').trim();

  if (!apiKey || !authDomain || !projectId || !appId) return null;

  return {
    apiKey,
    authDomain,
    projectId,
    appId,
    ...(messagingSenderId ? { messagingSenderId } : {}),
  };
}

function shouldUseEmulators(): boolean {
  return (
    Boolean(import.meta.env.DEV) &&
    String(import.meta.env.VITE_USE_EMULATORS ?? '').trim().toLowerCase() === 'true'
  );
}

/**
 * Strictly lazy Firebase App initializer (modular SDK, zero compat, zero Storage).
 * Keeps Firebase completely out of the initial "/" bundle.
 */
export async function getFirebaseApp(): Promise<FirebaseApp | null> {
  const cfg = getFirebaseConfig();
  if (!cfg) return null;
  if (!appPromise) {
    appPromise = (async () => {
      const { getApps, initializeApp } = await import('firebase/app');
      const existing = getApps();
      return existing.length > 0 ? existing[0] : initializeApp(cfg);
    })();
  }
  return appPromise;
}

export async function getFirebaseAuthModule() {
  return import('firebase/auth');
}

export async function getFirebaseFirestoreModule() {
  return import('firebase/firestore');
}

export async function getFirebaseAuth(): Promise<Auth | null> {
  if (!isBackendReady()) return null;
  if (!authPromise) {
    authPromise = (async () => {
      const app = await getFirebaseApp();
      if (!app) return null;
      const authMod = await import('firebase/auth');
      const auth = authMod.getAuth(app);
      if (shouldUseEmulators() && !authEmulatorConnected) {
        authEmulatorConnected = true;
        // VERIFY: default Firebase Auth emulator port from firebase.json (9099)
        authMod.connectAuthEmulator(auth, 'http://127.0.0.1:9099', {
          disableWarnings: true,
        });
      }
      return auth;
    })();
  }
  return authPromise;
}

export async function getFirebaseDb(): Promise<Firestore | null> {
  if (!isBackendReady()) return null;
  if (!dbPromise) {
    dbPromise = (async () => {
      const app = await getFirebaseApp();
      if (!app) return null;
      const fsMod = await import('firebase/firestore');
      const db = fsMod.getFirestore(app);
      if (shouldUseEmulators() && !firestoreEmulatorConnected) {
        firestoreEmulatorConnected = true;
        // VERIFY: default Firestore emulator port from firebase.json (8080)
        fsMod.connectFirestoreEmulator(db, '127.0.0.1', 8080);
      }
      return db;
    })();
  }
  return dbPromise;
}

export async function requireFirebaseAuth(): Promise<Auth> {
  const auth = await getFirebaseAuth();
  if (!auth) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  return auth;
}

export async function requireFirebaseDb(): Promise<Firestore> {
  const db = await getFirebaseDb();
  if (!db) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  return db;
}
