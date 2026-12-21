import { requireSupabaseClient } from '../lib/supabase';
import type {
  AuditLogEntry,
  Company,
  DealWithDetails,
  FaqItem,
  Profile,
  SiteSetting,
  UserRole,
} from '../types/db';

export interface DashboardStats {
  vacanciesDraft: number;
  vacanciesPublished: number;
  vacanciesArchived: number;
  newApplications: number;
  openReports: number;
  upcomingDeals: DealWithDetails[];
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const supabase = requireSupabaseClient();
  const now = new Date();
  const in48h = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  const [draftRes, pubRes, archRes, appRes, repRes, dealsRes] = await Promise.all([
    supabase.from('vacancies').select('id', { count: 'exact', head: true }).eq('status', 'draft'),
    supabase
      .from('vacancies')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'published'),
    supabase
      .from('vacancies')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'archived'),
    supabase
      .from('applications')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'new'),
    supabase.from('reports').select('id', { count: 'exact', head: true }).eq('status', 'open'),
    supabase
      .from('deals')
      .select(
        'id, application_id, status, deadline_at, deadline_proposed_by, deadline_confirmed, application:applications(id, vacancy:vacancies(id, slug, title_ru, title_uz))'
      )
      .in('status', ['negotiating', 'in_progress', 'delivered'])
      .gte('deadline_at', now.toISOString())
      .lte('deadline_at', in48h.toISOString())
      .order('deadline_at', { ascending: true }),
  ]);

  return {
    vacanciesDraft: draftRes.count ?? 0,
    vacanciesPublished: pubRes.count ?? 0,
    vacanciesArchived: archRes.count ?? 0,
    newApplications: appRes.count ?? 0,
    openReports: repRes.count ?? 0,
    upcomingDeals: (dealsRes.data as unknown as DealWithDetails[]) ?? [],
  };
}

export async function fetchCompanies(): Promise<Company[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('companies')
    .select('id, name, website, logo_url, verified, created_at')
    .order('name', { ascending: true });
  if (error) throw error;
  return (data as Company[]) ?? [];
}

export async function upsertCompany(
  payload: Omit<Company, 'id' | 'created_at'> & { id?: string }
): Promise<Company> {
  const supabase = requireSupabaseClient();
  if (payload.id) {
    const { id, ...rest } = payload;
    const { data, error } = await supabase
      .from('companies')
      .update(rest)
      .eq('id', id)
      .select('id, name, website, logo_url, verified, created_at')
      .single();
    if (error) throw error;
    return data as Company;
  }

  const { data, error } = await supabase
    .from('companies')
    .insert({
      name: payload.name,
      website: payload.website,
      logo_url: payload.logo_url,
      verified: payload.verified,
    })
    .select('id, name, website, logo_url, verified, created_at')
    .single();
  if (error) throw error;
  return data as Company;
}

export async function deleteCompany(id: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.from('companies').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchProfiles(): Promise<Profile[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, role, display_name, banned, created_at, updated_at')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as Profile[]) ?? [];
}

export async function updateUserRole(id: string, role: UserRole): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.from('profiles').update({ role }).eq('id', id);
  if (error) throw error;
}

export async function setUserBanned(id: string, banned: boolean): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.from('profiles').update({ banned }).eq('id', id);
  if (error) throw error;
}

export async function fetchFaqItems(): Promise<FaqItem[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('faq_items')
    .select('id, question_ru, question_uz, answer_ru, answer_uz, sort_order, published, created_at')
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return (data as FaqItem[]) ?? [];
}

export async function upsertFaqItem(
  payload: Omit<FaqItem, 'id' | 'created_at'> & { id?: string }
): Promise<FaqItem> {
  const supabase = requireSupabaseClient();
  if (payload.id) {
    const { id, ...rest } = payload;
    const { data, error } = await supabase
      .from('faq_items')
      .update(rest)
      .eq('id', id)
      .select('id, question_ru, question_uz, answer_ru, answer_uz, sort_order, published, created_at')
      .single();
    if (error) throw error;
    return data as FaqItem;
  }

  const { data, error } = await supabase
    .from('faq_items')
    .insert({
      question_ru: payload.question_ru,
      question_uz: payload.question_uz,
      answer_ru: payload.answer_ru,
      answer_uz: payload.answer_uz,
      sort_order: payload.sort_order,
      published: payload.published,
    })
    .select('id, question_ru, question_uz, answer_ru, answer_uz, sort_order, published, created_at')
    .single();
  if (error) throw error;
  return data as FaqItem;
}

export async function deleteFaqItem(id: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.from('faq_items').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchSiteSettings(): Promise<SiteSetting[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('site_settings')
    .select('key, value, updated_at')
    .order('key', { ascending: true });
  if (error) throw error;
  return (data as SiteSetting[]) ?? [];
}

export async function upsertSiteSetting(key: string, value: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase
    .from('site_settings')
    .upsert({ key, value }, { onConflict: 'key' });
  if (error) throw error;
}

export async function fetchAuditLog(limit = 200): Promise<AuditLogEntry[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('audit_log')
    .select('id, actor_id, action, target_type, target_id, reason, metadata, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data as AuditLogEntry[]) ?? [];
}
