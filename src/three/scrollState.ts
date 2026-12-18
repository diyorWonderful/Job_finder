import { subscribeViewportWatch } from '../utils/viewportWatch';

export const scrollState = {
  p: 0,
  earnStep: 0,
  lastChangedAt: 0,
};

export function readScrollProgress(): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 0;
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  return Math.min(1, Math.max(0, window.scrollY / max));
}

export function readEarnStepProgress(): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 0;
  const stepEls = Array.from(document.querySelectorAll<HTMLElement>('[data-roadmap-step]'));
  if (stepEls.length === 0) return 0;

  const focusY = window.innerHeight * 0.48;
  const centers = stepEls.map((el) => {
    const r = el.getBoundingClientRect();
    return r.top + r.height * 0.5;
  });

  if (focusY <= centers[0]) return 0;
  const lastIdx = centers.length - 1;
  if (focusY >= centers[lastIdx]) return lastIdx;

  for (let i = 1; i < centers.length; i++) {
    const a = centers[i - 1];
    const b = centers[i];
    if (focusY <= b) {
      const t = (focusY - a) / Math.max(1, b - a);
      return (i - 1) + Math.min(1, Math.max(0, t));
    }
  }
  return 0;
}

export function startScrollState(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const update = () => {
    const next = readScrollProgress();
    const nextEarn = readEarnStepProgress();
    if (Math.abs(next - scrollState.p) > 1e-5) {
      scrollState.p = next;
      scrollState.lastChangedAt =
        typeof performance !== 'undefined' ? performance.now() : Date.now();
    } else {
      scrollState.p = next;
    }
    scrollState.earnStep = nextEarn;
  };

  update();

  const ro =
    typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
  ro?.observe(document.body);

  const langObs =
    typeof MutationObserver !== 'undefined' ? new MutationObserver(update) : null;
  langObs?.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  if (document.fonts && typeof document.fonts.ready?.then === 'function') {
    document.fonts.ready.then(update).catch(() => {});
  }

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  const unsubViewport = subscribeViewportWatch(update);

  return () => {
    ro?.disconnect();
    langObs?.disconnect();
    window.removeEventListener('scroll', update);
    window.removeEventListener('resize', update);
    unsubViewport();
  };
}
