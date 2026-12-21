import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  deleteFaqItem,
  fetchFaqItems,
  fetchSiteSettings,
  upsertFaqItem,
  upsertSiteSetting,
} from '../../api/admin';
import { useI18n } from '../../i18n';
import { getAdminDict } from '../../i18n/admin';
import { translateDbError } from '../../lib/dbErrors';
import type { FaqItem } from '../../types/db';

export const AdminContent: React.FC = () => {
  const { lang } = useI18n();
  const a = getAdminDict(lang);

  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [betaRu, setBetaRu] = useState('');
  const [betaUz, setBetaUz] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Quick add FAQ
  const [qRu, setQRu] = useState('');
  const [aRu, setARu] = useState('');
  const [qUz, setQUz] = useState('');
  const [aUz, setAUz] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [faqRows, settings] = await Promise.all([fetchFaqItems(), fetchSiteSettings()]);
      setFaqs(faqRows);
      const rawRu = settings.find((s) => s.key === 'beta_status_ru')?.value;
      const rawUz = settings.find((s) => s.key === 'beta_status_uz')?.value;
      setBetaRu(typeof rawRu === 'string' ? rawRu : '');
      setBetaUz(typeof rawUz === 'string' ? rawUz : '');
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleSaveBeta = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('');
    setError('');
    try {
      await Promise.all([
        upsertSiteSetting('beta_status_ru', betaRu),
        upsertSiteSetting('beta_status_uz', betaUz),
      ]);
      setNotice(a.settings.saveSuccess);
    } catch (err) {
      setError(translateDbError(err, lang));
    }
  };

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await upsertFaqItem({
        question_ru: qRu.trim(),
        answer_ru: aRu.trim(),
        question_uz: qUz.trim() || null,
        answer_uz: aUz.trim() || null,
        sort_order: faqs.length + 1,
        published: true,
      });
      setQRu('');
      setARu('');
      setQUz('');
      setAUz('');
      await reload();
    } catch (err) {
      setError(translateDbError(err, lang));
    }
  };

  const handleDeleteFaq = async (id: string) => {
    if (!window.confirm(a.common.confirmDangerTitle)) return;
    try {
      await deleteFaqItem(id);
      await reload();
    } catch (err) {
      setError(translateDbError(err, lang));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">{a.content.title}</h1>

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
        <>
          <form
            onSubmit={handleSaveBeta}
            className="p-6 rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] space-y-4"
          >
            <h2 className="text-lg font-extrabold">{a.content.betaStatusTitle}</h2>
            <label className="block">
              <span className="text-xs font-bold text-[var(--text-muted)]">RU</span>
              <input
                value={betaRu}
                onChange={(e) => setBetaRu(e.target.value)}
                className="mt-1 w-full min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-[var(--text-muted)]">UZ</span>
              <input
                value={betaUz}
                onChange={(e) => setBetaUz(e.target.value)}
                className="mt-1 w-full min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
              />
            </label>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-full bg-[#17BEFF] text-[#020F4A] text-xs font-extrabold"
            >
              {a.common.save}
            </button>
          </form>

          <section className="p-6 rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] space-y-4">
            <h2 className="text-lg font-extrabold">{a.content.faqTitle}</h2>

            <div className="space-y-2.5">
              {faqs.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">{a.common.empty}</p>
              ) : (
                faqs.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] flex items-start justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-sm">{item.question_ru}</p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">{item.answer_ru}</p>
                    </div>
                    <button
                      type="button"
                      aria-label={a.common.delete}
                      onClick={() => void handleDeleteFaq(item.id)}
                      className="w-9 h-9 rounded-full border border-[#FF5C7A]/40 text-[#FF5C7A] inline-flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddFaq} className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={qRu}
                  onChange={(e) => setQRu(e.target.value)}
                  placeholder="Вопрос (RU)"
                  className="min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
                />
                <input
                  value={qUz}
                  onChange={(e) => setQUz(e.target.value)}
                  placeholder="Savol (UZ)"
                  className="min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
                />
                <textarea
                  required
                  rows={2}
                  value={aRu}
                  onChange={(e) => setARu(e.target.value)}
                  placeholder="Ответ (RU)"
                  className="px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
                />
                <textarea
                  rows={2}
                  value={aUz}
                  onChange={(e) => setAUz(e.target.value)}
                  placeholder="Javob (UZ)"
                  className="px-3 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm"
                />
              </div>
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-full bg-[#0A63FF] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{a.content.newFaqBtn}</span>
              </button>
            </form>
          </section>
        </>
      )}
    </div>
  );
};
