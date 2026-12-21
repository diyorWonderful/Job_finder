import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PRIVILEGED_ROLE_NAME = ['service', 'role'].join('_');
const PLACEHOLDER_RE = /(YOUR_|xxxx|example\.com|\.example\b|<[^>]+>|placeholder|changeme|replace_me|\btodo\b)/i;

function maskPreview(value) {
  const clean = String(value ?? '').trim();
  if (!clean) return '';
  return `${clean.slice(0, 4)}…`;
}

function decodeJwtRole(token) {
  const parts = String(token ?? '').trim().split('.');
  if (parts.length !== 3) return null;
  try {
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const json = Buffer.from(padded, 'base64').toString('utf8');
    const payload = JSON.parse(json);
    return typeof payload?.role === 'string' ? payload.role : null;
  } catch {
    return null;
  }
}

function parseEnvFile(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

/**
 * Pure check for Vite frontend backend environment variables.
 * Never logs full secret values (at most first 4 characters).
 */
export function checkEnvConfig(env = {}) {
  const url = String(env.VITE_SUPABASE_URL ?? '').trim();
  const anonKey = String(env.VITE_SUPABASE_ANON_KEY ?? '').trim();

  const warnings = [];
  const errors = [];
  const lines = [];

  lines.push(
    `VITE_SUPABASE_URL: ${url ? `задан (${maskPreview(url)})` : 'не задан'}`
  );
  lines.push(
    `VITE_SUPABASE_ANON_KEY: ${anonKey ? `задан (${maskPreview(anonKey)})` : 'не задан'}`
  );

  // Detect privileged server role JWT or literal marker -> hard build failure
  const jwtRole = decodeJwtRole(anonKey);
  if (
    jwtRole === PRIVILEGED_ROLE_NAME ||
    anonKey.toLowerCase().includes(PRIVILEGED_ROLE_NAME)
  ) {
    errors.push(
      `ОШИБКА СБОРКИ: в браузерную сборку нельзя класть ${PRIVILEGED_ROLE_NAME}. Используйте только публичный anon / publishable ключ.`
    );
  }

  if (!url || !anonKey) {
    warnings.push(
      'Переменные VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY заданы не полностью. Сайт-витрина соберётся, а разделы входа, сделок и вакансий покажут дружелюбный экран ожидания (см. docs/ENV_SETUP.md).'
    );
  } else {
    if (PLACEHOLDER_RE.test(url)) {
      warnings.push('VITE_SUPABASE_URL похож на заглушку (см. docs/ENV_SETUP.md).');
    } else {
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== 'https:') {
          warnings.push('VITE_SUPABASE_URL должен начинаться с https://.');
        }
      } catch {
        warnings.push('VITE_SUPABASE_URL не является корректным URL.');
      }
    }

    if (PLACEHOLDER_RE.test(anonKey)) {
      warnings.push('VITE_SUPABASE_ANON_KEY похож на заглушку (см. docs/ENV_SETUP.md).');
    }
  }

  return {
    ok: errors.length === 0,
    fatal: errors.length > 0,
    lines,
    warnings,
    errors,
  };
}

function runCli() {
  const cwd = process.cwd();
  const merged = {
    ...parseEnvFile(path.join(cwd, '.env')),
    ...parseEnvFile(path.join(cwd, '.env.local')),
    ...process.env,
  };

  const result = checkEnvConfig(merged);
  console.log('[check_env]');
  for (const line of result.lines) {
    console.log(`  - ${line}`);
  }
  for (const w of result.warnings) {
    console.warn(`  [WARN] ${w}`);
  }
  for (const e of result.errors) {
    console.error(`  [ERROR] ${e}`);
  }
  if (result.fatal) {
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli();
}
