import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Plus, Search, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { useMotionMode } from '../motion/MotionProvider';
import { matchesSearchQuery } from '../utils/search';
import { analyzeTextSafety } from '../utils/scan';
import { LiquidGlass } from '../components/LiquidGlass';
import { TiltCard } from '../components/TiltCard';

type CategoryKey = 'all' | 'design' | 'translate' | 'code' | 'review';
type CardCategory = Exclude<CategoryKey, 'all'>;

interface BoardCard {
  id: string;
  category: CardCategory;
  title: string;
  summary: string;
  meta: string;
  tags: readonly string[];
  isNew?: boolean;
}

export const RequestBoardSection: React.FC = () => {
  const { lang, t } = useI18n();
  const { isReduced } = useMotionMode();

  const [category, setCategory] = useState<CategoryKey>('all');
  const [query, setQuery] = useState('');
  const [customCards, setCustomCards] = useState<BoardCard[]>([]);
  const [respondedIds, setRespondedIds] = useState<Record<string, boolean>>({});

  // 4-step Bottom-Sheet Wizard state
  const [sheetOpen, setSheetOpen] = useState(false);
  const wizardTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSheetOpen(false);
        wizardTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sheetOpen]);

  const closeWizard = () => {
    setSheetOpen(false);
    wizardTriggerRef.current?.focus();
  };
  const [step, setStep] = useState(0);
  const [draftCat, setDraftCat] = useState<CardCategory>('design');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDesc, setDraftDesc] = useState('');
  const [draftFormat, setDraftFormat] = useState(0);
  const [fieldError, setFieldError] = useState('');

  const allCards = useMemo<BoardCard[]>(() => {
    const seeded: BoardCard[] = t.board.initialCards.map((c) => ({ ...c }));
    return [...customCards, ...seeded];
  }, [customCards, t.board.initialCards]);

  const filteredCards = useMemo(() => {
    return allCards.filter((card) => {
      if (category !== 'all' && card.category !== category) return false;
      const catLabel = t.board.categories[card.category];
      return matchesSearchQuery(query, [
        card.title,
        card.summary,
        card.meta,
        catLabel,
        ...card.tags,
      ]);
    });
  }, [allCards, category, query, t.board.categories]);

  const wizardScan = useMemo(() => {
    return analyzeTextSafety(`${draftTitle} ${draftDesc}`);
  }, [draftTitle, draftDesc]);

  const resetWizard = () => {
    setStep(0);
    setDraftCat('design');
    setDraftTitle('');
    setDraftDesc('');
    setDraftFormat(0);
    setFieldError('');
  };

  const openWizard = () => {
    resetWizard();
    setSheetOpen(true);
  };

  const handleNextStep = () => {
    if (step === 1) {
      if (draftTitle.trim().length < 5 || draftDesc.trim().length < 12) {
        setFieldError(t.board.wizard.validationRequired);
        return;
      }
      setFieldError('');
    }
    setStep((s) => Math.min(3, s + 1));
  };

  const handlePublish = () => {
    if (wizardScan.blockedForBoard) return;
    const newCard: BoardCard = {
      id: `user-${Date.now()}`,
      category: draftCat,
      title: draftTitle.trim(),
      summary: draftDesc.trim(),
      meta: `${t.board.categories[draftCat]} · ${t.board.wizard.formatOptions[draftFormat]}`,
      tags: [draftCat, 'demo'],
      isNew: true,
    };
    setCustomCards((prev) => [newCard, ...prev]);
    setCategory('all');
    setQuery('');
    setSheetOpen(false);
    resetWizard();
  };

  const categories: { key: CategoryKey; label: string }[] = [
    { key: 'all', label: t.board.categories.all },
    { key: 'design', label: t.board.categories.design },
    { key: 'translate', label: t.board.categories.translate },
    { key: 'code', label: t.board.categories.code },
    { key: 'review', label: t.board.categories.review },
  ];

  return (
    <section
      id="board"
      data-section="board"
      className="section-scrim py-20 sm:py-28 px-4 sm:px-8 border-t border-[var(--border-subtle)]"
    >
      <div className="mx-auto max-w-[1240px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <h2 className="display-section text-[var(--text-primary)]">{t.board.title}</h2>
            <p className="mt-3 text-base sm:text-lg text-[var(--text-secondary)] max-w-[60ch]">
              {t.board.subtitle}
            </p>
          </div>
          <div className="lg:col-span-5">
            <TiltCard className="rounded-[20px] overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2">
              <img
                src="/brand/hero-requests-board.svg"
                alt={t.board.boardCaption}
                width={640}
                height={420}
                loading="lazy"
                decoding="async"
                className="w-full h-auto rounded-[14px]"
                referrerPolicy="no-referrer"
              />
            </TiltCard>
          </div>
        </div>

        {/* Search + Filter Bar + Create Request button */}
        <div className="mt-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label={t.board.title}>
            {categories.map((cat) => {
              const active = category === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat.key)}
                  className={`relative px-4 py-2 min-h-[44px] rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'text-[#020F4A]'
                      : 'text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="board-filter-pill"
                      transition={{ duration: isReduced ? 0 : 0.22 }}
                      className="absolute inset-0 rounded-full bg-[#17BEFF]"
                    />
                  )}
                  <span className="relative z-10">{cat.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 sm:w-72">
              <Search
                className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.board.searchPlaceholder}
                aria-label={t.board.searchPlaceholder}
                className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            <button
              ref={wizardTriggerRef}
              type="button"
              onClick={openWizard}
              data-testid="open-request-wizard"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-[#0A63FF] hover:bg-[#0A56F0] text-white text-sm font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t.board.createButton.replace(/^\+\s*/, '')}</span>
            </button>
          </div>
        </div>

        {/* Cards Grid */}
        {filteredCards.length === 0 ? (
          <div className="mt-8 p-10 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-center">
            <p className="text-base text-[var(--text-secondary)]">{t.board.emptyText}</p>
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                setQuery('');
              }}
              className="mt-4 px-5 py-2.5 min-h-[44px] rounded-full border border-[var(--border-strong)] text-sm font-semibold text-[var(--text-primary)]"
            >
              {t.board.resetFilters}
            </button>
          </div>
        ) : (
          <div
            data-testid="board-cards-grid"
            className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {filteredCards.map((card, index) => {
              const responded = Boolean(respondedIds[card.id]);
              const isHighlighted = index < 2;
              const inner = (
                <article
                  className={`h-full flex flex-col justify-between p-6 rounded-[20px] border transition-colors ${
                    card.isNew
                      ? 'border-[#17BEFF] shadow-[0_0_0_2px_rgba(23,190,255,0.28)]'
                      : 'border-[var(--border-subtle)]'
                  } ${isHighlighted ? '' : 'bg-[var(--bg-surface)]'}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--text-muted)]">
                      <span>{t.board.categories[card.category]}</span>
                      <span className="font-bold text-[#17BEFF]">{t.board.demoBadge}</span>
                    </div>
                    <h3 className="mt-2.5 text-lg font-bold text-[var(--text-primary)] leading-snug">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {card.summary}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex flex-col gap-3">
                    <p className="text-xs text-[var(--text-muted)]">{card.meta}</p>
                    <button
                      type="button"
                      onClick={() =>
                        setRespondedIds((prev) => ({ ...prev, [card.id]: true }))
                      }
                      className={`w-full min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors ${
                        responded
                          ? 'bg-[#22D3A0]/20 text-[#22D3A0] border border-[#22D3A0]/40'
                          : 'bg-[#0A63FF]/14 hover:bg-[#0A63FF] text-[var(--text-primary)] hover:text-white border border-[#0A63FF]/35'
                      }`}
                    >
                      {responded ? t.board.respondedToast : t.board.respondBtn}
                    </button>
                  </div>
                </article>
              );

              return (
                <motion.div
                  key={card.id}
                  layout={!isReduced}
                  initial={card.isNew && !isReduced ? { opacity: 0, y: -20 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28 }}
                >
                  <TiltCard className="h-full rounded-[20px]">
                    {isHighlighted ? (
                      <LiquidGlass radius={20} className="h-full">
                        {inner}
                      </LiquidGlass>
                    ) : (
                      inner
                    )}
                  </TiltCard>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom-Sheet 4-Step Wizard */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#020F4A]/70 p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wizard-title"
          data-testid="request-wizard-dialog"
        >
          <div className="w-full max-w-[620px] rounded-t-[28px] sm:rounded-[28px] border border-[var(--border-strong)] bg-[var(--bg-surface-solid)] p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[#17BEFF] tabular-nums">
                  {t.board.wizard.stepLabel} {step + 1} {t.board.wizard.ofLabel} 4 ·{' '}
                  {t.board.wizard.steps[step]}
                </p>
                <h3 id="wizard-title" className="mt-1 text-xl font-extrabold text-[var(--text-primary)]">
                  {t.board.wizard.sheetTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeWizard}
                aria-label={t.board.wizard.closeBtn}
                className="w-11 h-11 rounded-full border border-[var(--border-subtle)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Step 0: Category */}
            {step === 0 && (
              <div className="mt-6">
                <p className="text-sm font-semibold text-[var(--text-secondary)]">
                  {t.board.wizard.catPrompt}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {(['design', 'translate', 'code', 'review'] as CardCategory[]).map((ck) => (
                    <button
                      key={ck}
                      type="button"
                      onClick={() => setDraftCat(ck)}
                      className={`p-4 min-h-[52px] rounded-[14px] border text-left font-bold text-sm transition-colors ${
                        draftCat === ck
                          ? 'border-[#17BEFF] bg-[#17BEFF]/15 text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {t.board.categories[ck]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 1: Task Title & Description */}
            {step === 1 && (
              <div className="mt-6 flex flex-col gap-4">
                <div>
                  <label
                    htmlFor="wizard-input-title"
                    className="block text-sm font-semibold text-[var(--text-primary)]"
                  >
                    {t.board.wizard.titleLabel}
                  </label>
                  <input
                    id="wizard-input-title"
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder={t.board.wizard.titlePlaceholder}
                    className="mt-2 w-full min-h-[44px] px-4 py-2.5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="wizard-input-desc"
                    className="block text-sm font-semibold text-[var(--text-primary)]"
                  >
                    {t.board.wizard.descLabel}
                  </label>
                  <textarea
                    id="wizard-input-desc"
                    rows={4}
                    value={draftDesc}
                    onChange={(e) => setDraftDesc(e.target.value)}
                    placeholder={t.board.wizard.descPlaceholder}
                    className="mt-2 w-full px-4 py-3 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
                  />
                </div>
                {fieldError && (
                  <p className="text-sm font-semibold text-[#FF5C7A]">{fieldError}</p>
                )}
              </div>
            )}

            {/* Step 2: Format */}
            {step === 2 && (
              <div className="mt-6 flex flex-col gap-3">
                <p className="text-sm font-semibold text-[var(--text-secondary)]">
                  {t.board.wizard.formatLabel}
                </p>
                {t.board.wizard.formatOptions.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDraftFormat(idx)}
                    className={`p-4 min-h-[52px] rounded-[14px] border text-left text-sm font-semibold transition-colors ${
                      draftFormat === idx
                        ? 'border-[#17BEFF] bg-[#17BEFF]/15 text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {/* Step 3: Safety Pre-Check & Preview */}
            {step === 3 && (
              <div className="mt-6 flex flex-col gap-4">
                <p className="text-sm font-semibold text-[var(--text-secondary)]">
                  {t.board.wizard.previewLabel}
                </p>
                <div className="p-4 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-page)]">
                  <p className="text-xs font-bold text-[#17BEFF]">
                    {t.board.categories[draftCat]} · {t.board.demoBadge}
                  </p>
                  <p className="mt-1 text-base font-bold text-[var(--text-primary)]">
                    {draftTitle}
                  </p>
                  <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{draftDesc}</p>
                </div>

                {wizardScan.blockedForBoard ? (
                  <div
                    data-testid="wizard-safety-blocked"
                    className="p-4 rounded-[16px] border border-[#FF5C7A] bg-[#FF5C7A]/12"
                  >
                    <div className="flex items-center gap-2 text-sm font-extrabold text-[#FF5C7A]">
                      <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t.board.wizard.blockedTitle}</span>
                    </div>
                    <ul className="mt-3 space-y-2.5 text-sm text-[var(--text-primary)]">
                      {wizardScan.findings.map((f) => (
                        <li key={f.id}>
                          <p className="font-bold">{lang === 'uz' ? f.titleUz : f.titleRu}</p>
                          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                            {lang === 'uz' ? f.adviceUz : f.adviceRu}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div
                    data-testid="wizard-safety-ok"
                    className="p-4 rounded-[16px] border border-[#22D3A0]/60 bg-[#22D3A0]/12 flex items-start gap-2.5 text-sm font-semibold text-[#22D3A0]"
                  >
                    <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t.board.wizard.safePass}</span>
                  </div>
                )}
              </div>
            )}

            {/* Wizard Navigation */}
            <div className="mt-7 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => (step === 0 ? closeWizard() : setStep((s) => s - 1))}
                className="px-5 py-2.5 min-h-[44px] rounded-full border border-[var(--border-subtle)] text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {step === 0 ? t.board.wizard.closeBtn : t.board.wizard.backBtn}
              </button>

              {step < 3 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  data-testid="wizard-next-btn"
                  className="px-6 py-2.5 min-h-[44px] rounded-full bg-[#0A63FF] hover:bg-[#0A56F0] text-white text-sm font-bold"
                >
                  {t.board.wizard.nextBtn}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePublish}
                  disabled={wizardScan.blockedForBoard}
                  data-testid="wizard-publish-btn"
                  className="px-6 py-2.5 min-h-[44px] rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {t.board.wizard.publishBtn}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
