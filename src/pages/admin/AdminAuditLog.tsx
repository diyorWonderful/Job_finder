import React, { useEffect, useState } from 'react';
import { fetchAuditLog } from '../../api/admin';
import { useI18n } from '../../i18n';
import { getAdminDict } from '../../i18n/admin';
import { translateDbError } from '../../lib/dbErrors';
import { formatDateTimeWithTz } from '../../lib/formatters';
import { canViewAuditLog } from '../../lib/roles';
import type { AuditLogEntry, UserRole } from '../../types/db';

export const AdminAuditLog: React.FC<{ role: UserRole }> = ({ role }) => {
  const { lang } = useI18n();
  const a = getAdminDict(lang);

  const [rows, setRows] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  const allowed = canViewAuditLog(role);

  useEffect(() => {
    if (!allowed) {
      setLoading(false);
      return;
    }
    fetchAuditLog(200)
      .then((res) => setRows(res))
      .catch((err) => setError(translateDbError(err, lang)))
      .finally(() => setLoading(false));
  }, [allowed, lang]);

  if (!allowed) {
    return (
      <section className="p-8 rounded-[18px] border border-[#FF5C7A]/50 bg-[var(--bg-surface-solid)]">
        <h1 className="text-xl font-extrabold">{a.noAccessTitle}</h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">{a.noAccessDesc}</p>
      </section>
    );
  }

  const filtered = rows.filter((r) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      r.action.toLowerCase().includes(q) ||
      (r.reason || '').toLowerCase().includes(q) ||
      (r.actor_id || '').toLowerCase().includes(q) ||
      (r.target_type || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">{a.audit.title}</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">{a.audit.subtitle}</p>
      </div>

      {error && (
        <p role="alert" className="p-3.5 rounded-[12px] border border-[#FF5C7A]/50 bg-[#FF5C7A]/10 text-sm font-semibold">
          {error}
        </p>
      )}

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={a.common.search}
        className="min-h-[44px] px-4 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] text-sm w-full sm:w-72"
      />

      {loading ? (
        <div className="jf-skeleton h-52 rounded-[16px]" />
      ) : filtered.length === 0 ? (
        <p className="p-8 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] text-sm text-[var(--text-muted)] text-center">
          {a.common.empty}
        </p>
      ) : (
        <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-left">
            <thead className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
              <tr>
                <th className="p-3">Time</th>
                <th className="p-3">Action</th>
                <th className="p-3">Actor</th>
                <th className="p-3">Target</th>
                <th className="p-3">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td className="p-3 tabular-nums whitespace-nowrap">
                    {formatDateTimeWithTz(r.created_at, lang)}
                  </td>
                  <td className="p-3 font-mono font-bold">{r.action}</td>
                  <td className="p-3 font-mono">{r.actor_id?.slice(0, 8) || '—'}</td>
                  <td className="p-3 font-mono">
                    {r.target_type || '—'} {r.target_id ? `:${r.target_id.slice(0, 8)}` : ''}
                  </td>
                  <td className="p-3">{r.reason || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
