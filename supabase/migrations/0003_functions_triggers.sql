-- Automation: new-user bootstrap, updated_at maintenance, atomic usage limits.

-- ---------------------------------------------------------------------------
-- Create a profile + free subscription row the moment a user signs up.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;

  insert into public.subscriptions (user_id, plan, status)
  values (new.id, 'free', 'active')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_updated_at on public.profiles;
create trigger set_updated_at before update on public.profiles
  for each row execute procedure public.set_updated_at();

drop trigger if exists set_updated_at on public.websites;
create trigger set_updated_at before update on public.websites
  for each row execute procedure public.set_updated_at();

drop trigger if exists set_updated_at on public.subscriptions;
create trigger set_updated_at before update on public.subscriptions
  for each row execute procedure public.set_updated_at();

drop trigger if exists set_updated_at on public.usage_tracking;
create trigger set_updated_at before update on public.usage_tracking
  for each row execute procedure public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Atomic "check limit then increment" for monthly audit usage.
-- Runs with definer rights so it can be called via RPC through the
-- user's own session (no service-role key needed on the hot path),
-- while still writing to a table normal users cannot INSERT/UPDATE directly.
-- ---------------------------------------------------------------------------
create or replace function public.check_and_increment_usage(p_user_id uuid, p_limit integer)
returns table (allowed boolean, audits_used integer, audits_limit integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_period_start date := date_trunc('month', now())::date;
  v_period_end date := (date_trunc('month', now()) + interval '1 month - 1 day')::date;
  v_row public.usage_tracking%rowtype;
begin
  if p_user_id <> auth.uid() then
    raise exception 'not authorized';
  end if;

  insert into public.usage_tracking (user_id, period_start, period_end, audits_used, audits_limit)
  values (p_user_id, v_period_start, v_period_end, 0, p_limit)
  on conflict (user_id, period_start)
  do update set audits_limit = p_limit
  returning * into v_row;

  if v_row.audits_used >= p_limit then
    return query select false, v_row.audits_used, p_limit;
    return;
  end if;

  -- Table-qualified: the RETURNS TABLE output column is also named
  -- audits_used, so a bare reference here is ambiguous.
  update public.usage_tracking
  set audits_used = public.usage_tracking.audits_used + 1
  where user_id = p_user_id and period_start = v_period_start
  returning * into v_row;

  return query select true, v_row.audits_used, p_limit;
end;
$$;

grant execute on function public.check_and_increment_usage(uuid, integer) to authenticated;
