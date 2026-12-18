# Лицензии и используемые пакеты

Ниже перечислены фактически установленные версии библиотек из `node_modules/*/package.json` и их лицензии.

| Пакет | Версия | Лицензия | Назначение на витрине |
| --- | --- | --- | --- |
| `react` / `react-dom` | `18.3.1` | MIT | UI-фреймворк |
| `typescript` | `7.0.2` | Apache-2.0 | Типизация |
| `vite` | `8.4.4` | MIT | Сборщик и dev-сервер |
| `tailwindcss` / `@tailwindcss/vite` | `4.3.5` | MIT | Стили и токены темы |
| `@fontsource-variable/manrope` | `5.3.2` | OFL-1.1 | Локальный вариативный шрифт Manrope (cyrillic + latin) |
| `motion` | `12.43.0` | MIT | Микроанимации, `layoutId`-табы, прелоадер |
| `gsap` | `3.15.1` | Standard 'no charge' (`https://gsap.com/standard-license`) | ScrollTrigger и скролл-сцена «Нырок в линзу» |
| `lenis` | `1.3.31` | MIT | Плавный скролл в `full`-режиме |
| `three` | `0.186.1` | MIT | 3D-рендеринг и кастомный фрагментный шейдер `LiquidLogo` |
| `@react-three/fiber` | `8.18.0` | MIT | Декларативная 3D-сцена `FindyLens` |
| `@react-three/drei` | `9.122.0` | MIT | `MeshTransmissionMaterial`, `RoundedBox`, `Sparkles`, `Environment` |
| `@shadergradient/react` | `2.4.20` | MIT | Фиксированный фоновый шейдер-градиент |
| `liquid-glass-js` | `0.1.0` | MIT | Эффект жидкого стекла для плавающей шапки |
| `canvas-confetti` | `1.9.4` | ISC | Конфетти при завершении 7-дневного чек-листа в `full`-режиме |
| `lucide-react` | `0.487.0` | ISC | Набор иконок интерфейса |
| `vitest` | `5.1.2` | MIT | Unit-тесты поиска и анализатора текста |

## Примечания по лицензированию

1. **GSAP Standard License**: используется в публичном бесплатном веб-проекте без платной подписки для конечных пользователей; перед коммерческим использованием в закрытых платных продуктах проверьте условия на `gsap.com/standard-license`.
2. **Кастомный шейдер `LiquidLogo` (`src/components/LiquidLogo.tsx`)**: написан с нуля как собственный фрагментный GLSL-шейдер (2D simplex/fbm-шум + деформация UV по маске `/public/brand/logo-mark-mask.svg` в брендовой палитре `#020F4A` / `#0A63FF` / `#17BEFF`) без копирования стороннего исходного кода.
3. **Шрифт Manrope Variable**: распространяется под SIL Open Font License 1.1 (`OFL-1.1`) и подключается локально через `@fontsource-variable/manrope` без обращения к внешним CDN.
