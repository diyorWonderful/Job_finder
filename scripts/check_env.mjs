import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PRIVILEGED_ROLE_NAME = ['service', 'role'].join('_');
const PLACEHOLDER_RE =
  /(YOUR_|xxxx|example\.com|\.example\b|<[^>]+>|placeholder|changeme|replace_me|\btodo\b)/i;
const PROJECT_ID_RE = /^[a-z0-9][a-z0-9-]{2,62}$/i;

const SERVICE_ACCOUNT_MARKERS = [
  { name: 'service_account type', re: /"type"\s*:\s*"service_account"/i },
  { name: 'private_key field', re: /"private_key"\s*:/i },
  { name: 'private_key marker', re: /\bprivate_key\b/i },
  { name: 'BEGIN PRIVATE KEY', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/i },
];

const REQUIRED_FIREBASE_VARS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
];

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

function walkFiles(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((e) => entry.name.endsWith(e))) {
      out.push(full);
    }
  }
  return out;
}

/**
 * Scans src/ for accidental Firebase service account JSON or private keys.
 * Returns matched file descriptions without printing any secret contents.
 */
export function scanSrcForServiceAccount(srcDir) {
  const findings = [];
  const files = walkFiles(srcDir, ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.json']);
  for (const file of files) {
    // Ignore unit test files that explicitly test marker detection
    if (/\.test\.[tj]sx?$/.test(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    for (const marker of SERVICE_ACCOUNT_MARKERS) {
      if (marker.re.test(text)) {
        findings.push(`${path.relative(process.cwd(), file)} (${marker.name})`);
      }
    }
  }
  return findings;
}

/**
 * Pure check for Vite frontend Firebase environment variables.
 * NEVER prints key values or project IDs to logs — only "задан" / "не задан".
 */
export function checkEnvConfig(env = {}, options = {}) {
  const warnings = [];
  const errors = [];
  const lines = [];

  for (const name of REQUIRED_FIREBASE_VARS) {
    const val = String(env[name] ?? '').trim();
    lines.push(`${name}: ${val ? 'задан' : 'не задан'}`);
  }
  const senderId = String(env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '').trim();
  lines.push(`VITE_FIREBASE_MESSAGING_SENDER_ID: ${senderId ? 'задан' : 'не задан (опционально)'}`);

  // 1. Fatal check: service account / private key markers in ANY VITE_ or FIREBASE_ env var
  for (const [key, rawVal] of Object.entries(env)) {
    if (!key.startsWith('VITE_') && !key.startsWith('FIREBASE_') && !key.startsWith('GOOGLE_')) {
      continue;
    }
    const val = String(rawVal ?? '');
    if (!val) continue;

    for (const marker of SERVICE_ACCOUNT_MARKERS) {
      if (marker.re.test(val)) {
        errors.push(
          `ОШИБКА СБОРКИ: в переменной ${key} обнаружен признак service account (${marker.name}). Приватные ключи запрещены во фронтенд-сборке.`
        );
      }
    }

    const jwtRole = decodeJwtRole(val);
    if (
      jwtRole === PRIVILEGED_ROLE_NAME ||
      (key.includes('SUPABASE') && val.toLowerCase().includes(PRIVILEGED_ROLE_NAME))
    ) {
      errors.push(
        `ОШИБКА СБОРКИ: в переменной ${key} обнаружен привилегированный ключ (${PRIVILEGED_ROLE_NAME}).`
      );
    }
  }

  // 2. Fatal check: service account / private key markers in src/
  if (options.srcDir) {
    const srcFindings = scanSrcForServiceAccount(options.srcDir);
    for (const hit of srcFindings) {
      errors.push(
        `ОШИБКА СБОРКИ: в исходном коде обнаружен признак service account / private key: ${hit}.`
      );
    }
  }

  // 3. Non-fatal warnings for missing or placeholder Firebase web config
  const missing = REQUIRED_FIREBASE_VARS.filter((name) => !String(env[name] ?? '').trim());
  if (missing.length > 0) {
    warnings.push(
      `Переменные ${missing.join(', ')} не заданы. Сайт-витрина соберётся, а разделы входа, сделок и вакансий покажут дружелюбный экран ожидания (см. docs/FIREBASE_SETUP.md).`
    );
  } else {
    const apiKey = String(env.VITE_FIREBASE_API_KEY ?? '').trim();
    const authDomain = String(env.VITE_FIREBASE_AUTH_DOMAIN ?? '').trim();
    const projectId = String(env.VITE_FIREBASE_PROJECT_ID ?? '').trim();
    const appId = String(env.VITE_FIREBASE_APP_ID ?? '').trim();

    if (PLACEHOLDER_RE.test(apiKey)) {
      warnings.push('VITE_FIREBASE_API_KEY похож на заглушку (см. docs/FIREBASE_SETUP.md).');
    }
    if (PLACEHOLDER_RE.test(authDomain) || authDomain.includes('://') || !authDomain.includes('.')) {
      warnings.push('VITE_FIREBASE_AUTH_DOMAIN должен быть доменом без https:// (см. docs/FIREBASE_SETUP.md).');
    }
    if (PLACEHOLDER_RE.test(projectId) || !PROJECT_ID_RE.test(projectId)) {
      warnings.push('VITE_FIREBASE_PROJECT_ID похож на заглушку или имеет неверный формат.');
    }
    if (PLACEHOLDER_RE.test(appId) || !appId.includes(':')) {
      warnings.push('VITE_FIREBASE_APP_ID похож на заглушку или имеет неверный формат.');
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

  const result = checkEnvConfig(merged, { srcDir: path.join(cwd, 'src') });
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
