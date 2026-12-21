# JobFinder Showcase

Публичный сайт-витрина для **JobFinder** — микрофриланс-платформы и «Доски запросов» в Telegram (бот + Mini App) для подростков и начинающих специалистов.

## Быстрый старт (локально)

```bash
npm install   # или bun install
npm run dev   # dev-сервер на http://localhost:3000
```

Доступные команды:
- `npm run dev` — локальный dev-сервер на порту `3000`
- `npm run lint` — проверка типов TypeScript (`tsc --noEmit`)
- `npm test` — запуск unit-тестов (`vitest run`)
- `npm run build` — генерация `robots.txt`/`sitemap.xml` и production-сборка в `dist/`
- `npm run audit:links` — проверка ссылок, якорей, `rel="noopener noreferrer"` и отсутствия секретов в `src/` и `dist/`
- `npm run verify` — полный прогон: `lint` → `test` → `build` → `audit:links`
- `npm start` — запуск собранной статики `dist/` через `serve` с SPA-fallback на порту `$PORT` (по умолчанию `3000`)

## Конфигурация (что заполняет владелец)

Все настройки сайта собраны в [`src/config/site.ts`](src/config/site.ts):

| Константа | Текущее значение | Что должен сделать владелец |
| --- | --- | --- |
| `BOT_URL` | `https://t.me/JobFinder_official_bot` | Проверить актуальность ссылки на основного бота |
| `SUPPORT_TELEGRAM_HANDLE` | `M1ZERExTG` | Проверить рабочий аккаунт поддержки в Telegram |
| `SUPPORT_EMAIL` | `jobfinderofficialbot@gmail.com` | Проверить рабочую почту поддержки |
| `SITE_URL` | `''` *(пусто)* | Указать продакшен-домен (`https://...`) перед публикацией |
| `LEGAL_REVIEWED` | `false` | Поставить `true` **только после** юридической проверки документов; до этого показывается пометка шаблона |
| `INDEXING_ENABLED` | `false` | Поставить `true` при публичном запуске для открытия `robots.txt` и `sitemap.xml` |
| `TEEN_STAGE_ENABLED` | `false` | Поставить `true` при открытии подростковой ступени L1+ (по умолчанию только 18+) |

## Подключение Supabase (переменные окружения)

Скопируйте `.env.example` в `.env.local` (не коммитьте `.env.local`) и заполните:
- `VITE_SUPABASE_URL` — URL проекта Supabase
- `VITE_SUPABASE_ANON_KEY` — **только публичный anon-ключ** (`service_role` в клиенте запрещён)

Если переменные не заданы, главная страница работает штатно, а `/jobs`, `/login`, `/deals`, `/admin` показывают спокойное сообщение «Раздел временно недоступен» без падений.

### Чек-лист владельца в Supabase
1. Выполнить `supabase/schema.sql` вручную (таблицы, RLS, RPC: `create_deal`, `propose_deadline`, `confirm_deadline`, `set_deal_status`, `admin_read_deal_messages`).
2. Создать Storage bucket `company-logos` с политиками `INSERT`, `SELECT`, `UPDATE`.
3. Включить **TOTP MFA** в Auth → Multi-Factor Authentication (требуется для `admin` и `superadmin`).
4. Включить **Realtime** (`postgres_changes`) для таблицы `public.deal_messages`.
5. Проверить настройку Magic Link / Email OTP в Auth (и allowlist redirect URL).
6. Назначить первого `superadmin` в таблице `public.profiles`.
7. Согласовать с юристом политику и срок хранения переписок по сделкам (`/privacy`).

## Новые маршруты

- `/jobs` — список опубликованных вакансий (ленивый чанк, 0 WebGL)
- `/jobs/:slug` — карточка вакансии, отклик, жалоба, `JobPosting` JSON-LD (при `INDEXING_ENABLED = true` и `!is_demo`)
- `/login` — вход через Supabase Auth (email+пароль / magic link)
- `/deals` и `/deals/:id` — сделки, согласование дедлайна, переписка (Realtime + опрос раз в 10 с), жалобы
- `/admin/*` — админ-панель (`editor+`, MFA для `admin`/`superadmin`, автовыход через 30 мин бездействия, 0 WebGL)

## Деплой на Railway и статический хостинг

1. Подключите репозиторий к **Railway** (или любому хостингу с Node.js/Bun).
2. Команда сборки: `npm run build` (или `bun run build`).
3. Команда запуска: `npm start` (`serve -s dist -l ${PORT:-3000}` — отдаёт `dist/`, поддерживает SPA-fallback для `/support`, `/rules`, `/privacy`, `/safety` и читает заголовки безопасности + кэширования из `dist/serve.json`).
4. Убедитесь, что при деплое задана переменная окружения `PORT` (Railway задаёт её автоматически).

## Архитектура проекта

- `public/brand/` — фирменные SVG и PNG ассеты (`logo-square.svg`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `og-image-ru.png`, `og-image-uz.png`, `banner-wide-ru.svg`, `hero-requests-board.svg`).
- `public/serve.json` — заголовки безопасности (`CSP`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) и правила кэширования (`index.html` без кэша, `/assets/**` с `immutable`).
- `src/i18n/` — словари `ru.ts` (по умолчанию) и `uz.ts`.
- `src/motion/MotionProvider.tsx` — авто-определение режима (`full` / `lite` / `reduced`), `?safe=1` и FPS-монитор.
- `src/three/` — единый 3D-путь-созвездие (`World.tsx`, `ConstellationPath`, `scrollState.ts`, `stops.ts`, `CameraRig.tsx`), лениво подгружаемый только при `tier !== 'low'` и `full`-режиме.
- `src/sections/` — секции главной страницы (`HeroDive`, `RoadmapSection`, `ChecklistSection`, `RequestBoardSection`, `OfferScannerSection`, `SafetySection`, `StagesSection`, `RolesSection`, `AcademySection`, `MarqueeFaqFooter`).
- `src/pages/CalmPages.tsx` — спокойные подстраницы `/rules`, `/safety`, `/privacy`, `/support` и `/404` без WebGL.
