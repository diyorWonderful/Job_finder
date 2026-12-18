import { describe, expect, it } from 'vitest';
import { buildQrSvgPath } from './qr';

describe('buildQrSvgPath', () => {
  it('returns null for empty string', () => {
    expect(buildQrSvgPath('')).toBeNull();
    expect(buildQrSvgPath('   ')).toBeNull();
  });

  it('builds a valid non-empty QR matrix SVG path for BOT_URL', () => {
    const result = buildQrSvgPath('https://t.me/JobFinder_official_bot');
    expect(result).not.toBeNull();
    expect(result!.size).toBeGreaterThanOrEqual(21);
    expect(result!.pathData).toContain('M');
    expect(result!.pathData).toContain('h1v1h-1z');
  });
});
