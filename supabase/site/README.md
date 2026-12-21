# Supabase Database Setup (`site` schema)

Все объекты сайта изолированы в отдельной схеме Postgres **`site`**. В схеме `public` ничего не создаётся и не изменяется (это защищает от пересечения с таблицами Telegram-бота).

## Порядок выполнения (в SQL Editor или через `psql`)

1. `supabase/site/schema.sql` — схема `site`, enum-типы, 18 таблиц, индексы, дефолтные `site_settings`, бакет `company-logos` (только PNG/JPEG/WebP, ≤ 512 КБ, **SVG запрещён**).
2. `supabase/site/functions.sql` — хелперы, триггеры защиты (`profiles`, неизменяемый `audit_log`, версии вакансий, фильтр контактов, rate limits) и все privileged RPC (`security definer`, `set search_path = ''`).
3. `supabase/site/policies.sql` — отзыв прав по умолчанию, `ENABLE ROW LEVEL SECURITY` на всех 18 таблицах, явные политики и политики Storage.
4. `supabase/site/auth.sql` — расширение `site.profiles`, таблицы `staff_invites` и `employer_requests`, усиление триггеров регистрации/защиты профиля, политики `employer` (только `draft`), RPC приглашений/согласий/удаления аккаунта и одноразовый `site.bootstrap_superadmin`.
5. *(Только для dev-базы, **НЕ для продакшена**)* `supabase/site/seed_dev.sql`.

## Обязательные настройки в Supabase Dashboard

1. **Exposed schemas** (`// VERIFY:` точное название в вашей версии Dashboard — *Project Settings → API → Exposed schemas* или *Integrations → Data API Settings*): добавьте `site`.
2. **Realtime**: включите `postgres_changes` для `site.deal_messages` (и при необходимости `site.reports`, `site.applications` для уведомлений в админке).
3. **MFA (TOTP)**: включите в *Authentication → Multi-Factor Authentication*. Для `admin` и `superadmin` на уровне базы требуется `aal2`.
4. **Первый `superadmin`**: зарегистрируйтесь через `/register`, подтвердите e-mail, затем выполните в SQL Editor (без JWT):
   ```sql
   select site.bootstrap_superadmin('owner@example.com');
   ```
   Повторный вызов вернёт ошибку `BOOTSTRAP_ALREADY_DONE`.

## Важные оговорки
- Триггер `site.trg_deal_message_filter` (ошибка `CONTACT_INFO_BLOCKED`) — **эвристика**, а не 100% гарантия против обхода фильтров. Об этом необходимо уведомить пользователей и юриста.
- Роли хранятся **только** в `site.profiles.role`, никогда в `user_metadata`.

## Запуск SQL-тестов безопасности (32 + 20 сценариев)

Тесты выполняются внутри `begin; ... rollback;` и не оставляют мусора в базе:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/site/tests/rls_security_tests.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/site/tests/auth_tests.sql
```

или через Supabase CLI:

```bash
supabase db query --local -f supabase/site/tests/rls_security_tests.sql
supabase db query --local -f supabase/site/tests/auth_tests.sql
```
