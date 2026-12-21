import { requireSupabaseClient } from '../lib/supabase';
import type { Report, ReportReason, ReportStatus, ReportTargetType } from '../types/db';

export async function submitReport(payload: {
  target_type: ReportTargetType;
  target_id: string;
  reason: ReportReason;
  details: string;
}): Promise<Report> {
  const supabase = requireSupabaseClient();
  const { data: userData } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from('reports')
    .insert({
      reporter_id: userData.user?.id ?? null,
      target_type: payload.target_type,
      target_id: payload.target_id,
      reason: payload.reason,
      details: payload.details.trim().slice(0, 500) || null,
      status: 'open',
    })
    .select('id, reporter_id, target_type, target_id, reason, details, status, created_at, updated_at')
    .single();

  if (error) throw error;
  return data as Report;
}

export async function fetchAllReportsAdmin(): Promise<Report[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('reports')
    .select('id, reporter_id, target_type, target_id, reason, details, status, created_at, updated_at')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data as Report[]) ?? [];
}

export async function updateReportStatus(id: string, status: ReportStatus): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase
    .from('reports')
    .update({ status })
    .eq('id', id);

  if (error) throw error;
}
