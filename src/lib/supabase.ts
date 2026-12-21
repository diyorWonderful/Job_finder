import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { isBackendReady } from './backendStatus';

export type SiteSupabaseClient = SupabaseClient<any, 'site', 'site'>;

let cachedClient: SiteSupabaseClient | null = null;

function readEnvConfig(): { url: string; anonKey: string } {
  const url = String(import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const anonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();
  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return isBackendReady();
}

/**
 * Lazy singleton Supabase client scoped strictly to Postgres schema `site`,
 * using ONLY the public anon key. Never use privileged/secret keys in frontend code.
 */
export function getSupabaseClient(): SiteSupabaseClient | null {
  if (cachedClient) return cachedClient;
  if (!isBackendReady()) return null;
  const { url, anonKey } = readEnvConfig();
  if (!url || !anonKey) return null;

  cachedClient = createClient<any, 'site'>(url, anonKey, {
    db: {
      schema: 'site',
    },
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }) as SiteSupabaseClient;
  return cachedClient;
}

export function requireSupabaseClient(): SiteSupabaseClient {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('SUPABASE_NOT_CONFIGURED');
  }
  return client;
}
