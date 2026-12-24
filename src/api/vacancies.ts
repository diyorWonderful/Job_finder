import { requireSupabaseClient } from '../lib/supabase';
import type { VacancyInput, VacancyStatus, VacancyWithCompany } from '../types/db';

const VACANCY_SELECT =
  'id, slug, company_id, owner_id, title_ru, title_uz, summary_ru, summary_uz, description_ru, description_uz, requirements_ru, requirements_uz, conditions_ru, conditions_uz, work_format, employment_type, city, salary_min, salary_max, salary_currency, salary_visible, category, tags, min_age, status, is_demo, published_at, scheduled_at, valid_through, deleted_at, created_at, updated_at, company:companies(id, name, website, logo_url, verified, verification_status)';

export async function fetchPublicVacancies(params?: {
  limit?: number;
  offset?: number;
}): Promise<{ items: VacancyWithCompany[]; total: number | null }> {
  const supabase = requireSupabaseClient();
  const limit = params?.limit ?? 12;
  const offset = params?.offset ?? 0;

  const { data, error, count } = await supabase
    .from('vacancies')
    .select(VACANCY_SELECT, { count: 'exact' })
    .eq('status', 'published')
    .is('deleted_at', null)
    .order('published_at', { ascending: false, nullsFirst: false })
    .range(offset, offset + limit - 1);

  if (error) throw error;
  return {
    items: (data as unknown as VacancyWithCompany[]) ?? [],
    total: count ?? null,
  };
}

export async function fetchVacancyBySlug(slug: string): Promise<VacancyWithCompany | null> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('vacancies')
    .select(VACANCY_SELECT)
    .eq('slug', slug)
    .maybeSingle();

  if (error) throw error;
  return (data as unknown as VacancyWithCompany | null) ?? null;
}

export async function fetchSimilarVacancies(params: {
  excludeId: string;
  category?: string | null;
  workFormat?: string;
  limit?: number;
}): Promise<VacancyWithCompany[]> {
  const supabase = requireSupabaseClient();
  const limit = params.limit ?? 3;

  let query = supabase
    .from('vacancies')
    .select(VACANCY_SELECT)
    .eq('status', 'published')
    .is('deleted_at', null)
    .neq('id', params.excludeId)
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(limit);

  if (params.category) {
    query = query.eq('category', params.category);
  } else if (params.workFormat) {
    query = query.eq('work_format', params.workFormat);
  }

  const { data, error } = await query;
  if (error) return [];
  return (data as unknown as VacancyWithCompany[]) ?? [];
}

export async function fetchAllVacanciesAdmin(): Promise<VacancyWithCompany[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('vacancies')
    .select(VACANCY_SELECT)
    .order('updated_at', { ascending: false, nullsFirst: false });

  if (error) throw error;
  return (data as unknown as VacancyWithCompany[]) ?? [];
}

export async function checkSlugUnique(slug: string, excludeId?: string): Promise<boolean> {
  const supabase = requireSupabaseClient();
  let query = supabase.from('vacancies').select('id').eq('slug', slug).limit(1);
  if (excludeId) {
    query = query.neq('id', excludeId);
  }
  const { data, error } = await query;
  if (error) throw error;
  return !data || data.length === 0;
}

export async function createVacancy(payload: VacancyInput): Promise<VacancyWithCompany> {
  const supabase = requireSupabaseClient();
  const { data: userData } = await supabase.auth.getUser();
  const record = {
    ...payload,
    owner_id: payload.owner_id ?? userData.user?.id ?? null,
    published_at:
      payload.status === 'published'
        ? payload.published_at ?? new Date().toISOString()
        : payload.published_at ?? null,
  };

  const { data, error } = await supabase
    .from('vacancies')
    .insert(record)
    .select(VACANCY_SELECT)
    .single();

  if (error) throw error;
  return data as unknown as VacancyWithCompany;
}

export async function updateVacancy(
  id: string,
  payload: Partial<VacancyInput>
): Promise<VacancyWithCompany> {
  const supabase = requireSupabaseClient();
  const patch: Record<string, unknown> = { ...payload };
  if (payload.status === 'published' && payload.published_at === undefined) {
    patch.published_at = new Date().toISOString();
  }

  const { data, error } = await supabase
    .from('vacancies')
    .update(patch)
    .eq('id', id)
    .select(VACANCY_SELECT)
    .single();

  if (error) throw error;
  return data as unknown as VacancyWithCompany;
}

export async function bulkUpdateVacancyStatus(
  ids: string[],
  status: VacancyStatus
): Promise<void> {
  if (ids.length === 0) return;
  const supabase = requireSupabaseClient();
  const patch: Record<string, unknown> = { status };
  if (status === 'published') {
    patch.published_at = new Date().toISOString();
  }
  const { error } = await supabase.from('vacancies').update(patch).in('id', ids);
  if (error) throw error;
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

const ALLOWED_LOGO_TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};
const MAX_LOGO_BYTES = 524288; // 512 KB

// VERIFY: требует Storage bucket 'company-logos' и RLS-политик из supabase/site/policies.sql
export async function uploadCompanyLogo(file: File, companyId?: string): Promise<string> {
  const ext = ALLOWED_LOGO_TYPES[file.type];
  if (!ext) {
    throw new Error('INVALID_FILE_TYPE');
  }
  if (file.size > MAX_LOGO_BYTES) {
    throw new Error('FILE_TOO_LARGE');
  }

  const supabase = requireSupabaseClient();
  const folder =
    companyId && /^[0-9a-fA-F-]{36}$/.test(companyId)
      ? companyId
      : crypto.randomUUID();
  const filePath = `${folder}/${crypto.randomUUID()}.${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from('company-logos')
    .upload(filePath, file, { upsert: true, contentType: file.type });
  if (uploadErr) throw uploadErr;

  const { data } = supabase.storage.from('company-logos').getPublicUrl(filePath);
  return data.publicUrl;
}
