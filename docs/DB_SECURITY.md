# Безопасность базы данных: Cloud Firestore (`firestore.rules`, FB3b, тариф Spark)

> Этот документ описывает усиленные правила безопасности Firebase (ветка `feature/firebase-backend`, этап **FB3b**, режим **Spark без Cloud Functions**). Старая матрица Supabase Postgres сохранена в истории git (`feature/admin-pro`) и будет перенесена в `docs/archive/supabase-site/` на этапе FB7.

Принцип правил: **запрет по умолчанию (`allow read, write: if false`), белые списки полей (`keys().hasOnly` / `diff().affectedKeys().hasOnly`), валидация типов/длин/перечислений и обязательный аудит в том же батче для опасных действий**.

---

## 1. Матрица доступа: коллекция → кто что может

Обозначения: `—` нет доступа; `G` `get`; `L` `list`; `R` `get`+`list`; `C` `create`; `U` `update`; `D` `delete`.

| Коллекция | `anon` | `user` | `employer` | `editor` | `moderator` | `admin` | `superadmin` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `users/{uid}` | — | G/C (18+ декларация, `display_name` 1–60, `role=='user'`) / U свой (`role`/`banned*` защищены) | то же | R все + G/U свой | R все + бан строго ниже рангом (`auditLog` в батче) | R все + `user→employer` (`auditLog` в батче) | R все + смена чужой роли со счётчиком `superadminCount` + `auditLog` в батче |
| `usersPrivate/{uid}` | — | G/C/U/D свой (`email == token.email`, `hasOnly`) | то же | то же | то же | G чужого **только с `readRequests`** (`user_email`) | то же |
| `companies/{id}` | R (публичные поля + `owner_id`) | R | R | R/C/U (`hasOnly`, без внутренних заметок) | R/C/U | R/C/U/D | R/C/U/D |
| `companiesPrivate/{id}` | — | — | — | R/C/U | R/C/U | R/C/U/D | R/C/U/D |
| `catalog/{categories\|tags\|cities}` | R | R | R | R/C/U (`items.size() <= 500`) | R/C/U | R/C/U | R/C/U |
| `slugs/{slug}` | G | G | G/C только вместе с вакансией в том же батче (`^[a-z0-9-]{3,80}$`) | G/C/D | G/C/D | G/C/D | G/C/D |
| `vacancies/{id}` | G: `published`, `deleted_at==null`, не просрочено, `18+` (или `teen_stage_enabled`); L: `published`, `deleted_at==null`, `18+` | то же | то же + свои `draft`/`submitted` (C/U, своя компания, слаг в батче) | R/C/U все (публикация, архив) | R/C/U все | R/C/U все | R/C/U/D все |
| `vacancies/{id}/revisions/{rev}` | — | — | C только для своей вакансии (`getAfter` родителя, `hasOnly`) | R/C | R/C | R/C | R/C/D |
| `applications/{uid}_{vacId}` | — | R/C свои (вакансия `published` и активна, `owner_id` совпадает, `applicant!=owner`, `rateLimits` 120с), U: `withdrawn` | то же + R/U на свои (`new→viewed→accepted/rejected`) | **—** | R/U все (таблица переходов) | R/U все | R/U все |
| `deals/{appId}` | — | R/U только участник (строгие переходы; исполнитель `in_progress→delivered`) | то же + C из `accepted` отклика (`dealId==appId`, `[applicant,owner]`, `rateLimits` 30с; `delivered→closed`) | то же | R/C/U (переходы, отмена из активных) | R/C/U | R/C/U |
| `deals/{id}/deadlineEvents/{ev}` | — | R/C только участник (`hasOnly`) | то же | то же | R/C | R/C | R/C |
| `deals/{id}/messages/{msg}` | — | R/C только участник (не забанен, ≤ 2000, `(?is)` RE2-фильтр, `rateLimits` 3с) | то же | то же | R **только с `readRequests`** (`deal_messages`) | R **только с `readRequests`** | R **только с `readRequests`** |
| `reports/{id}` | — | R свои, C (`target_type`/`reason` enum, без `severity`/`resolved_*`, `rateLimits` 60с) | то же | то же | R/U (`status`/`resolution`/`resolved_*`/`updated_at`) | R/U | R/U |
| `sanctions/{id}` | — | R свои | то же | то же | R/C/U (`auditLog` в батче; нельзя снять санкцию более высокой роли; нельзя менять `reason`) | R/C/U | R/C/U |
| `staffInvites/{emailLower}` | — | G/U только свой подтверждённый `email_verified`, **только повышение роли** (для `superadmin` + счётчик) | то же | то же | то же | R/C/U (lowercase ID, `auditLog` в батче, роль строго ниже своей, ≤ 14 дн.) | R/C/U (`superadmin` только с `confirm_superadmin==true`) |
| `employerRequests/{id}` | — | R свои, C (`rateLimits` 300с) | то же | то же | R + U (`rejected`) | R + U (`approved`/`rejected`) | R + U |
| `faq/{id}` | R (`published==true`) | R | R | R/C/U (`hasOnly`) | R/C/U | R/C/U/D | R/C/U/D |
| `announcements/{id}` | R (`active==true`) | R | R | R/C/U (`hasOnly`) | R/C/U | R/C/U/D | R/C/U/D |
| `siteSettings/{key}` | R только `public` | R `public` | R `public` | R все (**запись запрещена**) | R все (**запись запрещена**) | R все, U некритичные (+ `auditLog` в батче) | R/C/U все (+ `auditLog`; `superadminCount` только вместе со сменой роли `superadmin`!) |
| `siteSettingsHistory/{id}` | — | — | — | — | — | R/C (`hasOnly`) | R/C |
| `auditLog/{id}` | — | — | — | C (`actor_role==myRole()`, `hasOnly`, append-only) | C | R/C | R/C |
| `readRequests/{uid_type_id_bucket}` | — | — | — | — | R свои, C (текущий bucket, `reason` 10–500, `auditLog` в батче, `deal_messages`) | R все, C (`deal_messages`/`user_email`) | R все, C |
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
| Отправка сообщения в сделке (`rateLimits` 3с) | **6** | ✅ (6 ≤ 20 батч) | `users/{uid}`, `deals/{dealId}`, `rateLimits/{uid}` (`get`+`getAfter`) |
| Чтение переписки модератором | **5** | ✅ (5 ≤ 10) | `users/{uid}`, `deals/{dealId}`, до 2× `readRequests/{id_b}` / `id_{b-1}` |
| Создание отклика (`vacancies` + `rateLimits` 120с) | **7–9** | ✅ (≤ 20 батч) | `users/{uid}`, `vacancies/{id}`, (если `<18`: `siteSettings/public`), `rateLimits/{uid}` |
| Создание сделки из принятого отклика | **6–7** | ✅ (≤ 20 батч) | `users/{uid}`, `applications/{appId}`, `rateLimits/{uid}` |
| Создание вакансии работодателем + слаг | **6–7** | ✅ (≤ 20 батч) | `users/{uid}`, `companies/{cid}`, `slugs/{slug}` (`existsAfter`+`getAfter`), `vacancies/{id}` (`existsAfter`+`getAfter`) |
| Принятие обычного инвайта (`claim`) | **5–6** | ✅ (≤ 20 батч) | `staffInvites/{email}`, `users/{uid}` (`getAfter`) |
| Принятие `superadmin` инвайта + счётчик | **7–8** | ✅ (≤ 20 батч) | `staffInvites/{email}`, `users/{uid}`, `siteSettings/superadminCount` |
| Смена роли `superadmin` + счётчик + `auditLog` | **8–9** | ✅ (≤ 20 батч) | `users/{actor}`, `users/{target}`, `siteSettings/superadminCount`, `auditLog/{auditId}` |

---

## 3. Честные ограничения режима без Cloud Functions и остаточные риски

1. **Возраст 18+ (`adult_confirmed_at`) — самодекларация:** правила проверяют наличие метки времени `adult_confirmed_at == request.time` и `terms_accepted_at == request.time` при создании профиля, но технически не могут верифицировать реальный возраст пользователя.
2. **Эвристический фильтр контактов (`hasContactOrSecret`, RE2 `(?is)`):** ловит ссылки, `t.me/`, `wa.me/`, `@username`, кириллические и узбекские варианты (`телеграм`, `тг`, `ватсап`, `вацап`, `вайбер`, `инстаграм`, `парол`, `смс-код`), переносы строк, CRLF, табуляции и верхний регистр. Однако **обход через пробелы между буквами (`т е л е г р а м`), символы нулевой ширины (ZWSP) и замену кириллических/латинских омоглифов (homoglyphs) остаётся возможным** без серверной модерации.
3. **Риск исчерпания бесплатной квоты Spark и рекомендация по App Check:** каждый вызов `get()` / `exists()` / `getAfter()` в Security Rules оплачивается как чтение документа из суточной квоты Spark. Злоумышленник может слать автоматические запросы (в том числе отклонённые правилами после чтения `users/{uid}`). **Рекомендация:** включить **Firebase App Check** (но только после явного решения владельца, так как внешние провайдеры и настройка требуют отдельного подтверждения).
4. **`readRequests` не доказывает факт чтения:** правила гарантируют, что чтение чужой переписки или e-mail невозможно без предварительной неизменяемой записи-обоснования за текущее/предыдущее 10-минутное окно, но не доказывают, что сотрудник реально прочёл документ.
5. **Нет серверных триггеров:** создание профиля, ревизии, `superadminCount` и `auditLog` инициирует клиент в атомарном батче под контролем Rules.
6. **Нет MFA (TOTP) на Spark:** `sign_in_second_factor` требует Identity Platform (тариф Blaze). Смягчающие меры: 30-минутный автовыход из админки, `reauthenticateWithPassword` перед опасными действиями, обязательный батч-аудит.
7. **Нет управления чужими аккаунтами Auth:** нельзя создать/удалить чужой Auth-аккаунт, мгновенно отозвать refresh token забаненного (`revokeRefreshTokens`) или отправить письмо-приглашение автоматически.
8. **Нет Firebase Storage на Spark:** загрузка логотипов отключена (`STORAGE_DISABLED`); используются монограммы и валидируемые внешние `https://` URL.
9. **Нет автопубликации по `scheduled_at` и каскадного удаления подколлекций:** выполняются вручную или на этапе FB6 (Blaze / Cloud Functions).
10. **`valid_through` в `vacancies`:** проверяется строго на `allow get` и фильтруется клиентом на `allow list` (иначе рассинхрон часов клиента/сервера вызывает ложные `permission-denied`).
