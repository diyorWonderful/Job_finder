import React, { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, Plus, Trash2, Upload, X } from 'lucide-react';
import { deleteCompany, fetchCompanies, upsertCompany } from '../../api/admin';
import { uploadCompanyLogo } from '../../api/vacancies';
import { useI18n } from '../../i18n';
import { getAdminDict } from '../../i18n/admin';
import { translateDbError } from '../../lib/dbErrors';
import type { Company } from '../../types/db';

export const AdminCompanies: React.FC = () => {
  const { lang } = useI18n();
  const a = getAdminDict(lang);

  const [rows, setRows] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Company | null>(null);
  const [name, setName] = useState('');
  const [website, setWebsite] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [verified, setVerified] = useState(false);
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRows(await fetchCompanies());
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const openModal = (c?: Company) => {
    setEditing(c ?? null);
    setName(c?.name ?? '');
    setWebsite(c?.website ?? '');
    setLogoUrl(c?.logo_url ?? '');
    setVerified(Boolean(c?.verified));
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await upsertCompany({
        id: editing?.id,
        name: name.trim(),
        website: website.trim() || null,
        logo_url: logoUrl.trim() || null,
        verified,
      });
      setModalOpen(false);
      await reload();
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(a.common.confirmDangerTitle)) return;
    try {
      await deleteCompany(id);
      await reload();
    } catch (err) {
      setError(translateDbError(err, lang));
    }
  };

  const handleLogoUpload = async (file: File) => {
    try {
      const url = await uploadCompanyLogo(file);
      setLogoUrl(url);
    } catch (err) {
      setError(translateDbError(err, lang));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{a.companies.title}</h1>
        <button
          type="button"
          onClick={() => openModal()}
          className="min-h-[44px] px-5 rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{a.companies.newBtn}</span>
        </button>
      </div>

      {error && (
        <p role="alert" className="p-3.5 rounded-[12px] border border-[#FF5C7A]/50 bg-[#FF5C7A]/10 text-sm font-semibold">
          {error}
        </p>
      )}

      {loading ? (
        <div className="jf-skeleton h-48 rounded-[16px]" />
      ) : rows.length === 0 ? (
        <p className="p-8 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] text-sm text-[var(--text-muted)] text-center">
          {a.common.empty}
        </p>
      ) : (
        <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
              <tr>
                <th className="p-3">{a.companies.title}</th>
                <th className="p-3">{a.companies.website}</th>
                <th className="p-3">{a.companies.verified}</th>
                <th className="p-3 text-right">{a.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className="p-3 font-bold flex items-center gap-2.5">
                    {c.logo_url && (
                      <img
                        src={c.logo_url}
                        alt={c.name}
                        width={28}
                        height={28}
                        className="w-7 h-7 rounded-[6px] object-cover bg-white border border-[var(--border-subtle)]"
                      />
                    )}
                    <span>{c.name}</span>
                  </td>
                  <td className="p-3 text-xs">{c.website || '—'}</td>
                  <td className="p-3">
                    {c.verified ? (
                      <BadgeCheck className="w-4 h-4 text-[#17BEFF]" aria-label={a.companies.verified} />
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="p-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openModal(c)}
                        className="min-h-[36px] px-3 rounded-full border border-[var(--border-subtle)] text-xs font-bold"
                      >
                        {a.common.edit}
                      </button>
                      <button
                        type="button"
                        aria-label={a.common.delete}
                        onClick={() => void handleDelete(c.id)}
                        className="w-9 h-9 rounded-full border border-[#FF5C7A]/40 text-[#FF5C7A] inline-flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4 bg-[#020F4A]/75"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-[460px] rounded-[24px] border border-[var(--border-strong)] bg-[var(--bg-surface-solid)] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">
                {editing ? a.common.edit : a.companies.newBtn}
              </h2>
              <button
                type="button"
                aria-label={a.common.close}
                onClick={() => setModalOpen(false)}
                className="w-10 h-10 rounded-full border border-[var(--border-subtle)] inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="block">
              <span className="text-xs font-bold text-[var(--text-muted)]">Name*</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-[var(--text-muted)]">{a.companies.website}</span>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://"
                className="mt-1 w-full min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-[var(--text-muted)]">{a.companies.logo} URL</span>
              <input
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                className="mt-1 w-full min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
              />
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#17BEFF] cursor-pointer">
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>{a.vacancies.uploadLogo}</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleLogoUpload(file);
                }}
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-bold">
              <input
                type="checkbox"
                checked={verified}
                onChange={(e) => setVerified(e.target.checked)}
              />
              {a.companies.verified}
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[44px] px-5 rounded-full border border-[var(--border-subtle)] text-xs font-bold"
              >
                {a.common.cancel}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] px-6 rounded-full bg-[#17BEFF] text-[#020F4A] text-xs font-extrabold disabled:opacity-50"
              >
                {saving ? a.common.loading : a.common.save}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
