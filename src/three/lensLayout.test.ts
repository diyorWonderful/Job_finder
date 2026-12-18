import { describe, expect, it } from 'vitest';
import { computeLensLayout, HERO_LENS_MODEL_SPAN } from './lensLayout';

describe('computeLensLayout', () => {
  it('places the lens inside the right frustum with >= 4% margin and clear of text on 1440x900 desktop', () => {
    const res = computeLensLayout(
      { cameraZ: 6, fovDeg: 40, aspect: 1440 / 900 },
      0,
      780,
      1440,
      1
    );

    expect(res.narrow).toBe(false);
    const halfSpan = res.diameter / 2;
    const rightMarginWorld = 0.04 * res.visW;
    expect(res.x + halfSpan).toBeLessThanOrEqual(res.visW / 2 - rightMarginWorld + 1e-6);

    const textRightWorld = ((780 + 24) * res.visW) / 1440 - res.visW / 2;
    expect(res.x - halfSpan).toBeGreaterThanOrEqual(textRightWorld - 1e-6);
    expect(res.scale).toBeCloseTo(res.diameter / HERO_LENS_MODEL_SPAN, 5);
  });

  it('switches to narrow top-right dimmed placement on 390px mobile and keeps ring inside frame', () => {
    const res = computeLensLayout(
      { cameraZ: 6, fovDeg: 40, aspect: 390 / 844 },
      0,
      350,
      390,
      1
    );

    expect(res.narrow).toBe(true);
    expect(res.diameter).toBeLessThanOrEqual(res.visW * 0.55 + 1e-6);
    expect(res.y).toBeGreaterThan(0);
    expect(res.x + res.diameter / 2).toBeLessThanOrEqual(res.visW / 2);
  });

  it('handles 150% and 200% zoom cleanly without overflowing the right edge', () => {
    const zoom150 = computeLensLayout(
      { cameraZ: 6, fovDeg: 40, aspect: 960 / 600 },
      0,
      540,
      960,
      1.5
    );
    expect(zoom150.narrow).toBe(true);
    expect(zoom150.x + zoom150.diameter / 2).toBeLessThanOrEqual(zoom150.visW / 2);

    const zoom200 = computeLensLayout(
      { cameraZ: 6, fovDeg: 40, aspect: 720 / 450 },
      0,
      680,
      720,
      2
    );
    expect(zoom200.narrow).toBe(true);
    expect(zoom200.x + zoom200.diameter / 2).toBeLessThanOrEqual(zoom200.visW / 2);
  });
});
