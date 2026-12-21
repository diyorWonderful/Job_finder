import { getSupabaseClient, requireSupabaseClient } from '../lib/supabase';
import type {
  DealDeadlineEvent,
  DealMessage,
  DealStatus,
  DealWithDetails,
} from '../types/db';

const DEAL_DETAIL_SELECT =
  'id, application_id, status, deadline_at, deadline_proposed_by, deadline_confirmed, created_at, updated_at, application:applications(id, vacancy_id, applicant_id, message, status, vacancy:vacancies(id, slug, title_ru, title_uz, owner_id, company_id), applicant:profiles(id, display_name))';

export async function fetchMyDeals(): Promise<DealWithDetails[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('deals')
    .select(DEAL_DETAIL_SELECT)
    .order('updated_at', { ascending: false, nullsFirst: false });

  if (error) throw error;
  return (data as unknown as DealWithDetails[]) ?? [];
}

export async function fetchDealById(id: string): Promise<DealWithDetails | null> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('deals')
    .select(DEAL_DETAIL_SELECT)
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return (data as unknown as DealWithDetails | null) ?? null;
}

export async function fetchDealMessages(dealId: string): Promise<DealMessage[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('deal_messages')
    .select('id, deal_id, sender_id, body, created_at')
    .eq('deal_id', dealId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data as DealMessage[]) ?? [];
}

export async function sendDealMessage(dealId: string, body: string): Promise<DealMessage> {
  const supabase = requireSupabaseClient();
  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData.user) throw new Error('FORBIDDEN');

  const trimmed = body.trim().slice(0, 2000);
  const { data, error } = await supabase
    .from('deal_messages')
    .insert({
      deal_id: dealId,
      sender_id: userData.user.id,
      body: trimmed,
    })
    .select('id, deal_id, sender_id, body, created_at')
    .single();

  if (error) throw error;
  return data as DealMessage;
}

export async function fetchDealDeadlineEvents(dealId: string): Promise<DealDeadlineEvent[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('deal_deadline_events')
    .select('id, deal_id, actor_id, event_type, deadline_at, created_at')
    .eq('deal_id', dealId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data as DealDeadlineEvent[]) ?? [];
}

export async function createDealRpc(applicationId: string): Promise<string | null> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.rpc('create_deal', {
    p_application: applicationId,
  });
  if (error) throw error;
  if (typeof data === 'string') return data;
  if (data && typeof data === 'object' && 'id' in data) {
    return String((data as { id: unknown }).id);
  }
  return null;
}

export async function proposeDeadlineRpc(dealId: string, isoDeadline: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.rpc('propose_deadline', {
    p_deal: dealId,
    p_deadline: isoDeadline,
  });
  if (error) throw error;
}

export async function confirmDeadlineRpc(dealId: string): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.rpc('confirm_deadline', {
    p_deal: dealId,
  });
  if (error) throw error;
}

export async function setDealStatusRpc(dealId: string, status: DealStatus): Promise<void> {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.rpc('set_deal_status', {
    p_deal: dealId,
    p_status: status,
  });
  if (error) throw error;
}

// VERIFY: включите Supabase Realtime (postgres_changes) для таблицы public.deal_messages
export function subscribeDealMessages(
  dealId: string,
  onInsert: (msg: DealMessage) => void,
  onStatus?: (status: 'subscribed' | 'fallback') => void
): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) {
    onStatus?.('fallback');
    return () => {};
  }

  const channel = supabase
    .channel(`deal-messages-${dealId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'deal_messages',
        filter: `deal_id=eq.${dealId}`,
      },
      (payload) => {
        if (payload.new && typeof payload.new === 'object') {
          onInsert(payload.new as DealMessage);
        }
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        onStatus?.('subscribed');
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        onStatus?.('fallback');
      }
    });

  return () => {
    void supabase.removeChannel(channel);
  };
}

export async function fetchAllDealsAdmin(): Promise<DealWithDetails[]> {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('deals')
    .select(DEAL_DETAIL_SELECT)
    .order('updated_at', { ascending: false, nullsFirst: false });

  if (error) throw error;
  return (data as unknown as DealWithDetails[]) ?? [];
}

export async function adminReadDealMessagesRpc(
  dealId: string,
  reason: string
): Promise<DealMessage[]> {
  const trimmed = reason.trim();
  if (!trimmed) {
    throw new Error('REASON_REQUIRED');
  }
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.rpc('admin_read_deal_messages', {
    p_deal: dealId,
    p_reason: trimmed,
  });
  if (error) throw error;
  return (data as DealMessage[]) ?? [];
}
