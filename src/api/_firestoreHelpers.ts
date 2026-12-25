import { toIsoString } from '../lib/firestoreTimestamp';
import type { Profile, UserRole } from '../types/db';

export const READ_REQUEST_WINDOW_MS = 600_000; // 10 minutes
export const DEFAULT_PAGE_LIMIT = 30;
export const MAX_PAGE_LIMIT = 50;

export function clampLimit(limit?: number, fallback = DEFAULT_PAGE_LIMIT): number {
  const n = typeof limit === 'number' && Number.isFinite(limit) ? Math.floor(limit) : fallback;
  return Math.max(1, Math.min(n, MAX_PAGE_LIMIT));
}

export function getReadRequestBucket(ms = Date.now()): number {
  return Math.floor(ms / READ_REQUEST_WINDOW_MS);
}

export function buildReadRequestDocId(
  staffUid: string,
  targetType: 'deal_messages' | 'user_email',
  targetId: string,
  bucket = getReadRequestBucket()
): string {
  return `${staffUid}_${targetType}_${targetId}_${bucket}`;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function maskEmail(email: string | null | undefined): string {
  const clean = (email ?? '').trim();
  if (!clean || !clean.includes('@')) return '***';
  const [local, domain] = clean.split('@');
  const maskedLocal = local.length <= 2 ? `${local[0] ?? '*'}***` : `${local.slice(0, 2)}***`;
  const parts = domain.split('.');
  const dName = parts[0] ?? '';
  const dExt = parts.slice(1).join('.');
  const maskedDomain = dName.length <= 2 ? `${dName[0] ?? '*'}***` : `${dName.slice(0, 2)}***`;
  return dExt ? `${maskedLocal}@${maskedDomain}.${dExt}` : `${maskedLocal}@${maskedDomain}`;
}

export function mapProfileDoc(id: string, data: Record<string, unknown>): Profile {
  return {
    id,
    role: (data.role as UserRole) ?? 'user',
    display_name: (data.display_name as string | null) ?? null,
    banned: Boolean(data.banned),
    banned_until: toIsoString(data.banned_until),
    ban_reason: (data.ban_reason as string | null) ?? null,
    adult_confirmed_at: toIsoString(data.adult_confirmed_at),
    terms_accepted_at: toIsoString(data.terms_accepted_at),
    terms_version: (data.terms_version as string | null) ?? null,
    locale: data.locale === 'uz' ? 'uz' : data.locale === 'ru' ? 'ru' : null,
    account_status: data.account_status === 'pending_deletion' ? 'pending_deletion' : 'active',
    deletion_requested_at: toIsoString(data.deletion_requested_at),
    created_at: toIsoString(data.created_at) ?? undefined,
    updated_at: toIsoString(data.updated_at) ?? undefined,
    last_seen_at: toIsoString(data.last_seen_at),
  };
}

/**
 * Client-side mirror of the RE2 contact/secret filter in firestore.rules (FB3c).
 * Uses format-based phone matching so money sums, dates, versions, and SKUs pass.
 * NOTE: This is only a UX pre-check; real enforcement lives in firestore.rules.
 */
const CONTACT_LINK_OR_MSG_RE =
  /(https?:\/\/|www\.|t\.me\/|wa\.me\/|telegram|телеграм|(?:^|[^a-zа-яё0-9])тг(?:[^a-zа-яё0-9]|$)|whatsapp|ватсап|вацап|viber|вайбер|instagram|инстаграм|@[a-z0-9_]{3,})/i;
const PHONE_FORMAT_RE =
  /(?:^|[^0-9+])\+[1-9][0-9]{0,2}[\s()-]*(?:[0-9][\s()-]*){7,13}[0-9](?:$|[^0-9])|(?:^|[^0-9])998[\s()-]*[0-9]{2}[\s()-]*[0-9]{3}[\s()-]*[0-9]{2}[\s()-]*[0-9]{2}(?:$|[^0-9])|(?:^|[^0-9])\(?[0-9]{2}\)?[\s-]+[0-9]{3}[\s-]+[0-9]{2}[\s-]+[0-9]{2}(?:$|[^0-9])|(?:^|[^0-9])[78][\s-]+\(?[0-9]{3}\)?[\s-]+[0-9]{3}[\s-]+[0-9]{2}[\s-]+[0-9]{2}(?:$|[^0-9])/is;
const SECRET_RE =
  /(парол|parol|смс[\s-]*код|sms[\s-]*kod|код\s+из|одноразов|cvv|пин[\s-]*код|pin[\s-]*kod|kodni)/i;

export function containsBlockedContact(text: string): boolean {
  return CONTACT_LINK_OR_MSG_RE.test(text) || PHONE_FORMAT_RE.test(text) || SECRET_RE.test(text);
}

export function makeAuditPayload(params: {
  actorId: string;
  actorRole: string;
  action: string;
  entity: string;
  entityId?: string | null;
  reason?: string | null;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  createdAt: unknown;
}): Record<string, unknown> {
  return {
    actor_id: params.actorId,
    actor_role: params.actorRole,
    action: params.action,
    entity: params.entity,
    entity_id: params.entityId ?? null,
    reason: params.reason ?? null,
    before: params.before ?? null,
    after: params.after ?? null,
    created_at: params.createdAt,
  };
}
