import { requireSupabaseClient } from '../lib/supabase';
import type { Application, ApplicationStatus, ApplicationWithDetails } from '../types/db';

const APP_DETAIL_SELECT =
  'id, vacancy_id, applicant_id, message, status, created_at, updated_at, vacancy:vacancies(id, slug, title_ru, title_uz, company_id), applicant:profiles(id, display_name, role, banned)';

export async function submitApplication(vacancyId: string, message: string): Promise<Application> {
  const supabase = requireSupabaseClient();
  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData.user) throw new Error('FORBIDDEN');

  const trimmed = message.trim().slice(0, 2000);
  const { data, error } = await supabase
    .from('applications')
    .insert({
      vacancy_id: vacancyId,
      applicant_id: userData.user.id,
      message: trimmed,
      status: 'new',
    })
    .select('id, vacancy_id, applicant_id, message, status, created_at, updated_at')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('ALREADY_APPLIED');
    }
    throw error;
  }
  return data as Application;
}

export async function fetchMyApplicationForVacancy(
  vacancyId: string
): Promise<Application | null> {
  const supabase = requireSupabaseClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return null;

  const { data, error } = await supabase
    .from('applications')
    .select('id, vacancy_id, applicant_id, message, status, created_at, updated_at')
    .eq('vacancy_id', vacancyId)
    .eq('applicant_id', userData.user.id)
    .maybeSingle();

  if (error) throw error;
  return (data as Application | null) ?? null;
}

export async function fetchMyApplications(): Promise<ApplicationWithDetails[]> {
  const supabase = requireSupabaseClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return [];

  const { data, error } = await supabase
    .from('applications')
    .select(APP_DETAIL_SELECT)
    .eq('applicant_id', userData.user.id)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data as unknown as ApplicationWithDetails[]) ?? [];
}

export async function fetchAllApplicationsAdmin(): Promise<ApplicationWithDetails[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('applications')
    .select(APP_DETAIL_SELECT)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data as unknown as ApplicationWithDetails[]) ?? [];
}

export async function updateApplicationStatus(
  id: string,
  status: ApplicationStatus
): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase
    .from('applications')
    .update({ status })
    .eq('id', id);

  if (error) throw error;
}
