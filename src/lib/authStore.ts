import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  getCurrentUserWithProfile,
  getMfaAssuranceLevel,
  listTotpFactors,
  type MfaStatus,
  type TotpFactorSummary,
} from '../api/auth';
import { isBackendReady } from './backendStatus';
import { getSupabaseClient } from './supabase';
import type { Profile } from '../types/db';

export interface AuthSessionState {
  configured: boolean;
  loading: boolean;
  user: User | null;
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

      let mfa: MfaStatus | null = null;
      let totpFactors: TotpFactorSummary[] = [];
      try {
        [mfa, totpFactors] = await Promise.all([
          getMfaAssuranceLevel(),
          listTotpFactors(),
        ]);
      } catch {
        mfa = null;
        totpFactors = [];
      }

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

  const supabase = getSupabaseClient();
  if (!supabase) {
    state = { ...state, configured: false, loading: false };
    return;
  }

  // Subscribe to auth events (never trusts user_metadata for role)
  supabase.auth.onAuthStateChange((event) => {
    if (event === 'PASSWORD_RECOVERY') {
      state = { ...state, recoveryActive: true };
      notify();
    } else if (event === 'SIGNED_OUT') {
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
    // Sync immediately in case state changed before effect attached
    setSnap(state);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return { ...snap, refresh: refreshAuthSession };
}
