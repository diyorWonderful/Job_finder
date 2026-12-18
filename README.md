# JobFinder Showcase

Публичный сайт-витрина для **JobFinder** — микрофриланс-платформы и «Доски запросов» в Telegram (бот + Mini App) для подростков и начинающих специалистов.

## Быстрый старт

```bash
npm install
npm run dev
```

Доступные команды:
- `npm run dev` — локальный dev-сервер на порту `3000`
- `npm run build` — production-сборка в `dist/`
- `npm run preview` — предпросмотр собранного бандла
- `npm run lint` — проверка типов TypeScript (`tsc --noEmit`)
- `npm test` — запуск unit-тестов (`vitest run`)

## Конфигурация

Основной вход в бота и настройки режимов находятся в [`src/config.ts`](src/config.ts):
- `telegramBotUrl`: ссылка-заглушка `https://t.me/YOUR_BOT_USERNAME` (замените перед публикацией).
- `perfFpsThreshold`: порог `40` FPS в первые 3 секунды, при падении ниже которого включается `lite`-режим.

## Архитектура проекта

- `public/brand/` — фирменные SVG-файлы (`logo-square.svg`, `logo-mark-mask.svg`, `banner-wide-ru.svg`, `hero-requests-board.svg`).
- `src/i18n/` — словари `ru.ts` (по умолчанию) и `uz.ts` (узбекская латиница, строки с пометкой `// needs_review`), синхронизированные 1:1 по ключам.
- `src/motion/MotionProvider.tsx` — авто-определение режима (`full` / `lite` / `reduced`), проверка `hardwareConcurrency <= 4`, `deviceMemory <= 2`, `saveData`, WebGL и FPS-монитор, а также ручной переключатель «Лёгкий режим».
- `src/three/` — сцена `FindyLens.tsx` (`@react-three/fiber` + `@react-three/drei`, `MeshTransmissionMaterial` / `MeshPhysicalMaterial`, курсорный параллакс, `frameloop="never"` вне экрана) и SVG-постер `FindyLensPoster.tsx` для `lite`/`reduced`/fallback.
- `src/components/`:
  - `ShaderBackdrop.tsx` — единый фиксированный фон на `@shadergradient/react` с CSS-градиентным fallback.
  - `LiquidGlass.tsx` — React-обёртка над `liquid-glass-js` для плавающей шапки-таблетки с обязательным CSS `backdrop-filter` fallback.
  - `LiquidLogo.tsx` — кастомный WebGL-шейдер (fBm-шум + искажение UV по маске `logo-mark-mask.svg`) для прелоадера и футера со статичным fallback.
- `src/sections/` — секции главной страницы (`HeroDive`, `RoadmapSection`, `ChecklistSection`, `RequestBoardSection`, `OfferScannerSection`, `SafetySection`, `StagesSection`, `RolesSection`, `AcademySection`, `MarqueeFaqFooter`).
- `src/pages/CalmPages.tsx` — спокойные подстраницы `/rules`, `/safety`, `/privacy`, `/support` без тяжёлых шейдеров и 3D.
- `src/utils/` — транслитерационный поиск (`search.ts`), локальный анализатор предложений (`scan.ts`), тема (`theme.tsx`) и роутер (`router.tsx`).

## Обратная совместимость и деградация

- **WebGL / 3D**: при отсутствии WebGL, на слабых устройствах, при включении `lite`/`reduced` или падении FPS сайт автоматически переключается на лёгкий режим без WebGL-контекстов (SVG-постер в hero, CSS-стекло в шапке и карточках, статичный брендовый логотип).
- **Одновременные WebGL-контексты**: не более 2 активных WebGL-канвасов одновременно (`FindyLens` в hero, `ShaderBackdrop` на фоне и `LiquidLogo` в прелоадере/футере ставятся на паузу, когда выходят за пределы вьюпорта).
