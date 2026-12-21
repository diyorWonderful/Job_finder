import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { fetchAllApplicationsAdmin, updateApplicationStatus } from '../../api/applications';
import { createDealRpc } from '../../api/deals';
import { useI18n } from '../../i18n';
import { getAdminDict } from '../../i18n/admin';
import { getPlatformDict } from '../../i18n/platform';
import { translateDbError } from '../../lib/dbErrors';
import { exportRowsToCsv, formatShortDate } from '../../lib/formatters';
import type { ApplicationStatus, ApplicationWithDetails } from '../../types/db';

const STATUSES: ApplicationStatus[] = ['new', 'viewed', 'accepted', 'rejected', 'withdrawn'];

export const AdminApplications: React.FC = () => {
  const { lang } = useI18n();
  const a = getAdminDict(lang);
  const p = getPlatformDict(lang);

  const [rows, setRows] = useState<ApplicationWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'all'>('all');
  const [query, setQuery] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRows(await fetchAllApplicationsAdmin());
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (r.vacancy?.title_ru || '').toLowerCase().includes(q) ||
        (r.applicant?.display_name || '').toLowerCase().includes(q) ||
        r.message.toLowerCase().includes(q)
      );
    });
  }, [rows, statusFilter, query]);

  const handleStatus = async (id: string, status: ApplicationStatus) => {
    setError('');
    try {
      await updateApplicationStatus(id, status);
      await reload();
    } catch (err) {
      setError(translateDbError(err, lang));
    }
  };

  const handleCreateDeal = async (appId: string) => {
    setError('');
    setNotice('');
    try {
      await createDealRpc(appId);
      setNotice(a.applications.dealCreated);
    } catch (err) {
      setError(translateDbError(err, lang));
    }
  };

  const handleExport = () => {
    exportRowsToCsv(
      'applications.csv',
      ['id', 'vacancy', 'applicant', 'status', 'message', 'created_at'],
      filtered.map((r) => [
        r.id,
        r.vacancy?.title_ru || r.vacancy_id,
        r.applicant?.display_name || r.applicant_id,
        r.status,
        r.message,
        r.created_at || '',
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{a.applications.title}</h1>
        <button
          type="button"
          onClick={handleExport}
          className="min-h-[44px] px-4 rounded-full border border-[var(--border-subtle)] text-xs sm:text-sm font-bold inline-flex items-center gap-2"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>{a.common.exportCsv}</span>
        </button>
      </div>

      {error && (
        <p role="alert" className="p-3.5 rounded-[12px] border border-[#FF5C7A]/50 bg-[#FF5C7A]/10 text-sm font-semibold">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="p-3.5 rounded-[12px] border border-[#22D3A0]/50 bg-[#22D3A0]/10 text-sm font-semibold text-[#22D3A0]">
          {notice}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={a.common.search}
          className="min-h-[44px] px-4 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] text-sm w-full sm:w-64"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ApplicationStatus | 'all')}
          className="min-h-[44px] px-4 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] text-sm"
        >
          <option value="all">{p.common.all}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {p.appStatuses[s]}
            </option>
          ))}
        </select>
      </div>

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
                <th className="p-3">{a.vacancies.title}</th>
                <th className="p-3">Applicant</th>
                <th className="p-3">Status</th>
                <th className="p-3">Date</th>
                <th className="p-3 text-right">{a.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td className="p-3">
                    <p className="font-bold">{r.vacancy?.title_ru || r.vacancy_id.slice(0, 8)}</p>
                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2 max-w-[36ch]">
                      {r.message}
                    </p>
                  </td>
                  <td className="p-3 text-xs">
                    {r.applicant?.display_name || r.applicant_id.slice(0, 8)}
                  </td>
                  <td className="p-3">
                    <select
                      value={r.status}
                      onChange={(e) => void handleStatus(r.id, e.target.value as ApplicationStatus)}
                      className="min-h-[38px] px-2.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs font-semibold"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {p.appStatuses[s]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3 text-xs tabular-nums">{formatShortDate(r.created_at, lang)}</td>
                  <td className="p-3 text-right">
                    {r.status === 'accepted' && (
                      <button
                        type="button"
                        onClick={() => void handleCreateDeal(r.id)}
                        className="min-h-[36px] px-3 rounded-full bg-[#17BEFF] text-[#020F4A] text-xs font-extrabold"
                      >
                        {a.applications.createDeal}
                      </button>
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
