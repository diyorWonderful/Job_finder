export type SectionStopId = 'hero' | 'earn' | 'board' | 'scanner' | 'safety' | 'finale';

export interface Stop {
  id: string;
  p: number;
  z: number;
  mood: number;
}

export const STOP_CFG: Record<SectionStopId, { z: number; mood: number }> = {
  hero: { z: 6, mood: 1 },
  earn: { z: -2, mood: 1 },
  board: { z: -10, mood: 0.6 },
  scanner: { z: -16, mood: 0.6 },
  safety: { z: -20, mood: 0.15 },
  finale: { z: -26, mood: 1 },
};

export function measureStops(): Stop[] {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return [
      { id: 'hero', p: 0, ...STOP_CFG.hero },
      { id: 'earn', p: 0.2, ...STOP_CFG.earn },
      { id: 'board', p: 0.4, ...STOP_CFG.board },
      { id: 'scanner', p: 0.6, ...STOP_CFG.scanner },
      { id: 'safety', p: 0.78, ...STOP_CFG.safety },
      { id: 'finale', p: 0.96, ...STOP_CFG.finale },
    ];
  }

  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const stops = Array.from(document.querySelectorAll<HTMLElement>('[data-section]'))
    .map((el) => {
      const id = el.dataset.section || 'hero';
      const rect = el.getBoundingClientRect();
      const center = rect.top + window.scrollY + rect.height * 0.5 - window.innerHeight * 0.5;
      const rawP = id === 'hero' ? Math.min(0.05, Math.max(0, center / max)) : center / max;
      const cfg = STOP_CFG[id as SectionStopId] ?? { z: 0, mood: 1 };
      return {
        id,
        p: Math.min(1, Math.max(0, rawP)),
        z: cfg.z,
        mood: cfg.mood,
      };
    })
    .sort((a, b) => a.p - b.p);

  return stops;
}

export function sample(p: number, stops: Stop[], key: 'z' | 'mood'): number {
  if (!stops.length) return key === 'z' ? 6 : 1;
  const clampedP = Number.isFinite(p) ? Math.min(1, Math.max(0, p)) : 0;
  if (clampedP <= stops[0].p) return stops[0][key];

  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1];
    const b = stops[i];
    if (clampedP <= b.p) {
      const t = (clampedP - a.p) / Math.max(1e-6, b.p - a.p);
      const e = t * t * (3 - 2 * t);
      return a[key] + (b[key] - a[key]) * e;
    }
  }

  return stops[stops.length - 1][key];
}
