import { describe, expect, it } from 'vitest';
import {
  DARK_PALETTES,
  LIGHT_PALETTES,
  easeInOutCubic,
  getPaletteForSection,
  hexToRgb,
  isCalmRoute,
  lerpColorOklab,
  lerpNumber,
  oklabToRgb,
  rgbToOklab,
} from './palettes';

describe('palettes and OKLab color utilities', () => {
  it('parses 3-digit and 6-digit hex codes and falls back safely on invalid hex', () => {
    const blue = hexToRgb('#0A63FF');
    expect(blue.r).toBeCloseTo(10 / 255, 4);
    expect(blue.g).toBeCloseTo(99 / 255, 4);
    expect(blue.b).toBeCloseTo(1, 4);

    const shortWhite = hexToRgb('#fff');
    expect(shortWhite).toEqual({ r: 1, g: 1, b: 1 });

    const invalid = hexToRgb('not-a-color');
    expect(invalid.r).toBeGreaterThanOrEqual(0);
    expect(invalid.b).toBeLessThanOrEqual(1);
  });

  it('round-trips sRGB <-> OKLab accurately within perceptual precision', () => {
    const source = hexToRgb('#17BEFF');
    const lab = rgbToOklab(source);
    const back = oklabToRgb(lab);
    expect(back.r).toBeCloseTo(source.r, 3);
    expect(back.g).toBeCloseTo(source.g, 3);
    expect(back.b).toBeCloseTo(source.b, 3);
  });

  it('interpolates colors cleanly in OKLab with clamped t endpoints', () => {
    const a = hexToRgb('#0A63FF');
    const b = hexToRgb('#17BEFF');

    expect(lerpColorOklab(a, b, -0.5)).toEqual(a);
    expect(lerpColorOklab(a, b, 1.5)).toEqual(b);

    const mid = lerpColorOklab(a, b, 0.5);
    expect(mid.r).toBeGreaterThanOrEqual(0);
    expect(mid.r).toBeLessThanOrEqual(1);
    expect(mid.g).toBeGreaterThan(a.g);
    expect(mid.g).toBeLessThan(b.g);
    expect(mid.b).toBeCloseTo(1, 2);
  });

  it('returns distinct dark and light palettes for sections and marks safety as calmStatic', () => {
    const heroDark = getPaletteForSection('hero', 'dark');
    const heroLight = getPaletteForSection('hero', 'light');
    expect(heroDark.color1).toBe(DARK_PALETTES.hero.color1);
    expect(heroLight.color1).toBe(LIGHT_PALETTES.hero.color1);
    expect(heroDark.color1).not.toBe(heroLight.color1);

    const safetyDark = getPaletteForSection('safety', 'dark');
    expect(safetyDark.calmStatic).toBe(true);
    expect(safetyDark.uSpeed).toBe(0);

    const finale = getPaletteForSection('site-footer', 'dark');
    expect(finale.key).toBe('finale');

    const unknown = getPaletteForSection('missing-id', 'dark');
    expect(unknown.key).toBe('hero');
  });

  it('identifies calm secondary routes and eases clamped numbers', () => {
    expect(isCalmRoute('/')).toBe(false);
    expect(isCalmRoute('/rules')).toBe(true);
    expect(isCalmRoute('/safety')).toBe(true);
    expect(isCalmRoute('/privacy')).toBe(true);
    expect(isCalmRoute('/support')).toBe(true);

    expect(easeInOutCubic(-1)).toBe(0);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5, 5);
    expect(easeInOutCubic(2)).toBe(1);
    expect(lerpNumber(10, 20, 0.25)).toBeCloseTo(12.5, 5);
  });
});
