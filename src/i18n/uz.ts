import type { TranslationDict } from './ru';

export const uz: TranslationDict = {
  langCode: 'uz',
  langLabel: 'UZ',
  nav: {
    roadmap: 'Qanday ishlaydi', // needs_review
    board: 'So‘rovlar doskasi', // needs_review
    jobs: 'Vakansiyalar',
    scanner: 'Taklifni tekshir', // needs_review
    safety: 'Xavfsizlik', // needs_review
    roles: 'Kimlar uchun', // needs_review
    faq: 'FAQ',
    login: 'Kirish', // needs_review
    openTelegram: 'Telegramda ochish', // needs_review
    menuOpen: 'Menyuni ochish', // needs_review
    menuClose: 'Menyuni yopish', // needs_review
    skipToContent: 'Asosiy qismga', // needs_review
  },
  controls: {
    liteMode: 'Yengil rejim', // needs_review
    liteModeShort: 'Yengil', // needs_review
    themeDark: 'Tungi mavzu', // needs_review
    themeLight: 'Yorug‘ mavzu', // needs_review
    langSwitch: 'Til: RU / UZ', // needs_review
    reducedNotice: 'Animatsiyasiz rejim (prefers-reduced-motion)', // needs_review
    autoLiteNotice: 'Yengil rejim yoqildi', // needs_review
    restoreFull: 'Qaytarish', // needs_review
    dismiss: 'Yopish', // needs_review
  },
  hero: {
    betaNotice: 'Hozir — 18+ uchun yopiq beta. O‘smirlar funksiyalari bosqichma-bosqich yoqiladi.', // needs_review
    h1: 'O‘smirlar uchun ish',
    tagline: 'Ish top. Karyerangni boshla.',
    subtitle:
      'Boshlovchi mutaxassislar uchun Telegramdagi mikrofrilans platforma va So‘rovlar doskasi (bot + Mini App): ilk o‘quv topshiriqlari, portfolio va platforma ichidagi himoyalangan muloqot.', // needs_review
    ctaPrimary: 'Telegramda ochish', // needs_review
    ctaSecondary: 'Qanday ishlaydi', // needs_review
    chips: [
      'Tez — 3 ta bosishda birinchi javob', // needs_review
      'Ishonchli — muloqot faqat platforma ichida', // needs_review
      'Istiqbolli — portfolio har bir topshiriq bilan o‘sadi', // needs_review
    ],
    lensLabel: 'FindyLens · Kursorni olib boring yoki pastga aylantiring', // needs_review
    diveLabel: 'Pastga aylantiring — linza So‘rovlar doskasini ochadi', // needs_review
    exampleBadge: 'Namuna', // needs_review
    posterCard1: 'Telegram-banner', // needs_review
    posterCard2: 'RU → UZ tarjima', // needs_review
    bannerAlt: 'JobFinder — Telegramdagi platforma va So‘rovlar doskasi vitrinasi', // needs_review
  },
  roadmap: {
    title: 'Tajriba va daromad xaritasi', // needs_review
    lead: 'Birinchi profildan haqiqiy portfoliogacha bosimsiz 5 aniq qadam.', // needs_review
    stepsCountLabel: 'yo‘l qadami', // needs_review
    stepLabel: 'Qadam',
    ofLabel: 'dan',
    disclaimer:
      'O‘quv bosqichida — tajriba, sertifikatlar va portfolio; to‘lovlar keyinroq va faqat shartlar tekshirilgandan so‘ng ulanadi.', // needs_review
    steps: [
      {
        title: 'Profil', // needs_review
        desc: 'Qiziqishlar va vaqt mintaqasi ko‘rsatilgan qisqa tashrif qog‘ozi. Ortiqcha shaxsiy ma’lumotsiz.', // needs_review
      },
      {
        title: 'Ko‘nikma', // needs_review
        desc: 'Yo‘nalishni tanlang: dizayn, tarjima, verstka, Python yoki matnlar.', // needs_review
      },
      {
        title: 'Kvest-amaliyot', // needs_review
        desc: '7 kunlik marshrutdagi mashq topshiriqlari orqali xavfsiz tajriba to‘plang.', // needs_review
      },
      {
        title: 'Birinchi topshiriq', // needs_review
        desc: 'So‘rovlar doskasida ≤ 3 bosishda aniq vazifa va qoidalar tekshiruvi bilan javob bering.', // needs_review
      },
      {
        title: 'Sharh va portfolio', // needs_review
        desc: 'Tayyor ish va buyurtmachi yoki ustoz fikri profilingizda saqlanadi.', // needs_review
      },
    ],
  },
  checklist: {
    title: '7 kunda ilk natija', // needs_review
    subtitle: 'O‘z sur’atingizda yurish mumkin', // needs_review
    progressLabel: 'Bajarilgan kvestlar', // needs_review
    doneMessage: 'Barcha 7 kvest belgilandi! Sokin start tayyor — endi So‘rovlar doskasiga o‘tish mumkin.', // needs_review
    questsCountLabel: 'asosiy kvest', // needs_review
    quests: [
      { day: '1-kun', title: 'Shaxsiy kontaktlarsiz qisqa profil yaratish' }, // needs_review
      { day: '2-kun', title: 'Start uchun bitta asosiy yo‘nalishni tanlash' }, // needs_review
      { day: '3-kun', title: 'Platformadagi muloqot qoidalari bo‘yicha mini-testdan o‘tish' }, // needs_review
      { day: '4-kun', title: 'Portfolioga 1 ta mashq ishini joylashtirish' }, // needs_review
      { day: '5-kun', title: 'Offer Scanner orqali 3 ta namuna taklifni tekshirish' }, // needs_review
      { day: '6-kun', title: 'Ilk javob uchun muloyim shablon yozish (4 qatorgacha)' }, // needs_review
      { day: '7-kun', title: 'So‘rovlar doskasidan 1 ta o‘quv topshirig‘ini tanlash' }, // needs_review
    ],
  },
  board: {
    title: 'So‘rovlar doskasi', // needs_review
    subtitle: 'Interaktiv demo. Qidiruvni sinab ko‘ring («dizayn» so‘zi ruscha ham topadi) yoki o‘z so‘rovingizni yarating.', // needs_review
    demoBadge: 'Namuna', // needs_review
    searchPlaceholder: 'Vazifalar bo‘yicha qidiruv (masalan: dizayn, tarjima, python)...', // needs_review
    createButton: '+ So‘rov', // needs_review
    emptyText: 'Bu so‘rov bo‘yicha demo-kartochkalar topilmadi. Filtrni tozalab ko‘ring.', // needs_review
    resetFilters: 'Filtrlarni tozalash', // needs_review
    respondBtn: 'Javob berish (≤ 3 bosish)', // needs_review
    respondedToast: 'Demo-javob platforma ichida yuborildi', // needs_review
    boardCaption: 'Telegram Mini App ichidagi So‘rovlar doskasi ko‘rinishi', // needs_review
    categories: {
      all: 'Barchasi', // needs_review
      design: 'Dizayn', // needs_review
      translate: 'Tarjima', // needs_review
      code: 'Kod va verstka', // needs_review
      review: 'Tahlil va g‘oyalar', // needs_review
    },
    initialCards: [
      {
        id: 'demo-1',
        category: 'design',
        title: 'Qahvaxona Telegram-kanali uchun banner', // needs_review
        summary: 'Ochilish posti uchun sokin ranglarda 2 ta 16:9 muqova va qisqa matn kerak.', // needs_review
        meta: 'Tajriba · 1–2 kun · Bot ichida chat', // needs_review
        tags: ['dizayn', 'banner', 'muqova'], // needs_review
      },
      {
        id: 'demo-2',
        category: 'translate',
        title: 'Menyuni RU → UZ ga tarjima qilish', // needs_review
        summary: '40 ta ichimlik nomini o‘zbek lotin yozuviga atamalar tekshiruvi bilan o‘girish.', // needs_review
        meta: 'Tarjima · 2 soat · Oldindan to‘lovsiz', // needs_review
        tags: ['tarjima', 'uz', 'menyu'], // needs_review
      },
      {
        id: 'demo-3',
        category: 'review',
        title: 'Portfolio tuzishda yordam', // needs_review
        summary: '3 ta o‘quv loyihasini ilk javoblar uchun tushunarli kartochkaga jamlash.', // needs_review
        meta: 'Ustozlik · 1 kun · Portfolio', // needs_review
        tags: ['portfolio', 'rasmiylashtirish', 'start'], // needs_review
      },
      {
        id: 'demo-4',
        category: 'code',
        title: 'Python o‘quv loyihasiga sherik', // needs_review
        summary: 'Maktab dars jadvali parserini yig‘ish va oddiy testlar yozish.', // needs_review
        meta: 'Python · 3 kun · Jamoaviy amaliyot', // needs_review
        tags: ['python', 'kod', 'o‘qish'], // needs_review
      },
      {
        id: 'demo-5',
        category: 'code',
        title: 'Verstka bo‘yicha fikr-mulohaza', // needs_review
        summary: '360px kenglikda moslashuvni, matn kontrastini va klaviatura navigatsiyasini tekshirish.', // needs_review
        meta: 'Verstka · 1 kun · Tekshiruv', // needs_review
        tags: ['verstka', 'html', 'css'], // needs_review
      },
      {
        id: 'demo-6',
        category: 'review',
        title: 'Maktab klubi boti g‘oyasini tekshirish', // needs_review
        summary: 'To‘garaklarga yozilish ssenariysini baholash va startda nimani soddalashtirishni aytish.', // needs_review
        meta: 'Mahsulot · 1 kun · Muhokama', // needs_review
        tags: ['bot', 'g‘oya', 'klub'], // needs_review
      },
    ],
    wizard: {
      sheetTitle: 'Doskaga yangi so‘rov (demo)', // needs_review
      stepLabel: 'Qadam', // needs_review
      ofLabel: '/', // needs_review
      steps: ['Yo‘nalish', 'Vazifa', 'Shartlar', 'Tekshiruv'], // needs_review
      catPrompt: 'So‘rov yo‘nalishini tanlang', // needs_review
      titleLabel: 'Qisqa sarlavha', // needs_review
      titlePlaceholder: 'Masalan: 6 slaydli taqdimot dizayni', // needs_review
      descLabel: 'Nima qilish kerak', // needs_review
      descPlaceholder: 'Natija, format va muddatni yozing. Shaxsiy kontakt, parol yoki oldindan to‘lov so‘ramang.', // needs_review
      formatLabel: 'Format va mo‘ljal', // needs_review
      formatOptions: [
        'O‘quv amaliyoti (portfolio uchun)', // needs_review
        'Sinov tahlili (1–2 kun)', // needs_review
        'Jamoaviy mikroloyiha', // needs_review
      ],
      previewLabel: 'Oldindan ko‘rish va avtomatik xavfsizlik tekshiruvi', // needs_review
      nextBtn: 'Keyingi', // needs_review
      backBtn: 'Orqaga', // needs_review
      publishBtn: 'Doskaga joylash', // needs_review
      closeBtn: 'Yopish', // needs_review
      blockedTitle: 'So‘rov joylanmadi — oldindan tekshiruv to‘xtatdi', // needs_review
      safePass: 'Qoidalarga zid belgilar topilmadi. Kartochka «Namuna» belgisi bilan chiqadi.', // needs_review
      validationRequired: 'Sarlavha (kamida 5 belgi) va tavsif (kamida 12 belgi) kiriting.', // needs_review
    },
  },
  scanner: {
    title: 'Taklifni tekshir', // needs_review
    subtitle: 'Shubhali topshiriq yoki xabar matnini joylashtiring — lokal tahlilchi xavflarni oddiy tilda ko‘rsatadi.', // needs_review
    localNotice: 'Tahlil faqat brauzerda qoidalar asosida ishlaydi: matn hech qayerga yuborilmaydi.', // needs_review
    placeholder: 'Tekshirish uchun taklif matnini shu yerga qo‘ying...', // needs_review
    analyzeBtn: 'Matnni tekshirish', // needs_review
    clearBtn: 'Tozalash', // needs_review
    presetsLabel: 'Tez tekshirish uchun namunalar:', // needs_review
    presets: {
      safe: {
        label: 'Xavfsiz namuna', // needs_review
        text: '15 ta mahsulot tavsifini o‘zbek tiliga (lotin) tarjima qilish kerak. Muloqot JobFinder chatida, muddat — juma, yakunda portfolioga sharh qoldiramiz.', // needs_review
      },
      warn: {
        label: 'Xavotirli namuna', // needs_review
        text: 'Bugun shoshilinch! Menga WhatsApp shaxsiy chatiga yoz, tafsilotlarni o‘sha yerda tashlayman. Platformada muhokama qilmaymiz.', // needs_review
      },
      extreme: {
        label: 'Juda xavotirli', // needs_review
        text: 'Katta daromadli ishga yordamchi kerak. Boshlash uchun masofaviy kirish uchun AnyDesk o‘rnat, SMS kodni yubor va kartaga oldindan to‘lov (garov) tashla.', // needs_review
      },
    },
    scoreLabel: 'Xavf indeksi', // needs_review
    lowRiskSummary: 'Aniq xavotirli belgilar topilmadi. Bu kafolat emas.', // needs_review
    mediumRiskSummary: 'Ehtiyot bo‘lishni talab qiladigan belgilar bor — tashqi chatlarga o‘tmang.', // needs_review
    highRiskSummary: 'Yuqori xavf! Bunday shartlar platforma qoidalarida taqiqlangan.', // needs_review
    emptyHint: 'Yuqoridagi namunalardan birini tanlang yoki o‘z matningizni kiriting.', // needs_review
  },
  safety: {
    title: 'Himoya har bir qadamga singdirilgan', // needs_review
    subtitle: 'Murakkab iboralarsiz sokin qoidalar: platforma ichida nimalar real ishlaydi.', // needs_review
    measures: [
      {
        title: 'Muloqot faqat platforma ichida', // needs_review
        desc: 'Yozishmalar, fayllar va javoblar bot hamda Mini App himoyalangan muhitida qoladi.', // needs_review
      },
      {
        title: 'So‘rovlarni avtotekshirish va moderatsiya', // needs_review
        desc: 'Filtrlar taqiqlangan so‘rovlarni Doskaga chiqishidan oldin to‘xtatadi.', // needs_review
      },
      {
        title: 'Platformadan tashqari kontaktlarni aniqlash', // needs_review
        desc: 'Tizim muloqotni boshqa messenjerlarga olib chiqish urinishlarini ko‘rsatadi.', // needs_review
      },
      {
        title: 'Chatlarda «Menga noqulay» tugmasi', // needs_review
        desc: 'Bir bosishda suhbatni to‘xtatish va shikoyatni moderatorga yuborish.', // needs_review
      },
      {
        title: 'Buyurtmachilarni ishonch darajasi bo‘yicha tekshirish', // needs_review
        desc: 'Yangi buyurtmachilar bazaviy tekshiruvdan o‘tadi va vazifa turlari bo‘yicha cheklanadi.', // needs_review
      },
      {
        title: '«Avvalo o‘qish» rejimi', // needs_review
        desc: 'Maktab darslariga xalaqit bermaslik uchun sokin soatlar va yuklama limiti.', // needs_review
      },
      {
        title: 'Faqat o‘qish uchun ota-ona paneli', // needs_review
        desc: 'Vasiy shaxsiy yozishmalarga aralashmasdan ishtirok holati va qoidalarni ko‘radi.', // needs_review
      },
      {
        title: 'Masofaviy kirish va «oldindan pul» taqiqi', // needs_review
        desc: 'Garov, parol, SMS-kod yoki AnyDesk so‘rash holatlari bloklanadi.', // needs_review
      },
    ],
    footerDisclaimer: 'Xavfsizlik choralari joriy etilgan; talablarga muvofiqligi yuridik tekshiruvdan o‘tishi lozim.', // needs_review
  },
  stages: {
    title: 'Ishga tushirish bosqichlari L0–L3', // needs_review
    subtitle: 'Jarayonlar to‘liq tekshirilmaguncha ortiqcha va’da bermaslik uchun funksiyalarni bosqichma-bosqich ochamiz.', // needs_review
    currentBadge: 'Joriy bosqich', // needs_review
    items: [
      {
        id: 'L0',
        title: 'L0 · Yopiq beta 18+', // needs_review
        desc: 'Hozir: katta yoshli ishtirokchilar bilan So‘rovlar doskasi, javob mexanikasi va antifrod filtrlarini sinayapmiz.', // needs_review
      },
      {
        id: 'L1',
        title: 'L1 · O‘smirlar, pulsiz o‘qish', // needs_review
        desc: 'O‘quv kvestlari, ustoz tahlillari, sertifikatlar va pul hisob-kitobisiz ilk portfolioni yig‘ish.', // needs_review
      },
      {
        id: 'L2',
        title: 'L2 · Haq to‘lanadigan topshiriqlar', // needs_review
        desc: 'Faqat yuridik tekshiruv, vasiy roziligi va to‘lov provayderi ulangandan keyin yoqiladi.', // needs_review
      },
      {
        id: 'L3',
        title: 'L3 · Kengayish', // needs_review
        desc: 'Yo‘nalishlarni ko‘paytirish, hamkor amaliyotlar va hududiy dasturlar.', // needs_review
      },
    ],
  },
  roles: {
    title: 'JobFinder kimlar uchun', // needs_review
    subtitle: 'O‘z rolingizni tanlang — jarayon siz uchun qanday ishlashini ko‘ring.', // needs_review
    tabs: {
      executor: 'Ijrochi', // needs_review
      client: 'Buyurtmachi', // needs_review
      mentor: 'IT-mutaxassis', // needs_review
      parent: 'Ota-ona', // needs_review
    },
    content: {
      executor: {
        headline: 'Uch sahifali rezyumesiz sokin start', // needs_review
        points: [
          'Ilk 7 kvest birinchi javobdan oldinroq portfolio yig‘ishga yordam beradi.', // needs_review
          'Aniq vazifa va ichki Offer Scanner shubhali takliflardan himoya qiladi.', // needs_review
          'So‘rovlar doskasida javob berish 3 bosishdan oshmaydi.', // needs_review
        ],
      },
      client: {
        headline: 'Tushunarli mikrovazifalar va aniq format', // needs_review
        points: [
          '4 qadamli usta vazifani boshlovchi tushunadigan tarzda yozishga yordam beradi.', // needs_review
          'Ishonch darajasi muvaffaqiyatli va halol yakunlangan vazifalar bilan o‘sadi.', // needs_review
          'Muloqot va fayl almashish — tartibsizliksiz bitta Mini App oynasida.', // needs_review
        ],
      },
      mentor: {
        headline: 'Tajriba ulashing va sohadagi ilk qadamlarga yordam bering', // needs_review
        points: [
          'Verstka, Python skriptlar, dizayn va maktab loyihalari g‘oyalarini ko‘rib chiqish.', // needs_review
          'Uzoq qo‘ng‘iroqlarsiz chek-list bo‘yicha qisqa fikr-mulohaza formati.', // needs_review
          'Yangi boshlovchi uchun darhol keysga aylanadigan xolis tahlillar.', // needs_review
        ],
      },
      parent: {
        headline: 'To‘liq nazoratsiz shaffoflik', // needs_review
        points: [
          '«Avvalo o‘qish» rejimi uyqu va dars jadvalini asraydi.', // needs_review
          'L0–L1 bosqichlarida pul operatsiyalari o‘chirilgan; L2 faqat vasiy roziligi bilan.', // needs_review
          'Faqat o‘qish paneli shaxsiy qoralamalarni ochmasdan faollikni ko‘rsatadi.', // needs_review
        ],
        mockupTitle: 'Ota-ona paneli mini-maketi (faqat o‘qish)', // needs_review
        mockupRows: [
          { label: 'Akkaunt holati', value: 'L1 bosqich · O‘quv amaliyoti' }, // needs_review
          { label: 'Sokin soatlar (Avvalo o‘qish)', value: '21:30 – 08:00 · Yoqilgan' }, // needs_review
          { label: 'Pul hisob-kitoblari', value: 'O‘chirilgan (faqat portfolio)' }, // needs_review
          { label: 'Chatlardagi tashqi havolalar', value: 'Avtobloklash faol' }, // needs_review
        ],
      },
    },
  },
  academy: {
    title: 'Academy va «Adolatli narx»', // needs_review
    subtitle: 'Qisqa qo‘llanmalar va kelgusi bosqichlar uchun taxminiy byudjet kalkulyatori.', // needs_review
    materials: [
      {
        tag: 'Qo‘llanma · 4 daq', // needs_review
        title: 'Javob keladigan murojaatni qanday yozish kerak', // needs_review
        desc: 'Uch qator: vazifadan nimani tushunganingiz, o‘xshash o‘quv namuna va qoralama vaqti.', // needs_review
      },
      {
        tag: 'Xavfsizlik · 3 daq', // needs_review
        title: 'Frilans topshiriqlardagi 5 qizil bayroq', // needs_review
        desc: 'Nega «material uchun garov», shaxsiy chatga o‘tish va masofaviy kirish har doim to‘xtash belgisidir.', // needs_review
      },
      {
        tag: 'Portfolio · 5 daq', // needs_review
        title: 'Maktab loyihasini keys sifatida rasmiylashtirish', // needs_review
        desc: 'Vazifa → qo‘l bilan qilingan ish → natija skrinshoti → o‘rganilgan saboq.', // needs_review
      },
    ],
    calc: {
      title: 'Narx oralig‘i kalkulyatori', // needs_review
      disclaimer: 'Bu mo‘ljal, va’da emas. To‘lov faqat L2 bosqichida shartlar tekshirilgandan keyin paydo bo‘ladi.', // needs_review
      categoryLabel: 'Yo‘nalish', // needs_review
      complexityLabel: 'Vazifa hajmi', // needs_review
      urgencyLabel: 'Muddat', // needs_review
      categories: {
        design: 'Dizayn / muqovalar', // needs_review
        translate: 'Tarjima RU ⇄ UZ', // needs_review
        code: 'Verstka / Python', // needs_review
        texts: 'Matn va tahrir', // needs_review
      },
      complexities: {
        mini: 'Mini (1–2 soat)', // needs_review
        standard: 'Asosiy (1–2 kun)', // needs_review
        project: 'O‘quv loyihasi (3–5 kun)', // needs_review
      },
      urgencies: {
        calm: 'Sokin muddat', // needs_review
        normal: 'Standart', // needs_review
      },
      resultLabel: 'Taxminiy oraliq (L2 bosqichida)', // needs_review
      currency: 'sh.b. (mo‘ljal)', // needs_review
      hoursLabel: 'Hisobiy vaqt', // needs_review
      hoursUnit: 'soat', // needs_review
    },
  },
  marquee: {
    title: 'Amaliyot yo‘nalishlari',
    subtitle: 'Yo‘nalishni tanlang — pul va’dalarisiz o‘quv-amaliy vazifa namunasini ko‘rsatamiz.',
    whatToDoLabel: 'Nima qilish kerak',
    timeRangeLabel: 'Qancha vaqt (mo‘ljal)',
    portfolioLabel: 'Portfolioga nima kiradi',
    hintLabel: 'Yo‘nalishni bosing yoki ← → tugmalaridan foydalaning',
    items: [
      {
        id: 'covers',
        icon: 'palette',
        title: 'Muqova dizayni',
        whatToDo: 'Tayyor matn asosida Telegram posti yoki o‘quv loyiha kartasi uchun 2–3 ta muqova variantini yig‘ish.',
        timeRange: '2–4 soat (namuna)',
        portfolioItem: 'Kompozitsiya va rang kontrasti tahlili bilan muqovalar seriyasi.',
      },
      {
        id: 'translate',
        icon: 'languages',
        title: 'Tarjima RU ⇄ UZ',
        whatToDo: 'Qisqa tavsiflar va interfeys tugmalarini tabiiy iboralar bilan o‘zbek lotin yozuviga tarjima qilish.',
        timeRange: '1.5–3 soat (namuna)',
        portfolioItem: 'Ikki tilli interfeys lug‘ati va lokalizatsiya qilingan sahifa namunasi.',
      },
      {
        id: 'html-css',
        icon: 'code',
        title: 'HTML/CSS verstka',
        whatToDo: '390 px va 1440 px ekranlarda tekshiriladigan moslashuvchan karta yoki tashrif sahifasini yig‘ish.',
        timeRange: '3–6 soat (namuna)',
        portfolioItem: 'Toza semantikali va ikki mavzudagi skrinshotli moslashuvchan komponent.',
      },
      {
        id: 'python',
        icon: 'terminal',
        title: 'Python skriptlar',
        whatToDo: 'Jadval formatini tekshiradigan yoki o‘quv fayllarini tartibga soladigan kichik skript yozish.',
        timeRange: '2–5 soat (namuna)',
        portfolioItem: 'README va sinov ma’lumotlari namunasi bilan mini-utilita.',
      },
      {
        id: 'editing',
        icon: 'file-text',
        title: 'Matn tahriri',
        whatToDo: 'Uzun yo‘riqnomani tushunarli bandlarga qisqartirish va ma’noni buzmasdan imlo xatolarini tuzatish.',
        timeRange: '1–2.5 soat (namuna)',
        portfolioItem: 'Uslub va tuzilma tahriri izohi bilan «avval / keyin» namunasi.',
      },
      {
        id: 'bot-qa',
        icon: 'bot',
        title: 'Botlarni sinash',
        whatToDo: 'Bot ssenariysidan bosqichma-bosqich o‘tib, qayerda tugma yoki matn noaniq ekanini qayd etish.',
        timeRange: '1.5–3 soat (namuna)',
        portfolioItem: 'Skrinshotlar va takrorlash qadamlari bilan topilgan xatolar ro‘yxati.',
      },
      {
        id: 'presentations',
        icon: 'presentation',
        title: 'Taqdimotlar',
        whatToDo: 'Maktab ma’ruzasini chizmalar va yagona setka bilan 6–8 ta tartibli slaydga aylantirish.',
        timeRange: '2–4 soat (namuna)',
        portfolioItem: 'O‘qishga qulay tipografika va chizmalarga ega PDF slaydlar to‘plami.',
      },
      {
        id: 'portfolio',
        icon: 'briefcase',
        title: 'Portfolio yig‘ish',
        whatToDo: 'Bajarilgan o‘quv ishini «vazifa → yechim → natija» ko‘rinishida ortiqcha so‘zlarsiz rasmiylashtirish.',
        timeRange: '1.5–3 soat (namuna)',
        portfolioItem: 'Keyingi vazifalarga murojaat qilish uchun profildagi tayyor keys-karta.',
      },
      {
        id: 'code-review',
        icon: 'git-pull-request',
        title: 'Yangi boshlovchilar uchun kod-revyu',
        whatToDo: 'Tengdoshning o‘quv loyihasini kod o‘qilishi, kontrast va oraliqlar bo‘yicha tekshirish.',
        timeRange: '1–2 soat (namuna)',
        portfolioItem: 'Kodni yaxshilash bo‘yicha aniq tavsiyalar berilgan muloyim sharh.',
      },
    ],
  },
  faq: {
    title: 'Ko‘p beriladigan savollar',
    items: [
      {
        q: 'O‘smirlar hozirning o‘zida pul ishlay oladimi?',
        a: 'Yo‘q. Hozir 18+ uchun yopiq beta (L0 bosqichi) ketmoqda. L1 bosqichida o‘smirlar uchun pulsiz o‘qish, kvestlar va portfolio ochiladi. To‘lov faqat L2 bosqichida yuridik tekshiruv va vasiy roziligi bilan mumkin.',
      },
      {
        q: 'Saytda Offer Scanner nima uchun kerak?',
        a: 'Har qanday shubhali taklifni javob berishdan oldin tekshirib olishingiz uchun. Tekshiruv to‘liq brauzerda lokal ishlaydi va firibgarlik belgilarini payqashni o‘rgatadi.',
      },
      {
        q: 'Nega muloqotga faqat platforma ichida ruxsat beriladi?',
        a: 'Suhbat tashqi messenjerlarga o‘tib ketsa, tizim firibgarlikni to‘xtata olmaydi yoki «Menga noqulay» tugmasi orqali yordam bera olmaydi.',
      },
      {
        q: 'Saytda telefon raqami yoki pasport qoldirish kerakmi?',
        a: 'Yo‘q. Vitrina sayt o‘smirlarning shaxsiy ma’lumotlari, yoshi, maktabi yoki manzilini yig‘maydi. Betaga kirish Telegram-bot orqali bo‘ladi.',
      },
    ],
  },
  footer: {
    ctaHeading: 'Ish top. Karyerangni boshla.',
    ctaSubtitle: 'Hozir — 18+ uchun yopiq beta. Platforma va so‘rovlar doskasiga kirish rasmiy Telegram-bot orqali ishlaydi.',
    botSoonLabel: 'Tez kunda',
    qrTitle: 'Bot uchun QR-kod',
    qrCaption: 'Rasmiy botni ochish uchun telefon kamerasi bilan skanerlang.',
    tagline: 'Ish top. Karyerangni boshla.',
    betaNote:
      'Hozir — 18+ uchun yopiq beta. O‘smirlar funksiyalari tayyor bo‘lishiga qarab bosqichma-bosqich yoqiladi.',
    languagesLabel: 'Til',
    brandTitle: 'Platforma',
    productTitle: 'Mahsulot',
    safetyTitle: 'Xavfsizlik',
    contactTitle: 'Aloqa',
    sectionsTitle: 'Mahsulot',
    linksTitle: 'Xavfsizlik va yordam',
    controlsTitle: 'Sozlamalar',
    backToTop: 'Yuqoriga',
    logoFallbackAlt: 'JobFinder logotipi',
    supportBotLabel: 'Telegramda qo‘llab-quvvatlash',
    supportEmailLabel: 'Pochta',
    contactPending: 'Ochiq ishga tushirishdan oldin qo‘shiladi (hozir kirish rasmiy bot orqali).',
    goToSupport: 'Qo‘llab-quvvatlash sahifasi',
    versionLabel: 'Versiya',
    links: {
      rules: 'Platforma qoidalari',
      safety: 'Xavfsizlik',
      privacy: 'Maxfiylik siyosati',
      support: 'Qo‘llab-quvvatlash',
      forParents: 'Ota-onalar uchun',
      reportOffer: 'Xavfli taklif haqida xabar berish',
    },
    copyright: 'JobFinder · Telegramdagi platforma vitrinasi',
  },
  pages: {
    backHome: '← Bosh sahifaga', // needs_review
    legalBadge: 'Shablon. Ishga tushirishdan oldin yurist tomonidan tekshirilishi shart', // needs_review
    rules: {
      title: 'JobFinder platformasi qoidalari', // needs_review
      subtitle: 'Ijrochilar va buyurtmachilar uchun sokin va tushunarli xulq-atvor qoidalari.', // needs_review
      sections: [
        {
          heading: '1. Yosh bosqichlari (L0–L3)', // needs_review
          body: 'Joriy L0 bosqichida kirish faqat 18+ yopiq beta ishtirokchilari uchun ochiq. O‘smirlar uchun L1 (pulsiz o‘qish va portfolio) va L2 (vasiy roziligi bilan haq to‘lanadigan vazifalar) ketma-ket yoqiladi.', // needs_review
        },
        {
          heading: '2. Taqiqlangan harakatlar', // needs_review
          body: 'Oldindan to‘lov yoki garov talab qilish, parol va SMS-kod so‘rash, qurilmaga masofaviy kirish berish, yozishmani platformadan tashqariga olib chiqish taqiqlanadi.', // needs_review
        },
        {
          heading: '3. Moderatsiya va «Menga noqulay» tugmasi', // needs_review
          body: 'Har bir ishtirokchi sababini tushuntirmasdan bir bosishda suhbatni to‘xtatishi va moderatsiya jamoasiga signal yuborishi mumkin.', // needs_review
        },
      ],
    },
    safety: {
      title: 'JobFinder xavfsizlik markazi', // needs_review
      subtitle: 'Ishtirokchilarni himoyalash qanday qurilgan va nega biz bo‘sh va’dalar bermaymiz.', // needs_review
      sections: [
        {
          heading: 'Muloqot konturi', // needs_review
          body: 'Barcha yozishmalar va fayllar Telegram Mini App va bot ichida platforma qoidalari ostida o‘tadi. Tashqi kontakt almashish urinishlari avtomatik belgilanadi.', // needs_review
        },
        {
          heading: '«Avvalo o‘qish» rejimi', // needs_review
          body: 'Ishtirokchilar amaliyot o‘qish jarayoniga xalaqit bermasligi uchun sokin soatlarni belgilashi va bir vaqtdagi vazifalar sonini cheklashi mumkin.', // needs_review
        },
        {
          heading: 'Muvofiqlik holati', // needs_review
          body: 'Xavfsizlik choralari joriy etilgan; talablarga muvofiqligi L1 va L2 bosqichlarini ochishdan oldin yuridik tekshiruvdan o‘tishi lozim.', // needs_review
        },
      ],
    },
    privacy: {
      title: 'Maxfiylik siyosati (shablon)', // needs_review
      subtitle: 'Ma’lumotlarni minimallashtirish: bu sayt o‘smirlar ma’lumotlarini yig‘maydi va reklama piksellaridan foydalanmaydi.', // needs_review
      sections: [
        {
          heading: 'Saytda qanday ma’lumotlar saqlanadi', // needs_review
          body: 'Ommaviy vitrina saytda faqat interfeysning lokal sozlamalari (til, mavzu, harakat rejimi, demo-chek-list holati) brauzer xotirasida saqlanadi.', // needs_review
        },
        {
          heading: 'Offer Scanner va demo-doska', // needs_review
          body: 'Offer Scanner yoki demo-so‘rov ustasiga kiritilgan matnlar qurilmangizda lokal tahlil qilinadi va hech qayerga yuborilmaydi.', // needs_review
        },
        {
          heading: 'Tahlil va trekerlar', // needs_review
          body: 'Reklama piksellari va uchinchi tomon kuzatuv skriptlari ulanmagan.', // needs_review
        },
        {
          heading: 'Bitimlar bo‘yicha yozishma (yurist uchun)', // needs_review
          body: 'Yozishma platformada saqlanadi, shikoyat bo‘lganda moderatorlar uni ko‘rishi mumkin va bu amal jurnalga yoziladi. Saqlash muddati ommaviy ishga tushirishdan oldin yurist tomonidan tekshirilishi kerak.', // needs_review
        },
      ],
    },
    support: {
      metaTitle: 'Qo‘llab-quvvatlash — JobFinder',
      metaDescription: 'Servis, akkaunt yoki shubhali taklif bilan bog‘liq masalada yordam beramiz. Telegram, pochta va shikoyat shakli.',
      title: 'Qo‘llab-quvvatlash',
      subtitle: 'Servis, akkaunt yoki shubhali taklif bilan bog‘liq masalada yordam beramiz.',
      cards: {
        telegramTitle: 'Telegramga yozish',
        telegramDesc: 'Servis ishi, betaga kirish yoki akkaunt bo‘yicha tezkor muloqot uchun.',
        telegramAction: '@M1ZERExTG ni ochish',
        emailTitle: 'Pochtaga yozish',
        emailDesc: 'Batafsil murojaatlar, skrinshotlar va ota-onalar savollari uchun.',
        emailAction: 'Xat yozish',
        reportTitle: 'Xavfli taklif haqida xabar berish',
        reportDesc: 'Agar parol, oldindan to‘lov, qurilmaga kirish so‘ralsa yoki boshqa chatga chaqirilsa.',
        reportAction: 'Shaklga o‘tish',
      },
      reportTitle: 'Xavfli taklif haqida xabar berish',
      reportDesc: 'Agar sizga oldindan to‘lov, qurilmaga kirish huquqi yoki platformadan tashqarida muloqot taklif qilingan bo‘lsa — quyidagi shakl orqali xabar bering yoki matnni Offer Scannerda tekshiring.',
      reportActionScanner: 'Offer Scannerni ochish',
      reportWarning: 'Parollar, SMS-kodlar, hujjat rasmlari va karta ma’lumotlarini yubormang.',
      reportTypeLabel: 'Muammo turi',
      reportTypes: [
        'Parol yoki SMS-kod so‘rashmoqda',
        'Oldindan to‘lov yoki garov so‘rashmoqda',
        'Boshqa messenjerga olib chiqishmoqda',
        'Bosim o‘tkazishmoqda yoki tahdid qilishmoqda',
        'Boshqa',
      ],
      reportDescLabel: 'Vaziyat tavsifi',
      reportDescPlaceholder: 'Nima bo‘lganini va aynan nima shubhali tuyulganini qisqacha yozing...',
      reportContactLabel: 'Javob uchun kontakt (ixtiyoriy)',
      reportContactPlaceholder: '@username yoki email',
      reportSendTelegram: 'Telegramga yuborish',
      reportCopyBtn: 'Matnni nusxalash',
      reportCopiedBtn: 'Nusxalandi',
      reportSendEmail: 'Pochtaga yuborish',
      reportEmailSubject: 'Shubhali taklif bo‘yicha murojaat — JobFinder',
      reportEmergency: 'Agar hozir sizga xavf tahdid solayotgan bo‘lsa, mahalliy favqulodda xizmatlarga murojaat qiling.',
      faqTitle: 'Ko‘p beriladigan savollar',
      faqItems: [
        {
          q: 'JobFinder servisi qanday ishlaydi?',
          a: 'Yangi boshlovchilar uchun Telegramdagi (bot + Mini App) mikrofrilans-platforma va So‘rovlar doskasi: ilk o‘quv topshiriqlari, portfolio va platforma ichida himoyalangan muloqot.',
        },
        {
          q: '«18+ uchun yopiq beta» nimani anglatadi?',
          a: 'Hozir 18+ uchun yopiq beta (L0 bosqichi) ketmoqda. O‘smirlar funksiyalari tayyor bo‘lishiga qarab bosqichma-bosqich yoqiladi: L1 (pulsiz o‘qish va portfolio), L2 (vasiy roziligi bilan haq to‘lanadigan vazifalar).',
        },
        {
          q: 'So‘rovga qanday javob berish mumkin?',
          a: 'So‘rovlar doskasida javob berish aniq vazifa va platforma ichidagi qoidalar tekshiruvi bilan ≤ 3 bosishda amalga oshadi.',
        },
        {
          q: '«Taklifni tekshir» nima qiladi va u xavfsizlikni kafolatlaydimi?',
          a: 'Tekshiruv to‘liq brauzerda lokal ishlaydi va firibgarlik belgilarini (oldindan to‘lov, parollar, tashqi chatga o‘tish) payqashni o‘rgatadi. U xavflarni baholashga yordam beradi, lekin hushyorlik o‘rnini bosmaydi va 100% kafolat bermaydi.',
        },
        {
          q: 'Xavfli taklif haqida qanday xabar berish mumkin?',
          a: 'Ushbu sahifadagi shaklni to‘ldirib matnni qo‘llab-quvvatlash Telegramiga (@M1ZERExTG) yoki pochtaga yuboring, yoxud platforma ichida «Menga noqulay» tugmasi bilan suhbatni to‘xtating.',
        },
        {
          q: 'Ota-onalar uchun: o‘smirlar funksiyalari qanday ulanadi?',
          a: 'O‘smirlar funksiyalari bosqichma-bosqich yoqiladi: L0–L1 bosqichlarida pul operatsiyalari o‘chirilgan, «Avvalo o‘qish» rejimi va faqat o‘qish paneli ishlaydi. L2 bosqichi faqat yuridik tekshiruv va vasiy roziligi bilan mumkin.',
        },
        {
          q: 'Nega to‘lovlar keyinroq ulanadi?',
          a: 'O‘quv bosqichida — tajriba, sertifikatlar va portfolio; to‘lovlar keyinroq va faqat shartlar hamda yuridik tayyorgarlik tekshirilgandan so‘ng ulanadi.',
        },
      ],
      bottomTitle: 'Platforma hujjatlari',
      docPreparing: 'Hujjat tayyorlanmoqda',
      waitlistTitle: 'Qiziqish bildirish demo-shakli (bekendsiz)', // needs_review
      waitlistNotice: 'Bu serverga yuborilmaydigan namoyish shakli. Biz yosh, maktab yoki uy manzilini so‘ramaymiz.', // needs_review
      waitlistRoleLabel: 'Kimsiz', // needs_review
      waitlistContactLabel: 'Telegram-nik (demo uchun ixtiyoriy)', // needs_review
      waitlistSubmit: 'Demo-arizani tekshirish', // needs_review
      waitlistSuccess: 'Demo-xabar lokal shakllantirildi. Haqiqiy kirish uchun Telegram-botdan foydalaning.', // needs_review
      telegramBlockTitle: 'Yopiq betaga kirish',
      telegramBlockDesc: 'Barcha dolzarb savollar va L0 sinoviga kirish — rasmiy bot ichida.',
    },
    notFound: {
      metaTitle: 'Sahifa topilmadi — JobFinder',
      metaDescription: 'So‘ralgan sahifa topilmadi. Bosh sahifaga qayting yoki JobFinder qo‘llab-quvvatlash sahifasini oching.',
      code: '404',
      title: 'Sahifa topilmadi',
      subtitle: 'Ehtimol, havola eskirgan yoki manzilda xatolik bor.',
      backHome: 'Bosh sahifaga',
      goSupport: 'Qo‘llab-quvvatlash sahifasi',
    },
  },
};
