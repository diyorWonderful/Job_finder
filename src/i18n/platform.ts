import type { Lang } from '../config';
import type {
  ApplicationStatus,
  DealStatus,
  EmploymentType,
  ReportReason,
  WorkFormat,
} from '../types/db';

const ruPlatform = {
  common: {
    unavailableTitle: 'Раздел скоро откроется',
    unavailableDesc:
      'Мы готовим запуск этого раздела. Пока можно открыть бота, проверить предложение в сканере или посмотреть, как всё работает.',
    backHome: '← На главную',
    loading: 'Загрузка…',
    retry: 'Повторить',
    cancel: 'Отмена',
    close: 'Закрыть',
    save: 'Сохранить',
    exampleBadge: 'Пример',
    all: 'Все',
    resetFilters: 'Сбросить фильтры',
    loginLink: 'Войти',
    dealsLink: 'Мои сделки',
    adminLink: 'Админ-панель',
    logout: 'Выйти',
  },
  featureSoon: {
    openBot: 'Открыть бота',
    openScanner: 'Проверить предложение',
    howItWorks: 'Как это работает',
    auth: {
      title: 'Вход и личный кабинет скоро появятся',
      body: 'Пока можно: открыть бота, проверить предложение в сканере, посмотреть, как всё работает.',
    },
    deals: {
      title: 'Сделки появятся после запуска входа',
      body: 'Пока можно: открыть бота, проверить предложение в сканере, посмотреть, как всё работает.',
    },
    jobs: {
      title: 'Вакансии скоро появятся',
      body: 'Мы проверяем каждое предложение перед публикацией. Пока можно открыть бота, проверить предложение в сканере или посмотреть, как всё работает.',
    },
    admin: {
      title: 'Панель управления скоро откроется',
      body: 'Мы завершаем подготовку раздела. Пока главная страница, сканер и бот работают как обычно.',
    },
  },
  workFormats: {
    remote: 'Удалённо',
    office: 'Офис',
    hybrid: 'Гибрид',
  } as Record<WorkFormat, string>,
  employmentTypes: {
    full: 'Полная занятость',
    part: 'Частичная',
    project: 'Проектная',
    internship: 'Стажировка',
  } as Record<EmploymentType, string>,
  appStatuses: {
    new: 'Новый',
    viewed: 'Просмотрен',
    accepted: 'Принят',
    rejected: 'Отклонён',
    withdrawn: 'Отозван',
  } as Record<ApplicationStatus, string>,
  dealStatuses: {
    negotiating: 'Согласование',
    in_progress: 'В работе',
    delivered: 'Сдано',
    closed: 'Закрыто',
    cancelled: 'Отменено',
  } as Record<DealStatus, string>,
  reportReasons: {
    contacts: 'Обмен контактами / увод в другой чат',
    prepayment: 'Просьба о предоплате или залоге',
    scam: 'Подозрение на мошенничество',
    harassment: 'Давление или грубость',
    other: 'Другое',
  } as Record<ReportReason, string>,
  jobs: {
    title: 'Вакансии',
    subtitle: 'Актуальные опубликованные предложения на платформе.',
    teenNotice: 'Сейчас показываются только предложения для 18+.',
    searchPlaceholder: 'Поиск по названию, компании, навыку (RU/UZ/транслит)...',
    formatLabel: 'Формат',
    typeLabel: 'Занятость',
    cityLabel: 'Город',
    categoryLabel: 'Категория',
    tagLabel: 'Тег',
    emptyTitle: 'Пока нет вакансий. Загляни позже',
    emptyFiltered: 'По выбранным фильтрам ничего не найдено.',
    detailsBtn: 'Подробнее',
    loadMore: 'Показать ещё',
    validUntil: 'Актуально до',
    publishedAt: 'Опубликовано',
    minAge: 'Возраст',
    companyVerified: 'Проверенная компания',
    uzFallbackNotice: 'Перевод на узбекский в подготовке — показана версия на русском.',
    salaryHidden: 'Оплата обсуждается внутри платформы',
    descriptionTitle: 'Описание',
    requirementsTitle: 'Требования',
    conditionsTitle: 'Условия',
    protectionTitle: 'Как это защищено',
    protectionPoints: [
      'Общение по сделке проходит только внутри платформы.',
      'Автоматическая блокировка внешних контактов, ссылок и просьб прислать пароль или код.',
      'Кнопка жалобы доступна на странице вакансии, сделки и каждого сообщения.',
      'Просмотр переписки модератором возможен только при жалобе и фиксируется в журнале.',
    ],
    applyTitle: 'Откликнуться',
    applyPlaceholder: 'Коротко расскажи о своём опыте и почему тебе интересна эта задача (до 2000 символов)...',
    applySubmit: 'Отправить отклик',
    applyLoginPrompt: 'Чтобы откликнуться, войди в аккаунт.',
    applySuccess: 'Отклик отправлен',
    alreadyApplied: 'Ты уже откликнулся на эту вакансию.',
    goToDeals: 'Перейти к сделкам',
    reportBtn: 'Пожаловаться',
    reportSent: 'Жалоба отправлена в очередь модерации.',
    notFoundTitle: 'Вакансия не найдена',
    notFoundDesc: 'Возможно, она снята с публикации или ссылка устарела.',
    backToJobs: '← Все вакансии',
  },
  jobsShowcase: {
    subtitle: 'Реальные предложения. Без предоплат. Общение внутри платформы.',
    countLabel: (n: number) => `Найдено: ${n}`,
    searchShortcutHint: '/',
    emptyShowcaseTitle: 'Вакансии скоро появятся',
    emptyShowcaseBody:
      'Мы проверяем каждое предложение перед публикацией. Пока можно: опубликовать запрос в боте, проверить предложение в сканере или посмотреть, как всё работает.',
    networkError: 'Не удалось загрузить вакансии. Проверь соединение.',
    devPreviewBanner: 'Режим предпросмотра (DEV ?preview=1): показаны примеры карточек.',
    badgeNew: 'Новая',
    badgeExpiringSoon: 'Скоро истекает',
    sortLabel: 'Сортировка',
    sortNewest: 'Новые',
    sortExpiring: 'Скоро истекают',
    savedOnly: 'Только сохранённые',
    saveVacancy: 'Сохранить вакансию',
    unsaveVacancy: 'Убрать из сохранённых',
    shareBtn: 'Поделиться',
    linkCopied: 'Ссылка скопирована',
    similarTitle: 'Похожие вакансии',
    breadcrumbHome: 'Главная',
    archivedTitle: 'Вакансия в архиве',
    archivedDesc: 'Это предложение больше не принимает отклики. Посмотри актуальные вакансии в каталоге.',
    expiredTitle: 'Срок вакансии истёк',
    expiredDesc: 'Набор по этому предложению завершился. Загляни в каталог, чтобы найти актуальные задачи.',
    ageRestrictedTitle: 'Недоступно на текущей ступени',
    ageRestrictedDesc: 'Сейчас на платформе открыты только предложения 18+. Подростковые функции включаются по ступеням запуска.',
    emptySaved: 'Ты пока не сохранил ни одной вакансии.',
    sidebar: {
      safeTitle: 'Как откликнуться безопасно',
      safeRules: [
        'Веди всю переписку только внутри платформы.',
        'Не соглашайся на предоплату, залоги и переводы.',
        'Не передавай пароли, коды из SMS и фото документов.',
      ],
      scannerTitle: 'Проверь предложение',
      scannerDesc: 'Вставь текст задачи или переписки — сканер покажет тревожные сигналы.',
      scannerBtn: 'Открыть сканер',
      botTitle: 'Не нашёл подходящее?',
      botDesc: 'Оставь запрос или следи за новыми заданиями в Telegram-боте JobFinder.',
      botBtn: 'Открыть бота',
    },
    actions: {
      botCardTitle: 'Telegram-бот',
      botCardDesc: 'Опубликуй запрос или следи за обновлениями.',
      scannerCardTitle: 'Проверь предложение',
      scannerCardDesc: 'Быстрый разбор подозрительного текста.',
      roadmapCardTitle: 'Как всё работает',
      roadmapCardDesc: 'Пять шагов от профиля до портфолио.',
    },
  },
  login: {
    title: 'Вход',
    subtitle: 'Используй аккаунт, чтобы откликаться на вакансии и вести сделки внутри платформы.',
    tabPassword: 'Email и пароль',
    tabMagic: 'Ссылка на почту',
    modeSignIn: 'Вход',
    modeSignUp: 'Регистрация',
    nameLabel: 'Имя (для профиля)',
    namePlaceholder: 'Как к тебе обращаться',
    emailLabel: 'Email',
    passwordLabel: 'Пароль',
    submitSignIn: 'Войти',
    submitSignUp: 'Создать аккаунт',
    submitMagic: 'Отправить ссылку для входа',
    magicSent: 'Ссылка для входа отправлена на указанную почту. Проверь входящие и папку «Спам».',
    signUpConfirm: 'Аккаунт создан. Подтверди email по ссылке из письма, чтобы войти.',
    signedInTitle: 'Ты вошёл в аккаунт',
    roleLabel: 'Роль',
    sessionExpired: 'Сессия завершена из-за бездействия (30 минут). Войди снова.',
  },
  deals: {
    title: 'Сделки и отклики',
    subtitle: 'Согласование сроков и защищённая переписка внутри платформы.',
    loginRequiredTitle: 'Нужен вход',
    loginRequiredDesc: 'Войди в аккаунт, чтобы видеть свои отклики и сделки.',
    dealsSectionTitle: 'Мои сделки',
    appsSectionTitle: 'Мои отклики',
    emptyDeals: 'Пока нет активных сделок.',
    emptyApps: 'Ты ещё не отправлял откликов.',
    openDeal: 'Открыть сделку',
    startDeal: 'Начать сделку',
    backToDeals: '← Все сделки',
    notFound: 'Сделка не найдена или у тебя нет к ней доступа.',
    statusLabel: 'Статус',
    actionInProgress: 'Взять в работу',
    actionDelivered: 'Отметить сданной',
    actionClosed: 'Закрыть сделку',
    actionCancelled: 'Отменить сделку',
    confirmStatusChange: 'Подтверди изменение статуса сделки. Это действие увидят оба участника.',
    deadlineTitle: 'Дедлайн',
    deadlineProposedBy: 'Предложил',
    deadlineYou: 'ты',
    deadlinePartner: 'вторая сторона',
    deadlinePending: 'ожидает подтверждения',
    deadlineConfirmed: 'подтверждено',
    proposeDeadlineBtn: 'Предложить другой срок',
    confirmDeadlineBtn: 'Подтвердить',
    deadlineInputLabel: 'Новая дата и время (Ташкент)',
    deadlineSubmit: 'Отправить предложение',
    deadlineHistory: 'История изменений срока',
    deadlineUpdated: 'Срок обновлён и ожидает подтверждения второй стороны.',
    deadlineConfirmedMsg: 'Срок подтверждён.',
    chatTitle: 'Переписка по сделке',
    chatNotice:
      'Переписка хранится на платформе, модераторы могут просмотреть её при жалобе, действие записывается в журнал.',
    chatPlaceholder: 'Напиши сообщение (Enter — отправить, Shift+Enter — новая строка)...',
    chatSend: 'Отправить',
    chatEmpty: 'Сообщений пока нет.',
    chatLive: 'Обновление в реальном времени',
    chatPolling: 'Резервное обновление раз в 10 с',
    reportDealBtn: 'Пожаловаться на сделку',
    reportMsgBtn: 'Пожаловаться',
  },
  report: {
    title: 'Пожаловаться',
    reasonLabel: 'Причина',
    detailsLabel: 'Подробности (необязательно, до 500 символов)',
    detailsPlaceholder: 'Коротко опиши ситуацию. Не указывай пароли и личные данные.',
    submit: 'Отправить жалобу',
    success: 'Жалоба сохранена. Модератор рассмотрит её.',
    loginRequired: 'Для отправки жалобы нужно войти в аккаунт.',
  },
};

export type PlatformDict = typeof ruPlatform;

const uzPlatform: PlatformDict = {
  common: {
    unavailableTitle: 'Bo‘lim tez orada ochiladi', // needs_review
    unavailableDesc:
      'Ushbu bo‘lim ishga tushirishga tayyorlanmoqda. Hozircha botni ochish, taklifni skanerda tekshirish yoki qanday ishlashini ko‘rish mumkin.', // needs_review
    backHome: '← Bosh sahifaga',
    loading: 'Yuklanmoqda…',
    retry: 'Qayta urinish',
    cancel: 'Bekor qilish',
    close: 'Yopish',
    save: 'Saqlash',
    exampleBadge: 'Namuna',
    all: 'Barchasi',
    resetFilters: 'Filtrlarni tozalash',
    loginLink: 'Kirish',
    dealsLink: 'Bitimlarim',
    adminLink: 'Admin panel',
    logout: 'Chiqish',
  },
  featureSoon: {
    openBot: 'Botni ochish', // needs_review
    openScanner: 'Taklifni tekshirish', // needs_review
    howItWorks: 'Qanday ishlaydi', // needs_review
    auth: {
      title: 'Kirish va shaxsiy kabinet tez orada ochiladi', // needs_review
      body: 'Hozircha botni ochish, taklifni skanerda tekshirish va hammasi qanday ishlashini ko‘rish mumkin.', // needs_review
    },
    deals: {
      title: 'Bitimlar kirish ishga tushgach paydo bo‘ladi', // needs_review
      body: 'Hozircha botni ochish, taklifni skanerda tekshirish va hammasi qanday ishlashini ko‘rish mumkin.', // needs_review
    },
    jobs: {
      title: 'Vakansiyalar tez orada paydo bo‘ladi', // needs_review
      body: 'Har bir taklifni e’lon qilishdan oldin tekshiramiz. Hozircha botni ochish, taklifni skanerda tekshirish yoki qanday ishlashini ko‘rish mumkin.', // needs_review
    },
    admin: {
      title: 'Boshqaruv paneli tez orada ochiladi', // needs_review
      body: 'Bo‘limni tayyorlashni yakunlayapmiz. Hozircha bosh sahifa, skaner va bot odatdagidek ishlaydi.', // needs_review
    },
  },
  workFormats: {
    remote: 'Masofadan',
    office: 'Ofis',
    hybrid: 'Gibrid',
  },
  employmentTypes: {
    full: 'To‘liq bandlik',
    part: 'Qisman',
    project: 'Loyiha asosida',
    internship: 'Amaliyot',
  },
  appStatuses: {
    new: 'Yangi',
    viewed: 'Ko‘rib chiqilgan',
    accepted: 'Qabul qilingan',
    rejected: 'Rad etilgan',
    withdrawn: 'Qaytarib olingan',
  },
  dealStatuses: {
    negotiating: 'Kelishuv',
    in_progress: 'Jarayonda',
    delivered: 'Topshirilgan',
    closed: 'Yopilgan',
    cancelled: 'Bekor qilingan',
  },
  reportReasons: {
    contacts: 'Kontakt almashish / boshqa chatga o‘tkazish',
    prepayment: 'Oldindan to‘lov yoki garov so‘rash',
    scam: 'Firibgarlik shubhasi',
    harassment: 'Bosim yoki qo‘pollik',
    other: 'Boshqa',
  },
  jobs: {
    title: 'Vakansiyalar',
    subtitle: 'Platformada e’lon qilingan dolzarb takliflar.',
    teenNotice: 'Hozircha faqat 18+ uchun takliflar ko‘rsatilmoqda.',
    searchPlaceholder: 'Nomi, kompaniya, ko‘nikma bo‘yicha qidirish (RU/UZ/translit)...',
    formatLabel: 'Format',
    typeLabel: 'Bandlik',
    cityLabel: 'Shahar',
    categoryLabel: 'Toifa',
    tagLabel: 'Teg',
    emptyTitle: 'Hozircha vakansiyalar yo‘q. Keyinroq kiring',
    emptyFiltered: 'Tanlangan filtrlar bo‘yicha hech narsa topilmadi.',
    detailsBtn: 'Batafsil',
    loadMore: 'Yana ko‘rsatish',
    validUntil: 'Amal qilish muddati',
    publishedAt: 'E’lon qilingan',
    minAge: 'Yosh',
    companyVerified: 'Tasdiqlangan kompaniya',
    uzFallbackNotice: 'O‘zbekcha tarjima tayyorlanmoqda — rus tilidagi matn ko‘rsatilgan.',
    salaryHidden: 'To‘lov platforma ichida muhokama qilinadi',
    descriptionTitle: 'Tavsif',
    requirementsTitle: 'Talablar',
    conditionsTitle: 'Shartlar',
    protectionTitle: 'Qanday himoyalangan',
    protectionPoints: [
      'Bitim bo‘yicha muloqot faqat platforma ichida olib boriladi.',
      'Tashqi kontaktlar, havolalar hamda parol yoki kod so‘rash avtomatik bloklanadi.',
      'Shikoyat tugmasi vakansiya, bitim va har bir xabar yonida mavjud.',
      'Moderator yozishmani faqat shikoyat bo‘lganda ko‘radi va bu jurnalga yoziladi.',
    ],
    applyTitle: 'Ariza yuborish',
    applyPlaceholder: 'Tajribangiz va bu vazifa nima uchun qiziqligi haqida qisqacha yozing (2000 belgigacha)...',
    applySubmit: 'Ariza yuborish',
    applyLoginPrompt: 'Ariza yuborish uchun akkauntga kiring.',
    applySuccess: 'Ariza yuborildi',
    alreadyApplied: 'Siz bu vakansiyaga allaqachon ariza yuborgansiz.',
    goToDeals: 'Bitimlarga o‘tish',
    reportBtn: 'Shikoyat qilish',
    reportSent: 'Shikoyat moderatsiya navbatiga yuborildi.',
    notFoundTitle: 'Vakansiya topilmadi',
    notFoundDesc: 'Ehtimol, u arxivga olingan yoki havola eskirgan.',
    backToJobs: '← Barcha vakansiyalar',
  },
  jobsShowcase: {
    subtitle: 'Haqiqiy takliflar. Oldindan to‘lovlarsiz. Muloqot platforma ichida.', // needs_review
    countLabel: (n: number) => `Topildi: ${n}`, // needs_review
    searchShortcutHint: '/',
    emptyShowcaseTitle: 'Vakansiyalar tez orada paydo bo‘ladi', // needs_review
    emptyShowcaseBody:
      'Har bir taklifni e’lon qilishdan oldin tekshiramiz. Hozircha botda so‘rov qoldirish, taklifni skanerda tekshirish yoki hammasi qanday ishlashini ko‘rish mumkin.', // needs_review
    networkError: 'Vakansiyalarni yuklab bo‘lmadi. Ulanishni tekshiring.', // needs_review
    devPreviewBanner: 'Ko‘rib chiqish rejimi (DEV ?preview=1): namuna kartochkalar.', // needs_review
    badgeNew: 'Yangi', // needs_review
    badgeExpiringSoon: 'Muddati tugayapti', // needs_review
    sortLabel: 'Saralash', // needs_review
    sortNewest: 'Yangilari', // needs_review
    sortExpiring: 'Muddati yaqin', // needs_review
    savedOnly: 'Faqat saqlanganlar', // needs_review
    saveVacancy: 'Vakansiyani saqlash', // needs_review
    unsaveVacancy: 'Saqlanganlardan olish', // needs_review
    shareBtn: 'Ulashish', // needs_review
    linkCopied: 'Havola nusxalandi', // needs_review
    similarTitle: 'O‘xshash vakansiyalar', // needs_review
    breadcrumbHome: 'Bosh sahifa', // needs_review
    archivedTitle: 'Vakansiya arxivda', // needs_review
    archivedDesc: 'Bu taklif bo‘yicha arizalar qabul qilinmayapti. Dolzarb vakansiyalarni katalogda ko‘ring.', // needs_review
    expiredTitle: 'Vakansiya muddati tugagan', // needs_review
    expiredDesc: 'Bu taklif bo‘yicha qabul yakunlangan. Dolzarb vazifalarni katalogda ko‘ring.', // needs_review
    ageRestrictedTitle: 'Joriy bosqichda mavjud emas', // needs_review
    ageRestrictedDesc: 'Hozir platformada faqat 18+ takliflar ochiq. O‘smirlar funksiyalari bosqichma-bosqich yoqiladi.', // needs_review
    emptySaved: 'Siz hali birorta ham vakansiya saqlamagansiz.', // needs_review
    sidebar: {
      safeTitle: 'Qanday xavfsiz ariza berish', // needs_review
      safeRules: [
        'Barcha yozishmalarni faqat platforma ichida olib boring.', // needs_review
        'Oldindan to‘lov, garov va pul o‘tkazmalariga rozi bo‘lmang.', // needs_review
        'Parollar, SMS kodlari va hujjat suratlarini yubormang.', // needs_review
      ],
      scannerTitle: 'Taklifni tekshir', // needs_review
      scannerDesc: 'Vazifa yoki yozishma matnini kiriting — skaner xavfli belgilarni ko‘rsatadi.', // needs_review
      scannerBtn: 'Skanerni ochish', // needs_review
      botTitle: 'Mosini topmadingizmi?', // needs_review
      botDesc: 'JobFinder Telegram-botida so‘rov qoldiring yoki yangi topshiriqlarni kuzating.', // needs_review
      botBtn: 'Botni ochish', // needs_review
    },
    actions: {
      botCardTitle: 'Telegram-bot', // needs_review
      botCardDesc: 'So‘rov qoldiring yoki yangiliklarni kuzating.', // needs_review
      scannerCardTitle: 'Taklifni tekshirish', // needs_review
      scannerCardDesc: 'Shubhali matnni tezkor tahlil qilish.', // needs_review
      roadmapCardTitle: 'Qanday ishlaydi', // needs_review
      roadmapCardDesc: 'Profildan portfoliogacha besh qadam.', // needs_review
    },
  },
  login: {
    title: 'Kirish',
    subtitle: 'Vakansiyalarga ariza yuborish va bitimlarni platforma ichida yuritish uchun kiring.',
    tabPassword: 'Email va parol',
    tabMagic: 'Pochtaga havola',
    modeSignIn: 'Kirish',
    modeSignUp: 'Ro‘yxatdan o‘tish',
    nameLabel: 'Ism (profil uchun)',
    namePlaceholder: 'Sizga qanday murojaat qilaylik',
    emailLabel: 'Email',
    passwordLabel: 'Parol',
    submitSignIn: 'Kirish',
    submitSignUp: 'Akkaunt yaratish',
    submitMagic: 'Kirish havolasini yuborish',
    magicSent: 'Kirish havolasi ko‘rsatilgan pochtaga yuborildi. Kiruvchi va «Spam» papkasini tekshiring.',
    signUpConfirm: 'Akkaunt yaratildi. Kirish uchun xatdagi havola orqali emailni tasdiqlang.',
    signedInTitle: 'Siz akkauntga kirgansiz',
    roleLabel: 'Rol',
    sessionExpired: 'Faolsizlik sababli (30 daqiqa) sessiya yakunlandi. Qayta kiring.',
  },
  deals: {
    title: 'Bitimlar va arizalar',
    subtitle: 'Muddatlarni kelishish va platforma ichidagi himoyalangan yozishma.',
    loginRequiredTitle: 'Kirish talab etiladi',
    loginRequiredDesc: 'Arizalar va bitimlaringizni ko‘rish uchun akkauntga kiring.',
    dealsSectionTitle: 'Bitimlarim',
    appsSectionTitle: 'Arizalarim',
    emptyDeals: 'Hozircha faol bitimlar yo‘q.',
    emptyApps: 'Siz hali ariza yubormagansiz.',
    openDeal: 'Bitimni ochish',
    startDeal: 'Bitim boshlash',
    backToDeals: '← Barcha bitimlar',
    notFound: 'Bitim topilmadi yoki unga kirish huquqingiz yo‘q.',
    statusLabel: 'Holat',
    actionInProgress: 'Ishni boshlash',
    actionDelivered: 'Topshirildi deb belgilash',
    actionClosed: 'Bitimni yopish',
    actionCancelled: 'Bitimni bekor qilish',
    confirmStatusChange: 'Bitim holatini o‘zgartirishni tasdiqlang. Bu amalni ikkala tomon ko‘radi.',
    deadlineTitle: 'Dedlayn',
    deadlineProposedBy: 'Taklif qildi',
    deadlineYou: 'siz',
    deadlinePartner: 'ikkinchi tomon',
    deadlinePending: 'tasdiqlash kutilmoqda',
    deadlineConfirmed: 'tasdiqlangan',
    proposeDeadlineBtn: 'Boshqa muddat taklif qilish',
    confirmDeadlineBtn: 'Tasdiqlash',
    deadlineInputLabel: 'Yangi sana va vaqt (Toshkent)',
    deadlineSubmit: 'Taklifni yuborish',
    deadlineHistory: 'Muddat o‘zgarishlari tarixi',
    deadlineUpdated: 'Muddat yangilandi va ikkinchi tomon tasdig‘ini kutmoqda.',
    deadlineConfirmedMsg: 'Muddat tasdiqlandi.',
    chatTitle: 'Bitim yozishmasi',
    chatNotice:
      'Yozishma platformada saqlanadi, shikoyat bo‘lganda moderatorlar uni ko‘rishi mumkin va bu amal jurnalga yoziladi.',
    chatPlaceholder: 'Xabar yozing (Enter — yuborish, Shift+Enter — yangi qator)...',
    chatSend: 'Yuborish',
    chatEmpty: 'Hozircha xabarlar yo‘q.',
    chatLive: 'Real vaqtda yangilanish',
    chatPolling: 'Zaxira yangilanish har 10 soniyada',
    reportDealBtn: 'Bitim ustidan shikoyat',
    reportMsgBtn: 'Shikoyat qilish',
  },
  report: {
    title: 'Shikoyat qilish',
    reasonLabel: 'Sabab',
    detailsLabel: 'Tafsilotlar (ixtiyoriy, 500 belgigacha)',
    detailsPlaceholder: 'Vaziyatni qisqacha tasvirlang. Parol va shaxsiy ma’lumotlarni yozmang.',
    submit: 'Shikoyatni yuborish',
    success: 'Shikoyat saqlandi. Moderator uni ko‘rib chiqadi.',
    loginRequired: 'Shikoyat yuborish uchun akkauntga kirish kerak.',
  },
};

export function getPlatformDict(lang: Lang): PlatformDict {
  return lang === 'uz' ? uzPlatform : ruPlatform;
}
