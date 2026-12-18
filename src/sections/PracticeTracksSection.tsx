import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bot,
  Briefcase,
  Code2,
  FileText,
  GitPullRequest,
  Languages,
  Palette,
  Presentation,
  Terminal,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { useMotionMode } from '../motion/MotionProvider';
import { useViewportWatch } from '../utils/viewportWatch';

type TrackIcon =
  | 'palette'
  | 'languages'
  | 'code'
  | 'terminal'
  | 'file-text'
  | 'bot'
  | 'presentation'
  | 'briefcase'
  | 'git-pull-request';

function renderTrackIcon(icon: TrackIcon) {
  const cls = 'w-4 h-4 shrink-0 text-[#17BEFF]';
  switch (icon) {
    case 'palette':
      return <Palette className={cls} aria-hidden="true" />;
    case 'languages':
      return <Languages className={cls} aria-hidden="true" />;
    case 'code':
      return <Code2 className={cls} aria-hidden="true" />;
    case 'terminal':
      return <Terminal className={cls} aria-hidden="true" />;
    case 'file-text':
      return <FileText className={cls} aria-hidden="true" />;
    case 'bot':
      return <Bot className={cls} aria-hidden="true" />;
    case 'presentation':
      return <Presentation className={cls} aria-hidden="true" />;
    case 'briefcase':
      return <Briefcase className={cls} aria-hidden="true" />;
    case 'git-pull-request':
      return <GitPullRequest className={cls} aria-hidden="true" />;
  }
}

export const PracticeTracksSection: React.FC = () => {
  const { t } = useI18n();
  const { isFull, isReduced, isTouch } = useMotionMode();
  const viewport = useViewportWatch();

  const items = t.marquee.items;
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [userPaused, setUserPaused] = useState<boolean>(false);
  const [tabHidden, setTabHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Wrap into 2-3 clean lines without overflow/drift on narrow screens (< 900px) or zoom >= 125%
  const browserRatioZoom =
    typeof window !== 'undefined' &&
    window.outerWidth > 0 &&
    window.innerWidth > 0 &&
    window.outerWidth / window.innerWidth >= 1.22 &&
    window.innerWidth < 1300;
  const isWrappedMode =
    viewport.width < 1180 ||
    viewport.scale >= 1.25 ||
    (viewport.dpr >= 1.25 && viewport.width <= 1220) ||
    browserRatioZoom;

  const enableSlowDrift = isFull && !isWrappedMode && !isTouch;
  const activeItem = items[selectedIdx] ?? items[0];

  const selectIndex = (nextIdx: number, moveFocus = false) => {
    const bounded = ((nextIdx % items.length) + items.length) % items.length;
    setSelectedIdx(bounded);
    setUserPaused(true);
    if (moveFocus) {
      buttonRefs.current[bounded]?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      selectIndex(idx + 1, true);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      selectIndex(idx - 1, true);
    } else if (e.key === 'Home') {
      e.preventDefault();
      selectIndex(0, true);
    } else if (e.key === 'End') {
      e.preventDefault();
      selectIndex(items.length - 1, true);
    }
  };

  const renderChipButton = (
    item: (typeof items)[number],
    idx: number,
    isDuplicate = false
  ) => {
    const selected = !isDuplicate && selectedIdx === idx;
    return (
      <button
        key={isDuplicate ? `dup-${item.id}` : item.id}
        ref={
          isDuplicate
            ? undefined
            : (el) => {
                buttonRefs.current[idx] = el;
              }
        }
        type="button"
        role={isDuplicate ? undefined : 'tab'}
        tabIndex={isDuplicate ? -1 : selected ? 0 : -1}
        aria-hidden={isDuplicate ? true : undefined}
        aria-selected={isDuplicate ? undefined : selected}
        aria-controls={isDuplicate ? undefined : 'practice-track-detail'}
        onClick={() => selectIndex(idx)}
        onKeyDown={isDuplicate ? undefined : (e) => handleKeyDown(e, idx)}
        className={`inline-flex items-center gap-2 min-h-[44px] min-w-[44px] px-4 py-2 rounded-full border text-sm font-semibold whitespace-nowrap shrink-0 scroll-snap-align-start transition-[transform,background-color,border-color,color] duration-200 ${
          selected
            ? 'bg-[#0A63FF] border-[#17BEFF] text-white shadow-[0_10px_28px_-10px_rgba(23,190,255,0.6)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] text-[var(--text-primary)] hover:border-[#17BEFF]'
        }`}
      >
        {renderTrackIcon(item.icon)}
        <span>{item.title}</span>
      </button>
    );
  };

  return (
    <section
      id="practice-tracks"
      data-testid="practice-tracks-section"
      style={{ backgroundColor: 'var(--bg-page)' }}
      className="relative z-[2] py-16 sm:py-20 border-t border-[var(--border-subtle)] overflow-hidden"
    >
      <div className="jf-container mb-6">
        <h2 className="display-section text-[var(--text-primary)]">{t.marquee.title}</h2>
        <p className="mt-2.5 text-sm sm:text-base text-[var(--text-secondary)] max-w-[62ch]">
          {t.marquee.subtitle}
        </p>
        <p className="mt-1.5 text-xs font-medium text-[var(--text-muted)]">{t.marquee.hintLabel}</p>
      </div>

      {/* Chip Row Container: safe-center + horizontal scroll on wide 100%, wrap on <900px or >=125% zoom */}
      <div
        className="w-full max-w-full min-w-0"
        onTouchStart={() => setUserPaused(true)}
      >
        {isWrappedMode ? (
          <div
            role="tablist"
            aria-label={t.marquee.title}
            data-testid="practice-tracks-list"
            data-wrapped="true"
            className="jf-container flex flex-wrap items-center justify-start sm:justify-center gap-2.5"
          >
            {items.map((item, idx) => renderChipButton(item, idx, false))}
          </div>
        ) : (
          <div
            role="tablist"
            aria-label={t.marquee.title}
            data-testid="practice-tracks-list"
            data-wrapped="false"
            className="practice-tracks-scroll practice-tracks-mask py-1"
          >
            {enableSlowDrift ? (
              <div
                className="practice-drift-track"
                data-paused={userPaused || tabHidden ? 'true' : 'false'}
              >
                {items.map((item, idx) => renderChipButton(item, idx, false))}
                {items.map((item, idx) => renderChipButton(item, idx, true))}
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                {items.map((item, idx) => renderChipButton(item, idx, false))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Expandable detail card with reserved min-height (zero jump on switch) */}
      <div className="jf-container mt-6">
        <div
          id="practice-track-detail"
          role="tabpanel"
          aria-live="polite"
          data-testid="practice-track-detail"
          className="min-h-[10.5rem] rounded-[20px] border border-[var(--border-strong)] bg-[var(--bg-surface-solid)] p-5 sm:p-7 shadow-[0_18px_46px_-22px_rgba(2,15,74,0.35)]"
        >
          <motion.div
            key={activeItem.id}
            initial={isReduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: isReduced ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start"
          >
            <div className="md:col-span-5">
              <div className="flex items-center gap-2.5">
                {renderTrackIcon(activeItem.icon)}
                <h3 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)]">
                  {activeItem.title}
                </h3>
              </div>
              <p className="mt-3 text-xs font-bold uppercase tracking-wider text-[#17BEFF]">
                {t.marquee.timeRangeLabel}
              </p>
              <p className="mt-1 text-sm sm:text-base font-bold text-[var(--text-primary)] tabular-nums">
                {activeItem.timeRange}
              </p>
            </div>

            <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {t.marquee.whatToDoLabel}
                </p>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                  {activeItem.whatToDo}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {t.marquee.portfolioLabel}
                </p>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                  {activeItem.portfolioItem}
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
