import { useEffect, useState } from 'react';
import {
  getCurrentUserWithProfile,
  getMfaAssuranceLevel,
  listTotpFactors,
  type MfaStatus,
  type TotpFactorSummary,
} from '../api/auth';
import { isBackendReady } from './backendStatus';
import { getFirebaseAuth, getFirebaseAuthModule } from './firebase';
import type { AuthUser, Profile } from '../types/db';

export interface AuthSessionState {
  configured: boolean;
  loading: boolean;
  user: AuthUser | null;
  profile: Profile | null;
  mfa: MfaStatus | null;
  totpFactors: TotpFactorSummary[];
  recoveryActive: boolean;
}

let state: AuthSessionState = {
  configured: isBackendReady(),
  loading: isBackendReady(),
  user: null,
  profile: null,
  mfa: null,
  totpFactors: [],
  recoveryActive: false,
};

const listeners = new Set<() => void>();
let initialized = false;
let inflightRefresh: Promise<void> | null = null;

function notify() {
  listeners.forEach((fn) => fn());
}

function emitHeaderHint() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('jf-auth-hint'));
  }
}

export async function refreshAuthSession(): Promise<void> {
  if (!isBackendReady()) {
    state = {
      configured: false,
      loading: false,
      user: null,
      profile: null,
      mfa: null,
      totpFactors: [],
      recoveryActive: state.recoveryActive,
    };
    notify();
    return;
  }

  if (inflightRefresh) return inflightRefresh;

  inflightRefresh = (async () => {
    try {
      const snap = await getCurrentUserWithProfile();
      if (!snap?.user) {
        state = {
          configured: true,
          loading: false,
          user: null,
          profile: null,
          mfa: null,
          totpFactors: [],
          recoveryActive: state.recoveryActive,
        };
        emitHeaderHint();
        notify();
        return;
      }

      const [mfa, totpFactors] = await Promise.all([
        getMfaAssuranceLevel().catch(() => null),
        listTotpFactors().catch(() => [] as TotpFactorSummary[]),
      ]);

      state = {
        configured: true,
        loading: false,
        user: snap.user,
        profile: snap.profile,
        mfa,
        totpFactors,
        recoveryActive: state.recoveryActive,
      };
      emitHeaderHint();
      notify();
    } catch {
      state = {
        ...state,
        configured: true,
        loading: false,
      };
      notify();
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

function ensureInitialized() {
  if (initialized) return;
  initialized = true;

  if (!isBackendReady()) {
    state = { ...state, configured: false, loading: false };
    return;
  }

  void (async () => {
    const auth = await getFirebaseAuth();
    if (!auth) {
      state = { ...state, configured: false, loading: false };
      notify();
      return;
    }
    const authMod = await getFirebaseAuthModule();
    // Subscribe lazily to Firebase Auth; role is always fetched from Firestore users/{uid}
    authMod.onAuthStateChanged(auth, (fbUser) => {
      if (!fbUser) {
        state = {
          configured: true,
          loading: false,
          user: null,
          profile: null,
          mfa: null,
          totpFactors: [],
          recoveryActive: false,
        };
        emitHeaderHint();
        notify();
        return;
      }
      void refreshAuthSession();
    });
    void refreshAuthSession();
  })();
}

export function clearRecoveryFlag(): void {
  if (state.recoveryActive) {
    state = { ...state, recoveryActive: false };
    notify();
  }
}

export function isRecoveryFlowActive(): boolean {
  return state.recoveryActive;
}

export function useAuthSession(): AuthSessionState & { refresh: () => Promise<void> } {
  const [snap, setSnap] = useState<AuthSessionState>(() => {
    ensureInitialized();
    return state;
  });

  useEffect(() => {
    ensureInitialized();
    const listener = () => setSnap(state);
    listeners.add(listener);
    setSnap(state);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return { ...snap, refresh: refreshAuthSession };
}
