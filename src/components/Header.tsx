import React, { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Menu, Moon, Sparkles, Sun, X } from 'lucide-react';
import { CONFIG } from '../config';
import { useI18n } from '../i18n';
import { useMotionMode } from '../motion/MotionProvider';
import { useTheme } from '../utils/theme';
import { useRouter } from '../utils/router';
import { computeHeaderOverflow } from '../utils/headerLayout';
import { smoothScrollTo } from '../utils/scrollEngine';
import { updateHeaderHeightToken, useViewportWatch } from '../utils/viewportWatch';
import { LiquidGlass } from './LiquidGlass';
import { Magnetic } from './Magnetic';

const NAV_IDS = ['#roadmap', '#board', '/jobs', '#scanner', '#safety', '#roles', '#faq'] as const;
const LazyAuthMenu = React.lazy(() => import('./AuthMenu'));

function hasSupabaseSessionHint(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && /^sb-[a-z0-9-]+-auth-token$/i.test(k)) return true;
    }
  } catch {
    return false;
  }
  return false;
}

export const Header: React.FC = () => {
  const { lang, setLang, t } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const { manualLite, setManualLite, isFull, isReduced, isTouch } = useMotionMode();
  const { route, navigate } = useRouter();
  const viewport = useViewportWatch();

  const [hidden, setHidden] = useState(false);
  const [hasAuthHint, setHasAuthHint] = useState<boolean>(() => hasSupabaseSessionHint());
  const [activeHash, setActiveHash] = useState<string>('#roadmap');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [overflowState, setOverflowState] = useState<{
    visibleNavIds: string[];
    overflowNavIds: string[];
    visibleControlIds: string[];
    overflowControlIds: string[];
    needsBurger: boolean;
  }>({
    visibleNavIds: [...NAV_IDS],
    overflowNavIds: [],
    visibleControlIds: ['lang', 'lite', 'theme', 'auth'],
    overflowControlIds: [],
    needsBurger: false,
  });

  useEffect(() => {
    const sync = () => setHasAuthHint(hasSupabaseSessionHint());
    window.addEventListener('storage', sync);
    window.addEventListener('jf-auth-hint', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('jf-auth-hint', sync);
    };
  }, []);

  const headerRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const brandRef = useRef<HTMLAnchorElement>(null);
  const ctaRef = useRef<HTMLAnchorElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const burgerBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const measureRefs = useRef<Record<string, HTMLElement | null>>({});

  const lastYRef = useRef(0);
  const hoveringRef = useRef(false);
  const focusWithinRef = useRef(false);

  const navItems = useMemo(
    () => [
      { id: '#roadmap', label: t.nav.roadmap },
      { id: '#board', label: t.nav.board },
      { id: '/jobs', label: t.nav.jobs },
      { id: '#scanner', label: t.nav.scanner },
      { id: '#safety', label: t.nav.safety },
      { id: '#roles', label: t.nav.roles },
      { id: '#faq', label: t.nav.faq },
    ],
    [t.nav]
  );

  // Measure real text widths via hidden probe row and compute Priority+ overflow
  const recalcOverflow = useCallback(() => {
    const container = pillRef.current;
    const brandEl = brandRef.current;
    const ctaEl = ctaRef.current;
    if (!container || !brandEl || !ctaEl) return;

    const containerWidth = container.getBoundingClientRect().width;
    const brandWidth = brandEl.getBoundingClientRect().width;
    const ctaWidth = ctaEl.getBoundingClientRect().width;
    const burgerWidth = 44;

    const measuredNav = navItems.map((item) => ({
      id: item.id,
      width: measureRefs.current[`nav:${item.id}`]?.getBoundingClientRect().width ?? 96,
    }));

    const measuredControls = [
      {
        id: 'lang',
        width: measureRefs.current['ctrl:lang']?.getBoundingClientRect().width ?? 92,
      },
      {
        id: 'lite',
        width: measureRefs.current['ctrl:lite']?.getBoundingClientRect().width ?? 44,
      },
      {
        id: 'theme',
        width: measureRefs.current['ctrl:theme']?.getBoundingClientRect().width ?? 44,
      },
      {
        id: 'auth',
        width: measureRefs.current['ctrl:auth']?.getBoundingClientRect().width ?? 68,
      },
    ];

    const computed = computeHeaderOverflow({
      containerWidth,
      brandWidth,
      ctaWidth,
      burgerWidth,
      gapWidth: 8,
      paddingX: containerWidth < 460 ? 20 : 32,
      navItems: measuredNav,
      secondaryControls: measuredControls,
    });

    setOverflowState((prev) => {
      const same =
        prev.needsBurger === computed.needsBurger &&
        prev.visibleNavIds.join('|') === computed.visibleNavIds.join('|') &&
        prev.overflowNavIds.join('|') === computed.overflowNavIds.join('|') &&
        prev.visibleControlIds.join('|') === computed.visibleControlIds.join('|') &&
        prev.overflowControlIds.join('|') === computed.overflowControlIds.join('|');
      return same ? prev : computed;
    });
  }, [navItems]);

  useLayoutEffect(() => {
    recalcOverflow();
  }, [recalcOverflow, lang, viewport.width, viewport.dpr]);

  // Observe header dimensions -> update --header-h and Priority+ layout
  useEffect(() => {
    const header = headerRef.current;
    const pill = pillRef.current;
    if (!header || !pill || typeof ResizeObserver === 'undefined') return;

    const obs = new ResizeObserver(() => {
      updateHeaderHeightToken(header.getBoundingClientRect().height);
      recalcOverflow();
    });
    obs.observe(header);
    obs.observe(pill);
    updateHeaderHeightToken(header.getBoundingClientRect().height);
    return () => obs.disconnect();
  }, [recalcOverflow]);

  // Close drawer automatically if screen widens so nothing overflows anymore, or on route change
  useEffect(() => {
    if (!overflowState.needsBurger && drawerOpen) {
      setDrawerOpen(false);
    }
  }, [overflowState.needsBurger, drawerOpen]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [route]);

  // Hide-on-scroll-down / show-on-scroll-up (8px threshold, disabled when drawer open / hovered / focused / reduced) + hairline scroll progress
  useEffect(() => {
    const updateScroll = () => {
      const y = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, y / max));

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }

      if (isReduced || drawerOpen || hoveringRef.current || focusWithinRef.current) {
        setHidden(false);
        lastYRef.current = y;
        return;
      }

      if (y > 120 && y > lastYRef.current + 8) {
        setHidden(true);
      } else if (y < lastYRef.current - 8 || y < 80) {
        setHidden(false);
      }
      lastYRef.current = y;
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    return () => window.removeEventListener('scroll', updateScroll);
  }, [isReduced, drawerOpen]);

  // Track active section pill with IntersectionObserver
  useEffect(() => {
    if (route !== '/' || typeof IntersectionObserver === 'undefined') return;
    const els = NAV_IDS.filter((id) => id.startsWith('#'))
      .map((hash) => document.querySelector(hash))
      .filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveHash(`#${entry.target.id}`);
          }
        }
      },
      { rootMargin: '-38% 0px -48% 0px', threshold: 0.05 }
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [route]);

  // Drawer accessibility: inert background, scroll lock without shift, Esc close, focus trap
  useEffect(() => {
    const targets = Array.from(
      document.querySelectorAll('main, footer')
    ) as (HTMLElement & { inert?: boolean })[];

    if (!drawerOpen) {
      targets.forEach((node) => {
        node.inert = false;
      });
      document.body.style.overflow = '';
      return;
    }

    targets.forEach((node) => {
      node.inert = true;
    });
    document.body.style.overflow = 'hidden';

    // Move focus into drawer
    const raf = window.requestAnimationFrame(() => {
      const firstFocusable = drawerRef.current?.querySelector<HTMLElement>(
        'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
      );
      firstFocusable?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setDrawerOpen(false);
        window.requestAnimationFrame(() => burgerBtnRef.current?.focus());
        return;
      }

      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = Array.from(
          drawerRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      targets.forEach((node) => {
        node.inert = false;
      });
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  const handleNavClick = (id: string) => {
    setDrawerOpen(false);
    if (id.startsWith('/')) {
      navigate(id);
      return;
    }
    setActiveHash(id);
    if (route === '/') {
      window.history.replaceState({}, '', `/${id}`);
      smoothScrollTo(id);
    } else {
      navigate('/', id);
    }
  };

  const handlePillPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || !isFull || isTouch || e.pointerType === 'touch' || !pillRef.current) {
      return;
    }
    const rect = pillRef.current.getBoundingClientRect();
    pillRef.current.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    pillRef.current.style.setProperty('--my', `${e.clientY - rect.top}px`);
    pillRef.current.style.setProperty('--spot-alpha', '1');
  };

  const handlePillPointerLeave = () => {
    hoveringRef.current = false;
    pillRef.current?.style.setProperty('--spot-alpha', '0');
  };

  const visibleNavSet = new Set(overflowState.visibleNavIds);
  const visibleControlSet = new Set(overflowState.visibleControlIds);
  const overflowNavItems = navItems.filter((n) => !visibleNavSet.has(n.id));
  const overflowControlIds = overflowState.overflowControlIds;

  return (
    <>
      <header
        ref={headerRef}
        onPointerEnter={() => {
          hoveringRef.current = true;
          setHidden(false);
        }}
        onPointerLeave={handlePillPointerLeave}
        onFocusCapture={() => {
          focusWithinRef.current = true;
          setHidden(false);
        }}
        onBlurCapture={(e) => {
          if (!headerRef.current?.contains(e.relatedTarget as Node | null)) {
            focusWithinRef.current = false;
          }
        }}
        style={{
          zIndex: 'var(--z-header)',
          paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
          transform: hidden && !drawerOpen ? 'translate3d(0, -135%, 0)' : 'translate3d(0, 0, 0)',
        }}
        className="fixed top-0 left-0 right-0 transition-transform duration-300 ease-out pointer-events-none"
      >
        <div style={{ width: 'min(100% - 1.25rem, 80rem)', marginInline: 'auto' }} className="pointer-events-auto">
          <div ref={pillRef} onPointerMove={handlePillPointerMove} className="header-spotlight rounded-full">
            <LiquidGlass
              enableNativeLens
              tinted
              visible={!hidden && !drawerOpen}
              zIndex={46}
              radius={9999}
              className="relative z-[48] min-h-[3.5rem] px-2.5 sm:px-4 py-1.5 flex items-center justify-between gap-1.5 sm:gap-2 overflow-hidden"
            >
              {/* Left: Animated SVG Brand Mark + Wordmark */}
              <a
                ref={brandRef}
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  setDrawerOpen(false);
                  navigate('/');
                }}
                className="jf-brand-link relative z-10 inline-flex items-center gap-1.5 sm:gap-2 min-h-[2.75rem] px-0.5 sm:px-1 whitespace-nowrap shrink-0 font-extrabold tracking-tight"
              >
                <svg
                  viewBox="0 0 256 256"
                  fill="none"
                  aria-hidden="true"
                  className="jf-brand-mark w-7 h-7 sm:w-8 sm:h-8 rounded-[0.625rem] shrink-0"
                >
                  <rect width="256" height="256" rx="56" fill="#021A6E" />
                  <rect
                    x="4"
                    y="4"
                    width="248"
                    height="248"
                    rx="52"
                    stroke="#17BEFF"
                    strokeOpacity="0.28"
                    strokeWidth="4"
                  />
                  {/* Magnifying glass ring + handle */}
                  <circle
                    cx="114"
                    cy="108"
                    r="54"
                    stroke="#17BEFF"
                    strokeWidth="15"
                    className="jf-lens-ring"
                  />
                  <path
                    d="M156 150L198 192"
                    stroke="#6BE3FF"
                    strokeWidth="16"
                    strokeLinecap="round"
                  />
                  {/* Briefcase inside lens */}
                  <g className="jf-briefcase">
                    <path
                      d="M98 92V84C98 80.6863 100.686 78 104 78H124C127.314 78 130 80.6863 130 84V92"
                      stroke="#FFFFFF"
                      strokeWidth="7"
                      strokeLinecap="round"
                    />
                    <rect x="82" y="92" width="64" height="42" rx="10" fill="#FFFFFF" />
                    <path d="M82 108H146" stroke="#021A6E" strokeWidth="4" />
                    <rect x="108" y="104" width="12" height="8" rx="3" fill="#17BEFF" />
                  </g>
                  {/* 3 subtle sparkles revealed on hover/focus */}
                  <circle cx="52" cy="54" r="7" fill="#6BE3FF" className="jf-sparkle jf-sparkle-1" />
                  <circle cx="204" cy="64" r="6" fill="#17BEFF" className="jf-sparkle jf-sparkle-2" />
                  <circle cx="64" cy="196" r="5" fill="#FFFFFF" className="jf-sparkle jf-sparkle-3" />
                </svg>

                <span className="text-[clamp(0.95rem,1.8vw,1.125rem)] text-[var(--text-primary)] whitespace-nowrap">
                  Job<span className="text-[#17BEFF]">Finder</span>
                </span>
              </a>

              {/* Center: Priority+ Navigation Links */}
              {overflowState.visibleNavIds.length > 0 && (
                <nav
                  aria-label="Primary"
                  data-testid="header-primary-nav"
                  className="relative z-10 flex items-center gap-1 min-w-0"
                >
                  {navItems
                    .filter((item) => visibleNavSet.has(item.id))
                    .map((item) => {
                      const isActive = item.id.startsWith('/')
                        ? route === item.id
                        : route === '/' && activeHash === item.id;
                      return (
                        <a
                          key={item.id}
                          href={item.id}
                          onClick={(e) => {
                            e.preventDefault();
                            handleNavClick(item.id);
                          }}
                          className="relative px-3 py-2 min-h-[2.75rem] inline-flex items-center text-[0.84rem] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors"
                        >
                          {isActive && (
                            <motion.span
                              layoutId="nav-active-pill"
                              transition={
                                isReduced
                                  ? { duration: 0 }
                                  : { type: 'spring', stiffness: 360, damping: 30 }
                              }
                              className="absolute inset-0 rounded-full bg-[#17BEFF]/18 border border-[#17BEFF]/38"
                            />
                          )}
                          <span className="relative z-10">{item.label}</span>
                        </a>
                      );
                    })}
                </nav>
              )}

              {/* Right: Secondary Controls (if space permits) + Persistent CTA + Overflow Burger */}
              <div className="relative z-10 flex items-center gap-1.5 sm:gap-2 shrink-0">
                {visibleControlSet.has('lang') && (
                  <div
                    role="group"
                    aria-label={t.controls.langSwitch}
                    className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() => setLang('ru')}
                      aria-pressed={lang === 'ru'}
                      className={`px-2 min-h-[2.75rem] min-w-[2.75rem] rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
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
                      className={`px-2 min-h-[2.75rem] min-w-[2.75rem] rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                        lang === 'uz'
                          ? 'bg-[#0A63FF] text-white'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      UZ
                    </button>
                  </div>
                )}

                {visibleControlSet.has('lite') && (
                  <button
                    type="button"
                    onClick={() => setManualLite(!manualLite)}
                    disabled={isReduced}
                    aria-pressed={manualLite}
                    title={t.controls.liteMode}
                    aria-label={t.controls.liteMode}
                    className={`inline-flex items-center justify-center w-11 min-h-[2.75rem] rounded-full border transition-colors shrink-0 ${
                      manualLite
                        ? 'bg-[#17BEFF]/20 border-[#17BEFF] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    } disabled:opacity-50`}
                  >
                    <Sparkles className="w-4 h-4 text-[#17BEFF]" aria-hidden="true" />
                  </button>
                )}

                {visibleControlSet.has('theme') && (
                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={theme === 'dark' ? t.controls.themeLight : t.controls.themeDark}
                    title={theme === 'dark' ? t.controls.themeLight : t.controls.themeDark}
                    className="inline-flex items-center justify-center w-11 min-h-[2.75rem] rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors shrink-0"
                  >
                    {theme === 'dark' ? (
                      <Sun className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Moon className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                )}

                {visibleControlSet.has('auth') &&
                  (hasAuthHint ? (
                    <Suspense
                      fallback={
                        <span className="inline-flex w-11 min-h-[2.75rem] rounded-full border border-[var(--border-subtle)] shrink-0" />
                      }
                    >
                      <LazyAuthMenu />
                    </Suspense>
                  ) : (
                    <a
                      href="/login"
                      onClick={(e) => {
                        e.preventDefault();
                        navigate('/login');
                      }}
                      className="inline-flex items-center justify-center min-h-[2.75rem] px-3 rounded-full border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)] hover:border-[#17BEFF] whitespace-nowrap shrink-0 transition-colors"
                    >
                      {t.nav.login}
                    </a>
                  ))}

                {/* Primary Telegram CTA — ALWAYS visible */}
                <Magnetic maxOffset={8} className="shrink-0">
                  <a
                    ref={ctaRef}
                    href={CONFIG.telegramBotUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="header-cta"
                    className="inline-flex items-center justify-center min-h-[2.75rem] px-2.5 sm:px-4 py-2 rounded-full bg-[#0A63FF] hover:bg-[#0A56F0] text-white text-[clamp(0.7rem,1.4vw,0.875rem)] font-bold shadow-[0_10px_28px_-10px_rgba(10,99,255,0.75)] transition-colors whitespace-nowrap shrink-0"
                  >
                    {t.nav.openTelegram}
                  </a>
                </Magnetic>

                {overflowState.needsBurger && (
                  <button
                    ref={burgerBtnRef}
                    type="button"
                    data-testid="header-burger-btn"
                    aria-expanded={drawerOpen}
                    aria-controls="header-drawer"
                    aria-label={drawerOpen ? t.nav.menuClose : t.nav.menuOpen}
                    onClick={() => setDrawerOpen((v) => !v)}
                    className="inline-flex items-center justify-center w-11 min-h-[2.75rem] rounded-full border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[#17BEFF] transition-colors shrink-0"
                  >
                    {drawerOpen ? (
                      <X className="w-5 h-5" aria-hidden="true" />
                    ) : (
                      <Menu className="w-5 h-5" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>

              {/* Scroll progress hairline along bottom of pill */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-5 right-5 h-[2px] overflow-hidden rounded-full bg-white/10"
              >
                <div
                  ref={progressBarRef}
                  data-testid="header-scroll-hairline"
                  className="h-full origin-left bg-gradient-to-r from-[#0A56F0] via-[#17BEFF] to-[#6BE3FF]"
                  style={{ transform: 'scaleX(0)' }}
                />
              </div>
            </LiquidGlass>
          </div>
        </div>

        {/* Hidden measurement strip for accurate Priority+ text widths */}
        <div
          aria-hidden="true"
          className="fixed -top-[9999px] left-0 pointer-events-none opacity-0 flex items-center gap-2 whitespace-nowrap"
        >
          {navItems.map((item) => (
            <span
              key={item.id}
              ref={(el) => {
                measureRefs.current[`nav:${item.id}`] = el;
              }}
              className="px-3 py-2 text-[0.84rem] font-semibold inline-flex items-center"
            >
              {item.label}
            </span>
          ))}
          <div
            ref={(el) => {
              measureRefs.current['ctrl:lang'] = el;
            }}
            className="inline-flex items-center p-0.5"
          >
            <span className="px-2 min-w-[2.75rem] text-xs font-bold">RU</span>
            <span className="px-2 min-w-[2.75rem] text-xs font-bold">UZ</span>
          </div>
          <span
            ref={(el) => {
              measureRefs.current['ctrl:lite'] = el;
            }}
            className="w-11 inline-block"
          />
          <span
            ref={(el) => {
              measureRefs.current['ctrl:theme'] = el;
            }}
            className="w-11 inline-block"
          />
          <span
            ref={(el) => {
              measureRefs.current['ctrl:auth'] = el;
            }}
            className="px-3 text-xs font-bold inline-block"
          >
            {t.nav.login}
          </span>
        </div>
      </header>

      {/* Fullscreen Glass Burger Drawer */}
      {drawerOpen && (
        <div
          id="header-drawer"
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label={t.nav.menuOpen}
          data-testid="header-drawer"
          style={{ zIndex: 'var(--z-menu)' }}
          className="fixed inset-0 p-4 sm:p-8 flex items-center justify-center bg-[#020F4A]/65 backdrop-blur-xl"
        >
          <LiquidGlass
            enableNativeLens
            tinted
            visible={drawerOpen}
            zIndex={58}
            radius={28}
            className="w-full max-w-[36rem] max-h-[88dvh] overflow-y-auto p-6 sm:p-8 flex flex-col gap-5"
          >
            <div className="flex items-center justify-between gap-4">
              <span className="text-lg font-extrabold text-[var(--text-primary)]">
                Job<span className="text-[#17BEFF]">Finder</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  window.requestAnimationFrame(() => burgerBtnRef.current?.focus());
                }}
                aria-label={t.nav.menuClose}
                className="w-11 h-11 rounded-full border border-[var(--border-subtle)] inline-flex items-center justify-center text-[var(--text-primary)] hover:border-[#17BEFF]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label={t.nav.menuOpen} className="flex flex-col gap-1.5">
              {(overflowNavItems.length > 0 ? overflowNavItems : navItems).map((item) => {
                const isActive = item.id.startsWith('/')
                  ? route === item.id
                  : route === '/' && activeHash === item.id;
                return (
                  <a
                    key={item.id}
                    href={item.id}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(item.id);
                    }}
                    className={`px-4 py-3 min-h-[2.75rem] rounded-[0.85rem] text-base font-bold flex items-center justify-between transition-colors ${
                      isActive
                        ? 'bg-[#17BEFF]/20 text-[var(--text-primary)] border border-[#17BEFF]/45'
                        : 'text-[var(--text-primary)] hover:bg-[#17BEFF]/12'
                    }`}
                  >
                    <span>{item.label}</span>
                  </a>
                );
              })}
            </nav>

            {overflowControlIds.length > 0 && (
              <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap gap-2">
                {overflowControlIds.includes('lang') && (
                  <button
                    type="button"
                    onClick={() => setLang(lang === 'ru' ? 'uz' : 'ru')}
                    className="px-4 min-h-[2.75rem] rounded-full border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)]"
                  >
                    {lang === 'ru' ? 'RU → UZ' : 'UZ → RU'}
                  </button>
                )}
                {overflowControlIds.includes('lite') && (
                  <button
                    type="button"
                    onClick={() => setManualLite(!manualLite)}
                    disabled={isReduced}
                    aria-pressed={manualLite}
                    className="inline-flex items-center gap-2 px-4 min-h-[2.75rem] rounded-full border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)] disabled:opacity-50"
                  >
                    <Sparkles className="w-4 h-4 text-[#17BEFF]" aria-hidden="true" />
                    <span>{t.controls.liteMode}</span>
                  </button>
                )}
                {overflowControlIds.includes('theme') && (
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="inline-flex items-center gap-2 px-4 min-h-[2.75rem] rounded-full border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)]"
                  >
                    {theme === 'dark' ? (
                      <Sun className="w-4 h-4 text-[#17BEFF]" aria-hidden="true" />
                    ) : (
                      <Moon className="w-4 h-4 text-[#0A63FF]" aria-hidden="true" />
                    )}
                    <span>{theme === 'dark' ? t.controls.themeLight : t.controls.themeDark}</span>
                  </button>
                )}
                {overflowControlIds.includes('auth') && (
                  <a
                    href={hasAuthHint ? '/account' : '/login'}
                    onClick={(e) => {
                      e.preventDefault();
                      setDrawerOpen(false);
                      navigate(hasAuthHint ? '/account' : '/login');
                    }}
                    className="inline-flex items-center px-4 min-h-[2.75rem] rounded-full border border-[#17BEFF]/55 text-xs font-bold text-[#17BEFF]"
                  >
                    {t.nav.login}
                  </a>
                )}
              </div>
            )}

            <a
              href={CONFIG.telegramBotUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 px-5 py-3.5 min-h-[2.75rem] rounded-full bg-[#0A63FF] hover:bg-[#0A56F0] text-white text-center text-sm font-extrabold"
            >
              {t.nav.openTelegram}
            </a>
          </LiquidGlass>
        </div>
      )}
    </>
  );
};
