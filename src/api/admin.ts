import {
  getFirebaseFirestoreModule,
  requireFirebaseAuth,
  requireFirebaseDb,
} from '../lib/firebase';
import { isoToDate, toIsoString } from '../lib/firestoreTimestamp';
import type {
  AdminProfileRow,
  AuditLogEntry,
  Company,
  DealWithDetails,
  FaqItem,
  Profile,
  SanctionKind,
  SecurityOverview,
  SiteSetting,
  UserRole,
} from '../types/db';
import {
  buildReadRequestDocId,
  clampLimit,
  makeAuditPayload,
  mapProfileDoc,
  maskEmail,
} from './_firestoreHelpers';

export interface DashboardStats {
  vacanciesDraft: number;
  vacanciesPublished: number;
  vacanciesArchived: number;
  newApplications: number;
  openReports: number;
  upcomingDeals: DealWithDetails[];
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const now = new Date();
  const in48h = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  const [draftRes, pubRes, archRes, appRes, repRes, dealsRes] = await Promise.all([
    fs.getCountFromServer(fs.query(fs.collection(db, 'vacancies'), fs.where('status', '==', 'draft'))),
    fs.getCountFromServer(
      fs.query(fs.collection(db, 'vacancies'), fs.where('status', '==', 'published'))
    ),
    fs.getCountFromServer(
      fs.query(fs.collection(db, 'vacancies'), fs.where('status', '==', 'archived'))
    ),
    fs.getCountFromServer(
      fs.query(fs.collection(db, 'applications'), fs.where('status', '==', 'new'))
    ),
    fs.getCountFromServer(fs.query(fs.collection(db, 'reports'), fs.where('status', '==', 'open'))),
    fs.getDocs(
      fs.query(
        fs.collection(db, 'deals'),
        fs.where('status', 'in', ['negotiating', 'in_progress', 'delivered']),
        fs.where('deadline_at', '>=', now),
        fs.where('deadline_at', '<=', in48h),
        fs.orderBy('deadline_at', 'asc'),
        fs.limit(20)
      )
    ),
  ]);

  const upcomingDeals: DealWithDetails[] = dealsRes.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      application_id: String(data.application_id ?? ''),
      status: (data.status as DealWithDetails['status']) ?? 'negotiating',
      deadline_at: toIsoString(data.deadline_at),
      deadline_proposed_by: (data.deadline_proposed_by as string | null) ?? null,
      deadline_confirmed: Boolean(data.deadline_confirmed),
      vacancy_title_ru: (data.vacancy_title_ru as string | null) ?? null,
      vacancy_title_uz: (data.vacancy_title_uz as string | null) ?? null,
      application: {
        id: String(data.application_id ?? ''),
        vacancy_id: String(data.vacancy_id ?? ''),
        applicant_id: String(data.applicant_id ?? ''),
        message: '',
        status: 'accepted',
        vacancy: data.vacancy_id
          ? {
              id: String(data.vacancy_id),
              slug: String(data.vacancy_slug ?? ''),
              title_ru: String(data.vacancy_title_ru ?? ''),
              title_uz: (data.vacancy_title_uz as string | null) ?? null,
              owner_id: (data.owner_id as string | null) ?? null,
              company_id: (data.company_id as string | null) ?? null,
            }
          : null,
      },
    };
  });

  return {
    vacanciesDraft: draftRes.data().count,
    vacanciesPublished: pubRes.data().count,
    vacanciesArchived: archRes.data().count,
    newApplications: appRes.data().count,
    openReports: repRes.data().count,
    upcomingDeals,
  };
}

function mapCompany(id: string, data: Record<string, unknown>): Company {
  return {
    id,
    name: String(data.name ?? ''),
    website: (data.website as string | null) ?? null,
    logo_url: (data.logo_url as string | null) ?? null,
    verified: Boolean(data.verified),
    verification_status: (data.verification_status as Company['verification_status']) ?? 'none',
    verification_note: (data.verification_note as string | null) ?? null,
    created_at: toIsoString(data.created_at) ?? undefined,
    updated_at: toIsoString(data.updated_at) ?? undefined,
  };
}

export async function fetchCompanies(pageSize = 50): Promise<Company[]> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const q = fs.query(
    fs.collection(db, 'companies'),
    fs.orderBy('name', 'asc'),
    fs.limit(clampLimit(pageSize))
  );
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => mapCompany(d.id, d.data() as Record<string, unknown>));
}

export async function upsertCompany(
  payload: Omit<Company, 'id' | 'created_at'> & { id?: string }
): Promise<Company> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const mySnap = await fs.getDoc(fs.doc(db, 'users', user.uid));
  const actorRole = String(mySnap.data()?.role ?? 'user');
  const now = fs.serverTimestamp();
  const cRef = payload.id ? fs.doc(db, 'companies', payload.id) : fs.doc(fs.collection(db, 'companies'));

  const batch = fs.writeBatch(db);
  const publicFields = {
    owner_id: payload.owner_id ?? user.uid,
    name: payload.name,
    website: payload.website,
    logo_url: payload.logo_url,
    verified: payload.verified,
  };
  if (payload.id) {
    batch.update(cRef, { ...publicFields, updated_at: now });
  } else {
    batch.set(cRef, { ...publicFields, created_at: now, updated_at: now });
  }
  batch.set(
    fs.doc(db, 'companiesPrivate', cRef.id),
    {
      company_id: cRef.id,
      verification_status: payload.verification_status ?? 'none',
      verification_note: payload.verification_note ?? null,
      updated_by: user.uid,
      updated_at: now,
    },
    { merge: true }
  );
  batch.set(
    fs.doc(fs.collection(db, 'auditLog')),
    makeAuditPayload({
      actorId: user.uid,
      actorRole,
      action: payload.id ? 'company_updated' : 'company_created',
      entity: 'companies',
      entityId: cRef.id,
      after: { name: payload.name, verified: payload.verified },
      createdAt: now,
    })
  );
  await batch.commit();

  const snap = await fs.getDoc(cRef);
  return mapCompany(snap.id, (snap.data() ?? {}) as Record<string, unknown>);
}

export async function deleteCompany(id: string): Promise<void> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const mySnap = await fs.getDoc(fs.doc(db, 'users', user.uid));
  const actorRole = String(mySnap.data()?.role ?? 'user');
  const now = fs.serverTimestamp();

  const batch = fs.writeBatch(db);
  batch.delete(fs.doc(db, 'companies', id));
  batch.set(
    fs.doc(fs.collection(db, 'auditLog')),
    makeAuditPayload({
      actorId: user.uid,
      actorRole,
      action: 'company_deleted',
      entity: 'companies',
      entityId: id,
      createdAt: now,
    })
  );
  await batch.commit();
}

export async function fetchProfiles(pageSize = 50): Promise<Profile[]> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const q = fs.query(
    fs.collection(db, 'users'),
    fs.orderBy('created_at', 'desc'),
    fs.limit(clampLimit(pageSize))
  );
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => mapProfileDoc(d.id, d.data() as Record<string, unknown>));
}

export async function listProfilesAdmin(pageSize = 50): Promise<AdminProfileRow[]> {
  const profiles = await fetchProfiles(pageSize);
  // Spark note: e-mail is NOT stored in users/{uid} and requires explicit revealUserEmail() with reason
  return profiles.map((p) => ({
    ...p,
    masked_email: maskEmail(''),
  }));
}

/**
 * Requires recent re-authentication (`auth_time <= 300s`) via `ensureRecentReauth()` (FB3c).
 * VERIFY: wire re-auth password prompt in FB4/FB5 admin UI before invoking.
 */
export async function revealUserEmail(userId: string, reason: string): Promise<string> {
  const trimmed = reason.trim();
  if (trimmed.length < 10) throw new Error('REASON_REQUIRED');

  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const mySnap = await fs.getDoc(fs.doc(db, 'users', user.uid));
  const actorRole = String(mySnap.data()?.role ?? 'user');
  const reqId = buildReadRequestDocId(user.uid, 'user_email', userId);
  const auditRef = fs.doc(fs.collection(db, 'auditLog'));
  const now = fs.serverTimestamp();

  const batch = fs.writeBatch(db);
  batch.set(fs.doc(db, 'readRequests', reqId), {
    staff_uid: user.uid,
    target_type: 'user_email',
    target_id: userId,
    reason: trimmed.slice(0, 500),
    created_at: now,
    audit_id: auditRef.id,
  });
  batch.set(
    auditRef,
    makeAuditPayload({
      actorId: user.uid,
      actorRole,
      action: 'user_email_reveal_requested',
      entity: 'readRequests',
      entityId: reqId,
      reason: trimmed.slice(0, 500),
      createdAt: now,
    })
  );
  await batch.commit();

  const privSnap = await fs.getDoc(fs.doc(db, 'usersPrivate', userId));
  return privSnap.exists() ? String(privSnap.data()?.email ?? '') : '';
}

/**
 * Requires recent re-authentication (`auth_time <= 300s`) via `ensureRecentReauth()` (FB3c).
 * VERIFY: wire re-auth password prompt in FB4/FB5 admin UI before invoking.
 */
export async function updateUserRole(
  id: string,
  role: UserRole,
  reason?: string
): Promise<void> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');
  if (user.uid === id) throw new Error('CANNOT_CHANGE_OWN_ROLE');

  const targetRef = fs.doc(db, 'users', id);
  const counterRef = fs.doc(db, 'siteSettings', 'superadminCount');
  const auditRef = fs.doc(fs.collection(db, 'auditLog'));
  const mySnap = await fs.getDoc(fs.doc(db, 'users', user.uid));
  const actorRole = String(mySnap.data()?.role ?? 'user');
  const now = fs.serverTimestamp();

  await fs.runTransaction(db, async (tx) => {
    const [targetSnap, counterSnap] = await Promise.all([tx.get(targetRef), tx.get(counterRef)]);
    if (!targetSnap.exists()) throw new Error('NOT_FOUND');

    const prevRole = String(targetSnap.data()?.role ?? 'user') as UserRole;
    const currentCount =
      typeof counterSnap.data()?.count === 'number' ? Number(counterSnap.data()?.count) : 1;

    let nextCount = currentCount;
    if (prevRole === 'superadmin' && role !== 'superadmin') nextCount -= 1;
    if (prevRole !== 'superadmin' && role === 'superadmin') nextCount += 1;
    if (nextCount < 1) throw new Error('LAST_SUPERADMIN');

    tx.update(targetRef, { role, updated_at: now, audit_id: auditRef.id });
    if (nextCount !== currentCount) {
      tx.set(counterRef, { count: nextCount, target_uid: id, updated_at: now }, { merge: true });
    }
    tx.set(
      auditRef,
      makeAuditPayload({
        actorId: user.uid,
        actorRole,
        action: 'user_role_changed',
        entity: 'users',
        entityId: id,
        reason: reason?.trim() || null,
        before: { role: prevRole },
        after: { role },
        createdAt: now,
      })
    );
  });
}

/**
 * Requires recent re-authentication (`auth_time <= 300s`) via `ensureRecentReauth()` (FB3c).
 * VERIFY: wire re-auth password prompt in FB4/FB5 admin UI before invoking.
 */
export async function applySanctionRpc(
  userId: string,
  kind: SanctionKind,
  reason: string,
  expiresAt?: string | null,
  reportId?: string | null
): Promise<string> {
  const trimmed = reason.trim();
  if (trimmed.length < 10) throw new Error('REASON_REQUIRED');

  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const mySnap = await fs.getDoc(fs.doc(db, 'users', user.uid));
  const actorRole = String(mySnap.data()?.role ?? 'user');
  const sRef = fs.doc(fs.collection(db, 'sanctions'));
  const sAuditRef = fs.doc(fs.collection(db, 'auditLog'));
  const uAuditRef = fs.doc(fs.collection(db, 'auditLog'));
  const now = fs.serverTimestamp();
  const expDate = isoToDate(expiresAt);

  const batch = fs.writeBatch(db);
  batch.set(sRef, {
    user_id: userId,
    kind,
    reason: trimmed.slice(0, 500),
    expires_at: expDate,
    lifted_at: null,
    lifted_by: null,
    lift_reason: null,
    appeal_note: null,
    created_by: user.uid,
    created_by_role: actorRole,
    report_id: reportId ?? null,
    created_at: now,
    updated_at: now,
    audit_id: sAuditRef.id,
  });
  batch.set(
    sAuditRef,
    makeAuditPayload({
      actorId: user.uid,
      actorRole,
      action: 'sanction_applied',
      entity: 'sanctions',
      entityId: sRef.id,
      reason: trimmed.slice(0, 500),
      after: { user_id: userId, kind },
      createdAt: now,
    })
  );
  if (kind === 'ban' || kind === 'temp_ban') {
    batch.update(fs.doc(db, 'users', userId), {
      banned: true,
      banned_until: kind === 'temp_ban' ? expDate : null,
      ban_reason: trimmed.slice(0, 500),
      updated_at: now,
      audit_id: uAuditRef.id,
    });
    batch.set(
      uAuditRef,
      makeAuditPayload({
        actorId: user.uid,
        actorRole,
        action: 'user_banned',
        entity: 'users',
        entityId: userId,
        reason: trimmed.slice(0, 500),
        after: { kind },
        createdAt: now,
      })
    );
  }
  await batch.commit();
  return sRef.id;
}

/**
 * Requires recent re-authentication (`auth_time <= 300s`) via `ensureRecentReauth()` (FB3c).
 */
export async function liftSanctionRpc(sanctionId: string, reason: string): Promise<void> {
  const trimmed = reason.trim();
  if (trimmed.length < 10) throw new Error('REASON_REQUIRED');

  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const sRef = fs.doc(db, 'sanctions', sanctionId);
  const sSnap = await fs.getDoc(sRef);
  if (!sSnap.exists()) throw new Error('NOT_FOUND');
  const targetUid = String(sSnap.data()?.user_id ?? '');
  const mySnap = await fs.getDoc(fs.doc(db, 'users', user.uid));
  const actorRole = String(mySnap.data()?.role ?? 'user');
  const now = fs.serverTimestamp();

  const sAuditRef = fs.doc(fs.collection(db, 'auditLog'));
  const uAuditRef = fs.doc(fs.collection(db, 'auditLog'));
  const batch = fs.writeBatch(db);
  batch.update(sRef, {
    lifted_at: now,
    lifted_by: user.uid,
    updated_at: now,
    audit_id: sAuditRef.id,
  });
  batch.set(
    sAuditRef,
    makeAuditPayload({
      actorId: user.uid,
      actorRole,
      action: 'sanction_lifted',
      entity: 'sanctions',
      entityId: sanctionId,
      reason: trimmed.slice(0, 500),
      createdAt: now,
    })
  );
  if (targetUid) {
    batch.update(fs.doc(db, 'users', targetUid), {
      banned: false,
      banned_until: null,
      ban_reason: null,
      updated_at: now,
      audit_id: uAuditRef.id,
    });
    batch.set(
      uAuditRef,
      makeAuditPayload({
        actorId: user.uid,
        actorRole,
        action: 'user_unbanned',
        entity: 'users',
        entityId: targetUid,
        reason: trimmed.slice(0, 500),
        createdAt: now,
      })
    );
  }
  await batch.commit();
}

export async function setUserBanned(
  id: string,
  banned: boolean,
  reason = 'Изменение статуса блокировки администратором'
): Promise<void> {
  if (banned) {
    await applySanctionRpc(id, 'ban', reason);
    return;
  }
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const q = fs.query(
    fs.collection(db, 'sanctions'),
    fs.where('user_id', '==', id),
    fs.where('lifted_at', '==', null),
    fs.limit(10)
  );
  const snap = await fs.getDocs(q);
  for (const d of snap.docs) {
    await liftSanctionRpc(d.id, reason);
  }
}

export async function fetchSecurityOverview(): Promise<SecurityOverview> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const since30d = new Date(Date.now() - 30 * 86_400_000);

  const [countSnap, staffRes, sanctionsRes, emailReqRes, chatReqRes] = await Promise.all([
    fs.getDoc(fs.doc(db, 'siteSettings', 'superadminCount')),
    fs.getCountFromServer(
      fs.query(
        fs.collection(db, 'users'),
        fs.where('role', 'in', ['editor', 'moderator', 'admin', 'superadmin'])
      )
    ),
    fs.getCountFromServer(fs.query(fs.collection(db, 'sanctions'), fs.where('lifted_at', '==', null))),
    fs.getCountFromServer(
      fs.query(
        fs.collection(db, 'readRequests'),
        fs.where('target_type', '==', 'user_email'),
        fs.where('created_at', '>=', since30d)
      )
    ),
    fs.getCountFromServer(
      fs.query(
        fs.collection(db, 'readRequests'),
        fs.where('target_type', '==', 'deal_messages'),
        fs.where('created_at', '>=', since30d)
      )
    ),
  ]);

  return {
    superadmin_count: typeof countSnap.data()?.count === 'number' ? Number(countSnap.data()?.count) : 0,
    staff_count: staffRes.data().count,
    staff_with_mfa_count: 0, // Spark: Identity Platform MFA is not enabled
    require_mfa_staff: false,
    recent_email_reveals_30d: emailReqRes.data().count,
    recent_chat_reads_30d: chatReqRes.data().count,
    active_sanctions: sanctionsRes.data().count,
  };
}

export async function fetchFaqItems(pageSize = 50): Promise<FaqItem[]> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const q = fs.query(
    fs.collection(db, 'faq'),
    fs.orderBy('sort_order', 'asc'),
    fs.limit(clampLimit(pageSize))
  );
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      question_ru: String(data.question_ru ?? ''),
      question_uz: (data.question_uz as string | null) ?? null,
      answer_ru: String(data.answer_ru ?? ''),
      answer_uz: (data.answer_uz as string | null) ?? null,
      sort_order: typeof data.sort_order === 'number' ? data.sort_order : 0,
      published: Boolean(data.published),
      created_at: toIsoString(data.created_at) ?? undefined,
      updated_at: toIsoString(data.updated_at) ?? undefined,
    };
  });
}

export async function upsertFaqItem(
  payload: Omit<FaqItem, 'id' | 'created_at'> & { id?: string }
): Promise<FaqItem> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const now = fs.serverTimestamp();
  const ref = payload.id ? fs.doc(db, 'faq', payload.id) : fs.doc(fs.collection(db, 'faq'));

  if (payload.id) {
    const { id: _id, ...rest } = payload;
    await fs.updateDoc(ref, { ...rest, updated_at: now });
  } else {
    await fs.setDoc(ref, {
      question_ru: payload.question_ru,
      question_uz: payload.question_uz,
      answer_ru: payload.answer_ru,
      answer_uz: payload.answer_uz,
      sort_order: payload.sort_order,
      published: payload.published,
      created_at: now,
      updated_at: now,
    });
  }
  const snap = await fs.getDoc(ref);
  const data = (snap.data() ?? {}) as Record<string, unknown>;
  return {
    id: snap.id,
    question_ru: String(data.question_ru ?? ''),
    question_uz: (data.question_uz as string | null) ?? null,
    answer_ru: String(data.answer_ru ?? ''),
    answer_uz: (data.answer_uz as string | null) ?? null,
    sort_order: typeof data.sort_order === 'number' ? data.sort_order : 0,
    published: Boolean(data.published),
    created_at: toIsoString(data.created_at) ?? undefined,
  };
}

export async function deleteFaqItem(id: string): Promise<void> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  await fs.deleteDoc(fs.doc(db, 'faq', id));
}

export async function fetchSiteSettings(): Promise<SiteSetting[]> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const q = fs.query(fs.collection(db, 'siteSettings'), fs.limit(50));
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      key: d.id,
      value: 'value' in data ? data.value : data,
      updated_by: (data.updated_by as string | null) ?? null,
      updated_at: toIsoString(data.updated_at) ?? undefined,
    };
  });
}

/**
 * Requires recent re-authentication (`auth_time <= 300s`) via `ensureRecentReauth()` (FB3c).
 * VERIFY: wire re-auth password prompt in FB4/FB5 admin UI before invoking.
 */
export async function upsertSiteSetting(key: string, value: unknown): Promise<void> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const settingRef = fs.doc(db, 'siteSettings', key);
  const [mySnap, prevSnap] = await Promise.all([
    fs.getDoc(fs.doc(db, 'users', user.uid)),
    fs.getDoc(settingRef),
  ]);
  const actorRole = String(mySnap.data()?.role ?? 'user');
  const now = fs.serverTimestamp();

  const auditRef = fs.doc(fs.collection(db, 'auditLog'));
  const batch = fs.writeBatch(db);
  batch.set(
    settingRef,
    { value, updated_by: user.uid, updated_at: now, audit_id: auditRef.id },
    { merge: true }
  );
  batch.set(fs.doc(fs.collection(db, 'siteSettingsHistory')), {
    key,
    before_value: prevSnap.exists() ? prevSnap.data()?.value ?? null : null,
    after_value: value,
    updated_by: user.uid,
    created_at: now,
  });
  batch.set(
    auditRef,
    makeAuditPayload({
      actorId: user.uid,
      actorRole,
      action: 'site_setting_updated',
      entity: 'siteSettings',
      entityId: key,
      after: { key },
      createdAt: now,
    })
  );
  await batch.commit();
}

export async function fetchAuditLog(pageSize = 50): Promise<AuditLogEntry[]> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const q = fs.query(
    fs.collection(db, 'auditLog'),
    fs.orderBy('created_at', 'desc'),
    fs.limit(clampLimit(pageSize))
  );
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      actor_id: (data.actor_id as string | null) ?? null,
      actor_role: (data.actor_role as string | null) ?? null,
      action: String(data.action ?? ''),
      entity: String(data.entity ?? ''),
      entity_id: (data.entity_id as string | null) ?? null,
      reason: (data.reason as string | null) ?? null,
      before: (data.before as Record<string, unknown> | null) ?? null,
      after: (data.after as Record<string, unknown> | null) ?? null,
      created_at: toIsoString(data.created_at) ?? '',
    };
  });
}

export async function exportAuditRpc(
  fromIso: string | null,
  toIso: string | null
): Promise<AuditLogEntry[]> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const constraints: unknown[] = [];
  const fromD = isoToDate(fromIso);
  const toD = isoToDate(toIso);
  if (fromD) constraints.push(fs.where('created_at', '>=', fromD));
  if (toD) constraints.push(fs.where('created_at', '<=', toD));
  constraints.push(fs.orderBy('created_at', 'desc'));
  constraints.push(fs.limit(200));

  const snap = await fs.getDocs(
    fs.query(
      fs.collection(db, 'auditLog'),
      ...(constraints as Parameters<typeof fs.query>[1][])
    )
  );

  const mySnap = await fs.getDoc(fs.doc(db, 'users', user.uid));
  const actorRole = String(mySnap.data()?.role ?? 'user');
  await fs.setDoc(
    fs.doc(fs.collection(db, 'auditLog')),
    makeAuditPayload({
      actorId: user.uid,
      actorRole,
      action: 'audit_exported',
      entity: 'auditLog',
      after: { count: snap.docs.length, fromIso, toIso },
      createdAt: fs.serverTimestamp(),
    })
  );

  return snap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      actor_id: (data.actor_id as string | null) ?? null,
      actor_role: (data.actor_role as string | null) ?? null,
      action: String(data.action ?? ''),
      entity: String(data.entity ?? ''),
      entity_id: (data.entity_id as string | null) ?? null,
      reason: (data.reason as string | null) ?? null,
      before: (data.before as Record<string, unknown> | null) ?? null,
      after: (data.after as Record<string, unknown> | null) ?? null,
      created_at: toIsoString(data.created_at) ?? '',
    };
  });
}

export async function fetchCatalog(kind: 'categories' | 'tags' | 'cities') {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const snap = await fs.getDoc(fs.doc(db, 'catalog', kind));
  if (!snap.exists()) return [];
  const items = snap.data()?.items;
  return Array.isArray(items) ? items : [];
}

export async function saveCatalog(
  kind: 'categories' | 'tags' | 'cities',
  items: Array<{ slug: string; name_ru: string; name_uz?: string | null }>
): Promise<void> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  await fs.setDoc(fs.doc(db, 'catalog', kind), {
    items,
    updated_by: user.uid,
    updated_at: fs.serverTimestamp(),
  });
}
