export const MIN_PASSWORD_LENGTH = 10;
export const CLIENT_LOGIN_MAX_ATTEMPTS = 5;
export const CLIENT_LOGIN_COOLDOWN_MS = 60_000;
export const RESEND_COOLDOWN_SEC = 60;

// Compact denylist of obvious/common passwords (< 1 kB)
const COMMON_PASSWORDS = new Set([
  '1234567890',
  '0123456789',
  '12345678910',
  '0987654321',
  '1111111111',
  '0000000000',
  'qwertyuiop',
  'qwerty1234',
  'qwerty12345',
  'password12',
  'password123',
  'password1234',
  'passw0rd123',
  'admin12345',
  'admin123456',
  'administrator',
  'letmein123',
  'welcome123',
  'iloveyou12',
  'abcdefghij',
  'abc1234567',
  'jobfinder1',
  'jobfinder123',
  'tashkent123',
  'uzbekistan',
  'parol12345',
  'parol123456',
  'superadmin',
  'changeme123',
  'monkey1234',
  'dragon1234',
  'master1234',
  'shadow1234',
  '1q2w3e4r5t',
  '1qaz2wsx3edc',
  'q1w2e3r4t5',
  'zaq12wsxcde',
  'test123456',
]);

export type PasswordIssue = 'too_short' | 'too_common' | 'contains_email';

export interface PasswordEvaluation {
  score: 0 | 1 | 2 | 3 | 4;
  valid: boolean;
  issues: PasswordIssue[];
}

export function validateEmailFormat(email: string): boolean {
  const trimmed = email.trim();
  if (trimmed.length < 5 || trimmed.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function evaluatePasswordStrength(password: string, email?: string): PasswordEvaluation {
  const issues: PasswordIssue[] = [];
  const lower = password.toLowerCase();

  if (password.length < MIN_PASSWORD_LENGTH) {
    issues.push('too_short');
  }
  if (password.length >= 6 && (COMMON_PASSWORDS.has(lower) || /^(.)\1+$/.test(password))) {
    issues.push('too_common');
  }
  const emailLocal = (email ?? '').trim().toLowerCase().split('@')[0] ?? '';
  if (emailLocal.length >= 4 && lower.includes(emailLocal)) {
    issues.push('contains_email');
  }

  let points = 0;
  if (password.length >= MIN_PASSWORD_LENGTH) points += 1;
  if (password.length >= 14) points += 1;
  const classes =
    (/[a-zа-яё]/.test(password) ? 1 : 0) +
    (/[A-ZА-ЯЁ]/.test(password) ? 1 : 0) +
    (/\d/.test(password) ? 1 : 0) +
    (/[^a-zA-Zа-яА-ЯёЁ\d]/.test(password) ? 1 : 0);
  if (classes >= 2) points += 1;
  if (classes >= 3) points += 1;

  if (issues.includes('too_common') || issues.includes('contains_email')) {
    points = Math.min(points, 1);
  }
  if (password.length === 0) {
    points = 0;
  }

  const score = Math.max(0, Math.min(4, points)) as 0 | 1 | 2 | 3 | 4;
  return {
    score,
    valid: issues.length === 0,
    issues,
  };
}

export function computeRemainingCooldownSec(untilMs: number | null, nowMs = Date.now()): number {
  if (!untilMs || untilMs <= nowMs) return 0;
  return Math.ceil((untilMs - nowMs) / 1000);
}
