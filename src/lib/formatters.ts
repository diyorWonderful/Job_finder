import type { Lang } from '../config';
import { normalizeForSearch } from '../utils/search';

const TZ_LABELS: Record<string, { ru: string; uz: string }> = {
  'Asia/Tashkent': { ru: 'Ташкент', uz: 'Toshkent' },
  'Asia/Samarkand': { ru: 'Самарканд', uz: 'Samarqand' },
  UTC: { ru: 'UTC', uz: 'UTC' },
};

function resolveTzLabel(timeZone: string, lang: Lang): string {
  const known = TZ_LABELS[timeZone];
  if (known) return lang === 'uz' ? known.uz : known.ru;
  const parts = timeZone.split('/');
  return parts[parts.length - 1]?.replace(/_/g, ' ') || timeZone;
}

export function formatDeadlineWithTz(
  iso: string | null | undefined,
  lang: Lang,
  timeZone = 'Asia/Tashkent'
): string {
  if (!iso) return lang === 'uz' ? 'Muddat belgilanmagan' : 'Срок не указан';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return lang === 'uz' ? 'Noto‘g‘ri sana' : 'Некорректная дата';

  try {
    const formatter = new Intl.DateTimeFormat(lang === 'uz' ? 'uz-UZ' : 'ru-RU', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone,
    });
    const parts = formatter.formatToParts(date);
    const day = parts.find((p) => p.type === 'day')?.value ?? '01';
    const month = parts.find((p) => p.type === 'month')?.value ?? '01';
    const hour = parts.find((p) => p.type === 'hour')?.value ?? '00';
    const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
    const tzLabel = resolveTzLabel(timeZone, lang);
    return lang === 'uz'
      ? `${day}.${month}, ${hour}:${minute} gacha, ${tzLabel}`
      : `до ${day}.${month}, ${hour}:${minute}, ${tzLabel}`;
  } catch {
    return `${date.toISOString().slice(0, 16).replace('T', ' ')}, UTC`;
  }
}

export function formatDateTimeWithTz(
  iso: string | null | undefined,
  lang: Lang,
  timeZone = 'Asia/Tashkent'
): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';

  try {
    const formatter = new Intl.DateTimeFormat(lang === 'uz' ? 'uz-UZ' : 'ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone,
    });
    const parts = formatter.formatToParts(date);
    const day = parts.find((p) => p.type === 'day')?.value ?? '01';
    const month = parts.find((p) => p.type === 'month')?.value ?? '01';
    const year = parts.find((p) => p.type === 'year')?.value ?? '';
    const hour = parts.find((p) => p.type === 'hour')?.value ?? '00';
    const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
    const tzLabel = resolveTzLabel(timeZone, lang);
    return `${day}.${month}.${year}, ${hour}:${minute} (${tzLabel})`;
  } catch {
    return date.toISOString().slice(0, 16).replace('T', ' ');
  }
}

export function formatShortDate(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat(lang === 'uz' ? 'uz-UZ' : 'ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'Asia/Tashkent',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function formatSalaryRange(
  min: number | null | undefined,
  max: number | null | undefined,
  currency: string | null | undefined,
  visible: boolean,
  lang: Lang
): string | null {
  if (!visible) return null;
  const hasMin = typeof min === 'number' && Number.isFinite(min) && min > 0;
  const hasMax = typeof max === 'number' && Number.isFinite(max) && max > 0;
  if (!hasMin && !hasMax) return null;

  const fmt = new Intl.NumberFormat(lang === 'uz' ? 'uz-UZ' : 'ru-RU');
  const cur = (currency || 'UZS').trim();

  if (hasMin && hasMax) {
    if (min === max) return `${fmt.format(min!)} ${cur}`;
    return `${fmt.format(min!)} – ${fmt.format(max!)} ${cur}`;
  }
  if (hasMin) {
    return lang === 'uz' ? `${fmt.format(min!)} ${cur} dan` : `от ${fmt.format(min!)} ${cur}`;
  }
  return lang === 'uz' ? `${fmt.format(max!)} ${cur} gacha` : `до ${fmt.format(max!)} ${cur}`;
}

export function slugifyTitle(input: string): string {
  return normalizeForSearch(input)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  // Neutralize spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): string {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];
  return '\uFEFF' + lines.join('\r\n');
}

export function exportRowsToCsv(
  filename: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): void {
  if (typeof document === 'undefined') return;
  const csv = buildCsvContent(headers, rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
