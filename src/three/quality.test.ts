import { describe, expect, it } from 'vitest';
import { detectQualityTier, downgradeTier } from './quality';

describe('3D quality tier detection', () => {
  it('selects high on capable desktop hardware', () => {
    expect(
      detectQualityTier({
        cores: 8,
        memory: 8,
        coarsePointer: false,
        viewportWidth: 1440,
        mobileUa: false,
        saveData: false,
      })
    ).toBe('high');
  });

  it('selects mid on 4-core or 4GB desktops', () => {
    expect(
      detectQualityTier({
        cores: 4,
        memory: 8,
        coarsePointer: false,
        viewportWidth: 1280,
      })
    ).toBe('mid');

    expect(
      detectQualityTier({
        cores: 8,
        memory: 4,
        coarsePointer: false,
        viewportWidth: 1280,
      })
    ).toBe('mid');
  });

  it('forces low tier for 360-430px phone viewports, coarse pointers, mobile UA, or saveData', () => {
    expect(detectQualityTier({ cores: 8, memory: 8, viewportWidth: 390 })).toBe('low');
    expect(detectQualityTier({ cores: 8, memory: 8, coarsePointer: true })).toBe('low');
    expect(detectQualityTier({ cores: 8, memory: 8, mobileUa: true })).toBe('low');
    expect(detectQualityTier({ cores: 8, memory: 8, saveData: true })).toBe('low');
    expect(detectQualityTier({ cores: 2, memory: 8, viewportWidth: 1440 })).toBe('low');
  });

  it('downgrades one step at a time and bottoms out at low', () => {
    expect(downgradeTier('high')).toBe('mid');
    expect(downgradeTier('mid')).toBe('low');
    expect(downgradeTier('low')).toBe('low');
  });
});
