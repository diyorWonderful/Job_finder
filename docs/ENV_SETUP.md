# Настройка подключения данных и переменных окружения (JobFinder Site)

Этот файл объясняет, почему разделы `/login`, `/register`, `/deals` и `/jobs` могут показывать дружелюбный экран ожидания, и как полностью подключить бэкенд.

> **Важно:** Vite вшивает переменные `VITE_*` в JavaScript-бандл **на этапе сборки (`npm run build`)**. Если вы добавите или измените переменные в Railway после деплоя, обязательно запустите **повторную сборку и деплой (Redeploy)**.

## 1. Создайте отдельный проект Supabase

Создайте **новый** проект в Supabase специально для сайта (не используйте проект Telegram-бота, чтобы базы не пересекались).

## 2. Выполните SQL-файлы схемы `site` строго по порядку

Откройте **SQL Editor** в панели Supabase и выполните по очереди содержимое файлов:

1. `supabase/site/schema.sql` — схема `site`, enum-типы, 18 таблиц, бакет `company-logos`.
2. `supabase/site/functions.sql` — хелперы, триггеры защиты, неизменяемый `audit_log` и privileged RPC.
3. `supabase/site/policies.sql` — отзыв прав по умолчанию, RLS на всех таблицах и политики Storage.
4. `supabase/site/auth.sql` — расширение `site.profiles`, приглашения персонала (`staff_invites`), заявки работодателей (`employer_requests`), RPC согласий/удаления и `site.bootstrap_superadmin`.

*(Не выполняйте `supabase/site/seed_dev.sql` на боевом проекте.)*

Все объекты сайта изолированы внутри схемы `site` — схема `public` не изменяется.

## 3. Добавьте схему `site` в Exposed schemas

В настройках API проекта Supabase (*Project Settings → API → Exposed schemas*, либо *Integrations → Data API Settings* в новых версиях Dashboard):
- добавьте `site` в список **Exposed schemas** и сохраните.

Без этого шага API вернёт ошибку `PGRST106`.

## 4. Настройте Auth (почта и адреса перенаправления)

В разделе **Authentication**:
1. Включите подтверждение почты (**Confirm email**).
2. В **URL Configuration** задайте:
   - **Site URL:** `https://<ваш-домен-сайта>`
   - **Redirect URLs:** добавьте `https://<ваш-домен-сайта>/login` и `https://<ваш-домен-сайта>/reset-password` (для локальной разработки — `http://localhost:3000/login` и `http://localhost:3000/reset-password`).
3. В разделе **Multi-Factor Authentication** включите **TOTP** (требуется для ролей `admin` и `superadmin`).

## 5. Задайте переменные в Railway (или в `.env.local` локально)

В Railway откройте сервис сайта → **Variables** и добавьте ровно две переменные:

- `VITE_SUPABASE_URL` — адрес проекта (`https://<project-ref>.supabase.co`)
- `VITE_SUPABASE_ANON_KEY` — публичный `anon` / `publishable` ключ из *Project Settings → API*.

**Никогда не добавляйте приватный административный ключ сервера в браузерные переменные или в `.env.local` сайта.** Скрипт `scripts/check_env.mjs` проверяет это автоматически перед каждой сборкой и остановит `build`, если обнаружит привилегированный JWT.

> **Важно о безопасности:** публичный `anon`/`publishable` ключ по своей природе виден в браузере. Реальную защиту данных обеспечивают исключительно политики **RLS** в Postgres и проверки ролей внутри функций `security definer`. Не публикуйте пользовательские данные на сайте до прогона SQL-тестов на реальной базе (`supabase/site/tests/rls_security_tests.sql` и `auth_tests.sql`).

## 6. Сделайте повторный деплой (Redeploy)

После добавления переменных в Railway запустите новый деплой. В логе сборки появится сводка `[check_env]`:
- `VITE_SUPABASE_URL: задан (http…)`
- `VITE_SUPABASE_ANON_KEY: задан (eyJh…)`

Значения ключей в лог никогда не выводятся (показываются максимум первые 4 символа).

## 7. Назначьте первого `superadmin`

1. Зарегистрируйтесь на сайте через `/register` и подтвердите почту.
2. В **SQL Editor** Supabase (без пользовательского JWT) выполните один раз:
   ```sql
   select site.bootstrap_superadmin('owner@example.com');
   ```
   Повторный вызов заблокирован ошибкой `BOOTSTRAP_ALREADY_DONE`.

## 8. Проверьте страницу `/status`

Откройте `https://<ваш-домен-сайта>/status` (служебная страница, `noindex`, не показана в меню).
- Публично показывается только: «Сайт работает» и статус «настроено / не настроено / ошибка» (URL и ключи не выводятся).
- В dev-режиме или для авторизованного персонала с `?debug=1` отображается точная причина и подсказка:

| Код / состояние | Что означает | Что делать |
| --- | --- | --- |
| `not_configured` | Переменные не заданы на этапе сборки | Задайте переменные в Railway и сделайте Redeploy |
| `network_error` | Сеть недоступна или неверный URL | Проверьте `VITE_SUPABASE_URL` и повторите сборку |
| `PGRST106` (`schema_not_exposed`) | Схема `site` не открыта в Data API | Добавьте `site` в **Exposed schemas** |
| `42501` (`permission_denied`) | Нет прав / RLS отклонил запрос | Проверьте, что выполнен `supabase/site/policies.sql` |
| `42P01` / `PGRST205` (`tables_missing`) | Таблицы схемы `site` не созданы | Выполните SQL-файлы из шага 2 по порядку |
