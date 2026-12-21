-- =============================================================================
-- JobFinder Site — Registration, Account, Staff Invites & Employer Requests
-- =============================================================================
-- Order of execution:
--   1. supabase/site/schema.sql
--   2. supabase/site/functions.sql
--   3. supabase/site/policies.sql
--   4. supabase/site/auth.sql   <-- THIS FILE
--   (Optional dev-only: supabase/site/seed_dev.sql — NEVER run in production)
--
-- Isolation guarantee:
--   All tables, helpers, and RPCs live inside Postgres schema `site`.
--   Nothing is created or modified in `public`.
--
-- Existing objects minimally replaced/extended by this file:
--   - Table `site.profiles`: adds adult_confirmed_at, terms_accepted_at,
--     terms_version, locale, account_status, deletion_requested_at.
--   - Trigger fn `site.trg_handle_new_auth_user()`: strictly reads ONLY
--     `display_name` (control chars stripped, <= 60 chars) and `locale`
--     ('ru' | 'uz'); ignores `role` and all other metadata keys.
--   - Trigger fn `site.trg_protect_profile_columns()`: also protects
--     adult_confirmed_at, terms_accepted_at, terms_version, account_status,
--     deletion_requested_at from direct client modification.
--   - Policies `vacancies_select_public`, `applications_insert_own`,
--     `deal_messages_insert_participant`: additionally enforce active
--     (`account_status = 'active'`) accounts and hide vacancies of
--     accounts in `pending_deletion`.
--   - Policies added: `vacancies_insert_employer`, `vacancies_update_employer_draft`
--     (employers may only save `draft`; staff publishes).
--     Note: we keep `status = 'draft'` instead of calling
--     `alter type site.vacancy_status add value 'review'` inside the same
--     script to avoid Postgres error 55P04 ("unsafe use of new value of enum type").
-- =============================================================================

-- =============================================================================
-- 1. PROFILE EXTENSIONS
-- =============================================================================

alter table site.profiles
  add column if not exists adult_confirmed_at timestamptz,
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists terms_version text,
  add column if not exists locale text not null default 'ru',
  add column if not exists account_status text not null default 'active',
  add column if not exists deletion_requested_at timestamptz;

do $$ begin
  alter table site.profiles
    add constraint chk_site_profiles_terms_version
    check (terms_version is null or char_length(terms_version) <= 40);
exception when duplicate_object then null; end $$;

do $$ begin
  alter table site.profiles
    add constraint chk_site_profiles_locale
    check (locale in ('ru', 'uz'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table site.profiles
    add constraint chk_site_profiles_account_status
    check (account_status in ('active', 'pending_deletion'));
exception when duplicate_object then null; end $$;

create index if not exists idx_site_profiles_pending_deletion
  on site.profiles (account_status)
  where account_status = 'pending_deletion';

-- =============================================================================
-- 2. NEW TABLES (`site.staff_invites`, `site.employer_requests`)
-- =============================================================================

create table if not exists site.staff_invites (
  id uuid primary key default gen_random_uuid(),
  email_normalized text not null check (
    email_normalized = lower(trim(email_normalized))
    and position('@' in email_normalized) > 1
    and char_length(email_normalized) <= 254
  ),
  role site.user_role not null check (
    role in ('editor', 'moderator', 'admin', 'superadmin')
  ),
  invited_by uuid references site.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null check (expires_at > created_at),
  used_at timestamptz,
  used_by uuid references site.profiles(id) on delete set null,
  revoked_at timestamptz,
  note text check (note is null or char_length(note) <= 500)
);

-- At most one active (unused, unrevoked) invite per normalized e-mail
create unique index if not exists uidx_site_staff_invites_active_email
  on site.staff_invites (email_normalized)
  where used_at is null and revoked_at is null;

create index if not exists idx_site_staff_invites_invited_by
  on site.staff_invites (invited_by);

create index if not exists idx_site_staff_invites_used_by
  on site.staff_invites (used_by);

create index if not exists idx_site_staff_invites_expires_at
  on site.staff_invites (expires_at);

create table if not exists site.employer_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references site.profiles(id) on delete cascade,
  company_name text not null check (char_length(trim(company_name)) between 2 and 160),
  website text check (website is null or website ~* '^https?://'),
  details text not null check (char_length(trim(details)) between 10 and 1000),
  status text not null default 'pending' check (
    status in ('pending', 'approved', 'rejected')
  ),
  reviewed_by uuid references site.profiles(id) on delete set null,
  reviewed_at timestamptz,
  review_note text check (review_note is null or char_length(review_note) <= 1000),
  created_at timestamptz not null default now()
);

-- At most one active pending request per user
create unique index if not exists uidx_site_employer_requests_pending_user
  on site.employer_requests (user_id)
  where status = 'pending';

create index if not exists idx_site_employer_requests_user_created
  on site.employer_requests (user_id, created_at desc);

create index if not exists idx_site_employer_requests_reviewed_by
  on site.employer_requests (reviewed_by);

create index if not exists idx_site_employer_requests_status
  on site.employer_requests (status);

-- =============================================================================
-- 3. HELPER & UPDATED TRIGGERS
-- =============================================================================

create or replace function site.is_account_active(p_user_id uuid default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select (
        p.account_status = 'active'
        and not site.is_banned(p.id)
      )
      from site.profiles p
      where p.id = coalesce(p_user_id, (select auth.uid()))
    ),
    false
  );
$$;

-- Hardened auth.users trigger:
-- ALWAYS assigns role = 'user'; reads ONLY sanitized `display_name` (<= 60)
-- and `locale` ('ru'|'uz'); ignores `role` and all other metadata keys.
-- `adult_confirmed_at` and `terms_accepted_at` are set strictly via `site.accept_terms`.
create or replace function site.trg_handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_raw_name text := coalesce(new.raw_user_meta_data ->> 'display_name', '');
  v_clean_name text;
  v_raw_locale text := lower(trim(coalesce(new.raw_user_meta_data ->> 'locale', '')));
  v_locale text;
begin
  v_clean_name := nullif(
    left(
      trim(regexp_replace(v_raw_name, '[[:cntrl:]]+', ' ', 'g')),
      60
    ),
    ''
  );
  v_locale := case when v_raw_locale in ('ru', 'uz') then v_raw_locale else 'ru' end;

  insert into site.profiles (id, role, display_name, locale)
  values (
    new.id,
    'user'::site.user_role,
    v_clean_name,
    v_locale
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

-- Extended column guard: also prevents direct client modification of
-- age confirmation, terms acceptance, and account deletion status.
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
    raise exception 'FORBIDDEN: role can only be changed via site.set_user_role or invite RPC'
      using errcode = '42501';
  end if;

  if new.banned is distinct from old.banned
     or new.banned_until is distinct from old.banned_until
     or new.ban_reason is distinct from old.ban_reason then
    raise exception 'FORBIDDEN: ban fields can only be changed via sanction RPCs'
      using errcode = '42501';
  end if;

  if new.adult_confirmed_at is distinct from old.adult_confirmed_at
     or new.terms_accepted_at is distinct from old.terms_accepted_at
     or new.terms_version is distinct from old.terms_version then
    raise exception 'FORBIDDEN: terms fields can only be changed via site.accept_terms'
      using errcode = '42501';
  end if;

  if new.account_status is distinct from old.account_status
     or new.deletion_requested_at is distinct from old.deletion_requested_at then
    raise exception 'FORBIDDEN: account status can only be changed via account deletion RPCs'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

-- =============================================================================
-- 4. PRIVILEGED RPCs (SECURITY DEFINER, search_path = '')
-- =============================================================================

-- 4.1 One-time superadmin bootstrap (SQL Editor ONLY — rejected when JWT present)
create or replace function site.bootstrap_superadmin(p_email text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_uid uuid;
  v_confirmed_at timestamptz;
begin
  -- Refuse execution from API / JWT context
  if (select auth.uid()) is not null
     or nullif(trim(coalesce(current_setting('request.jwt.claims', true), '')), '') not in (null, '{}') then
    raise exception 'FORBIDDEN: bootstrap_superadmin can only be run from SQL Editor without JWT'
      using errcode = '42501';
  end if;

  if exists (
    select 1 from site.profiles where role = 'superadmin'::site.user_role
  ) then
    raise exception 'BOOTSTRAP_ALREADY_DONE: a superadmin already exists'
      using errcode = 'P0001';
  end if;

  if position('@' in v_email) <= 1 then
    raise exception 'INVALID_EMAIL: valid email is required'
      using errcode = '22023';
  end if;

  select u.id, u.email_confirmed_at
    into v_uid, v_confirmed_at
  from auth.users u
  where lower(trim(u.email)) = v_email
  limit 1;

  if v_uid is null then
    raise exception 'NOT_FOUND: user not found in auth.users'
      using errcode = 'P0002';
  end if;

  if v_confirmed_at is null then
    raise exception 'EMAIL_NOT_CONFIRMED: email must be confirmed before bootstrap'
      using errcode = 'P0001';
  end if;

  insert into site.profiles (id, role)
  values (v_uid, 'user'::site.user_role)
  on conflict (id) do nothing;

  perform set_config('site.bypass_profile_guard', 'on', true);
  update site.profiles
    set role = 'superadmin'::site.user_role,
        updated_at = now()
  where id = v_uid;
  perform set_config('site.bypass_profile_guard', 'off', true);

  perform site.write_audit(
    'bootstrap_superadmin',
    'profiles',
    v_uid::text,
    'Initial owner bootstrap via SQL Editor',
    null,
    jsonb_build_object('role', 'superadmin', 'email_masked', site.mask_email(v_email))
  );

  return v_uid;
end;
$$;

-- 4.2 Create staff invite (admin+ with strict AAL2; strictly lower role unless superadmin with confirm flag)
create or replace function site.create_staff_invite(
  p_email text,
  p_role site.user_role,
  p_days integer default 7,
  p_note text default null,
  p_confirm_superadmin boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_caller_role site.user_role;
  v_email text := lower(trim(coalesce(p_email, '')));
  v_invite_id uuid;
begin
  if v_uid is null or not site.has_role('admin'::site.user_role) then
    raise exception 'FORBIDDEN: admin role required'
      using errcode = '42501';
  end if;

  if not site.has_required_mfa(true) then
    raise exception 'MFA_REQUIRED: aal2 required to create staff invites'
      using errcode = '42501';
  end if;

  if p_role not in ('editor'::site.user_role, 'moderator'::site.user_role, 'admin'::site.user_role, 'superadmin'::site.user_role) then
    raise exception 'INVALID_ROLE: only staff roles can be invited'
      using errcode = '22023';
  end if;

  if p_days is null or p_days < 1 or p_days > 14 then
    raise exception 'INVALID_EXPIRY: invite lifetime must be between 1 and 14 days'
      using errcode = '22023';
  end if;

  if char_length(v_email) < 5 or char_length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'INVALID_EMAIL: valid email is required'
      using errcode = '22023';
  end if;

  v_caller_role := site.get_current_role();

  if v_caller_role <> 'superadmin'::site.user_role
     and site.role_rank(p_role) >= site.role_rank(v_caller_role) then
    raise exception 'FORBIDDEN: can only invite roles strictly below your own'
      using errcode = '42501';
  end if;

  if p_role = 'superadmin'::site.user_role and not coalesce(p_confirm_superadmin, false) then
    raise exception 'SUPERADMIN_CONFIRM_REQUIRED: explicit confirmation required to invite superadmin'
      using errcode = 'P0001';
  end if;

  -- Expire stale active invite for the same email automatically
  update site.staff_invites
    set revoked_at = now()
  where email_normalized = v_email
    and used_at is null
    and revoked_at is null
    and expires_at <= now();

  if exists (
    select 1 from site.staff_invites
    where email_normalized = v_email
      and used_at is null
      and revoked_at is null
      and expires_at > now()
  ) then
    raise exception 'INVITE_EXISTS: active invite already exists for this email'
      using errcode = '23505';
  end if;

  insert into site.staff_invites (
    email_normalized,
    role,
    invited_by,
    expires_at,
    note
  ) values (
    v_email,
    p_role,
    v_uid,
    now() + make_interval(days => p_days),
    nullif(left(trim(coalesce(p_note, '')), 500), '')
  )
  returning id into v_invite_id;

  perform site.write_audit(
    'create_staff_invite',
    'staff_invites',
    v_invite_id::text,
    p_note,
    null,
    jsonb_build_object(
      'email_masked', site.mask_email(v_email),
      'role', p_role,
      'days', p_days
    )
  );

  return v_invite_id;
end;
$$;

-- 4.3 Revoke staff invite
create or replace function site.revoke_staff_invite(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row site.staff_invites%rowtype;
begin
  if (select auth.uid()) is null or not site.has_role('admin'::site.user_role) then
    raise exception 'FORBIDDEN: admin role required'
      using errcode = '42501';
  end if;

  if not site.has_required_mfa(true) then
    raise exception 'MFA_REQUIRED: aal2 required to revoke staff invites'
      using errcode = '42501';
  end if;

  update site.staff_invites
    set revoked_at = now()
  where id = p_id
    and used_at is null
    and revoked_at is null
  returning * into v_row;

  if v_row.id is null then
    raise exception 'NOT_FOUND: active invite not found'
      using errcode = 'P0002';
  end if;

  perform site.write_audit(
    'revoke_staff_invite',
    'staff_invites',
    v_row.id::text,
    null,
    jsonb_build_object('role', v_row.role, 'email_masked', site.mask_email(v_row.email_normalized)),
    jsonb_build_object('revoked_at', v_row.revoked_at)
  );
end;
$$;

-- 4.4 Claim staff invite (matches authenticated user's CONFIRMED email)
create or replace function site.claim_staff_invite()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
  v_confirmed_at timestamptz;
  v_invite site.staff_invites%rowtype;
  v_old_role site.user_role;
  v_new_role site.user_role;
begin
  if v_uid is null or not site.is_account_active(v_uid) then
    raise exception 'FORBIDDEN: active authenticated account required'
      using errcode = '42501';
  end if;

  select lower(trim(u.email)), u.email_confirmed_at
    into v_email, v_confirmed_at
  from auth.users u
  where u.id = v_uid;

  if v_email is null or v_confirmed_at is null then
    raise exception 'EMAIL_NOT_CONFIRMED: verify your email before claiming an invite'
      using errcode = 'P0001';
  end if;

  select *
    into v_invite
  from site.staff_invites
  where email_normalized = v_email
    and used_at is null
    and revoked_at is null
    and expires_at > now()
  order by created_at desc
  limit 1
  for update;

  if v_invite.id is null then
    return 'NO_INVITE';
  end if;

  select role into v_old_role
  from site.profiles
  where id = v_uid;

  -- Never downgrade a user who already holds an equal or higher role
  if site.role_rank(coalesce(v_old_role, 'user'::site.user_role)) >= site.role_rank(v_invite.role) then
    v_new_role := v_old_role;
  else
    v_new_role := v_invite.role;
    perform set_config('site.bypass_profile_guard', 'on', true);
    update site.profiles
      set role = v_new_role,
          updated_at = now()
    where id = v_uid;
    perform set_config('site.bypass_profile_guard', 'off', true);
  end if;

  update site.staff_invites
    set used_at = now(),
        used_by = v_uid
  where id = v_invite.id;

  perform site.write_audit(
    'claim_staff_invite',
    'profiles',
    v_uid::text,
    null,
    jsonb_build_object('role', v_old_role),
    jsonb_build_object('role', v_new_role, 'invite_id', v_invite.id)
  );

  return v_new_role::text;
end;
$$;

-- 4.5 Request employer access (max 1 pending, max 5 per 24h)
create or replace function site.request_employer_access(
  p_company text,
  p_website text default null,
  p_details text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_company text := trim(coalesce(p_company, ''));
  v_website text := nullif(trim(coalesce(p_website, '')), '');
  v_details text := trim(coalesce(p_details, ''));
  v_recent_count integer;
  v_id uuid;
begin
  if v_uid is null or not site.is_account_active(v_uid) then
    raise exception 'FORBIDDEN: active authenticated account required'
      using errcode = '42501';
  end if;

  if char_length(v_company) < 2 or char_length(v_company) > 160 then
    raise exception 'INVALID_COMPANY: company name must be 2..160 characters'
      using errcode = '22023';
  end if;

  if v_website is not null and v_website !~* '^https?://' then
    raise exception 'INVALID_WEBSITE: website must start with http:// or https://'
      using errcode = '22023';
  end if;

  if char_length(v_details) < 10 or char_length(v_details) > 1000 then
    raise exception 'INVALID_DETAILS: details must be 10..1000 characters'
      using errcode = '22023';
  end if;

  select count(*) into v_recent_count
  from site.employer_requests r
  where r.user_id = v_uid
    and r.created_at >= now() - interval '24 hours';

  if v_recent_count >= 5 then
    raise exception 'RATE_LIMITED: maximum 5 employer requests per 24 hours'
      using errcode = 'P0001';
  end if;

  if exists (
    select 1 from site.employer_requests
    where user_id = v_uid
      and status = 'pending'
  ) then
    raise exception 'PENDING_REQUEST_EXISTS: you already have a pending employer request'
      using errcode = '23505';
  end if;

  insert into site.employer_requests (user_id, company_name, website, details)
  values (v_uid, v_company, v_website, v_details)
  returning id into v_id;

  perform site.write_audit(
    'request_employer_access',
    'employer_requests',
    v_id::text,
    null,
    null,
    jsonb_build_object('company_name', v_company, 'website', v_website)
  );

  return v_id;
end;
$$;

-- 4.6 Review employer request (moderator+ rejects; admin+ with AAL2 approves)
create or replace function site.review_employer_request(
  p_id uuid,
  p_decision text,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_req site.employer_requests%rowtype;
  v_old_role site.user_role;
  v_company_id uuid;
begin
  if p_decision not in ('approved', 'rejected') then
    raise exception 'INVALID_DECISION: expected approved or rejected'
      using errcode = '22023';
  end if;

  if p_decision = 'rejected' then
    if v_uid is null or not site.has_role('moderator'::site.user_role) then
      raise exception 'FORBIDDEN: moderator role required'
        using errcode = '42501';
    end if;
    if not site.has_required_mfa(false) then
      raise exception 'MFA_REQUIRED: MFA required'
        using errcode = '42501';
    end if;
  else
    if v_uid is null or not site.has_role('admin'::site.user_role) then
      raise exception 'FORBIDDEN: admin role required to approve employer access'
        using errcode = '42501';
    end if;
    if not site.has_required_mfa(true) then
      raise exception 'MFA_REQUIRED: aal2 required to approve employer access'
        using errcode = '42501';
    end if;
  end if;

  select * into v_req
  from site.employer_requests
  where id = p_id and status = 'pending'
  for update;

  if v_req.id is null then
    raise exception 'NOT_FOUND: pending employer request not found'
      using errcode = 'P0002';
  end if;

  update site.employer_requests
    set status = p_decision,
        reviewed_by = v_uid,
        reviewed_at = now(),
        review_note = nullif(left(trim(coalesce(p_note, '')), 1000), '')
  where id = p_id;

  if p_decision = 'approved' then
    select role into v_old_role
    from site.profiles
    where id = v_req.user_id;

    if v_old_role = 'user'::site.user_role then
      perform set_config('site.bypass_profile_guard', 'on', true);
      update site.profiles
        set role = 'employer'::site.user_role,
            updated_at = now()
      where id = v_req.user_id;
      perform set_config('site.bypass_profile_guard', 'off', true);
    end if;

    select id into v_company_id
    from site.companies
    where lower(trim(name)) = lower(trim(v_req.company_name))
    limit 1;

    if v_company_id is null then
      insert into site.companies (name, website, verified, verification_status, verification_note)
      values (
        v_req.company_name,
        v_req.website,
        false,
        'pending'::site.verification_status,
        'Created from approved employer request ' || v_req.id::text
      )
      returning id into v_company_id;
    end if;
  end if;

  perform site.write_audit(
    'review_employer_request',
    'employer_requests',
    v_req.id::text,
    p_note,
    jsonb_build_object('status', 'pending'),
    jsonb_build_object(
      'status', p_decision,
      'user_id', v_req.user_id,
      'company_id', v_company_id
    )
  );
end;
$$;

-- 4.7 Accept terms & 18+ confirmation (never read from signup metadata)
-- LEGAL: self-attestation wording and terms version retention to be reviewed by counsel.
create or replace function site.accept_terms(p_version text, p_adult boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_ver text := left(trim(coalesce(p_version, '')), 40);
begin
  if v_uid is null or site.is_banned(v_uid) then
    raise exception 'FORBIDDEN: active authenticated user required'
      using errcode = '42501';
  end if;

  if not coalesce(p_adult, false) then
    raise exception 'ADULT_REQUIRED: registration is currently available for users aged 18+'
      using errcode = 'P0001';
  end if;

  if v_ver = '' then
    raise exception 'INVALID_TERMS_VERSION: terms version is required'
      using errcode = '22023';
  end if;

  perform set_config('site.bypass_profile_guard', 'on', true);
  update site.profiles
    set adult_confirmed_at = coalesce(adult_confirmed_at, now()),
        terms_accepted_at = now(),
        terms_version = v_ver,
        updated_at = now()
  where id = v_uid;
  perform set_config('site.bypass_profile_guard', 'off', true);

  perform site.write_audit(
    'accept_terms',
    'profiles',
    v_uid::text,
    null,
    null,
    jsonb_build_object('terms_version', v_ver, 'adult_confirmed', true)
  );
end;
$$;

-- 4.8 Soft account deletion request / cancel
-- LEGAL: owner defines retention window before superadmin executes hard deletion.
create or replace function site.request_account_deletion()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role site.user_role;
  v_other_superadmins integer;
begin
  if v_uid is null then
    raise exception 'FORBIDDEN: authentication required'
      using errcode = '42501';
  end if;

  select role into v_role
  from site.profiles
  where id = v_uid;

  if v_role = 'superadmin'::site.user_role then
    select count(*) into v_other_superadmins
    from site.profiles
    where role = 'superadmin'::site.user_role
      and id <> v_uid
      and account_status = 'active'
      and not site.is_banned(id);

    if v_other_superadmins = 0 then
      raise exception 'LAST_SUPERADMIN: cannot delete the last active superadmin account'
        using errcode = 'P0001';
    end if;
  end if;

  perform set_config('site.bypass_profile_guard', 'on', true);
  update site.profiles
    set account_status = 'pending_deletion',
        deletion_requested_at = now(),
        updated_at = now()
  where id = v_uid;
  perform set_config('site.bypass_profile_guard', 'off', true);

  perform site.write_audit(
    'request_account_deletion',
    'profiles',
    v_uid::text,
    null,
    jsonb_build_object('account_status', 'active'),
    jsonb_build_object('account_status', 'pending_deletion')
  );
end;
$$;

create or replace function site.cancel_account_deletion()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'FORBIDDEN: authentication required'
      using errcode = '42501';
  end if;

  perform set_config('site.bypass_profile_guard', 'on', true);
  update site.profiles
    set account_status = 'active',
        deletion_requested_at = null,
        updated_at = now()
  where id = v_uid;
  perform set_config('site.bypass_profile_guard', 'off', true);

  perform site.write_audit(
    'cancel_account_deletion',
    'profiles',
    v_uid::text,
    null,
    jsonb_build_object('account_status', 'pending_deletion'),
    jsonb_build_object('account_status', 'active')
  );
end;
$$;

-- =============================================================================
-- 5. GRANTS & RLS POLICIES
-- =============================================================================

revoke all on site.staff_invites, site.employer_requests from public, anon, authenticated;
grant select on site.staff_invites, site.employer_requests to authenticated;

alter table site.staff_invites enable row level security;
alter table site.employer_requests enable row level security;

-- staff_invites: only admin+ with strict AAL2 may read
drop policy if exists staff_invites_select_admin on site.staff_invites;
create policy staff_invites_select_admin on site.staff_invites
  for select to authenticated
  using (
    (select site.has_role('admin'::site.user_role))
    and (select site.has_required_mfa(true))
  );

-- employer_requests: user reads own; moderator+ (with staff MFA) reads all
drop policy if exists employer_requests_select_own on site.employer_requests;
create policy employer_requests_select_own on site.employer_requests
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists employer_requests_select_staff on site.employer_requests;
create policy employer_requests_select_staff on site.employer_requests
  for select to authenticated
  using (
    (select site.has_role('moderator'::site.user_role))
    and (select site.has_required_mfa(false))
  );

-- Hide vacancies owned by accounts pending deletion from public
drop policy if exists vacancies_select_public on site.vacancies;
create policy vacancies_select_public on site.vacancies
  for select to anon, authenticated
  using (
    status = 'published'
    and deleted_at is null
    and (valid_through is null or valid_through >= now())
    and (scheduled_at is null or scheduled_at <= now())
    and (min_age >= 18 or (select site.get_setting_bool('teen_stage_enabled', false)))
    and (owner_id is null or (select site.is_account_active(owner_id)))
  );

-- Employers may create/edit ONLY their own `draft` vacancies; staff publishes
drop policy if exists vacancies_insert_employer on site.vacancies;
create policy vacancies_insert_employer on site.vacancies
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and status = 'draft'
    and (select site.has_role('employer'::site.user_role))
    and (select site.is_account_active((select auth.uid())))
  );

drop policy if exists vacancies_update_employer_draft on site.vacancies;
create policy vacancies_update_employer_draft on site.vacancies
  for update to authenticated
  using (
    owner_id = (select auth.uid())
    and status = 'draft'
    and (select site.has_role('employer'::site.user_role))
    and (select site.is_account_active((select auth.uid())))
  )
  with check (
    owner_id = (select auth.uid())
    and status = 'draft'
    and (select site.has_role('employer'::site.user_role))
    and (select site.is_account_active((select auth.uid())))
  );

-- Require active (not pending_deletion) account to submit applications & deal messages
drop policy if exists applications_insert_own on site.applications;
create policy applications_insert_own on site.applications
  for insert to authenticated
  with check (
    applicant_id = (select auth.uid())
    and (select site.is_account_active((select auth.uid())))
    and exists (
      select 1 from site.vacancies v
      where v.id = vacancy_id
        and v.status = 'published'
        and v.deleted_at is null
        and (v.valid_through is null or v.valid_through >= now())
        and (v.scheduled_at is null or v.scheduled_at <= now())
        and (v.min_age >= 18 or (select site.get_setting_bool('teen_stage_enabled', false)))
        and (v.owner_id is null or (select site.is_account_active(v.owner_id)))
    )
  );

drop policy if exists deal_messages_insert_participant on site.deal_messages;
create policy deal_messages_insert_participant on site.deal_messages
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and (select site.is_account_active((select auth.uid())))
    and (select site.is_deal_participant(deal_id))
  );

-- Function execution grants (least privilege)
revoke all on function
  site.is_account_active(uuid),
  site.bootstrap_superadmin(text),
  site.create_staff_invite(text, site.user_role, integer, text, boolean),
  site.revoke_staff_invite(uuid),
  site.claim_staff_invite(),
  site.request_employer_access(text, text, text),
  site.review_employer_request(uuid, text, text),
  site.accept_terms(text, boolean),
  site.request_account_deletion(),
  site.cancel_account_deletion()
from public, anon, authenticated;

-- bootstrap_superadmin intentionally stays ungranted (SQL Editor owner only)

grant execute on function
  site.is_account_active(uuid),
  site.create_staff_invite(text, site.user_role, integer, text, boolean),
  site.revoke_staff_invite(uuid),
  site.claim_staff_invite(),
  site.request_employer_access(text, text, text),
  site.review_employer_request(uuid, text, text),
  site.accept_terms(text, boolean),
  site.request_account_deletion(),
  site.cancel_account_deletion()
to authenticated;
