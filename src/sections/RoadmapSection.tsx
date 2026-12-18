import React, { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { CONFIG } from '../config';
import { useI18n } from '../i18n';
import { useMotionMode } from '../motion/MotionProvider';
import { useViewportWatch } from '../utils/viewportWatch';
import { readEarnStepProgress, scrollState } from '../three/scrollState';
import { CountUp } from '../components/CountUp';

export const RoadmapSection: React.FC = () => {
  const { t } = useI18n();
  const { isFull, isReduced } = useMotionMode();
  const viewport = useViewportWatch();
  const stepRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const totalSteps = t.roadmap.steps.length;
  const [scrollEarnStep, setScrollEarnStep] = useState(0);
  const [manualStep, setManualStep] = useState(0);

  // At >=125% zoom or <900px, disable left-column sticky to prevent clipping
  const disableDesktopSticky = viewport.scale >= 1.25 || viewport.width < 1180;
  const isNarrow = viewport.width < 900;

  useEffect(() => {
    if (!isFull) return;

    const update = () => {
      const val = readEarnStepProgress();
      scrollState.earnStep = val;
      setScrollEarnStep(val);
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [isFull]);

  const activeIdx = isFull
    ? Math.min(totalSteps - 1, Math.max(0, Math.round(scrollEarnStep)))
    : manualStep;

  const lineScaleY = isFull
    ? Math.min(1, Math.max(0, scrollEarnStep / Math.max(1, totalSteps - 1)))
    : 0;

  const activateStep = (idx: number, shouldFocus = false) => {
    const clamped = Math.min(totalSteps - 1, Math.max(0, idx));
    setManualStep(clamped);
    const targetEl = stepRefs.current[clamped];
    if (targetEl) {
      targetEl.scrollIntoView({
        behavior: isReduced ? 'auto' : 'smooth',
        block: 'center',
      });
      if (shouldFocus) {
        targetEl.focus({ preventScroll: true });
      }
    }
  };

  const handleStepKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activateStep(idx + 1, true);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activateStep(idx - 1, true);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      activateStep(idx, false);
    }
  };

  const stepLabelText = `${t.roadmap.stepLabel} ${activeIdx + 1} ${t.roadmap.ofLabel} ${totalSteps}`;

  return (
    <section
      id="roadmap"
      data-section="earn"
      className="section-scrim relative py-16 sm:py-24 px-4 sm:px-8 border-t border-[var(--border-subtle)]"
    >
      {/* Mobile (<900px) pinned step indicator at top of section */}
      {isNarrow && (
        <div className="sticky top-[calc(var(--header-h,4.5rem)+0.35rem)] z-20 mb-6 flex justify-center">
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full border border-[var(--border-strong)] roadmap-card shadow-lg">
            <span
              aria-live="polite"
              className="text-xs font-extrabold text-[var(--text-primary)] tabular-nums"
            >
              {stepLabelText}
            </span>
            <span className="flex items-center gap-1.5" aria-hidden="true">
              {t.roadmap.steps.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-2 rounded-full transition-all duration-200 ${
                    idx === activeIdx
                      ? 'w-5 bg-[#17BEFF]'
                      : idx < activeIdx
                        ? 'w-2 bg-[#17BEFF]/70'
                        : 'w-2 bg-[var(--border-strong)]'
                  }`}
                />
              ))}
            </span>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-[1200px] grid grid-cols-1 min-[900px]:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left column (sticky on desktop 100% zoom, non-sticky at >=125% zoom or <900px) */}
        <div
          className={`min-[900px]:col-span-5 flex flex-col gap-5 ${
            disableDesktopSticky ? '' : 'min-[900px]:sticky min-[900px]:top-28'
          }`}
        >
          <div className="flex items-baseline gap-3">
            <CountUp
              value={CONFIG.counts.roadmapSteps}
              className="text-4xl sm:text-5xl font-extrabold text-[#17BEFF]"
            />
            <span className="text-sm font-semibold text-[var(--text-muted)]">
              {t.roadmap.stepsCountLabel}
            </span>
          </div>

          <h2 className="display-section text-[var(--text-primary)]">{t.roadmap.title}</h2>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-[44ch]">
            {t.roadmap.lead}
          </p>

          {/* Desktop "Шаг N из 5" indicator with 5 dots */}
          {!isNarrow && (
            <div className="mt-1 inline-flex items-center gap-3.5 self-start px-4 py-2.5 rounded-full border border-[var(--border-subtle)] roadmap-card">
              <span
                aria-live="polite"
                data-testid="roadmap-step-indicator"
                className="text-xs sm:text-sm font-extrabold text-[var(--text-primary)] tabular-nums"
              >
                {stepLabelText}
              </span>
              <span className="flex items-center gap-1.5" aria-hidden="true">
                {t.roadmap.steps.map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-2 rounded-full transition-all duration-200 ${
                      idx === activeIdx
                        ? 'w-5 bg-[#17BEFF]'
                        : idx < activeIdx
                          ? 'w-2 bg-[#17BEFF]/75'
                          : 'w-2 bg-[var(--border-strong)]'
                    }`}
                  />
                ))}
              </span>
            </div>
          )}

          <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-[44ch]">
            {t.roadmap.disclaimer}
          </p>

          {/* Free space on desktop for the 3D constellation thread */}
          <div className="hidden min-[900px]:block min-h-[110px]" aria-hidden="true" />
        </div>

        {/* Right column: vertical route <ol> */}
        <div className="min-[900px]:col-span-7 relative">
          {/* Vertical track behind numbered nodes */}
          <div
            aria-hidden="true"
            className="absolute left-[1.35rem] top-7 bottom-7 w-[2px] bg-[var(--border-subtle)]"
          >
            {isFull && (
              <div
                className="w-full h-full bg-[#17BEFF] origin-top"
                style={{
                  transform: `scaleY(${lineScaleY})`,
                  transition: 'transform 90ms linear',
                }}
              />
            )}
          </div>

          <ol
            aria-label={t.roadmap.title}
            className="relative flex flex-col gap-4 list-none m-0 p-0"
          >
            {t.roadmap.steps.map((step, idx) => {
              const isActive = idx === activeIdx;
              const isPassed = idx < activeIdx;

              return (
                <li
                  key={step.title}
                  data-roadmap-step={idx}
                  aria-current={isActive ? 'step' : undefined}
                  className="relative flex items-stretch gap-4 sm:gap-5"
                >
                  {/* Numbered node */}
                  <div className="relative z-10 flex items-center justify-center w-11 shrink-0">
                    <span
                      className={`w-11 h-11 rounded-full flex items-center justify-center text-xs font-extrabold tabular-nums border transition-all duration-300 ${
                        isPassed
                          ? 'bg-[#17BEFF] border-[#17BEFF] text-[#020F4A]'
                          : isActive
                            ? 'bg-[#0A63FF] border-[#17BEFF] text-white ring-4 ring-[#17BEFF]/30'
                            : 'roadmap-card border-[var(--border-subtle)] text-[var(--text-muted)] opacity-60'
                      }`}
                    >
                      {isPassed ? (
                        <Check className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
                      ) : (
                        `0${idx + 1}`
                      )}
                    </span>
                  </div>

                  {/* Step card */}
                  <button
                    ref={(el) => {
                      stepRefs.current[idx] = el;
                    }}
                    type="button"
                    onClick={() => activateStep(idx, false)}
                    onKeyDown={(e) => handleStepKeyDown(e, idx)}
                    className={`flex-1 min-h-[44px] text-left p-5 sm:p-6 rounded-[20px] border roadmap-card transition-colors ${
                      isActive
                        ? 'border-[#17BEFF] shadow-[0_0_0_1px_rgba(23,190,255,0.35)]'
                        : isPassed
                          ? 'border-[var(--border-strong)]'
                          : 'border-[var(--border-subtle)] opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-xs font-bold text-[#17BEFF] tabular-nums">
                        0{idx + 1}
                      </span>
                    </div>
                    <h3 className="mt-1 text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                      {step.desc}
                    </p>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
};
