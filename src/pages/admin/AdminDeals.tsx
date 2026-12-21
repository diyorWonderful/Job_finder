import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, MessageSquare, X } from 'lucide-react';
import { adminReadDealMessagesRpc, fetchAllDealsAdmin, setDealStatusRpc } from '../../api/deals';
import { useI18n } from '../../i18n';
import { getAdminDict } from '../../i18n/admin';
import { getPlatformDict } from '../../i18n/platform';
import { translateDbError } from '../../lib/dbErrors';
import { formatDateTimeWithTz, formatDeadlineWithTz } from '../../lib/formatters';
import { canReadDealMessages } from '../../lib/roles';
import type { DealMessage, DealStatus, DealWithDetails, UserRole } from '../../types/db';

const STATUSES: DealStatus[] = ['negotiating', 'in_progress', 'delivered', 'closed', 'cancelled'];

export const AdminDeals: React.FC<{ role: UserRole }> = ({ role }) => {
  const { lang } = useI18n();
  const a = getAdminDict(lang);
  const p = getPlatformDict(lang);

  const [rows, setRows] = useState<DealWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<DealStatus | 'all'>('all');

  // Audited message read modal
  const [chatDealId, setChatDealId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [messages, setMessages] = useState<DealMessage[] | null>(null);
  const [chatErr, setChatErr] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRows(await fetchAllDealsAdmin());
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const filtered = rows.filter((d) => filter === 'all' || d.status === filter);

  const handleStatusChange = async (dealId: string, next: DealStatus) => {
    if (!window.confirm(a.common.confirmDangerTitle)) return;
    setError('');
    try {
      await setDealStatusRpc(dealId, next);
      await reload();
    } catch (err) {
      setError(translateDbError(err, lang));
    }
  };

  const openAuditChat = (dealId: string) => {
    setChatDealId(dealId);
    setReason('');
    setMessages(null);
    setChatErr('');
  };

  const handleLoadMessages = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatDealId) return;
    if (!reason.trim()) {
      setChatErr(translateDbError('REASON_REQUIRED', lang));
      return;
    }
    setChatErr('');
    setChatLoading(true);
    try {
      const msgs = await adminReadDealMessagesRpc(chatDealId, reason.trim());
      setMessages(msgs);
    } catch (err) {
      setChatErr(translateDbError(err, lang));
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{a.deals.title}</h1>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as DealStatus | 'all')}
          className="min-h-[44px] px-4 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] text-sm"
        >
          <option value="all">{p.common.all}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {p.dealStatuses[s]}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p role="alert" className="p-3.5 rounded-[12px] border border-[#FF5C7A]/50 bg-[#FF5C7A]/10 text-sm font-semibold">
          {error}
        </p>
      )}

      {loading ? (
        <div className="jf-skeleton h-52 rounded-[16px]" />
      ) : filtered.length === 0 ? (
        <p className="p-8 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] text-sm text-[var(--text-muted)] text-center">
          {a.common.empty}
        </p>
      ) : (
        <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
              <tr>
                <th className="p-3">ID</th>
                <th className="p-3">{a.vacancies.title}</th>
                <th className="p-3">Status</th>
                <th className="p-3">{p.deals.deadlineTitle}</th>
                <th className="p-3 text-right">{a.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((d) => (
                <tr key={d.id}>
                  <td className="p-3 font-mono text-xs">{d.id.slice(0, 8)}</td>
                  <td className="p-3 font-semibold">
                    {d.application?.vacancy?.title_ru || '—'}
                  </td>
                  <td className="p-3">
                    <select
                      value={d.status}
                      onChange={(e) => void handleStatusChange(d.id, e.target.value as DealStatus)}
                      className="min-h-[38px] px-2.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs font-semibold"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {p.dealStatuses[s]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3 text-xs tabular-nums">
                    {formatDeadlineWithTz(d.deadline_at, lang)}
                  </td>
                  <td className="p-3 text-right">
                    {canReadDealMessages(role) && (
                      <button
                        type="button"
                        onClick={() => openAuditChat(d.id)}
                        className="min-h-[38px] px-3 rounded-full border border-[#FFB020]/50 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{a.deals.openChatBtn}</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {chatDealId && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4 bg-[#020F4A]/75"
        >
          <div className="w-full max-w-[600px] max-h-[85vh] overflow-y-auto rounded-[24px] border border-[#FFB020]/50 bg-[var(--bg-surface-solid)] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold">{a.deals.openChatBtn}</h2>
              <button
                type="button"
                aria-label={a.common.close}
                onClick={() => setChatDealId(null)}
                className="w-10 h-10 rounded-full border border-[var(--border-subtle)] inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-[12px] border border-[#FFB020]/50 bg-[#FFB020]/10 flex items-center gap-2.5 text-sm font-bold">
              <AlertTriangle className="w-5 h-5 text-[#FFB020] shrink-0" aria-hidden="true" />
              <span>{a.deals.auditWarning}</span>
            </div>

            {!messages ? (
              <form onSubmit={handleLoadMessages} className="space-y-3">
                <label className="block">
                  <span className="text-xs font-bold text-[var(--text-muted)]">
                    {a.deals.reasonLabel}
                  </span>
                  <textarea
                    required
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={a.deals.reasonPlaceholder}
                    className="mt-1 w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
                  />
                </label>
                {chatErr && (
                  <p role="alert" className="text-sm font-semibold text-[#FF5C7A]">
                    {chatErr}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={chatLoading}
                  className="min-h-[44px] px-6 rounded-full bg-[#FFB020] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
                >
                  {chatLoading ? a.common.loading : a.deals.loadMessagesBtn}
                </button>
              </form>
            ) : messages.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)] py-6 text-center">
                {a.deals.emptyMessages}
              </p>
            ) : (
              <div className="space-y-2.5">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
                  >
                    <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
                      <span className="font-mono">{m.sender_id.slice(0, 8)}</span>
                      <span className="tabular-nums">{formatDateTimeWithTz(m.created_at, lang)}</span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap break-words">{m.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
