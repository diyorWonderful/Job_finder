import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUp, ChevronDown, Moon, QrCode, Sun } from 'lucide-react';
import {
  BOT_URL,
  SITE_CONFIG,
  SITE_VERSION,
  SUPPORT_BOT_URL,
  SUPPORT_EMAIL,
} from '../config/site';
import { useI18n } from '../i18n';
import { useMotionMode } from '../motion/MotionProvider';
import { useTheme } from '../utils/theme';
import { useRouter } from '../utils/router';
import { smoothScrollTo } from '../utils/scrollEngine';
import { buildQrSvgPath } from '../utils/qr';
import { FooterLogoCanvas } from '../three/FooterLogoCanvas';
import { Magnetic } from '../components/Magnetic';
import { PracticeTracksSection } from './PracticeTracksSection';

interface MarqueeFaqFooterProps {
  canMountFooterWebGL?: boolean;
  onFooterWebglActiveChange?: (active: boolean) => void;
}

export const MarqueeFaqFooter: React.FC<MarqueeFaqFooterProps> = ({
  canMountFooterWebGL = true,
  onFooterWebglActiveChange,
}) => {
  const { lang, setLang, t } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const { isFull, isReduced } = useMotionMode();
  const { navigate } = useRouter();

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [openAccordion, setOpenAccordion] = useState<Record<string, boolean>>({
    product: true,
    safety: false,
    contact: false,
  });
  const progressCircleRef = useRef<SVGCircleElement>(null);

  const ringRadius = 18;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const currentYear = new Date().getFullYear();
  const hasBotUrl = Boolean(BOT_URL && BOT_URL.trim());

  const qrSvg = useMemo(() => (hasBotUrl ? buildQrSvgPath(BOT_URL) : null), [hasBotUrl]);

  useEffect(() => {
    const updateProgress = () => {
      const circle = progressCircleRef.current;
      if (!circle) return;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / max));
      circle.style.strokeDashoffset = String(ringCircumference * (1 - ratio));
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    return () => window.removeEventListener('scroll', updateProgress);
  }, [ringCircumference]);

  const toggleAccordion = (key: string) => {
    setOpenAccordion((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const scrollToTop = () => {
    if (isReduced) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else {
      smoothScrollTo(0);
    }
  };

  const productLinks = [
    { id: '#roadmap', label: t.nav.roadmap },
    { id: '#board', label: t.nav.board },
    { id: '#scanner', label: t.nav.scanner },
    { id: '#faq', label: t.nav.faq },
  ];

  const brandLetters = SITE_CONFIG.brandName.split('');
  const isDark = theme === 'dark';

  return (
    <>
      {/* Section 2: Practice Tracks Interactive Row */}
      <PracticeTracksSection />

      {/* FAQ Accordion */}
      <section
        id="faq"
        className="section-scrim py-20 sm:py-24 px-4 sm:px-8 border-t border-[var(--border-subtle)]"
      >
        <div className="mx-auto max-w-[58rem]">
          <h2 className="display-section text-[var(--text-primary)]">{t.faq.title}</h2>

          <div className="mt-8 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
            {t.faq.items.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-2">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full py-4 min-h-[3.25rem] flex items-center justify-between gap-4 text-left text-base sm:text-lg font-bold text-[var(--text-primary)] hover:text-[#17BEFF] transition-colors"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-[#17BEFF]' : 'text-[var(--text-muted)]'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-5 pr-8 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final Screen Footer */}
      <footer
        id="site-footer"
        data-section="finale"
        data-testid="site-footer"
        style={{
          borderTop: isDark
            ? '1px solid rgba(255, 255, 255, 0.28)'
            : '1px solid rgba(10, 86, 240, 0.28)',
          background: isDark
            ? 'radial-gradient(68% 58% at 78% 18%, rgba(23, 190, 255, 0.17) 0%, transparent 72%), linear-gradient(180deg, #020F4A 0%, #021A6E 100%)'
            : 'radial-gradient(68% 58% at 78% 18%, rgba(23, 190, 255, 0.16) 0%, transparent 72%), linear-gradient(180deg, #EAF2FF 0%, #DCE9FF 100%)',
        }}
        className={`relative z-[2] py-16 sm:py-24 ${
          isDark ? 'text-[#F4F8FF]' : 'text-[#04123D]'
        }`}
      >
        <div className="jf-container">
          {/* Top CTA Band + Local QR (desktop >= 1024px) + Brand Visual */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center pb-12 border-b border-[var(--border-subtle)]">
            <div className="lg:col-span-7 min-w-0 flex flex-col items-start gap-5 jf-stagger">
              <div className="jf-fade-up">
                <p
                  aria-label={SITE_CONFIG.brandName}
                  className="text-[clamp(2.2rem,5vw,3.6rem)] font-extrabold tracking-[-0.03em] leading-none"
                >
                  {brandLetters.map((ch, idx) => {
                    const isCyan = idx >= 3;
                    const letterClass = `inline-block ${
                      isCyan ? (isDark ? 'text-[#17BEFF]' : 'text-[#0A56F0]') : ''
                    }`;
                    if (!isFull) {
                      return (
                        <span key={`${ch}-${idx}`} aria-hidden="true" className={letterClass}>
                          {ch}
                        </span>
                      );
                    }
                    return (
                      <motion.span
                        key={`${ch}-${idx}`}
                        aria-hidden="true"
                        className={letterClass}
                        initial={{ opacity: 0, y: 12 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.4 }}
                        transition={{
                          duration: 0.42,
                          delay: idx * 0.028,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      >
                        {ch}
                      </motion.span>
                    );
                  })}
                </p>

                <h2 className="mt-4 display-section">{t.footer.ctaHeading}</h2>
                <p
                  className={`mt-3 text-sm sm:text-base max-w-[54ch] leading-relaxed ${
                    isDark ? 'text-[#D1E1FF]' : 'text-[#1E356B]'
                  }`}
                >
                  {t.footer.ctaSubtitle}
                </p>
              </div>

              <div className="jf-fade-up flex flex-wrap items-center gap-3.5">
                {hasBotUrl ? (
                  <Magnetic maxOffset={8} className="shrink-0">
                    <a
                      href={BOT_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="footer-primary-cta"
                      className="inline-flex items-center justify-center min-h-[44px] px-7 py-3 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm sm:text-base font-extrabold whitespace-nowrap shadow-[0_14px_34px_-12px_rgba(23,190,255,0.65)] transition-colors"
                    >
                      {t.nav.openTelegram}
                    </a>
                  </Magnetic>
                ) : (
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    data-testid="footer-primary-cta-disabled"
                    className="inline-flex items-center gap-2 min-h-[44px] px-6 py-3 rounded-full bg-[#17BEFF]/30 text-[#020F4A] dark:text-[#F4F8FF] text-sm font-bold opacity-75 cursor-not-allowed"
                  >
                    <span>{t.nav.openTelegram}</span>
                    <span className="text-xs font-semibold opacity-80">({t.footer.botSoonLabel})</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => smoothScrollTo('#roadmap')}
                  className={`inline-flex items-center justify-center min-h-[44px] px-6 py-3 rounded-full border text-sm sm:text-base font-semibold transition-colors whitespace-nowrap ${
                    isDark
                      ? 'border-white/40 bg-[#020F4A]/50 hover:bg-[#020F4A]/80 text-white'
                      : 'border-[#0238B4]/35 bg-white/75 hover:bg-white text-[#04123D]'
                  }`}
                >
                  {t.hero.ctaSecondary}
                </button>
              </div>
            </div>

            {/* Right visual slot: Local QR (>= 1024px) + FooterLogoCanvas */}
            <div className="lg:col-span-5 min-w-0 flex flex-wrap sm:flex-nowrap items-center justify-start lg:justify-end gap-4 jf-fade-up">
              {qrSvg && (
                <div
                  data-testid="footer-qr-card"
                  className={`hidden lg:flex flex-col items-center gap-2 p-3 rounded-[20px] border shrink-0 ${
                    isDark
                      ? 'bg-[#020F4A]/70 border-white/25 text-[#F4F8FF]'
                      : 'bg-white/90 border-[#0A56F0]/25 text-[#04123D]'
                  }`}
                >
                  <div className="p-2 rounded-[12px] bg-white">
                    <svg
                      viewBox={`0 0 ${qrSvg.size} ${qrSvg.size}`}
                      className="w-24 h-24 block"
                      role="img"
                      aria-label={t.footer.qrTitle}
                    >
                      <rect width={qrSvg.size} height={qrSvg.size} fill="#FFFFFF" />
                      <path d={qrSvg.pathData} fill="#020F4A" />
                    </svg>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold">
                    <QrCode className="w-3.5 h-3.5 text-[#17BEFF]" aria-hidden="true" />
                    <span>{t.footer.qrTitle}</span>
                  </div>
                  <span className="sr-only">{t.footer.qrCaption}</span>
                </div>
              )}

              <div className="shrink-0">
                <FooterLogoCanvas
                  alt={t.footer.logoFallbackAlt}
                  canMountWebGL={canMountFooterWebGL}
                  onWebglActiveChange={onFooterWebglActiveChange}
                />
              </div>
            </div>
          </div>

          {/* 4 Columns on Desktop (lg:grid-cols-4), Accordion on Mobile (<1024px) */}
          <div
            data-testid="footer-grid"
            className="mt-10 grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8 jf-stagger"
          >
            {/* Column 1: Brand + RU/UZ & Theme Switcher */}
            <div className="jf-fade-up flex flex-col items-start gap-4 pb-6 border-b border-[var(--border-subtle)] lg:border-b-0 lg:pb-0">
              <div className="flex items-center gap-2.5">
                <img
                  src="/brand/logo-square.svg"
                  alt=""
                  width={36}
                  height={36}
                  className="w-9 h-9 rounded-[10px]"
                  referrerPolicy="no-referrer"
                />
                <span className="text-lg font-extrabold tracking-tight">
                  Job<span className={isDark ? 'text-[#17BEFF]' : 'text-[#0A56F0]'}>Finder</span>
                </span>
              </div>

              <p
                className={`text-sm leading-relaxed ${
                  isDark ? 'text-[#D1E1FF]' : 'text-[#1E356B]'
                }`}
              >
                {t.footer.tagline}
              </p>

              {/* Same RU/UZ & Theme controls pattern as Header */}
              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label={t.controls.langSwitch}
                  className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setLang('ru')}
                    aria-pressed={lang === 'ru'}
                    className={`px-2.5 min-h-[44px] min-w-[44px] rounded-full text-xs font-bold transition-colors ${
                      lang === 'ru'
                        ? 'bg-[#0A63FF] text-white'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    RU
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('uz')}
                    aria-pressed={lang === 'uz'}
                    className={`px-2.5 min-h-[44px] min-w-[44px] rounded-full text-xs font-bold transition-colors ${
                      lang === 'uz'
                        ? 'bg-[#0A63FF] text-white'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    UZ
                  </button>
                </div>

                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={theme === 'dark' ? t.controls.themeLight : t.controls.themeDark}
                  title={theme === 'dark' ? t.controls.themeLight : t.controls.themeDark}
                  className="inline-flex items-center justify-center gap-2 px-3.5 min-h-[44px] min-w-[44px] rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-primary)] hover:border-[#17BEFF] transition-colors"
                >
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-[#17BEFF]" aria-hidden="true" />
                  ) : (
                    <Moon className="w-4 h-4 text-[#0A56F0]" aria-hidden="true" />
                  )}
                  <span>{theme === 'dark' ? t.controls.themeLight : t.controls.themeDark}</span>
                </button>
              </div>
            </div>

            {/* Column 2: Product */}
            <div className="jf-fade-up border-b border-[var(--border-subtle)] lg:border-b-0 pb-2 lg:pb-0">
              <h3 className="hidden lg:block text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)] mb-3">
                {t.footer.productTitle}
              </h3>
              <button
                type="button"
                aria-expanded={openAccordion.product}
                onClick={() => toggleAccordion('product')}
                className="lg:hidden w-full min-h-[44px] py-2 flex items-center justify-between text-left text-sm font-extrabold uppercase tracking-wider text-[var(--text-primary)]"
              >
                <span>{t.footer.productTitle}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${openAccordion.product ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              <ul
                className={`${
                  openAccordion.product ? 'block' : 'hidden'
                } lg:block space-y-1 list-none m-0 p-0 pb-3 lg:pb-0`}
              >
                {productLinks.map((item) => (
                  <li key={item.id}>
                    <a
                      href={item.id}
                      onClick={(e) => {
                        e.preventDefault();
                        smoothScrollTo(item.id);
                      }}
                      className="jf-footer-link jf-link-underline min-h-[44px] inline-flex items-center text-sm font-semibold text-[var(--text-secondary)] hover:text-[#17BEFF]"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Safety & Legal */}
            <div className="jf-fade-up border-b border-[var(--border-subtle)] lg:border-b-0 pb-2 lg:pb-0">
              <h3 className="hidden lg:block text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)] mb-3">
                {t.footer.safetyTitle}
              </h3>
              <button
                type="button"
                aria-expanded={openAccordion.safety}
                onClick={() => toggleAccordion('safety')}
                className="lg:hidden w-full min-h-[44px] py-2 flex items-center justify-between text-left text-sm font-extrabold uppercase tracking-wider text-[var(--text-primary)]"
              >
                <span>{t.footer.safetyTitle}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${openAccordion.safety ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              <nav
                aria-label={t.footer.safetyTitle}
                className={`${openAccordion.safety ? 'block' : 'hidden'} lg:block pb-3 lg:pb-0`}
              >
                <ul className="space-y-1 list-none m-0 p-0">
                  <li>
                    <a
                      href="/safety"
                      onClick={(e) => {
                        e.preventDefault();
                        navigate('/safety');
                      }}
                      className="jf-footer-link jf-link-underline min-h-[44px] inline-flex items-center text-sm font-semibold text-[var(--text-secondary)] hover:text-[#17BEFF]"
                    >
                      {t.footer.links.safety}
                    </a>
                  </li>
                  <li>
                    <a
                      href="/rules"
                      onClick={(e) => {
                        e.preventDefault();
                        navigate('/rules');
                      }}
                      className="jf-footer-link jf-link-underline min-h-[44px] inline-flex items-center text-sm font-semibold text-[var(--text-secondary)] hover:text-[#17BEFF]"
                    >
                      {t.footer.links.rules}
                    </a>
                  </li>
                  <li>
                    <a
                      href="/privacy"
                      onClick={(e) => {
                        e.preventDefault();
                        navigate('/privacy');
                      }}
                      className="jf-footer-link jf-link-underline min-h-[44px] inline-flex items-center text-sm font-semibold text-[var(--text-secondary)] hover:text-[#17BEFF]"
                    >
                      {t.footer.links.privacy}
                    </a>
                  </li>
                  <li>
                    <a
                      href="#roles"
                      onClick={(e) => {
                        e.preventDefault();
                        window.dispatchEvent(new CustomEvent('jf:select-role', { detail: 'parent' }));
                        smoothScrollTo('#roles');
                      }}
                      className="jf-footer-link jf-link-underline min-h-[44px] inline-flex items-center text-sm font-semibold text-[var(--text-secondary)] hover:text-[#17BEFF]"
                    >
                      {t.footer.links.forParents}
                    </a>
                  </li>
                  <li>
                    <a
                      href="/support#report"
                      onClick={(e) => {
                        e.preventDefault();
                        navigate('/support', '#report');
                      }}
                      className="jf-footer-link jf-link-underline min-h-[44px] inline-flex items-center text-sm font-semibold text-[var(--text-secondary)] hover:text-[#17BEFF]"
                    >
                      {t.footer.links.reportOffer}
                    </a>
                  </li>
                </ul>
              </nav>
            </div>

            {/* Column 4: Contact (strictly from src/config/site.ts, no fabricated values) */}
            <div className="jf-fade-up border-b border-[var(--border-subtle)] lg:border-b-0 pb-2 lg:pb-0">
              <h3 className="hidden lg:block text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)] mb-3">
                {t.footer.contactTitle}
              </h3>
              <button
                type="button"
                aria-expanded={openAccordion.contact}
                onClick={() => toggleAccordion('contact')}
                className="lg:hidden w-full min-h-[44px] py-2 flex items-center justify-between text-left text-sm font-extrabold uppercase tracking-wider text-[var(--text-primary)]"
              >
                <span>{t.footer.contactTitle}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${openAccordion.contact ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              <div
                className={`${
                  openAccordion.contact ? 'flex' : 'hidden'
                } lg:flex flex-col gap-2.5 pb-3 lg:pb-0 text-sm`}
              >
                {SUPPORT_BOT_URL ? (
                  <a
                    href={SUPPORT_BOT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="jf-footer-link jf-link-underline min-h-[44px] inline-flex items-center font-semibold text-[var(--text-secondary)] hover:text-[#17BEFF]"
                  >
                    {t.footer.supportBotLabel}
                  </a>
                ) : (
                  <div className="text-xs text-[var(--text-muted)]">
                    <span className="font-bold text-[var(--text-secondary)]">
                      {t.footer.supportBotLabel}:
                    </span>{' '}
                    <span>{t.footer.botSoonLabel}</span>
                  </div>
                )}

                {SUPPORT_EMAIL ? (
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="jf-footer-link jf-link-underline min-h-[44px] inline-flex items-center font-semibold text-[var(--text-secondary)] hover:text-[#17BEFF]"
                  >
                    {SUPPORT_EMAIL}
                  </a>
                ) : (
                  <div className="text-xs text-[var(--text-muted)]">
                    <span className="font-bold text-[var(--text-secondary)]">
                      {t.footer.supportEmailLabel}:
                    </span>{' '}
                    <span>{t.footer.botSoonLabel}</span>
                  </div>
                )}

                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  {t.footer.contactPending}
                </p>

                <a
                  href="/support"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/support');
                  }}
                  className="jf-footer-link jf-link-underline min-h-[44px] inline-flex items-center font-semibold text-[#17BEFF]"
                >
                  {t.footer.goToSupport}
                </a>
              </div>
            </div>
          </div>

          {/* Honest Status Row (same honest notice as hero) */}
          <div className="mt-10 pt-6 border-t border-[var(--border-subtle)]">
            <p className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
              {t.hero.betaNotice}
            </p>
          </div>

          {/* Bottom Copyright, Version from package.json & Back to Top */}
          <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-[var(--text-muted)] tabular-nums">
              © {currentYear} {t.footer.copyright} · {t.footer.versionLabel} v{SITE_VERSION} ·{' '}
              {t.pages.legalBadge}
            </p>

            <button
              type="button"
              data-testid="footer-back-to-top"
              aria-label={t.footer.backToTop}
              onClick={scrollToTop}
              className="group relative inline-flex items-center gap-2.5 pr-4 pl-1.5 py-1.5 min-h-[44px] rounded-full border border-[var(--border-subtle)] hover:border-[#17BEFF] text-xs font-bold text-[var(--text-primary)] transition-colors self-start sm:self-center shrink-0"
            >
              <span className="relative w-10 h-10 inline-flex items-center justify-center">
                <svg viewBox="0 0 44 44" className="w-10 h-10 -rotate-90" aria-hidden="true">
                  <circle
                    cx="22"
                    cy="22"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(107,227,255,0.22)"
                    strokeWidth="2.5"
                  />
                  <circle
                    ref={progressCircleRef}
                    cx="22"
                    cy="22"
                    r={ringRadius}
                    fill="none"
                    stroke="#17BEFF"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringCircumference}
                  />
                </svg>
                <ArrowUp
                  className="w-4 h-4 text-[#17BEFF] absolute transition-transform group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </span>
              <span>{t.footer.backToTop}</span>
            </button>
          </div>
        </div>
      </footer>
    </>
  );
};
