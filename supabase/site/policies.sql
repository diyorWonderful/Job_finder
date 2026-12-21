-- =============================================================================
-- JobFinder Site — Row Level Security Policies & Storage Policies (`site`)
-- =============================================================================
-- Run AFTER supabase/site/schema.sql and supabase/site/functions.sql.
-- Rules:
--   - Deny by default: REVOKE ALL then minimal explicit GRANTs.
--   - Enable RLS on EVERY table in `site`.
--   - Never use deprecated `auth.role()`; always use `to anon` / `to authenticated`.
--   - Wrap auth/helper calls in `(select ...)` for per-statement caching.
--   - No direct staff SELECT on `site.deal_messages` (must use audited RPC).
--   - No client INSERT/UPDATE/DELETE on `site.audit_log`.
-- =============================================================================

-- 1. Reset table grants to least privilege
revoke all on all tables in schema site from public, anon, authenticated;

-- Public readable tables
grant select on
  site.companies,
  site.categories,
  site.tags,
  site.cities,
  site.vacancies,
  site.faq_items,
  site.announcements
to anon, authenticated;

-- Authenticated operational tables (strictly gated by RLS below)
grant select, update on site.profiles to authenticated;
grant insert, update, delete on site.companies, site.categories, site.tags, site.cities, site.faq_items, site.announcements to authenticated;
grant insert, update on site.vacancies to authenticated;
grant select on site.vacancy_revisions to authenticated;
grant select, insert, update on site.applications to authenticated;
grant select on site.deals, site.deal_deadline_events to authenticated;
grant select, insert on site.deal_messages to authenticated;
grant select, insert, update on site.reports to authenticated;
grant select on site.sanctions to authenticated;
grant select, insert, update on site.site_settings to authenticated;
grant select on site.site_settings_history to authenticated;
grant select on site.audit_log to authenticated;

-- 2. Enable RLS on all 18 tables
alter table site.profiles enable row level security;
alter table site.companies enable row level security;
alter table site.categories enable row level security;
alter table site.tags enable row level security;
alter table site.cities enable row level security;
alter table site.vacancies enable row level security;
alter table site.vacancy_revisions enable row level security;
alter table site.applications enable row level security;
alter table site.deals enable row level security;
alter table site.deal_deadline_events enable row level security;
alter table site.deal_messages enable row level security;
alter table site.reports enable row level security;
alter table site.sanctions enable row level security;
alter table site.faq_items enable row level security;
alter table site.announcements enable row level security;
alter table site.site_settings enable row level security;
alter table site.site_settings_history enable row level security;
alter table site.audit_log enable row level security;

-- =============================================================================
-- 3. TABLE POLICIES
-- =============================================================================

-- ---- site.profiles ----
drop policy if exists profiles_select_own on site.profiles;
create policy profiles_select_own on site.profiles
  for select to authenticated
  using (id = (select auth.uid()));

drop policy if exists profiles_select_staff on site.profiles;
create policy profiles_select_staff on site.profiles
  for select to authenticated
  using ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)));

drop policy if exists profiles_update_own on site.profiles;
create policy profiles_update_own on site.profiles
  for update to authenticated
  using (id = (select auth.uid()) and not (select site.is_banned((select auth.uid()))))
  with check (id = (select auth.uid()));
-- Note: role/banned/banned_until/ban_reason edits are blocked by trg_site_profiles_protect

-- ---- site.companies ----
drop policy if exists companies_select_public on site.companies;
create policy companies_select_public on site.companies
  for select to anon, authenticated
  using (true);

drop policy if exists companies_write_staff on site.companies;
create policy companies_write_staff on site.companies
  for all to authenticated
  using ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)))
  with check ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)));

-- ---- site.categories / site.tags / site.cities ----
drop policy if exists categories_select_public on site.categories;
create policy categories_select_public on site.categories
  for select to anon, authenticated using (true);
drop policy if exists categories_write_staff on site.categories;
create policy categories_write_staff on site.categories
  for all to authenticated
  using ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)))
  with check ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)));

drop policy if exists tags_select_public on site.tags;
create policy tags_select_public on site.tags
  for select to anon, authenticated using (true);
drop policy if exists tags_write_staff on site.tags;
create policy tags_write_staff on site.tags
  for all to authenticated
  using ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)))
  with check ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)));

drop policy if exists cities_select_public on site.cities;
create policy cities_select_public on site.cities
  for select to anon, authenticated using (true);
drop policy if exists cities_write_staff on site.cities;
create policy cities_write_staff on site.cities
  for all to authenticated
  using ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)))
  with check ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)));

-- ---- site.vacancies ----
-- Public sees ONLY published, non-deleted, non-expired, scheduled-due, age-gated vacancies
drop policy if exists vacancies_select_public on site.vacancies;
create policy vacancies_select_public on site.vacancies
  for select to anon, authenticated
  using (
    status = 'published'
    and deleted_at is null
    and (valid_through is null or valid_through >= now())
    and (scheduled_at is null or scheduled_at <= now())
    and (min_age >= 18 or (select site.get_setting_bool('teen_stage_enabled', false)))
  );

drop policy if exists vacancies_select_owner on site.vacancies;
create policy vacancies_select_owner on site.vacancies
  for select to authenticated
  using (owner_id = (select auth.uid()));

drop policy if exists vacancies_select_staff on site.vacancies;
create policy vacancies_select_staff on site.vacancies
  for select to authenticated
  using ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)));

drop policy if exists vacancies_insert_staff on site.vacancies;
create policy vacancies_insert_staff on site.vacancies
  for insert to authenticated
  with check ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)));

drop policy if exists vacancies_update_staff on site.vacancies;
create policy vacancies_update_staff on site.vacancies
  for update to authenticated
  using ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)))
  with check ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)));
-- No DELETE policy: hard deletion only via site.hard_delete_vacancy RPC (superadmin + AAL2 + reason)

-- ---- site.vacancy_revisions ----
drop policy if exists vacancy_revisions_select_staff on site.vacancy_revisions;
create policy vacancy_revisions_select_staff on site.vacancy_revisions
  for select to authenticated
  using ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)));

-- ---- site.applications ----
drop policy if exists applications_select_own on site.applications;
create policy applications_select_own on site.applications
  for select to authenticated
  using (applicant_id = (select auth.uid()));

drop policy if exists applications_select_vacancy_owner on site.applications;
create policy applications_select_vacancy_owner on site.applications
  for select to authenticated
  using (
    exists (
      select 1 from site.vacancies v
      where v.id = vacancy_id and v.owner_id = (select auth.uid())
    )
  );

drop policy if exists applications_select_staff on site.applications;
create policy applications_select_staff on site.applications
  for select to authenticated
  using ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)));

drop policy if exists applications_insert_own on site.applications;
create policy applications_insert_own on site.applications
  for insert to authenticated
  with check (
    applicant_id = (select auth.uid())
    and not (select site.is_banned((select auth.uid())))
    and exists (
      select 1 from site.vacancies v
      where v.id = vacancy_id
        and v.status = 'published'
        and v.deleted_at is null
        and (v.valid_through is null or v.valid_through >= now())
        and (v.scheduled_at is null or v.scheduled_at <= now())
        and (v.min_age >= 18 or (select site.get_setting_bool('teen_stage_enabled', false)))
    )
  );

drop policy if exists applications_update_own_withdraw on site.applications;
create policy applications_update_own_withdraw on site.applications
  for update to authenticated
  using (applicant_id = (select auth.uid()))
  with check (applicant_id = (select auth.uid()) and status = 'withdrawn');

drop policy if exists applications_update_staff on site.applications;
create policy applications_update_staff on site.applications
  for update to authenticated
  using ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)))
  with check ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)));

-- ---- site.deals ----
drop policy if exists deals_select_participant on site.deals;
create policy deals_select_participant on site.deals
  for select to authenticated
  using ((select site.is_deal_participant(id)));

drop policy if exists deals_select_staff on site.deals;
create policy deals_select_staff on site.deals
  for select to authenticated
  using ((select site.has_role('moderator'::site.user_role)) and (select site.has_required_mfa(false)));
-- All deal mutations go strictly through RPCs (create_deal, propose_deadline, confirm_deadline, set_deal_status)

-- ---- site.deal_deadline_events ----
drop policy if exists deal_deadline_events_select_participant on site.deal_deadline_events;
create policy deal_deadline_events_select_participant on site.deal_deadline_events
  for select to authenticated
  using ((select site.is_deal_participant(deal_id)));

drop policy if exists deal_deadline_events_select_staff on site.deal_deadline_events;
create policy deal_deadline_events_select_staff on site.deal_deadline_events
  for select to authenticated
  using ((select site.has_role('moderator'::site.user_role)) and (select site.has_required_mfa(false)));

-- ---- site.deal_messages ----
-- STRICT: ONLY participants can read/write directly. Staff MUST use site.admin_read_deal_messages RPC.
drop policy if exists deal_messages_select_participant on site.deal_messages;
create policy deal_messages_select_participant on site.deal_messages
  for select to authenticated
  using ((select site.is_deal_participant(deal_id)));

drop policy if exists deal_messages_insert_participant on site.deal_messages;
create policy deal_messages_insert_participant on site.deal_messages
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and not (select site.is_banned((select auth.uid())))
    and (select site.is_deal_participant(deal_id))
  );

-- ---- site.reports ----
drop policy if exists reports_select_own on site.reports;
create policy reports_select_own on site.reports
  for select to authenticated
  using (reporter_id = (select auth.uid()));

drop policy if exists reports_select_staff on site.reports;
create policy reports_select_staff on site.reports
  for select to authenticated
  using ((select site.has_role('moderator'::site.user_role)) and (select site.has_required_mfa(false)));

drop policy if exists reports_insert_auth on site.reports;
create policy reports_insert_auth on site.reports
  for insert to authenticated
  with check (
    reporter_id = (select auth.uid())
    and not (select site.is_banned((select auth.uid())))
  );

drop policy if exists reports_update_moderator on site.reports;
create policy reports_update_moderator on site.reports
  for update to authenticated
  using ((select site.has_role('moderator'::site.user_role)) and (select site.has_required_mfa(false)))
  with check ((select site.has_role('moderator'::site.user_role)) and (select site.has_required_mfa(false)));

-- ---- site.sanctions ----
drop policy if exists sanctions_select_own on site.sanctions;
create policy sanctions_select_own on site.sanctions
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists sanctions_select_moderator on site.sanctions;
create policy sanctions_select_moderator on site.sanctions
  for select to authenticated
  using ((select site.has_role('moderator'::site.user_role)) and (select site.has_required_mfa(false)));
-- All sanction writes go strictly through site.apply_sanction / site.lift_sanction RPCs

-- ---- site.faq_items ----
drop policy if exists faq_items_select_public on site.faq_items;
create policy faq_items_select_public on site.faq_items
  for select to anon, authenticated
  using (published = true);

drop policy if exists faq_items_all_staff on site.faq_items;
create policy faq_items_all_staff on site.faq_items
  for all to authenticated
  using ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)))
  with check ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)));

-- ---- site.announcements ----
drop policy if exists announcements_select_public on site.announcements;
create policy announcements_select_public on site.announcements
  for select to anon, authenticated
  using (
    active = true
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at >= now())
  );

drop policy if exists announcements_all_staff on site.announcements;
create policy announcements_all_staff on site.announcements
  for all to authenticated
  using ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)))
  with check ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)));

-- ---- site.site_settings ----
drop policy if exists site_settings_select_staff on site.site_settings;
create policy site_settings_select_staff on site.site_settings
  for select to authenticated
  using ((select site.has_role('editor'::site.user_role)) and (select site.has_required_mfa(false)));

-- Sensitive flags (LEGAL_REVIEWED, INDEXING_ENABLED, teen_stage_enabled, require_mfa_staff) ONLY superadmin + AAL2
drop policy if exists site_settings_write_superadmin on site.site_settings;
create policy site_settings_write_superadmin on site.site_settings
  for all to authenticated
  using (
    (select site.has_role('superadmin'::site.user_role))
    and (select site.has_required_mfa(true))
  )
  with check (
    (select site.has_role('superadmin'::site.user_role))
    and (select site.has_required_mfa(true))
  );

drop policy if exists site_settings_write_editor_safe on site.site_settings;
create policy site_settings_write_editor_safe on site.site_settings
  for update to authenticated
  using (
    (select site.has_role('editor'::site.user_role))
    and (select site.has_required_mfa(false))
    and key not in ('LEGAL_REVIEWED', 'INDEXING_ENABLED', 'teen_stage_enabled', 'require_mfa_staff')
  )
  with check (
    (select site.has_role('editor'::site.user_role))
    and (select site.has_required_mfa(false))
    and key not in ('LEGAL_REVIEWED', 'INDEXING_ENABLED', 'teen_stage_enabled', 'require_mfa_staff')
  );

-- ---- site.site_settings_history ----
drop policy if exists site_settings_history_select_admin on site.site_settings_history;
create policy site_settings_history_select_admin on site.site_settings_history
  for select to authenticated
  using ((select site.has_role('admin'::site.user_role)) and (select site.has_required_mfa(true)));

-- ---- site.audit_log (strictly read-only for admin+ with AAL2) ----
drop policy if exists audit_log_select_admin on site.audit_log;
create policy audit_log_select_admin on site.audit_log
  for select to authenticated
  using ((select site.has_role('admin'::site.user_role)) and (select site.has_required_mfa(true)));

-- =============================================================================
-- 4. STORAGE POLICIES (`company-logos` bucket: PNG/JPEG/WebP ONLY, NO SVG)
-- =============================================================================
drop policy if exists company_logos_public_read on storage.objects;
create policy company_logos_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'company-logos');

drop policy if exists company_logos_staff_insert on storage.objects;
create policy company_logos_staff_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'company-logos'
    and (select site.has_role('editor'::site.user_role))
    and (select site.has_required_mfa(false))
    and name ~ '^[0-9a-fA-F\-]{36}/[0-9a-fA-F\-]{36}\.(png|jpg|jpeg|webp)$'
    and lower(name) !~ '\.svg$'
  );

drop policy if exists company_logos_staff_update on storage.objects;
create policy company_logos_staff_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'company-logos'
    and (select site.has_role('editor'::site.user_role))
    and (select site.has_required_mfa(false))
  )
  with check (
    bucket_id = 'company-logos'
    and (select site.has_role('editor'::site.user_role))
    and (select site.has_required_mfa(false))
    and name ~ '^[0-9a-fA-F\-]{36}/[0-9a-fA-F\-]{36}\.(png|jpg|jpeg|webp)$'
    and lower(name) !~ '\.svg$'
  );

drop policy if exists company_logos_staff_delete on storage.objects;
create policy company_logos_staff_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'company-logos'
    and (select site.has_role('editor'::site.user_role))
    and (select site.has_required_mfa(false))
  );
