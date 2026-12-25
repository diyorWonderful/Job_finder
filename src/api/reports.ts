import {
  getFirebaseFirestoreModule,
  requireFirebaseAuth,
  requireFirebaseDb,
} from '../lib/firebase';
import { toIsoString } from '../lib/firestoreTimestamp';
import type { Report, ReportReason, ReportStatus, ReportTargetType } from '../types/db';
import { clampLimit, makeAuditPayload } from './_firestoreHelpers';

function mapReport(id: string, data: Record<string, unknown>): Report {
  return {
    id,
    reporter_id: (data.reporter_id as string | null) ?? null,
    target_type: (data.target_type as ReportTargetType) ?? 'vacancy',
    target_id: String(data.target_id ?? ''),
    reason: (data.reason as ReportReason) ?? 'other',
    details: (data.details as string | null) ?? null,
    status: (data.status as ReportStatus) ?? 'open',
    severity: (data.severity as Report['severity']) ?? 'normal',
    resolution: (data.resolution as string | null) ?? null,
    resolved_by: (data.resolved_by as string | null) ?? null,
    resolved_at: toIsoString(data.resolved_at),
    created_at: toIsoString(data.created_at) ?? undefined,
    updated_at: toIsoString(data.updated_at) ?? undefined,
  };
}

export async function submitReport(payload: {
  target_type: ReportTargetType;
  target_id: string;
  reason: ReportReason;
  details: string;
}): Promise<Report> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const reportRef = fs.doc(fs.collection(db, 'reports'));
  const now = fs.serverTimestamp();
  const record = {
    reporter_id: user.uid,
    target_type: payload.target_type,
    target_id: payload.target_id,
    reason: payload.reason,
    details: payload.details.trim().slice(0, 500) || null,
    status: 'open' as ReportStatus,
    severity: 'normal',
    resolution: null,
    resolved_by: null,
    resolved_at: null,
    created_at: now,
    updated_at: now,
  };

  const batch = fs.writeBatch(db);
  batch.set(reportRef, record);
  batch.set(fs.doc(db, 'rateLimits', user.uid), { last_report_at: now }, { merge: true });
  await batch.commit();

  return mapReport(reportRef.id, { ...record, created_at: new Date(), updated_at: new Date() });
}

export async function fetchAllReportsAdmin(pageSize = 50): Promise<Report[]> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const q = fs.query(
    fs.collection(db, 'reports'),
    fs.orderBy('created_at', 'desc'),
    fs.limit(clampLimit(pageSize))
  );
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => mapReport(d.id, d.data() as Record<string, unknown>));
}

export async function updateReportStatus(
  id: string,
  status: ReportStatus,
  resolution?: string
): Promise<void> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const mySnap = await fs.getDoc(fs.doc(db, 'users', user.uid));
  const actorRole = String(mySnap.data()?.role ?? 'user');
  const now = fs.serverTimestamp();
  const isFinal = status === 'resolved' || status === 'dismissed';

  const batch = fs.writeBatch(db);
  batch.update(fs.doc(db, 'reports', id), {
    status,
    resolution: resolution?.trim().slice(0, 500) ?? null,
    resolved_by: isFinal ? user.uid : null,
    resolved_at: isFinal ? now : null,
    updated_at: now,
  });
  batch.set(
    fs.doc(fs.collection(db, 'auditLog')),
    makeAuditPayload({
      actorId: user.uid,
      actorRole,
      action: 'report_status_updated',
      entity: 'reports',
      entityId: id,
      reason: resolution?.trim() || null,
      after: { status },
      createdAt: now,
    })
  );
  await batch.commit();
}
