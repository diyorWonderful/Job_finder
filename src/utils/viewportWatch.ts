import { useEffect, useState } from 'react';

export interface ViewportMetrics {
  width: number;
  height: number;
  dpr: number;
  effectiveDpr: number;
  scale: number;
}

type Listener = (metrics: ViewportMetrics) => void;

const listeners = new Set<Listener>();
let initialized = false;
let debounceTimer = 0;
let dprMediaQuery: MediaQueryList | null = null;
let dprListener: (() => void) | null = null;
let extraRefreshCallback: (() => void) | null = null;

export function clampEffectiveDpr(dpr: number, isMobileWidth: boolean): number {
  const safeDpr = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  const maxDpr = isMobileWidth ? 1.5 : 1.5;
  return Math.max(1, Math.min(maxDpr, safeDpr));
}

export function readViewportMetrics(): ViewportMetrics {
  if (typeof window === 'undefined') {
    return { width: 1440, height: 900, dpr: 1, effectiveDpr: 1, scale: 1 };
  }
  const width = window.visualViewport?.width ?? window.innerWidth;
  const height = window.visualViewport?.height ?? window.innerHeight;
  const dpr = window.devicePixelRatio || 1;
  const scale = window.visualViewport?.scale ?? 1;
  return {
    width,
    height,
    dpr,
    effectiveDpr: clampEffectiveDpr(dpr, window.innerWidth < 768),
    scale,
  };
}

let currentMetrics: ViewportMetrics = readViewportMetrics();

export function setViewportRefreshBridge(cb: (() => void) | null): void {
  extraRefreshCallback = cb;
}

export function updateHeaderHeightToken(heightPx: number): void {
  if (typeof document === 'undefined' || !Number.isFinite(heightPx) || heightPx <= 0) return;
  const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const heightRem = heightPx / rootFontSize;
  document.documentElement.style.setProperty('--header-h', `${heightRem.toFixed(3)}rem`);
}

function bindDprWatcher(onChange: () => void): void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
  if (dprMediaQuery && dprListener) {
    dprMediaQuery.removeEventListener('change', dprListener);
  }
  const dpr = window.devicePixelRatio || 1;
  const mq = window.matchMedia(`(resolution: ${dpr}dppx)`);
  const handler = () => {
    bindDprWatcher(onChange);
    onChange();
  };
  mq.addEventListener('change', handler);
  dprMediaQuery = mq;
  dprListener = handler;
}

function flushMetrics(): void {
  currentMetrics = readViewportMetrics();
  extraRefreshCallback?.();
  listeners.forEach((fn) => fn(currentMetrics));
}

function scheduleMetricsUpdate(): void {
  if (typeof window === 'undefined') return;
  window.clearTimeout(debounceTimer);
  debounceTimer = window.setTimeout(flushMetrics, 150);
}

function ensureWatcher(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  currentMetrics = readViewportMetrics();

  window.addEventListener('resize', scheduleMetricsUpdate, { passive: true });
  window.visualViewport?.addEventListener('resize', scheduleMetricsUpdate, { passive: true });
  bindDprWatcher(scheduleMetricsUpdate);
}

export function subscribeViewportWatch(listener: Listener): () => void {
  ensureWatcher();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useViewportWatch(): ViewportMetrics {
  const [metrics, setMetrics] = useState<ViewportMetrics>(() => {
    ensureWatcher();
    return currentMetrics;
  });

  useEffect(() => {
    return subscribeViewportWatch(setMetrics);
  }, []);

  return metrics;
}
