# Производительность и оптимизации

В этом файле зафиксированы **только реально измеренные** значения сборки (`vite build`) и проверок в headless Chromium (Playwright) в контейнерной среде.

## 1. Размеры production-бандла (`dist/assets/`)

В `lite`-режиме ленивые тяжёлые чанки (`FindyLens`, `vendor-three`, `vendor-shader`) не загружаются при первом рендере — загружаются только базовый бандл (`index`), стили и нужный диапазон локального шрифта Manrope.

| Файл | Размер (не сжатый) | Назначение |
| --- | --- | --- |
| `index-*.js` | `410 KB` | Базовый бандл React 18 + приложение (роутер, i18n, секции, анализатор) |
| `index-*.css` | `57 KB` | Tailwind CSS v4 + кастомные токены темы |
| `liquid-glass.esm-*.js` | `18 KB` | Обёртка `liquid-glass-js` (подключается только в `full`-режиме) |
| `FindyLens-*.js` | `18 KB` | Ленивая 3D-сцена hero (подключается только в `full` + WebGL) |
| `vendor-motion-*.js` | `624 KB` | `motion`, `gsap` + `ScrollTrigger`, `lenis` (`gsap`/`lenis` импортируются лениво в `HeroDive`) |
| `vendor-three-*.js` | `146 KB` | `three` (подключается только в `full`-режиме) |
| `vendor-shader-*.js` | `2.3 MB` | `@react-three/fiber`, `@react-three/drei`, `@shadergradient/react` (только в `full` + WebGL) |
| `manrope-cyrillic-wght-normal-*.woff2` | `15 KB` | Локальный шрифт Manrope (кириллица) |
| `manrope-latin-wght-normal-*.woff2` | `24 KB` | Локальный шрифт Manrope (латиница) |

## 2. Замеры в headless Chromium (dev-сервер Vite, `lite`-режим)

- **Среда измерения**: контейнерный VM (`navigator.hardwareConcurrency <= 4`, программный WebGL SwiftShader), поэтому `MotionProvider` автоматически активировал `data-motion="lite"`, как предусмотрено логикой деградации.
- **Desktop `1440×900` (холодная загрузка dev-сервера)**:
  - `DOMContentLoaded`: `1602 ms`
  - `loadEventEnd`: `1607 ms`
  - `first-contentful-paint`: `2560 ms`
  - Горизонтальный скролл: `scrollWidth === innerWidth === 1440px`
  - Ошибки и предупреждения в консоли: `0`
- **Mobile `390×844` (после финального фикса шапки)**:
  - `DOMContentLoaded`: `1667 ms`
  - `loadEventEnd`: `1670 ms`
  - `first-contentful-paint`: `2748 ms`
  - Горизонтальный скролл: `scrollWidth === innerWidth === 390px`
  - Высота шапки: `64px` (`< 15%` от `844px`), правый край кнопок `367px <= 390px`
  - Минимальная высота цели касания в шапке: `44px`
  - Ошибки и предупреждения в консоли: `0`

## 3. Что не измерялось в контейнере

- **Lighthouse CLI** не установлен и не запускался; числовые баллы Performance / Accessibility / Best Practices / SEO **не выдумывались**.
- **Живые 60 FPS WebGL-шейдеры (`full`-режим)** не тестировались на аппаратном GPU внутри контейнера из-за программного рендерера SwiftShader и `hardwareConcurrency <= 4` (защита переводит страницу в `lite`-режим). Проверку `full`-режима рекомендуется провести на физическом десктопе и смартфоне.
