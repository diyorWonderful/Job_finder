# JOBFINDER WEB — ПРОМТ 4: 3D-ФОН (react-three-fiber)

## Как использовать (это не часть промта)
1. Отправляй только когда превью **показывает сайт** (не сплошной синий экран). Если экран всё ещё пустой, сначала почини его промтом на починку из прошлого сообщения.
2. Вставь всё ниже линии `=== ПРОМТ ===` одним сообщением.
3. Если генерация идёт дольше 10 минут и в списке задач висит «Inspect live browser…», останови её кнопкой «стоп» и напиши: «Пропусти live-проверку, закончи сборку и дай отчёт».

=== ПРОМТ ===

# ИТЕРАЦИЯ 4. 3D-ФОН ВСЕГО САЙТА

Сделай **живой 3D-фон** на react-three-fiber (github.com/pmndrs/react-three-fiber): сцена, по которой камера «летит» вместе со скроллом страницы. Прочитай текущий код проекта и не переписывай то, что работает. API сверяй с README/документацией `three`, `@react-three/fiber`, `@react-three/drei`; сомневаешься — помечай `// VERIFY:` и ставь fallback.

## 0. СНАЧАЛА ПРОВЕРЬ ТЕКУЩЕЕ СОСТОЯНИЕ (до новых эффектов)
1. Убедись, что страница сейчас показывает содержимое. Если в консоли ошибки — исправь причину (по самой первой ошибке) и объясни её одной фразой.
2. У каждой тяжёлой части (3D, шейдерный фон, LiquidLogo, футерный холст, liquid-glass) должен быть Error Boundary с fallback, а у прелоадера аварийный таймаут 3 с. Если этого ещё нет, добавь **до** 3D-фона.
3. Добавь «безопасный режим» `?safe=1`: без WebGL, без прелоадера, без Lenis. Он нужен, чтобы всегда можно было проверить, что сайт открывается.
4. Не запускай длинных автоматических проверок в браузере: максимум один экран 1440 px и один 390 px, не дольше 2 минут. При зависании остановись и опиши, что именно не открылось.

## 1. КОНЦЕПЦИЯ: «ГЛУБОКАЯ СИНЕВА, В КОТОРОЙ ПЛАВАЕТ РАБОТА»
Фон — не картинка, а **пространство**: ночная синева с лёгким туманом, в котором на «станциях» (секциях сайта) висят стеклянные объекты бренда. Камера плавно движется вглубь по мере скролла; курсор слегка сдвигает ракурс (параллакс). Каждая секция «живёт» в своём месте сцены:

| Секция (`data-section`) | Что в 3D | Настроение |
|---|---|---|
| `hero` | большая стеклянная линза-лупа справа, внутри портфель; циановые искры | яркое, главное |
| `earn` | светящаяся труба-«тропа» (CatmullRom + TubeGeometry) с 5 узлами-сферами, камера следует вдоль неё | яркое, направляющее |
| `board` | 8–14 парящих стеклянных «карточек-заданий» без текста, чередуя левую и правую стороны | спокойное |
| `scanner` | концентрические кольца-«радар» и вращающаяся дуга-развёртка | спокойное |
| `safety` | один мягкий полупрозрачный щит (Shape → ExtrudeGeometry), почти неподвижный | **тихое**, минимум движения |
| `finale` | уменьшенная линза и искры, дальше футерный холст с LiquidLogo | яркое |

Цвета строго брендовые: `#0A63FF`, `#0238B4`, `#021A6E`, `#17BEFF`, `#6BE3FF`, белые блики. Никаких фиолетовых и розовых.

## 2. АРХИТЕКТУРА И БЮДЖЕТ WEBGL-КОНТЕКСТОВ
- Глобальный шейдерный фон (shadergradient) остаётся отдельным холстом `z-index: -2`. 3D-фон — **второй и последний** постоянный холст: `position: fixed; inset: 0; z-index: -1; pointer-events: none; aria-hidden`.
- Футерный холст (LiquidLogo) должен жить только когда 3D-фон выгружен: когда футер входит в экран (IntersectionObserver, rootMargin 200px), 3D-фон **размонтируется** (`dispose`), футерный монтируется; при уходе наоборот. Одновременно живых контекстов не больше двух. Проверь через счётчик контекстов (добавь `window.__jfWebglCount` в dev-режиме).
- Фон прозрачный: `gl={{ alpha: true, antialias: tier === 'high', powerPreference: 'high-performance' }}`, `onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}`, `scene.background = null`. Холст имеет CSS-размер на весь экран, `dpr={[1, 1.5]}` (на `low` — 1).
- Указатель при `pointer-events: none`: используй `eventSource={document.body}` и `eventPrefix="client"` у `<Canvas>` (проверь по документации r3f), иначе `pointer` не обновляется.
- Файлы: `src/three/scrollState.ts`, `src/three/stops.ts`, `src/three/quality.ts`, `src/three/Scene3DBackground.tsx` (обёртка: lazy, Error Boundary, пауза, контекст), `src/three/World.tsx` (объекты), `src/three/CameraRig.tsx`, `src/three/materials.tsx`.

## 3. СКРОЛЛ И КАМЕРА (устойчиво к zoom и изменению высоты страницы)
- Прогресс скролла `p ∈ [0,1]` считай из `scrollY / (scrollHeight − innerHeight)`; обновляй при `scroll`, `resize` и через `ResizeObserver` на `document.body` (контент подгружается). Это совместимо с Lenis, GSAP не обязателен.
- Позиции «станций» **измеряй по DOM**: каждая секция имеет `data-section="hero|earn|board|scanner|safety|finale"`. Пересчитывай при resize/zoom (используй общий `useViewportWatch` из доработки хедера, если он есть).
- Камера: `z` — кусочно-линейная интерполяция со сглаживанием по `stops`, `x/y` — лёгкий параллакс от указателя (на touch отключён), `lookAt` вперёд по оси z. Все значения сглаживай через `THREE.MathUtils.damp`, чтобы при Ctrl+колесо и резких прыжках скролла не было рывков.
- «Настроение» секции (`mood`: 1 яркое, 0.6 спокойное, 0.15 тихое) интерполируется так же и масштабирует скорость анимаций объектов и густоту тумана. В секции `safety` движение почти останавливается.
- При открытии страницы с якорем/после перезагрузки камера сразу становится в правильную точку (без пролёта через всю сцену).

## 4. МАТЕРИАЛЫ, СВЕТ, ОКРУЖЕНИЕ (без обращения к сети)
- **Не используй `<Environment preset="...">`**: он подгружает HDR с внешнего хоста и может упасть. Сделай окружение из `Lightformer` (`<Environment resolution={256} frames={1}>` + 3–4 `Lightformer`: циановый прямоугольник сверху, синее кольцо слева, белая вертикальная полоса справа).
- Дорогой `MeshTransmissionMaterial` только на **одном** объекте — линзе героя (на `high`: `samples 6`, `resolution 512`; на `mid`: `samples 3`, `resolution 256`; на `low`: обычное «дешёвое стекло»).
- Все остальные «стеклянные» объекты — дешёвое стекло: `meshPhysicalMaterial` (`transparent`, `opacity ≈ .25`, `roughness ≈ .1`, `clearcoat 1`, `envMapIntensity ≈ 1.2`) плюс тонкая светящаяся кромка (второй меш с `emissive`). Один общий `geometry`/`material` на все карточки.
- Туман: `<fog attach="fog" args={['#020F4A', 8, 40]} />` (в светлой теме цвет тумана светлее). Плотность зависит от `mood`.
- Искры: drei `Sparkles` (количество по `tier`: high 260, mid 140, low 60), области вдоль всей глубины сцены.
- Светлая тема: переключай тинты материалов и цвет тумана по `html[data-theme]` плавно (lerp 400 мс).

## 5. УРОВНИ КАЧЕСТВА И РЕЖИМЫ
`tier = 'high' | 'mid' | 'low'` определяется по `hardwareConcurrency`, `deviceMemory`, мобильному UA/`pointer: coarse`, `saveData`, и динамически понижается через drei `PerformanceMonitor` (`onDecline`) на один уровень.
- `high`: всё описанное, постобработки нет (по умолчанию не включай `@react-three/postprocessing`).
- `mid`: без `MeshTransmissionMaterial` на линзе (дешёвое стекло), меньше искр, ≤ 8 карточек.
- `low` (телефоны, слабые): 3 простых объекта на станцию, без тумана-градиента, 60 искр, без параллакса, dpr 1.
- Режим движения из `MotionProvider`: `reduced` и `lite` → 3D-фон **не монтируется** (остаётся шейдерный/CSS-градиент); `full` → по `tier`.
- Бюджет: ≤ 150 draw calls, ≤ 300 000 треугольников, никаких текстур больше 1024 px. Анимируй только `position/rotation/scale` через `useFrame` с `dt`, без создания объектов в цикле.
- Пауза: `frameloop="never"`, когда вкладка скрыта (`document.hidden`) или `p` не меняется и объекты в «тихой» секции (рендерим по `invalidate` раз в 250 мс).

## 6. ЧИТАЕМОСТЬ И ДОСТУПНОСТЬ
- Объекты располагай так, чтобы они не лежали под основной колонкой текста: в секциях с текстом слева — объекты справа и наоборот; поверх 3D-слоя CSS-вуаль `linear-gradient` ~ 40–60% под текстовыми блоками. Контраст текста ≥ 4.5:1 в обеих темах на самых светлых участках.
- Холст `aria-hidden="true"`, никаких фокусируемых элементов внутри. Для скринридера важный контент остаётся в DOM.
- `prefers-reduced-motion` → холст не создаётся.

## 7. ОБРАБОТКА СБОЕВ
Error Boundary вокруг `<Scene3DBackground>`; `webglcontextlost` → `preventDefault`, переключение на fallback (шейдерный/CSS-фон) и тост «Включён лёгкий режим» с кнопкой «Вернуть» (а `webglcontextrestored` — попытка вернуть). Если сцена не готова за 4 секунды, сайт всё равно показывается без неё.

## 8. КОД-ОСНОВА (адаптируй, проверь API по документации)

```ts
// src/three/scrollState.ts
export const scrollState = { p: 0 };
export function startScrollState() {
  const update = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollState.p = Math.min(1, Math.max(0, window.scrollY / max));
  };
  update();
  const ro = new ResizeObserver(update);
  ro.observe(document.body);
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  return () => {
    ro.disconnect();
    window.removeEventListener('scroll', update);
    window.removeEventListener('resize', update);
  };
}
```

```ts
// src/three/stops.ts
export type Stop = { id: string; p: number; z: number; mood: number };
const CFG: Record<string, { z: number; mood: number }> = {
  hero: { z: 6, mood: 1 }, earn: { z: -2, mood: 1 }, board: { z: -10, mood: 0.6 },
  scanner: { z: -16, mood: 0.6 }, safety: { z: -20, mood: 0.15 }, finale: { z: -26, mood: 1 },
};
export function measureStops(): Stop[] {
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const stops = Array.from(document.querySelectorAll<HTMLElement>('[data-section]'))
    .map((el) => {
      const id = el.dataset.section!;
      const top = el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.25;
      return { id, p: Math.min(1, Math.max(0, top / max)), ...(CFG[id] ?? { z: 0, mood: 1 }) };
    })
    .sort((a, b) => a.p - b.p);
  return stops;
}
export function sample(p: number, stops: Stop[], key: 'z' | 'mood'): number {
  if (!stops.length) return key === 'z' ? 6 : 1;
  if (p <= stops[0].p) return stops[0][key];
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1], b = stops[i];
    if (p <= b.p) {
      const t = (p - a.p) / Math.max(1e-6, b.p - a.p);
      const e = t * t * (3 - 2 * t); // smoothstep
      return a[key] + (b[key] - a[key]) * e;
    }
  }
  return stops[stops.length - 1][key];
}
```

```tsx
// src/three/CameraRig.tsx
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useEffect, useRef } from 'react';
import { scrollState } from './scrollState';
import { measureStops, sample, type Stop } from './stops';

export const worldState = { mood: 1 };

export default function CameraRig({ parallax }: { parallax: boolean }) {
  const { camera, pointer } = useThree();
  const stops = useRef<Stop[]>([]);
  useEffect(() => {
    const re = () => { stops.current = measureStops(); };
    re();
    const ro = new ResizeObserver(re);
    ro.observe(document.body);
    window.addEventListener('resize', re);
    return () => { ro.disconnect(); window.removeEventListener('resize', re); };
  }, []);
  useFrame((_, dt) => {
    const p = scrollState.p;
    const z = sample(p, stops.current, 'z');
    worldState.mood = THREE.MathUtils.damp(worldState.mood, sample(p, stops.current, 'mood'), 3, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, z, 4, dt);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, parallax ? pointer.x * 0.6 : 0, 3, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, parallax ? pointer.y * 0.35 : 0, 3, dt);
    camera.lookAt(0, 0, camera.position.z - 8);
  });
  return null;
}
```

```tsx
// src/three/Scene3DBackground.tsx (обёртка)
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor, Sparkles } from '@react-three/drei';
import { Suspense, useEffect, useState } from 'react';
import CameraRig from './CameraRig';
import World from './World';
import { startScrollState } from './scrollState';

export default function Scene3DBackground({ tier, onDowngrade, onFail }:
  { tier: 'high' | 'mid' | 'low'; onDowngrade: () => void; onFail: () => void }) {
  const [visible, setVisible] = useState(!document.hidden);
  useEffect(() => {
    const onVis = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    const stop = startScrollState();
    return () => { document.removeEventListener('visibilitychange', onVis); stop(); };
  }, []);

  return (
    <Canvas
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, zIndex: -1, pointerEvents: 'none' }}
      dpr={tier === 'low' ? 1 : [1, 1.5]}
      frameloop={visible ? 'always' : 'never'}
      camera={{ position: [0, 0, 6], fov: 40, near: 0.1, far: 80 }}
      gl={{ alpha: true, antialias: tier === 'high', powerPreference: 'high-performance' }}
      eventSource={document.body}
      eventPrefix="client"
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onFail(); });
      }}
    >
      <PerformanceMonitor onDecline={onDowngrade} />
      <fog attach="fog" args={['#020F4A', 8, 40]} />
      <ambientLight intensity={0.4} />
      <Suspense fallback={null}>
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={4} color="#6BE3FF" position={[0, 5, -5]} scale={[10, 2, 1]} />
          <Lightformer form="ring" intensity={3} color="#0A63FF" position={[-6, 0, 2]} scale={4} />
          <Lightformer form="rect" intensity={2} color="#ffffff" position={[6, 2, 3]} scale={[3, 6, 1]} />
        </Environment>
        <World tier={tier} />
        <Sparkles count={tier === 'high' ? 260 : tier === 'mid' ? 140 : 60} size={4} scale={[30, 16, 60]}
                  position={[0, 0, -15]} speed={0.25} opacity={0.9} color="#6BE3FF" noise={0.5} />
      </Suspense>
      <CameraRig parallax={tier !== 'low' && matchMedia('(hover: hover)').matches} />
    </Canvas>
  );
}
```
`World.tsx` собери по таблице из раздела 1: компоненты `HeroLens`, `EarnPath`, `BoardCards`, `ScannerRings`, `SafetyShield`, `FinaleLens`; позиция каждой станции = `stop.z − 6` (камера смотрит на 6 единиц вперёд), чередуя левую/правую сторону. Все анимации умножай на `worldState.mood` и `dt`. Для линзы переиспользуй наработки `FindyLens` (оправа, ручка, портфель из примитивов).

## 9. РЕЗУЛЬТАТ И ПРОВЕРКА
Проверь и опиши в отчёте (формат «пункт → результат»):
1. Сайт открывается в `?safe=1` и в обычном режиме без ошибок в консоли.
2. В режимах `full / lite / reduced` монтируется правильный вариант фона; в `reduced` холста нет.
3. Число живых WebGL-контекстов ≤ 2 в любой момент, футерный холст и 3D-фон не живут одновременно, утечек при переходах между страницами нет.
4. Скролл вверх-вниз и быстрые прыжки по якорям не дают рывков; Ctrl+колесо не ломает камеру и не «залипает».
5. Текст читается поверх сцены в обеих темах, секция «Безопасность» тихая.
6. Телефонный размер 360–430 px: `tier = low`, без горизонтального скролла.
7. FPS на текущей машине (если можешь измерить), иначе честно «не измерено».
Не пиши «готово», пока сборка не запущена без ошибок и предупреждений.

## 10. НЕ ДЕЛАТЬ
Не добавляй второй постоянный холст сверх двух. Не используй внешние HDR и шрифты в 3D. Не включай постобработку по умолчанию. Не убирай эффекты ради «починки»: используй fallback. Не выдумывай цифры. Не пиши «безопасно для детей» и «соответствует закону».

## ФОРМАТ ОТЧЁТА
Сделано / Проверено (команды и результат) / Не проверено (почему) / Библиотеки (версии, что изменил против документации, какой fallback задействован) / Решения от себя / Что осталось.
