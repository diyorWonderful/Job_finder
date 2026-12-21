import type { User } from '@supabase/supabase-js';
import { getSupabaseClient, requireSupabaseClient } from '../lib/supabase';
import type { Profile } from '../types/db';

export interface AuthSnapshot {
  user: User;
  profile: Profile | null;
}

export async function getCurrentUserWithProfile(): Promise<AuthSnapshot | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData.user) return null;

  // Authorization roles are strictly read from public.profiles under RLS (never user_metadata)
  const { data: profileData } = await supabase
    .from('profiles')
    .select('id, role, display_name, banned, created_at, updated_at')
    .eq('id', userData.user.id)
    .maybeSingle();

  return {
    user: userData.user,
    profile: (profileData as Profile | null) ?? null,
  };
}

export async function signInWithPassword(email: string, password: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signUpWithPassword(
  email: string,
  password: string,
  displayName?: string
): Promise<{ needsEmailConfirmation: boolean }> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: displayName ? { data: { display_name: displayName.trim() } } : undefined,
  });
  if (error) throw error;
  return { needsEmailConfirmation: !data.session };
}

// VERIFY: убедитесь, что Magic Link / Email OTP включён в настройках Supabase Auth
export async function signInWithMagicLink(email: string, redirectTo?: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: redirectTo ? { emailRedirectTo: redirectTo } : undefined,
  });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export interface MfaStatus {
  currentLevel: string | null;
  nextLevel: string | null;
}

// VERIFY: Supabase JS v2 MFA AAL API
export async function getMfaAssuranceLevel(): Promise<MfaStatus> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error) throw error;
  return {
    currentLevel: data.currentLevel ?? null,
    nextLevel: data.nextLevel ?? null,
  };
}

export interface TotpFactorSummary {
  id: string;
  friendlyName?: string;
  status: string;
}

// VERIFY: Supabase JS v2 MFA listFactors API
export async function listTotpFactors(): Promise<TotpFactorSummary[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throw error;
  return (data.totp ?? []).map((f) => ({
    id: f.id,
    friendlyName: f.friendly_name,
    status: f.status,
  }));
}

export interface EnrolledTotpFactor {
  id: string;
  qrCode: string;
  secret: string;
  uri: string;
}

// VERIFY: Supabase JS v2 MFA enroll TOTP API (owner must enable TOTP MFA in Supabase Dashboard)
export async function enrollTotpFactor(friendlyName = 'JobFinder Admin'): Promise<EnrolledTotpFactor> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName,
  });
  if (error) throw error;
  return {
    id: data.id,
    qrCode: data.totp.qr_code,
    secret: data.totp.secret,
    uri: data.totp.uri,
  };
}

// VERIFY: Supabase JS v2 MFA challengeAndVerify API
export async function verifyTotpFactor(factorId: string, code: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code: code.trim(),
  });
  if (error) throw error;
}
