# SiteAudit AI

An AI-powered website SEO auditor. Enter any public URL and get a real technical SEO crawl, Google PageSpeed Insights Core Web Vitals, and a prioritized Gemini AI action plan — backed by Supabase (auth + Postgres + RLS) and Stripe subscriptions.

## Stack

- Next.js App Router, JavaScript (no TypeScript)
- Tailwind CSS v4
- Supabase (Auth, Postgres, Row Level Security)
- Google Gemini API (`gemini-2.5-flash` by default) for AI recommendations
- Google PageSpeed Insights API
- Cheerio for HTML parsing
- Stripe for subscriptions
- Recharts, Lucide React

## Architecture

```
src/
  app/
    (marketing)/pricing          landing + pricing pages
    (auth)/{login,register,forgot-password,reset-password}
    (dashboard)/{dashboard,websites,audits,settings,billing}
    api/
      audits/                    POST = run a full audit (crawl + PSI + Gemini), GET = list
      websites/                  CRUD for tracked websites
      stripe/{checkout,portal,webhook}
      auth/callback               Supabase email-confirmation / password-reset callback
  components/
    ui/                          Button, Card, Input, Badge, ScoreRing, Skeleton, EmptyState, ErrorState, Toaster
    layout/                      Sidebar, Topbar, DashboardShell
    marketing/, dashboard/, audit/
  lib/
    supabase/{client,server,admin,middleware}.js
    seo/{fetcher,parser,scoring,audit}.js + seo/checks/*
    pagespeed/client.js
    ai/{gemini,prompts}.js
    stripe/{client,plans}.js
    security/{url-validation,rate-limit}.js  — SSRF guard + rate limiting
    validation/schemas.js        zod input schemas
    data/{account,dashboard}.js  server-only data access helpers
supabase/migrations/             SQL migrations (schema, RLS, functions/triggers)
```

### Audit pipeline (`POST /api/audits`)

1. Validate the user owns the website and hasn't exceeded their plan's monthly quota (atomic `check_and_increment_usage` Postgres function — race-safe).
2. `lib/security/url-validation.js` validates the URL is http(s), not a credentialed URL, and does not resolve (DNS-checked per redirect hop) to a private/loopback/link-local/cloud-metadata address.
3. `lib/seo/fetcher.js` fetches the page with the socket pinned to the already-validated IP (defeats DNS-rebinding), capped at 5MB / 15s, following at most 5 redirects — each re-validated.
4. `lib/seo/parser.js` (Cheerio) extracts title, meta description, headings, canonical, robots meta, images/alt, internal & external links, Open Graph, JSON-LD.
5. `lib/seo/checks/*` probes `robots.txt` / `sitemap.xml` and samples up to 15 internal links for breakage.
6. `lib/seo/scoring.js` turns all of the above into critical/warning/passed checks and a technical SEO score.
7. `lib/pagespeed/client.js` calls Google PageSpeed Insights for the requested device(s) in parallel.
8. If the plan includes AI recommendations, `lib/ai/gemini.js` sends the **real** computed results (never invented data) to Gemini, prompted to return JSON matching a fixed schema, for a structured recommendations report.
9. Everything is persisted to `audits` + `audit_results` and the audit record is returned.

## Environment variables

Copy `.env.example` to `.env.local` and fill in:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
GEMINI_MODEL=
GOOGLE_PAGESPEED_API_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PRICE_PRO=
STRIPE_PRICE_BUSINESS=
NEXT_PUBLIC_SITE_URL=
```

- **Supabase**: Project Settings → API. The service-role key is server-only — never expose it to the client.
- **Gemini**: [aistudio.google.com/apikey](https://aistudio.google.com/apikey) → create an API key. `GEMINI_MODEL` is optional and defaults to `gemini-2.5-flash`.
- **Google PageSpeed Insights**: Google Cloud Console → enable "PageSpeed Insights API" → create an API key (a separate key/project from the Gemini one above).
- **Stripe**: create two recurring Prices (Pro ₱499/mo, Business ₱1,499/mo) and set `STRIPE_PRICE_PRO`/`STRIPE_PRICE_BUSINESS` to their price IDs. `STRIPE_WEBHOOK_SECRET` comes from the webhook endpoint you register (see below).

## Database setup

In the Supabase SQL editor (or via the Supabase CLI), run the migrations in order:

```
supabase/migrations/0001_init_schema.sql
supabase/migrations/0002_rls_policies.sql
supabase/migrations/0003_functions_triggers.sql
supabase/migrations/0004_grants.sql
```

This creates `profiles`, `websites`, `audits`, `audit_results`, `subscriptions`, `usage_tracking`, enables RLS on every table, and installs:

- `handle_new_user()` — bootstraps a `profiles` + free `subscriptions` row on sign-up.
- `check_and_increment_usage(user_id, limit)` — atomic, race-safe monthly usage check-and-increment, callable by the signed-in user via RPC (no service-role key needed on the hot path).

## Local development

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`. Auth, website management, and billing require real Supabase/Stripe credentials; the audit engine additionally requires `GOOGLE_PAGESPEED_API_KEY` and `GEMINI_API_KEY` to produce real (non-placeholder) results.

## Stripe webhook (local testing)

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Use the printed `whsec_...` as `STRIPE_WEBHOOK_SECRET`.

## Deploying to Vercel

1. Push to a Git repository and import it in Vercel.
2. Set all environment variables from `.env.example` in the Vercel project settings.
3. Register a production Stripe webhook endpoint at `https://<your-domain>/api/stripe/webhook` and set `STRIPE_WEBHOOK_SECRET` to its signing secret.
4. **Execution time**: `/api/audits` runs a live crawl + PageSpeed Insights (mobile and optionally desktop) + a Gemini call, which can take 30–90 seconds. The route sets `export const maxDuration = 120`, which requires a Vercel plan that allows function durations beyond the Hobby tier's default — use Vercel Pro or higher for reliable audits.
5. Run the SQL migrations against your production Supabase project before first use.

## Plans & limits (server-enforced)

| Plan | Audits/month | Max websites | Devices | AI recommendations | PDF export | Historical comparisons |
|---|---|---|---|---|---|---|
| Free | 3 | 1 | Mobile | — | — | — |
| Pro (₱499) | 30 | 5 | Mobile + Desktop | ✅ | ✅ | — |
| Business (₱1,499) | 150 | Unlimited | Mobile + Desktop | ✅ (advanced) | ✅ | ✅ |

All limits are enforced server-side in `src/app/api/audits/route.js` and `src/app/api/websites/route.js` — never trust the client-selected plan.

## Security notes

- SSRF: `lib/security/url-validation.js` blocks localhost, loopback, private/link-local/CGNAT ranges, and cloud metadata IPs (`169.254.169.254`), re-validates DNS on every redirect hop, and the fetcher pins the TCP connection to the validated IP to close the DNS-rebinding TOCTOU window.
- Rate limiting: `lib/security/rate-limit.js` applies a sliding-window limit per user+IP on website/audit creation. It's in-memory (fine for a single instance); swap in a shared store (e.g. Upstash Redis) behind the same function signature for multi-instance deployments.
- All mutating API routes validate input with `zod` and check the Supabase session server-side; RLS is the second line of defense at the database layer.
- The Stripe service-role Supabase client and Stripe secret key are only ever imported from server-only files (`import "server-only"`).
