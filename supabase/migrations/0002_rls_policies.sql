-- Row Level Security: users may only ever read/write their own rows.
-- The service-role key (server-only, used for webhooks & usage increments)
-- bypasses RLS entirely and must never be shipped to the client.

alter table public.profiles enable row level security;
alter table public.websites enable row level security;
alter table public.audits enable row level security;
alter table public.audit_results enable row level security;
alter table public.subscriptions enable row level security;
alter table public.usage_tracking enable row level security;

-- profiles --------------------------------------------------------------
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

-- websites ----------------------------------------------------------------
create policy "websites_select_own" on public.websites
  for select using (auth.uid() = user_id);

create policy "websites_insert_own" on public.websites
  for insert with check (auth.uid() = user_id);

create policy "websites_update_own" on public.websites
  for update using (auth.uid() = user_id);

create policy "websites_delete_own" on public.websites
  for delete using (auth.uid() = user_id);

-- audits --------------------------------------------------------------------
create policy "audits_select_own" on public.audits
  for select using (auth.uid() = user_id);

create policy "audits_insert_own" on public.audits
  for insert with check (auth.uid() = user_id);

create policy "audits_update_own" on public.audits
  for update using (auth.uid() = user_id);

create policy "audits_delete_own" on public.audits
  for delete using (auth.uid() = user_id);

-- audit_results (no user_id column -> join through audits) -------------------
create policy "audit_results_select_own" on public.audit_results
  for select using (
    exists (
      select 1 from public.audits
      where audits.id = audit_results.audit_id
      and audits.user_id = auth.uid()
    )
  );

create policy "audit_results_insert_own" on public.audit_results
  for insert with check (
    exists (
      select 1 from public.audits
      where audits.id = audit_results.audit_id
      and audits.user_id = auth.uid()
    )
  );

-- subscriptions ---------------------------------------------------------------
create policy "subscriptions_select_own" on public.subscriptions
  for select using (auth.uid() = user_id);

-- usage_tracking ----------------------------------------------------------------
create policy "usage_tracking_select_own" on public.usage_tracking
  for select using (auth.uid() = user_id);
