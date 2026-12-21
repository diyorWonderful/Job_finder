-- =============================================================================
-- JobFinder Site — Auth, Staff Invites & Employer Requests SQL Tests (20 cases)
-- =============================================================================
-- Runs inside a single rolled-back transaction (`begin; ... rollback;`).
-- Does NOT modify persistent database state.
--
-- How to run:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/site/tests/auth_tests.sql
--   or: supabase db query --local -f supabase/site/tests/auth_tests.sql
-- =============================================================================

begin;

create or replace function pg_temp.assert_true(p_cond boolean, p_msg text)
returns void language plpgsql as $$
begin
  if not coalesce(p_cond, false) then
    raise exception 'TEST FAILED: %', p_msg;
  end if;
end;
$$;

create or replace function pg_temp.set_jwt(p_role text, p_sub uuid, p_aal text default 'aal1')
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object(
    'role', p_role,
    'sub', p_sub::text,
    'aal', p_aal
  )::text, true);
  perform set_config('role', p_role, true);
end;
$$;

create or replace function pg_temp.reset_owner()
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  reset role;
end;
$$;

-- Seed isolated auth users
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role) values
  ('aaaa1111-1111-4111-8111-111111111101', 'owner@auth.test', now(), '{"display_name":"  Owner\nUser  ","locale":"uz","role":"superadmin"}', 'authenticated', 'authenticated'),
  ('aaaa1111-1111-4111-8111-111111111102', 'unconf@auth.test', null, '{"display_name":"Unconfirmed"}', 'authenticated', 'authenticated'),
  ('aaaa1111-1111-4111-8111-111111111103', 'admin@auth.test', now(), '{"display_name":"Admin"}', 'authenticated', 'authenticated'),
  ('aaaa1111-1111-4111-8111-111111111104', 'editor@auth.test', now(), '{"display_name":"Editor"}', 'authenticated', 'authenticated'),
  ('aaaa1111-1111-4111-8111-111111111105', 'invitee@auth.test', now(), '{"display_name":"Invitee"}', 'authenticated', 'authenticated'),
  ('aaaa1111-1111-4111-8111-111111111106', 'other@auth.test', now(), '{"display_name":"Other"}', 'authenticated', 'authenticated'),
  ('aaaa1111-1111-4111-8111-111111111107', 'emp@auth.test', now(), '{"display_name":"Employer Applicant"}', 'authenticated', 'authenticated')
on conflict (id) do nothing;

-- T01: metadata role='superadmin' is ignored; display_name sanitized; locale='uz' accepted
select pg_temp.assert_true(
  (select role = 'user' and locale = 'uz' and display_name = 'Owner User'
   from site.profiles where id = 'aaaa1111-1111-4111-8111-111111111101'),
  'T01: signup metadata role is ignored and display_name/locale sanitized'
);

-- T02: bootstrap_superadmin fails when JWT is present
select pg_temp.set_jwt('authenticated', 'aaaa1111-1111-4111-8111-111111111101', 'aal2');
do $$ begin
  perform site.bootstrap_superadmin('owner@auth.test');
  raise exception 'TEST FAILED: T02 bootstrap allowed with JWT';
exception when insufficient_privilege then null; end $$;
select pg_temp.reset_owner();

-- T03: bootstrap_superadmin fails for unconfirmed email
do $$ begin
  perform site.bootstrap_superadmin('unconf@auth.test');
  raise exception 'TEST FAILED: T03 bootstrap allowed for unconfirmed email';
exception when raise_exception then
  perform pg_temp.assert_true(sqlerrm like '%EMAIL_NOT_CONFIRMED%', 'T03 EMAIL_NOT_CONFIRMED');
end $$;

-- T02b: bootstrap_superadmin succeeds once without JWT, then fails on repeat
select pg_temp.assert_true(
  site.bootstrap_superadmin('owner@auth.test') = 'aaaa1111-1111-4111-8111-111111111101'::uuid,
  'T02b: bootstrap succeeds once'
);
do $$ begin
  perform site.bootstrap_superadmin('admin@auth.test');
  raise exception 'TEST FAILED: T02c second bootstrap succeeded';
exception when raise_exception then
  perform pg_temp.assert_true(sqlerrm like '%BOOTSTRAP_ALREADY_DONE%', 'T02c BOOTSTRAP_ALREADY_DONE');
end $$;

-- Assign fixture roles for subsequent tests
select set_config('site.bypass_profile_guard', 'on', true);
update site.profiles set role = 'admin' where id = 'aaaa1111-1111-4111-8111-111111111103';
update site.profiles set role = 'editor' where id = 'aaaa1111-1111-4111-8111-111111111104';
select set_config('site.bypass_profile_guard', 'off', true);

-- T04: editor cannot create staff invite
select pg_temp.set_jwt('authenticated', 'aaaa1111-1111-4111-8111-111111111104', 'aal2');
do $$ begin
  perform site.create_staff_invite('invitee@auth.test', 'editor', 7, 'bad');
  raise exception 'TEST FAILED: T04 editor created invite';
exception when insufficient_privilege then null; end $$;

-- T05: admin without aal2 cannot create invite
select pg_temp.set_jwt('authenticated', 'aaaa1111-1111-4111-8111-111111111103', 'aal1');
do $$ begin
  perform site.create_staff_invite('invitee@auth.test', 'editor', 7, 'no mfa');
  raise exception 'TEST FAILED: T05 admin without aal2 created invite';
exception when insufficient_privilege then
  perform pg_temp.assert_true(sqlerrm like '%MFA_REQUIRED%', 'T05 MFA_REQUIRED');
end $$;

-- T06: admin with aal2 cannot invite admin or superadmin
select pg_temp.set_jwt('authenticated', 'aaaa1111-1111-4111-8111-111111111103', 'aal2');
do $$ begin
  perform site.create_staff_invite('invitee@auth.test', 'admin', 7, 'escalate');
  raise exception 'TEST FAILED: T06 admin invited admin';
exception when insufficient_privilege then null; end $$;

do $$ begin
  perform site.create_staff_invite('invitee@auth.test', 'superadmin', 7, 'escalate', true);
  raise exception 'TEST FAILED: T06b admin invited superadmin';
exception when insufficient_privilege then null; end $$;

-- T07: superadmin inviting superadmin requires confirm flag
select pg_temp.set_jwt('authenticated', 'aaaa1111-1111-4111-8111-111111111101', 'aal2');
do $$ begin
  perform site.create_staff_invite('second-super@auth.test', 'superadmin', 7, 'missing confirm', false);
  raise exception 'TEST FAILED: T07 superadmin invited without confirm flag';
exception when raise_exception then
  perform pg_temp.assert_true(sqlerrm like '%SUPERADMIN_CONFIRM_REQUIRED%', 'T07 SUPERADMIN_CONFIRM_REQUIRED');
end $$;

-- T08: admin with aal2 creates editor invite successfully and writes audit_log
select pg_temp.set_jwt('authenticated', 'aaaa1111-1111-4111-8111-111111111103', 'aal2');
select pg_temp.assert_true(
  site.create_staff_invite('  INVITEE@auth.test ', 'editor', 7, 'New editor') is not null,
  'T08: admin created editor invite'
);
select pg_temp.assert_true(
  (select count(*) from site.audit_log where action = 'create_staff_invite') >= 1,
  'T08b: create_staff_invite audited'
);

-- T09: another user with different email gets NO_INVITE and stays user
select pg_temp.set_jwt('authenticated', 'aaaa1111-1111-4111-8111-111111111106', 'aal1');
select pg_temp.assert_true(site.claim_staff_invite() = 'NO_INVITE', 'T09: foreign email gets NO_INVITE');
select pg_temp.assert_true(
  (select role = 'user' from site.profiles where id = 'aaaa1111-1111-4111-8111-111111111106'),
  'T09b: foreign user remains user'
);

-- T10: unconfirmed email fails claim_staff_invite with EMAIL_NOT_CONFIRMED
select pg_temp.set_jwt('authenticated', 'aaaa1111-1111-4111-8111-111111111102', 'aal1');
do $$ begin
  perform site.claim_staff_invite();
  raise exception 'TEST FAILED: T10 unconfirmed email claimed invite';
exception when raise_exception then
  perform pg_temp.assert_true(sqlerrm like '%EMAIL_NOT_CONFIRMED%', 'T10 EMAIL_NOT_CONFIRMED');
end $$;

-- T11: invited confirmed user claims invite -> becomes editor; repeat returns NO_INVITE
select pg_temp.set_jwt('authenticated', 'aaaa1111-1111-4111-8111-111111111105', 'aal1');
select pg_temp.assert_true(site.claim_staff_invite() = 'editor', 'T11: invitee becomes editor');
select pg_temp.assert_true(site.claim_staff_invite() = 'NO_INVITE', 'T11b: second claim returns NO_INVITE');

-- T12 & T13: expired and revoked invites cannot be claimed
select pg_temp.reset_owner();
insert into site.staff_invites (id, email_normalized, role, invited_by, created_at, expires_at)
values ('bbbb1111-1111-4111-8111-111111111101', 'other@auth.test', 'moderator', 'aaaa1111-1111-4111-8111-111111111103', now() - interval '10 days', now() - interval '1 day');
select pg_temp.set_jwt('authenticated', 'aaaa1111-1111-4111-8111-111111111106', 'aal1');
select pg_temp.assert_true(site.claim_staff_invite() = 'NO_INVITE', 'T12: expired invite returns NO_INVITE');

select pg_temp.reset_owner();
update site.staff_invites set expires_at = now() + interval '5 days', revoked_at = now()
where id = 'bbbb1111-1111-4111-8111-111111111101';
select pg_temp.set_jwt('authenticated', 'aaaa1111-1111-4111-8111-111111111106', 'aal1');
select pg_temp.assert_true(site.claim_staff_invite() = 'NO_INVITE', 'T13: revoked invite returns NO_INVITE');

-- T14: accept_terms requires adult = true
do $$ begin
  perform site.accept_terms('2026-01', false);
  raise exception 'TEST FAILED: T14 accept_terms succeeded with adult=false';
exception when raise_exception then
  perform pg_temp.assert_true(sqlerrm like '%ADULT_REQUIRED%', 'T14 ADULT_REQUIRED');
end $$;
select site.accept_terms('2026-01', true);
select pg_temp.assert_true(
  (select adult_confirmed_at is not null and terms_accepted_at is not null and terms_version = '2026-01'
   from site.profiles where id = 'aaaa1111-1111-4111-8111-111111111106'),
  'T14b: accept_terms records timestamps and version'
);

-- T15: direct profile update cannot tamper with protected fields
do $$ begin
  update site.profiles set account_status = 'pending_deletion' where id = 'aaaa1111-1111-4111-8111-111111111106';
  raise exception 'TEST FAILED: T15 direct account_status update succeeded';
exception when insufficient_privilege then null; end $$;

do $$ begin
  update site.profiles set terms_version = 'fake' where id = 'aaaa1111-1111-4111-8111-111111111106';
  raise exception 'TEST FAILED: T15b direct terms_version update succeeded';
exception when insufficient_privilege then null; end $$;

-- T16: request_employer_access creates pending request; duplicate blocked; isolation enforced
select pg_temp.set_jwt('authenticated', 'aaaa1111-1111-4111-8111-111111111107', 'aal1');
select pg_temp.assert_true(
  site.request_employer_access('Acme Lab', 'https://acme.example', 'We hire junior interns for design tasks.') is not null,
  'T16: employer request created'
);
do $$ begin
  perform site.request_employer_access('Acme Lab 2', 'https://acme.example', 'Duplicate pending request test message.');
  raise exception 'TEST FAILED: T16b duplicate pending request allowed';
exception when unique_violation then null; end $$;

select pg_temp.set_jwt('authenticated', 'aaaa1111-1111-4111-8111-111111111106', 'aal1');
select pg_temp.assert_true(
  (select count(*) from site.employer_requests) = 0,
  'T16c: user cannot read foreign employer_requests'
);

-- T17: admin+aal2 approves employer request -> role becomes employer and pending company created
select pg_temp.set_jwt('authenticated', 'aaaa1111-1111-4111-8111-111111111103', 'aal2');
do $$
declare v_req_id uuid;
begin
  select id into v_req_id from site.employer_requests where user_id = 'aaaa1111-1111-4111-8111-111111111107' limit 1;
  perform site.review_employer_request(v_req_id, 'approved', 'Looks legitimate');
end $$;
select pg_temp.assert_true(
  (select role = 'employer' from site.profiles where id = 'aaaa1111-1111-4111-8111-111111111107'),
  'T17: approved user becomes employer'
);
select pg_temp.assert_true(
  exists (select 1 from site.companies where name = 'Acme Lab' and verification_status = 'pending'),
  'T17b: pending company created on approval'
);

-- T18: employer inserts own draft vacancy, cannot publish directly
select pg_temp.set_jwt('authenticated', 'aaaa1111-1111-4111-8111-111111111107', 'aal1');
insert into site.vacancies (id, slug, owner_id, title_ru, description_ru, min_age, status)
values ('cccc1111-1111-4111-8111-111111111101', 'emp-draft-1', 'aaaa1111-1111-4111-8111-111111111107', 'Draft by employer', 'Employer draft vacancy description ok.', 18, 'draft');

do $$ begin
  insert into site.vacancies (slug, owner_id, title_ru, description_ru, min_age, status)
  values ('emp-pub-bad', 'aaaa1111-1111-4111-8111-111111111107', 'Publish attempt', 'Should be blocked by RLS.', 18, 'published');
  raise exception 'TEST FAILED: T18 employer published vacancy directly';
exception when insufficient_privilege then null; end $$;

-- T19: soft deletion hides owner's published vacancy; cancel restores; last superadmin blocked
select pg_temp.reset_owner();
update site.vacancies set status = 'published', published_at = now(), valid_through = now() + interval '5 days'
where id = 'cccc1111-1111-4111-8111-111111111101';

select pg_temp.set_jwt('authenticated', 'aaaa1111-1111-4111-8111-111111111107', 'aal1');
select site.request_account_deletion();
set local role anon;
select pg_temp.assert_true(
  (select count(*) from site.vacancies where id = 'cccc1111-1111-4111-8111-111111111101') = 0,
  'T19: pending_deletion hides owner vacancies from public'
);
select pg_temp.set_jwt('authenticated', 'aaaa1111-1111-4111-8111-111111111107', 'aal1');
select site.cancel_account_deletion();
set local role anon;
select pg_temp.assert_true(
  (select count(*) from site.vacancies where id = 'cccc1111-1111-4111-8111-111111111101') = 1,
  'T19b: cancel_account_deletion restores visibility'
);

-- Last superadmin cannot request deletion
select pg_temp.set_jwt('authenticated', 'aaaa1111-1111-4111-8111-111111111101', 'aal2');
do $$ begin
  perform site.request_account_deletion();
  raise exception 'TEST FAILED: T19c last superadmin requested deletion';
exception when raise_exception then
  perform pg_temp.assert_true(sqlerrm like '%LAST_SUPERADMIN%', 'T19c LAST_SUPERADMIN');
end $$;

-- T20: audit_log remains immutable
select pg_temp.reset_owner();
do $$ begin
  delete from site.audit_log where action = 'create_staff_invite';
  raise exception 'TEST FAILED: T20 audit_log row was deleted';
exception when insufficient_privilege then null; end $$;

rollback;
