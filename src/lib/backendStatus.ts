export type BackendStatusKind = 'not_configured' | 'misconfigured' | 'ready';

export type RequiredEnvVar =
  | 'VITE_FIREBASE_API_KEY'
  | 'VITE_FIREBASE_AUTH_DOMAIN'
  | 'VITE_FIREBASE_PROJECT_ID'
  | 'VITE_FIREBASE_APP_ID';

export interface BackendStatusInfo {
  status: BackendStatusKind;
  isReady: boolean;
  missingVars: RequiredEnvVar[];
  reasons: string[];
}

export interface BackendEnvInput {
  VITE_FIREBASE_API_KEY?: string;
  VITE_FIREBASE_AUTH_DOMAIN?: string;
  VITE_FIREBASE_PROJECT_ID?: string;
  VITE_FIREBASE_APP_ID?: string;
  VITE_FIREBASE_MESSAGING_SENDER_ID?: string;
  VITE_USE_EMULATORS?: string;
}

const PLACEHOLDER_RE =
  /(YOUR_|xxxx|example\.com|\.example\b|<[^>]+>|placeholder|changeme|replace_me|\btodo\b)/i;
const PROJECT_ID_RE = /^[a-z0-9][a-z0-9-]{2,62}$/i;

/**
 * Pure validator for build-time Firebase web configuration.
 * Intentionally does NOT import the Firebase SDK so it stays tiny and tree-shakable.
 */
export function evaluateBackendStatus(env?: BackendEnvInput): BackendStatusInfo {
  const apiKey = String(env?.VITE_FIREBASE_API_KEY ?? '').trim();
  const authDomain = String(env?.VITE_FIREBASE_AUTH_DOMAIN ?? '').trim();
  const projectId = String(env?.VITE_FIREBASE_PROJECT_ID ?? '').trim();
  const appId = String(env?.VITE_FIREBASE_APP_ID ?? '').trim();

  const missingVars: RequiredEnvVar[] = [];
  if (!apiKey) missingVars.push('VITE_FIREBASE_API_KEY');
  if (!authDomain) missingVars.push('VITE_FIREBASE_AUTH_DOMAIN');
  if (!projectId) missingVars.push('VITE_FIREBASE_PROJECT_ID');
  if (!appId) missingVars.push('VITE_FIREBASE_APP_ID');

  if (missingVars.length > 0) {
    return {
      status: 'not_configured',
      isReady: false,
      missingVars,
      reasons: missingVars.map((name) => `${name} is empty or missing`),
    };
  }

  const reasons: string[] = [];

  if (PLACEHOLDER_RE.test(apiKey) || apiKey.toLowerCase().includes('example')) {
    reasons.push('VITE_FIREBASE_API_KEY looks like a placeholder');
  } else if (apiKey.length < 12 || /\s/.test(apiKey)) {
    reasons.push('VITE_FIREBASE_API_KEY format looks invalid');
  }

  if (PLACEHOLDER_RE.test(authDomain) || authDomain.toLowerCase().includes('example')) {
    reasons.push('VITE_FIREBASE_AUTH_DOMAIN looks like a placeholder');
  } else if (
    authDomain.includes('://') ||
    !authDomain.includes('.') ||
    /\s/.test(authDomain)
  ) {
    reasons.push('VITE_FIREBASE_AUTH_DOMAIN must be a hostname without protocol');
  }

  if (PLACEHOLDER_RE.test(projectId) || projectId.toLowerCase().includes('example')) {
    reasons.push('VITE_FIREBASE_PROJECT_ID looks like a placeholder');
  } else if (!PROJECT_ID_RE.test(projectId)) {
    reasons.push('VITE_FIREBASE_PROJECT_ID format looks invalid');
  }

  if (PLACEHOLDER_RE.test(appId) || appId.toLowerCase().includes('example')) {
    reasons.push('VITE_FIREBASE_APP_ID looks like a placeholder');
  } else if (!appId.includes(':') || appId.length < 10 || /\s/.test(appId)) {
    reasons.push('VITE_FIREBASE_APP_ID format looks invalid');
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
    VITE_FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY,
    VITE_FIREBASE_AUTH_DOMAIN: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    VITE_FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    VITE_FIREBASE_APP_ID: import.meta.env.VITE_FIREBASE_APP_ID,
    VITE_FIREBASE_MESSAGING_SENDER_ID: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    VITE_USE_EMULATORS: import.meta.env.VITE_USE_EMULATORS,
  });
}

export function isBackendReady(): boolean {
  return getBackendStatus().isReady;
}
