import React, { useEffect, useState } from 'react';
import { fetchDashboardStats, type DashboardStats } from '../../api/admin';
import { useI18n } from '../../i18n';
import { getAdminDict } from '../../i18n/admin';
import { translateDbError } from '../../lib/dbErrors';
import { formatDeadlineWithTz } from '../../lib/formatters';
import type { AdminSection } from '../../utils/router';

export const AdminDashboard: React.FC<{ onNavigateSection: (s: AdminSection) => void }> = ({
  onNavigateSection,
}) => {
  const { lang } = useI18n();
  const a = getAdminDict(lang);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardStats()
      .then((res) => setStats(res))
      .catch((err) => setError(translateDbError(err, lang)))
      .finally(() => setLoading(false));
  }, [lang]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="jf-skeleton h-8 w-48 rounded-[10px]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="jf-skeleton h-28 rounded-[16px]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">{a.dashboard.title}</h1>

      {error && (
        <p role="alert" className="p-4 rounded-[12px] border border-[#FF5C7A]/50 bg-[#FF5C7A]/10 text-sm font-semibold">
          {error}
        </p>
      )}

      {stats && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: a.dashboard.draft, value: stats.vacanciesDraft, target: 'vacancies' as AdminSection },
              { label: a.dashboard.published, value: stats.vacanciesPublished, target: 'vacancies' as AdminSection },
              { label: a.dashboard.archived, value: stats.vacanciesArchived, target: 'vacancies' as AdminSection },
              { label: a.dashboard.newApps, value: stats.newApplications, target: 'applications' as AdminSection },
              { label: a.dashboard.openReports, value: stats.openReports, target: 'reports' as AdminSection },
            ].map((card) => (
              <button
                key={card.label}
                type="button"
                onClick={() => onNavigateSection(card.target)}
                className="p-5 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] hover:border-[#17BEFF] text-left"
              >
                <p className="text-xs font-bold text-[var(--text-muted)]">{card.label}</p>
                <p className="mt-2 text-3xl font-extrabold text-[#17BEFF] tabular-nums">
                  {card.value}
                </p>
              </button>
            ))}
          </div>

          <section className="p-6 rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] space-y-4">
            <h2 className="text-lg font-extrabold">{a.dashboard.upcomingDeadlines}</h2>
            {stats.upcomingDeals.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">{a.dashboard.noUpcoming}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                      <th className="py-2 pr-4">ID</th>
                      <th className="py-2 pr-4">{a.nav.vacancies}</th>
                      <th className="py-2 pr-4">{a.nav.deals}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {stats.upcomingDeals.map((d) => (
                      <tr key={d.id}>
                        <td className="py-3 pr-4 font-mono text-xs">{d.id.slice(0, 8)}</td>
                        <td className="py-3 pr-4 font-semibold">
                          {lang === 'uz'
                            ? d.application?.vacancy?.title_uz || d.application?.vacancy?.title_ru || '—'
                            : d.application?.vacancy?.title_ru || '—'}
                        </td>
                        <td className="py-3 pr-4 tabular-nums">
                          {formatDeadlineWithTz(d.deadline_at, lang)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
