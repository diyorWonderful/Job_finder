import {
  getFirebaseAuth,
  getFirebaseAuthModule,
  getFirebaseDb,
  getFirebaseFirestoreModule,
  requireFirebaseAuth,
  requireFirebaseDb,
} from '../lib/firebase';
import { toIsoString } from '../lib/firestoreTimestamp';
import type { AuthUser, EmployerRequest, Profile, StaffInvite, UserRole } from '../types/db';
import { clampLimit, makeAuditPayload, mapProfileDoc, normalizeEmail } from './_firestoreHelpers';

export interface AuthSnapshot {
  user: AuthUser;
  profile: Profile | null;
}

function toAuthUser(raw: {
  uid: string;
  email: string | null;
  emailVerified: boolean;
}): AuthUser {
  return {
    id: raw.uid,
    uid: raw.uid,
    email: raw.email ?? undefined,
    emailVerified: Boolean(raw.emailVerified),
  };
}

function emitHeaderHint(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('jf-auth-hint'));
  }
}

async function ensureOwnProfileDocs(
  user: AuthUser,
  defaults?: { displayName?: string | null; locale?: 'ru' | 'uz' }
): Promise<Profile> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const userRef = fs.doc(db, 'users', user.uid);
  const privRef = fs.doc(db, 'usersPrivate', user.uid);

  const snap = await fs.getDoc(userRef);
  if (snap.exists()) {
    return mapProfileDoc(snap.id, snap.data() as Record<string, unknown>);
  }

  const now = fs.serverTimestamp();
  const cleanName = defaults?.displayName?.trim().slice(0, 60) || 'User';
  const locale: 'ru' | 'uz' = defaults?.locale === 'uz' ? 'uz' : 'ru';
  const pubRef = fs.doc(db, 'publicProfiles', user.uid);

  const batch = fs.writeBatch(db);
  batch.set(userRef, {
    role: 'user',
    display_name: cleanName,
    banned: false,
    banned_until: null,
    ban_reason: null,
    adult_confirmed_at: now,
    terms_accepted_at: now,
    terms_version: '1.0',
    locale,
    account_status: 'active',
    deletion_requested_at: null,
    created_at: now,
    updated_at: now,
    last_seen_at: now,
  });
  batch.set(pubRef, {
    display_name: cleanName,
    updated_at: now,
  });

  if (user.email) {
    batch.set(privRef, {
      uid: user.uid,
      email: user.email.trim(),
      email_normalized: normalizeEmail(user.email),
      updated_at: now,
    });
  }

  await batch.commit();
  const created = await fs.getDoc(userRef);
  return mapProfileDoc(created.id, (created.data() ?? {}) as Record<string, unknown>);
}

export async function getCurrentUserWithProfile(): Promise<AuthSnapshot | null> {
  const auth = await getFirebaseAuth();
  const db = await getFirebaseDb();
  if (!auth || !db) return null;

  const current = auth.currentUser;
  if (!current) return null;

  const user = toAuthUser(current);
  const fs = await getFirebaseFirestoreModule();
  const snap = await fs.getDoc(fs.doc(db, 'users', user.uid));
  // Role is ALWAYS read strictly from Firestore users/{uid}, never from token claims/metadata
  const profile = snap.exists()
    ? mapProfileDoc(snap.id, snap.data() as Record<string, unknown>)
    : null;

  return { user, profile };
}

export async function signInWithPassword(email: string, password: string): Promise<void> {
  const auth = await requireFirebaseAuth();
  const authMod = await getFirebaseAuthModule();
  const cred = await authMod.signInWithEmailAndPassword(auth, email.trim(), password);
  await ensureOwnProfileDocs(toAuthUser(cred.user));
  emitHeaderHint();
}

export interface RegisterParams {
  email: string;
  password: string;
  displayName?: string;
  locale: 'ru' | 'uz';
  emailRedirectTo?: string;
}

// VERIFY: Firebase Auth email verification actionCodeSettings requires Authorized domains
export async function registerWithEmail(
  params: RegisterParams
): Promise<{ needsEmailConfirmation: boolean }> {
  const auth = await requireFirebaseAuth();
  const authMod = await getFirebaseAuthModule();
  const cred = await authMod.createUserWithEmailAndPassword(
    auth,
    params.email.trim(),
    params.password
  );
  const user = toAuthUser(cred.user);
  await ensureOwnProfileDocs(user, {
    displayName: params.displayName,
    locale: params.locale,
  });

  await authMod.sendEmailVerification(
    cred.user,
    params.emailRedirectTo ? { url: params.emailRedirectTo } : undefined
  );
  emitHeaderHint();
  return { needsEmailConfirmation: !cred.user.emailVerified };
}

export async function signUpWithPassword(
  email: string,
  password: string,
  displayName?: string
): Promise<{ needsEmailConfirmation: boolean }> {
  return registerWithEmail({ email, password, displayName, locale: 'ru' });
}

export async function resendVerificationEmail(_email: string, emailRedirectTo?: string): Promise<void> {
  const auth = await requireFirebaseAuth();
  const authMod = await getFirebaseAuthModule();
  if (!auth.currentUser) throw new Error('UNAUTHENTICATED');
  await authMod.sendEmailVerification(
    auth.currentUser,
    emailRedirectTo ? { url: emailRedirectTo } : undefined
  );
}

export async function requestPasswordReset(email: string, redirectTo?: string): Promise<void> {
  const auth = await requireFirebaseAuth();
  const authMod = await getFirebaseAuthModule();
  await authMod.sendPasswordResetEmail(
    auth,
    email.trim(),
    redirectTo ? { url: redirectTo } : undefined
  );
}

export async function updateUserPassword(newPassword: string): Promise<void> {
  const auth = await requireFirebaseAuth();
  const authMod = await getFirebaseAuthModule();
  if (!auth.currentUser) throw new Error('UNAUTHENTICATED');
  await authMod.updatePassword(auth.currentUser, newPassword);
}

/**
 * Re-authenticates current user and forces ID token refresh so `auth_time` claim
 * is updated for firestore.rules `recentAuth()` (<= 300s).
 * VERIFY: verify `auth_time` refreshes on live Firebase Auth after getIdToken(true).
 */
export async function reauthenticateWithPassword(password: string): Promise<void> {
  const auth = await requireFirebaseAuth();
  const authMod = await getFirebaseAuthModule();
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error('UNAUTHENTICATED');
  const credential = authMod.EmailAuthProvider.credential(user.email, password);
  const cred = await authMod.reauthenticateWithCredential(user, credential);
  await cred.user.getIdToken(true);
}

/** Alias documented for privileged admin/staff flows (FB4/FB5). */
export const ensureRecentReauth = reauthenticateWithPassword;

export async function fetchPublicProfile(
  uid: string
): Promise<{ uid: string; display_name: string } | null> {
  const db = await getFirebaseDb();
  if (!db || !uid) return null;
  const fs = await getFirebaseFirestoreModule();
  const snap = await fs.getDoc(fs.doc(db, 'publicProfiles', uid));
  if (!snap.exists()) return null;
  return {
    uid: snap.id,
    display_name: String(snap.data()?.display_name ?? ''),
  };
}

// Spark note: passwordless magic link is replaced with standard password reset / email login
export async function signInWithMagicLink(_email: string, _redirectTo?: string): Promise<void> {
  throw new Error('UNAVAILABLE');
}

export async function signOut(): Promise<void> {
  const auth = await getFirebaseAuth();
  if (!auth) return;
  const authMod = await getFirebaseAuthModule();
  await authMod.signOut(auth);
  emitHeaderHint();
}

export async function signOutGlobal(): Promise<void> {
  // Without Admin SDK / Cloud Functions we can only sign out the current device session
  await signOut();
}

export async function updateOwnProfile(patch: {
  display_name?: string | null;
  locale?: 'ru' | 'uz';
}): Promise<void> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  if (!auth.currentUser) throw new Error('UNAUTHENTICATED');

  const now = fs.serverTimestamp();
  const safePatch: Record<string, unknown> = { updated_at: now };
  const cleanName =
    patch.display_name !== undefined && patch.display_name !== null
      ? patch.display_name.trim().slice(0, 60)
      : undefined;
  if (cleanName !== undefined && cleanName.length > 0) {
    safePatch.display_name = cleanName;
  }
  if (patch.locale === 'ru' || patch.locale === 'uz') {
    safePatch.locale = patch.locale;
  }

  const batch = fs.writeBatch(db);
  batch.update(fs.doc(db, 'users', auth.currentUser.uid), safePatch);
  if (cleanName !== undefined && cleanName.length > 0) {
    batch.set(fs.doc(db, 'publicProfiles', auth.currentUser.uid), {
      display_name: cleanName,
      updated_at: now,
    });
  }
  await batch.commit();
}

export async function acceptTermsRpc(version: string, adult: boolean): Promise<void> {
  if (!adult) throw new Error('ADULT_REQUIRED');
  const cleanVer = version.trim();
  if (!cleanVer) throw new Error('INVALID_TERMS_VERSION');

  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  if (!auth.currentUser) throw new Error('UNAUTHENTICATED');

  await ensureOwnProfileDocs(toAuthUser(auth.currentUser));
  const now = fs.serverTimestamp();
  await fs.updateDoc(fs.doc(db, 'users', auth.currentUser.uid), {
    adult_confirmed_at: now,
    terms_accepted_at: now,
    terms_version: cleanVer,
    updated_at: now,
  });
}

/**
 * Atomic invite claim batch verified by firestore.rules via getAfter() + email_verified.
 */
export async function claimStaffInviteRpc(): Promise<string> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error('UNAUTHENTICATED');
  if (!user.emailVerified) throw new Error('EMAIL_NOT_CONFIRMED');

  const emailLower = normalizeEmail(user.email);
  const inviteRef = fs.doc(db, 'staffInvites', emailLower);
  const inviteSnap = await fs.getDoc(inviteRef);
  if (!inviteSnap.exists()) return 'NO_INVITE';

  const invite = inviteSnap.data() as Record<string, unknown>;
  const expiresMs = invite.expires_at ? new Date(toIsoString(invite.expires_at) ?? 0).getTime() : 0;
  if (invite.used_at || invite.revoked_at || expiresMs < Date.now()) {
    return 'NO_INVITE';
  }

  const nextRole = String(invite.role ?? 'user') as UserRole;
  const now = fs.serverTimestamp();
  const auditRef = fs.doc(fs.collection(db, 'auditLog'));

  const batch = fs.writeBatch(db);
  batch.update(fs.doc(db, 'users', user.uid), {
    role: nextRole,
    updated_at: now,
  });
  batch.update(inviteRef, {
    used_at: now,
    used_by: user.uid,
  });
  batch.set(
    auditRef,
    makeAuditPayload({
      actorId: user.uid,
      actorRole: nextRole,
      action: 'staff_invite_claimed',
      entity: 'staffInvites',
      entityId: emailLower,
      after: { role: nextRole },
      createdAt: now,
    })
  );
  await batch.commit();
  return nextRole;
}

export async function requestAccountDeletionRpc(): Promise<void> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  if (!auth.currentUser) throw new Error('UNAUTHENTICATED');

  const now = fs.serverTimestamp();
  const userSnap = await fs.getDoc(fs.doc(db, 'users', auth.currentUser.uid));
  const actorRole = String(userSnap.data()?.role ?? 'user');

  const batch = fs.writeBatch(db);
  batch.update(fs.doc(db, 'users', auth.currentUser.uid), {
    account_status: 'pending_deletion',
    deletion_requested_at: now,
    updated_at: now,
  });
  batch.set(
    fs.doc(fs.collection(db, 'auditLog')),
    makeAuditPayload({
      actorId: auth.currentUser.uid,
      actorRole,
      action: 'account_deletion_requested',
      entity: 'users',
      entityId: auth.currentUser.uid,
      createdAt: now,
    })
  );
  await batch.commit();
}

export async function cancelAccountDeletionRpc(): Promise<void> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  if (!auth.currentUser) throw new Error('UNAUTHENTICATED');

  const now = fs.serverTimestamp();
  await fs.updateDoc(fs.doc(db, 'users', auth.currentUser.uid), {
    account_status: 'active',
    deletion_requested_at: null,
    updated_at: now,
  });
}

export async function requestEmployerAccessRpc(params: {
  companyName: string;
  website?: string | null;
  details: string;
}): Promise<string> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const reqRef = fs.doc(fs.collection(db, 'employerRequests'));
  const rateRef = fs.doc(db, 'rateLimits', user.uid);
  const now = fs.serverTimestamp();

  const batch = fs.writeBatch(db);
  batch.set(reqRef, {
    user_id: user.uid,
    company_name: params.companyName.trim().slice(0, 160),
    website: params.website?.trim() || null,
    details: params.details.trim().slice(0, 1000),
    status: 'pending',
    reviewed_by: null,
    reviewed_at: null,
    review_note: null,
    created_at: now,
  });
  batch.set(rateRef, { last_employer_request_at: now }, { merge: true });
  await batch.commit();
  return reqRef.id;
}

export async function fetchMyEmployerRequests(): Promise<EmployerRequest[]> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  if (!auth.currentUser) return [];

  const q = fs.query(
    fs.collection(db, 'employerRequests'),
    fs.where('user_id', '==', auth.currentUser.uid),
    fs.orderBy('created_at', 'desc'),
    fs.limit(clampLimit(20))
  );
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      user_id: String(data.user_id ?? ''),
      company_name: String(data.company_name ?? ''),
      website: (data.website as string | null) ?? null,
      details: String(data.details ?? ''),
      status: (data.status as EmployerRequest['status']) ?? 'pending',
      reviewed_by: (data.reviewed_by as string | null) ?? null,
      reviewed_at: toIsoString(data.reviewed_at),
      review_note: (data.review_note as string | null) ?? null,
      created_at: toIsoString(data.created_at) ?? '',
    };
  });
}

/**
 * Requires recent re-authentication (`auth_time <= 300s`) via `ensureRecentReauth()` (FB3c).
 * VERIFY: wire re-auth password prompt in FB4/FB5 admin UI before invoking.
 */
export async function createStaffInviteRpc(params: {
  email: string;
  role: UserRole;
  days?: number;
  note?: string;
  confirmSuperadmin?: boolean;
}): Promise<string> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const emailLower = normalizeEmail(params.email);
  if (!emailLower.includes('@')) throw new Error('INVALID_EMAIL');

  const days = Math.max(1, Math.min(14, Math.floor(params.days ?? 7)));
  const expiresAt = new Date(Date.now() + days * 86_400_000);
  const now = fs.serverTimestamp();
  const mySnap = await fs.getDoc(fs.doc(db, 'users', user.uid));
  const actorRole = String(mySnap.data()?.role ?? 'user');

  const inviteRef = fs.doc(db, 'staffInvites', emailLower);
  const auditRef = fs.doc(fs.collection(db, 'auditLog'));
  const batch = fs.writeBatch(db);
  batch.set(inviteRef, {
    email_normalized: emailLower,
    role: params.role,
    invited_by: user.uid,
    created_at: now,
    expires_at: expiresAt,
    used_at: null,
    used_by: null,
    revoked_at: null,
    note: params.note?.trim().slice(0, 300) || null,
    confirm_superadmin: Boolean(params.confirmSuperadmin),
    audit_id: auditRef.id,
  });
  batch.set(
    auditRef,
    makeAuditPayload({
      actorId: user.uid,
      actorRole,
      action: 'staff_invite_created',
      entity: 'staffInvites',
      entityId: emailLower,
      after: { role: params.role, days },
      createdAt: now,
    })
  );
  await batch.commit();
  return emailLower;
}

/**
 * Requires recent re-authentication (`auth_time <= 300s`) via `ensureRecentReauth()` (FB3c).
 */
export async function revokeStaffInviteRpc(id: string): Promise<void> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const mySnap = await fs.getDoc(fs.doc(db, 'users', user.uid));
  const actorRole = String(mySnap.data()?.role ?? 'user');
  const now = fs.serverTimestamp();

  const auditRef = fs.doc(fs.collection(db, 'auditLog'));
  const batch = fs.writeBatch(db);
  batch.update(fs.doc(db, 'staffInvites', id), { revoked_at: now, audit_id: auditRef.id });
  batch.set(
    auditRef,
    makeAuditPayload({
      actorId: user.uid,
      actorRole,
      action: 'staff_invite_revoked',
      entity: 'staffInvites',
      entityId: id,
      createdAt: now,
    })
  );
  await batch.commit();
}

export async function fetchStaffInvitesAdmin(pageSize = 50): Promise<StaffInvite[]> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const q = fs.query(
    fs.collection(db, 'staffInvites'),
    fs.orderBy('created_at', 'desc'),
    fs.limit(clampLimit(pageSize))
  );
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      email_normalized: String(data.email_normalized ?? d.id),
      role: (data.role as UserRole) ?? 'editor',
      invited_by: (data.invited_by as string | null) ?? null,
      created_at: toIsoString(data.created_at) ?? '',
      expires_at: toIsoString(data.expires_at) ?? '',
      used_at: toIsoString(data.used_at),
      used_by: (data.used_by as string | null) ?? null,
      revoked_at: toIsoString(data.revoked_at),
      note: (data.note as string | null) ?? null,
    };
  });
}

export async function fetchEmployerRequestsAdmin(pageSize = 50): Promise<EmployerRequest[]> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const q = fs.query(
    fs.collection(db, 'employerRequests'),
    fs.orderBy('created_at', 'desc'),
    fs.limit(clampLimit(pageSize))
  );
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      user_id: String(data.user_id ?? ''),
      company_name: String(data.company_name ?? ''),
      website: (data.website as string | null) ?? null,
      details: String(data.details ?? ''),
      status: (data.status as EmployerRequest['status']) ?? 'pending',
      reviewed_by: (data.reviewed_by as string | null) ?? null,
      reviewed_at: toIsoString(data.reviewed_at),
      review_note: (data.review_note as string | null) ?? null,
      created_at: toIsoString(data.created_at) ?? '',
    };
  });
}

export async function reviewEmployerRequestRpc(
  id: string,
  decision: 'approved' | 'rejected',
  note?: string
): Promise<void> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const reqRef = fs.doc(db, 'employerRequests', id);
  const reqSnap = await fs.getDoc(reqRef);
  if (!reqSnap.exists()) throw new Error('NOT_FOUND');

  const reqData = reqSnap.data() as Record<string, unknown>;
  const targetUid = String(reqData.user_id ?? '');
  const mySnap = await fs.getDoc(fs.doc(db, 'users', user.uid));
  const actorRole = String(mySnap.data()?.role ?? 'user');
  const now = fs.serverTimestamp();

  const auditRef = fs.doc(fs.collection(db, 'auditLog'));
  const batch = fs.writeBatch(db);
  batch.update(reqRef, {
    status: decision,
    reviewed_by: user.uid,
    reviewed_at: now,
    review_note: note?.trim().slice(0, 500) || null,
  });

  if (decision === 'approved' && targetUid) {
    batch.update(fs.doc(db, 'users', targetUid), {
      role: 'employer',
      updated_at: now,
      audit_id: auditRef.id,
    });
    const companyRef = fs.doc(fs.collection(db, 'companies'));
    batch.set(companyRef, {
      owner_id: targetUid,
      name: String(reqData.company_name ?? ''),
      website: (reqData.website as string | null) ?? null,
      logo_url: null,
      verified: false,
      created_at: now,
      updated_at: now,
    });
    batch.set(fs.doc(db, 'companiesPrivate', companyRef.id), {
      company_id: companyRef.id,
      verification_status: 'pending',
      verification_note: null,
      updated_by: user.uid,
      updated_at: now,
    });
  }

  batch.set(
    auditRef,
    makeAuditPayload({
      actorId: user.uid,
      actorRole,
      action: `employer_request_${decision}`,
      entity: 'users',
      entityId: decision === 'approved' ? targetUid : id,
      reason: note?.trim() || null,
      after: { decision, target_uid: targetUid },
      createdAt: now,
    })
  );
  await batch.commit();
}

// =============================================================================
// MFA stubs (Spark plan has no Identity Platform TOTP MFA)
// =============================================================================

export interface MfaStatus {
  currentLevel: string | null;
  nextLevel: string | null;
}

export async function getMfaAssuranceLevel(): Promise<MfaStatus> {
  return { currentLevel: null, nextLevel: null };
}

export interface TotpFactorSummary {
  id: string;
  friendlyName?: string;
  status: string;
}

export async function listTotpFactors(): Promise<TotpFactorSummary[]> {
  return [];
}

export interface EnrolledTotpFactor {
  id: string;
  qrCode: string;
  secret: string;
  uri: string;
}

export async function enrollTotpFactor(_friendlyName = 'JobFinder Admin'): Promise<EnrolledTotpFactor> {
  throw new Error('MFA_UNAVAILABLE_ON_SPARK');
}

export async function verifyTotpFactor(_factorId: string, _code: string): Promise<void> {
  throw new Error('MFA_UNAVAILABLE_ON_SPARK');
}
