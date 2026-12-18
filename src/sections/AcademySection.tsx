import React, { useMemo, useState } from 'react';
import { useI18n } from '../i18n';

type CalcCat = 'design' | 'translate' | 'code' | 'texts';
type CalcComplexity = 'mini' | 'standard' | 'project';
type CalcUrgency = 'calm' | 'normal';

const BASE_MIN: Record<CalcCat, number> = {
  design: 8,
  translate: 6,
  code: 10,
  texts: 6,
};

const COMP_MULT: Record<CalcComplexity, { mult: number; hours: string }> = {
  mini: { mult: 1, hours: '1–2' },
  standard: { mult: 2.2, hours: '4–8' },
  project: { mult: 4.0, hours: '12–18' },
};

export const AcademySection: React.FC = () => {
  const { t } = useI18n();
  const [cat, setCat] = useState<CalcCat>('design');
  const [complexity, setComplexity] = useState<CalcComplexity>('standard');
  const [urgency, setUrgency] = useState<CalcUrgency>('calm');

  const estimate = useMemo(() => {
    const base = BASE_MIN[cat];
    const comp = COMP_MULT[complexity];
    const urgFactor = urgency === 'normal' ? 1.2 : 1.0;
    const min = Math.round(base * comp.mult * urgFactor);
    const max = Math.round(min * 1.45);
    return { min, max, hours: comp.hours };
  }, [cat, complexity, urgency]);

  return (
    <section
      id="academy"
      className="section-scrim py-20 sm:py-24 px-4 sm:px-8 border-t border-[var(--border-subtle)]"
    >
      <div className="mx-auto max-w-[1160px]">
        <h2 className="display-section text-[var(--text-primary)]">{t.academy.title}</h2>
        <p className="mt-3 text-base sm:text-lg text-[var(--text-secondary)] max-w-[62ch]">
          {t.academy.subtitle}
        </p>

        {/* 3 Academy materials */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
          {t.academy.materials.map((item) => (
            <article
              key={item.title}
              className="p-6 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col justify-between"
            >
              <div>
                <p className="text-xs font-bold text-[#17BEFF]">{item.tag}</p>
                <h3 className="mt-2.5 text-lg font-bold text-[var(--text-primary)] leading-snug">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </article>
          ))}
        </div>

        {/* Fair Price Calculator */}
        <div className="mt-8 p-6 sm:p-8 rounded-[24px] border border-[var(--border-strong)] bg-[var(--bg-surface)]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-extrabold text-[var(--text-primary)]">
                {t.academy.calc.title}
              </h3>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                {t.academy.calc.disclaimer}
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="calc-cat"
                className="block text-xs font-bold text-[var(--text-muted)] mb-2"
              >
                {t.academy.calc.categoryLabel}
              </label>
              <select
                id="calc-cat"
                value={cat}
                onChange={(e) => setCat(e.target.value as CalcCat)}
                className="w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm font-semibold text-[var(--text-primary)]"
              >
                {(Object.keys(t.academy.calc.categories) as CalcCat[]).map((k) => (
                  <option key={k} value={k}>
                    {t.academy.calc.categories[k]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="calc-comp"
                className="block text-xs font-bold text-[var(--text-muted)] mb-2"
              >
                {t.academy.calc.complexityLabel}
              </label>
              <select
                id="calc-comp"
                value={complexity}
                onChange={(e) => setComplexity(e.target.value as CalcComplexity)}
                className="w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm font-semibold text-[var(--text-primary)]"
              >
                {(Object.keys(t.academy.calc.complexities) as CalcComplexity[]).map((k) => (
                  <option key={k} value={k}>
                    {t.academy.calc.complexities[k]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="calc-urgency"
                className="block text-xs font-bold text-[var(--text-muted)] mb-2"
              >
                {t.academy.calc.urgencyLabel}
              </label>
              <select
                id="calc-urgency"
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as CalcUrgency)}
                className="w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm font-semibold text-[var(--text-primary)]"
              >
                {(Object.keys(t.academy.calc.urgencies) as CalcUrgency[]).map((k) => (
                  <option key={k} value={k}>
                    {t.academy.calc.urgencies[k]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[var(--text-muted)]">
                {t.academy.calc.resultLabel}
              </p>
              <p
                data-testid="fair-price-range"
                className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#17BEFF] tabular-nums"
              >
                {estimate.min} – {estimate.max} {t.academy.calc.currency}
              </p>
            </div>
            <div className="text-sm text-[var(--text-secondary)]">
              <span>{t.academy.calc.hoursLabel}: </span>
              <strong className="tabular-nums text-[var(--text-primary)]">
                {estimate.hours} {t.academy.calc.hoursUnit}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
