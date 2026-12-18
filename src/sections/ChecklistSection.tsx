import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { CONFIG } from '../config';
import { useI18n } from '../i18n';
import { useMotionMode } from '../motion/MotionProvider';
import { CountUp } from '../components/CountUp';

const STORAGE_KEY = 'jobfinder_7day_quests';

export const ChecklistSection: React.FC = () => {
  const { t } = useI18n();
  const { isReduced } = useMotionMode();
  const [checked, setChecked] = useState<boolean[]>(() => {
    if (typeof window === 'undefined') return Array(7).fill(false);
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === 7) {
          return parsed.map(Boolean);
        }
      }
    } catch {
      // ignore storage errors
    }
    return [true, true, false, false, false, false, false];
  });

  const celebratedRef = useRef(checked.every(Boolean));

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(checked));
    } catch {
      // ignore storage errors
    }
  }, [checked]);

  const completedCount = checked.filter(Boolean).length;
  const totalCount = t.checklist.quests.length;
  const pct = Math.round((completedCount / totalCount) * 100);

  const toggleQuest = (idx: number) => {
    setChecked((prev) => {
      const next = [...prev];
      next[idx] = !next[idx];
      const allDone = next.every(Boolean);
      if (allDone && !celebratedRef.current && !isReduced) {
        celebratedRef.current = true;
        confetti({
          particleCount: 55,
          spread: 64,
          origin: { y: 0.68 },
          colors: ['#17BEFF', '#6BE3FF', '#0A63FF', '#22D3A0'],
        });
      }
      return next;
    });
  };

  return (
    <section
      id="checklist"
      className="py-20 sm:py-24 px-4 sm:px-8 border-t border-[var(--border-subtle)]"
    >
      <div className="mx-auto max-w-[1040px]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-baseline gap-2.5">
              <CountUp
                value={CONFIG.counts.starterQuests}
                className="text-3xl font-extrabold text-[#17BEFF]"
              />
              <span className="text-sm font-semibold text-[var(--text-muted)]">
                {t.checklist.questsCountLabel}
              </span>
            </div>
            <h2 className="mt-1 display-section text-[var(--text-primary)]">
              {t.checklist.title}
            </h2>
          </div>
          <p className="text-base font-semibold text-[#22D3A0]">
            {t.checklist.subtitle}
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mt-8 p-6 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="flex items-center justify-between text-sm font-bold text-[var(--text-primary)]">
            <span>{t.checklist.progressLabel}</span>
            <span className="tabular-nums text-[#17BEFF]" data-testid="checklist-progress-text">
              {completedCount} / {totalCount} ({pct}%)
            </span>
          </div>
          <div className="mt-3 h-2.5 w-full rounded-full bg-[#0238B4]/25 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0A63FF] via-[#17BEFF] to-[#22D3A0] transition-[transform] duration-300 origin-left"
              style={{ transform: `scaleX(${completedCount / totalCount})` }}
            />
          </div>

          {completedCount === totalCount && (
            <p
              data-testid="checklist-complete-banner"
              className="mt-4 text-sm font-semibold text-[#22D3A0]"
            >
              {t.checklist.doneMessage}
            </p>
          )}
        </div>

        {/* Quest items */}
        <div className="mt-5 grid grid-cols-1 gap-3">
          {t.checklist.quests.map((q, idx) => {
            const isDone = checked[idx];
            return (
              <button
                key={q.day}
                type="button"
                role="checkbox"
                aria-checked={isDone}
                onClick={() => toggleQuest(idx)}
                className={`w-full text-left p-4 sm:p-5 min-h-[56px] rounded-[16px] border flex items-center gap-4 transition-colors ${
                  isDone
                    ? 'bg-[var(--bg-surface-elevated)] border-[#17BEFF]/50'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-7 h-7 rounded-[8px] border flex items-center justify-center shrink-0 transition-colors ${
                    isDone
                      ? 'bg-[#22D3A0] border-[#22D3A0] text-[#020F4A]'
                      : 'border-[var(--border-strong)] bg-transparent'
                  }`}
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
                    <motion.path
                      d="M5 12.5 L10 17.5 L19 7"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={false}
                      animate={{ pathLength: isDone ? 1 : 0, opacity: isDone ? 1 : 0 }}
                      transition={{ duration: isReduced ? 0 : 0.25 }}
                    />
                  </svg>
                </span>
                <span className="text-xs font-bold text-[#17BEFF] whitespace-nowrap shrink-0 tabular-nums">
                  {q.day}
                </span>
                <span
                  className={`text-sm sm:text-base font-medium ${
                    isDone
                      ? 'text-[var(--text-primary)] line-through decoration-[#22D3A0]/60'
                      : 'text-[var(--text-primary)]'
                  }`}
                >
                  {q.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
