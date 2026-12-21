import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Copy, Download, Plus, Trash2, Upload, X } from 'lucide-react';
import { fetchCompanies } from '../../api/admin';
import {
  bulkUpdateVacancyStatus,
  checkSlugUnique,
  createVacancy,
  duplicateVacancy,
  fetchAllVacanciesAdmin,
  updateVacancy,
  uploadCompanyLogo,
} from '../../api/vacancies';
import { useI18n } from '../../i18n';
import { getAdminDict } from '../../i18n/admin';
import { getPlatformDict } from '../../i18n/platform';
import { translateDbError } from '../../lib/dbErrors';
import {
  exportRowsToCsv,
  formatSalaryRange,
  formatShortDate,
  slugifyTitle,
} from '../../lib/formatters';
import type {
  Company,
  EmploymentType,
  VacancyInput,
  VacancyStatus,
  VacancyWithCompany,
  WorkFormat,
} from '../../types/db';

const PAGE_SIZE = 10;

const EMPTY_FORM: VacancyInput = {
  slug: '',
  company_id: null,
  title_ru: '',
  title_uz: '',
  summary_ru: '',
  summary_uz: '',
  description_ru: '',
  description_uz: '',
  requirements_ru: '',
  requirements_uz: '',
  conditions_ru: '',
  conditions_uz: '',
  work_format: 'remote',
  employment_type: 'project',
  city: '',
  salary_min: null,
  salary_max: null,
  salary_currency: 'UZS',
  salary_visible: false,
  category: '',
  tags: [],
  min_age: 18,
  status: 'draft',
  is_demo: false,
  valid_through: '',
};

export const AdminVacancies: React.FC = () => {
  const { lang } = useI18n();
  const a = getAdminDict(lang);
  const p = getPlatformDict(lang);

  const [items, setItems] = useState<VacancyWithCompany[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<VacancyStatus | 'all'>('all');
  const [page, setPage] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [undoState, setUndoState] = useState<{ id: string; prevStatus: VacancyStatus } | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formTab, setFormTab] = useState<'edit' | 'preview'>('edit');
  const [previewLang, setPreviewLang] = useState<'ru' | 'uz'>('ru');
  const [form, setForm] = useState<VacancyInput>(EMPTY_FORM);
  const [tagsText, setTagsText] = useState('');
  const [slugStatus, setSlugStatus] = useState<'idle' | 'ok' | 'busy'>('idle');
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [vRows, cRows] = await Promise.all([fetchAllVacanciesAdmin(), fetchCompanies()]);
      setItems(vRows);
      setCompanies(cRows);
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
    return items.filter((v) => {
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (!q) return true;
      return (
        v.title_ru.toLowerCase().includes(q) ||
        (v.title_uz || '').toLowerCase().includes(q) ||
        v.slug.toLowerCase().includes(q) ||
        (v.company?.name || '').toLowerCase().includes(q)
      );
    });
  }, [items, query, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const checkedIds = Object.entries(selectedIds)
    .filter(([, checked]) => checked)
    .map(([id]) => id);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setTagsText('');
    setSlugStatus('idle');
    setFormTab('edit');
    setModalOpen(true);
  };

  const openEdit = (v: VacancyWithCompany) => {
    setEditingId(v.id);
    setForm({
      slug: v.slug,
      company_id: v.company_id,
      title_ru: v.title_ru,
      title_uz: v.title_uz || '',
      summary_ru: v.summary_ru || '',
      summary_uz: v.summary_uz || '',
      description_ru: v.description_ru,
      description_uz: v.description_uz || '',
      requirements_ru: v.requirements_ru || '',
      requirements_uz: v.requirements_uz || '',
      conditions_ru: v.conditions_ru || '',
      conditions_uz: v.conditions_uz || '',
      work_format: v.work_format,
      employment_type: v.employment_type,
      city: v.city || '',
      salary_min: v.salary_min,
      salary_max: v.salary_max,
      salary_currency: v.salary_currency || 'UZS',
      salary_visible: v.salary_visible,
      category: v.category || '',
      tags: Array.isArray(v.tags) ? v.tags : [],
      min_age: v.min_age,
      status: v.status,
      is_demo: v.is_demo,
      valid_through: v.valid_through ? v.valid_through.slice(0, 10) : '',
    });
    setTagsText(Array.isArray(v.tags) ? v.tags.join(', ') : '');
    setSlugStatus('ok');
    setFormTab('edit');
    setModalOpen(true);
  };

  const handleCheckSlug = async (slug: string) => {
    const clean = slug.trim();
    if (!clean) {
      setSlugStatus('idle');
      return;
    }
    try {
      const unique = await checkSlugUnique(clean, editingId ?? undefined);
      setSlugStatus(unique ? 'ok' : 'busy');
    } catch {
      setSlugStatus('idle');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const tags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const payload: VacancyInput = {
        ...form,
        slug: form.slug.trim() || slugifyTitle(form.title_ru),
        tags,
        valid_through: form.valid_through ? new Date(form.valid_through).toISOString() : null,
      };
      if (editingId) {
        await updateVacancy(editingId, payload);
      } else {
        await createVacancy(payload);
      }
      setModalOpen(false);
      await reload();
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveWithUndo = async (v: VacancyWithCompany) => {
    setError('');
    try {
      const prevStatus = v.status;
      await updateVacancy(v.id, { status: 'archived' });
      setUndoState({ id: v.id, prevStatus });
      await reload();
    } catch (err) {
      setError(translateDbError(err, lang));
    }
  };

  const handleUndo = async () => {
    if (!undoState) return;
    try {
      await updateVacancy(undoState.id, { status: undoState.prevStatus });
      setUndoState(null);
      await reload();
    } catch (err) {
      setError(translateDbError(err, lang));
    }
  };

  const handleBulk = async (status: VacancyStatus) => {
    if (checkedIds.length === 0) return;
    if (status === 'archived' && !window.confirm(a.common.confirmDangerTitle)) return;
    try {
      await bulkUpdateVacancyStatus(checkedIds, status);
      setSelectedIds({});
      await reload();
    } catch (err) {
      setError(translateDbError(err, lang));
    }
  };

  const handleDuplicate = async (v: VacancyWithCompany) => {
    try {
      await duplicateVacancy(v);
      await reload();
    } catch (err) {
      setError(translateDbError(err, lang));
    }
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      'vacancies.csv',
      ['id', 'slug', 'title_ru', 'company', 'status', 'work_format', 'city', 'salary_visible', 'is_demo', 'valid_through'],
      filtered.map((v) => [
        v.id,
        v.slug,
        v.title_ru,
        v.company?.name || '',
        v.status,
        v.work_format,
        v.city || '',
        v.salary_visible,
        v.is_demo,
        v.valid_through || '',
      ])
    );
  };

  const handleQuickLogoUpload = async (file: File) => {
    try {
      const url = await uploadCompanyLogo(file);
      window.alert(`URL: ${url}`);
    } catch (err) {
      setError(translateDbError(err, lang));
    }
  };

  const previewTitle = previewLang === 'uz' ? form.title_uz || form.title_ru : form.title_ru;
  const previewDesc =
    previewLang === 'uz' ? form.description_uz || form.description_ru : form.description_ru;
  const previewSalary = formatSalaryRange(
    form.salary_min,
    form.salary_max,
    form.salary_currency,
    form.salary_visible,
    previewLang
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{a.vacancies.title}</h1>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[44px] px-4 rounded-full border border-[var(--border-subtle)] text-xs sm:text-sm font-bold inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{a.common.exportCsv}</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[44px] px-5 rounded-full bg-[#17BEFF] text-[#020F4A] text-xs sm:text-sm font-extrabold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{a.vacancies.newBtn}</span>
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="p-3.5 rounded-[12px] border border-[#FF5C7A]/50 bg-[#FF5C7A]/10 text-sm font-semibold">
          {error}
        </p>
      )}

      {undoState && (
        <div
          role="status"
          aria-live="polite"
          className="p-3.5 rounded-[12px] border border-[#17BEFF]/50 bg-[#17BEFF]/12 flex items-center justify-between gap-3 text-sm"
        >
          <span>{a.common.archivedToast}</span>
          <button
            type="button"
            onClick={() => void handleUndo()}
            className="min-h-[36px] px-4 rounded-full bg-[#17BEFF] text-[#020F4A] text-xs font-extrabold"
          >
            {a.common.undo}
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(0);
          }}
          placeholder={a.common.search}
          className="min-h-[44px] px-4 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] text-sm w-full sm:w-64"
        />
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as VacancyStatus | 'all');
            setPage(0);
          }}
          className="min-h-[44px] px-4 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] text-sm"
        >
          <option value="all">{p.common.all}</option>
          <option value="draft">{a.dashboard.draft}</option>
          <option value="published">{a.dashboard.published}</option>
          <option value="archived">{a.dashboard.archived}</option>
        </select>

        {checkedIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <span className="text-xs font-bold text-[var(--text-muted)]">
              {a.vacancies.bulkLabel} {checkedIds.length}
            </span>
            <button
              type="button"
              onClick={() => void handleBulk('published')}
              className="min-h-[38px] px-3 rounded-full bg-[#22D3A0]/20 text-xs font-bold"
            >
              {a.vacancies.publish}
            </button>
            <button
              type="button"
              onClick={() => void handleBulk('draft')}
              className="min-h-[38px] px-3 rounded-full border border-[var(--border-subtle)] text-xs font-bold"
            >
              {a.vacancies.draft}
            </button>
            <button
              type="button"
              onClick={() => void handleBulk('archived')}
              className="min-h-[38px] px-3 rounded-full border border-[#FF5C7A]/50 text-xs font-bold text-[#FF5C7A]"
            >
              {a.vacancies.archive}
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="jf-skeleton h-64 rounded-[16px]" />
      ) : filtered.length === 0 ? (
        <p className="p-8 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] text-sm text-[var(--text-muted)] text-center">
          {a.common.empty}
        </p>
      ) : (
        <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
              <tr>
                <th className="p-3 w-10">
                  <span className="sr-only">Select</span>
                </th>
                <th className="p-3">{a.vacancies.title}</th>
                <th className="p-3">{a.companies.title}</th>
                <th className="p-3">Status</th>
                <th className="p-3">{p.jobs.validUntil}</th>
                <th className="p-3 text-right">{a.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {pageRows.map((v) => (
                <tr key={v.id}>
                  <td className="p-3">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedIds[v.id])}
                      onChange={(e) =>
                        setSelectedIds((prev) => ({ ...prev, [v.id]: e.target.checked }))
                      }
                      aria-label={v.title_ru}
                      className="w-4 h-4"
                    />
                  </td>
                  <td className="p-3">
                    <p className="font-bold">{v.title_ru}</p>
                    <p className="text-xs text-[var(--text-muted)] font-mono">
                      /{v.slug} {v.is_demo ? `· ${p.common.exampleBadge}` : ''}
                    </p>
                  </td>
                  <td className="p-3 text-xs">{v.company?.name || '—'}</td>
                  <td className="p-3">
                    <span className="px-2.5 py-1 rounded-full border border-[var(--border-subtle)] text-xs font-bold">
                      {v.status}
                    </span>
                  </td>
                  <td className="p-3 text-xs tabular-nums">
                    {formatShortDate(v.valid_through, lang)}
                  </td>
                  <td className="p-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(v)}
                        className="min-h-[36px] px-3 rounded-full border border-[var(--border-subtle)] text-xs font-bold"
                      >
                        {a.common.edit}
                      </button>
                      <button
                        type="button"
                        aria-label={a.vacancies.duplicate}
                        onClick={() => void handleDuplicate(v)}
                        className="w-9 h-9 rounded-full border border-[var(--border-subtle)] inline-flex items-center justify-center"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      {v.status !== 'archived' && (
                        <button
                          type="button"
                          aria-label={a.vacancies.archive}
                          onClick={() => void handleArchiveWithUndo(v)}
                          className="w-9 h-9 rounded-full border border-[#FF5C7A]/40 text-[#FF5C7A] inline-flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-xs font-bold">
          <button
            type="button"
            disabled={page === 0}
            onClick={() => setPage((x) => Math.max(0, x - 1))}
            className="min-h-[40px] px-3 rounded-full border border-[var(--border-subtle)] disabled:opacity-40"
          >
            {a.common.prev}
          </button>
          <span className="tabular-nums">
            {a.common.page} {page + 1} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page + 1 >= totalPages}
            onClick={() => setPage((x) => Math.min(totalPages - 1, x + 1))}
            className="min-h-[40px] px-3 rounded-full border border-[var(--border-subtle)] disabled:opacity-40"
          >
            {a.common.next}
          </button>
        </div>
      )}

      {/* Vacancy Modal (Form + Visitor Preview) */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4 bg-[#020F4A]/75"
        >
          <div className="w-full max-w-[780px] max-h-[90vh] overflow-y-auto rounded-[24px] border border-[var(--border-strong)] bg-[var(--bg-surface-solid)] p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-extrabold">
                {editingId ? a.common.edit : a.vacancies.newBtn}
              </h2>
              <button
                type="button"
                aria-label={a.common.close}
                onClick={() => setModalOpen(false)}
                className="w-10 h-10 rounded-full border border-[var(--border-subtle)] inline-flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setFormTab('edit')}
                className={`min-h-[40px] px-4 rounded-full text-xs font-bold ${
                  formTab === 'edit' ? 'bg-[#0A63FF] text-white' : 'border border-[var(--border-subtle)]'
                }`}
              >
                {a.vacancies.formTabEdit}
              </button>
              <button
                type="button"
                onClick={() => setFormTab('preview')}
                className={`min-h-[40px] px-4 rounded-full text-xs font-bold ${
                  formTab === 'preview' ? 'bg-[#0A63FF] text-white' : 'border border-[var(--border-subtle)]'
                }`}
              >
                {a.vacancies.formTabPreview}
              </button>
            </div>

            {formTab === 'preview' ? (
              <div className="p-6 rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-page)] space-y-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewLang('ru')}
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      previewLang === 'ru' ? 'bg-[#17BEFF] text-[#020F4A]' : 'border border-[var(--border-subtle)]'
                    }`}
                  >
                    RU
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLang('uz')}
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      previewLang === 'uz' ? 'bg-[#17BEFF] text-[#020F4A]' : 'border border-[var(--border-subtle)]'
                    }`}
                  >
                    UZ
                  </button>
                </div>
                {form.is_demo && (
                  <span className="inline-block px-2.5 py-0.5 rounded-full border border-[#17BEFF]/50 text-xs font-bold text-[#17BEFF]">
                    {p.common.exampleBadge}
                  </span>
                )}
                <h3 className="text-2xl font-extrabold">{previewTitle || '—'}</h3>
                {previewSalary && (
                  <p className="text-lg font-extrabold text-[#17BEFF]">{previewSalary}</p>
                )}
                <p className="text-sm text-[var(--text-secondary)] whitespace-pre-line">
                  {previewDesc || '—'}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSave} className="space-y-4 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-bold text-[var(--text-muted)]">Название (RU)*</span>
                    <input
                      required
                      value={form.title_ru}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm((f) => ({
                          ...f,
                          title_ru: val,
                          slug: editingId ? f.slug : slugifyTitle(val),
                        }));
                      }}
                      className="mt-1 w-full min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-[var(--text-muted)]">Nomi (UZ)</span>
                    <input
                      value={form.title_uz || ''}
                      onChange={(e) => setForm((f) => ({ ...f, title_uz: e.target.value }))}
                      className="mt-1 w-full min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-bold text-[var(--text-muted)]">Slug*</span>
                    <div className="mt-1 flex gap-2">
                      <input
                        required
                        value={form.slug}
                        onChange={(e) => {
                          setForm((f) => ({ ...f, slug: e.target.value }));
                          setSlugStatus('idle');
                        }}
                        onBlur={() => void handleCheckSlug(form.slug)}
                        className="flex-1 min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)] font-mono text-xs"
                      />
                    </div>
                    {slugStatus === 'ok' && (
                      <span className="text-[11px] font-bold text-[#22D3A0]">{a.vacancies.slugCheckOk}</span>
                    )}
                    {slugStatus === 'busy' && (
                      <span className="text-[11px] font-bold text-[#FF5C7A]">{a.vacancies.slugCheckBusy}</span>
                    )}
                  </label>

                  <label className="block">
                    <span className="text-xs font-bold text-[var(--text-muted)]">{a.companies.title}</span>
                    <select
                      value={form.company_id || ''}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, company_id: e.target.value || null }))
                      }
                      className="mt-1 w-full min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    >
                      <option value="">—</option>
                      {companies.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-bold text-[var(--text-muted)]">Описание (RU)*</span>
                    <textarea
                      required
                      rows={4}
                      value={form.description_ru}
                      onChange={(e) => setForm((f) => ({ ...f, description_ru: e.target.value }))}
                      className="mt-1 w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-[var(--text-muted)]">Tavsif (UZ)</span>
                    <textarea
                      rows={4}
                      value={form.description_uz || ''}
                      onChange={(e) => setForm((f) => ({ ...f, description_uz: e.target.value }))}
                      className="mt-1 w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-bold text-[var(--text-muted)]">Требования (RU)</span>
                    <textarea
                      rows={2}
                      value={form.requirements_ru || ''}
                      onChange={(e) => setForm((f) => ({ ...f, requirements_ru: e.target.value }))}
                      className="mt-1 w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-[var(--text-muted)]">Условия (RU)</span>
                    <textarea
                      rows={2}
                      value={form.conditions_ru || ''}
                      onChange={(e) => setForm((f) => ({ ...f, conditions_ru: e.target.value }))}
                      className="mt-1 w-full px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <label className="block">
                    <span className="text-xs font-bold text-[var(--text-muted)]">{p.jobs.formatLabel}</span>
                    <select
                      value={form.work_format}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, work_format: e.target.value as WorkFormat }))
                      }
                      className="mt-1 w-full min-h-[44px] px-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    >
                      <option value="remote">{p.workFormats.remote}</option>
                      <option value="office">{p.workFormats.office}</option>
                      <option value="hybrid">{p.workFormats.hybrid}</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-[var(--text-muted)]">{p.jobs.typeLabel}</span>
                    <select
                      value={form.employment_type}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, employment_type: e.target.value as EmploymentType }))
                      }
                      className="mt-1 w-full min-h-[44px] px-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    >
                      <option value="full">{p.employmentTypes.full}</option>
                      <option value="part">{p.employmentTypes.part}</option>
                      <option value="project">{p.employmentTypes.project}</option>
                      <option value="internship">{p.employmentTypes.internship}</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-[var(--text-muted)]">{p.jobs.cityLabel}</span>
                    <input
                      value={form.city || ''}
                      onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                      className="mt-1 w-full min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-[var(--text-muted)]">Status</span>
                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, status: e.target.value as VacancyStatus }))
                      }
                      className="mt-1 w-full min-h-[44px] px-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    >
                      <option value="draft">{a.dashboard.draft}</option>
                      <option value="published">{a.dashboard.published}</option>
                      <option value="archived">{a.dashboard.archived}</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <label className="block">
                    <span className="text-xs font-bold text-[var(--text-muted)]">Salary min</span>
                    <input
                      type="number"
                      value={form.salary_min ?? ''}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          salary_min: e.target.value ? Number(e.target.value) : null,
                        }))
                      }
                      className="mt-1 w-full min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-[var(--text-muted)]">Salary max</span>
                    <input
                      type="number"
                      value={form.salary_max ?? ''}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          salary_max: e.target.value ? Number(e.target.value) : null,
                        }))
                      }
                      className="mt-1 w-full min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-[var(--text-muted)]">Min age</span>
                    <input
                      type="number"
                      min={14}
                      max={21}
                      value={form.min_age}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, min_age: Number(e.target.value) || 18 }))
                      }
                      className="mt-1 w-full min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-[var(--text-muted)]">{p.jobs.validUntil}</span>
                    <input
                      type="date"
                      value={form.valid_through || ''}
                      onChange={(e) => setForm((f) => ({ ...f, valid_through: e.target.value }))}
                      className="mt-1 w-full min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-bold text-[var(--text-muted)]">{p.jobs.categoryLabel}</span>
                    <input
                      value={form.category || ''}
                      onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                      className="mt-1 w-full min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-[var(--text-muted)]">Tags (comma separated)</span>
                    <input
                      value={tagsText}
                      onChange={(e) => setTagsText(e.target.value)}
                      className="mt-1 w-full min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-5 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-bold">
                    <input
                      type="checkbox"
                      checked={form.salary_visible}
                      onChange={(e) => setForm((f) => ({ ...f, salary_visible: e.target.checked }))}
                    />
                    salary_visible
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-bold">
                    <input
                      type="checkbox"
                      checked={form.is_demo}
                      onChange={(e) => setForm((f) => ({ ...f, is_demo: e.target.checked }))}
                    />
                    is_demo ({p.common.exampleBadge})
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
                        if (file) void handleQuickLogoUpload(file);
                      }}
                    />
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="min-h-[44px] px-5 rounded-full border border-[var(--border-subtle)] text-xs font-bold"
                  >
                    {a.common.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={saving || slugStatus === 'busy'}
                    className="min-h-[44px] px-6 rounded-full bg-[#17BEFF] text-[#020F4A] text-xs font-extrabold disabled:opacity-50"
                  >
                    {saving ? a.common.loading : a.common.save}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
