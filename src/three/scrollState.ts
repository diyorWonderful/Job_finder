import { subscribeViewportWatch } from '../utils/viewportWatch';

export const scrollState = {
  p: 0,
  lastChangedAt: 0,
};

export function readScrollProgress(): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 0;
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  return Math.min(1, Math.max(0, window.scrollY / max));
}

export function startScrollState(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const update = () => {
    const next = readScrollProgress();
    if (Math.abs(next - scrollState.p) > 1e-5) {
      scrollState.p = next;
      scrollState.lastChangedAt =
        typeof performance !== 'undefined' ? performance.now() : Date.now();
    } else {
      scrollState.p = next;
    }
  };

  scrollState.p = readScrollProgress();
  scrollState.lastChangedAt =
    typeof performance !== 'undefined' ? performance.now() : Date.now();

  const ro =
    typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
  ro?.observe(document.body);
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  const unsubViewport = subscribeViewportWatch(update);

  return () => {
    ro?.disconnect();
    window.removeEventListener('scroll', update);
    window.removeEventListener('resize', update);
    unsubViewport();
  };
}
