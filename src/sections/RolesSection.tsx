import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useI18n } from '../i18n';
import { useMotionMode } from '../motion/MotionProvider';
import { LiquidGlass } from '../components/LiquidGlass';

type RoleKey = 'executor' | 'client' | 'mentor' | 'parent';

export const RolesSection: React.FC = () => {
  const { t } = useI18n();
  const { isReduced } = useMotionMode();
  const [role, setRole] = useState<RoleKey>('executor');

  useEffect(() => {
    const onSelectRole = (ev: Event) => {
      const next = (ev as CustomEvent<RoleKey>).detail;
      if (next === 'executor' || next === 'client' || next === 'mentor' || next === 'parent') {
        setRole(next);
      }
    };
    window.addEventListener('jf:select-role', onSelectRole);
    return () => window.removeEventListener('jf:select-role', onSelectRole);
  }, []);

  const tabs: { key: RoleKey; label: string }[] = [
    { key: 'executor', label: t.roles.tabs.executor },
    { key: 'client', label: t.roles.tabs.client },
    { key: 'mentor', label: t.roles.tabs.mentor },
    { key: 'parent', label: t.roles.tabs.parent },
  ];

  const activeData = t.roles.content[role];

  return (
    <section
      id="roles"
      className="py-20 sm:py-24 px-4 sm:px-8 border-t border-[var(--border-subtle)]"
    >
      <div className="mx-auto max-w-[1100px]">
        <h2 className="display-section text-[var(--text-primary)]">{t.roles.title}</h2>
        <p className="mt-3 text-base sm:text-lg text-[var(--text-secondary)] max-w-[58ch]">
          {t.roles.subtitle}
        </p>

        {/* Pill Tab Switcher */}
        <div
          role="tablist"
          aria-label={t.roles.title}
          className="mt-8 inline-flex flex-wrap gap-1.5 p-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        >
          {tabs.map((tab) => {
            const active = role === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRole(tab.key)}
                className={`relative px-4 sm:px-5 py-2.5 min-h-[44px] rounded-full text-sm font-bold whitespace-nowrap transition-colors ${
                  active ? 'text-[#020F4A]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="roles-active-pill"
                    transition={{ duration: isReduced ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0 rounded-full bg-[#17BEFF]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Morphing Content Panel */}
        <motion.div
          key={role}
          initial={isReduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: isReduced ? 0 : 0.22 }}
          className="mt-6"
        >
          <LiquidGlass radius={24} className="p-6 sm:p-9">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className={role === 'parent' ? 'lg:col-span-7' : 'lg:col-span-12'}>
                <h3 className="text-2xl font-extrabold text-[var(--text-primary)]">
                  {activeData.headline}
                </h3>
                <ul className="mt-5 space-y-3.5">
                  {activeData.points.map((pt) => (
                    <li
                      key={pt}
                      className="text-base text-[var(--text-secondary)] leading-relaxed flex items-start gap-3"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-2 w-2 h-2 rounded-full bg-[#17BEFF] shrink-0"
                      />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {role === 'parent' && (
                <div
                  data-testid="parent-readonly-mockup"
                  className="lg:col-span-5 p-5 rounded-[18px] border border-[var(--border-strong)] bg-[var(--bg-page)]"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-[#17BEFF]">
                    {t.roles.content.parent.mockupTitle}
                  </p>
                  <dl className="mt-4 space-y-3">
                    {t.roles.content.parent.mockupRows.map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between gap-3 pb-2.5 border-b border-[var(--border-subtle)] last:border-b-0 last:pb-0 text-sm"
                      >
                        <dt className="text-[var(--text-muted)]">{row.label}</dt>
                        <dd className="font-bold text-[var(--text-primary)] text-right">
                          {row.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
          </LiquidGlass>
        </motion.div>
      </div>
    </section>
  );
};
