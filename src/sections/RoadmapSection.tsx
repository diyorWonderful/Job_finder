import React, { useEffect, useRef, useState } from 'react';
import { CONFIG } from '../config';
import { useI18n } from '../i18n';
import { useMotionMode } from '../motion/MotionProvider';
import { CountUp } from '../components/CountUp';

export const RoadmapSection: React.FC = () => {
  const { t } = useI18n();
  const { isReduced } = useMotionMode();
  const sectionRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0.2);

  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, rect.height - window.innerHeight * 0.55);
      const passed = Math.max(0, window.innerHeight * 0.45 - rect.top);
      setProgress(Math.min(1, Math.max(0.08, passed / total)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const activeIdx = Math.min(
    t.roadmap.steps.length - 1,
    Math.floor(progress * t.roadmap.steps.length)
  );
  const pathLength = 520;
  const dashOffset = isReduced ? 0 : pathLength * (1 - progress);

  return (
    <section
      ref={sectionRef}
      id="roadmap"
      data-section="earn"
      className="section-scrim relative py-20 sm:py-28 px-4 sm:px-8 border-t border-[var(--border-subtle)]"
    >
      <div className="mx-auto max-w-[1200px] grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Sticky left column with glowing SVG path */}
        <div className="lg:col-span-5 lg:sticky lg:top-28 flex flex-col gap-5">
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

          {/* Glowing SVG route path drawn by scroll */}
          <div className="mt-2 p-5 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <svg viewBox="0 0 360 150" className="w-full h-auto" aria-hidden="true">
              <path
                d="M24 120 C 90 120, 96 42, 162 42 C 228 42, 224 114, 290 114 L 336 36"
                fill="none"
                stroke="rgba(107,227,255,0.18)"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="M24 120 C 90 120, 96 42, 162 42 C 228 42, 224 114, 290 114 L 336 36"
                fill="none"
                stroke="#17BEFF"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={pathLength}
                strokeDashoffset={dashOffset}
                style={{ transition: isReduced ? 'none' : 'stroke-dashoffset 120ms linear' }}
              />
              {[
                [24, 120],
                [98, 66],
                [172, 43],
                [264, 110],
                [336, 36],
              ].map(([cx, cy], idx) => (
                <circle
                  key={idx}
                  cx={cx}
                  cy={cy}
                  r={idx === activeIdx ? 8 : 5}
                  fill={idx <= activeIdx ? '#17BEFF' : '#0A56F0'}
                  stroke="#FFFFFF"
                  strokeWidth={idx === activeIdx ? 2.5 : 1}
                />
              ))}
            </svg>
          </div>

          <p className="text-sm text-[var(--text-muted)] leading-relaxed">
            {t.roadmap.disclaimer}
          </p>
        </div>

        {/* Right step list */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {t.roadmap.steps.map((step, idx) => {
            const isActive = idx === activeIdx;
            return (
              <div
                key={step.title}
                onMouseEnter={() => setProgress((idx + 0.6) / t.roadmap.steps.length)}
                className={`p-6 sm:p-7 rounded-[20px] border transition-colors ${
                  isActive
                    ? 'bg-[var(--bg-surface-elevated)] border-[#17BEFF]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold text-[#17BEFF] tabular-nums">
                      0{idx + 1}
                    </p>
                    <h3 className="mt-1 text-xl font-bold text-[var(--text-primary)]">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-base text-[var(--text-secondary)] leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
