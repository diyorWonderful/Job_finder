# Передача проекта (Handover)

## Что уже готово

- Полностью статичный клиентский SPA на React 18 + Vite 8 + Tailwind CSS v4 (без бэкенда и скрытых трекеров).
- Двуязычный интерфейс RU / UZ с транслитерационным поиском (`RU ⇄ Latn ⇄ UZ`).
- Тёмная (по умолчанию) и светлая темы, адаптивная вёрстка от `360px` до десктопа, соблюдение целей касания `>= 44px`.
- 4 интерактивные библиотеки с защитными fallback-слоями:
  1. `FindyLens` (`@react-three/fiber` + `@react-three/drei`) + scroll-сцена «Нырок в линзу» (`gsap` + `ScrollTrigger` + `lenis`) + SVG-постер `FindyLensPoster`.
  2. `<LiquidGlass>` (`liquid-glass-js`) для плавающей шапки + CSS `backdrop-filter` fallback.
  3. `ShaderBackdrop` (`@shadergradient/react`) + CSS-градиент fallback.
  4. `LiquidLogo` (кастомный WebGL-шейдер по маске `/public/brand/logo-mark-mask.svg`) + статичный SVG fallback.
- Локальные интерактивные демо: 7-дневный чек-лист (сохраняется в `localStorage`), «Доска запросов» с фильтром и мастером создания из 4 шагов, `Offer Scanner`, переключатель ролей (включая макет родительской панели) и калькулятор «Справедливая цена».
- Спокойные подстраницы `/rules`, `/safety`, `/privacy`, `/support` с юридической пометкой о необходимости проверки шаблонов.

## Действия перед публикацией

1. Замените `telegramBotUrl` в `src/config.ts` на реальную ссылку вида `https://t.me/<bot_username>`.
2. Проверьте все строки с `// needs_review` в `src/i18n/uz.ts`.
3. Передайте тексты `/rules`, `/safety` и `/privacy` на юридическую вычитку.
4. Перед деплоем выполните:
   ```bash
   npm test
   npm run lint
   npm run build
   ```
5. Разместите содержимое `dist/` на любом статическом хостинге (с fallback маршрутизации на `index.html` для подстраниц `/rules`, `/safety`, `/privacy`, `/support`).
6. Рекомендуется вручную проверить `full`-режим (WebGL-шейдеры и 3D `FindyLens`) на реальном ноутбуке и смартфоне с аппаратным GPU, так как в контейнерной среде с software WebGL / `<= 4` CPU ядрами сайт автоматически переходит в `lite`-режим.
