-- Base table-level privileges for anon / authenticated / service_role.
--
-- RLS policies only restrict which ROWS a query can see/touch — they do
-- nothing unless the role is already allowed to run that statement on the
-- table at all. Without these grants, every query fails with
-- "permission denied for table <name>" before RLS is even evaluated.
-- (On most hosted Supabase projects these grants exist out of the box;
-- this migration makes them explicit so the schema is self-contained
-- regardless of how/where the Postgres instance was provisioned.)
--
-- service_role bypasses RLS but is still a normal Postgres role for GRANT
-- purposes — BYPASSRLS skips row-security checks, not privilege checks —
-- so it needs the same explicit grants as everything else.

grant usage on schema public to anon, authenticated, service_role;

-- service_role: full access to every table, used by the Stripe webhook and
-- any other server-only code that intentionally bypasses RLS.
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant execute on all routines in schema public to service_role;

-- Make sure any table/sequence/function added later is covered too,
-- without needing another manual grants migration.
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on routines to service_role;

-- authenticated: scoped to exactly what the signed-in user needs; RLS
-- policies (0002_rls_policies.sql) further restrict this to their own rows.
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.websites to authenticated;
grant select, insert, update, delete on public.audits to authenticated;

-- audit_results rows are written once by the audit pipeline and never
-- edited/deleted by the client afterward.
grant select, insert on public.audit_results to authenticated;

-- subscriptions/usage_tracking are mutated only via the Stripe webhook
-- (service-role client) and the check_and_increment_usage() SECURITY
-- DEFINER function — the signed-in user only ever needs to read these.
grant select on public.subscriptions to authenticated;
grant select on public.usage_tracking to authenticated;

-- anon gets nothing beyond schema USAGE: every table in this app requires
-- a signed-in user (auth.uid()), so there's no legitimate anon access path.
