import React from 'react';
import { CONFIG } from '../config';
import { useI18n } from '../i18n';

const STAGE_ORDER = ['L0', 'L1', 'L2', 'L3'] as const;

export const StagesSection: React.FC = () => {
  const { t } = useI18n();
  const currentIdx = STAGE_ORDER.indexOf(CONFIG.currentStage);
  const fillRatio = (currentIdx + 0.5) / STAGE_ORDER.length;

  return (
    <section
      id="stages"
      className="py-20 sm:py-24 px-4 sm:px-8 border-t border-[var(--border-subtle)]"
    >
      <div className="mx-auto max-w-[1160px]">
        <h2 className="display-section text-[var(--text-primary)]">{t.stages.title}</h2>
        <p className="mt-3 text-base sm:text-lg text-[var(--text-secondary)] max-w-[62ch]">
          {t.stages.subtitle}
        </p>

        {/* Progress track up to current stage */}
        <div className="mt-10 relative">
          <div className="hidden lg:block h-1.5 w-full rounded-full bg-[var(--border-subtle)] overflow-hidden mb-6">
            <div
              className="h-full bg-gradient-to-r from-[#17BEFF] to-[#0A63FF] origin-left"
              style={{ width: `${Math.round(fillRatio * 100)}%` }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {t.stages.items.map((stage, idx) => {
              const isCurrent = stage.id === CONFIG.currentStage;
              const isPastOrCurrent = idx <= currentIdx;
              return (
                <div
                  key={stage.id}
                  className={`p-6 rounded-[20px] border flex flex-col justify-between gap-4 ${
                    isCurrent
                      ? 'border-[#17BEFF] bg-[var(--bg-surface-elevated)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-extrabold tabular-nums ${
                          isPastOrCurrent ? 'text-[#17BEFF]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {stage.id}
                      </span>
                      {isCurrent && (
                        <span className="text-xs font-bold text-[#22D3A0]">
                          {t.stages.currentBadge}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-[var(--text-primary)]">
                      {stage.title}
                    </h3>
                    <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                      {stage.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
