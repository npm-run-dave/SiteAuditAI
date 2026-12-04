-- SiteAudit AI: core schema
-- Tables: profiles, websites, audits, audit_results, subscriptions, usage_tracking

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- profiles: 1:1 with auth.users
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  plan text not null default 'free' check (plan in ('free', 'pro', 'business')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- websites: a user's tracked websites
-- ---------------------------------------------------------------------------
create table if not exists public.websites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  url text not null,
  domain text not null,
  name text,
  favicon_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, url)
);

create index if not exists idx_websites_user_id on public.websites (user_id);

-- ---------------------------------------------------------------------------
-- audits: one run of the audit engine against a website
-- ---------------------------------------------------------------------------
create table if not exists public.audits (
  id uuid primary key default gen_random_uuid(),
  website_id uuid not null references public.websites (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  url text not null,
  device text not null default 'mobile' check (device in ('mobile', 'desktop', 'both')),
  status text not null default 'pending' check (status in ('pending', 'running', 'completed', 'failed')),
  overall_score integer,
  technical_score integer,
  performance_score integer,
  accessibility_score integer,
  best_practices_score integer,
  seo_score integer,
  error_message text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_audits_user_id on public.audits (user_id);
create index if not exists idx_audits_website_id on public.audits (website_id);
create index if not exists idx_audits_created_at on public.audits (created_at desc);

-- ---------------------------------------------------------------------------
-- audit_results: structured sections of an audit (seo, pagespeed, ai, issues)
-- ---------------------------------------------------------------------------
create table if not exists public.audit_results (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid not null references public.audits (id) on delete cascade,
  section text not null check (
    section in ('seo', 'pagespeed_mobile', 'pagespeed_desktop', 'issues', 'ai_recommendations')
  ),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (audit_id, section)
);

create index if not exists idx_audit_results_audit_id on public.audit_results (audit_id);

-- ---------------------------------------------------------------------------
-- subscriptions: Stripe-backed plan state, one per user
-- ---------------------------------------------------------------------------
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro', 'business')),
  status text not null default 'active' check (
    status in ('active', 'trialing', 'past_due', 'canceled', 'incomplete', 'unpaid')
  ),
  stripe_customer_id text,
  stripe_subscription_id text,
  stripe_price_id text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_subscriptions_stripe_customer on public.subscriptions (stripe_customer_id);

-- ---------------------------------------------------------------------------
-- usage_tracking: per-user, per-calendar-month audit usage counters
-- ---------------------------------------------------------------------------
create table if not exists public.usage_tracking (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  period_start date not null,
  period_end date not null,
  audits_used integer not null default 0,
  audits_limit integer not null default 3,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, period_start)
);

create index if not exists idx_usage_tracking_user_id on public.usage_tracking (user_id);
