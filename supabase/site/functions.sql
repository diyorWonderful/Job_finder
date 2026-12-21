-- =============================================================================
-- JobFinder Site — Helper Functions, Triggers & Privileged RPCs (`site`)
-- =============================================================================
-- Run AFTER supabase/site/schema.sql and BEFORE supabase/site/policies.sql.
-- Note: We name the role helper `site.get_current_role()` instead of
-- `site.current_role()` because `CURRENT_ROLE` is a reserved keyword in Postgres.
-- All SECURITY DEFINER functions use `set search_path = ''` and fully qualified
-- object names, and explicitly revoke PUBLIC execute rights.
-- =============================================================================

-- =============================================================================
-- 1. CORE ROLE / AUTH / AUDIT HELPERS
-- =============================================================================

create or replace function site.role_rank(p_role site.user_role)
returns integer
language sql
immutable
as $$
  select case p_role
    when 'user' then 0
    when 'employer' then 1
    when 'editor' then 2
    when 'moderator' then 3
    when 'admin' then 4
    when 'superadmin' then 5
    else -1
  end;
$$;

create or replace function site.get_setting_bool(p_key text, p_default boolean default false)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select case
        when jsonb_typeof(s.value) = 'boolean' then (s.value)::text::boolean
        when jsonb_typeof(s.value) = 'string' then lower(trim(both '"' from s.value::text)) = 'true'
        else p_default
      end
      from site.site_settings s
      where s.key = p_key
    ),
    p_default
  );
$$;

create or replace function site.get_current_role()
returns site.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select p.role
      from site.profiles p
      where p.id = (select auth.uid())
        and (
          p.banned = false
          or (p.banned_until is not null and p.banned_until <= now())
        )
    ),
    'user'::site.user_role
  );
$$;

create or replace function site.is_banned(p_user_id uuid default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select (
        p.banned = true
        and (p.banned_until is null or p.banned_until > now())
      )
      from site.profiles p
      where p.id = coalesce(p_user_id, (select auth.uid()))
    ),
    false
  );
$$;

create or replace function site.has_role(p_min_role site.user_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when (select auth.uid()) is null then false
    when site.is_banned((select auth.uid())) then false
    else site.role_rank(site.get_current_role()) >= site.role_rank(p_min_role)
  end;
$$;

create or replace function site.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select site.has_role('editor'::site.user_role);
$$;

-- MFA enforcement:
--   - admin & superadmin ALWAYS require AAL2
--   - editor & moderator require AAL2 when `site_settings.require_mfa_staff = true` (default)
create or replace function site.has_required_mfa(p_strict boolean default false)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when (select auth.uid()) is null then false
    when (select auth.jwt() ->> 'aal') = 'aal2' then true
    when p_strict then false
    when site.role_rank(site.get_current_role()) >= site.role_rank('admin'::site.user_role) then false
    when site.get_setting_bool('require_mfa_staff', true) then false
    else true
  end;
$$;

create or replace function site.is_deal_participant(p_deal_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from site.deals d
    join site.applications a on a.id = d.application_id
    left join site.vacancies v on v.id = a.vacancy_id
    where d.id = p_deal_id
      and (
        a.applicant_id = (select auth.uid())
        or v.owner_id = (select auth.uid())
      )
  );
$$;

create or replace function site.mask_email(p_email text)
returns text
language sql
immutable
as $$
  select case
    when p_email is null or position('@' in p_email) = 0 then '***'
    else
      left(split_part(p_email, '@', 1), 2)
      || '***@'
      || left(split_part(split_part(p_email, '@', 2), '.', 1), 2)
      || '***.'
      || coalesce(nullif(regexp_replace(split_part(p_email, '@', 2), '^.*\.', ''), ''), 'com')
  end;
$$;

create or replace function site.write_audit(
  p_action text,
  p_entity text,
  p_entity_id text,
  p_reason text default null,
  p_before jsonb default null,
  p_after jsonb default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text := null;
begin
  if v_uid is not null then
    select p.role::text into v_role
    from site.profiles p
    where p.id = v_uid;
  end if;

  insert into site.audit_log (
    actor_id,
    actor_role,
    action,
    entity,
    entity_id,
    reason,
    before,
    after
  ) values (
    v_uid,
    coalesce(v_role, 'system'),
    left(p_action, 80),
    left(p_entity, 80),
    left(p_entity_id, 120),
    case when p_reason is null then null else left(trim(p_reason), 1000) end,
    p_before,
    p_after
  );
end;
$$;

-- =============================================================================
-- 2. TRIGGERS
-- =============================================================================

create or replace function site.trg_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Auto-create site.profiles row when a new auth user signs up
create or replace function site.trg_handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into site.profiles (id, role, display_name)
  values (
    new.id,
    'user'::site.user_role,
    left(nullif(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), ''), 120)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_site on auth.users;
create trigger on_auth_user_created_site
  after insert on auth.users
  for each row execute function site.trg_handle_new_auth_user();

-- Prevent privilege escalation: block direct edits to role/banned fields on site.profiles
create or replace function site.trg_protect_profile_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_setting('site.bypass_profile_guard', true) = 'on' then
    return new;
  end if;

  if new.role is distinct from old.role then
    raise exception 'FORBIDDEN: role can only be changed via site.set_user_role'
      using errcode = '42501';
  end if;

  if new.banned is distinct from old.banned
     or new.banned_until is distinct from old.banned_until
     or new.ban_reason is distinct from old.ban_reason then
    raise exception 'FORBIDDEN: ban fields can only be changed via sanction RPCs'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_site_profiles_protect on site.profiles;
create trigger trg_site_profiles_protect
  before update on site.profiles
  for each row execute function site.trg_protect_profile_columns();

-- Immutable audit_log: forbid UPDATE and DELETE even for table owner
create or replace function site.trg_audit_log_immutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'AUDIT_LOG_IMMUTABLE: audit_log rows cannot be modified or deleted'
    using errcode = '42501';
end;
$$;

drop trigger if exists trg_site_audit_log_immutable on site.audit_log;
create trigger trg_site_audit_log_immutable
  before update or delete on site.audit_log
  for each row execute function site.trg_audit_log_immutable();

-- Save vacancy snapshots (up to 50 per vacancy) + audit status transitions
create or replace function site.trg_vacancy_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_next_ver integer;
begin
  select coalesce(max(r.version), 0) + 1
    into v_next_ver
  from site.vacancy_revisions r
  where r.vacancy_id = new.id;

  insert into site.vacancy_revisions (vacancy_id, version, snapshot, changed_by)
  values (new.id, v_next_ver, to_jsonb(new), (select auth.uid()));

  -- Retain only latest 50 versions
  delete from site.vacancy_revisions r
  where r.vacancy_id = new.id
    and r.version <= v_next_ver - 50;

  if tg_op = 'UPDATE' and old.status is distinct from new.status then
    perform site.write_audit(
      case new.status
        when 'published' then 'vacancy_publish'
        when 'archived' then 'vacancy_archive'
        else 'vacancy_status_change'
      end,
      'vacancy',
      new.id::text,
      null,
      jsonb_build_object('status', old.status),
      jsonb_build_object('status', new.status, 'slug', new.slug)
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_site_vacancies_revision on site.vacancies;
create trigger trg_site_vacancies_revision
  after insert or update on site.vacancies
  for each row execute function site.trg_vacancy_revision();

-- Audit site_settings changes + record history
create or replace function site.trg_site_settings_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into site.site_settings_history (key, before_value, after_value, updated_by)
  values (
    new.key,
    case when tg_op = 'UPDATE' then old.value else null end,
    new.value,
    (select auth.uid())
  );

  perform site.write_audit(
    'settings_update',
    'site_settings',
    new.key,
    null,
    case when tg_op = 'UPDATE' then old.value else null end,
    new.value
  );

  new.updated_by := (select auth.uid());
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_site_settings_audit on site.site_settings;
create trigger trg_site_settings_audit
  before insert or update on site.site_settings
  for each row execute function site.trg_site_settings_audit();

-- Heuristic contact / scam blocker for deal messages (defense-in-depth, NOT a 100% guarantee)
create or replace function site.trg_deal_message_filter()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_text text := lower(coalesce(new.body, ''));
begin
  if site.is_banned(new.sender_id) then
    raise exception 'FORBIDDEN: banned users cannot send messages'
      using errcode = '42501';
  end if;

  if v_text ~* '(https?://|www\.|t\.me/|telegram\.me/|wa\.me/|bit\.ly/|tinyurl\.com/)'
     or v_text ~* '[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}'
     or v_text ~* '(^|\s)@[a-z0-9_]{3,}'
     or v_text ~* '(\+?\d[\s\-\(\)]{0,2}){9,}'
     or v_text ~* '\m(telegram|телеграм|тг|whatsapp|ватсап|вотсап|viber|вайбер|signal|сигнал|discord|дискорд)\M'
     or v_text ~* '\m(парол[ьяе]|sms[\s\-]?код|смс[\s\-]?код|код из смс|parol|sms[\s\-]?kod|cvv|pin[\s\-]?code|пин[\s\-]?код)\M'
  then
    raise exception 'CONTACT_INFO_BLOCKED: contacts, links, and credential requests are forbidden'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_site_deal_messages_filter on site.deal_messages;
create trigger trg_site_deal_messages_filter
  before insert or update on site.deal_messages
  for each row execute function site.trg_deal_message_filter();

-- Application guard: block banned users + rate limit (<= 20/hour)
create or replace function site.trg_application_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_recent_count integer;
begin
  if site.is_banned(new.applicant_id) then
    raise exception 'FORBIDDEN: banned users cannot apply'
      using errcode = '42501';
  end if;

  select count(*) into v_recent_count
  from site.applications a
  where a.applicant_id = new.applicant_id
    and a.created_at >= now() - interval '1 hour';

  if v_recent_count >= 20 then
    raise exception 'RATE_LIMITED: too many applications per hour'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_site_applications_guard on site.applications;
create trigger trg_site_applications_guard
  before insert on site.applications
  for each row execute function site.trg_application_guard();

-- Report rate limit: block banned users + <= 10 reports/hour
create or replace function site.trg_report_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_recent_count integer;
begin
  if new.reporter_id is not null then
    if site.is_banned(new.reporter_id) then
      raise exception 'FORBIDDEN: banned users cannot submit reports'
        using errcode = '42501';
    end if;

    select count(*) into v_recent_count
    from site.reports r
    where r.reporter_id = new.reporter_id
      and r.created_at >= now() - interval '1 hour';

    if v_recent_count >= 10 then
      raise exception 'RATE_LIMITED: too many reports per hour'
        using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_site_reports_rate_limit on site.reports;
create trigger trg_site_reports_rate_limit
  before insert on site.reports
  for each row execute function site.trg_report_rate_limit();

-- Attach updated_at triggers
do $$
declare
  v_tbl text;
begin
  foreach v_tbl in array array[
    'profiles',
    'companies',
    'vacancies',
    'applications',
    'deals',
    'reports',
    'faq_items',
    'announcements'
  ] loop
    execute format('drop trigger if exists trg_site_%I_updated_at on site.%I', v_tbl, v_tbl);
    execute format(
      'create trigger trg_site_%I_updated_at before update on site.%I for each row execute function site.trg_set_updated_at()',
      v_tbl,
      v_tbl
    );
  end loop;
end $$;

-- =============================================================================
-- 3. PUBLIC & PARTICIPANT RPCs
-- =============================================================================

create or replace function site.create_deal(p_application uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_app record;
  v_deal_id uuid;
begin
  if v_uid is null or site.is_banned(v_uid) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  select a.id, a.applicant_id, v.owner_id
    into v_app
  from site.applications a
  join site.vacancies v on v.id = a.vacancy_id
  where a.id = p_application;

  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;

  if not (
    v_uid = v_app.applicant_id
    or v_uid = v_app.owner_id
    or (site.has_role('editor'::site.user_role) and site.has_required_mfa(false))
  ) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  insert into site.deals (application_id, status)
  values (p_application, 'negotiating'::site.deal_status)
  on conflict (application_id) do update set updated_at = site.deals.updated_at
  returning id into v_deal_id;

  perform site.write_audit('deal_create', 'deal', v_deal_id::text, null, null, jsonb_build_object('application_id', p_application));
  return v_deal_id;
end;
$$;

create or replace function site.propose_deadline(p_deal uuid, p_deadline timestamptz)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null or site.is_banned(v_uid) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if not site.is_deal_participant(p_deal) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_deadline is null or p_deadline <= now() then
    raise exception 'DEADLINE_IN_PAST' using errcode = 'P0001';
  end if;

  update site.deals
  set deadline_at = p_deadline,
      deadline_proposed_by = v_uid,
      deadline_confirmed = false
  where id = p_deal;

  insert into site.deal_deadline_events (deal_id, actor_id, event_type, deadline_at)
  values (p_deal, v_uid, 'proposed', p_deadline);
end;
$$;

create or replace function site.confirm_deadline(p_deal uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_deal record;
begin
  if v_uid is null or site.is_banned(v_uid) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if not site.is_deal_participant(p_deal) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  select id, deadline_at, deadline_proposed_by, deadline_confirmed
    into v_deal
  from site.deals
  where id = p_deal;

  if not found or v_deal.deadline_at is null or v_deal.deadline_confirmed or v_deal.deadline_proposed_by = v_uid then
    raise exception 'NOTHING_TO_CONFIRM' using errcode = 'P0001';
  end if;

  update site.deals
  set deadline_confirmed = true
  where id = p_deal;

  insert into site.deal_deadline_events (deal_id, actor_id, event_type, deadline_at)
  values (p_deal, v_uid, 'confirmed', v_deal.deadline_at);
end;
$$;

create or replace function site.set_deal_status(p_deal uuid, p_status site.deal_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_old_status site.deal_status;
begin
  if v_uid is null or site.is_banned(v_uid) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if not (
    site.is_deal_participant(p_deal)
    or (site.has_role('moderator'::site.user_role) and site.has_required_mfa(false))
  ) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  select status into v_old_status from site.deals where id = p_deal;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;

  update site.deals set status = p_status where id = p_deal;

  insert into site.deal_deadline_events (deal_id, actor_id, event_type, deadline_at)
  values (p_deal, v_uid, 'status_changed', null);

  perform site.write_audit(
    'deal_status_change',
    'deal',
    p_deal::text,
    null,
    jsonb_build_object('status', v_old_status),
    jsonb_build_object('status', p_status)
  );
end;
$$;

-- =============================================================================
-- 4. STAFF / MODERATION / ADMIN / SUPERADMIN RPCs
-- =============================================================================

-- Audited moderator read of deal chat (ALWAYS requires AAL2 + reason >= 10 chars)
create or replace function site.admin_read_deal_messages(p_deal uuid, p_reason text)
returns setof site.deal_messages
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := trim(coalesce(p_reason, ''));
begin
  if not site.has_role('moderator'::site.user_role) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if not site.has_required_mfa(true) then
    raise exception 'MFA_REQUIRED' using errcode = '42501';
  end if;
  if char_length(v_reason) < 10 then
    raise exception 'REASON_REQUIRED' using errcode = 'P0001';
  end if;

  update site.deals set last_moderated_at = now() where id = p_deal;

  perform site.write_audit(
    'deal_messages_read',
    'deal',
    p_deal::text,
    v_reason,
    null,
    null
  );

  return query
    select m.*
    from site.deal_messages m
    where m.deal_id = p_deal
    order by m.created_at asc;
end;
$$;

-- Masked admin profile list
create or replace function site.list_profiles_admin()
returns table (
  id uuid,
  role site.user_role,
  display_name text,
  masked_email text,
  banned boolean,
  banned_until timestamptz,
  ban_reason text,
  created_at timestamptz,
  last_seen_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not site.has_role('editor'::site.user_role) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if not site.has_required_mfa(false) then
    raise exception 'MFA_REQUIRED' using errcode = '42501';
  end if;

  return query
    select
      p.id,
      p.role,
      p.display_name,
      site.mask_email(u.email::text) as masked_email,
      p.banned,
      p.banned_until,
      p.ban_reason,
      p.created_at,
      p.last_seen_at
    from site.profiles p
    left join auth.users u on u.id = p.id
    order by p.created_at desc;
end;
$$;

-- Audited email reveal (moderator+, MFA required, reason >= 10 chars)
create or replace function site.reveal_user_email(p_user uuid, p_reason text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := trim(coalesce(p_reason, ''));
  v_email text;
begin
  if not site.has_role('moderator'::site.user_role) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if not site.has_required_mfa(true) then
    raise exception 'MFA_REQUIRED' using errcode = '42501';
  end if;
  if char_length(v_reason) < 10 then
    raise exception 'REASON_REQUIRED' using errcode = 'P0001';
  end if;

  select u.email::text into v_email
  from auth.users u
  where u.id = p_user;

  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;

  perform site.write_audit('user_email_reveal', 'profile', p_user::text, v_reason, null, null);
  return v_email;
end;
$$;

-- Role change (superadmin + AAL2 only; forbids self-change and demoting last superadmin)
create or replace function site.set_user_role(
  p_user uuid,
  p_role site.user_role,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_old_role site.user_role;
  v_super_count integer;
begin
  if not site.has_role('superadmin'::site.user_role) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if not site.has_required_mfa(true) then
    raise exception 'MFA_REQUIRED' using errcode = '42501';
  end if;
  if p_user = v_uid then
    raise exception 'CANNOT_CHANGE_OWN_ROLE' using errcode = 'P0001';
  end if;

  select role into v_old_role from site.profiles where id = p_user;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;

  if v_old_role = 'superadmin' and p_role <> 'superadmin' then
    select count(*) into v_super_count
    from site.profiles
    where role = 'superadmin' and not banned;

    if v_super_count <= 1 then
      raise exception 'LAST_SUPERADMIN' using errcode = 'P0001';
    end if;
  end if;

  perform set_config('site.bypass_profile_guard', 'on', true);
  update site.profiles set role = p_role where id = p_user;
  perform set_config('site.bypass_profile_guard', 'off', true);

  perform site.write_audit(
    'role_change',
    'profile',
    p_user::text,
    p_reason,
    jsonb_build_object('role', v_old_role),
    jsonb_build_object('role', p_role)
  );
end;
$$;

-- Apply sanction (warning / temp_ban / ban)
create or replace function site.apply_sanction(
  p_user uuid,
  p_kind site.sanction_kind,
  p_reason text,
  p_expires_at timestamptz default null,
  p_report_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := trim(coalesce(p_reason, ''));
  v_uid uuid := (select auth.uid());
  v_sanction_id uuid;
  v_target_role site.user_role;
begin
  if not site.has_role('moderator'::site.user_role) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if not site.has_required_mfa(false) then
    raise exception 'MFA_REQUIRED' using errcode = '42501';
  end if;
  if char_length(v_reason) < 3 then
    raise exception 'REASON_REQUIRED' using errcode = 'P0001';
  end if;
  if p_user = v_uid then
    raise exception 'FORBIDDEN: cannot sanction yourself' using errcode = '42501';
  end if;

  select role into v_target_role from site.profiles where id = p_user;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if site.role_rank(v_target_role) >= site.role_rank(site.get_current_role()) then
    raise exception 'FORBIDDEN: cannot sanction equal or higher role' using errcode = '42501';
  end if;

  insert into site.sanctions (user_id, kind, reason, expires_at, created_by, report_id)
  values (p_user, p_kind, v_reason, p_expires_at, v_uid, p_report_id)
  returning id into v_sanction_id;

  if p_kind in ('temp_ban', 'ban') then
    perform set_config('site.bypass_profile_guard', 'on', true);
    update site.profiles
    set banned = true,
        banned_until = case when p_kind = 'temp_ban' then p_expires_at else null end,
        ban_reason = v_reason
    where id = p_user;
    perform set_config('site.bypass_profile_guard', 'off', true);
  end if;

  perform site.write_audit(
    'sanction_apply',
    'sanction',
    v_sanction_id::text,
    v_reason,
    null,
    jsonb_build_object('user_id', p_user, 'kind', p_kind, 'expires_at', p_expires_at, 'report_id', p_report_id)
  );

  return v_sanction_id;
end;
$$;

-- Lift sanction
create or replace function site.lift_sanction(p_sanction uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_s record;
  v_other_active boolean;
begin
  if not site.has_role('moderator'::site.user_role) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if not site.has_required_mfa(false) then
    raise exception 'MFA_REQUIRED' using errcode = '42501';
  end if;

  select * into v_s from site.sanctions where id = p_sanction;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;

  update site.sanctions
  set lifted_at = now(),
      lifted_by = v_uid,
      lift_reason = left(trim(coalesce(p_reason, '')), 500)
  where id = p_sanction;

  select exists (
    select 1 from site.sanctions s
    where s.user_id = v_s.user_id
      and s.id <> p_sanction
      and s.lifted_at is null
      and s.kind in ('temp_ban', 'ban')
      and (s.expires_at is null or s.expires_at > now())
  ) into v_other_active;

  if not v_other_active then
    perform set_config('site.bypass_profile_guard', 'on', true);
    update site.profiles
    set banned = false, banned_until = null, ban_reason = null
    where id = v_s.user_id;
    perform set_config('site.bypass_profile_guard', 'off', true);
  end if;

  perform site.write_audit('sanction_lift', 'sanction', p_sanction::text, p_reason, null, jsonb_build_object('user_id', v_s.user_id));
end;
$$;

-- Resolve report
create or replace function site.resolve_report(
  p_report uuid,
  p_status site.report_status,
  p_resolution text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_old_status site.report_status;
begin
  if not site.has_role('moderator'::site.user_role) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if not site.has_required_mfa(false) then
    raise exception 'MFA_REQUIRED' using errcode = '42501';
  end if;

  select status into v_old_status from site.reports where id = p_report;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;

  update site.reports
  set status = p_status,
      resolution = left(trim(coalesce(p_resolution, '')), 1000),
      resolved_by = v_uid,
      resolved_at = case when p_status in ('resolved', 'dismissed') then now() else resolved_at end
  where id = p_report;

  perform site.write_audit(
    'report_resolve',
    'report',
    p_report::text,
    p_resolution,
    jsonb_build_object('status', v_old_status),
    jsonb_build_object('status', p_status)
  );
end;
$$;

-- Restore vacancy revision snapshot
create or replace function site.restore_vacancy_revision(p_vacancy uuid, p_version integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_snap jsonb;
begin
  if not site.has_role('editor'::site.user_role) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if not site.has_required_mfa(false) then
    raise exception 'MFA_REQUIRED' using errcode = '42501';
  end if;

  select snapshot into v_snap
  from site.vacancy_revisions
  where vacancy_id = p_vacancy and version = p_version;

  if v_snap is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;

  update site.vacancies
  set title_ru = coalesce(v_snap ->> 'title_ru', title_ru),
      title_uz = v_snap ->> 'title_uz',
      summary_ru = v_snap ->> 'summary_ru',
      summary_uz = v_snap ->> 'summary_uz',
      description_ru = coalesce(v_snap ->> 'description_ru', description_ru),
      description_uz = v_snap ->> 'description_uz',
      requirements_ru = v_snap ->> 'requirements_ru',
      requirements_uz = v_snap ->> 'requirements_uz',
      conditions_ru = v_snap ->> 'conditions_ru',
      conditions_uz = v_snap ->> 'conditions_uz',
      work_format = coalesce((v_snap ->> 'work_format')::site.work_format, work_format),
      employment_type = coalesce((v_snap ->> 'employment_type')::site.employment_type, employment_type),
      city = v_snap ->> 'city',
      salary_min = (v_snap ->> 'salary_min')::integer,
      salary_max = (v_snap ->> 'salary_max')::integer,
      salary_currency = v_snap ->> 'salary_currency',
      salary_visible = coalesce((v_snap ->> 'salary_visible')::boolean, salary_visible),
      category = v_snap ->> 'category',
      min_age = coalesce((v_snap ->> 'min_age')::smallint, min_age),
      valid_through = (v_snap ->> 'valid_through')::timestamptz,
      scheduled_at = (v_snap ->> 'scheduled_at')::timestamptz
  where id = p_vacancy;

  perform site.write_audit(
    'vacancy_restore_revision',
    'vacancy',
    p_vacancy::text,
    'Restored version ' || p_version::text,
    null,
    jsonb_build_object('restored_version', p_version)
  );
end;
$$;

-- Bulk vacancy status update with partial-failure reporting
create or replace function site.bulk_set_vacancy_status(
  p_ids uuid[],
  p_status site.vacancy_status
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_updated integer := 0;
  v_failed jsonb := '[]'::jsonb;
begin
  if not site.has_role('editor'::site.user_role) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if not site.has_required_mfa(false) then
    raise exception 'MFA_REQUIRED' using errcode = '42501';
  end if;

  foreach v_id in array coalesce(p_ids, array[]::uuid[]) loop
    begin
      update site.vacancies
      set status = p_status,
          published_at = case when p_status = 'published' then coalesce(published_at, now()) else published_at end,
          deleted_at = case when p_status = 'archived' then coalesce(deleted_at, now()) else null end
      where id = v_id;

      if found then
        v_updated := v_updated + 1;
      else
        v_failed := v_failed || jsonb_build_object('id', v_id, 'error', 'NOT_FOUND');
      end if;
    exception when others then
      v_failed := v_failed || jsonb_build_object('id', v_id, 'error', sqlerrm);
    end;
  end loop;

  perform site.write_audit(
    'vacancy_bulk_status',
    'vacancy',
    null,
    null,
    null,
    jsonb_build_object('status', p_status, 'updated', v_updated, 'failed_count', jsonb_array_length(v_failed))
  );

  return jsonb_build_object('updated', v_updated, 'failed', v_failed);
end;
$$;

-- Hard delete vacancy (superadmin + AAL2 + reason >= 10 chars)
create or replace function site.hard_delete_vacancy(p_vacancy uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := trim(coalesce(p_reason, ''));
  v_snap jsonb;
begin
  if not site.has_role('superadmin'::site.user_role) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if not site.has_required_mfa(true) then
    raise exception 'MFA_REQUIRED' using errcode = '42501';
  end if;
  if char_length(v_reason) < 10 then
    raise exception 'REASON_REQUIRED' using errcode = 'P0001';
  end if;

  select to_jsonb(v) into v_snap from site.vacancies v where v.id = p_vacancy;
  if v_snap is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;

  perform site.write_audit('vacancy_hard_delete', 'vacancy', p_vacancy::text, v_reason, v_snap, null);
  delete from site.vacancies where id = p_vacancy;
end;
$$;

-- Export audit log range (admin+ + AAL2; logs export event itself)
create or replace function site.export_audit(p_from timestamptz, p_to timestamptz)
returns setof site.audit_log
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not site.has_role('admin'::site.user_role) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if not site.has_required_mfa(true) then
    raise exception 'MFA_REQUIRED' using errcode = '42501';
  end if;

  perform site.write_audit(
    'audit_export',
    'audit_log',
    null,
    null,
    null,
    jsonb_build_object('from', p_from, 'to', p_to)
  );

  return query
    select a.*
    from site.audit_log a
    where (p_from is null or a.created_at >= p_from)
      and (p_to is null or a.created_at <= p_to)
    order by a.created_at desc
    limit 10000;
end;
$$;

-- Security center overview (admin+ + AAL2, strictly real counts)
-- VERIFY: auth.mfa_factors schema access depends on Supabase Postgres version
create or replace function site.security_overview()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_superadmin_count integer := 0;
  v_staff_count integer := 0;
  v_staff_with_mfa integer := 0;
  v_email_reveals integer := 0;
  v_chat_reads integer := 0;
  v_active_sanctions integer := 0;
begin
  if not site.has_role('admin'::site.user_role) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if not site.has_required_mfa(true) then
    raise exception 'MFA_REQUIRED' using errcode = '42501';
  end if;

  select count(*) into v_superadmin_count
  from site.profiles
  where role = 'superadmin' and not banned;

  select count(*) into v_staff_count
  from site.profiles
  where site.role_rank(role) >= site.role_rank('editor'::site.user_role) and not banned;

  begin
    select count(distinct p.id) into v_staff_with_mfa
    from site.profiles p
    join auth.mfa_factors f on f.user_id = p.id and f.status = 'verified'
    where site.role_rank(p.role) >= site.role_rank('editor'::site.user_role) and not p.banned;
  exception when undefined_table or insufficient_privilege then
    v_staff_with_mfa := -1; -- unavailable in current DB privileges
  end;

  select count(*) into v_email_reveals
  from site.audit_log
  where action = 'user_email_reveal' and created_at >= now() - interval '30 days';

  select count(*) into v_chat_reads
  from site.audit_log
  where action = 'deal_messages_read' and created_at >= now() - interval '30 days';

  select count(*) into v_active_sanctions
  from site.sanctions
  where lifted_at is null and (expires_at is null or expires_at > now());

  return jsonb_build_object(
    'superadmin_count', v_superadmin_count,
    'staff_count', v_staff_count,
    'staff_with_mfa_count', v_staff_with_mfa,
    'require_mfa_staff', site.get_setting_bool('require_mfa_staff', true),
    'recent_email_reveals_30d', v_email_reveals,
    'recent_chat_reads_30d', v_chat_reads,
    'active_sanctions', v_active_sanctions
  );
end;
$$;

-- =============================================================================
-- 5. EXPLICIT FUNCTION GRANTS (least privilege)
-- =============================================================================

revoke all on all functions in schema site from public, anon, authenticated;

-- Helpers needed by RLS evaluation
grant execute on function site.role_rank(site.user_role) to anon, authenticated;
grant execute on function site.get_setting_bool(text, boolean) to anon, authenticated;
grant execute on function site.get_current_role() to authenticated;
grant execute on function site.is_banned(uuid) to authenticated;
grant execute on function site.has_role(site.user_role) to authenticated;
grant execute on function site.is_staff() to authenticated;
grant execute on function site.has_required_mfa(boolean) to authenticated;
grant execute on function site.is_deal_participant(uuid) to authenticated;

-- Internal helpers stay non-callable by clients directly
revoke execute on function site.write_audit(text, text, text, text, jsonb, jsonb) from public, anon, authenticated;
revoke execute on function site.mask_email(text) from public, anon, authenticated;

-- User & staff RPCs (each enforces its own role/MFA/participant check internally)
grant execute on function site.create_deal(uuid) to authenticated;
grant execute on function site.propose_deadline(uuid, timestamptz) to authenticated;
grant execute on function site.confirm_deadline(uuid) to authenticated;
grant execute on function site.set_deal_status(uuid, site.deal_status) to authenticated;
grant execute on function site.admin_read_deal_messages(uuid, text) to authenticated;
grant execute on function site.list_profiles_admin() to authenticated;
grant execute on function site.reveal_user_email(uuid, text) to authenticated;
grant execute on function site.set_user_role(uuid, site.user_role, text) to authenticated;
grant execute on function site.apply_sanction(uuid, site.sanction_kind, text, timestamptz, uuid) to authenticated;
grant execute on function site.lift_sanction(uuid, text) to authenticated;
grant execute on function site.resolve_report(uuid, site.report_status, text) to authenticated;
grant execute on function site.restore_vacancy_revision(uuid, integer) to authenticated;
grant execute on function site.bulk_set_vacancy_status(uuid[], site.vacancy_status) to authenticated;
grant execute on function site.hard_delete_vacancy(uuid, text) to authenticated;
grant execute on function site.export_audit(timestamptz, timestamptz) to authenticated;
grant execute on function site.security_overview() to authenticated;
