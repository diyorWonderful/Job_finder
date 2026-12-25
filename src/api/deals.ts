import {
  getFirebaseFirestoreModule,
  requireFirebaseAuth,
  requireFirebaseDb,
} from '../lib/firebase';
import { isoToDate, toIsoString } from '../lib/firestoreTimestamp';
import type {
  DealDeadlineEvent,
  DealMessage,
  DealStatus,
  DealWithDetails,
} from '../types/db';
import {
  buildReadRequestDocId,
  clampLimit,
  containsBlockedContact,
  makeAuditPayload,
} from './_firestoreHelpers';

function mapDeal(id: string, data: Record<string, unknown>): DealWithDetails {
  const vacancyId = (data.vacancy_id as string | null) ?? null;
  const applicantId = (data.applicant_id as string | null) ?? null;
  return {
    id,
    application_id: String(data.application_id ?? ''),
    status: (data.status as DealStatus) ?? 'negotiating',
    deadline_at: toIsoString(data.deadline_at),
    deadline_proposed_by: (data.deadline_proposed_by as string | null) ?? null,
    deadline_confirmed: Boolean(data.deadline_confirmed),
    participant_uids: Array.isArray(data.participant_uids)
      ? data.participant_uids.map(String)
      : [],
    vacancy_id: vacancyId,
    vacancy_slug: (data.vacancy_slug as string | null) ?? null,
    vacancy_title_ru: (data.vacancy_title_ru as string | null) ?? null,
    vacancy_title_uz: (data.vacancy_title_uz as string | null) ?? null,
    owner_id: (data.owner_id as string | null) ?? null,
    company_id: (data.company_id as string | null) ?? null,
    applicant_id: applicantId,
    applicant_name: (data.applicant_name as string | null) ?? null,
    last_moderated_at: toIsoString(data.last_moderated_at),
    created_at: toIsoString(data.created_at) ?? undefined,
    updated_at: toIsoString(data.updated_at) ?? undefined,
    application: {
      id: String(data.application_id ?? ''),
      vacancy_id: vacancyId ?? '',
      applicant_id: applicantId ?? '',
      message: '',
      status: 'accepted',
      vacancy: vacancyId
        ? {
            id: vacancyId,
            slug: String(data.vacancy_slug ?? ''),
            title_ru: String(data.vacancy_title_ru ?? ''),
            title_uz: (data.vacancy_title_uz as string | null) ?? null,
            owner_id: (data.owner_id as string | null) ?? null,
            company_id: (data.company_id as string | null) ?? null,
          }
        : null,
      applicant: applicantId
        ? {
            id: applicantId,
            display_name: (data.applicant_name as string | null) ?? null,
          }
        : null,
    },
  };
}

function mapMessage(dealId: string, id: string, data: Record<string, unknown>): DealMessage {
  return {
    id,
    deal_id: dealId,
    sender_id: String(data.sender_id ?? ''),
    body: String(data.body ?? ''),
    created_at: toIsoString(data.created_at) ?? new Date().toISOString(),
  };
}

export async function fetchMyDeals(pageSize = 30): Promise<DealWithDetails[]> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  if (!auth.currentUser) return [];

  const q = fs.query(
    fs.collection(db, 'deals'),
    fs.where('participant_uids', 'array-contains', auth.currentUser.uid),
    fs.orderBy('updated_at', 'desc'),
    fs.limit(clampLimit(pageSize))
  );
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => mapDeal(d.id, d.data() as Record<string, unknown>));
}

export async function fetchDealById(id: string): Promise<DealWithDetails | null> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const snap = await fs.getDoc(fs.doc(db, 'deals', id));
  if (!snap.exists()) return null;
  return mapDeal(snap.id, snap.data() as Record<string, unknown>);
}

export async function fetchDealMessages(dealId: string, pageSize = 50): Promise<DealMessage[]> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const q = fs.query(
    fs.collection(db, 'deals', dealId, 'messages'),
    fs.orderBy('created_at', 'asc'),
    fs.limit(clampLimit(pageSize))
  );
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => mapMessage(dealId, d.id, d.data() as Record<string, unknown>));
}

export async function sendDealMessage(dealId: string, body: string): Promise<DealMessage> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const trimmed = body.trim().slice(0, 2000);
  if (!trimmed) throw new Error('INVALID_DETAILS');
  if (containsBlockedContact(trimmed)) {
    throw new Error('CONTACT_INFO_BLOCKED');
  }

  const msgRef = fs.doc(fs.collection(db, 'deals', dealId, 'messages'));
  const now = fs.serverTimestamp();
  const batch = fs.writeBatch(db);
  batch.set(msgRef, {
    deal_id: dealId,
    sender_id: user.uid,
    body: trimmed,
    created_at: now,
  });
  batch.set(fs.doc(db, 'rateLimits', user.uid), { last_message_at: now }, { merge: true });
  await batch.commit();

  return {
    id: msgRef.id,
    deal_id: dealId,
    sender_id: user.uid,
    body: trimmed,
    created_at: new Date().toISOString(),
  };
}

export async function fetchDealDeadlineEvents(
  dealId: string,
  pageSize = 30
): Promise<DealDeadlineEvent[]> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const q = fs.query(
    fs.collection(db, 'deals', dealId, 'deadlineEvents'),
    fs.orderBy('created_at', 'desc'),
    fs.limit(clampLimit(pageSize))
  );
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      deal_id: dealId,
      actor_id: (data.actor_id as string | null) ?? null,
      event_type: String(data.event_type ?? ''),
      deadline_at: toIsoString(data.deadline_at),
      created_at: toIsoString(data.created_at) ?? '',
    };
  });
}

export async function createDealRpc(applicationId: string): Promise<string | null> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const appSnap = await fs.getDoc(fs.doc(db, 'applications', applicationId));
  if (!appSnap.exists()) throw new Error('NOT_FOUND');
  const app = appSnap.data() as Record<string, unknown>;

  const applicantId = String(app.applicant_id ?? '');
  const ownerId = String(app.owner_id ?? user.uid);
  const participants = [applicantId, ownerId];
  // One deal per accepted application: dealId == applicationId
  const dealRef = fs.doc(db, 'deals', applicationId);
  const eventRef = fs.doc(fs.collection(db, 'deals', dealRef.id, 'deadlineEvents'));
  const now = fs.serverTimestamp();

  const batch = fs.writeBatch(db);
  batch.set(dealRef, {
    application_id: applicationId,
    status: 'negotiating',
    deadline_at: null,
    deadline_proposed_by: null,
    deadline_confirmed: false,
    participant_uids: participants,
    vacancy_id: (app.vacancy_id as string | null) ?? null,
    owner_id: ownerId,
    applicant_id: applicantId,
    created_at: now,
    updated_at: now,
  });
  batch.set(eventRef, {
    deal_id: dealRef.id,
    actor_id: user.uid,
    event_type: 'deal_created',
    deadline_at: null,
    created_at: now,
  });
  batch.set(fs.doc(db, 'rateLimits', user.uid), { last_deal_at: now }, { merge: true });
  await batch.commit();
  return dealRef.id;
}

export async function proposeDeadlineRpc(dealId: string, isoDeadline: string): Promise<void> {
  const targetDate = isoToDate(isoDeadline);
  if (!targetDate || targetDate.getTime() <= Date.now()) {
    throw new Error('DEADLINE_IN_PAST');
  }
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const now = fs.serverTimestamp();
  const batch = fs.writeBatch(db);
  batch.update(fs.doc(db, 'deals', dealId), {
    deadline_at: targetDate,
    deadline_proposed_by: user.uid,
    deadline_confirmed: false,
    updated_at: now,
  });
  batch.set(fs.doc(fs.collection(db, 'deals', dealId, 'deadlineEvents')), {
    deal_id: dealId,
    actor_id: user.uid,
    event_type: 'deadline_proposed',
    deadline_at: targetDate,
    created_at: now,
  });
  await batch.commit();
}

export async function confirmDeadlineRpc(dealId: string): Promise<void> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const snap = await fs.getDoc(fs.doc(db, 'deals', dealId));
  if (!snap.exists()) throw new Error('NOT_FOUND');
  const data = snap.data() as Record<string, unknown>;
  if (!data.deadline_at || data.deadline_confirmed) {
    throw new Error('NOTHING_TO_CONFIRM');
  }
  if (String(data.deadline_proposed_by ?? '') === user.uid) {
    throw new Error('FORBIDDEN');
  }

  const now = fs.serverTimestamp();
  const batch = fs.writeBatch(db);
  batch.update(fs.doc(db, 'deals', dealId), {
    deadline_confirmed: true,
    updated_at: now,
  });
  batch.set(fs.doc(fs.collection(db, 'deals', dealId, 'deadlineEvents')), {
    deal_id: dealId,
    actor_id: user.uid,
    event_type: 'deadline_confirmed',
    deadline_at: data.deadline_at,
    created_at: now,
  });
  await batch.commit();
}

export async function setDealStatusRpc(dealId: string, status: DealStatus): Promise<void> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const now = fs.serverTimestamp();
  const batch = fs.writeBatch(db);
  batch.update(fs.doc(db, 'deals', dealId), {
    status,
    updated_at: now,
  });
  batch.set(fs.doc(fs.collection(db, 'deals', dealId, 'deadlineEvents')), {
    deal_id: dealId,
    actor_id: user.uid,
    event_type: `status_${status}`,
    deadline_at: null,
    created_at: now,
  });
  await batch.commit();
}

/**
 * Firestore real-time listener with visibility pause & fallback signal.
 */
export function subscribeDealMessages(
  dealId: string,
  onInsert: (msg: DealMessage) => void,
  onStatus?: (status: 'subscribed' | 'fallback') => void
): () => void {
  let cancelled = false;
  let unsubscribeSnap: (() => void) | null = null;
  const seenIds = new Set<string>();

  const attach = async () => {
    try {
      const db = await requireFirebaseDb();
      const fs = await getFirebaseFirestoreModule();
      if (cancelled || document.hidden) return;

      const q = fs.query(
        fs.collection(db, 'deals', dealId, 'messages'),
        fs.orderBy('created_at', 'desc'),
        fs.limit(20)
      );
      unsubscribeSnap = fs.onSnapshot(
        q,
        (snapshot) => {
          onStatus?.('subscribed');
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added' && !seenIds.has(change.doc.id)) {
              seenIds.add(change.doc.id);
              onInsert(
                mapMessage(dealId, change.doc.id, change.doc.data() as Record<string, unknown>)
              );
            }
          });
        },
        () => {
          onStatus?.('fallback');
        }
      );
    } catch {
      onStatus?.('fallback');
    }
  };

  const onVisibility = () => {
    if (document.hidden) {
      unsubscribeSnap?.();
      unsubscribeSnap = null;
    } else {
      void attach();
    }
  };

  document.addEventListener('visibilitychange', onVisibility);
  void attach();

  return () => {
    cancelled = true;
    document.removeEventListener('visibilitychange', onVisibility);
    unsubscribeSnap?.();
  };
}

export async function fetchAllDealsAdmin(pageSize = 50): Promise<DealWithDetails[]> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const q = fs.query(
    fs.collection(db, 'deals'),
    fs.orderBy('updated_at', 'desc'),
    fs.limit(clampLimit(pageSize))
  );
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => mapDeal(d.id, d.data() as Record<string, unknown>));
}

/**
 * Spark audited read:
 * 1) Creates immutable readRequests/{staffUid}_deal_messages_{dealId}_{bucket} + auditLog in a batch.
 *    NOTE (FB3c): Moderators MUST pass an open/in_review `reportId` targeting this deal or its message.
 *    Admins/superadmins may omit `reportId`. Client must hold recent auth_time (<= 300s).
 * 2) Reads messages; firestore.rules verifies the fresh readRequest exists.
 */
export async function adminReadDealMessagesRpc(
  dealId: string,
  reason: string,
  reportId?: string | null
): Promise<DealMessage[]> {
  const trimmed = reason.trim();
  if (trimmed.length < 10) {
    throw new Error('REASON_REQUIRED');
  }
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const mySnap = await fs.getDoc(fs.doc(db, 'users', user.uid));
  const actorRole = String(mySnap.data()?.role ?? 'user');
  const reqId = buildReadRequestDocId(user.uid, 'deal_messages', dealId);
  const auditRef = fs.doc(fs.collection(db, 'auditLog'));
  const now = fs.serverTimestamp();

  const reqPayload: Record<string, unknown> = {
    staff_uid: user.uid,
    target_type: 'deal_messages',
    target_id: dealId,
    reason: trimmed.slice(0, 500),
    created_at: now,
    audit_id: auditRef.id,
  };
  if (reportId) {
    reqPayload.report_id = reportId;
  }

  const batch = fs.writeBatch(db);
  batch.set(fs.doc(db, 'readRequests', reqId), reqPayload);
  batch.set(
    auditRef,
    makeAuditPayload({
      actorId: user.uid,
      actorRole,
      action: 'deal_messages_read_requested',
      entity: 'readRequests',
      entityId: reqId,
      reason: trimmed.slice(0, 500),
      createdAt: now,
    })
  );
  await batch.commit();

  return fetchDealMessages(dealId, 50);
}
