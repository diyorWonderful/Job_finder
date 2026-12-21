export type BackendStatusKind = 'not_configured' | 'misconfigured' | 'ready';

export type RequiredEnvVar = 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_ANON_KEY';

export interface BackendStatusInfo {
  status: BackendStatusKind;
  isReady: boolean;
  missingVars: RequiredEnvVar[];
  reasons: string[];
}

export interface BackendEnvInput {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
}

const PLACEHOLDER_RE = /(YOUR_|xxxx|example\.com|\.example\b|<[^>]+>|placeholder|changeme|replace_me|\btodo\b)/i;

/**
 * Pure validator for build-time backend configuration.
 * Intentionally does NOT import the Supabase client so it stays tiny and tree-shakable.
 */
export function evaluateBackendStatus(env?: BackendEnvInput): BackendStatusInfo {
  const url = String(env?.VITE_SUPABASE_URL ?? '').trim();
  const anonKey = String(env?.VITE_SUPABASE_ANON_KEY ?? '').trim();

  const missingVars: RequiredEnvVar[] = [];
  if (!url) missingVars.push('VITE_SUPABASE_URL');
  if (!anonKey) missingVars.push('VITE_SUPABASE_ANON_KEY');

  if (missingVars.length > 0) {
    return {
      status: 'not_configured',
      isReady: false,
      missingVars,
      reasons: missingVars.map((name) => `${name} is empty or missing`),
    };
  }

  const reasons: string[] = [];

  if (PLACEHOLDER_RE.test(url) || url.toLowerCase().includes('example')) {
    reasons.push('VITE_SUPABASE_URL looks like a placeholder');
  } else {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:') {
        reasons.push('VITE_SUPABASE_URL must use https://');
      }
      if (!parsed.hostname.includes('.')) {
        reasons.push('VITE_SUPABASE_URL hostname is invalid');
      }
    } catch {
      reasons.push('VITE_SUPABASE_URL is not a valid URL');
    }
  }

  if (PLACEHOLDER_RE.test(anonKey) || anonKey.toLowerCase().includes('example')) {
    reasons.push('VITE_SUPABASE_ANON_KEY looks like a placeholder');
  } else if (anonKey.length < 20 || /\s/.test(anonKey)) {
    reasons.push('VITE_SUPABASE_ANON_KEY format looks invalid');
  }

  if (reasons.length > 0) {
    return {
      status: 'misconfigured',
      isReady: false,
      missingVars: [],
      reasons,
    };
  }

  return {
    status: 'ready',
    isReady: true,
    missingVars: [],
    reasons: [],
  };
}

export function getBackendStatus(): BackendStatusInfo {
  return evaluateBackendStatus({
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  });
}

export function isBackendReady(): boolean {
  return getBackendStatus().isReady;
}
