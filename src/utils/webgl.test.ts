import { describe, expect, it } from 'vitest';
import { WebGLBudgetTracker } from './webgl';

describe('WebGLBudgetTracker', () => {
  it('enforces a strict ceiling of 2 simultaneous live WebGL contexts', () => {
    const tracker = new WebGLBudgetTracker(2);

    expect(tracker.count()).toBe(0);
    expect(tracker.hasRoom()).toBe(true);

    expect(tracker.acquire('background-shader')).toBe(true);
    expect(tracker.acquire('footer-logo')).toBe(true);
    expect(tracker.count()).toBe(2);
    expect(tracker.hasRoom()).toBe(false);

    // Re-acquiring an already tracked id is idempotent
    expect(tracker.acquire('footer-logo')).toBe(true);
    expect(tracker.count()).toBe(2);

    // A third context must be rejected while 2 are live
    expect(tracker.acquire('header-extra')).toBe(false);
    expect(tracker.count()).toBe(2);
    expect(tracker.list()).toEqual(['background-shader', 'footer-logo']);

    // Releasing frees a slot for another context
    tracker.release('footer-logo');
    expect(tracker.count()).toBe(1);
    expect(tracker.hasRoom()).toBe(true);
    expect(tracker.acquire('header-extra')).toBe(true);
  });
});
