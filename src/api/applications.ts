import {
  getFirebaseFirestoreModule,
  requireFirebaseAuth,
  requireFirebaseDb,
} from '../lib/firebase';
import { toIsoString } from '../lib/firestoreTimestamp';
import type { Application, ApplicationStatus, ApplicationWithDetails } from '../types/db';
import { clampLimit, makeAuditPayload } from './_firestoreHelpers';

function mapApplication(id: string, data: Record<string, unknown>): Application {
  return {
    id,
    vacancy_id: String(data.vacancy_id ?? ''),
    applicant_id: String(data.applicant_id ?? ''),
    message: String(data.message ?? ''),
    status: (data.status as ApplicationStatus) ?? 'new',
    owner_id: (data.owner_id as string | null) ?? null,
    vacancy_slug: (data.vacancy_slug as string | null) ?? null,
    vacancy_title_ru: (data.vacancy_title_ru as string | null) ?? null,
    vacancy_title_uz: (data.vacancy_title_uz as string | null) ?? null,
    company_id: (data.company_id as string | null) ?? null,
    applicant_name: (data.applicant_name as string | null) ?? null,
    created_at: toIsoString(data.created_at) ?? undefined,
    updated_at: toIsoString(data.updated_at) ?? undefined,
  };
}

function mapApplicationWithDetails(
  id: string,
  data: Record<string, unknown>
): ApplicationWithDetails {
  const base = mapApplication(id, data);
  return {
    ...base,
    vacancy: base.vacancy_id
      ? {
          id: base.vacancy_id,
          slug: base.vacancy_slug ?? '',
          title_ru: base.vacancy_title_ru ?? '',
          title_uz: base.vacancy_title_uz ?? null,
          company_id: base.company_id ?? null,
        }
      : null,
    applicant: base.applicant_id
      ? {
          id: base.applicant_id,
          display_name: base.applicant_name ?? null,
          role: 'user',
          banned: false,
        }
      : null,
  };
}

export async function submitApplication(vacancyId: string, message: string): Promise<Application> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  // Composite doc ID enforces "one application per vacancy per user" without SQL unique index
  const appId = `${user.uid}_${vacancyId}`;
  const appRef = fs.doc(db, 'applications', appId);
  const existing = await fs.getDoc(appRef);
  if (existing.exists()) {
    throw new Error('ALREADY_APPLIED');
  }

  const [vSnap, uSnap] = await Promise.all([
    fs.getDoc(fs.doc(db, 'vacancies', vacancyId)),
    fs.getDoc(fs.doc(db, 'users', user.uid)),
  ]);
  if (!vSnap.exists()) throw new Error('NOT_FOUND');

  const vData = vSnap.data() as Record<string, unknown>;
  const now = fs.serverTimestamp();
  const payload = {
    vacancy_id: vacancyId,
    applicant_id: user.uid,
    owner_id: (vData.owner_id as string | null) ?? null,
    vacancy_slug: String(vData.slug ?? ''),
    vacancy_title_ru: String(vData.title_ru ?? ''),
    vacancy_title_uz: (vData.title_uz as string | null) ?? null,
    company_id: (vData.company_id as string | null) ?? null,
    applicant_name: (uSnap.data()?.display_name as string | null) ?? null,
    message: message.trim().slice(0, 2000),
    status: 'new' as ApplicationStatus,
    created_at: now,
    updated_at: now,
  };

  const batch = fs.writeBatch(db);
  batch.set(appRef, payload);
  batch.set(fs.doc(db, 'rateLimits', user.uid), { last_application_at: now }, { merge: true });
  await batch.commit();

  const saved = await fs.getDoc(appRef);
  return mapApplication(saved.id, (saved.data() ?? {}) as Record<string, unknown>);
}

export async function fetchMyApplicationForVacancy(
  vacancyId: string
): Promise<Application | null> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  if (!auth.currentUser) return null;

  const snap = await fs.getDoc(fs.doc(db, 'applications', `${auth.currentUser.uid}_${vacancyId}`));
  if (!snap.exists()) return null;
  return mapApplication(snap.id, snap.data() as Record<string, unknown>);
}

export async function fetchMyApplications(pageSize = 30): Promise<ApplicationWithDetails[]> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  if (!auth.currentUser) return [];

  const q = fs.query(
    fs.collection(db, 'applications'),
    fs.where('applicant_id', '==', auth.currentUser.uid),
    fs.orderBy('created_at', 'desc'),
    fs.limit(clampLimit(pageSize))
  );
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) =>
    mapApplicationWithDetails(d.id, d.data() as Record<string, unknown>)
  );
}

export async function fetchAllApplicationsAdmin(pageSize = 50): Promise<ApplicationWithDetails[]> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const q = fs.query(
    fs.collection(db, 'applications'),
    fs.orderBy('created_at', 'desc'),
    fs.limit(clampLimit(pageSize))
  );
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) =>
    mapApplicationWithDetails(d.id, d.data() as Record<string, unknown>)
  );
}

export async function updateApplicationStatus(
  id: string,
  status: ApplicationStatus
): Promise<void> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const now = fs.serverTimestamp();
  const mySnap = await fs.getDoc(fs.doc(db, 'users', user.uid));
  const actorRole = String(mySnap.data()?.role ?? 'user');

  const batch = fs.writeBatch(db);
  batch.update(fs.doc(db, 'applications', id), { status, updated_at: now });
  if (status !== 'withdrawn') {
    batch.set(
      fs.doc(fs.collection(db, 'auditLog')),
      makeAuditPayload({
        actorId: user.uid,
        actorRole,
        action: 'application_status_updated',
        entity: 'applications',
        entityId: id,
        after: { status },
        createdAt: now,
      })
    );
  }
  await batch.commit();
}
