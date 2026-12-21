import type { User } from '@supabase/supabase-js';
import { getSupabaseClient, requireSupabaseClient } from '../lib/supabase';
import type { EmployerRequest, Profile, StaffInvite, UserRole } from '../types/db';

export interface AuthSnapshot {
  user: User;
  profile: Profile | null;
}

const PROFILE_COLUMNS =
  'id, role, display_name, banned, banned_until, ban_reason, adult_confirmed_at, terms_accepted_at, terms_version, locale, account_status, deletion_requested_at, created_at, updated_at, last_seen_at';

export async function getCurrentUserWithProfile(): Promise<AuthSnapshot | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData.user) return null;

  // Authorization roles are strictly read from site.profiles under RLS (never user_metadata)
  const { data: profileData } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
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

export interface RegisterParams {
  email: string;
  password: string;
  displayName?: string;
  locale: 'ru' | 'uz';
  emailRedirectTo?: string;
}

// VERIFY: убедитесь, что Confirm email включён в настройках Supabase Auth (анти-перечисление адресов)
export async function registerWithEmail(params: RegisterParams): Promise<{ needsEmailConfirmation: boolean }> {
  const supabase = requireSupabaseClient();
  const cleanName = params.displayName?.trim().slice(0, 60) || undefined;
  const dataPayload: Record<string, string> = { locale: params.locale };
  if (cleanName) dataPayload.display_name = cleanName;

  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      data: dataPayload,
      emailRedirectTo: params.emailRedirectTo,
    },
  });
  if (error) throw error;
  return { needsEmailConfirmation: !data.session };
}

// Legacy alias kept for compatibility with existing callers
export async function signUpWithPassword(
  email: string,
  password: string,
  displayName?: string
): Promise<{ needsEmailConfirmation: boolean }> {
  return registerWithEmail({ email, password, displayName, locale: 'ru' });
}

// VERIFY: Supabase JS v2 auth.resend API для повторной отправки письма подтверждения
export async function resendVerificationEmail(email: string, emailRedirectTo?: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: emailRedirectTo ? { emailRedirectTo } : undefined,
  });
  if (error) throw error;
}

// VERIFY: redirectTo должен быть добавлен в allowlist в Supabase Dashboard -> Auth -> URL Configuration
export async function requestPasswordReset(email: string, redirectTo?: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim(),
    redirectTo ? { redirectTo } : undefined
  );
  if (error) throw error;
}

export async function updateUserPassword(newPassword: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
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
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('jf-auth-hint'));
  }
}

// VERIFY: Supabase JS v2 signOut({ scope: 'global' }) revokes refresh tokens across devices
export async function signOutGlobal(): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const { error } = await supabase.auth.signOut({ scope: 'global' });
  if (error) throw error;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('jf-auth-hint'));
  }
}

export async function updateOwnProfile(patch: {
  display_name?: string | null;
  locale?: 'ru' | 'uz';
}): Promise<void> {
  const supabase = requireSupabaseClient();
  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData.user) throw new Error('FORBIDDEN');

  const safePatch: Record<string, string | null> = {};
  if (patch.display_name !== undefined) {
    safePatch.display_name = patch.display_name ? patch.display_name.trim().slice(0, 60) : null;
  }
  if (patch.locale === 'ru' || patch.locale === 'uz') {
    safePatch.locale = patch.locale;
  }

  const { error } = await supabase
    .from('profiles')
    .update(safePatch)
    .eq('id', userData.user.id);
  if (error) throw error;
}

// =============================================================================
// RPC WRAPPERS (`site` schema)
// =============================================================================

export async function acceptTermsRpc(version: string, adult: boolean): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.rpc('accept_terms', {
    p_version: version,
    p_adult: adult,
  });
  if (error) throw error;
}

export async function claimStaffInviteRpc(): Promise<string> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.rpc('claim_staff_invite');
  if (error) throw error;
  return String(data ?? 'NO_INVITE');
}

export async function requestAccountDeletionRpc(): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.rpc('request_account_deletion');
  if (error) throw error;
}

export async function cancelAccountDeletionRpc(): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.rpc('cancel_account_deletion');
  if (error) throw error;
}

export async function requestEmployerAccessRpc(params: {
  companyName: string;
  website?: string | null;
  details: string;
}): Promise<string> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.rpc('request_employer_access', {
    p_company: params.companyName.trim(),
    p_website: params.website?.trim() || null,
    p_details: params.details.trim(),
  });
  if (error) throw error;
  return String(data ?? '');
}

export async function fetchMyEmployerRequests(): Promise<EmployerRequest[]> {
  const supabase = requireSupabaseClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return [];
  const { data, error } = await supabase
    .from('employer_requests')
    .select('*')
    .eq('user_id', userData.user.id)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as EmployerRequest[];
}

export async function createStaffInviteRpc(params: {
  email: string;
  role: UserRole;
  days?: number;
  note?: string;
  confirmSuperadmin?: boolean;
}): Promise<string> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.rpc('create_staff_invite', {
    p_email: params.email.trim(),
    p_role: params.role,
    p_days: params.days ?? 7,
    p_note: params.note?.trim() || null,
    p_confirm_superadmin: Boolean(params.confirmSuperadmin),
  });
  if (error) throw error;
  return String(data ?? '');
}

export async function revokeStaffInviteRpc(id: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.rpc('revoke_staff_invite', { p_id: id });
  if (error) throw error;
}

export async function fetchStaffInvitesAdmin(): Promise<StaffInvite[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('staff_invites')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as StaffInvite[];
}

export async function fetchEmployerRequestsAdmin(): Promise<EmployerRequest[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('employer_requests')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as EmployerRequest[];
}

export async function reviewEmployerRequestRpc(
  id: string,
  decision: 'approved' | 'rejected',
  note?: string
): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.rpc('review_employer_request', {
    p_id: id,
    p_decision: decision,
    p_note: note?.trim() || null,
  });
  if (error) throw error;
}

// =============================================================================
// MFA (TOTP)
// =============================================================================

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
