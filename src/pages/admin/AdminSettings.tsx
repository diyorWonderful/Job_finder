import React, { useCallback, useEffect, useState } from 'react';
import { fetchSiteSettings, upsertSiteSetting } from '../../api/admin';
import { useI18n } from '../../i18n';
import { getAdminDict } from '../../i18n/admin';
import { translateDbError } from '../../lib/dbErrors';
import { canManageSiteFlags } from '../../lib/roles';
import type { UserRole } from '../../types/db';

const FLAG_KEYS = ['LEGAL_REVIEWED', 'INDEXING_ENABLED'] as const;

export const AdminSettings: React.FC<{ role: UserRole }> = ({ role }) => {
  const { lang } = useI18n();
  const a = getAdminDict(lang);

  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const canEditFlags = canManageSiteFlags(role);

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const rows = await fetchSiteSettings();
      const map: Record<string, string> = {};
      rows.forEach((r) => {
        map[r.key] = typeof r.value === 'string' ? r.value : JSON.stringify(r.value);
      });
      setSettings(map);
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const saveKey = async (key: string, value: string, isFlag = false) => {
    if (isFlag && !window.confirm(a.common.confirmDangerTitle)) return;
    setError('');
    setNotice('');
    try {
      await upsertSiteSetting(key, value);
      setSettings((prev) => ({ ...prev, [key]: value }));
      setNotice(a.settings.saveSuccess);
    } catch (err) {
      setError(translateDbError(err, lang));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">{a.settings.title}</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">{a.settings.flagsNote}</p>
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

      {loading ? (
        <div className="jf-skeleton h-52 rounded-[16px]" />
      ) : (
        <div className="space-y-4">
          {/* Categories & support note */}
          {['vacancy_categories', 'support_note'].map((key) => (
            <div
              key={key}
              className="p-5 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] space-y-2"
            >
              <label className="block">
                <span className="text-xs font-bold font-mono text-[var(--text-muted)]">{key}</span>
                <input
                  value={settings[key] ?? ''}
                  onChange={(e) => setSettings((s) => ({ ...s, [key]: e.target.value }))}
                  className="mt-1.5 w-full min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
                />
              </label>
              <button
                type="button"
                onClick={() => void saveKey(key, settings[key] ?? '')}
                className="min-h-[40px] px-4 rounded-full bg-[#0A63FF] text-white text-xs font-bold"
              >
                {a.common.save}
              </button>
            </div>
          ))}

          {/* Superadmin-only flags */}
          <div className="p-5 rounded-[16px] border border-[#FFB020]/50 bg-[var(--bg-surface-solid)] space-y-3">
            {FLAG_KEYS.map((key) => {
              const checked = settings[key] === 'true';
              return (
                <div key={key} className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs font-bold">{key}</span>
                  {canEditFlags ? (
                    <button
                      type="button"
                      onClick={() => void saveKey(key, checked ? 'false' : 'true', true)}
                      className={`min-h-[38px] px-4 rounded-full text-xs font-extrabold ${
                        checked
                          ? 'bg-[#22D3A0] text-[#020F4A]'
                          : 'border border-[var(--border-subtle)]'
                      }`}
                    >
                      {checked ? 'true' : 'false'}
                    </button>
                  ) : (
                    <span className="text-xs text-[var(--text-muted)]">
                      {String(checked)} · {a.settings.onlySuperadmin}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
