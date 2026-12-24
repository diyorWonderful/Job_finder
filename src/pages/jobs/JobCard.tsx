import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { BadgeCheck, Calendar, Clock, Heart, MapPin, Sparkles } from 'lucide-react';
import type { Lang } from '../../config';
import type { PlatformDict } from '../../i18n/platform';
import { formatSalaryRange, formatShortDate } from '../../lib/formatters';
import {
  getLocalizedVacancyText,
  isVacancyExpiringSoon,
  isVacancyNew,
} from '../../lib/vacancyFilters';
import { useMotionMode } from '../../motion/MotionProvider';
import type { VacancyWithCompany } from '../../types/db';
import { setHoveredJobIndex } from '../../visuals/jobs/jobsHoverBridge';

function getCompanyMonogram(name?: string | null): string {
  const clean = (name || 'JF').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

export interface JobCardProps {
  vacancy: VacancyWithCompany;
  index: number;
  lang: Lang;
  dict: PlatformDict;
  detailUrl: string;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onTagClick: (tag: string) => void;
  onOpenDetail: (url: string) => void;
}

export const JobCard: React.FC<JobCardProps> = ({
  vacancy: v,
  index,
  lang,
  dict: p,
  detailUrl,
  isSaved,
  onToggleSave,
  onTagClick,
  onOpenDetail,
}) => {
  const { isFull, isReduced, isSafeMode, isTouch } = useMotionMode();
  const [hoverCapable, setHoverCapable] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(hover: hover)').matches
      : false
  );
  const [revealed, setRevealed] = useState<boolean>(isReduced || isSafeMode);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(hover: hover)');
    const sync = () => setHoverCapable(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Stagger-reveal capped at 12 cards per batch (40ms step)
  useEffect(() => {
    if (isReduced || isSafeMode || revealed) {
      setRevealed(true);
      return;
    }
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRevealed(true);
          obs.disconnect();
        }
      },
      { rootMargin: '60px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [isReduced, isSafeMode, revealed]);

  const enableTilt = isFull && !isSafeMode && !isTouch && hoverCapable;

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!enableTilt || e.pointerType === 'touch' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const nx = x / Math.max(1, rect.width) - 0.5;
    const ny = y / Math.max(1, rect.height) - 0.5;
    cardRef.current.style.setProperty('--mx', `${x.toFixed(1)}px`);
    cardRef.current.style.setProperty('--my', `${y.toFixed(1)}px`);
    cardRef.current.style.setProperty('--ry', `${(nx * 8).toFixed(2)}deg`); // max +-4deg
    cardRef.current.style.setProperty('--rx', `${(-ny * 8).toFixed(2)}deg`); // max +-4deg
  };

  const handlePointerLeave = () => {
    setHoveredJobIndex(null);
    if (cardRef.current) {
      cardRef.current.style.setProperty('--rx', '0deg');
      cardRef.current.style.setProperty('--ry', '0deg');
    }
  };

  const loc = getLocalizedVacancyText(v, lang);
  const salary = formatSalaryRange(
    v.salary_min,
    v.salary_max,
    v.salary_currency,
    v.salary_visible,
    lang
  );
  const isNew = isVacancyNew(v.published_at);
  const isExpiring = isVacancyExpiringSoon(v.valid_through);
  const delayMs = isReduced || isSafeMode ? 0 : Math.min(index % 12, 11) * 40;

  return (
    <motion.div
      ref={wrapperRef}
      layout={!isReduced && !isSafeMode}
      transition={isReduced || isSafeMode ? { duration: 0 } : { duration: 0.24, ease: 'easeOut' }}
      data-revealed={revealed ? 'true' : 'false'}
      style={{ transitionDelay: revealed ? `${delayMs}ms` : '0ms' }}
      className="jf-job-reveal h-full"
    >
      <article
        ref={cardRef}
        data-tilt={enableTilt ? 'true' : 'false'}
        onPointerEnter={() => setHoveredJobIndex(index)}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="h-full flex flex-col justify-between p-5 sm:p-6 rounded-[20px] jf-jobs-glass jf-jobs-card-hover jf-job-card-tilt"
      >
        <div className="relative z-[1]">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              {v.company?.logo_url ? (
                <img
                  src={v.company.logo_url}
                  alt={v.company.name}
                  width={40}
                  height={40}
                  loading="lazy"
                  className="w-10 h-10 rounded-[10px] object-cover border border-[var(--border-subtle)] bg-white shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="w-10 h-10 rounded-[10px] jf-jobs-monogram flex items-center justify-center text-xs font-extrabold shrink-0"
                >
                  {getCompanyMonogram(v.company?.name)}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--text-secondary)] truncate flex items-center gap-1">
                  <span className="truncate">{v.company?.name || '—'}</span>
                  {v.company?.verified && (
                    <BadgeCheck
                      className="w-3.5 h-3.5 text-[#17BEFF] shrink-0"
                      aria-label={p.jobs.companyVerified}
                    />
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-pressed={isSaved}
              aria-label={isSaved ? p.jobsShowcase.unsaveVacancy : p.jobsShowcase.saveVacancy}
              onClick={() => onToggleSave(v.id)}
              className={`-mt-2 -mr-2 w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF] ${
                isSaved
                  ? 'text-[#FF5C7A] bg-[#FF5C7A]/12'
                  : 'text-[var(--text-muted)] hover:text-[#17BEFF]'
              }`}
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
            </button>
          </div>

          {/* Status badges */}
          {(v.is_demo || isNew || isExpiring) && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {v.is_demo && (
                <span className="px-2.5 py-0.5 rounded-full border border-[#17BEFF]/55 bg-[#17BEFF]/12 text-[11px] font-bold text-[#17BEFF]">
                  {p.common.exampleBadge}
                </span>
              )}
              {isNew && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#10B981]/15 border border-[#10B981]/45 text-[11px] font-bold text-[#10B981]">
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  {p.jobsShowcase.badgeNew}
                </span>
              )}
              {isExpiring && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F59E0B]/15 border border-[#F59E0B]/45 text-[11px] font-bold text-[#F59E0B]">
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  {p.jobsShowcase.badgeExpiringSoon}
                </span>
              )}
            </div>
          )}

          <h2 className="mt-3 text-lg font-extrabold text-[var(--text-primary)] leading-snug">
            <a
              href={detailUrl}
              onClick={(e) => {
                e.preventDefault();
                onOpenDetail(detailUrl);
              }}
              className="hover:text-[#17BEFF] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF] rounded"
            >
              {loc.title}
            </a>
          </h2>

          <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
            <span className="px-2.5 py-1 rounded-full bg-[var(--bg-page)]/80 border border-[var(--border-subtle)]">
              {p.workFormats[v.work_format]}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[var(--bg-page)]/80 border border-[var(--border-subtle)]">
              {p.employmentTypes[v.employment_type]}
            </span>
            {v.city && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-page)]/80 border border-[var(--border-subtle)]">
                <MapPin className="w-3 h-3" aria-hidden="true" />
                {v.city}
              </span>
            )}
          </div>

          {salary && (
            <p className="mt-3 text-base font-extrabold text-[#17BEFF] tabular-nums">
              {salary}
            </p>
          )}

          {Array.isArray(v.tags) && v.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {v.tags.slice(0, 3).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onTagClick(tag)}
                  className="min-h-[32px] px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-[var(--text-muted)] hover:text-[#17BEFF] border border-[var(--border-subtle)]"
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative z-[1] mt-5 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
          {v.valid_through ? (
            <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] tabular-nums">
              <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {formatShortDate(v.valid_through, lang)}
            </span>
          ) : (
            <span />
          )}
          <a
            href={detailUrl}
            onClick={(e) => {
              e.preventDefault();
              onOpenDetail(detailUrl);
            }}
            className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-full bg-[#0A63FF]/18 hover:bg-[#0A63FF] border border-[#0A63FF]/45 text-xs sm:text-sm font-bold text-[var(--text-primary)] hover:text-white transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
          >
            {p.jobs.detailsBtn}
          </a>
        </div>
      </article>
    </motion.div>
  );
};

export default JobCard;
