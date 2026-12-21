import React, { useCallback, useEffect, useState } from 'react';
import { fetchProfiles, setUserBanned, updateUserRole } from '../../api/admin';
import { useI18n } from '../../i18n';
import { getAdminDict } from '../../i18n/admin';
import { translateDbError } from '../../lib/dbErrors';
import { canManageUsersRoles, ROLE_LIST } from '../../lib/roles';
import type { Profile, UserRole } from '../../types/db';

export const AdminUsers: React.FC<{ role: UserRole }> = ({ role }) => {
  const { lang } = useI18n();
  const a = getAdminDict(lang);

  const [rows, setRows] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  const canEditRoles = canManageUsersRoles(role);

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRows(await fetchProfiles());
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const filtered = rows.filter((u) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.display_name || '').toLowerCase().includes(q) ||
      u.id.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });

  const handleRoleChange = async (id: string, nextRole: UserRole) => {
    if (!window.confirm(a.common.confirmDangerTitle)) return;
    setError('');
    try {
      await updateUserRole(id, nextRole);
      await reload();
    } catch (err) {
      setError(translateDbError(err, lang));
    }
  };

  const handleToggleBan = async (u: Profile) => {
    if (!window.confirm(a.common.confirmDangerTitle)) return;
    setError('');
    try {
      await setUserBanned(u.id, !u.banned);
      await reload();
    } catch (err) {
      setError(translateDbError(err, lang));
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">{a.users.title}</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">{a.users.roleHint}</p>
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
          <table className="w-full text-sm text-left">
            <thead className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
              <tr>
                <th className="p-3">User</th>
                <th className="p-3">Role</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">{a.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td className="p-3">
                    <p className="font-bold">{u.display_name || '—'}</p>
                    <p className="font-mono text-xs text-[var(--text-muted)]">{u.id}</p>
                  </td>
                  <td className="p-3">
                    {canEditRoles ? (
                      <select
                        value={u.role}
                        onChange={(e) => void handleRoleChange(u.id, e.target.value as UserRole)}
                        className="min-h-[38px] px-2.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs font-bold"
                      >
                        {ROLE_LIST.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full border border-[var(--border-subtle)] text-xs font-bold">
                        {u.role}
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-xs font-bold">
                    {u.banned ? (
                      <span className="text-[#FF5C7A]">{a.users.banned}</span>
                    ) : (
                      <span className="text-[#22D3A0]">{a.users.active}</span>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={() => void handleToggleBan(u)}
                      className="min-h-[36px] px-3 rounded-full border border-[var(--border-subtle)] text-xs font-bold"
                    >
                      {u.banned ? a.users.unban : a.users.ban}
                    </button>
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
