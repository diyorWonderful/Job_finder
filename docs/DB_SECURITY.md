# Безопасность базы данных (`site` schema)

Все таблицы сайта изолированы в схеме Postgres `site`. На каждой таблице включён `ROW LEVEL SECURITY`, роли хранятся только в `site.profiles.role` (никогда в `user_metadata`).

## Матрица доступа: таблица → кто что может

Обозначения: `—` нет прямого доступа; `S` SELECT; `I` INSERT; `U` UPDATE; `D` DELETE; `RPC` только через `security definer` функцию с проверками.

| Таблица | `anon` | `user` / `employer` | `editor` | `moderator` | `admin` (`aal2`) | `superadmin` (`aal2`) |
| --- | --- | --- | --- | --- | --- | --- |
| `site.profiles` | — | S/U свои (`display_name` only) | S все + MFA | S все + MFA | S все (`aal2`) | S все; `role` только `RPC set_user_role` |
| `site.companies` | S | S | S/I/U/D + MFA | S/I/U/D + MFA | S/I/U/D (`aal2`) | S/I/U/D (`aal2`) |
| `site.categories` | S | S | S/I/U/D + MFA | S/I/U/D + MFA | S/I/U/D (`aal2`) | S/I/U/D (`aal2`) |
| `site.tags` | S | S | S/I/U/D + MFA | S/I/U/D + MFA | S/I/U/D (`aal2`) | S/I/U/D (`aal2`) |
| `site.cities` | S | S | S/I/U/D + MFA | S/I/U/D + MFA | S/I/U/D (`aal2`) | S/I/U/D (`aal2`) |
| `site.vacancies` | S опубликованные, не просроченные, 18+ (или при `teen_stage_enabled`) | S публичные + свои (`owner_id`) | S/I/U все + MFA | S/I/U все + MFA | S/I/U все (`aal2`) | S/I/U; D только `RPC hard_delete_vacancy` |
| `site.vacancy_revisions` | — | — | S + MFA; восстановление `RPC` | S + MFA | S (`aal2`) | S (`aal2`) |
| `site.applications` | — | S/I свои; U только `withdrawn`; владелец вакансии S | S/U + MFA | S/U + MFA | S/U (`aal2`) | S/U (`aal2`) |
| `site.deals` | — | S только участник; изменения через `RPC` | S только если участник | S + MFA; статус через `RPC` | S (`aal2`) | S (`aal2`) |
| `site.deal_deadline_events` | — | S только участник | S только если участник | S + MFA | S (`aal2`) | S (`aal2`) |
| `site.deal_messages` | — | S/I только участник (эвристика контактов) | — (только участник) | только `RPC admin_read_deal_messages` (`aal2`, причина ≥ 10) | только `RPC admin_read_deal_messages` | только `RPC admin_read_deal_messages` |
| `site.reports` | — | S/I свои (лимит 10/ч) | S свои | S/U + MFA + `RPC resolve_report` | S/U (`aal2`) | S/U (`aal2`) |
| `site.sanctions` | — | S свои | — | S + `RPC apply_sanction/lift_sanction` | S + `RPC` (`aal2`) | S + `RPC` (`aal2`) |
| `site.faq_items` | S опубликованные | S опубликованные | S/I/U/D + MFA | S/I/U/D + MFA | S/I/U/D (`aal2`) | S/I/U/D (`aal2`) |
| `site.announcements` | S активные по дате | S активные по дате | S/I/U/D + MFA | S/I/U/D + MFA | S/I/U/D (`aal2`) | S/I/U/D (`aal2`) |
| `site.site_settings` | — | — | S + U (кроме опасных флагов) | S + U (кроме опасных флагов) | S + U (кроме опасных флагов) | S/I/U все, включая `LEGAL_REVIEWED`, `INDEXING_ENABLED`, `teen_stage_enabled`, `require_mfa_staff` |
| `site.site_settings_history` | — | — | — | — | S (`aal2`) | S (`aal2`) |
| `site.audit_log` | — | — | — | — | S (`aal2`), `RPC export_audit` | S (`aal2`), `RPC export_audit` |
| `storage.objects` (`company-logos`) | S | S | I/U/D (PNG/JPEG/WebP ≤ 512 КБ, без SVG) | I/U/D | I/U/D (`aal2`) | I/U/D (`aal2`) |

## Примечания по безопасности
1. **Функция определения роли** названа `site.get_current_role()` (а не `site.current_role()`), так как `CURRENT_ROLE` — зарезервированное ключевое слово в PostgreSQL.
2. **Неизменяемость `site.audit_log`:** триггер `trg_site_audit_log_immutable` отклоняет любой `UPDATE` и `DELETE` с кодом `AUDIT_LOG_IMMUTABLE` даже от владельца таблицы.
3. **Защита от эскалации ролей:** триггер `trg_site_profiles_protect` блокирует прямое изменение `role`, `banned`, `banned_until`, `ban_reason`. Смена роли возможна только через `site.set_user_role` (`superadmin` + `aal2`), смена собственной роли и понижение последнего `superadmin` заблокированы.
4. **MFA (`aal2`):** для ролей `admin` и `superadmin` всегда требуется `auth.jwt() ->> 'aal' = 'aal2'`; для `editor` и `moderator` — по флагу `site_settings.require_mfa_staff` (по умолчанию `true`). Для чтения переписки (`admin_read_deal_messages`) и раскрытия e-mail (`reveal_user_email`) `aal2` обязателен всегда.
5. **Фильтр контактов** (`trg_deal_message_filter`) является эвристической защитой, а не абсолютной гарантией.
