import { TEEN_STAGE_ENABLED } from '../config/site';
import {
  getFirebaseAuth,
  getFirebaseFirestoreModule,
  requireFirebaseAuth,
  requireFirebaseDb,
} from '../lib/firebase';
import { isoToDate, toIsoString } from '../lib/firestoreTimestamp';
import { buildQuerySearchTokens, buildVacancySearchTokens } from '../lib/searchTokens';
import type { Company, VacancyInput, VacancyStatus, VacancyWithCompany } from '../types/db';
import { clampLimit, makeAuditPayload } from './_firestoreHelpers';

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

function mapVacancy(
  id: string,
  data: Record<string, unknown>,
  company: Company | null = null
): VacancyWithCompany {
  return {
    id,
    slug: String(data.slug ?? ''),
    company_id: (data.company_id as string | null) ?? null,
    owner_id: (data.owner_id as string | null) ?? null,
    title_ru: String(data.title_ru ?? ''),
    title_uz: (data.title_uz as string | null) ?? null,
    summary_ru: (data.summary_ru as string | null) ?? null,
    summary_uz: (data.summary_uz as string | null) ?? null,
    description_ru: String(data.description_ru ?? ''),
    description_uz: (data.description_uz as string | null) ?? null,
    requirements_ru: (data.requirements_ru as string | null) ?? null,
    requirements_uz: (data.requirements_uz as string | null) ?? null,
    conditions_ru: (data.conditions_ru as string | null) ?? null,
    conditions_uz: (data.conditions_uz as string | null) ?? null,
    work_format: (data.work_format as VacancyWithCompany['work_format']) ?? 'remote',
    employment_type: (data.employment_type as VacancyWithCompany['employment_type']) ?? 'project',
    city: (data.city as string | null) ?? null,
    salary_min: typeof data.salary_min === 'number' ? data.salary_min : null,
    salary_max: typeof data.salary_max === 'number' ? data.salary_max : null,
    salary_currency: (data.salary_currency as string | null) ?? null,
    salary_visible: Boolean(data.salary_visible),
    category: (data.category as string | null) ?? null,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    search_tokens: Array.isArray(data.search_tokens) ? data.search_tokens.map(String) : undefined,
    min_age: typeof data.min_age === 'number' ? data.min_age : 18,
    status: (data.status as VacancyStatus) ?? 'draft',
    is_demo: Boolean(data.is_demo),
    published_at: toIsoString(data.published_at),
    scheduled_at: toIsoString(data.scheduled_at),
    valid_through: toIsoString(data.valid_through),
    deleted_at: toIsoString(data.deleted_at),
    created_at: toIsoString(data.created_at) ?? undefined,
    updated_at: toIsoString(data.updated_at) ?? undefined,
    company,
  };
}

async function hydrateCompanies(
  items: Array<{ id: string; data: Record<string, unknown> }>
): Promise<VacancyWithCompany[]> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const ids = Array.from(
    new Set(
      items
        .map((x) => (typeof x.data.company_id === 'string' ? x.data.company_id : ''))
        .filter(Boolean)
    )
  ).slice(0, 30);

  const map = new Map<string, Company>();
  await Promise.all(
    ids.map(async (cid) => {
      const snap = await fs.getDoc(fs.doc(db, 'companies', cid));
      if (snap.exists()) {
        map.set(cid, mapCompany(snap.id, snap.data() as Record<string, unknown>));
      }
    })
  );

  return items.map(({ id, data }) => {
    const cid = typeof data.company_id === 'string' ? data.company_id : '';
    return mapVacancy(id, data, cid ? map.get(cid) ?? null : null);
  });
}

function buildTokensForInput(payload: Partial<VacancyInput>): string[] {
  return buildVacancySearchTokens([
    payload.title_ru,
    payload.title_uz,
    payload.summary_ru,
    payload.summary_uz,
    payload.city,
    payload.category,
    payload.tags,
  ]);
}

export async function fetchPublicVacancies(params?: {
  limit?: number;
  offset?: number;
  searchQuery?: string;
  cursorPublishedAt?: string | null;
}): Promise<{ items: VacancyWithCompany[]; total: number | null; nextCursor?: string | null }> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const pageSize = clampLimit(params?.limit ?? 12, 12);

  // IMPORTANT: Rules do NOT filter queries. Public query MUST repeat rule predicates.
  const constraints: unknown[] = [
    fs.where('status', '==', 'published'),
    fs.where('deleted_at', '==', null),
  ];

  if (!TEEN_STAGE_ENABLED) {
    constraints.push(fs.where('min_age', '>=', 18));
  }

  const tokens = params?.searchQuery ? buildQuerySearchTokens(params.searchQuery) : [];
  if (tokens.length > 0) {
    constraints.push(fs.where('search_tokens', 'array-contains-any', tokens));
  }

  constraints.push(fs.orderBy('published_at', 'desc'));
  if (params?.cursorPublishedAt) {
    const d = isoToDate(params.cursorPublishedAt);
    if (d) constraints.push(fs.startAfter(d));
  }
  constraints.push(fs.limit(pageSize));

  const q = fs.query(
    fs.collection(db, 'vacancies'),
    ...(constraints as Parameters<typeof fs.query>[1][])
  );
  const snap = await fs.getDocs(q);
  const raw = snap.docs.map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }));
  const items = await hydrateCompanies(raw);
  const last = items[items.length - 1];

  return {
    items,
    total: null,
    nextCursor: snap.docs.length === pageSize ? last?.published_at ?? null : null,
  };
}

export async function fetchVacancyBySlug(slug: string): Promise<VacancyWithCompany | null> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const slugSnap = await fs.getDoc(fs.doc(db, 'slugs', slug));
  if (!slugSnap.exists()) return null;

  const vacancyId = String(slugSnap.data()?.vacancy_id ?? '');
  if (!vacancyId) return null;

  const vSnap = await fs.getDoc(fs.doc(db, 'vacancies', vacancyId));
  if (!vSnap.exists()) return null;
  const [hydrated] = await hydrateCompanies([
    { id: vSnap.id, data: vSnap.data() as Record<string, unknown> },
  ]);
  return hydrated ?? null;
}

export async function fetchSimilarVacancies(params: {
  excludeId: string;
  category?: string | null;
  workFormat?: string;
  limit?: number;
}): Promise<VacancyWithCompany[]> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const lim = clampLimit((params.limit ?? 3) + 1, 4);

  const constraints: unknown[] = [
    fs.where('status', '==', 'published'),
    fs.where('deleted_at', '==', null),
  ];
  if (!TEEN_STAGE_ENABLED) {
    constraints.push(fs.where('min_age', '>=', 18));
  }
  if (params.category) {
    constraints.push(fs.where('category', '==', params.category));
  } else if (params.workFormat) {
    constraints.push(fs.where('work_format', '==', params.workFormat));
  }
  constraints.push(fs.orderBy('published_at', 'desc'));
  constraints.push(fs.limit(lim));

  try {
    const q = fs.query(
      fs.collection(db, 'vacancies'),
      ...(constraints as Parameters<typeof fs.query>[1][])
    );
    const snap = await fs.getDocs(q);
    const raw = snap.docs
      .filter((d) => d.id !== params.excludeId)
      .slice(0, params.limit ?? 3)
      .map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }));
    return hydrateCompanies(raw);
  } catch {
    return [];
  }
}

export async function fetchAllVacanciesAdmin(pageSize = 30): Promise<VacancyWithCompany[]> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const q = fs.query(
    fs.collection(db, 'vacancies'),
    fs.orderBy('updated_at', 'desc'),
    fs.limit(clampLimit(pageSize))
  );
  const snap = await fs.getDocs(q);
  return hydrateCompanies(
    snap.docs.map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }))
  );
}

export async function checkSlugUnique(slug: string, excludeId?: string): Promise<boolean> {
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const snap = await fs.getDoc(fs.doc(db, 'slugs', slug));
  if (!snap.exists()) return true;
  if (excludeId && String(snap.data()?.vacancy_id ?? '') === excludeId) return true;
  return false;
}

export async function createVacancy(payload: VacancyInput): Promise<VacancyWithCompany> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const vRef = fs.doc(fs.collection(db, 'vacancies'));
  const slugRef = fs.doc(db, 'slugs', payload.slug);
  const revRef = fs.doc(fs.collection(db, 'vacancies', vRef.id, 'revisions'));
  const auditRef = fs.doc(fs.collection(db, 'auditLog'));
  const userSnap = await fs.getDoc(fs.doc(db, 'users', user.uid));
  const actorRole = String(userSnap.data()?.role ?? 'user');

  const now = fs.serverTimestamp();
  const record: Record<string, unknown> = {
    ...payload,
    owner_id: payload.owner_id ?? user.uid,
    search_tokens: buildTokensForInput(payload),
    published_at:
      payload.status === 'published'
        ? isoToDate(payload.published_at) ?? now
        : isoToDate(payload.published_at),
    scheduled_at: isoToDate(payload.scheduled_at),
    valid_through: isoToDate(payload.valid_through),
    deleted_at: null,
    created_at: now,
    updated_at: now,
  };

  await fs.runTransaction(db, async (tx) => {
    const existingSlug = await tx.get(slugRef);
    if (existingSlug.exists()) {
      throw new Error('UNIQUE_VIOLATION');
    }
    tx.set(slugRef, { vacancy_id: vRef.id, created_at: now });
    tx.set(vRef, record);
    tx.set(revRef, {
      vacancy_id: vRef.id,
      version: 1,
      snapshot: { ...payload, search_tokens: record.search_tokens },
      changed_by: user.uid,
      created_at: now,
    });
    tx.set(
      auditRef,
      makeAuditPayload({
        actorId: user.uid,
        actorRole,
        action: 'vacancy_created',
        entity: 'vacancies',
        entityId: vRef.id,
        after: { slug: payload.slug, status: payload.status },
        createdAt: now,
      })
    );
  });

  const saved = await fs.getDoc(vRef);
  const [hydrated] = await hydrateCompanies([
    { id: saved.id, data: (saved.data() ?? {}) as Record<string, unknown> },
  ]);
  return hydrated;
}

export async function updateVacancy(
  id: string,
  payload: Partial<VacancyInput>
): Promise<VacancyWithCompany> {
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const vRef = fs.doc(db, 'vacancies', id);
  const revRef = fs.doc(fs.collection(db, 'vacancies', id, 'revisions'));
  const auditRef = fs.doc(fs.collection(db, 'auditLog'));
  const userSnap = await fs.getDoc(fs.doc(db, 'users', user.uid));
  const actorRole = String(userSnap.data()?.role ?? 'user');
  const now = fs.serverTimestamp();

  await fs.runTransaction(db, async (tx) => {
    const curSnap = await tx.get(vRef);
    if (!curSnap.exists()) throw new Error('NOT_FOUND');
    const curData = curSnap.data() as Record<string, unknown>;

    const merged = {
      title_ru: payload.title_ru ?? (curData.title_ru as string),
      title_uz: payload.title_uz ?? (curData.title_uz as string | null),
      summary_ru: payload.summary_ru ?? (curData.summary_ru as string | null),
      summary_uz: payload.summary_uz ?? (curData.summary_uz as string | null),
      city: payload.city ?? (curData.city as string | null),
      category: payload.category ?? (curData.category as string | null),
      tags: payload.tags ?? (Array.isArray(curData.tags) ? curData.tags.map(String) : []),
    };

    const patch: Record<string, unknown> = {
      ...payload,
      search_tokens: buildTokensForInput(merged),
      updated_at: now,
    };
    if (payload.published_at !== undefined) {
      patch.published_at = isoToDate(payload.published_at);
    } else if (payload.status === 'published' && !curData.published_at) {
      patch.published_at = now;
    }
    if (payload.scheduled_at !== undefined) patch.scheduled_at = isoToDate(payload.scheduled_at);
    if (payload.valid_through !== undefined) patch.valid_through = isoToDate(payload.valid_through);
    if (payload.deleted_at !== undefined) patch.deleted_at = isoToDate(payload.deleted_at);

    const oldSlug = String(curData.slug ?? '');
    if (payload.slug && payload.slug !== oldSlug) {
      const nextSlugRef = fs.doc(db, 'slugs', payload.slug);
      const nextSlugSnap = await tx.get(nextSlugRef);
      if (nextSlugSnap.exists()) throw new Error('UNIQUE_VIOLATION');
      tx.set(nextSlugRef, { vacancy_id: id, created_at: now });
      if (oldSlug) tx.delete(fs.doc(db, 'slugs', oldSlug));
    }

    tx.update(vRef, patch);
    tx.set(revRef, {
      vacancy_id: id,
      version: Date.now(),
      snapshot: { ...curData, ...patch, updated_at: null, published_at: null },
      changed_by: user.uid,
      created_at: now,
    });
    tx.set(
      auditRef,
      makeAuditPayload({
        actorId: user.uid,
        actorRole,
        action: 'vacancy_updated',
        entity: 'vacancies',
        entityId: id,
        after: { status: payload.status ?? curData.status },
        createdAt: now,
      })
    );
  });

  const saved = await fs.getDoc(vRef);
  const [hydrated] = await hydrateCompanies([
    { id: saved.id, data: (saved.data() ?? {}) as Record<string, unknown> },
  ]);
  return hydrated;
}

export async function bulkUpdateVacancyStatus(
  ids: string[],
  status: VacancyStatus
): Promise<void> {
  if (ids.length === 0) return;
  const auth = await requireFirebaseAuth();
  const db = await requireFirebaseDb();
  const fs = await getFirebaseFirestoreModule();
  const user = auth.currentUser;
  if (!user) throw new Error('UNAUTHENTICATED');

  const mySnap = await fs.getDoc(fs.doc(db, 'users', user.uid));
  const actorRole = String(mySnap.data()?.role ?? 'user');
  const now = fs.serverTimestamp();

  // Chunk into batches of <= 40 docs to stay safely under Firestore 500-op batch limit
  for (let i = 0; i < ids.length; i += 40) {
    const slice = ids.slice(i, i + 40);
    const batch = fs.writeBatch(db);
    for (const id of slice) {
      const patch: Record<string, unknown> = { status, updated_at: now };
      if (status === 'published') patch.published_at = now;
      batch.update(fs.doc(db, 'vacancies', id), patch);
    }
    batch.set(
      fs.doc(fs.collection(db, 'auditLog')),
      makeAuditPayload({
        actorId: user.uid,
        actorRole,
        action: 'vacancy_bulk_status',
        entity: 'vacancies',
        after: { status, count: slice.length },
        createdAt: now,
      })
    );
    await batch.commit();
  }
}

export async function duplicateVacancy(v: VacancyWithCompany): Promise<VacancyWithCompany> {
  const suffix = Date.now().toString(36).slice(-5);
  return createVacancy({
    slug: `${v.slug}-copy-${suffix}`.slice(0, 80),
    company_id: v.company_id,
    title_ru: `${v.title_ru} (копия)`,
    title_uz: v.title_uz ? `${v.title_uz} (nusxa)` : null,
    summary_ru: v.summary_ru,
    summary_uz: v.summary_uz,
    description_ru: v.description_ru,
    description_uz: v.description_uz,
    requirements_ru: v.requirements_ru,
    requirements_uz: v.requirements_uz,
    conditions_ru: v.conditions_ru,
    conditions_uz: v.conditions_uz,
    work_format: v.work_format,
    employment_type: v.employment_type,
    city: v.city,
    salary_min: v.salary_min,
    salary_max: v.salary_max,
    salary_currency: v.salary_currency,
    salary_visible: v.salary_visible,
    category: v.category,
    tags: Array.isArray(v.tags) ? [...v.tags] : [],
    min_age: v.min_age,
    status: 'draft',
    is_demo: v.is_demo,
    published_at: null,
    valid_through: v.valid_through,
  });
}

// Spark plan: Firebase Storage is disabled. Use company monograms or external https:// URLs.
export async function uploadCompanyLogo(_file: File, _companyId?: string): Promise<string> {
  const auth = await getFirebaseAuth();
  if (!auth) throw new Error('FIREBASE_NOT_CONFIGURED');
  throw new Error('STORAGE_DISABLED');
}
