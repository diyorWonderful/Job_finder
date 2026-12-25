# Безопасность базы данных: Cloud Firestore (`firestore.rules`, FB3c, тариф Spark)

> Этот документ описывает усиленные правила безопасности Firebase (ветка `feature/firebase-backend`, этап **FB3c**, режим **Spark без Cloud Functions**). Старая матрица Supabase Postgres сохранена в истории git (`feature/admin-pro`) и будет перенесена в `docs/archive/supabase-site/` на этапе FB7.

Принцип правил: **запрет по умолчанию (`allow read, write: if false`), белые списки полей (`keys().hasOnly` / `diff().affectedKeys().hasOnly`), валидация типов/длин/перечислений, недавний вход `recentAuth()` (`auth_time <= 300s`) для привилегированных операций, форматный фильтр контактов (без ложных срабатываний на суммы и даты) и обязательный батч-аудит для опасных действий**.

---

## 1. Матрица доступа: коллекция → кто что может

Обозначения: `—` нет доступа; `G` `get`; `L` `list`; `R` `get`+`list`; `C` `create`; `U` `update`; `D` `delete`.

| Коллекция | `anon` | `user` | `employer` | `editor` | `moderator` | `admin` | `superadmin` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `publicProfiles/{uid}` | — | R все (`signedIn`), C/U/D свой (`display_name` 1–60, без зарезервированных слов) | то же | то же | то же | то же | то же |
| `users/{uid}` | — | G/C (18+ декларация, `display_name` без зарезервированных слов, `role=='user'`) / U свой (`adult_confirmed_at` неизменяем; `terms_*` не обнуляются) | то же | G/U **только свой** (`get`/`list` чужих закрыты) | R все + бан строго ниже рангом (**`recentAuth()`** + `auditLog`) | R все + `user→employer` (**`recentAuth()`** + `auditLog`) | R все + смена чужой роли (**`recentAuth()`** + `superadminCount` + `auditLog`) |
| `usersPrivate/{uid}` | — | G/C/U/D свой (`email == token.email`, `hasOnly`) | то же | то же | то же | G чужого **только с `readRequests`** (`user_email`, **`recentAuth()`**) | то же |
| `companies/{id}` | R (публичные поля + `owner_id`) | R | R | R/C/U (`hasOnly`, **`logo_url` allowlist**, **`verified` менять нельзя**) | R/C/U (включая `verified`) | R/C/U/D | R/C/U/D |
| `companiesPrivate/{id}` | — | — | — | R/C/U | R/C/U | R/C/U/D | R/C/U/D |
| `catalog/{categories\|tags\|cities}` | R | R | R | R (**запись запрещена**) | R/C/U (`items.size() <= 200`, проверка границ) | R/C/U | R/C/U |
| `slugs/{slug}` | G | G | G/C только вместе с вакансией в том же батче (`^[a-z0-9-]{3,80}$`) | G/C/D | G/C/D | G/C/D | G/C/D |
| `vacancies/{id}` | G: `published`, `deleted_at==null`, не просрочено, `18+` (или `teen_stage_enabled`); L: `published`, `deleted_at==null`, `18+` | то же | то же + свои `draft`/`submitted` (C/U, своя компания, слаг в батче, `isValidVacancyFields`) | R/C/U все (строгий `hasOnly` + лимиты на `create` и `update`) | R/C/U все | R/C/U все | R/C/U/D все |
| `vacancies/{id}/revisions/{rev}` | — | — | C только для своей вакансии (`getAfter` родителя, `hasOnly`) | R/C | R/C | R/C | R/C/D |
| `applications/{uid}_{vacId}` | — | R/C свои (без денормализованных полей, вакансия активна, `owner_id` совпадает, `applicant!=owner`, `rateLimits` 120с), U: `withdrawn` | то же + R/U на свои (`new→viewed→accepted/rejected`) | **—** | R/U все | R/U все | R/U все |
| `deals/{appId}` | — | R/U только участник (строгие переходы; исполнитель `in_progress→delivered`) | то же + C из `accepted` отклика (без денормализованных полей, `vacancy_id` сверяется с откликом, `rateLimits` 30с; `delivered→closed`) | то же | R/C/U | R/C/U | R/C/U |
| `deals/{id}/deadlineEvents/{ev}` | — | R/C только участник (`hasOnly`) | то же | то же | R/C | R/C | R/C |
| `deals/{id}/messages/{msg}` | — | R/C только участник и **только в статусах `negotiating\|in_progress\|delivered`** (≤ 2000, форматный RE2-фильтр, `rateLimits` 3с) | то же | то же | R **только с `readRequests`** (`deal_messages` + открытая жалоба) | R **только с `readRequests`** (`deal_messages`, жалоба опционально) | R **только с `readRequests`** |
| `reports/{id}` | — | R свои, C (`target_type`/`reason` enum, без `severity`/`resolved_*`, `rateLimits` 60с) | то же | то же | R/U (`status`/`resolution`/`resolved_*`/`updated_at`) | R/U | R/U |
| `sanctions/{id}` | — | R свои | то же | то же | R/C/U (**`recentAuth()`**, цель существует и ниже рангом, `lifted_*`/`lift_reason` = `null` при создании, `auditLog` в батче; нельзя менять `reason` или снимать вышестоящую) | R/C/U | R/C/U |
| `staffInvites/{emailLower}` | — | G/U свой подтверждённый `email_verified`, **только повышение роли** (для `superadmin`: **`recentAuth()`** + счётчик) | то же | то же | то же | R/C/U (**`recentAuth()`**, lowercase ID, `auditLog` в батче, роль ниже своей, ≤ 14 дн.) | R/C/U (`superadmin` только с `confirm_superadmin==true`) |
| `employerRequests/{id}` | — | R свои, C (`reviewed_*` отсутствуют или `null`, `rateLimits` 300с) | то же | то же | R + U (`rejected`) | R + U (`approved`/`rejected`) | R + U |
| `faq/{id}` | R (`published==true`) | R | R | R (**запись запрещена**) | R/C/U (`ru/uz` лимиты, `sort_order is int`) | R/C/U/D | R/C/U/D |
| `announcements/{id}` | R (`active==true`) | R | R | R (**запись запрещена**) | R/**U** (**создание запрещено**) | R/C/U/D | R/C/U/D |
| `siteSettings/{key}` | R только `public` | R `public` | R `public` | R все (**запись запрещена**) | R все (**запись запрещена**) | R все, U некритичные (**`recentAuth()`** + `auditLog`) | R/C/U все (**`recentAuth()`** + `auditLog`; `superadminCount` только вместе со сменой роли) |
| `siteSettingsHistory/{id}` | — | — | — | — | — | R/C (**`recentAuth()`**, `hasOnly`) | R/C |
| `auditLog/{id}` | — | — | — | C (`actor_role==myRole()`, `hasOnly`, append-only) | C | R/C | R/C |
| `readRequests/{uid_type_id_bucket}` | — | — | — | — | R свои, C (**`recentAuth()`**, **`report_id` на `open\|in_review` жалобу**, `auditLog` в батче) | R все, C (**`recentAuth()`**, `deal_messages`/`user_email`, `auditLog` в батче) | R все, C |
| `rateLimits/{uid}` | — | G/C/U свой (`hasOnly` 5 меток времени, `== request.time`) | то же | то же | то же | то же | то же |

---

## 2. Таблица стоимости `get()` / `exists()` / `getAfter()` (лимиты Firestore)

Лимиты Firebase Security Rules (`// VERIFY:` актуальные значения в документации):
- **10** вызовов на одиночный запрос;
- **20** вызовов на батч или транзакцию.

*(Firestore кэширует повторные чтения одного и того же пути в рамках одного запроса.)*

| Операция | Оценка уникальных вызовов | В лимите? | Читаемые пути |
| --- | --- | --- | --- |
| Публичное чтение вакансии `18+` | **0** | ✅ (0 ≤ 10) | Short-circuit пропускает `teenStageEnabled()` |
| Создание/обновление `publicProfiles/{uid}` | **0** | ✅ (0 ≤ 10) | Проверка только по `request.auth.uid` и `isValidDisplayName` |
| Отправка сообщения в сделке (`rateLimits` 3с + статус) | **6** | ✅ (6 ≤ 20 батч) | `users/{uid}`, `deals/{dealId}` (кэшируется для `participant_uids` и `status`), `rateLimits/{uid}` (`get`+`getAfter`) |
| Чтение переписки модератором | **5** | ✅ (5 ≤ 10) | `users/{uid}`, `deals/{dealId}`, до 2× `readRequests/{id_b}` / `id_{b-1}` |
| `moderator` создание `readRequests` (`deal_messages`) + `auditLog` | **3–5** | ✅ (≤ 20 батч) | `users/{mod}`, `reports/{report_id}`, (если жалоба на `message`: `deals/{d}/messages/{m}`), `auditLog/{audit_id}` |
| Создание компании с `logo_url: null` | **1** | ✅ (1 ≤ 10) | `users/{uid}` (short-circuit пропускает `siteSettings/public`) |
| Создание компании с `logo_url: 'https://...'` | **2** | ✅ (2 ≤ 10) | `users/{uid}`, `siteSettings/public` (`allowed_logo_domains`) |
| Создание санкции (`sanctions`) + `auditLog` | **3–4** | ✅ (≤ 20 батч) | `users/{actor}`, `users/{target}` (`exists`+`get`), `auditLog/{audit_id}` |
| Создание отклика (`vacancies` + `rateLimits` 120с) | **7–9** | ✅ (≤ 20 батч) | `users/{uid}`, `vacancies/{id}`, (если `<18`: `siteSettings/public`), `rateLimits/{uid}` |
| Создание сделки из принятого отклика | **6–7** | ✅ (≤ 20 батч) | `users/{uid}`, `applications/{appId}`, `rateLimits/{uid}` |
| Создание вакансии работодателем + слаг | **6–7** | ✅ (≤ 20 батч) | `users/{uid}`, `companies/{cid}`, `slugs/{slug}` (`existsAfter`+`getAfter`), `vacancies/{id}` (`existsAfter`+`getAfter`) |
| Принятие обычного инвайта (`claim`) | **5–6** | ✅ (≤ 20 батч) | `staffInvites/{email}`, `users/{uid}` (`getAfter`) |
| Принятие `superadmin` инвайта + счётчик | **7–8** | ✅ (≤ 20 батч) | `staffInvites/{email}`, `users/{uid}`, `siteSettings/superadminCount` |
| Смена роли `superadmin` + счётчик + `auditLog` | **8–9** | ✅ (≤ 20 батч) | `users/{actor}`, `users/{target}`, `siteSettings/superadminCount`, `auditLog/{auditId}` |

---

## 3. Честные ограничения режима без Cloud Functions и остаточные риски

1. **Эвристический фильтр контактов (`hasContactOrSecret`, RE2 `(?is)`):** использует форматную проверку номеров (`+...`, `998...`, `XX XXX XX XX`, `7/8 (XXX) XXX-XX-XX`) вместо «8 цифр подряд», поэтому суммы (`10 000 000 сум`), даты (`25.12.2026`, `2026-12-25`), версии и артикулы проходят без ложных срабатываний. Однако **остаются обходимыми**: пробелы между буквами (`т е л е г р а м`), невидимые символы нулевой ширины (ZWSP), омоглифы кириллицы/латиницы и запись цифр словами (`девять ноль...`).
2. **Фильтр зарезервированных слов в `display_name`:** RE2-проверка без учёта регистра блокирует прямые подстроки (`admin`, `moderator`, `support`, `jobfinder`, `админ`, `модератор`, `поддержка`, `администрация`), но не защищает от омоглифов и разрядки пробелами.
3. **Ограничения CEL на проверку списков:** в Firestore Security Rules нет циклов (`.all()`), поэтому для `vacancies.tags`, `vacancies.search_tokens` и `catalog.items` проверяются `size()` и граничные элементы (`[0]` и `[size()-1]`). Повреждённый элемент в середине списка клиент должен валидировать отдельно.
4. **Контракт `recentAuth()` (`auth_time <= 300s`):** для смены ролей, приглашений, принятия `superadmin`-инвайта, записи `siteSettings`/`siteSettingsHistory`, создания `readRequests`, банов и санкций правила проверяют свежесть входа по claim `auth_time` (`// VERIFY:` поведение claim на живом проекте после `reauthenticateWithCredential()` + `getIdToken(true)`).
5. **Возраст 18+ (`adult_confirmed_at`) — самодекларация:** технически правила фиксируют метку времени при создании профиля, но не подтверждают реальный возраст.
6. **Риск исчерпания бесплатной квоты Spark и App Check:** каждый `get()` / `exists()` / `getAfter()` в Security Rules оплачивается как чтение документа. **Рекомендация:** рассмотреть включение **Firebase App Check** (только после явного решения владельца).
7. **Нет MFA (TOTP) на Spark:** `sign_in_second_factor` требует Identity Platform (тариф Blaze). Смягчение на Spark: суженные права `editor` (без списка `users`, без записи `faq`/`catalog`/`announcements`, без смены `companies.verified`), `recentAuth()` (5 минут) и обязательная ссылка на открытую жалобу для модератора при чтении переписки.
8. **`readRequests` не доказывает факт чтения:** гарантируется лишь наличие неизменяемого обоснования за текущее/предыдущее 10-минутное окно (и для модератора — открытой жалобы `open`/`in_review` по той же сделке или её сообщению).
9. **Нет Firebase Storage на Spark:** загрузка логотипов отключена; `logo_url` по умолчанию `null` (монограммы) либо строго из allowlist `siteSettings/public.allowed_logo_domains`.
10. **Нет серверных триггеров и автопубликации:** создание `publicProfiles`, ревизий, `superadminCount` и `auditLog` инициирует клиент в атомарном батче под контролем Rules; автопубликация по `scheduled_at` и каскадное удаление подколлекций возможны на этапе FB6 (Blaze / Cloud Functions).
11. **`valid_through` в `vacancies`:** проверяется строго на `allow get` и фильтруется клиентом на `allow list` (защита от рассинхрона часов).
