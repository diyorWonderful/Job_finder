# Безопасность базы данных: Cloud Firestore (`firestore.rules`, тариф Spark)

> Этот документ описывает текущие правила безопасности Firebase (ветка `feature/firebase-backend`, режим **Spark без Cloud Functions**). Старая матрица Supabase Postgres сохранена в истории git (`feature/admin-pro`) и будет перенесена в `docs/archive/supabase-site/` на этапе FB7.

Принцип правил: **всё запрещено по умолчанию (`allow read, write: if false`), разрешено только явно**.

---

## 1. Матрица доступа: коллекция → кто что может

Обозначения: `—` нет доступа; `G` `get`; `L` `list`; `R` `get`+`list`; `C` `create`; `U` `update`; `D` `delete`.

| Коллекция | `anon` | `user` | `employer` | `editor` | `moderator` | `admin` | `superadmin` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `users/{uid}` | — | G/C/U свой (`role`/`banned*` защищены, `role` только через валидный invite claim) | то же | R все + G/U свой | R все + бан строго ниже рангом | R все + `user→employer` при одобрении заявки | R все + смена чужой роли со счётчиком `superadminCount` |
| `usersPrivate/{uid}` | — | G/C/U/D свой | G/C/U/D свой | G/C/U/D свой | G/C/U/D свой | G чужого **только с `readRequests`** (`user_email`) | то же |
| `companies/{id}` | R | R | R | R/C/U | R/C/U | R/C/U/D | R/C/U/D |
| `catalog/{categories\|tags\|cities}` | R | R | R | R/C/U | R/C/U | R/C/U | R/C/U |
| `slugs/{slug}` | G | G | G/C (не забанен) | G/C/D | G/C/D | G/C/D | G/C/D |
| `vacancies/{id}` | G: `published`, `deleted_at==null`, не просрочено, `18+` (или `teen_stage_enabled`); L: `published`, `deleted_at==null`, `18+` *(срок дополнительно фильтруется на клиенте)* | то же | то же + свои `draft` (C/U) | R/C/U все | R/C/U все | R/C/U все | R/C/U/D все |
| `vacancies/{id}/revisions/{rev}` | — | — | C (своя правка, не забанен) | R/C | R/C | R/C | R/C/D |
| `applications/{uid}_{vacId}` | — | R/C свои (композитный ID, `rateLimits` 30с), U только `withdrawn` | то же + R/U на свои вакансии | R/C/U | R/C/U | R/C/U | R/C/U |
| `deals/{id}` | — | R/U только участник (дедлайн > now, подтверждает другая сторона) | то же + C (владелец) | то же | R/C/U (статус) | R/C/U | R/C/U |
| `deals/{id}/deadlineEvents/{ev}` | — | R/C только участник | то же | то же | R/C | R/C | R/C |
| `deals/{id}/messages/{msg}` | — | R/C только участник (не забанен, ≤ 2000, RE2-фильтр контактов) | то же | то же | R **только с `readRequests`** (`deal_messages`) | R **только с `readRequests`** | R **только с `readRequests`** |
| `reports/{id}` | — | R свои, C (`rateLimits` 60с, детали ≤ 500) | то же | то же | R/U все | R/U все | R/U все |
| `sanctions/{id}` | — | R свои | R свои | R свои | R/C/U (reason ≥ 10) | R/C/U | R/C/U |
| `staffInvites/{emailLower}` | — | G/U только свой подтверждённый `email_verified` в батче с `users/{uid}.role` | то же | то же | то же | R/C/U (роль строго ниже своей, срок ≤ 14 дн.) | R/C/U (`superadmin` только с `confirm_superadmin==true`) |
| `employerRequests/{id}` | — | R свои, C (`rateLimits` 300с) | то же | то же | R + U (`rejected`) | R + U (`approved`/`rejected`) | R + U |
| `faq/{id}` | R (`published==true`) | R | R | R/C/U | R/C/U | R/C/U/D | R/C/U/D |
| `announcements/{id}` | R (`active==true`) | R | R | R/C/U | R/C/U | R/C/U/D | R/C/U/D |
| `siteSettings/{key}` | R только `public` | R `public` | R `public` | R все, U некритичные | R все, U некритичные | R все, U некритичные | R/C/U все (включая `superadminCount`, `teen_stage_enabled`, `legal_reviewed`, `indexing_enabled`) |
| `siteSettingsHistory/{id}` | — | — | — | C | C | R/C | R/C |
| `auditLog/{id}` | — | C (`actor_id==uid`, `created_at==request.time`) | то же | C | C | R/C | R/C |
| `readRequests/{id}` | — | — | — | — | R свои, C (`reason ≥ 10`, только `deal_messages`) | R все, C (`deal_messages`/`user_email`) | R все, C |
| `rateLimits/{uid}` | — | G/C/U свой (`timestamp == request.time`) | то же | то же | то же | то же | то же |

---

## 2. Оценка стоимости `get()` / `exists()` / `getAfter()` (лимиты Firestore)

Лимиты Firebase Security Rules (`// VERIFY:` актуальные значения в документации):
- **10** вызовов на одиночный запрос чтения/записи (`get`/`exists`/`getAfter`);
- **20** вызовов на батч или транзакцию.

*(Firestore кэширует повторные чтения одного и того же пути внутри одного запроса.)*

| Операция | Оценка вызовов | В лимите? | Какие документы читаются |
| --- | --- | --- | --- |
| Публичное чтение вакансии `18+` | **0** | ✅ (0 ≤ 10) | `teenStageEnabled()` не вызывается из-за short-circuit `min_age >= 18` |
| Публичное чтение вакансии `< 18` | **2** (`exists` + `get`) | ✅ (2 ≤ 10) | `siteSettings/public` |
| Отправка сообщения в сделке | **3** (`exists` + `get` user, `get` deal) | ✅ (3 ≤ 10) | `users/{uid}`, `deals/{dealId}` |
| Чтение переписки модератором | **5** (`exists`+`get` user, `get` deal, до 2× `exists` `readRequests`) | ✅ (5 ≤ 10) | `users/{uid}`, `deals/{dealId}`, `readRequests/{id_b}` / `id_{b-1}` |
| Отправка жалобы с `rateLimits` | **4–5** (`exists`+`get` user, `getAfter`+`exists`+`get` rateLimits) | ✅ (5 ≤ 20 батч) | `users/{uid}`, `rateLimits/{uid}` |
| Принятие приглашения (`claim_staff_invite` батч) | **6–7** (`get`+`exists`+`getAfter` `staffInvites`, `getAfter` `users/{uid}`, `auditLog` 0) | ✅ (7 ≤ 20 батч) | `staffInvites/{email}`, `users/{uid}` |
| Смена роли `superadmin` со счётчиком | **5–6** (`exists`+`get` actor `users/{uid}`, `exists`+`get`+`getAfter` `superadminCount`) | ✅ (6 ≤ 20 транзакция) | `users/{actor}`, `siteSettings/superadminCount` |

---

## 3. Честные ограничения режима без Cloud Functions (тариф Spark)

1. **Нет серверных триггеров:** создание профиля, запись `revisions`, обновление `superadminCount` и `auditLog` выполняются клиентом в батче/транзакции под контролем Rules. При конкурентной смене ролей несколькими `superadmin` теоретически возможна гонка счётчика (закрывается в FB6).
2. **`readRequests` не доказывает факт чтения:** правила гарантируют, что модератор/админ не сможет прочитать чужую переписку или e-mail *без предварительной неизменяемой записи-обоснования* (за последние ~10–20 минут по двум бакетам `bucket` и `bucket - 1`), но не доказывают, что чтение действительно состоялось.
3. **Эвристический фильтр контактов (RE2):** регулярное выражение блокирует ссылки, `t.me/`, `@username`, телефоны, упоминания мессенджеров и запросы пароля/SMS-кода, но не способно перехватить все обфусцированные способы передачи контактов.
4. **Нет MFA (TOTP) на Spark:** `sign_in_second_factor` требует Identity Platform (тариф Blaze). Смягчающие меры: 30-минутный автовыход из админки, повторное подтверждение пароля перед опасными действиями (`reauthenticateWithPassword`), жёсткий аудит.
5. **Нет управления чужими аккаунтами Auth:** нельзя создать/удалить чужой Auth-аккаунт, мгновенно отозвать refresh token забаненного (`revokeRefreshTokens`) или отправить письмо-приглашение автоматически (админ копирует текст приглашения вручную). При этом бан в `users/{uid}` сразу блокирует запись/чтение защищённых коллекций в Firestore.
6. **Нет Storage на Spark:** загрузка файлов логотипов отключена (`STORAGE_DISABLED`); используются монограммы и валидируемые внешние `https://` URL (правило SVG не применяется, т. к. Storage не включён).
7. **Нет автопубликации по `scheduled_at`:** без Cloud Scheduler / Functions публикация выполняется вручную.
8. **Правила не фильтруют запросы:** каждый публичный запрос должен явно включать `status == 'published'`, `deleted_at == null`, `min_age >= 18` (при выключенном teen-флаге) и проверку `valid_through` — иначе Firestore вернёт `permission-denied`.
9. **Все вызовы `get()` / `exists()` / `getAfter()` в Rules оплачиваются как чтения** из суточной квоты Spark.
10. **Нет каскадного удаления подколлекций:** при жёстком удалении вакансии `superadmin` удаляет документ вакансии и `slugs/{slug}`; очистка подколлекции `revisions` выполняется отдельно или вручную в консоли.
