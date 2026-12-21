import type { Lang } from '../config';
import type { UserRole } from '../types/db';

export const CURRENT_TERMS_VERSION = '2026-01';

export interface AuthDict {
  showcase: {
    bullets: string[];
  };
  common: {
    backHome: string;
    backLogin: string;
    showPassword: string;
    hidePassword: string;
    loading: string;
    saving: string;
    saved: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    newPasswordLabel: string;
    nameLabel: string;
    namePlaceholder: string;
    invalidEmail: string;
    passwordHint: string;
    strengthLabels: [string, string, string, string, string];
    issueTooShort: string;
    issueTooCommon: string;
    issueContainsEmail: string;
    cooldownMsg: (sec: number) => string;
    copySecret: string;
    copied: string;
    roles: Record<UserRole, string>;
  };
  register: {
    metaTitle: string;
    metaDesc: string;
    title: string;
    subtitle: string;
    adultLabel: string; // LEGAL
    adultBlockedMsg: string; // LEGAL
    termsPrefix: string; // LEGAL
    termsRules: string;
    termsAnd: string;
    termsPrivacy: string;
    termsRequiredMsg: string;
    submit: string;
    neutralSuccessTitle: string;
    neutralSuccessBody: string;
    goVerify: string;
    haveAccount: string;
  };
  verify: {
    metaTitle: string;
    metaDesc: string;
    title: string;
    subtitle: string;
    spamHint: string;
    resendBtn: string;
    resendSent: string;
  };
  login: {
    metaTitle: string;
    metaDesc: string;
    title: string;
    subtitle: string;
    submit: string;
    forgotLink: string;
    registerLink: string;
    neutralError: string;
    lockoutMsg: (sec: number) => string;
    sessionExpired: string;
    termsStepTitle: string;
    termsStepDesc: string;
    termsStepSubmit: string;
    inviteClaimedTitle: (roleLabel: string) => string;
    inviteClaimedBody: string;
    inviteSetupMfaBtn: string;
    inviteGoAdminBtn: string;
    signedInTitle: string;
    roleLabel: string;
    goAccount: string;
    goDeals: string;
    goJobs: string;
    goAdmin: string;
    signOut: string;
  };
  forgot: {
    metaTitle: string;
    metaDesc: string;
    title: string;
    subtitle: string;
    submit: string;
    neutralSent: string;
  };
  reset: {
    metaTitle: string;
    metaDesc: string;
    title: string;
    subtitle: string;
    submit: string;
    successTitle: string;
    successBody: string;
    noSessionTitle: string;
    noSessionBody: string;
    requestNewLink: string;
  };
  account: {
    metaTitle: string;
    metaDesc: string;
    title: string;
    subtitle: string;
    tabs: {
      profile: string;
      employer: string;
      security: string;
      admin: string;
    };
    deletionBannerTitle: string;
    deletionBannerBody: string;
    cancelDeletionBtn: string;
    profileTitle: string;
    localeLabel: string;
    roleReadonlyLabel: string;
    saveProfileBtn: string;
    linksTitle: string;
    myDealsLink: string;
    browseJobsLink: string;
    passwordTitle: string;
    passwordUpdated: string;
    changePasswordBtn: string;
    sessionsTitle: string;
    sessionsDesc: string;
    signOutAllBtn: string;
    dangerTitle: string;
    dangerDesc: string; // LEGAL
    deleteStartBtn: string;
    deleteConfirmText: string;
    deleteConfirmBtn: string;
    deleteCancelBtn: string;
  };
  employer: {
    title: string;
    subtitle: string;
    alreadyActiveTitle: string;
    alreadyActiveDesc: string;
    formTitle: string;
    noteDraftOnly: string;
    companyLabel: string;
    websiteLabel: string;
    websitePlaceholder: string;
    detailsLabel: string;
    detailsPlaceholder: string;
    submitBtn: string;
    submittedOk: string;
    historyTitle: string;
    emptyHistory: string;
    statuses: {
      pending: string;
      approved: string;
      rejected: string;
    };
  };
  security: {
    title: string;
    subtitle: string;
    aalLabel: string;
    aal1: string;
    aal2: string;
    factorsTitle: string;
    noFactors: string;
    verifiedBadge: string;
    enrollBtn: string;
    enrollScanTitle: string;
    secretLabel: string;
    codeLabel: string;
    verifyBtn: string;
    elevateTitle: string;
    elevateDesc: string;
    verifiedSuccess: string;
    continueBtn: string;
    invalidCode: string;
    checklistTitle: string;
    checklist: string[];
    lostDeviceNote: string;
  };
  guards: {
    bannedTitle: string;
    bannedDesc: string;
    noAccessTitle: string;
    noAccessDesc: string;
    mfaRequiredTitle: string;
    mfaRequiredDesc: string;
    setupMfaBtn: string;
    backHomeBtn: string;
    signOutBtn: string;
  };
  menu: {
    login: string;
    account: string;
    myApplications: string;
    myDeals: string;
    adminPanel: string;
    signOut: string;
    menuLabel: string;
  };
}

const RU_AUTH: AuthDict = {
  showcase: {
    bullets: [
      'Общение только внутри платформы',
      'Без предоплат и передачи паролей',
      'Сейчас сервис для 18+',
    ],
  },
  common: {
    backHome: '← На главную',
    backLogin: '← Ко входу',
    showPassword: 'Показать пароль',
    hidePassword: 'Скрыть пароль',
    loading: 'Загрузка…',
    saving: 'Сохраняем…',
    saved: 'Изменения сохранены.',
    emailLabel: 'Электронная почта',
    emailPlaceholder: 'you@example.com',
    passwordLabel: 'Пароль',
    newPasswordLabel: 'Новый пароль',
    nameLabel: 'Имя (необязательно)',
    namePlaceholder: 'Как к тебе обращаться',
    invalidEmail: 'Укажи корректный адрес e-mail.',
    passwordHint: 'Минимум 10 символов. Избегай простых паролей и своего e-mail.',
    strengthLabels: ['Не задан', 'Слабый', 'Средний', 'Хороший', 'Надёжный'],
    issueTooShort: 'Нужно минимум 10 символов.',
    issueTooCommon: 'Этот пароль слишком очевидный. Придумай другой.',
    issueContainsEmail: 'Пароль не должен содержать часть e-mail.',
    cooldownMsg: (sec) => `Повторить можно через ${sec} с.`,
    copySecret: 'Скопировать ключ',
    copied: 'Скопировано',
    roles: {
      user: 'Участник',
      employer: 'Работодатель',
      editor: 'Редактор',
      moderator: 'Модератор',
      admin: 'Администратор',
      superadmin: 'Суперадминистратор',
    },
  },
  register: {
    metaTitle: 'Регистрация — JobFinder',
    metaDesc: 'Создание аккаунта JobFinder для откликов и сделок внутри платформы.',
    title: 'Регистрация',
    subtitle: 'Создай обычный аккаунт. Права персонала выдаются только по приглашению администратора.',
    // LEGAL: формулировка самоподтверждения возраста (дата рождения не собирается)
    adultLabel: 'Мне исполнилось 18 лет',
    adultBlockedMsg:
      'Сейчас регистрация доступна с 18 лет. Подростковые функции включаются по ступеням запуска.',
    // LEGAL: текст согласия с правилами и политикой конфиденциальности
    termsPrefix: 'Принимаю ',
    termsRules: 'правила платформы',
    termsAnd: ' и ',
    termsPrivacy: 'политику конфиденциальности',
    termsRequiredMsg: 'Чтобы продолжить, отметь согласие с правилами и политикой.',
    submit: 'Создать аккаунт',
    neutralSuccessTitle: 'Проверь почту',
    neutralSuccessBody:
      'Если адрес подходит, мы отправили письмо для подтверждения. Открой ссылку в письме, чтобы завершить регистрацию.',
    goVerify: 'Не пришло письмо?',
    haveAccount: 'Уже есть аккаунт? Войти',
  },
  verify: {
    metaTitle: 'Подтверждение почты — JobFinder',
    metaDesc: 'Инструкция по подтверждению адреса электронной почты в JobFinder.',
    title: 'Подтверди почту',
    subtitle: 'Перейди по ссылке из письма, чтобы активировать аккаунт и войти на платформу.',
    spamHint: 'Если письма нет во «Входящих», проверь папки «Спам» и «Промоакции».',
    resendBtn: 'Отправить письмо ещё раз',
    resendSent: 'Если адрес ожидает подтверждения, мы отправили письмо повторно.',
  },
  login: {
    metaTitle: 'Вход — JobFinder',
    metaDesc: 'Вход в аккаунт JobFinder.',
    title: 'Вход',
    subtitle: 'Войди по e-mail и паролю, чтобы управлять откликами, сделками и кабинетом.',
    submit: 'Войти',
    forgotLink: 'Забыли пароль?',
    registerLink: 'Нет аккаунта? Зарегистрироваться',
    neutralError: 'Неверный e-mail или пароль, либо почта ещё не подтверждена.',
    lockoutMsg: (sec) => `Слишком много неудачных попыток. Подожди ${sec} с.`,
    sessionExpired: 'Сессия завершена из-за неактивности. Войди снова.',
    termsStepTitle: 'Подтверждение условий',
    termsStepDesc:
      'Перед первым входом подтверди, что тебе исполнилось 18 лет, и прими актуальные правила платформы.',
    termsStepSubmit: 'Подтвердить и продолжить',
    inviteClaimedTitle: (roleLabel) => `Вам выдан доступ: ${roleLabel}`,
    inviteClaimedBody:
      'Для доступа в панель управления необходимо включить двухфакторную защиту (TOTP MFA).',
    inviteSetupMfaBtn: 'Настроить 2FA',
    inviteGoAdminBtn: 'Открыть админ-панель',
    signedInTitle: 'Ты уже в аккаунте',
    roleLabel: 'Текущая роль',
    goAccount: 'Кабинет',
    goDeals: 'Мои сделки',
    goJobs: 'Вакансии',
    goAdmin: 'Админ-панель',
    signOut: 'Выйти',
  },
  forgot: {
    metaTitle: 'Восстановление пароля — JobFinder',
    metaDesc: 'Запрос ссылки для смены пароля аккаунта JobFinder.',
    title: 'Восстановление пароля',
    subtitle: 'Укажи e-mail, на который зарегистрирован аккаунт.',
    submit: 'Отправить ссылку',
    neutralSent: 'Если аккаунт существует, мы отправили письмо со ссылкой для смены пароля.',
  },
  reset: {
    metaTitle: 'Новый пароль — JobFinder',
    metaDesc: 'Установка нового пароля для аккаунта JobFinder.',
    title: 'Новый пароль',
    subtitle: 'Придумай новый надёжный пароль длиной не менее 10 символов.',
    submit: 'Сохранить новый пароль',
    successTitle: 'Пароль обновлён',
    successBody: 'Теперь можно войти с новым паролем.',
    noSessionTitle: 'Ссылка недействительна или устарела',
    noSessionBody: 'Запроси новую ссылку для восстановления пароля.',
    requestNewLink: 'Запросить ссылку',
  },
  account: {
    metaTitle: 'Кабинет — JobFinder',
    metaDesc: 'Управление профилем, безопасностью и статусом аккаунта JobFinder.',
    title: 'Личный кабинет',
    subtitle: 'Профиль, язык, пароль, двухфакторная защита и статус работодателя.',
    tabs: {
      profile: 'Профиль',
      employer: 'Стать работодателем',
      security: 'Безопасность и 2FA',
      admin: 'Админ-панель',
    },
    deletionBannerTitle: 'Запрошено удаление аккаунта',
    deletionBannerBody:
      'Твои опубликованные вакансии скрыты, новые отклики и сообщения заблокированы. Ты можешь отменить запрос.',
    cancelDeletionBtn: 'Отменить удаление',
    profileTitle: 'Данные профиля',
    localeLabel: 'Предпочитаемый язык',
    roleReadonlyLabel: 'Роль (выдаётся только сервером)',
    saveProfileBtn: 'Сохранить профиль',
    linksTitle: 'Быстрые переходы',
    myDealsLink: 'Мои отклики и сделки',
    browseJobsLink: 'Каталог вакансий',
    passwordTitle: 'Смена пароля',
    passwordUpdated: 'Пароль успешно обновлён.',
    changePasswordBtn: 'Обновить пароль',
    sessionsTitle: 'Активные сессии',
    sessionsDesc: 'Если ты входил на чужом устройстве, заверши сессии на всех устройствах сразу.',
    signOutAllBtn: 'Выйти со всех устройств',
    dangerTitle: 'Удаление аккаунта',
    // LEGAL: срок окончательного удаления определяет владелец после юр. проверки
    dangerDesc:
      'Удаление выполняется мягко: аккаунт и публикации скрываются сразу. Окончательное удаление выполняет администратор после истечения срока хранения, который будет зафиксирован в политике.',
    deleteStartBtn: 'Удалить аккаунт',
    deleteConfirmText: 'Подтверждаю запрос на мягкое удаление аккаунта.',
    deleteConfirmBtn: 'Да, запросить удаление',
    deleteCancelBtn: 'Отмена',
  },
  employer: {
    title: 'Доступ работодателя',
    subtitle: 'Заполни заявку на проверку. После одобрения можно создавать черновики вакансий.',
    alreadyActiveTitle: 'Доступ работодателя активен',
    alreadyActiveDesc:
      'Твоя роль позволяет работать с вакансиями. Публикация в общий каталог выполняется после проверки персоналом.',
    formTitle: 'Подать заявку работодателя',
    noteDraftOnly: 'Публиковать вакансии можно после проверки. Сначала они сохраняются как черновик.',
    companyLabel: 'Название компании или проекта',
    websiteLabel: 'Сайт (необязательно)',
    websitePlaceholder: 'https://example.com',
    detailsLabel: 'Коротко о задачах и команде',
    detailsPlaceholder: 'Чем занимаетесь и какие задачи планируете публиковать (10–1000 символов).',
    submitBtn: 'Отправить заявку',
    submittedOk: 'Заявка отправлена и ожидает проверки.',
    historyTitle: 'Мои заявки',
    emptyHistory: 'Заявок пока нет.',
    statuses: {
      pending: 'На проверке',
      approved: 'Одобрено',
      rejected: 'Отклонено',
    },
  },
  security: {
    title: 'Безопасность и 2FA',
    subtitle: 'Двухфакторная защита (TOTP) обязательна для доступа персонала в админ-панель.',
    aalLabel: 'Уровень сессии',
    aal1: 'aal1 — вход по паролю',
    aal2: 'aal2 — подтверждено 2FA',
    factorsTitle: 'Приложения-аутентификаторы (TOTP)',
    noFactors: 'Второй фактор ещё не подключён.',
    verifiedBadge: 'Подключён',
    enrollBtn: 'Подключить TOTP',
    enrollScanTitle: 'Отсканируй QR-код в приложении-аутентификаторе и введи 6-значный код',
    secretLabel: 'Ключ для ручного ввода',
    codeLabel: '6-значный код',
    verifyBtn: 'Подтвердить код',
    elevateTitle: 'Подтвердить вход (aal2)',
    elevateDesc: 'Введи текущий 6-значный код из приложения, чтобы повысить уровень сессии.',
    verifiedSuccess: 'Двухфакторная защита подтверждена (aal2).',
    continueBtn: 'Продолжить',
    invalidCode: 'Неверный код. Проверь время на устройстве и попробуй ещё раз.',
    checklistTitle: 'Чек-лист безопасности',
    checklist: [
      'Используй уникальный пароль длиной от 10 символов.',
      'Никому не отправляй коды из SMS и приложений-аутентификаторов.',
      'Включай 2FA, если у тебя есть роль персонала.',
      'На чужом компьютере завершай все сессии в разделе «Профиль».',
    ],
    lostDeviceNote:
      'Если устройство с 2FA утеряно, сброс выполняет superadmin через панель управления платформы (самостоятельного обхода нет).',
  },
  guards: {
    bannedTitle: 'Доступ ограничен',
    bannedDesc: 'Аккаунт временно или постоянно ограничен. Обратись в поддержку, если это ошибка.',
    noAccessTitle: 'Нет доступа',
    noAccessDesc: 'Эта страница доступна только персоналу с соответствующей ролью.',
    mfaRequiredTitle: 'Требуется настройка 2FA',
    mfaRequiredDesc:
      'Перед входом в панель управления нужно подключить второй фактор (TOTP) в разделе безопасности.',
    setupMfaBtn: 'Перейти к настройке 2FA',
    backHomeBtn: 'На главную',
    signOutBtn: 'Выйти',
  },
  menu: {
    login: 'Войти',
    account: 'Кабинет',
    myApplications: 'Мои отклики',
    myDeals: 'Мои сделки',
    adminPanel: 'Админ-панель',
    signOut: 'Выйти',
    menuLabel: 'Меню аккаунта',
  },
};

const UZ_AUTH: AuthDict = {
  showcase: {
    bullets: [
      'Muloqot faqat platforma ichida', // needs_review
      'Oldindan to‘lov va parol so‘rashlarsiz', // needs_review
      'Hozir servis 18+ uchun', // needs_review
    ],
  },
  common: {
    backHome: '← Bosh sahifaga', // needs_review
    backLogin: '← Kirishga', // needs_review
    showPassword: 'Parolni ko‘rsatish', // needs_review
    hidePassword: 'Parolni yashirish', // needs_review
    loading: 'Yuklanmoqda…', // needs_review
    saving: 'Saqlanmoqda…', // needs_review
    saved: 'O‘zgarishlar saqlandi.', // needs_review
    emailLabel: 'Elektron pochta', // needs_review
    emailPlaceholder: 'you@example.com',
    passwordLabel: 'Parol', // needs_review
    newPasswordLabel: 'Yangi parol', // needs_review
    nameLabel: 'Ism (ixtiyoriy)', // needs_review
    namePlaceholder: 'Sizga qanday murojaat qilaylik', // needs_review
    invalidEmail: 'To‘g‘ri e-mail manzilini kiriting.', // needs_review
    passwordHint: 'Kamida 10 ta belgi. Oddiy parollar va e-mail qismidan saqlaning.', // needs_review
    strengthLabels: ['Kiritilmagan', 'Zaif', 'O‘rtacha', 'Yaxshi', 'Ishonchli'], // needs_review
    issueTooShort: 'Kamida 10 ta belgi kerak.', // needs_review
    issueTooCommon: 'Bu parol juda oddiy. Boshqasini o‘ylab toping.', // needs_review
    issueContainsEmail: 'Parolda e-mail qismi bo‘lmasligi kerak.', // needs_review
    cooldownMsg: (sec) => `${sec} soniyadan keyin qayta urinib ko‘ring.`, // needs_review
    copySecret: 'Kalitni nusxalash', // needs_review
    copied: 'Nusxalandi', // needs_review
    roles: {
      user: 'Ishtirokchi', // needs_review
      employer: 'Ish beruvchi', // needs_review
      editor: 'Muharrir', // needs_review
      moderator: 'Moderator', // needs_review
      admin: 'Administrator', // needs_review
      superadmin: 'Superadministrator', // needs_review
    },
  },
  register: {
    metaTitle: 'Ro‘yxatdan o‘tish — JobFinder', // needs_review
    metaDesc: 'JobFinder akkauntini yaratish.', // needs_review
    title: 'Ro‘yxatdan o‘tish', // needs_review
    subtitle: 'Oddiy akkaunt yarating. Xodim huquqlari faqat taklifnoma orqali beriladi.', // needs_review
    adultLabel: 'Yoshim 18 ga to‘lgan', // LEGAL // needs_review
    adultBlockedMsg:
      'Hozir ro‘yxatdan o‘tish 18 yoshdan mavjud. O‘smirlar funksiyalari bosqichma-bosqich yoqiladi.', // LEGAL // needs_review
    termsPrefix: 'Men ', // LEGAL // needs_review
    termsRules: 'platforma qoidalari', // needs_review
    termsAnd: ' va ', // needs_review
    termsPrivacy: 'maxfiylik siyosatini', // needs_review
    termsRequiredMsg: 'Davom etish uchun qoidalar va siyosatga rozilik belgilang.', // needs_review
    submit: 'Akkaunt yaratish', // needs_review
    neutralSuccessTitle: 'Pochtani tekshiring', // needs_review
    neutralSuccessBody:
      'Agar manzil mos kelsa, tasdiqlash xatini yubordik. Ro‘yxatdan o‘tishni yakunlash uchun xatdagi havolani bosing.', // needs_review
    goVerify: 'Xat kelmadimi?', // needs_review
    haveAccount: 'Akkauntingiz bormi? Kirish', // needs_review
  },
  verify: {
    metaTitle: 'Pochtani tasdiqlash — JobFinder', // needs_review
    metaDesc: 'JobFinder uchun elektron pochtani tasdiqlash ko‘rsatmasi.', // needs_review
    title: 'Pochtani tasdiqlang', // needs_review
    subtitle: 'Akkauntni faollashtirish uchun xatdagi havolani bosing.', // needs_review
    spamHint: 'Agar xat kelmagan bo‘lsa, «Spam» papkasini ham tekshiring.', // needs_review
    resendBtn: 'Xatni qayta yuborish', // needs_review
    resendSent: 'Agar manzil tasdiqlashni kutayotgan bo‘lsa, xatni qayta yubordik.', // needs_review
  },
  login: {
    metaTitle: 'Kirish — JobFinder', // needs_review
    metaDesc: 'JobFinder akkauntiga kirish.', // needs_review
    title: 'Kirish', // needs_review
    subtitle: 'Javoblar, bitimlar va kabinetni boshqarish uchun e-mail va parol bilan kiring.', // needs_review
    submit: 'Kirish', // needs_review
    forgotLink: 'Parolni unutdingizmi?', // needs_review
    registerLink: 'Akkauntingiz yo‘qmi? Ro‘yxatdan o‘ting', // needs_review
    neutralError: 'E-mail yoki parol noto‘g‘ri, yoki pochta hali tasdiqlanmagan.', // needs_review
    lockoutMsg: (sec) => `Urinishlar juda ko‘p. ${sec} soniya kuting.`, // needs_review
    sessionExpired: 'Faolsizlik tufayli sessiya tugadi. Qayta kiring.', // needs_review
    termsStepTitle: 'Shartlarni tasdiqlash', // needs_review
    termsStepDesc:
      'Birinchi kirishdan oldin 18 yoshga to‘lganingizni va platforma qoidalarini tasdiqlang.', // needs_review
    termsStepSubmit: 'Tasdiqlash va davom etish', // needs_review
    inviteClaimedTitle: (roleLabel) => `Sizga ruxsat berildi: ${roleLabel}`, // needs_review
    inviteClaimedBody:
      'Boshqaruv paneliga kirish uchun ikki faktorli himoyani (TOTP MFA) yoqish kerak.', // needs_review
    inviteSetupMfaBtn: '2FA sozlash', // needs_review
    inviteGoAdminBtn: 'Admin-panelni ochish', // needs_review
    signedInTitle: 'Siz tizimga kirgansiz', // needs_review
    roleLabel: 'Joriy rol', // needs_review
    goAccount: 'Kabinet', // needs_review
    goDeals: 'Bitimlarim', // needs_review
    goJobs: 'Vakansiyalar', // needs_review
    goAdmin: 'Admin-panel', // needs_review
    signOut: 'Chiqish', // needs_review
  },
  forgot: {
    metaTitle: 'Parolni tiklash — JobFinder', // needs_review
    metaDesc: 'Parolni yangilash havolasini so‘rash.', // needs_review
    title: 'Parolni tiklash', // needs_review
    subtitle: 'Akkaunt ro‘yxatdan o‘tgan e-mail manzilini kiriting.', // needs_review
    submit: 'Havola yuborish', // needs_review
    neutralSent: 'Agar akkaunt mavjud bo‘lsa, parolni tiklash havolasini yubordik.', // needs_review
  },
  reset: {
    metaTitle: 'Yangi parol — JobFinder', // needs_review
    metaDesc: 'JobFinder akkaunti uchun yangi parol o‘rnatish.', // needs_review
    title: 'Yangi parol', // needs_review
    subtitle: 'Kamida 10 ta belgidan iborat ishonchli parol o‘ylab toping.', // needs_review
    submit: 'Yangi parolni saqlash', // needs_review
    successTitle: 'Parol yangilandi', // needs_review
    successBody: 'Endi yangi parol bilan kirishingiz mumkin.', // needs_review
    noSessionTitle: 'Havola eskirgan yoki noto‘g‘ri', // needs_review
    noSessionBody: 'Parolni tiklash uchun yangi havola so‘rang.', // needs_review
    requestNewLink: 'Havola so‘rash', // needs_review
  },
  account: {
    metaTitle: 'Kabinet — JobFinder', // needs_review
    metaDesc: 'JobFinder profili, xavfsizlik va akkaunt holatini boshqarish.', // needs_review
    title: 'Shaxsiy kabinet', // needs_review
    subtitle: 'Profil, til, parol, 2FA va ish beruvchi holati.', // needs_review
    tabs: {
      profile: 'Profil', // needs_review
      employer: 'Ish beruvchi bo‘lish', // needs_review
      security: 'Xavfsizlik va 2FA', // needs_review
      admin: 'Admin-panel', // needs_review
    },
    deletionBannerTitle: 'Akkauntni o‘chirish so‘ralgan', // needs_review
    deletionBannerBody:
      'E’lonlaringiz yashirilgan, yangi arizalar va xabarlar bloklangan. So‘rovni bekor qilishingiz mumkin.', // needs_review
    cancelDeletionBtn: 'O‘chirishni bekor qilish', // needs_review
    profileTitle: 'Profil ma’lumotlari', // needs_review
    localeLabel: 'Afzal til', // needs_review
    roleReadonlyLabel: 'Rol (faqat server belgilaydi)', // needs_review
    saveProfileBtn: 'Profilni saqlash', // needs_review
    linksTitle: 'Tezkor havolalar', // needs_review
    myDealsLink: 'Arizalar va bitimlarim', // needs_review
    browseJobsLink: 'Vakansiyalar katalogi', // needs_review
    passwordTitle: 'Parolni almashtirish', // needs_review
    passwordUpdated: 'Parol muvaffaqiyatli yangilandi.', // needs_review
    changePasswordBtn: 'Parolni yangilash', // needs_review
    sessionsTitle: 'Faol sessiyalar', // needs_review
    sessionsDesc: 'Begona qurilmada kirgan bo‘lsangiz, barcha sessiyalarni tugating.', // needs_review
    signOutAllBtn: 'Barcha qurilmalardan chiqish', // needs_review
    dangerTitle: 'Akkauntni o‘chirish', // needs_review
    dangerDesc:
      'O‘chirish yumshoq amalga oshiriladi: akkaunt va e’lonlar darhol yashiriladi. Yakuniy o‘chirishni saqlash muddatidan keyin administrator bajaradi.', // LEGAL // needs_review
    deleteStartBtn: 'Akkauntni o‘chirish', // needs_review
    deleteConfirmText: 'Akkauntni yumshoq o‘chirish so‘rovini tasdiqlayman.', // needs_review
    deleteConfirmBtn: 'Ha, o‘chirishni so‘rash', // needs_review
    deleteCancelBtn: 'Bekor qilish', // needs_review
  },
  employer: {
    title: 'Ish beruvchi ruxsati', // needs_review
    subtitle: 'Tekshiruv uchun ariza yuboring. Tasdiqlangach vakansiya qoralamalarini yaratishingiz mumkin.', // needs_review
    alreadyActiveTitle: 'Ish beruvchi ruxsati faol', // needs_review
    alreadyActiveDesc:
      'Ruxsatingiz vakansiyalar bilan ishlash imkonini beradi. Katalogda e’lon qilish xodimlar tekshiruvidan keyin bajariladi.', // needs_review
    formTitle: 'Ish beruvchi arizasini yuborish', // needs_review
    noteDraftOnly: 'Vakansiyalarni faqat tekshiruvdan keyin e’lon qilish mumkin. Avval ular qoralama sifatida saqlanadi.', // needs_review
    companyLabel: 'Kompaniya yoki loyiha nomi', // needs_review
    websiteLabel: 'Sayt (ixtiyoriy)', // needs_review
    websitePlaceholder: 'https://example.com',
    detailsLabel: 'Vazifalar va jamoa haqida qisqacha', // needs_review
    detailsPlaceholder: 'Nima bilan shug‘ullanasiz va qanday vazifalarni joylaysiz (10–1000 belgi).', // needs_review
    submitBtn: 'Ariza yuborish', // needs_review
    submittedOk: 'Ariza yuborildi va tekshiruvni kutmoqda.', // needs_review
    historyTitle: 'Arizalarim', // needs_review
    emptyHistory: 'Hozircha arizalar yo‘q.', // needs_review
    statuses: {
      pending: 'Tekshiruvda', // needs_review
      approved: 'Tasdiqlangan', // needs_review
      rejected: 'Rad etilgan', // needs_review
    },
  },
  security: {
    title: 'Xavfsizlik va 2FA', // needs_review
    subtitle: 'Ikki faktorli himoya (TOTP) xodimlar admin-paneliga kirishi uchun majburiy.', // needs_review
    aalLabel: 'Sessiya darajasi', // needs_review
    aal1: 'aal1 — parol orqali kirish', // needs_review
    aal2: 'aal2 — 2FA tasdiqlangan', // needs_review
    factorsTitle: 'Autentifikator ilovalari (TOTP)', // needs_review
    noFactors: 'Ikkinchi faktor hali ulanmagan.', // needs_review
    verifiedBadge: 'Ulangan', // needs_review
    enrollBtn: 'TOTP ulash', // needs_review
    enrollScanTitle: 'QR-kodni ilovada skanerlang va 6 xonali kodni kiriting', // needs_review
    secretLabel: 'Qo‘lda kiritish kaliti', // needs_review
    codeLabel: '6 xonali kod', // needs_review
    verifyBtn: 'Kodni tasdiqlash', // needs_review
    elevateTitle: 'Kirishni tasdiqlash (aal2)', // needs_review
    elevateDesc: 'Sessiya darajasini oshirish uchun ilovadagi 6 xonali kodni kiriting.', // needs_review
    verifiedSuccess: 'Ikki faktorli himoya tasdiqlandi (aal2).', // needs_review
    continueBtn: 'Davom etish', // needs_review
    invalidCode: 'Kod noto‘g‘ri. Qurilmadagi vaqtni tekshiring va qayta urining.', // needs_review
    checklistTitle: 'Xavfsizlik ro‘yxati', // needs_review
    checklist: [
      'Kamida 10 ta belgidan iborat noyob paroldan foydalaning.', // needs_review
      'SMS va autentifikator kodlarini hech kimga bermang.', // needs_review
      'Xodim rolingiz bo‘lsa, 2FA yoqib qo‘ying.', // needs_review
      'Begona kompyuterdan keyin «Profil» bo‘limida barcha sessiyalarni tugating.', // needs_review
    ],
    lostDeviceNote:
      'Agar 2FA qurilmasi yo‘qolsa, uni superadmin platforma boshqaruv paneli orqali qayta tiklaydi.', // needs_review
  },
  guards: {
    bannedTitle: 'Kirish cheklangan', // needs_review
    bannedDesc: 'Akkaunt vaqtincha yoki doimiy cheklangan. Xato deb o‘ylasangiz, qo‘llab-quvvatlashga murojaat qiling.', // needs_review
    noAccessTitle: 'Ruxsat yo‘q', // needs_review
    noAccessDesc: 'Bu sahifa faqat tegishli roldagi xodimlar uchun ochiq.', // needs_review
    mfaRequiredTitle: '2FA sozlash talab qilinadi', // needs_review
    mfaRequiredDesc: 'Admin-panelga kirishdan oldin xavfsizlik bo‘limida TOTP ulang.', // needs_review
    setupMfaBtn: '2FA sozlashga o‘tish', // needs_review
    backHomeBtn: 'Bosh sahifaga', // needs_review
    signOutBtn: 'Chiqish', // needs_review
  },
  menu: {
    login: 'Kirish', // needs_review
    account: 'Kabinet', // needs_review
    myApplications: 'Arizalarim', // needs_review
    myDeals: 'Bitimlarim', // needs_review
    adminPanel: 'Admin-panel', // needs_review
    signOut: 'Chiqish', // needs_review
    menuLabel: 'Akkaunt menyusi', // needs_review
  },
};

export function getAuthDict(lang: Lang): AuthDict {
  return lang === 'uz' ? UZ_AUTH : RU_AUTH;
}
