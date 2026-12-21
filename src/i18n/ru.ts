export const ru = {
  langCode: 'ru',
  langLabel: 'RU',
  nav: {
    roadmap: 'Как работает',
    board: 'Доска запросов',
    jobs: 'Вакансии',
    scanner: 'Проверь предложение',
    safety: 'Безопасность',
    roles: 'Для кого',
    faq: 'FAQ',
    login: 'Войти',
    openTelegram: 'Открыть в Telegram',
    menuOpen: 'Открыть меню',
    menuClose: 'Закрыть меню',
    skipToContent: 'К содержимому',
  },
  controls: {
    liteMode: 'Лёгкий режим',
    liteModeShort: 'Лёгкий',
    themeDark: 'Тёмная тема',
    themeLight: 'Светлая тема',
    langSwitch: 'Язык: RU / UZ',
    reducedNotice: 'Режим без анимаций (prefers-reduced-motion)',
    autoLiteNotice: 'Включён лёгкий режим',
    restoreFull: 'Вернуть',
    dismiss: 'Скрыть',
  },
  hero: {
    betaNotice:
      'Сейчас — закрытая бета для 18+. Подростковые функции включаются по ступеням, по мере готовности.',
    h1: 'Работа для подростков',
    tagline: 'Найди работу. Начни карьеру.',
    subtitle:
      'Микрофриланс-платформа и Доска запросов в Telegram (бот + Mini App) для начинающих специалистов: первые учебные задания, портфолио и защита общения внутри платформы.',
    ctaPrimary: 'Открыть в Telegram',
    ctaSecondary: 'Как это работает',
    chips: [
      'Быстро — первый отклик за ≤ 3 касания',
      'Надёжно — общение только внутри платформы',
      'Перспективно — портфолио растёт с каждым заданием',
    ],
    lensLabel: 'FindyLens · Наведите или прокрутите вниз, чтобы нырнуть в Доску запросов',
    diveLabel: 'Прокрутите глубже — объектив раскрывает Доску запросов',
    exampleBadge: 'Пример',
    posterCard1: 'Telegram-баннер',
    posterCard2: 'Перевод RU → UZ',
    bannerAlt: 'JobFinder — витрина платформы и Доски запросов в Telegram',
  },
  roadmap: {
    title: 'Карта заработка',
    lead: 'Пять понятных шагов от первого профиля до реального портфолио без давления и гонки.',
    stepsCountLabel: 'шагов маршрута',
    stepLabel: 'Шаг',
    ofLabel: 'из',
    disclaimer:
      'На ступени обучения — опыт, сертификаты и портфолио; оплата подключается позже и только после проверки условий.',
    steps: [
      {
        title: 'Профиль',
        desc: 'Короткая визитка с интересами и часовым поясом. Без лишних персональных данных.',
      },
      {
        title: 'Навык',
        desc: 'Выбираешь направление: дизайн, переводы, вёрстка, Python или тексты.',
      },
      {
        title: 'Квест-практика',
        desc: 'Тренировочные задания из 7-дневного маршрута, чтобы набить руку без риска.',
      },
      {
        title: 'Первое задание',
        desc: 'Отклик на Доске запросов за ≤ 3 касания с понятным ТЗ и проверкой правил.',
      },
      {
        title: 'Отзыв и портфолио',
        desc: 'Готовый кейс и обратная связь от заказчика или наставника сохраняются в профиле.',
      },
    ],
  },
  checklist: {
    title: 'Первый результат за 7 дней',
    subtitle: 'Можно идти в своём темпе',
    progressLabel: 'Выполнено квестов',
    doneMessage: 'Все 7 квестов отмечены! Спокойный старт готов — можно переходить к Доске запросов.',
    questsCountLabel: 'базовых квестов',
    quests: [
      { day: 'День 1', title: 'Оформить короткий профиль без личных контактов' },
      { day: 'День 2', title: 'Выбрать одно основное направление на старт' },
      { day: 'День 3', title: 'Пройти мини-тест по правилам общения на платформе' },
      { day: 'День 4', title: 'Собрать 1 тренировочную работу в портфолио' },
      { day: 'День 5', title: 'Проверить 3 тестовых предложения через Offer Scanner' },
      { day: 'День 6', title: 'Составить вежливый шаблон первого отклика (до 4 строк)' },
      { day: 'День 7', title: 'Выбрать 1 учебное задание на Доске запросов' },
    ],
  },
  board: {
    title: 'Доска запросов',
    subtitle: 'Интерактивное демо. Попробуй поиск (включая транслит «dizayn» → «дизайн») или создай свой запрос.',
    demoBadge: 'Пример',
    searchPlaceholder: 'Поиск по задачам (например, dizayn, перевод, python)...',
    createButton: '+ Запрос',
    emptyText: 'По этому запросу демо-карточек пока нет. Попробуй сбросить фильтр.',
    resetFilters: 'Сбросить фильтры',
    respondBtn: 'Откликнуться (≤ 3 касания)',
    respondedToast: 'Демо-отклик отправлен внутри платформы',
    boardCaption: 'Превью интерфейса Доски запросов в Telegram Mini App',
    categories: {
      all: 'Все',
      design: 'Дизайн',
      translate: 'Переводы',
      code: 'Код и вёрстка',
      review: 'Разбор и идеи',
    },
    initialCards: [
      {
        id: 'demo-1',
        category: 'design',
        title: 'Баннер для Telegram-канала кофейни',
        summary: 'Нужны 2 обложки 16:9 в спокойных тонах и короткая подводка к посту открытия.',
        meta: 'Опыт · 1–2 дня · Чат внутри бота',
        tags: ['дизайн', 'обложка', 'баннер'],
      },
      {
        id: 'demo-2',
        category: 'translate',
        title: 'Перевод меню RU → UZ',
        summary: '40 позиций кофейного меню на узбекскую латиницу с проверкой терминов.',
        meta: 'Перевод · 2 часа · Без предоплат',
        tags: ['перевод', 'uz', 'меню'],
      },
      {
        id: 'demo-3',
        category: 'review',
        title: 'Помощь с портфолио',
        summary: 'Структурировать 3 учебных проекта в понятную карточку для первых откликов.',
        meta: 'Наставничество · 1 день · Портфолио',
        tags: ['портфолио', 'оформление', 'старт'],
      },
      {
        id: 'demo-4',
        category: 'code',
        title: 'Напарник по учебному проекту на Python',
        summary: 'Собрать парсер школьного расписания и покрыть базовыми тестами.',
        meta: 'Python · 3 дня · Командная практика',
        tags: ['python', 'код', 'учёба'],
      },
      {
        id: 'demo-5',
        category: 'code',
        title: 'Обратная связь по вёрстке',
        summary: 'Проверить адаптив на ширине 360px, контраст текста и переходы с клавиатуры.',
        meta: 'Вёрстка · 1 день · Чек-лист',
        tags: ['вёрстка', 'html', 'css'],
      },
      {
        id: 'demo-6',
        category: 'review',
        title: 'Проверка идеи бота для школьного клуба',
        summary: 'Оценить сценарий записи на кружки и подсказать, что упростить на старте.',
        meta: 'Продукт · 1 день · Обсуждение',
        tags: ['бот', 'идея', 'клуб'],
      },
    ],
    wizard: {
      sheetTitle: 'Новый запрос на Доску (демо)',
      stepLabel: 'Шаг',
      ofLabel: 'из',
      steps: ['Категория', 'Задача', 'Условия', 'Проверка'],
      catPrompt: 'Выбери направление запроса',
      titleLabel: 'Короткий заголовок',
      titlePlaceholder: 'Например: Оформить презентацию на 6 слайдов',
      descLabel: 'Что нужно сделать',
      descPlaceholder: 'Опиши результат, формат и срок. Не указывай личные контакты, пароли и предоплату.',
      formatLabel: 'Формат и ориентир',
      formatOptions: [
        'Учебная практика (для портфолио)',
        'Тестовый разбор (1–2 дня)',
        'Командный микропроект',
      ],
      previewLabel: 'Предпросмотр и автоматическая проверка безопасности',
      nextBtn: 'Далее',
      backBtn: 'Назад',
      publishBtn: 'Опубликовать на доске',
      closeBtn: 'Закрыть',
      blockedTitle: 'Запрос не опубликован — сработала предпроверка',
      safePass: 'Явных нарушений правил не найдено. Карточка будет помечена как «Демо».',
      validationRequired: 'Заполни заголовок (от 5 символов) и описание (от 12 символов).',
    },
  },
  scanner: {
    title: 'Проверь предложение',
    subtitle: 'Вставь текст подозрительного задания или сообщения — локальный анализатор покажет риски простыми словами.',
    localNotice: 'Анализ работает локально в браузере по правилам: текст никуда не отправляется.',
    placeholder: 'Вставь сюда текст предложения для проверки...',
    analyzeBtn: 'Проверить текст',
    clearBtn: 'Очистить',
    presetsLabel: 'Примеры для быстрой проверки:',
    presets: {
      safe: {
        label: 'Безопасный пример',
        text: 'Нужна помощь с переводом 15 описаний товаров на узбекский (латиница). Общение в чате JobFinder, срок — до пятницы, по итогам оставим отзыв в портфолио.',
      },
      warn: {
        label: 'Тревожный пример',
        text: 'Срочно сегодня! Пиши мне в личку в WhatsApp, там скину детали. Оплата потом, главное сделать прямо сейчас без обсуждений на платформе.',
      },
      extreme: {
        label: 'Крайне тревожный',
        text: 'Нужен помощник на высокий заработок. Для старта установи AnyDesk для удалённого доступа, пришли код из смс и внеси небольшой залог предоплатой на карту.',
      },
    },
    scoreLabel: 'Индекс риска',
    lowRiskSummary: 'Явных тревожных признаков не найдено. Это не гарантия.',
    mediumRiskSummary: 'Есть признаки, требующие осторожности — не переходи во внешние чаты.',
    highRiskSummary: 'Высокий риск! Подобные условия запрещены правилами платформы.',
    emptyHint: 'Выбери один из примеров выше или вставь свой текст.',
  },
  safety: {
    title: 'Защита встроена в каждый шаг',
    subtitle: 'Тихие правила без сложных формулировок: что реально работает внутри платформы.',
    measures: [
      {
        title: 'Общение только внутри платформы',
        desc: 'Переписка, файлы и отклики остаются в защищённом контуре бота и Mini App.',
      },
      {
        title: 'Автопроверка запросов и модерация',
        desc: 'Фильтры перехватывают запрещённые запросы до публикации на Доске.',
      },
      {
        title: 'Обнаружение контактов вне платформы',
        desc: 'Система подсвечивает попытки увести диалог в сторонние мессенджеры.',
      },
      {
        title: 'Кнопка «Мне некомфортно» в чатах',
        desc: 'Мгновенная остановка диалога и передача жалобы модератору в один тап.',
      },
      {
        title: 'Проверка заказчиков по уровням доверия',
        desc: 'Новые заказчики проходят базовую верификацию и ограничены по типам задач.',
      },
      {
        title: 'Режим «Учёба прежде всего»',
        desc: 'Тихие часы без уведомлений и мягкий лимит нагрузки, чтобы не мешать школе.',
      },
      {
        title: 'Родительская панель только для чтения',
        desc: 'Опекун видит статус участия и правила, не вмешиваясь в личную переписку.',
      },
      {
        title: 'Запрет удалённого доступа и работы «вперёд денег»',
        desc: 'Любые просьбы о залоге, паролях, кодах из СМС или AnyDesk блокируются.',
      },
    ],
    footerDisclaimer: 'Реализованы меры безопасности; соответствие требованиям подлежит юридической проверке.',
  },
  stages: {
    title: 'Ступени запуска L0–L3',
    subtitle: 'Мы открываем функциональность постепенно, чтобы не обещать лишнего до полной проверки процессов.',
    currentBadge: 'Текущая ступень',
    items: [
      {
        id: 'L0',
        title: 'L0 · Закрытая бета 18+',
        desc: 'Сейчас: тестируем Доску запросов, механику откликов и антифрод-фильтры со взрослыми участниками.',
      },
      {
        id: 'L1',
        title: 'L1 · Подростки, обучение без денег',
        desc: 'Учебные квесты, наставнические разборы, сертификаты и сборка первого портфолио без денежных расчётов.',
      },
      {
        id: 'L2',
        title: 'L2 · Оплачиваемые задания',
        desc: 'Подключается только после юридической проверки, согласия опекуна и интеграции платёжного провайдера.',
      },
      {
        id: 'L3',
        title: 'L3 · Расширение',
        desc: 'Масштабирование направлений, партнёрские стажировки и локальные программы в регионах.',
      },
    ],
  },
  roles: {
    title: 'Для кого создан JobFinder',
    subtitle: 'Выбери свою роль — посмотри, как устроен процесс именно для тебя.',
    tabs: {
      executor: 'Исполнитель',
      client: 'Заказчик',
      mentor: 'IT-специалист',
      parent: 'Родитель',
    },
    content: {
      executor: {
        headline: 'Спокойный старт без резюме на три страницы',
        points: [
          'Первые 7 квестов помогают собрать портфолио ещё до первого отклика.',
          'Чёткое ТЗ и встроенный Offer Scanner защищают от сомнительных просьб.',
          'Отклик на Доске запросов занимает не больше 3 касаний.',
        ],
      },
      client: {
        headline: 'Понятные микрозадачи и предсказуемый формат',
        points: [
          'Мастер из 4 шагов помогает сформулировать задачу так, чтобы её понял начинающий.',
          'Уровень доверия растёт по мере успешных и корректных завершений.',
          'Общение и передача файлов — в одном окне Mini App без хаоса.',
        ],
      },
      mentor: {
        headline: 'Передай опыт и помоги с первыми шагами в индустрии',
        points: [
          'Ревью вёрстки, Python-скриптов, дизайна и идей школьных проектов.',
          'Короткий формат обратной связи по чек-листу без долгих созвонов.',
          'Честные разборы, которые сразу превращаются в кейс для новичка.',
        ],
      },
      parent: {
        headline: 'Прозрачность без тотального контроля',
        points: [
          'Режим «Учёба прежде всего» бережёт сон и расписание занятий.',
          'Все денежные операции отключены на этапе L0–L1; L2 возможен только с согласием опекуна.',
          'Панель только для чтения показывает активность без раскрытия личных черновиков.',
        ],
        mockupTitle: 'Мини-макет родительской панели (только чтение)',
        mockupRows: [
          { label: 'Статус аккаунта', value: 'Ступень L1 · Учебная практика' },
          { label: 'Тихие часы (Учёба прежде всего)', value: '21:30 – 08:00 · Включены' },
          { label: 'Денежные расчёты', value: 'Отключены (только портфолио)' },
          { label: 'Внешние ссылки в чатах', value: 'Автоблокировка активна' },
        ],
      },
    },
  },
  academy: {
    title: 'Academy и «Справедливая цена»',
    subtitle: 'Короткие разборы и калькулятор ориентира бюджета для будущих этапов.',
    materials: [
      {
        tag: 'Памятка · 4 мин',
        title: 'Как написать отклик, на который ответят',
        desc: 'Три строки: что ты понял из задачи, похожий учебный пример и когда покажешь черновик.',
      },
      {
        tag: 'Безопасность · 3 мин',
        title: '5 красных флагов в фриланс-заданиях',
        desc: 'Почему «залог за материалы», перевод диалога в личку и удалённый доступ всегда означают стоп.',
      },
      {
        tag: 'Портфолио · 5 мин',
        title: 'Как оформить школьный проект как кейс',
        desc: 'Задача → что сделал руками → скриншот результата → чему научился за время работы.',
      },
    ],
    calc: {
      title: 'Калькулятор диапазона цены',
      disclaimer: 'Это ориентир, а не обещание. Оплата появляется только на ступени L2 после проверки условий.',
      categoryLabel: 'Направление',
      complexityLabel: 'Объём задачи',
      urgencyLabel: 'Срок',
      categories: {
        design: 'Дизайн / обложки',
        translate: 'Перевод RU ⇄ UZ',
        code: 'Вёрстка / Python',
        texts: 'Тексты и редактура',
      },
      complexities: {
        mini: 'Мини (1–2 часа)',
        standard: 'Базовая (1–2 дня)',
        project: 'Учебный проект (3–5 дней)',
      },
      urgencies: {
        calm: 'Спокойный срок',
        normal: 'Стандартный',
      },
      resultLabel: 'Ориентировочный диапазон (на ступени L2)',
      currency: 'у.е. (ориентир)',
      hoursLabel: 'Расчётное время',
      hoursUnit: 'ч',
    },
  },
  marquee: {
    title: 'Направления практики',
    subtitle: 'Выбери направление — покажем пример учебно-практического задания без денежных обещаний.',
    whatToDoLabel: 'Что делать',
    timeRangeLabel: 'Сколько времени (ориентир)',
    portfolioLabel: 'Что попадёт в портфолио',
    hintLabel: 'Нажми на направление или используй стрелки ← →',
    items: [
      {
        id: 'covers',
        icon: 'palette',
        title: 'Дизайн обложек',
        whatToDo: 'Собрать 2–3 варианта обложки для Telegram-поста или карточки учебного проекта по готовому тексту.',
        timeRange: '2–4 часа (пример)',
        portfolioItem: 'Серия обложек с разбором композиции и цветовых контрастов.',
      },
      {
        id: 'translate',
        icon: 'languages',
        title: 'Переводы RU ⇄ UZ',
        whatToDo: 'Перевести короткие описания и кнопки интерфейса на латиницу UZ с проверкой естественных формулировок.',
        timeRange: '1.5–3 часа (пример)',
        portfolioItem: 'Двуязычный словарь интерфейса и пример локализованной страницы.',
      },
      {
        id: 'html-css',
        icon: 'code',
        title: 'Вёрстка HTML/CSS',
        whatToDo: 'Сверстать адаптивную карточку или экран-визитку с проверкой на 390 px и 1440 px.',
        timeRange: '3–6 часов (пример)',
        portfolioItem: 'Адаптивный компонент с чистой семантикой и скриншотами в двух темах.',
      },
      {
        id: 'python',
        icon: 'terminal',
        title: 'Скрипты на Python',
        whatToDo: 'Написать небольшой скрипт для проверки формата таблиц или сортировки учебных файлов.',
        timeRange: '2–5 часов (пример)',
        portfolioItem: 'Мини-утилита с README и примером тестовых входных данных.',
      },
      {
        id: 'editing',
        icon: 'file-text',
        title: 'Редактура текстов',
        whatToDo: 'Сократить длинную инструкцию до понятных пунктов и поправить опечатки без искажения смысла.',
        timeRange: '1–2.5 часа (пример)',
        portfolioItem: 'Пример «до / после» с пояснением правки стиля и структуры.',
      },
      {
        id: 'bot-qa',
        icon: 'bot',
        title: 'Тестирование ботов',
        whatToDo: 'Пройти сценарий бота шаг за шагом и зафиксировать, где кнопки или тексты сбивают с толку.',
        timeRange: '1.5–3 часа (пример)',
        portfolioItem: 'Чек-лист найденных багов со скриншотами и шагами воспроизведения.',
      },
      {
        id: 'presentations',
        icon: 'presentation',
        title: 'Презентации',
        whatToDo: 'Превратить школьный доклад в 6–8 аккуратных слайдов со схемами и единой сеткой.',
        timeRange: '2–4 часа (пример)',
        portfolioItem: 'Набор слайдов PDF с читаемой типографикой и визуальными схемами.',
      },
      {
        id: 'portfolio',
        icon: 'briefcase',
        title: 'Сборка портфолио',
        whatToDo: 'Оформить выполненный учебный кейс в формате «задача → решение → итог» без лишней воды.',
        timeRange: '1.5–3 часа (пример)',
        portfolioItem: 'Готовая карточка-кейс в профиле для отклика на следующие задания.',
      },
      {
        id: 'code-review',
        icon: 'git-pull-request',
        title: 'Код-ревью для новичков',
        whatToDo: 'Проверить учебный проект сверстника по чек-листу читаемости, контраста и отступов.',
        timeRange: '1–2 часа (пример)',
        portfolioItem: 'Развёрнутый вежливый комментарий с конкретными улучшениями кода.',
      },
    ],
  },
  faq: {
    title: 'Частые вопросы',
    items: [
      {
        q: 'Можно ли уже сейчас зарабатывать деньги подросткам?',
        a: 'Нет. Сейчас идёт закрытая бета 18+ (ступень L0). На ступени L1 для подростков открывается обучение, квесты и портфолио без денег. Оплата возможна только на ступени L2 после юридической проверки и согласия опекуна.',
      },
      {
        q: 'Зачем нужен Offer Scanner на сайте?',
        a: 'Чтобы ты мог проверить любое подозрительное предложение ещё до отклика. Проверка работает полностью локально в браузере и учит замечать признаки обмана.',
      },
      {
        q: 'Почему общение разрешено только внутри платформы?',
        a: 'Когда диалог уходит в сторонние мессенджеры, система не может остановить мошенничество или помочь через кнопку «Мне некомфортно».',
      },
      {
        q: 'Нужно ли оставлять номер телефона или паспорт на сайте?',
        a: 'Нет. Сайт-витрина не собирает персональные данные подростков, возраст, школу или адрес. Вход в бету происходит через Telegram-бота.',
      },
    ],
  },
  footer: {
    ctaHeading: 'Найди работу. Начни карьеру.',
    ctaSubtitle: 'Сейчас — закрытая бета для 18+. Вход на платформу и доску запросов работает через официального Telegram-бота.',
    botSoonLabel: 'Скоро',
    qrTitle: 'QR-код на бота',
    qrCaption: 'Отсканируйте камерой телефона, чтобы открыть официального бота.',
    tagline: 'Найди работу. Начни карьеру.',
    betaNote:
      'Сейчас — закрытая бета для 18+. Подростковые функции включаются по ступеням, по мере готовности.',
    languagesLabel: 'Язык',
    brandTitle: 'Платформа',
    productTitle: 'Продукт',
    safetyTitle: 'Безопасность',
    contactTitle: 'Связь',
    sectionsTitle: 'Продукт',
    linksTitle: 'Безопасность и помощь',
    controlsTitle: 'Настройки',
    backToTop: 'Наверх',
    logoFallbackAlt: 'Логотип JobFinder',
    supportBotLabel: 'Поддержка в Telegram',
    supportEmailLabel: 'Почта',
    contactPending: 'Будет добавлено перед открытым запуском (сейчас вход через официального бота).',
    goToSupport: 'Страница поддержки',
    versionLabel: 'Версия',
    links: {
      rules: 'Правила платформы',
      safety: 'Безопасность',
      privacy: 'Политика конфиденциальности',
      support: 'Поддержка',
      forParents: 'Для родителей',
      reportOffer: 'Сообщить об опасном предложении',
    },
    copyright: 'JobFinder · Витрина платформы в Telegram',
  },
  pages: {
    backHome: '← На главную',
    legalBadge: 'Шаблон. Перед запуском должен быть проверен юристом',
    rules: {
      title: 'Правила платформы JobFinder',
      subtitle: 'Спокойные и понятные правила поведения для исполнителей и заказчиков.',
      sections: [
        {
          heading: '1. Возрастные ступени (L0–L3)',
          body: 'На текущем этапе L0 доступ открыт только в закрытой бете для участников 18+. Подростковый трек L1 (обучение и портфолио без денежных расчётов) и L2 (оплачиваемые задания с согласием опекуна) включаются последовательно.',
        },
        {
          heading: '2. Запрещённые действия',
          body: 'Запрещены: требование предоплаты или залога, запрос паролей и СМС-кодов, передача удалённого доступа к устройству, увод переписки за пределы платформы.',
        },
        {
          heading: '3. Модерация и кнопка «Мне некомфортно»',
          body: 'Любой участник может остановить диалог одним нажатием и отправить сигнал команде модерации без объяснения причин.',
        },
      ],
    },
    safety: {
      title: 'Центр безопасности JobFinder',
      subtitle: 'Как устроена защита участников и почему мы не даём пустых обещаний.',
      sections: [
        {
          heading: 'Контур общения',
          body: 'Все переписки и файлы проходят внутри Telegram Mini App и бота под правилами платформы. Попытки обмена внешними контактами помечаются автоматически.',
        },
        {
          heading: 'Режим «Учёба прежде всего»',
          body: 'Участники могут задать тихие часы и ограничить количество одновременных задач, чтобы практика не мешала учебному процессу.',
        },
        {
          heading: 'Статус соответствия',
          body: 'Реализованы меры безопасности; соответствие требованиям подлежит юридической проверке перед открытием этапов L1 и L2.',
        },
      ],
    },
    privacy: {
      title: 'Политика приватности (шаблон)',
      subtitle: 'Минимизация данных: этот сайт не собирает данные подростков и не использует рекламные пиксели.',
      sections: [
        {
          heading: 'Какие данные обрабатываются на сайте',
          body: 'На публичном сайте-витрине хранятся только локальные настройки интерфейса (язык, тема, режим движения, прогресс демо-чек-листа) в памяти браузера.',
        },
        {
          heading: 'Offer Scanner и демо-доска',
          body: 'Тексты, введённые в Offer Scanner или мастер демо-запроса, анализируются локально на вашем устройстве и никуда не передаются.',
        },
        {
          heading: 'Аналитика и трекеры',
          body: 'Рекламные пиксели и сторонние скрипты отслеживания не подключены.',
        },
        {
          heading: 'Переписка по сделкам (для юриста)',
          body: 'Переписка хранится на платформе, модераторы могут просмотреть её при жалобе, действие записывается в журнал. Срок хранения подлежит юридической проверке перед публичным запуском.',
        },
      ],
    },
    support: {
      metaTitle: 'Поддержка — JobFinder',
      metaDescription: 'Поможем разобраться с сервисом, аккаунтом или подозрительным предложением. Связь в Telegram, по почте и форма жалобы.',
      title: 'Поддержка',
      subtitle: 'Поможем разобраться с сервисом, аккаунтом или подозрительным предложением.',
      cards: {
        telegramTitle: 'Написать в Telegram',
        telegramDesc: 'Если нужен диалог по работе сервиса, доступу к бете или аккаунту.',
        telegramAction: 'Открыть @M1ZERExTG',
        emailTitle: 'Написать на почту',
        emailDesc: 'Для подробных обращений, скриншотов и вопросов от родителей.',
        emailAction: 'Написать письмо',
        reportTitle: 'Сообщить об опасном предложении',
        reportDesc: 'Если просят пароль, предоплату, доступ к устройству или уводят в другой чат.',
        reportAction: 'Перейти к форме',
      },
      reportTitle: 'Сообщить об опасном предложении',
      reportDesc: 'Если вам предложили «быстрый заработок» с предоплатой, передачей доступа к устройству или перепиской вне платформы — зафиксируйте обращение ниже или проверьте текст в Offer Scanner.',
      reportActionScanner: 'Открыть Offer Scanner',
      reportWarning: 'Не присылай пароли, коды из SMS, фото документов и данные карты.',
      reportTypeLabel: 'Тип проблемы',
      reportTypes: [
        'Просят пароль или код из SMS',
        'Просят предоплату или залог',
        'Уводят в другой мессенджер',
        'Давят или угрожают',
        'Другое',
      ],
      reportDescLabel: 'Описание ситуации',
      reportDescPlaceholder: 'Коротко опиши, что произошло и что показалось подозрительным...',
      reportContactLabel: 'Контакт для ответа (необязательно)',
      reportContactPlaceholder: '@username или email',
      reportSendTelegram: 'Отправить в Telegram',
      reportCopyBtn: 'Копировать текст',
      reportCopiedBtn: 'Скопировано',
      reportSendEmail: 'Отправить на почту',
      reportEmailSubject: 'Жалоба на подозрительное предложение — JobFinder',
      reportEmergency: 'Если тебе угрожает опасность прямо сейчас, обратись в местные экстренные службы.',
      faqTitle: 'Частые вопросы',
      faqItems: [
        {
          q: 'Как работает сервис JobFinder?',
          a: 'Микрофриланс-платформа и Доска запросов в Telegram (бот + Mini App) для начинающих специалистов: первые учебные задания, портфолио и защита общения внутри платформы.',
        },
        {
          q: 'Что значит «закрытая бета для 18+»?',
          a: 'Сейчас идёт закрытая бета 18+ (ступень L0). Подростковые функции включаются по ступеням, по мере готовности: L1 (обучение и портфолио без денег), L2 (оплачиваемые задания с согласием опекуна).',
        },
        {
          q: 'Как откликнуться на запрос?',
          a: 'Отклик на Доске запросов занимает ≤ 3 касания с понятным ТЗ и проверкой правил внутри платформы.',
        },
        {
          q: 'Что делает «Проверь предложение» и гарантирует ли он безопасность?',
          a: 'Проверка работает полностью локально в браузере и учит замечать признаки обмана (предоплата, пароли, увод в сторонний чат). Она помогает оценить риски, но не заменяет внимательность и не гарантирует безопасность на 100%.',
        },
        {
          q: 'Как сообщить об опасном предложении?',
          a: 'Заполни форму выше на этой странице и отправь текст в Telegram поддержки (@M1ZERExTG) или на почту, либо останови диалог внутри платформы кнопкой «Мне некомфортно».',
        },
        {
          q: 'Для родителей: как подключаются подростковые функции?',
          a: 'Подростковые функции включаются по ступеням: на этапе L0–L1 денежные операции отключены, работает режим «Учёба прежде всего» и панель только для чтения. Этап L2 возможен только после юридической проверки и с согласия опекуна.',
        },
        {
          q: 'Почему оплата подключается позже?',
          a: 'На ступени обучения — опыт, сертификаты и портфолио; оплата подключается позже и только после проверки условий и юридической готовности.',
        },
      ],
      bottomTitle: 'Документы платформы',
      docPreparing: 'Документ в подготовке',
      waitlistTitle: 'Демо-форма интереса (без бэкенда)',
      waitlistNotice: 'Это демонстрационная форма без отправки на сервер. Мы не запрашиваем возраст, школу или домашний адрес.',
      waitlistRoleLabel: 'Кто вы',
      waitlistContactLabel: 'Telegram-ник (по желанию для демо)',
      waitlistSubmit: 'Проверить демо-заявку',
      waitlistSuccess: 'Демо-сообщение сформировано локально. Для реального входа используй Telegram-бота.',
      telegramBlockTitle: 'Вход в закрытую бету',
      telegramBlockDesc: 'Все актуальные вопросы и доступ к тесту L0 — внутри официального бота.',
    },
    notFound: {
      metaTitle: 'Страница не найдена — JobFinder',
      metaDescription: 'Запрошенная страница не найдена. Вернитесь на главную или откройте страницу поддержки JobFinder.',
      code: '404',
      title: 'Страница не найдена',
      subtitle: 'Возможно, ссылка устарела или в адресе опечатка.',
      backHome: 'На главную',
      goSupport: 'Страница поддержки',
    },
  },
} as const;

export type TranslationDict = {
  langCode: string;
  langLabel: string;
  nav: {
    roadmap: string;
    board: string;
    jobs: string;
    scanner: string;
    safety: string;
    roles: string;
    faq: string;
    login: string;
    openTelegram: string;
    menuOpen: string;
    menuClose: string;
    skipToContent: string;
  };
  controls: {
    liteMode: string;
    liteModeShort: string;
    themeDark: string;
    themeLight: string;
    langSwitch: string;
    reducedNotice: string;
    autoLiteNotice: string;
    restoreFull: string;
    dismiss: string;
  };
  hero: {
    betaNotice: string;
    h1: string;
    tagline: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
    chips: readonly string[];
    lensLabel: string;
    diveLabel: string;
    exampleBadge: string;
    posterCard1: string;
    posterCard2: string;
    bannerAlt: string;
  };
  roadmap: {
    title: string;
    lead: string;
    stepsCountLabel: string;
    stepLabel: string;
    ofLabel: string;
    disclaimer: string;
    steps: readonly { title: string; desc: string }[];
  };
  checklist: {
    title: string;
    subtitle: string;
    progressLabel: string;
    doneMessage: string;
    questsCountLabel: string;
    quests: readonly { day: string; title: string }[];
  };
  board: {
    title: string;
    subtitle: string;
    demoBadge: string;
    searchPlaceholder: string;
    createButton: string;
    emptyText: string;
    resetFilters: string;
    respondBtn: string;
    respondedToast: string;
    boardCaption: string;
    categories: {
      all: string;
      design: string;
      translate: string;
      code: string;
      review: string;
    };
    initialCards: readonly {
      id: string;
      category: 'design' | 'translate' | 'code' | 'review';
      title: string;
      summary: string;
      meta: string;
      tags: readonly string[];
    }[];
    wizard: {
      sheetTitle: string;
      stepLabel: string;
      ofLabel: string;
      steps: readonly string[];
      catPrompt: string;
      titleLabel: string;
      titlePlaceholder: string;
      descLabel: string;
      descPlaceholder: string;
      formatLabel: string;
      formatOptions: readonly string[];
      previewLabel: string;
      nextBtn: string;
      backBtn: string;
      publishBtn: string;
      closeBtn: string;
      blockedTitle: string;
      safePass: string;
      validationRequired: string;
    };
  };
  scanner: {
    title: string;
    subtitle: string;
    localNotice: string;
    placeholder: string;
    analyzeBtn: string;
    clearBtn: string;
    presetsLabel: string;
    presets: {
      safe: { label: string; text: string };
      warn: { label: string; text: string };
      extreme: { label: string; text: string };
    };
    scoreLabel: string;
    lowRiskSummary: string;
    mediumRiskSummary: string;
    highRiskSummary: string;
    emptyHint: string;
  };
  safety: {
    title: string;
    subtitle: string;
    measures: readonly { title: string; desc: string }[];
    footerDisclaimer: string;
  };
  stages: {
    title: string;
    subtitle: string;
    currentBadge: string;
    items: readonly { id: 'L0' | 'L1' | 'L2' | 'L3'; title: string; desc: string }[];
  };
  roles: {
    title: string;
    subtitle: string;
    tabs: {
      executor: string;
      client: string;
      mentor: string;
      parent: string;
    };
    content: {
      executor: { headline: string; points: readonly string[] };
      client: { headline: string; points: readonly string[] };
      mentor: { headline: string; points: readonly string[] };
      parent: {
        headline: string;
        points: readonly string[];
        mockupTitle: string;
        mockupRows: readonly { label: string; value: string }[];
      };
    };
  };
  academy: {
    title: string;
    subtitle: string;
    materials: readonly { tag: string; title: string; desc: string }[];
    calc: {
      title: string;
      disclaimer: string;
      categoryLabel: string;
      complexityLabel: string;
      urgencyLabel: string;
      categories: {
        design: string;
        translate: string;
        code: string;
        texts: string;
      };
      complexities: {
        mini: string;
        standard: string;
        project: string;
      };
      urgencies: {
        calm: string;
        normal: string;
      };
      resultLabel: string;
      currency: string;
      hoursLabel: string;
      hoursUnit: string;
    };
  };
  marquee: {
    title: string;
    subtitle: string;
    whatToDoLabel: string;
    timeRangeLabel: string;
    portfolioLabel: string;
    hintLabel: string;
    items: readonly {
      id: string;
      icon: 'palette' | 'languages' | 'code' | 'terminal' | 'file-text' | 'bot' | 'presentation' | 'briefcase' | 'git-pull-request';
      title: string;
      whatToDo: string;
      timeRange: string;
      portfolioItem: string;
    }[];
  };
  faq: {
    title: string;
    items: readonly { q: string; a: string }[];
  };
  footer: {
    ctaHeading: string;
    ctaSubtitle: string;
    botSoonLabel: string;
    qrTitle: string;
    qrCaption: string;
    tagline: string;
    betaNote: string;
    languagesLabel: string;
    brandTitle: string;
    productTitle: string;
    safetyTitle: string;
    contactTitle: string;
    sectionsTitle: string;
    linksTitle: string;
    controlsTitle: string;
    backToTop: string;
    logoFallbackAlt: string;
    supportBotLabel: string;
    supportEmailLabel: string;
    contactPending: string;
    goToSupport: string;
    versionLabel: string;
    links: {
      rules: string;
      safety: string;
      privacy: string;
      support: string;
      forParents: string;
      reportOffer: string;
    };
    copyright: string;
  };
  pages: {
    backHome: string;
    legalBadge: string;
    rules: { title: string; subtitle: string; sections: readonly { heading: string; body: string }[] };
    safety: { title: string; subtitle: string; sections: readonly { heading: string; body: string }[] };
    privacy: { title: string; subtitle: string; sections: readonly { heading: string; body: string }[] };
    support: {
      metaTitle: string;
      metaDescription: string;
      title: string;
      subtitle: string;
      cards: {
        telegramTitle: string;
        telegramDesc: string;
        telegramAction: string;
        emailTitle: string;
        emailDesc: string;
        emailAction: string;
        reportTitle: string;
        reportDesc: string;
        reportAction: string;
      };
      reportTitle: string;
      reportDesc: string;
      reportActionScanner: string;
      reportWarning: string;
      reportTypeLabel: string;
      reportTypes: readonly string[];
      reportDescLabel: string;
      reportDescPlaceholder: string;
      reportContactLabel: string;
      reportContactPlaceholder: string;
      reportSendTelegram: string;
      reportCopyBtn: string;
      reportCopiedBtn: string;
      reportSendEmail: string;
      reportEmailSubject: string;
      reportEmergency: string;
      faqTitle: string;
      faqItems: readonly { q: string; a: string }[];
      bottomTitle: string;
      docPreparing: string;
      waitlistTitle: string;
      waitlistNotice: string;
      waitlistRoleLabel: string;
      waitlistContactLabel: string;
      waitlistSubmit: string;
      waitlistSuccess: string;
      telegramBlockTitle: string;
      telegramBlockDesc: string;
    };
    notFound: {
      metaTitle: string;
      metaDescription: string;
      code: string;
      title: string;
      subtitle: string;
      backHome: string;
      goSupport: string;
    };
  };
};
