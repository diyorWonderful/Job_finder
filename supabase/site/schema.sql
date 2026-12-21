-- =============================================================================
-- JobFinder Site — Isolated Postgres Schema (`site`)
-- =============================================================================
-- Order of execution:
--   1. supabase/site/schema.sql
--   2. supabase/site/functions.sql
--   3. supabase/site/policies.sql
--   (Optional dev-only: supabase/site/seed_dev.sql — NEVER run in production)
--
-- Isolation guarantee:
--   Nothing is created or modified in the `public` schema. All site tables,
--   enums, helper functions, triggers, and RPCs live inside `site`.
--   (Built-in Supabase objects touched: `auth.users` insert trigger in
--   functions.sql and `storage.buckets` / `storage.objects` for company logos.)
-- =============================================================================

create schema if not exists site;

-- Lock down schema by default, grant USAGE only so explicit table/function grants apply
revoke all on schema site from public, anon, authenticated;
grant usage on schema site to anon, authenticated, service_role;

-- =============================================================================
-- ENUMS
-- =============================================================================

do $$ begin
  create type site.user_role as enum (
    'user',
    'employer',
    'editor',
    'moderator',
    'admin',
    'superadmin'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type site.verification_status as enum (
    'none',
    'pending',
    'verified',
    'rejected'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type site.work_format as enum ('remote', 'office', 'hybrid');
exception when duplicate_object then null; end $$;

do $$ begin
  create type site.employment_type as enum ('full', 'part', 'project', 'internship');
exception when duplicate_object then null; end $$;

do $$ begin
  create type site.vacancy_status as enum ('draft', 'published', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type site.application_status as enum ('new', 'viewed', 'accepted', 'rejected', 'withdrawn');
exception when duplicate_object then null; end $$;

do $$ begin
  create type site.deal_status as enum ('negotiating', 'in_progress', 'delivered', 'closed', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type site.report_target_type as enum ('vacancy', 'message', 'user', 'deal');
exception when duplicate_object then null; end $$;

do $$ begin
  create type site.report_reason as enum ('contacts', 'prepayment', 'scam', 'harassment', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type site.report_status as enum ('open', 'in_review', 'resolved', 'dismissed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type site.report_severity as enum ('low', 'normal', 'high');
exception when duplicate_object then null; end $$;

do $$ begin
  create type site.sanction_kind as enum ('warning', 'temp_ban', 'ban');
exception when duplicate_object then null; end $$;

do $$ begin
  create type site.announcement_level as enum ('info', 'warning');
exception when duplicate_object then null; end $$;

-- =============================================================================
-- TABLES (18 tables inside `site`)
-- =============================================================================

-- 1. Profiles (roles stored strictly here, NEVER in auth.users.raw_user_meta_data)
create table if not exists site.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role site.user_role not null default 'user',
  display_name text check (display_name is null or char_length(display_name) <= 120),
  banned boolean not null default false,
  banned_until timestamptz,
  ban_reason text check (ban_reason is null or char_length(ban_reason) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_seen_at timestamptz
);

create index if not exists idx_site_profiles_role on site.profiles (role);
create index if not exists idx_site_profiles_banned on site.profiles (banned) where banned = true;

-- 2. Companies
create table if not exists site.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 160),
  website text check (website is null or website ~* '^https?://'),
  logo_url text check (logo_url is null or logo_url ~* '^https?://'),
  verified boolean not null default false,
  verification_status site.verification_status not null default 'none',
  verification_note text check (verification_note is null or char_length(verification_note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_site_companies_verification_status on site.companies (verification_status);

-- 3. Categories (reference directory)
create table if not exists site.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9_-]{0,63}$'),
  name_ru text not null check (char_length(trim(name_ru)) between 1 and 80),
  name_uz text check (name_uz is null or char_length(name_uz) <= 80),
  created_at timestamptz not null default now()
);

-- 4. Tags (reference directory)
create table if not exists site.tags (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9_-]{0,63}$'),
  name_ru text not null check (char_length(trim(name_ru)) between 1 and 60),
  name_uz text check (name_uz is null or char_length(name_uz) <= 60),
  created_at timestamptz not null default now()
);

-- 5. Cities (reference directory)
create table if not exists site.cities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9_-]{0,63}$'),
  name_ru text not null check (char_length(trim(name_ru)) between 1 and 80),
  name_uz text check (name_uz is null or char_length(name_uz) <= 80),
  created_at timestamptz not null default now()
);

-- 6. Vacancies
create table if not exists site.vacancies (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
  company_id uuid references site.companies(id) on delete set null,
  owner_id uuid references site.profiles(id) on delete set null,
  title_ru text not null check (char_length(trim(title_ru)) between 2 and 180),
  title_uz text check (title_uz is null or char_length(title_uz) <= 180),
  summary_ru text check (summary_ru is null or char_length(summary_ru) <= 400),
  summary_uz text check (summary_uz is null or char_length(summary_uz) <= 400),
  description_ru text not null check (char_length(trim(description_ru)) >= 10),
  description_uz text,
  requirements_ru text,
  requirements_uz text,
  conditions_ru text,
  conditions_uz text,
  work_format site.work_format not null default 'remote',
  employment_type site.employment_type not null default 'project',
  city text check (city is null or char_length(city) <= 80),
  salary_min integer check (salary_min is null or salary_min >= 0),
  salary_max integer check (salary_max is null or salary_max >= 0),
  salary_currency text check (salary_currency is null or char_length(salary_currency) <= 10),
  salary_visible boolean not null default false,
  category text check (category is null or char_length(category) <= 80),
  tags text[] not null default '{}',
  min_age smallint not null default 18 check (min_age between 14 and 21),
  status site.vacancy_status not null default 'draft',
  is_demo boolean not null default false,
  published_at timestamptz,
  scheduled_at timestamptz,
  valid_through timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_site_vacancies_salary_bounds check (
    salary_min is null or salary_max is null or salary_max >= salary_min
  )
);

create index if not exists idx_site_vacancies_company_id on site.vacancies (company_id);
create index if not exists idx_site_vacancies_owner_id on site.vacancies (owner_id);
create index if not exists idx_site_vacancies_public_feed
  on site.vacancies (status, published_at desc)
  where deleted_at is null;
create index if not exists idx_site_vacancies_scheduled
  on site.vacancies (scheduled_at)
  where deleted_at is null and scheduled_at is not null;
create index if not exists idx_site_vacancies_tags on site.vacancies using gin (tags);

-- 7. Vacancy Revisions (capped at 50 per vacancy by trigger)
create table if not exists site.vacancy_revisions (
  id uuid primary key default gen_random_uuid(),
  vacancy_id uuid not null references site.vacancies(id) on delete cascade,
  version integer not null check (version >= 1),
  snapshot jsonb not null,
  changed_by uuid references site.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (vacancy_id, version)
);

create index if not exists idx_site_vacancy_revisions_vacancy_id
  on site.vacancy_revisions (vacancy_id, version desc);
create index if not exists idx_site_vacancy_revisions_changed_by
  on site.vacancy_revisions (changed_by);

-- 8. Applications (one per user per vacancy)
create table if not exists site.applications (
  id uuid primary key default gen_random_uuid(),
  vacancy_id uuid not null references site.vacancies(id) on delete cascade,
  applicant_id uuid not null references site.profiles(id) on delete cascade,
  message text not null check (char_length(trim(message)) between 1 and 2000),
  status site.application_status not null default 'new',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (vacancy_id, applicant_id)
);

create index if not exists idx_site_applications_vacancy_id on site.applications (vacancy_id);
create index if not exists idx_site_applications_applicant_id on site.applications (applicant_id);
create index if not exists idx_site_applications_status_created
  on site.applications (status, created_at desc);

-- 9. Deals
create table if not exists site.deals (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references site.applications(id) on delete cascade,
  status site.deal_status not null default 'negotiating',
  deadline_at timestamptz,
  deadline_proposed_by uuid references site.profiles(id) on delete set null,
  deadline_confirmed boolean not null default false,
  last_moderated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_site_deals_proposed_by on site.deals (deadline_proposed_by);
create index if not exists idx_site_deals_status_deadline on site.deals (status, deadline_at);

-- 10. Deal Deadline Events
create table if not exists site.deal_deadline_events (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references site.deals(id) on delete cascade,
  actor_id uuid references site.profiles(id) on delete set null,
  event_type text not null check (event_type in ('proposed', 'confirmed', 'status_changed')),
  deadline_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_site_deal_deadline_events_deal_id
  on site.deal_deadline_events (deal_id, created_at desc);
create index if not exists idx_site_deal_deadline_events_actor_id
  on site.deal_deadline_events (actor_id);

-- 11. Deal Messages (heuristic contact filter via BEFORE INSERT/UPDATE trigger)
create table if not exists site.deal_messages (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references site.deals(id) on delete cascade,
  sender_id uuid not null references site.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists idx_site_deal_messages_deal_created
  on site.deal_messages (deal_id, created_at asc);
create index if not exists idx_site_deal_messages_sender_id
  on site.deal_messages (sender_id);

-- 12. Reports
create table if not exists site.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references site.profiles(id) on delete set null,
  target_type site.report_target_type not null,
  target_id uuid not null,
  reason site.report_reason not null,
  details text check (details is null or char_length(details) <= 500),
  status site.report_status not null default 'open',
  severity site.report_severity not null default 'normal',
  resolution text check (resolution is null or char_length(resolution) <= 1000),
  resolved_by uuid references site.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_site_reports_reporter_created
  on site.reports (reporter_id, created_at desc);
create index if not exists idx_site_reports_status_severity
  on site.reports (status, severity, created_at desc);
create index if not exists idx_site_reports_target
  on site.reports (target_type, target_id);
create index if not exists idx_site_reports_resolved_by
  on site.reports (resolved_by);

-- 13. Sanctions
create table if not exists site.sanctions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references site.profiles(id) on delete cascade,
  kind site.sanction_kind not null,
  reason text not null check (char_length(trim(reason)) between 3 and 1000),
  expires_at timestamptz,
  lifted_at timestamptz,
  lifted_by uuid references site.profiles(id) on delete set null,
  lift_reason text check (lift_reason is null or char_length(lift_reason) <= 500),
  appeal_note text check (appeal_note is null or char_length(appeal_note) <= 1000),
  created_by uuid references site.profiles(id) on delete set null,
  report_id uuid references site.reports(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_site_sanctions_user_id on site.sanctions (user_id, created_at desc);
create index if not exists idx_site_sanctions_report_id on site.sanctions (report_id);
create index if not exists idx_site_sanctions_created_by on site.sanctions (created_by);
create index if not exists idx_site_sanctions_lifted_by on site.sanctions (lifted_by);

-- 14. FAQ Items
create table if not exists site.faq_items (
  id uuid primary key default gen_random_uuid(),
  question_ru text not null check (char_length(trim(question_ru)) between 2 and 300),
  question_uz text check (question_uz is null or char_length(question_uz) <= 300),
  answer_ru text not null check (char_length(trim(answer_ru)) between 2 and 3000),
  answer_uz text check (answer_uz is null or char_length(answer_uz) <= 3000),
  sort_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_site_faq_items_sort
  on site.faq_items (published, sort_order asc);

-- 15. Announcements (shown only on non-3D public pages)
create table if not exists site.announcements (
  id uuid primary key default gen_random_uuid(),
  text_ru text not null check (char_length(trim(text_ru)) between 2 and 400),
  text_uz text check (text_uz is null or char_length(text_uz) <= 400),
  level site.announcement_level not null default 'info',
  active boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_site_announcements_active_window
  on site.announcements (active, starts_at, ends_at);

-- 16. Site Settings (jsonb values)
create table if not exists site.site_settings (
  key text primary key check (key ~ '^[A-Za-z][A-Za-z0-9_]{1,63}$'),
  value jsonb not null default 'null'::jsonb,
  updated_by uuid references site.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_site_settings_updated_by on site.site_settings (updated_by);

-- 17. Site Settings History
create table if not exists site.site_settings_history (
  id uuid primary key default gen_random_uuid(),
  key text not null,
  before_value jsonb,
  after_value jsonb,
  updated_by uuid references site.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_site_settings_history_key_created
  on site.site_settings_history (key, created_at desc);
create index if not exists idx_site_settings_history_updated_by
  on site.site_settings_history (updated_by);

-- 18. Immutable Audit Log
create table if not exists site.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references site.profiles(id) on delete set null,
  actor_role text,
  action text not null check (char_length(action) between 1 and 80),
  entity text not null check (char_length(entity) between 1 and 80),
  entity_id text,
  reason text check (reason is null or char_length(reason) <= 1000),
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_site_audit_log_created on site.audit_log (created_at desc);
create index if not exists idx_site_audit_log_actor on site.audit_log (actor_id, created_at desc);
create index if not exists idx_site_audit_log_entity on site.audit_log (entity, entity_id);
create index if not exists idx_site_audit_log_action on site.audit_log (action, created_at desc);

-- =============================================================================
-- DEFAULT SETTINGS (idempotent)
-- =============================================================================

insert into site.site_settings (key, value) values
  ('teen_stage_enabled', 'false'::jsonb),
  ('require_mfa_staff', 'true'::jsonb),
  ('LEGAL_REVIEWED', 'false'::jsonb),
  ('INDEXING_ENABLED', 'false'::jsonb),
  ('moderation_templates', '[]'::jsonb),
  ('vacancy_templates', '[]'::jsonb),
  ('beta_status_ru', '"Сейчас — закрытая бета для 18+. Подростковые функции включаются по ступеням, по мере готовности."'::jsonb),
  ('beta_status_uz', '"Hozir — 18+ uchun yopiq beta. O‘smirlar funksiyalari tayyor bo‘lishiga qarab bosqichma-bosqich yoqiladi."'::jsonb)
on conflict (key) do nothing;

-- =============================================================================
-- STORAGE BUCKET (`company-logos`) — PNG/JPEG/WebP ONLY, NO SVG, <= 512 KB
-- =============================================================================
-- VERIFY: ensure `storage` schema is enabled in your Supabase project.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'company-logos',
  'company-logos',
  true,
  524288,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 524288,
  allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'];
