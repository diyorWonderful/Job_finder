# Настройка Firebase (Spark, без Cloud Functions)

Этот документ описывает пошаговое подключение бесплатного тарифа **Firebase Spark** (Authentication + Cloud Firestore + Hosting) для сайта JobFinder.

> **Важно:** платные сервисы (Cloud Functions, Identity Platform MFA, Firebase Storage, внешние провайдеры App Check) **не включены** и не требуются для работы текущего варианта.
> **Секреты:** никогда не кладите файл `service_account` JSON, `private_key` или токены в репозиторий, `.env.local` или сборку `dist/`. Скрипт `scripts/check_env.mjs` аварийно остановит сборку при их обнаружении.

---

## 1. Настройка в консоли Firebase

1. Откройте <https://console.firebase.google.com/> и создайте (или выберите) проект.
2. **Authentication → Sign-in method:** включите провайдер **Email/Password**. *(Остальные провайдеры не нужны.)*
   - Рекомендуется включить защиту от перебора адресов (*Email enumeration protection*, `// VERIFY:` точное расположение в *Authentication → Settings → User actions*).
3. **Authentication → Settings → Authorized domains:** добавьте ваш домен сайта (и `localhost` для локальной разработки).
4. **Cloud Firestore:** нажмите *Create database* → выберите **Start in production mode** → укажите регион ближе к пользователям (например, `eur3` или `europe-west1`).
5. **Project Settings → General → Your apps → Web (`</>`):** зарегистрируйте веб-приложение и скопируйте публичные значения:
   - `apiKey` → `VITE_FIREBASE_API_KEY`
   - `authDomain` → `VITE_FIREBASE_AUTH_DOMAIN`
   - `projectId` → `VITE_FIREBASE_PROJECT_ID`
   - `appId` → `VITE_FIREBASE_APP_ID`
   - `messagingSenderId` → `VITE_FIREBASE_MESSAGING_SENDER_ID` *(опционально)*

> Публичный web-конфиг виден в браузере — это нормально для Firebase. Реальную защиту данных обеспечивают правила **`firestore.rules`**.

---

## 2. Локальные переменные окружения

Создайте файл `.env.local` в корне проекта (он в `.gitignore`, не коммитится) по образцу `.env.example`:

```dotenv
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...firebaseapp.com
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_APP_ID=1:...:web:...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_USE_EMULATORS=false
```

Для локального запуска с эмуляторами установите `VITE_USE_EMULATORS=true` (работает только в `import.meta.env.DEV`, порты `9099` и `8080`).

---

## 3. Установка `firebase-tools`, вход и привязка проекта (на вашем компьютере)

```powershell
# Установка CLI (требуется Node.js LTS)
npm install -g firebase-tools

# Вход в аккаунт Google
firebase login

# Привязка локального каталога к вашему проекту (заменит плейсхолдер в .firebaserc)
firebase use --add
```

---

## 4. Первый `superadmin` и начальные документы (вручную в консоли)

На тарифе Spark нет серверного RPC `bootstrap_superadmin`. Консоль Firebase обходит `firestore.rules`, поэтому первичная инициализация выполняется **один раз вручную** — точная схема проверяется автоматическим тестом `120. C12` в `tests/firestore.rules.test.ts`:

1. Откройте *Firebase Console → Authentication → Users* и создайте или зарегистрируйте аккаунт владельца, **подтвердите почту** и скопируйте `UID` и точный `email`.
2. В *Firestore Database* создайте следующие 5 документов (в точности с указанными типами полей):
   - **`siteSettings/public`** (читает любой посетитель и `/status`):
     - `ok`: `true` (boolean)
     - `teen_stage_enabled`: `false` (boolean)
     - `allowed_logo_domains`: `[]` (array of strings — пока Storage выключен, используются монограммы; домены добавляются сюда только решением владельца)
   - **`siteSettings/superadminCount`**:
     - `count`: `1` (number / int)
     - `target_uid`: `"<UID владельца>"` (string)
     - `updated_at`: текущий `timestamp`
   - **`users/<UID владельца>`**:
     - `role`: `"superadmin"` (string)
     - `display_name`: `"<Имя без зарезервированных слов>"` (string, 1–60 символов; нельзя использовать `admin`, `moderator`, `support`, `jobfinder`, `админ`, `модератор`, `поддержка`, `администрация`)
     - `banned`: `false` (boolean)
     - `banned_until`: `null`
     - `ban_reason`: `null`
     - `adult_confirmed_at`: текущий `timestamp`
     - `terms_accepted_at`: текущий `timestamp`
     - `terms_version`: `"1.0"` (string)
     - `locale`: `"ru"` (string, `"ru"` или `"uz"`)
     - `account_status`: `"active"` (string)
     - `deletion_requested_at`: `null`
     - `created_at`: текущий `timestamp`
     - `updated_at`: текущий `timestamp`
   - **`publicProfiles/<UID владельца>`**:
     - `display_name`: `"<то же имя>"` (string)
     - `updated_at`: текущий `timestamp`
   - **`usersPrivate/<UID владельца>`**:
     - `uid`: `"<UID владельца>"` (string)
     - `email`: `"<email владельца>"` (string)
     - `email_normalized`: `"<email в нижнем регистре>"` (string)
     - `updated_at`: текущий `timestamp`

3. После этого владелец может войти на сайт, приглашать второго `superadmin` (через `staffInvites` + `auditLog` в батче, с недавним входом `auth_time <= 300с`), менять роли при `count >= 2`, а последнего оставшегося `superadmin` понизить или пометить на удаление нельзя.

---

## 5. Сборка и деплой (выполняет владелец)

```powershell
# Проверка переменных и сборка
npm run build

# Деплой хостинга, правил и индексов Firestore
firebase deploy --only hosting,firestore:rules,firestore:indexes
```

После деплоя откройте `https://<ваш-домен>/status` — должно отображаться **«настроено»**.

---

## 6. Заголовки безопасности и CSP

В `firebase.json` настроены:
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `X-Frame-Options: DENY`
- `Content-Security-Policy-Report-Only` — начните с него, проверьте в консоли браузера (DevTools → Console), нет ли блокировок запросов, затем переименуйте заголовок в `Content-Security-Policy`.

---

## 7. Лимиты бесплатного тарифа Spark (`// VERIFY:`)

Актуальные значения сверяйте в <https://firebase.google.com/pricing> и *Firebase Console → Usage and billing*:

- **Firestore (примерные суточные квоты Spark, `// VERIFY:`):**
  - Хранилище: ~1 GiB
  - Чтения документов: ~50 000 / день *(учитывается каждый `get()` / `exists()` / `getAfter()` в Security Rules!)*
  - Записи документов: ~20 000 / день
  - Удаления документов: ~20 000 / день
- **Hosting (`// VERIFY:`):** ~10 GB хранилища, ~360 MB/день передачи.
- **Authentication Email/Password (`// VERIFY:`):** базовая аутентификация бесплатна на Spark в стандартных лимитах.

### Что делать, если квота Spark закончится
1. Запросы начнут возвращать ошибку `resource-exhausted` (на сайте переводится на понятное сообщение RU/UZ).
2. Проверьте *Usage → Firestore* в консоли: какие запросы читают больше всего.
3. Убедитесь, что все списки ограничены курсором и `limit(20–50)` (без чтения коллекций целиком), а дашборд использует `getCountFromServer()`.
4. Дождитесь сброса суточной квоты (тихоокеанское время, `// VERIFY:`) либо при росте трафика владелец может добровольно перейти на Blaze с лимитом бюджета.

---

## 8. Локальный запуск эмулятора и тестов правил

Эмулятор Firestore требует **Java** (`// VERIFY:` для свежих версий `firebase-tools` обычно Java 21+; у вас установлена Java 25 LTS).

```powershell
# Установка Java (если нужно на другом ПК)
# winget install --id EclipseAdoptium.Temurin.21.JDK -e   # // VERIFY: точный ID пакета в winget

# Запуск тестов Security Rules
npm run test:rules
```
