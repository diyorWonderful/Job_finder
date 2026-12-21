import type { Lang } from '../config';

const KNOWN_CODES = [
  'CONTACT_INFO_BLOCKED',
  'DEADLINE_IN_PAST',
  'NOTHING_TO_CONFIRM',
  'REASON_REQUIRED',
  'ALREADY_APPLIED',
  'MFA_REQUIRED',
  'LAST_SUPERADMIN',
  'CANNOT_CHANGE_OWN_ROLE',
  'AUDIT_LOG_IMMUTABLE',
  'FILE_TOO_LARGE',
  'INVALID_FILE_TYPE',
  'SUPABASE_NOT_CONFIGURED',
  'INVALID_CREDENTIALS',
  'RATE_LIMITED',
  'NOT_FOUND',
  'FORBIDDEN',
] as const;

export function extractDbErrorCode(err: unknown): string {
  if (!err) return 'UNKNOWN';
  if (typeof err === 'string') {
    for (const code of KNOWN_CODES) {
      if (err.includes(code)) return code;
    }
    return err.trim().toUpperCase();
  }

  const obj = err as {
    code?: unknown;
    message?: unknown;
    details?: unknown;
    hint?: unknown;
    status?: unknown;
  };

  const haystack = [obj.message, obj.details, obj.hint, obj.code]
    .filter((v): v is string => typeof v === 'string')
    .join(' ');

  for (const code of KNOWN_CODES) {
    if (haystack.toUpperCase().includes(code)) return code;
  }

  if (obj.code === '23505') return 'UNIQUE_VIOLATION';
  if (obj.code === '42501') return 'FORBIDDEN';
  if (obj.code === 'PGRST116') return 'NOT_FOUND';
  if (obj.status === 429 || /rate limit|too many requests/i.test(haystack)) {
    return 'RATE_LIMITED';
  }
  if (/invalid login credentials/i.test(haystack)) {
    return 'INVALID_CREDENTIALS';
  }
  if (/user already registered/i.test(haystack)) {
    return 'USER_EXISTS';
  }

  if (typeof obj.code === 'string' && obj.code.trim()) {
    return obj.code.trim();
  }
  return 'UNKNOWN';
}

const MESSAGES: Record<string, { ru: string; uz: string }> = {
  FORBIDDEN: {
    ru: 'Недостаточно прав для выполнения этого действия.',
    uz: 'Bu amalni bajarish uchun ruxsat yetarli emas.',
  },
  DEADLINE_IN_PAST: {
    ru: 'Срок не может быть в прошлом. Выбери будущую дату и время.',
    uz: 'Muddat o‘tgan vaqtda bo‘lishi mumkin emas. Kelajakdagi sana va vaqtni tanlang.',
  },
  NOTHING_TO_CONFIRM: {
    ru: 'Сейчас нет предложенного срока, который можно подтвердить.',
    uz: 'Hozir tasdiqlash mumkin bo‘lgan taklif etilgan muddat yo‘q.',
  },
  CONTACT_INFO_BLOCKED: {
    ru: 'Контакты, ссылки и просьбы прислать пароль или код запрещены. Общайтесь внутри платформы.',
    uz: 'Kontaktlar, havolalar hamda parol yoki kod so‘rash taqiqlangan. Platforma ichida muloqot qiling.',
  },
  REASON_REQUIRED: {
    ru: 'Укажи причину (не менее 10 символов). Это действие записывается в журнал.',
    uz: 'Sababni ko‘rsating (kamida 10 belgi). Bu amal jurnalga yoziladi.',
  },
  MFA_REQUIRED: {
    ru: 'Для этого действия требуется подтверждённый второй фактор (MFA TOTP / aal2).',
    uz: 'Bu amal uchun tasdiqlangan ikkinchi faktor (MFA TOTP / aal2) talab qilinadi.',
  },
  LAST_SUPERADMIN: {
    ru: 'Нельзя понизить последнего активного superadmin.',
    uz: 'Oxirgi faol superadmin rolini pasaytirish mumkin emas.',
  },
  CANNOT_CHANGE_OWN_ROLE: {
    ru: 'Нельзя изменять собственную роль.',
    uz: 'O‘z rolingizni o‘zgartirib bo‘lmaydi.',
  },
  AUDIT_LOG_IMMUTABLE: {
    ru: 'Журнал аудита неизменяем: записи нельзя редактировать или удалять.',
    uz: 'Audit jurnali o‘zgarmas: yozuvlarni tahrirlash yoki o‘chirish mumkin emas.',
  },
  FILE_TOO_LARGE: {
    ru: 'Файл слишком большой. Максимальный размер — 512 КБ.',
    uz: 'Fayl juda katta. Maksimal hajm — 512 KB.',
  },
  INVALID_FILE_TYPE: {
    ru: 'Недопустимый формат файла. Разрешены только PNG, JPEG и WebP (SVG запрещён).',
    uz: 'Fayl formati ruxsat etilmagan. Faqat PNG, JPEG va WebP (SVG taqiqlangan).',
  },
  ALREADY_APPLIED: {
    ru: 'Ты уже отправлял отклик на эту вакансию.',
    uz: 'Siz bu vakansiyaga allaqachon ariza yuborgansiz.',
  },
  UNIQUE_VIOLATION: {
    ru: 'Запись с таким значением уже существует.',
    uz: 'Bunday qiymatga ega yozuv allaqachon mavjud.',
  },
  NOT_FOUND: {
    ru: 'Запись не найдена или к ней нет доступа.',
    uz: 'Yozuv topilmadi yoki unga kirish huquqi yo‘q.',
  },
  INVALID_CREDENTIALS: {
    ru: 'Неверный email или пароль.',
    uz: 'Email yoki parol noto‘g‘ri.',
  },
  USER_EXISTS: {
    ru: 'Аккаунт с таким email уже зарегистрирован.',
    uz: 'Bu email bilan akkaunt allaqachon ro‘yxatdan o‘tgan.',
  },
  RATE_LIMITED: {
    ru: 'Слишком много попыток. Подожди немного и попробуй снова.',
    uz: 'Urinishlar juda ko‘p. Biroz kuting va qayta urinib ko‘ring.',
  },
  SUPABASE_NOT_CONFIGURED: {
    ru: 'Раздел временно недоступен: подключение к базе данных ещё не настроено.',
    uz: 'Bo‘lim vaqtincha mavjud emas: ma’lumotlar bazasiga ulanish hali sozlanmagan.',
  },
  UNKNOWN: {
    ru: 'Не удалось выполнить операцию. Попробуй ещё раз.',
    uz: 'Amalni bajarib bo‘lmadi. Yana urinib ko‘ring.',
  },
};

export function translateDbError(err: unknown, lang: Lang): string {
  const code = extractDbErrorCode(err);
  const entry = MESSAGES[code] ?? MESSAGES.UNKNOWN;
  return lang === 'uz' ? entry.uz : entry.ru;
}
