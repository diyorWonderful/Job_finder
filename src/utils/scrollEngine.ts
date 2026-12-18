import Lenis from 'lenis';
import { setViewportRefreshBridge } from './viewportWatch';

let lenisInstance: Lenis | null = null;
let rafId = 0;

export function getLenis(): Lenis | null {
  return lenisInstance;
}

export function initScrollEngine(reducedMotion: boolean): () => void {
  if (typeof window === 'undefined') return () => {};

  if (reducedMotion) {
    if (lenisInstance) {
      lenisInstance.destroy();
      lenisInstance = null;
    }
    setViewportRefreshBridge(null);
    return () => {};
  }

  const lenis = new Lenis({
    duration: 1.05,
    lerp: 0.11,
    smoothWheel: true,
    syncTouch: false,
    respectReducedMotion: true,
    // CRITICAL: never block or smooth Ctrl+wheel / Meta+wheel browser zoom
    virtualScroll: ({ event }) => {
      if (event.ctrlKey || event.metaKey) return false;
      return true;
    },
  });

  lenisInstance = lenis;
  setViewportRefreshBridge(() => {
    lenis.resize();
  });

  const tick = (time: number) => {
    if (!document.hidden && lenisInstance === lenis) {
      lenis.raf(time);
    }
    rafId = window.requestAnimationFrame(tick);
  };

  rafId = window.requestAnimationFrame(tick);

  return () => {
    window.cancelAnimationFrame(rafId);
    setViewportRefreshBridge(null);
    if (lenisInstance === lenis) {
      lenisInstance = null;
    }
    lenis.destroy();
  };
}

export function smoothScrollTo(
  target: string | number | HTMLElement,
  opts?: { immediate?: boolean; offset?: number }
): void {
  if (typeof window === 'undefined') return;
  const reduced = document.documentElement.getAttribute('data-motion') === 'reduced';

  if (lenisInstance && !reduced && !opts?.immediate) {
    lenisInstance.scrollTo(target, {
      offset: opts?.offset ?? -80,
      immediate: false,
    });
    return;
  }

  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: reduced || opts?.immediate ? 'auto' : 'smooth' });
    return;
  }

  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (el) {
    el.scrollIntoView({ behavior: reduced || opts?.immediate ? 'auto' : 'smooth', block: 'start' });
  }
}
