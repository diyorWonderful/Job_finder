import React from 'react';
import { motion } from 'motion/react';
import { CONFIG } from '../config';
import { useI18n } from '../i18n';
import { useMotionMode } from '../motion/MotionProvider';
import { useTheme } from '../utils/theme';
import { useViewportWatch } from '../utils/viewportWatch';
import { Magnetic } from '../components/Magnetic';
import { SplitWords } from '../components/SplitWords';

interface HeroDiveProps {
  ready?: boolean;
  show3DLens?: boolean;
  onScrollToBoard: () => void;
}

const HERO_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const HeroDive: React.FC<HeroDiveProps> = ({ show3DLens = false, onScrollToBoard }) => {
  const { t } = useI18n();
  const { isFull, isLite } = useMotionMode();
  const { theme } = useTheme();
  const viewport = useViewportWatch();
  const isDark = theme === 'dark';
  const hideDesktopFallback = show3DLens && viewport.width >= 1024;

  const subtitleAnim = isFull
    ? {
        initial: { opacity: 0, y: 16 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.55, delay: 0.4, ease: HERO_EASE },
      }
    : isLite
      ? {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          transition: { duration: 0.24 },
        }
      : {
          initial: false as const,
          animate: { opacity: 1 },
        };

  const getChipAnim = (idx: number) =>
    isFull
      ? {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.45, delay: 0.56 + idx * 0.08, ease: HERO_EASE },
        }
      : isLite
        ? {
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            transition: { duration: 0.24 },
          }
        : {
            initial: false as const,
            animate: { opacity: 1 },
          };

  const ctaAnim = isFull
    ? {
        initial: { opacity: 0, y: 14 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.5, delay: 0.84, ease: HERO_EASE },
      }
    : isLite
      ? {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          transition: { duration: 0.24 },
        }
      : {
          initial: false as const,
          animate: { opacity: 1 },
        };

  const mediaAnim = isFull
    ? {
        initial: { opacity: 0, y: 18 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.65, delay: 0.3, ease: HERO_EASE },
      }
    : isLite
      ? {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          transition: { duration: 0.24 },
        }
      : {
          initial: false as const,
          animate: { opacity: 1 },
        };

  return (
    <section
      id="hero"
      data-section="hero"
      className={`relative min-h-hero pt-20 sm:pt-24 pb-8 sm:pb-12 px-4 sm:px-8 flex items-center overflow-x-clip ${
        isDark ? 'hero-scrim-dark text-white' : 'hero-scrim-light text-[#04123D]'
      }`}
    >
      <div className="mx-auto w-full max-w-[1280px] grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
        {/* Left column: display typography, chips, CTAs */}
        <div
          data-hero-text-col="true"
          className="lg:col-span-7 relative z-10 flex flex-col items-start gap-4 sm:gap-5"
        >
          <SplitWords
            text={t.hero.h1}
            className={`display-hero ${isDark ? 'text-white' : 'text-[#04123D]'}`}
          />

          <motion.p
            {...subtitleAnim}
            className={`text-xl sm:text-2xl font-bold tracking-tight ${
              isDark ? 'text-[#E8F8FF]' : 'text-[#0238B4]'
            }`}
          >
            {t.hero.tagline}
          </motion.p>

          {/* Informational liquid-glass chips (non-clickable; column on mobile) */}
          <ul
            aria-label={t.hero.subtitle}
            className="flex flex-col sm:flex-row sm:flex-wrap gap-2.5 pt-1 w-full list-none m-0 p-0"
          >
            {t.hero.chips.map((chip, idx) => (
              <motion.li
                key={chip}
                {...getChipAnim(idx)}
                className={`inline-flex items-center px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold border backdrop-blur-[18px] backdrop-saturate-150 select-text ${
                  isDark
                    ? 'bg-[#020F4A]/60 border-[#6BE3FF]/35 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_12px_28px_-14px_rgba(2,15,74,0.65)]'
                    : 'bg-white/75 border-[#0A56F0]/25 text-[#04123D] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_12px_28px_-14px_rgba(2,56,180,0.18)]'
                }`}
              >
                {chip}
              </motion.li>
            ))}
          </ul>

          {/* Primary & Secondary CTAs + honest beta note below */}
          <motion.div {...ctaAnim} className="flex flex-col items-start gap-3 pt-1 w-full">
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <Magnetic maxOffset={8}>
                <a
                  href={CONFIG.telegramBotUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-7 py-3.5 rounded-full text-sm sm:text-base font-extrabold transition-[transform,background-color,box-shadow] duration-150 active:scale-[0.98] whitespace-nowrap ${
                    isDark
                      ? 'bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] shadow-[0_18px_42px_-12px_rgba(23,190,255,0.55)]'
                      : 'bg-[#0238B4] hover:bg-[#0A56F0] text-white shadow-[0_18px_42px_-12px_rgba(2,56,180,0.45)]'
                  }`}
                >
                  {t.hero.ctaPrimary}
                </a>
              </Magnetic>

              <button
                type="button"
                onClick={onScrollToBoard}
                className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-6 py-3.5 rounded-full border text-sm sm:text-base font-semibold transition-[transform,background-color,border-color] duration-150 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap ${
                  isDark
                    ? 'border-white/50 bg-[#020F4A]/40 hover:bg-[#020F4A]/65 text-white'
                    : 'border-[#0238B4]/35 bg-white/70 hover:bg-white text-[#04123D]'
                }`}
              >
                {t.hero.ctaSecondary}
              </button>
            </div>

            <p
              className={`max-w-[54ch] text-xs sm:text-sm font-medium leading-relaxed ${
                isDark ? 'text-[#F0F7FF]' : 'text-[#2B4178]'
              }`}
            >
              {t.hero.betaNotice}
            </p>
          </motion.div>
        </div>

        {/* Right (desktop) / Bottom (mobile): fallback artwork in reserved 3D slot */}
        <motion.div
          {...mediaAnim}
          data-hero-slot="lens-fallback"
          data-hero-3d={show3DLens ? 'active' : 'fallback'}
          className="lg:col-span-5 flex items-center justify-center"
        >
          <div
            style={{
              opacity: hideDesktopFallback ? 0 : 1,
              pointerEvents: hideDesktopFallback ? 'none' : 'auto',
              transition: 'opacity 300ms ease-out',
            }}
            className="w-full flex items-center justify-center"
          >
            <div
              className={`animate-floaty w-full max-w-[540px] rounded-[24px] overflow-hidden border shadow-[0_28px_70px_-20px_rgba(2,15,74,0.55)] ${
                isDark ? 'border-[#6BE3FF]/35' : 'border-[#0A56F0]/20'
              }`}
            >
              <img
                src="/brand/banner-wide-ru.svg"
                width={1200}
                height={630}
                alt={t.hero.bannerAlt}
                loading="eager"
                {...({ fetchpriority: 'high' } as Record<string, string>)}
                className="w-full h-auto block"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
