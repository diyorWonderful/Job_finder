import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkEnvConfig, scanSrcForServiceAccount } from './check_env.mjs';

const VALID_ENV = {
  VITE_FIREBASE_API_KEY: 'test-web-api-key-1234567890abcd',
  VITE_FIREBASE_AUTH_DOMAIN: 'jobfinder-prod.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'jobfinder-prod',
  VITE_FIREBASE_APP_ID: '1:123456789012:web:abcdef1234567890',
};

describe('check_env.mjs (Firebase)', () => {
  it('warns without failing when vars are empty', () => {
    const res = checkEnvConfig({});
    expect(res.ok).toBe(true);
    expect(res.fatal).toBe(false);
    expect(res.warnings.length).toBeGreaterThan(0);
    expect(res.lines.join('\n')).toContain('не задан');
  });

  it('passes cleanly for valid Firebase config without printing any values', () => {
    const res = checkEnvConfig(VALID_ENV);
    expect(res.ok).toBe(true);
    expect(res.fatal).toBe(false);
    expect(res.warnings).toEqual([]);
    const out = res.lines.join('\n');
    expect(out).not.toContain(VALID_ENV.VITE_FIREBASE_API_KEY);
    expect(out).not.toContain(VALID_ENV.VITE_FIREBASE_PROJECT_ID);
    expect(out).not.toContain(VALID_ENV.VITE_FIREBASE_APP_ID);
  });

  it('warns on placeholder values without fatal exit', () => {
    const res = checkEnvConfig({
      VITE_FIREBASE_API_KEY: 'YOUR_API_KEY',
      VITE_FIREBASE_AUTH_DOMAIN: 'https://YOUR_PROJECT.firebaseapp.com',
      VITE_FIREBASE_PROJECT_ID: 'YOUR_FIREBASE_PROJECT_ID',
      VITE_FIREBASE_APP_ID: 'xxxx_placeholder',
    });
    expect(res.ok).toBe(true);
    expect(res.fatal).toBe(false);
    expect(res.warnings.length).toBeGreaterThanOrEqual(3);
  });

  it('fails fatally when service_account or BEGIN PRIVATE KEY appears in env', () => {
    const saJson = JSON.stringify({
      type: ['service', 'account'].join('_'),
      [['private', 'key'].join('_')]: 'redacted-value',
    });
    const res1 = checkEnvConfig({
      ...VALID_ENV,
      VITE_FIREBASE_SERVICE_KEY: saJson,
    });
    expect(res1.ok).toBe(false);
    expect(res1.fatal).toBe(true);

    const pem = ['-----BEGIN', 'PRIVATE', 'KEY-----'].join(' ');
    const res2 = checkEnvConfig({
      ...VALID_ENV,
      VITE_FIREBASE_API_KEY: pem,
    });
    expect(res2.ok).toBe(false);
    expect(res2.fatal).toBe(true);
  });

  it('detects service account markers in src directory files', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'jf-env-scan-'));
    try {
      const marker = ['-----BEGIN', 'PRIVATE', 'KEY-----'].join(' ');
      fs.writeFileSync(path.join(tmp, 'leak.ts'), `export const k = "${marker}";\n`, 'utf8');
      const hits = scanSrcForServiceAccount(tmp);
      expect(hits.length).toBeGreaterThan(0);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
