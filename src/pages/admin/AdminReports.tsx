import React, { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { setUserBanned } from '../../api/admin';
import { fetchAllReportsAdmin, updateReportStatus } from '../../api/reports';
import { useI18n } from '../../i18n';
import { getAdminDict } from '../../i18n/admin';
import { getPlatformDict } from '../../i18n/platform';
import { translateDbError } from '../../lib/dbErrors';
import { exportRowsToCsv, formatDateTimeWithTz } from '../../lib/formatters';
import { canModerateReports } from '../../lib/roles';
import type { Report, ReportStatus, UserRole } from '../../types/db';

const STATUSES: ReportStatus[] = ['open', 'in_review', 'resolved', 'dismissed'];

export const AdminReports: React.FC<{ role: UserRole }> = ({ role }) => {
  const { lang } = useI18n();
  const a = getAdminDict(lang);
  const p = getPlatformDict(lang);

  const [rows, setRows] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<ReportStatus | 'all'>('all');

  const canMod = canModerateReports(role);

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRows(await fetchAllReportsAdmin());
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const filtered = rows.filter((r) => statusFilter === 'all' || r.status === statusFilter);

  const handleStatus = async (id: string, status: ReportStatus) => {
    setError('');
    try {
      await updateReportStatus(id, status);
      await reload();
    } catch (err) {
      setError(translateDbError(err, lang));
    }
  };

  const handleBanTarget = async (targetUserId: string) => {
    if (!window.confirm(a.common.confirmDangerTitle)) return;
    setError('');
    try {
      await setUserBanned(targetUserId, true);
    } catch (err) {
      setError(translateDbError(err, lang));
    }
  };

  const handleExport = () => {
    exportRowsToCsv(
      'reports.csv',
      ['id', 'target_type', 'target_id', 'reason', 'details', 'status', 'created_at'],
      filtered.map((r) => [
        r.id,
        r.target_type,
        r.target_id,
        r.reason,
        r.details || '',
        r.status,
        r.created_at || '',
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{a.reports.title}</h1>
        <div className="flex flex-wrap gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ReportStatus | 'all')}
            className="min-h-[44px] px-4 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] text-sm"
          >
            <option value="all">{p.common.all}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleExport}
            className="min-h-[44px] px-4 rounded-full border border-[var(--border-subtle)] text-xs sm:text-sm font-bold inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{a.common.exportCsv}</span>
          </button>
        </div>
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
                <th className="p-3">Target</th>
                <th className="p-3">Reason</th>
                <th className="p-3">Status</th>
                <th className="p-3">Date</th>
                <th className="p-3 text-right">{a.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td className="p-3 text-xs">
                    <span className="font-bold">{r.target_type}</span>
                    <div className="font-mono text-[var(--text-muted)]">{r.target_id.slice(0, 12)}</div>
                  </td>
                  <td className="p-3 text-xs">
                    <p className="font-bold">{p.reportReasons[r.reason]}</p>
                    {r.details && <p className="text-[var(--text-secondary)] mt-0.5">{r.details}</p>}
                  </td>
                  <td className="p-3">
                    <span className="px-2.5 py-1 rounded-full border border-[var(--border-subtle)] text-xs font-bold">
                      {r.status}
                    </span>
                  </td>
                  <td className="p-3 text-xs tabular-nums">
                    {formatDateTimeWithTz(r.created_at, lang)}
                  </td>
                  <td className="p-3">
                    {canMod && (
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleStatus(r.id, 'in_review')}
                          className="min-h-[34px] px-2.5 rounded-full border border-[var(--border-subtle)] text-xs font-bold"
                        >
                          {a.reports.inReview}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleStatus(r.id, 'resolved')}
                          className="min-h-[34px] px-2.5 rounded-full bg-[#22D3A0]/20 text-xs font-bold"
                        >
                          {a.reports.resolve}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleStatus(r.id, 'dismissed')}
                          className="min-h-[34px] px-2.5 rounded-full border border-[var(--border-subtle)] text-xs"
                        >
                          {a.reports.dismiss}
                        </button>
                        {r.target_type === 'user' && (
                          <button
                            type="button"
                            onClick={() => void handleBanTarget(r.target_id)}
                            className="min-h-[34px] px-2.5 rounded-full border border-[#FF5C7A]/50 text-[#FF5C7A] text-xs font-bold"
                          >
                            {a.reports.banUser}
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
