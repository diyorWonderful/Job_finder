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
  'BOOTSTRAP_ALREADY_DONE',
  'NO_INVITE',
  'ADULT_REQUIRED',
  'EMAIL_NOT_CONFIRMED',
  'INVITE_EXISTS',
  'PENDING_REQUEST_EXISTS',
  'INVALID_ROLE',
  'INVALID_EXPIRY',
  'INVALID_EMAIL',
  'INVALID_TERMS_VERSION',
  'INVALID_COMPANY',
  'INVALID_WEBSITE',
  'INVALID_DETAILS',
  'SUPERADMIN_CONFIRM_REQUIRED',
  'ACCOUNT_PENDING_DELETION',
  'WEAK_PASSWORD',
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
  if (/email not confirmed/i.test(haystack)) {
    return 'EMAIL_NOT_CONFIRMED';
  }
  if (/password should be|weak password/i.test(haystack)) {
    return 'WEAK_PASSWORD';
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
  BOOTSTRAP_ALREADY_DONE: {
    ru: 'Первичный superadmin уже назначен. Повторная инициализация заблокирована.',
    uz: 'Birlamchi superadmin allaqachon tayinlangan. Qayta ishga tushirish bloklangan.', // needs_review
  },
  NO_INVITE: {
    ru: 'Активного приглашения для этой почты не найдено.',
    uz: 'Ushbu pochta uchun faol taklifnoma topilmadi.', // needs_review
  },
  ADULT_REQUIRED: {
    ru: 'Сейчас регистрация доступна с 18 лет. Подростковые функции включаются по ступеням запуска.',
    uz: 'Hozir ro‘yxatdan o‘tish 18 yoshdan mavjud. O‘smirlar funksiyalari bosqichma-bosqich yoqiladi.', // needs_review
  },
  EMAIL_NOT_CONFIRMED: {
    ru: 'Почта ещё не подтверждена. Открой письмо со ссылкой подтверждения и попробуй снова.',
    uz: 'Pochta hali tasdiqlanmagan. Tasdiqlash havolasi bor xatni ochib, qayta urinib ko‘ring.', // needs_review
  },
  INVITE_EXISTS: {
    ru: 'Для этой почты уже есть активное приглашение.',
    uz: 'Bu pochta uchun faol taklifnoma allaqachon mavjud.', // needs_review
  },
  PENDING_REQUEST_EXISTS: {
    ru: 'У тебя уже есть заявка на рассмотрении. Дождись решения модератора.',
    uz: 'Sizda allaqachon ko‘rib chiqilayotgan ariza bor. Moderator qarorini kuting.', // needs_review
  },
  INVALID_ROLE: {
    ru: 'Указана недопустимая роль.',
    uz: 'Noto‘g‘ri rol ko‘rsatilgan.', // needs_review
  },
  INVALID_EXPIRY: {
    ru: 'Срок действия приглашения должен быть от 1 до 14 дней.',
    uz: 'Taklifnoma amal qilish muddati 1 dan 14 kungacha bo‘lishi kerak.', // needs_review
  },
  INVALID_EMAIL: {
    ru: 'Проверь правильность адреса e-mail.',
    uz: 'E-mail manzili to‘g‘riligini tekshiring.', // needs_review
  },
  INVALID_TERMS_VERSION: {
    ru: 'Не указана версия правил.',
    uz: 'Qoidalar versiyasi ko‘rsatilmagan.', // needs_review
  },
  INVALID_COMPANY: {
    ru: 'Название компании должно содержать от 2 до 160 символов.',
    uz: 'Kompaniya nomi 2 dan 160 tagacha belgidan iborat bo‘lishi kerak.', // needs_review
  },
  INVALID_WEBSITE: {
    ru: 'Сайт должен начинаться с http:// или https://.',
    uz: 'Sayt manzili http:// yoki https:// bilan boshlanishi kerak.', // needs_review
  },
  INVALID_DETAILS: {
    ru: 'Описание заявки должно содержать от 10 до 1000 символов.',
    uz: 'Ariza tavsifi 10 dan 1000 tagacha belgidan iborat bo‘lishi kerak.', // needs_review
  },
  SUPERADMIN_CONFIRM_REQUIRED: {
    ru: 'Для приглашения superadmin требуется явное подтверждение.',
    uz: 'Superadmin taklif qilish uchun aniq tasdiq talab qilinadi.', // needs_review
  },
  ACCOUNT_PENDING_DELETION: {
    ru: 'Аккаунт ожидает удаления. Отмени запрос в кабинете, чтобы продолжить.',
    uz: 'Akkaunt o‘chirilishni kutmoqda. Davom etish uchun kabinetda so‘rovni bekor qiling.', // needs_review
  },
  WEAK_PASSWORD: {
    ru: 'Пароль слишком простой или короткий. Используй не менее 10 символов.',
    uz: 'Parol juda oddiy yoki qisqa. Kamida 10 ta belgidan foydalaning.', // needs_review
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
    ru: 'Функция скоро заработает. Пока можно воспользоваться ботом и сканером на главной.',
    uz: 'Funksiya tez orada ishga tushadi. Hozircha bot va bosh sahifadagi skanerdan foydalanishingiz mumkin.', // needs_review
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
