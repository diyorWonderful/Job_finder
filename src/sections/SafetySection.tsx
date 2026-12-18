import React from 'react';
import { motion } from 'motion/react';
import { useI18n } from '../i18n';
import { useMotionMode } from '../motion/MotionProvider';

export const SafetySection: React.FC = () => {
  const { t } = useI18n();
  const { isReduced } = useMotionMode();

  return (
    <section
      id="safety"
      data-section="safety"
      className="section-scrim py-20 sm:py-28 px-4 sm:px-8 border-t border-[var(--border-subtle)]"
    >
      <div className="mx-auto max-w-[1160px]">
        <div className="flex flex-col md:flex-row md:items-center gap-6 md:gap-10">
          {/* Shield with one-time drawn checkmark (no looping animation) */}
          <div className="w-20 h-20 rounded-[20px] border border-[#22D3A0]/40 bg-[#22D3A0]/10 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 64 64" className="w-12 h-12" fill="none" aria-hidden="true">
              <path
                d="M32 6L52 14V30C52 43.5 43.5 54 32 58C20.5 54 12 43.5 12 30V14L32 6Z"
                stroke="#22D3A0"
                strokeWidth="3"
                fill="rgba(34,211,160,0.08)"
              />
              <motion.path
                d="M22 32.5L29 39.5L43 24.5"
                stroke="#22D3A0"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={isReduced ? false : { pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: isReduced ? 0 : 0.65, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>
          </div>

          <div>
            <h2 className="display-section text-[var(--text-primary)]">{t.safety.title}</h2>
            <p className="mt-2.5 text-base sm:text-lg text-[var(--text-secondary)] max-w-[62ch]">
              {t.safety.subtitle}
            </p>
          </div>
        </div>

        {/* Quiet hairline grid of 8 real measures */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-4">
          {t.safety.measures.map((m) => (
            <div
              key={m.title}
              className="p-6 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
            >
              <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                {m.title}
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                {m.desc}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-6 text-sm font-medium text-[var(--text-muted)]">
          {t.safety.footerDisclaimer}
        </p>
      </div>
    </section>
  );
};
