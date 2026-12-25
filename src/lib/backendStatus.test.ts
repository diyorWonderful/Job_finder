import { describe, expect, it } from 'vitest';
import { evaluateBackendStatus } from './backendStatus';

// Synthetic non-AIza key so static secret scanners do not flag test fixtures
const VALID_CFG = {
  VITE_FIREBASE_API_KEY: 'test-web-api-key-1234567890abcd',
  VITE_FIREBASE_AUTH_DOMAIN: 'jobfinder-prod.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'jobfinder-prod',
  VITE_FIREBASE_APP_ID: '1:123456789012:web:abcdef1234567890',
};

describe('evaluateBackendStatus (Firebase)', () => {
  it('returns not_configured when required vars are missing or blank', () => {
    const empty = evaluateBackendStatus({});
    expect(empty.status).toBe('not_configured');
    expect(empty.isReady).toBe(false);
    expect(empty.missingVars).toEqual([
      'VITE_FIREBASE_API_KEY',
      'VITE_FIREBASE_AUTH_DOMAIN',
      'VITE_FIREBASE_PROJECT_ID',
      'VITE_FIREBASE_APP_ID',
    ]);

    const partial = evaluateBackendStatus({
      ...VALID_CFG,
      VITE_FIREBASE_APP_ID: '   ',
    });
    expect(partial.status).toBe('not_configured');
    expect(partial.missingVars).toEqual(['VITE_FIREBASE_APP_ID']);
  });

  it('returns misconfigured for placeholders or malformed Firebase values', () => {
    expect(
      evaluateBackendStatus({
        ...VALID_CFG,
        VITE_FIREBASE_PROJECT_ID: 'YOUR_FIREBASE_PROJECT_ID',
      }).status
    ).toBe('misconfigured');

    expect(
      evaluateBackendStatus({
        ...VALID_CFG,
        VITE_FIREBASE_API_KEY: 'xxxx_placeholder_xxxx',
      }).status
    ).toBe('misconfigured');

    expect(
      evaluateBackendStatus({
        ...VALID_CFG,
        VITE_FIREBASE_AUTH_DOMAIN: 'https://jobfinder-prod.firebaseapp.com',
      }).status
    ).toBe('misconfigured');

    expect(
      evaluateBackendStatus({
        ...VALID_CFG,
        VITE_FIREBASE_PROJECT_ID: 'bad project!',
      }).status
    ).toBe('misconfigured');

    expect(
      evaluateBackendStatus({
        ...VALID_CFG,
        VITE_FIREBASE_APP_ID: 'not-an-app-id',
      }).status
    ).toBe('misconfigured');
  });

  it('returns ready for valid Firebase web config', () => {
    const res = evaluateBackendStatus(VALID_CFG);
    expect(res.status).toBe('ready');
    expect(res.isReady).toBe(true);
    expect(res.missingVars).toEqual([]);
    expect(res.reasons).toEqual([]);
  });
});
