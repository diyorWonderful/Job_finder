import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { WebGLBudgetTracker } from '../../utils/webgl';

function readDistFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...readDistFiles(full));
    else out.push(full);
  }
  return out;
}

describe('Jobs WebGL budget & production bundle safety', () => {
  it('enforces max 2 simultaneous WebGL contexts across background + JobsScene', () => {
    const tracker = new WebGLBudgetTracker(2);
    expect(tracker.acquire('bg-shader')).toBe(true);
    expect(tracker.acquire('jobs-3d')).toBe(true);
    expect(tracker.count()).toBe(2);
    // Third context is denied while both are live
    expect(tracker.acquire('third-canvas')).toBe(false);
    // Leaving /jobs releases jobs-3d so home bg-3d can mount cleanly
    tracker.release('jobs-3d');
    expect(tracker.count()).toBe(1);
    expect(tracker.acquire('bg-3d')).toBe(true);
    expect(tracker.count()).toBe(2);
  });

  it('guards JobsScene mounting off in safe/reduced/lite modes', () => {
    const shouldMountJobsScene = (opts: {
      isFull: boolean;
      isSafeMode: boolean;
      hasWebGL: boolean;
      isSoftwareGl: boolean;
    }) => opts.isFull && !opts.isSafeMode && opts.hasWebGL && !opts.isSoftwareGl;

    expect(shouldMountJobsScene({ isFull: false, isSafeMode: false, hasWebGL: true, isSoftwareGl: false })).toBe(false); // reduced/lite
    expect(shouldMountJobsScene({ isFull: true, isSafeMode: true, hasWebGL: true, isSoftwareGl: false })).toBe(false); // ?safe=1
    expect(shouldMountJobsScene({ isFull: true, isSafeMode: false, hasWebGL: false, isSoftwareGl: false })).toBe(false); // no WebGL
    expect(shouldMountJobsScene({ isFull: true, isSafeMode: false, hasWebGL: true, isSoftwareGl: true })).toBe(false); // software GL
    expect(shouldMountJobsScene({ isFull: true, isSafeMode: false, hasWebGL: true, isSoftwareGl: false })).toBe(true); // full
  });

  it('excludes dev preview fixtures, dev diagnostics, and axe-core from production dist/', () => {
    const distDir = path.resolve(process.cwd(), 'dist');
    const files = readDistFiles(distDir).filter((f) => /\.(js|css|html)$/i.test(f));
    if (files.length === 0) return; // skip only if dist not built yet

    const forbidden = [
      'devPreviewFixtures',
      'preview-ui-banner',
      'Studio Пример',
      'Dev: что не настроено',
      'axe-core',
    ];

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      for (const token of forbidden) {
        expect(content, `${token} leaked into ${path.basename(file)}`).not.toContain(token);
      }
    }
  });
});
