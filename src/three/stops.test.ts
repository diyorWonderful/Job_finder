import { describe, expect, it } from 'vitest';
import { sample, STOP_CFG, type Stop } from './stops';

describe('3D scroll stops interpolation', () => {
  const fixture: Stop[] = [
    { id: 'hero', p: 0, ...STOP_CFG.hero },
    { id: 'earn', p: 0.25, ...STOP_CFG.earn },
    { id: 'board', p: 0.5, ...STOP_CFG.board },
    { id: 'scanner', p: 0.65, ...STOP_CFG.scanner },
    { id: 'safety', p: 0.8, ...STOP_CFG.safety },
    { id: 'finale', p: 1, ...STOP_CFG.finale },
  ];

  it('defines quiet mood (0.15) for safety station and bright mood (1) for hero/earn/finale', () => {
    expect(STOP_CFG.safety.mood).toBe(0.15);
    expect(STOP_CFG.hero.mood).toBe(1);
    expect(STOP_CFG.earn.mood).toBe(1);
    expect(STOP_CFG.finale.mood).toBe(1);
  });

  it('returns sensible fallback values when stops list is empty', () => {
    expect(sample(0.5, [], 'z')).toBe(6);
    expect(sample(0.5, [], 'mood')).toBe(1);
  });

  it('clamps below first stop and above last stop', () => {
    expect(sample(-0.2, fixture, 'z')).toBe(STOP_CFG.hero.z);
    expect(sample(0, fixture, 'z')).toBe(STOP_CFG.hero.z);
    expect(sample(1.4, fixture, 'z')).toBe(STOP_CFG.finale.z);
    expect(sample(1, fixture, 'mood')).toBe(STOP_CFG.finale.mood);
  });

  it('interpolates smoothly via smoothstep across adjacent stops', () => {
    // Midpoint between hero (z=6, p=0) and earn (z=-2, p=0.25) -> t=0.5 -> smoothstep=0.5 -> z=2
    expect(sample(0.125, fixture, 'z')).toBeCloseTo(2, 5);
    // At exact safety station stop p=0.8 -> mood is 0.15
    expect(sample(0.8, fixture, 'mood')).toBeCloseTo(0.15, 5);
    // Depth moves monotonically forward (decreasing z) along page scroll
    let prevZ = sample(0, fixture, 'z');
    for (let p = 0.05; p <= 1; p += 0.05) {
      const z = sample(p, fixture, 'z');
      expect(z).toBeLessThanOrEqual(prevZ);
      prevZ = z;
    }
  });
});
