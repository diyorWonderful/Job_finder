import { describe, expect, it } from 'vitest';
import { evaluateBackendStatus } from './backendStatus';

const VALID_URL = 'https://myprojectref.supabase.co';
const VALID_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiJ9.signaturepart';

describe('evaluateBackendStatus', () => {
  it('returns not_configured when vars are missing or blank', () => {
    const empty = evaluateBackendStatus({});
    expect(empty.status).toBe('not_configured');
    expect(empty.isReady).toBe(false);
    expect(empty.missingVars).toEqual(['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY']);

    const half = evaluateBackendStatus({ VITE_SUPABASE_URL: VALID_URL, VITE_SUPABASE_ANON_KEY: '   ' });
    expect(half.status).toBe('not_configured');
    expect(half.missingVars).toEqual(['VITE_SUPABASE_ANON_KEY']);
  });

  it('returns misconfigured for placeholders, non-https URLs, or malformed values', () => {
    expect(
      evaluateBackendStatus({
        VITE_SUPABASE_URL: 'https://YOUR_PROJECT.supabase.co',
        VITE_SUPABASE_ANON_KEY: VALID_KEY,
      }).status
    ).toBe('misconfigured');

    expect(
      evaluateBackendStatus({
        VITE_SUPABASE_URL: 'https://xxxxxxxx.supabase.co',
        VITE_SUPABASE_ANON_KEY: VALID_KEY,
      }).status
    ).toBe('misconfigured');

    expect(
      evaluateBackendStatus({
        VITE_SUPABASE_URL: 'https://example.com',
        VITE_SUPABASE_ANON_KEY: VALID_KEY,
      }).status
    ).toBe('misconfigured');

    expect(
      evaluateBackendStatus({
        VITE_SUPABASE_URL: 'http://myprojectref.supabase.co',
        VITE_SUPABASE_ANON_KEY: VALID_KEY,
      }).status
    ).toBe('misconfigured');

    expect(
      evaluateBackendStatus({
        VITE_SUPABASE_URL: VALID_URL,
        VITE_SUPABASE_ANON_KEY: '<your-anon-key>',
      }).status
    ).toBe('misconfigured');

    expect(
      evaluateBackendStatus({
        VITE_SUPABASE_URL: VALID_URL,
        VITE_SUPABASE_ANON_KEY: 'short',
      }).status
    ).toBe('misconfigured');
  });

  it('returns ready for valid https URL and key', () => {
    const res = evaluateBackendStatus({
      VITE_SUPABASE_URL: VALID_URL,
      VITE_SUPABASE_ANON_KEY: VALID_KEY,
    });
    expect(res.status).toBe('ready');
    expect(res.isReady).toBe(true);
    expect(res.missingVars).toEqual([]);
    expect(res.reasons).toEqual([]);
  });
});
