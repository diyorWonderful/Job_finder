import { describe, expect, it } from 'vitest';
import { checkEnvConfig } from './check_env.mjs';

function makeJwt(role: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ role })).toString('base64url');
  return `${header}.${payload}.sig1234567890`;
}

describe('check_env.mjs checkEnvConfig', () => {
  it('warns without failing when vars are empty', () => {
    const res = checkEnvConfig({});
    expect(res.ok).toBe(true);
    expect(res.fatal).toBe(false);
    expect(res.warnings.length).toBeGreaterThan(0);
    expect(res.lines.join('\n')).toContain('не задан');
  });

  it('fails fatally when privileged server role JWT is provided', () => {
    const privilegedRole = ['service', 'role'].join('_');
    const res = checkEnvConfig({
      VITE_SUPABASE_URL: 'https://myprojectref.supabase.co',
      VITE_SUPABASE_ANON_KEY: makeJwt(privilegedRole),
    });
    expect(res.ok).toBe(false);
    expect(res.fatal).toBe(true);
    expect(res.errors.length).toBe(1);
    expect(res.lines.join('\n')).not.toContain('sig1234567890');
  });

  it('passes cleanly for valid https URL and anon JWT without leaking full values', () => {
    const key = makeJwt('anon');
    const res = checkEnvConfig({
      VITE_SUPABASE_URL: 'https://myprojectref.supabase.co',
      VITE_SUPABASE_ANON_KEY: key,
    });
    expect(res.ok).toBe(true);
    expect(res.fatal).toBe(false);
    expect(res.warnings).toEqual([]);
    expect(res.lines.join('\n')).not.toContain(key);
    expect(res.lines.join('\n')).not.toContain('myprojectref.supabase.co');
  });

  it('warns on placeholder values without fatal exit', () => {
    const res = checkEnvConfig({
      VITE_SUPABASE_URL: 'https://YOUR_PROJECT.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'xxxx_placeholder_xxxx',
    });
    expect(res.ok).toBe(true);
    expect(res.fatal).toBe(false);
    expect(res.warnings.length).toBeGreaterThanOrEqual(2);
  });
});
