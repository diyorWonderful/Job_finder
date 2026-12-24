# План миграции JobFinder с Supabase на Firebase (FB0)

> Статус: **черновик FB0 — ожидание ответов владельца** перед началом FB1.
> Ветка: `feature/firebase-backend` (ответвлена от `feature/admin-pro`). Код на этом этапе не изменяется.

---

## 1. Цели и жёсткие рамки

- **Сохранить интерфейс и поведение:** главная с 3D, `/jobs`, `/jobs/:slug`, страницы авторизации (`/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`), кабинет (`/account*`), сделки (`/deals*`), `/status` и админ-панель (`/admin/*`) остаются визуально и функционально прежними.
- **Запрещённые папки:** `src/three/`, `src/sections/`, `src/motion/`, `src/styles/` **не изменяются**.
- **Бюджет начального бандла `/`:** текущая база `dist/assets/index-*.js` — **`383.01 kB` (`117.36 kB` gzip)**. Рост не должен превышать **`+0.50 kB` gzip**. Firebase SDK подключается только лениво (динамический `import()`), модульный tree-shakable API (`firebase/app`, `firebase/auth`, `firebase/firestore`, при включении `firebase/storage`), без `firebase/compat`.
- **Секреты и модель доверия:** в репозитории, `.env.local`, `.env.example` и `dist/` запрещены `service_account` JSON, приватные ключи (`private_key`, `-----BEGIN PRIVATE KEY-----`) и токены. Web-конфиг Firebase (`VITE_FIREBASE_*`) публичен по своей природе; реальную защиту данных обеспечивают исключительно **Firestore Security Rules** (и `storage.rules`, если Storage включён).
- **Посетитель не видит технических терминов:** при `not_configured` / `misconfigured` показывается дружелюбный экран `FeatureSoon` без слов `Firebase`, `Firestore`, `ключ`, `VITE_`. Диагностика — только в `DEV` / `?debug=1` для staff и на `/status` в кратком виде.
- **Возраст и формулировки:** платформа по умолчанию **18+** (`teenStageEnabled = false`), дата рождения не собирается. Запрещено писать «безопасно для детей» и «соответствует закону».
- **Непроверенные API Firebase** при реализации помечаются `// VERIFY:` со ссылкой на документацию `firebase.google.com/docs` и безопасным fallback.
- **Деплой:** `firebase deploy` агент не запускает — владелец выполняет команды сам.

---

## 2. Таблица 1. Соответствие таблиц Supabase (`site.*`) → коллекций Firestore

| Было (Supabase Postgres, схема `site`) | Станет (Cloud Firestore) | Ключевые изменения / примечания |
| --- | --- | --- |
| `site.profiles` (публичные поля) | `users/{uid}` | **Без e-mail.** Содержит `displayName`, `role`, `locale`, `banned`, `bannedUntil`, `banReason`, `adultConfirmedAt`, `termsAcceptedAt`, `termsVersion`, `accountStatus`, `deletionRequestedAt`, `createdAt`, `updatedAt`, `lastSeenAt`. |
| `site.profiles` / `auth.users.email` (приватные поля) | `usersPrivate/{uid}` | Хранит `email`, `emailNormalized`, служебные пометки. Читают только владелец и `admin+` (при наличии записи-обоснования в `readRequests` для чтения чужого e-mail). |
| `site.companies` | `companies/{id}` | Поля: `name`, `website`, `logoUrl` (только `https://`), `verified`, `verificationStatus`, `verificationNote`, timestamps. |
| `site.categories` | `catalog/categories` | Словарь/массив элементов в одном документе для минимизации чтений на Spark (либо подколлекция `catalog/categories/items`, если список вырастет > 500 КБ). |
| `site.tags` | `catalog/tags` | Аналогично: единый документ `items[]` (slug, `name_ru`, `name_uz`). |
| `site.cities` | `catalog/cities` | Аналогично: единый документ `items[]` (slug, `name_ru`, `name_uz`). |
| `site.vacancies` | `vacancies/{id}` + `slugs/{slug}` | Добавляется массив `searchTokens[]` (нормализованные слова + транслит RU/Latn/UZ). Отдельная коллекция `slugs/{slug}` гарантирует уникальность slug в транзакции. |
| `site.vacancy_revisions` | `vacancies/{id}/revisions/{revId}` | Подколлекция снимков версий (лимит 50 хранится клиентской очисткой при создании новой версии; в FB6 — серверным триггером). |
| `site.applications` | `applications/{applicantUid_vacancyId}` | Составной ID `applicantUid_vacancyId` гарантирует правило «один отклик на вакансию» без уникального индекса Postgres. |
| `site.deals` | `deals/{id}` | Денормализация `participantUids: [applicantUid, ownerUid]`, `vacancyId`, `vacancyTitleRu/Uz`, `vacancySlug`, `applicantName` для проверки прав в Rules без лишних `get()` и уменьшения числа чтений. |
| `site.deal_deadline_events` | `deals/{id}/deadlineEvents/{eventId}` | Подколлекция неизменяемых событий по срокам (только `create` участником в батче со сделкой). |
| `site.deal_messages` | `deals/{id}/messages/{msgId}` | Подколлекция переписки (`senderId`, `body` ≤ 2000, `createdAt == request.time`). `update`/`delete` запрещены. |
| `site.reports` | `reports/{id}` | Жалобы (`reporterId`, `targetType`, `targetId`, `reason`, `details` ≤ 500, `status`, `severity`, `resolution`, `resolvedBy`, `resolvedAt`). |
| `site.sanctions` | `sanctions/{id}` | Предупреждения и блокировки (`userId`, `kind`, `reason`, `expiresAt`, `liftedAt`, `liftedBy`, `liftReason`, `reportId`). |
| `site.faq_items` | `faq/{id}` | Вопросы/ответы (`question_ru/uz`, `answer_ru/uz`, `sortOrder`, `published`). |
| `site.announcements` | `announcements/{id}` | Системные объявления (`text_ru/uz`, `level`, `active`, `startsAt`, `endsAt`). |
| `site.site_settings` | `siteSettings/{key}` | Ключи настроек, включая `siteSettings/public` (публичный документ для проверки `/status`) и `siteSettings/superadminCount` (защита последнего `superadmin`). |
| `site.site_settings_history` | `siteSettingsHistory/{id}` | Неизменяемый журнал изменений настроек (append-only, пишется в батче с изменением `siteSettings`). |
| `site.audit_log` | `auditLog/{id}` | Append-only журнал аудита (`actorId == request.auth.uid`, `createdAt == request.time`). `update`/`delete` запрещены всем. |
| `site.staff_invites` | `staffInvites/{emailLower}` | ID документа = нормализованный e-mail в нижнем регистре (`email_normalized`). Один активный инвайт на адрес. |
| `site.employer_requests` | `employerRequests/{id}` | Заявки на роль работодателя (`userId`, `companyName`, `website`, `details`, `status`, `reviewedBy`, `reviewedAt`, `reviewNote`). |
| *(новое в Firestore)* | `readRequests/{id}` | Неизменяемая запись-обоснование (`staffUid`, `targetType: 'deal_messages' \| 'user_email'`, `targetId`, `reason` ≥ 10 символов, `createdAt == request.time`) — обязательна перед чтением чужой переписки или e-mail. |
| *(новое в Firestore)* | `rateLimits/{uid}` | Хранит `lastApplicationAt`, `lastReportAt`, `lastEmployerRequestAt` для проверки интервалов в Security Rules (`request.time > resource.data.last* + duration.value(...)`). |
| `storage.objects` (`company-logos`) | Storage `companyLogos/{companyId}/{file}` *(опционально)* | Только PNG/JPEG/WebP ≤ 512 КБ, SVG запрещён. Если Storage не включён на тарифе Spark — монограммы + внешний `https://` URL. |

---

## 3. Таблица 2. Соответствие SQL RPC и триггеров → Firebase

Обозначения:
- **Spark** — реализуется без серверного кода через Firestore Security Rules + атомарные `writeBatch` / `runTransaction` на клиенте.
- **Ослаблено** — работает на Spark с описанным ограничением (полная атомарность возможна только в **FB6 / Cloud Functions**).
- **Blaze (FB6)** — требует Cloud Functions / Admin SDK / Identity Platform.

### 3.1. SQL-функции (RPC)

| Supabase RPC | Firebase (Spark, FB1–FB5) | Статус без Cloud Functions | Firebase (Blaze, опц. FB6) |
| --- | --- | --- | --- |
| `create_deal(p_application)` | Транзакция/батч: `applications/{id}` → `deals/{newId}` с `participantUids` + `deadlineEvents` + `auditLog`. Rules проверяют, что вызывающий — владелец вакансии или `staff` и отклик существует. | **Spark** | Callable `createDeal` |
| `propose_deadline(p_deal, p_deadline)` | Батч: update `deals/{id}` (`deadlineAt > request.time`, `deadlineProposedBy = auth.uid`, `deadlineConfirmed = false`) + create `deals/{id}/deadlineEvents/{ev}`. | **Spark** | Без изменений или callable |
| `confirm_deadline(p_deal)` | Батч: update `deals/{id}` (`deadlineConfirmed = true`) + create `deadlineEvents/{ev}`. Rules проверяют `resource.data.deadlineProposedBy != request.auth.uid`. | **Spark** | Без изменений или callable |
| `set_deal_status(p_deal, p_status)` | Батч: update `deals/{id}` (допустимые переходы проверяются в Rules) + create `deadlineEvents`/`auditLog`. | **Spark** | Без изменений или callable |
| `admin_read_deal_messages(p_deal, p_reason)` | 2 шага: (1) create `readRequests/{reqId}` (`reason ≥ 10`, `staffUid == uid`, `createdAt == request.time`) + `auditLog`; (2) чтение `deals/{id}/messages` с проверкой в Rules `exists(readRequests/...)` за последние 10 минут. | **Ослаблено** *(Rules не доказывают факт чтения, а запрещают чтение без записи-обоснования)* | Callable `adminReadMessages` (атомарное чтение + аудит) |
| `list_profiles_admin()` | Запрос к `users` (курсорная пагинация, без e-mail) + при необходимости замаскированный e-mail (чтение `usersPrivate` только `admin+` и маскировка на клиенте). | **Ослаблено** *(полная маскировка на сервере недоступна без Functions; в `users` e-mail отсутствует)* | Callable `listProfilesAdmin` |
| `reveal_user_email(p_user, p_reason)` | 2 шага: (1) create `readRequests/{reqId}` (`targetType: 'user_email'`, `reason ≥ 10`) + `auditLog`; (2) чтение `usersPrivate/{p_user}`. | **Ослаблено** *(для `admin+` с `readRequests`; клиент технически видит e-mail после получения документа)* | Callable `revealUserEmail` |
| `set_user_role(p_user, p_role, p_reason)` | Транзакция: update `users/{p_user}.role` + обновление `siteSettings/superadminCount` (если меняется статус `superadmin`) + create `auditLog`. Rules: только `superadmin`, не себе, проверка `getAfter(superadminCount) >= 1`. | **Ослаблено** *(при конкурентной смене ролей счётчик зависит от транзакций; нет custom claims)* | Callable `setUserRole` + custom claims |
| `apply_sanction(p_user, p_kind, p_reason, p_expires_at, p_report_id)` | Батч: create `sanctions/{id}` + update `users/{p_user}` (`banned`, `bannedUntil`, `banReason`) + create `auditLog`. Rules: `moderator+`, не против равной/высшей роли. | **Ослаблено** *(нельзя мгновенно отозвать чужой refresh token Auth)* | Callable `applySanction` + `revokeRefreshTokens` |
| `lift_sanction(p_sanction, p_reason)` | Батч: update `sanctions/{id}` (`liftedAt`, `liftedBy`, `liftReason`) + update `users/{p_user}` (`banned: false`) + create `auditLog`. | **Spark** | Callable `liftSanction` |
| `resolve_report(p_report, ...)` | Батч: update `reports/{id}` (`status`, `resolution`, `resolvedBy`, `resolvedAt`) + create `auditLog`. Rules: `moderator+`. | **Spark** | Callable `resolveReport` |
| `restore_vacancy_revision(p_vacancy, p_version)` | Транзакция: чтение `vacancies/{id}/revisions/{ver}`, update `vacancies/{id}`, create новой ревизии + `auditLog`. Rules: `editor+`. | **Spark** | Без изменений |
| `bulk_set_vacancy_status(p_ids, p_status)` | `writeBatch` (чанки ≤ 100 операций с учётом лимита Firestore 500 записей на батч) + запись в `auditLog`. Rules проверяют каждую вакансию. | **Spark** | Callable для больших объёмов |
| `hard_delete_vacancy(p_vacancy, p_reason)` | Транзакция/батч: delete `vacancies/{id}` + delete `slugs/{slug}` + create `auditLog` (`reason ≥ 10`). Rules: только `superadmin`. Подколлекция `revisions` удаляется постранично клиентом. | **Ослаблено** *(Firestore не делает каскадное удаление подколлекций автоматически)* | Callable с рекурсивным удалением |
| `export_audit(p_from, p_to)` | Чтение `auditLog` с фильтрами по `createdAt` (курсор + лимит) + create записи об экспорте в `auditLog` + формирование CSV на клиенте. | **Spark** | Callable с лимитом выгрузки |
| `security_overview()` | Параллельные агрегации `getCountFromServer()` по `users`, `sanctions`, `auditLog`/`readRequests` за 30 дней без чтения полных коллекций. | **Ослаблено** *(счётчик `staff_with_mfa_count` недоступен без Admin SDK / Identity Platform)* | Callable `securityOverview` |
| `bootstrap_superadmin(p_email)` | **Нет RPC:** владелец вручную меняет `users/{uid}.role = 'superadmin'` и `siteSettings/superadminCount.count = 1` в консоли Firebase (консоль обходит Rules). | **Spark (ручной разовый шаг)** | Не требуется |
| `create_staff_invite(p_email, p_role, p_days)` | Батч: create `staffInvites/{emailLower}` (`expiresAt ≤ request.time + 14d`, `role` строго ниже роли вызывающего, для `superadmin` — флаг подтверждения) + create `auditLog`. | **Ослаблено** *(автоматическое письмо не отправляется — админ копирует текст приглашения)* | Callable + Trigger Email |
| `revoke_staff_invite(p_id)` | Батч: update `staffInvites/{emailLower}` (`revokedAt = request.time`) + create `auditLog`. | **Spark** | Callable |
| `claim_staff_invite()` | Атомарный батч: update `users/{uid}.role = invite.role` + update `staffInvites/{emailLower}` (`usedAt = request.time`, `usedBy = uid`) + create `auditLog`. Rules проверяют: `token.email.lower() == emailLower`, `email_verified == true`, не использован, не отозван, не просрочен, и `getAfter()`. | **Spark** | Callable |
| `request_employer_access(p_company, p_website, p_details)` | Батч: create `employerRequests/{id}` + update `rateLimits/{uid}.lastEmployerRequestAt`. | **Ослаблено** *(одна активная заявка контролируется через предсказуемый doc ID или вспомогательный документ `employerRequestActive/{uid}`)* | Callable |
| `review_employer_request(p_id, p_decision, p_note)` | Батч: update `employerRequests/{id}`, при одобрении update `users/{userId}.role = 'employer'` + create `companies/{newId}` (`verificationStatus: 'pending'`) + `auditLog`. Rules: `admin+` для одобрения, `moderator+` для отклонения. | **Spark** | Callable |
| `accept_terms(p_version, p_adult)` | Update `users/{uid}` (`adultConfirmedAt`, `termsAcceptedAt`, `termsVersion`). Rules запрещают снятие/подмену полей роли и требуют `p_adult == true`. | **Spark** | Без изменений |
| `request_account_deletion()` | Батч: update `users/{uid}` (`accountStatus = 'pending_deletion'`, `deletionRequestedAt = request.time`) + `auditLog`. Rules запрещают для последнего `superadmin`. | **Ослаблено** *(не скрывает автоматически старые опубликованные вакансии владельца без отдельного батча/Functions)* | Callable + авто-архивация |
| `cancel_account_deletion()` | Update `users/{uid}` (`accountStatus = 'active'`, `deletionRequestedAt = null`). | **Spark** | Без изменений |

### 3.2. SQL-триггеры

| Supabase триггер | Эквивалент в Firebase (Spark) | Ограничение |
| --- | --- | --- |
| `trg_handle_new_auth_user` | Клиентский шаг после регистрации / первого входа: создание `users/{uid}` (`role == 'user'`, `banned == false`) и `usersPrivate/{uid}`. Rules запрещают любую другую роль при создании. | Если пользователь прервал вкладку сразу после `createUserWithEmailAndPassword`, профиль создаётся при следующем входе. |
| `trg_protect_profile_columns` | Firestore Rules: `request.resource.data.diff(resource.data).affectedKeys().hasAny(['role','banned','bannedUntil','banReason','accountStatus'])` запрещено для не-привилегированных записей. | — |
| `trg_audit_log_immutable` | Firestore Rules: `allow update, delete: if false;` на `auditLog/{id}` и `readRequests/{id}`. | Владелец проекта в консоли Firebase технически имеет полный доступ. |
| `trg_vacancy_revision` | Клиентский `writeBatch` при сохранении вакансии записывает снимок в `vacancies/{id}/revisions/{ver}`. | Невозможно принудительно ограничить до 50 без очистки клиентом или Cloud Functions. |
| `trg_site_settings_audit` | Клиентский `writeBatch`: update `siteSettings/{key}` + create `siteSettingsHistory/{id}` + `auditLog/{id}` с проверкой через `getAfter()`. | — |
| `trg_deal_message_filter` | RE2-регулярное выражение в Firestore Rules на `request.resource.data.body` (`matches(...)` запрещает ссылки, `@username`, телефоны, названия мессенджеров, запросы паролей/кодов) + клиентская предвалидация с кодом `CONTACT_INFO_BLOCKED`. | **Эвристика**, как и в Postgres. Лимиты синтаксиса и размера RE2 в Rules требуют проверки (`// VERIFY:`). |
| `trg_application_guard` | Составной ID `applications/{applicantUid_vacancyId}` + Rules: проверка `notBanned()`, `accountStatus == 'active'`, вакансия опубликована и не просрочена + `rateLimits/{uid}`. | — |
| `trg_report_rate_limit` | Rules на `reports/{id}` требуют обновления `rateLimits/{uid}.lastReportAt` в том же батче с проверкой `request.time > resource.data.lastReportAt + duration.value(...)`. | Для простоты на Spark используется минимальный интервал между жалобами (например, 60 с), а не скользящее окно «10 в час». |
| `trg_set_updated_at` | Rules требуют `updatedAt == request.time` (`serverTimestamp()`). | — |

---

## 4. Таблица 3. Разделы админки, страницы и инфраструктура

| Файл / раздел | Что меняется при переходе на Firebase |
| --- | --- |
| `src/lib/supabase.ts` → **`src/lib/firebase.ts`** | Ленивый singleton с динамическим `import('firebase/app')`, `firebase/auth`, `firebase/firestore` (и `firebase/storage`, если включён), подключение к эмуляторам при `import.meta.env.DEV && VITE_USE_EMULATORS === 'true'`. |
| `src/lib/backendStatus.ts` | Проверка `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` (+ опционально `STORAGE_BUCKET`, `MESSAGING_SENDER_ID`). Без импорта SDK. |
| `src/lib/authStore.ts` | Подписка на `onAuthStateChanged`, чтение роли только из `users/{uid}` (никогда из токена/`localStorage`), поддержка `reauthenticateWithCredential` (для чувствительных действий без MFA) и опционального MFA (если включён Identity Platform). |
| `src/lib/dbErrors.ts` | Маппинг кодов Firebase Auth (`auth/invalid-credential`, `auth/too-many-requests`, `auth/email-already-in-use` и др.) и Firestore (`permission-denied`, `unauthenticated`, `not-found`, `resource-exhausted`, `unavailable`) + доменных кодов на RU/UZ. |
| `src/types/db.ts` | Адаптация полей (`Timestamp` ↔ ISO/Date конвертер в одном месте), добавление `searchTokens`, `participantUids`, `readRequests`, `superadminCount`. |
| `src/api/auth.ts` | Email/password Auth, `sendEmailVerification`, `sendPasswordResetEmail`, `updatePassword`, `deleteUser`, `users`/`usersPrivate`, `staffInvites`, `employerRequests`, согласия и удаление аккаунта. |
| `src/api/vacancies.ts` | Курсорная пагинация (`startAfter`), поиск через `searchTokens` + `array-contains-any` (≤ 30) + клиентская дофильтрация, уникальность `slugs/{slug}` в транзакции, ревизии, `bulkUpdateVacancyStatus`, опциональный Storage / URL-логотипы. |
| `src/api/applications.ts` | Составной ID `applicantUid_vacancyId`, `rateLimits/{uid}`, запросы с `where`/`orderBy` по составным индексам. |
| `src/api/deals.ts` | Денормализованные сделки, `deadlineEvents`, `messages`, `onSnapshot` с отпиской и паузой при скрытой вкладке (+ запасной опрос), `readRequests` для модераторов. |
| `src/api/reports.ts` | Создание жалоб с `rateLimits/{uid}`, модерация батчами с `auditLog`. |
| `src/api/admin.ts` | `AdminDashboard` (`getCountFromServer()` без полного чтения коллекций), `AdminCompanies`, `AdminUsers` (маскировка e-mail + `readRequests`), `AdminContent` (`faq`, `announcements`, `catalog`), `AdminSettings` (`siteSettings` + история), `AdminAuditLog` (курсор + CSV). |
| `src/pages/admin/AdminMfaGate.tsx` и `RouteGuards.tsx` | Если Identity Platform / MFA включён — проверка `sign_in_second_factor`; если нет (Spark) — повторное подтверждение пароля (`reauthenticateWithCredential`) перед опасными действиями и 30-минутный автовыход. |
| `src/pages/admin/*` (все 10 разделов) | Без изменения дизайна и без 3D/WebGL; подключение к новому `src/api/*`, батчи с `auditLog`, честное отображение ограничений режима без Functions. |
| `src/components/Header.tsx` | Замена проверки ключа `sb-*-auth-token` на проверку локального признака сессии Firebase Auth (`// VERIFY:` хранилище Firebase Auth по умолчанию — IndexedDB `firebaseLocalStorageDb` или собственный лёгкий флаг `jf_auth_hint`, без импорта Firebase SDK в начальный бандл!). |
| `src/pages/StatusPage.tsx` | Лёгкий проверочный запрос чтения `siteSettings/public` вместо `categories`; классификация ошибок `permission-denied`, `not-found`, `unavailable`, `network_error`. |
| `scripts/check_env.mjs` | Проверка `VITE_FIREBASE_*` с маскировкой значений; **падение сборки** при обнаружении признаков `service_account`, `private_key`, `-----BEGIN PRIVATE KEY-----` в env или в `src/`. |
| `vite.config.ts` | Замена чанка `vendor-supabase` на ленивые чанки `vendor-firebase` (не загружаются на `/`). |
| `firebase.json`, `.firebaserc`, `firestore.rules`, `firestore.indexes.json`, `storage.rules` | Новые конфиги Firebase (Hosting SPA + security headers + `Content-Security-Policy-Report-Only` + эмуляторы + правила + индексы). |
| `supabase/site/*` | В этапе FB7 переносится в `docs/archive/supabase-site/` с пометкой «не используется», зависимость `@supabase/supabase-js` удаляется. |

---

## 5. Анализ безопасности: Spark (без Functions) vs Blaze (с Functions)

### 5.1. Что надёжно реализуется Security Rules на Spark
- Запрет самоповышения роли и правки `banned*` / `accountStatus` через `diff().affectedKeys()`.
- Полная неизменяемость `auditLog`, `readRequests` и `siteSettingsHistory` (`allow update, delete: if false`).
- Атомарное принятие приглашения персонала (`staffInvites/{emailLower}`) одним батчем с проверкой `email_verified == true`, совпадения e-mail, срока ≤ 14 дней, неиспользованности и `getAfter()`.
- Уникальность отклика (`applications/{applicantUid_vacancyId}`) и уникальность `slug` (`slugs/{slug}`) через транзакцию.
- Эвристическая блокировка контактов в `deals/{id}/messages` через RE2 regex в Rules (`// VERIFY:` синтаксис и ограничения длины).
- Базовая защита от спама откликами/жалобами через `rateLimits/{uid}` и `request.time`.
- Принудительная запись обоснования (`readRequests`, ≥ 10 символов) перед чтением чужой переписки или чужого e-mail.
- Защита от понижения последнего `superadmin` через `siteSettings/superadminCount` и `getAfter()`.
- Фильтрация публичных вакансий по статусу, сроку действия и `minAge` (при `teenStageEnabled == false` скрыты `< 18`).

### 5.2. Что невозможно или ослаблено без Cloud Functions (честный список и безопасный fallback)
1. **Нет серверных триггеров:** создание профиля, запись `revisions`, обновление `superadminCount` и `auditLog` инициирует клиент в транзакции/батче. При ошибке клиента операция просто отклоняется правилами, однако при конкурентной смене ролей несколькими `superadmin` теоретически возможна гонка счётчика (закрывается в FB6).
2. **Невозможно доказать факт чтения документа:** запись в `readRequests` обязательна перед чтением переписки/e-mail, но Rules не могут криптографически подтвердить, что сотрудник действительно выполнил `get` после создания записи (закрывается callable-функцией в FB6).
3. **Нет управления чужими аккаунтами Firebase Auth:** нельзя из админки создать/удалить чужой Auth-аккаунт, принудительно разлогинить чужую сессию (`revokeRefreshTokens`), сбросить чужой MFA или автоматически отправить письмо-приглашение. **Fallback:** админ копирует текст приглашения вручную; сброс MFA — только через консоль Firebase; бан блокирует все операции в Firestore, даже пока старый ID-токен жив.
4. **Нет автопубликации по расписанию (`scheduledAt`):** без Cloud Functions / Cloud Scheduler вакансии публикуются вручную (автопубликация — только FB6).
5. **Нет полнотекстового поиска:** Firestore не поддерживает `ILIKE` / full-text. **Fallback:** массив `searchTokens[]` + `array-contains-any` (≤ 30 значений) + клиентская дофильтрация.
6. **MFA (TOTP) для персонала:** в Firebase TOTP MFA требует включения *Firebase Authentication with Identity Platform* (тариф Blaze, `// VERIFY:` актуальные условия в консоли). **Fallback без Blaze:** короткий автовыход (30 мин) + обязательное повторное подтверждение пароля (`reauthenticateWithCredential`) перед опасными действиями; честно фиксируется в `docs/DB_SECURITY.md`.
7. **Firebase Storage (загрузка логотипов):** в новых проектах Firebase включение Cloud Storage может требовать привязки карты / тарифа Blaze (`// VERIFY:` в консоли). **Fallback без Storage:** монограммы компаний + валидируемый внешний `https://` URL (загрузка файлов отключается флагом).
8. **Удаление аккаунта:** клиент вызывает `deleteUser()` после повторного входа; каскадная очистка подколлекций и старых вакансий не выполняется автоматически (применяется мягкое удаление до ручной очистки или FB6).
9. **Квоты бесплатного тарифа Spark:** необходимо минимизировать чтения (`getCountFromServer()`, курсорная пагинация, объединённый `catalog/*`, денормализация `deals`). Актуальные суточные лимиты Spark сверяются по документации Firebase (`// VERIFY:`) в `docs/FIREBASE_SETUP.md`.

---

## 6. Порядок этапов миграции

1. **FB0 (текущий):** аудит Supabase, `docs/FIREBASE_PLAN.md`, вопросы владельцу, **остановка**.
2. **FB1:** `src/lib/firebase.ts`, обновление `backendStatus.ts`, `check_env.mjs`, `/status`, `firebase.json`, `.firebaserc`, `docs/FIREBASE_SETUP.md`.
3. **FB2:** модель данных `src/types/db.ts`, переписывание `src/api/*`, `dbErrors.ts`, индексы `firestore.indexes.json`.
4. **FB3:** `firestore.rules`, `storage.rules` (если Storage включён), ≥ 40 тестов Security Rules на `@firebase/rules-unit-testing` + **остановка**.
5. **FB4:** авторизация, профили, `usersPrivate`, согласия 18+, приём приглашений, лёгкий session hint в шапке.
6. **FB5:** перенос всех разделов админки на батчи/транзакции, `count()`, `readRequests`, `docs/ADMIN_GUIDE.md`.
7. **FB6 *(необязательный, только после явного подтверждения тарифа Blaze)*:** `functions/` (Admin SDK, custom claims, атомарное чтение переписки, автопубликация, Trigger Email).
8. **FB7:** удаление `@supabase/supabase-js` и `src/lib/supabase.ts`, перенос `supabase/site/` в `docs/archive/supabase-site/`, финальные документы (`DB_SECURITY.md`, `OPEN_QUESTIONS.md`, `README.md`), сборка, тесты, проверка чанков и регрессии 3D.

---

## 7. Вопросы владельцу (требуются до старта FB1)

1. **Тариф Firebase Blaze (привязка карты с лимитом бюджета):** **да** или **нет**? *(По умолчанию планируем бесплатный Spark без Cloud Functions; этап FB6 — только при «да».)*
2. **Загрузка логотипов компаний в Firebase Storage:** **да** или **нет**? *(Если «нет» или Storage недоступен на Spark — оставляем монограммы и внешний `https://` URL, загрузку файлов отключаем флагом.)*
3. **Двухфакторная защита (TOTP MFA) для персонала:** **да** или **нет**? *(В Firebase TOTP MFA требует Identity Platform / Blaze; `// VERIFY:` актуальные условия в консоли. При «нет» делаем повторный ввод пароля перед опасными действиями и 30-минутный автовыход.)*
4. **Нужен ли английский язык интерфейса (`en`)**, или оставляем **RU / UZ**?
5. **Кто будет первым `superadmin`** *(e-mail в чат присылать не нужно — достаточно написать «владелец»)*? После регистрации и подтверждения почты владелец один раз выставит `users/{uid}.role = 'superadmin'` вручную в консоли Firebase.
