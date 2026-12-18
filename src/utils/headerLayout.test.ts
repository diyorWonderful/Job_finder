import { describe, expect, it } from 'vitest';
import { computeHeaderOverflow } from './headerLayout';

const NAV_ITEMS = [
  { id: 'how', width: 100 },
  { id: 'board', width: 120 },
  { id: 'scanner', width: 150 },
  { id: 'safety', width: 110 },
  { id: 'roles', width: 85 },
  { id: 'faq', width: 50 },
];

const CONTROLS = [
  { id: 'lang', width: 70 },
  { id: 'theme', width: 38 },
];

describe('computeHeaderOverflow (Priority+ navigation)', () => {
  it('keeps all 6 nav items and controls visible without burger on wide desktop', () => {
    const result = computeHeaderOverflow({
      containerWidth: 1280,
      brandWidth: 140,
      ctaWidth: 170,
      burgerWidth: 42,
      gapWidth: 8,
      paddingX: 28,
      navItems: NAV_ITEMS,
      secondaryControls: CONTROLS,
    });

    expect(result.needsBurger).toBe(false);
    expect(result.visibleNavIds).toEqual(['how', 'board', 'scanner', 'safety', 'roles', 'faq']);
    expect(result.overflowNavIds).toEqual([]);
    expect(result.visibleControlIds).toEqual(['lang', 'theme']);
    expect(result.overflowControlIds).toEqual([]);
  });

  it('drops nav items right-to-left while preserving CTA and controls on tablet widths', () => {
    const result = computeHeaderOverflow({
      containerWidth: 780,
      brandWidth: 140,
      ctaWidth: 170,
      burgerWidth: 42,
      gapWidth: 8,
      paddingX: 24,
      navItems: NAV_ITEMS,
      secondaryControls: CONTROLS,
    });

    expect(result.needsBurger).toBe(true);
    expect(result.visibleControlIds).toEqual(['lang', 'theme']);
    expect(result.overflowControlIds).toEqual([]);
    expect(result.visibleNavIds.length).toBeGreaterThan(0);
    expect(result.visibleNavIds.length).toBeLessThan(NAV_ITEMS.length);
    // Prefix invariant: visible items are always a contiguous left prefix, overflow is the right suffix
    expect([...result.visibleNavIds, ...result.overflowNavIds]).toEqual(
      NAV_ITEMS.map((item) => item.id),
    );
  });

  it('collapses secondary controls into the overflow drawer under extreme 500% zoom budgets', () => {
    const result = computeHeaderOverflow({
      containerWidth: 280,
      brandWidth: 110,
      ctaWidth: 110,
      burgerWidth: 38,
      gapWidth: 6,
      paddingX: 16,
      navItems: NAV_ITEMS,
      secondaryControls: CONTROLS,
    });

    expect(result.needsBurger).toBe(true);
    expect(result.visibleNavIds).toEqual([]);
    expect(result.overflowNavIds).toEqual(['how', 'board', 'scanner', 'safety', 'roles', 'faq']);
    expect(result.overflowControlIds.length).toBeGreaterThan(0);
  });
});
