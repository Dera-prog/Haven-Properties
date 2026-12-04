# Haven

Haven is the simple way for landlords and agents in Nigeria to manage rent, tenants and repairs. Payments are confirmed automatically, reminders go out on WhatsApp (or open ready-to-send when WhatsApp is not connected), and everyone — owner, agent, caretaker and tenant — works from the same record. No more screenshots, notebooks or awkward follow-ups.

- **Live demo:** https://haven-properties-sable.vercel.app
- **Static marketing mirror:** https://dera-prog.github.io/Haven-Properties/
- **Repository:** https://github.com/Dera-prog/Haven-Properties
- **Stack:** React 19 + Vite 7 + Tailwind 4 on the web, Fastify 5 + Drizzle ORM on the API, PostgreSQL (Neon in production), deployed on Vercel.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FDera-prog%2FHaven-Properties&env=DATABASE_URL,JWT_SECRET,WEB_ORIGIN,CRON_SECRET&project-name=haven-properties)

The clone asks for four variables before the first build: `DATABASE_URL` (Neon pooled connection string), `JWT_SECRET`, `WEB_ORIGIN` (the deployment origin) and `CRON_SECRET`. Production deploys run pending migrations automatically, so the database must exist before the first build.


## What it looks like

| | |
|:--:|:--:|
| ![Public landing page — rent board, receipt and rent story](docs/screenshots/marketing-hero.png) | ![Scroll-driven product tour](docs/screenshots/product-tour.png) |
| ![Owner dashboard — collected, outstanding, occupancy, arrears](docs/screenshots/owner-dashboard.png) | ![Settlements — what each landlord is owed and what has been paid out](docs/screenshots/settlements.png) |
| ![Payments and receipts ledger](docs/screenshots/payments.png) | ![Properties and units](docs/screenshots/properties.png) |
| ![Tenant portal — rent due, receipts, lease, repairs](docs/screenshots/tenant-portal.png) | ![Agent dashboard — commission, deals, managed properties](docs/screenshots/agent-dashboard.png) |

Captured from the live demo at 1440×900; every screen is driven by real seeded data, not mocks.

---

## Table of contents

1. [Who Haven is for](#who-haven-is-for)
2. [Feature tour](#feature-tour)
3. [How rent works](#how-rent-works)
4. [Payments and receipts](#payments-and-receipts)
5. [Reminders and WhatsApp](#reminders-and-whatsapp)
6. [Architecture](#architecture)
7. [Repository layout](#repository-layout)
8. [Local development](#local-development)
9. [Environment variables](#environment-variables)
10. [Database and migrations](#database-and-migrations)
11. [API reference](#api-reference)
12. [Demo data and accounts](#demo-data-and-accounts)
13. [Deployment](#deployment)
14. [Docker](#docker)
15. [Scripts](#scripts)
16. [Testing and QA](#testing-and-qa)
17. [Troubleshooting](#troubleshooting)
18. [Security notes](#security-notes)
19. [Current limitations](#current-limitations)
20. [License](#license)

---

## Who Haven is for

Haven is a multi-tenant app: each **workspace** is one landlord's portfolio or one agency's book of business. Every record — properties, units, tenants, leases, charges, payments, repairs — belongs to a workspace.

| Role | What they see | Can do |
| --- | --- | --- |
| **Owner** | Landlord dashboard: rent collected, outstanding, occupancy, open repairs, portfolio performance, recent activity | Everything a manager can do — add properties and units, rent out units, record payments, send reminders, manage repairs, view owner statements and history |
| **Agent** | Commission-first dashboard: deals closed, commission earned, available listings, rent board for managed properties | Manage properties and tenants, record payments, send reminders, view agent statements and deal records |
| **Caretaker** | Task list and repair queue | See assigned repairs, update repair status, add messages |
| **Tenant** | Tenant portal: rent due, ledger, receipts, lease, repairs, updates | Pay online (when Paystack is connected), report repairs, view and share receipts, read announcements |

Tenant accounts are created either when a manager adds a tenant (a `haven2026` starter password is provisioned) or when the tenant signs up at `/tenant/signup`. A tenant account links to a lease only when the email **and** phone number match what the manager entered; mismatches are rejected so one person cannot claim another tenant's lease.

---

## Feature tour

### Public marketing site

- `/` — landing page with product story and calls to action
- `/features` — feature breakdown
- `/pricing` — Starter (free, 1 property / 5 units), Growth (₦10,000/month, 3 properties / 25 units, automatic transfer confirmation, owner statements, agent role), Portfolio (₦25,000/month, unlimited properties, all roles, priority support)
- `/about`, `/contact`
- Per-page title, description and social metadata via the `usePageMeta` helper; `og.png` for link previews
- Public receipt verification at `/r/:reference` (no login required)

### Manager workspace (`/app`)

**Dashboard** — role-aware:

- Owner view: four clickable stat tiles (rent collected → payments, outstanding → rent board, occupancy → properties, open repairs → repairs), monthly collection chart (season starts in February), portfolio performance rows that reflect each property's real state (sold/rented deal summary or occupancy plus arrears), and recent activity.
- Agent view: commission and deals first (closed deals, commission earned, available listings), the properties-you-manage preview sorted with available listings first, deal cards showing the buyer/tenant, agent fee and deal value, and the rent board.

**Properties and units**

- Property list with search, photos, listing status and occupancy
- Add property (`/app/properties/new`) as a routed page with a photo picker
- Property detail: units, tenants, due dates, balances, per-unit status (paid / partial / due / overdue / vacant), live totals for occupied, vacant, monthly income and arrears
- Add unit, add tenant to a unit (creates the lease, charge schedule and virtual account reference in one transaction), delete unit, delete property (blocked with `409 property_has_lease` once any lease exists, so rent history is never destroyed)
- Mark a property **rented** or **sold** (`/app/properties/:id/status`) with buyer/tenant, deal amount, agent fee and closing date; this writes a `deal` activity row and powers deal records

**Payments**

- Rent board: each active lease's current charge, balance, days late, status and a one-click reminder
- Record payment modal (transfer / cash / card) with reference, date and note; payments are allocated across the lease's charge schedule
- Payment history, receipt view, shareable receipt link, public verification page
- Filter by property/tenant; monthly totals

**Repairs**

- Repair queue with priority, status (`new` → `assigned` → `in_progress` → `resolved`), photos, assignee and threaded messages
- Managers and caretakers both work the queue; tenants file repairs from the portal

**Reports and statements**

- Owner statement per property: rent collected, expenses (currently zero), a 5% agent fee line, net to owner, statement month
- Agent statement: rent collected per property in the season (February to date), the 5% commission on collections, and net to owner. Deal fees on sold/rented listings are separate and live on the deal records.
- Deal documents: tenancy agreement and commission invoice (agent), sale agreement and commission invoice (sold), openable from the deal record

**History**

- Lifetime and this-year collections, expected vs collected, arrears, settlement percentage, payment methods, monthly chart since February, per-property breakdown
- Agent view adds deal and commission context; owner view adds lifetime landlord totals
- Historical payments survive when a lease ends, so ending a tenancy does not rewrite the books

**Deal records**

- `/app/deals/:id` — hero with Sold for / Annual rent, Agent fee, Buyer/Tenant and Closed date; the same fee is labelled Commission in the deal details (property, landlord, location, deal reference), alongside links to the agreement and invoice documents
- Activity deal cards on the dashboard link straight to the record

**Workspace and account**

- Settings: workspace name, notification preferences (WhatsApp / SMS / email toggles, reminder days), integration status (Paystack, WhatsApp Business API), team list, announcements
- Account: detailed owner/agent account summary
- Profile: name, phone, password change (minimum 11 characters)
- Global search overlay (`Ctrl K`)

### Tenant portal (`/portal`)

- Overview with a first-run checklist, current rent due and quick actions
- Rent history and ledger, receipts (view, share, verify)
- Pay online via Paystack checkout when configured; otherwise Paystack returns `enabled: false` and the portal tells the tenant to pay by transfer while the manager records the receipt
- Lease details, repair reporting and updates/announcements

### Caretaker tasks (`/tasks`)

- Assigned repairs, status updates, repair threads

### PWA

The web app is installable (manifest, icons, auto-update service worker). Page loads are never served from a stale cached shell — `navigateFallback` is disabled and the service worker polls for updates.

---

## How rent works

1. **A lease is created** when a manager adds a tenant to a vacant unit. Creating the lease also creates:
   - a **charge schedule** from the start date to the end date, split by frequency (monthly / quarterly / biannual / annual) and by the number of installments; amounts are split evenly in kobo with the remainder assigned to the earliest charges,
   - a **virtual account reference** (10 digits, Wema Bank by default) shown on the lease for transfer instructions.
2. **Charges** are the rent book: one row per due date with amount and label (e.g. "November 2026 rent").
3. **Payments** are recorded against the lease. Each payment is applied to the oldest unpaid charge first.
4. **The current charge** for a lease is chosen as: oldest unpaid arrears → this month's charge → next unpaid charge → latest charge. That is what the rent board and dashboards show.
5. **Statuses** are derived, never stored:
   - `paid` — balance is zero
   - `partial` — some money received, due date not passed
   - `due` — nothing received, due date not passed
   - `overdue` — balance remains after the due date
   - A unit with no active lease is `vacant`.

Ending a lease (status `ended`) removes it from the rent board, arrears and occupancy counts immediately, while its payments and charges remain available to history. Vacating a unit also sets the unit status to `vacant`.

Money is stored as **kobo** (integers). The UI formats with ₦ and compact suffixes (`₦585K`, `₦45M`). Dates are stored as `date`/UTC timestamps; the collection season runs **February to date**.

---

## Payments and receipts

- **Manual recording** — managers record transfer, cash or card payments with an optional date, reference and note. Manual receipt references look like `HVN-2026-ABC123`.
- **Online checkout** — tenants pay through Paystack:
  - `POST /api/checkout` creates a `payment_attempts` row and initialises Paystack with the tenant's email, the outstanding amount and a `HVN-<uuid>` reference; the callback returns to `/portal`.
  - `GET /api/checkout/verify?reference=...` verifies server-side and confirms the payment if Paystack reports success.
  - `POST /api/webhooks/paystack` validates the `x-paystack-signature` HMAC against the raw request body, then confirms `charge.success` events. Confirmation is idempotent: a repeated webhook does not double-count a payment.
- **Receipts** — every payment gets a receipt page and a public verification link (`/r/:reference`) that shows the tenant, property, unit, amount, date and method.
- If `PAYSTACK_SECRET_KEY` is unset, checkout returns `enabled: false` and the webhook returns `503 not_configured`; the rest of the app keeps working with manual payments.

---

## Reminders and WhatsApp

- **Manual reminders** — from the rent board, Haven builds the message, stores a `reminders` row and either sends it through the WhatsApp Cloud API or returns a `wa.me` link for a human to send.
- **Daily auto-reminders** — Vercel Cron calls `GET /api/cron/reminders` at **07:00 UTC** every day. The route requires `Authorization: Bearer $CRON_SECRET` (Vercel sends this automatically when `CRON_SECRET` is set on the project). For each workspace with WhatsApp enabled, it walks the rent board, applies the workspace reminder window (`reminder_days`, default 3), skips charges already reminded, and sends through the template.
- **Configuration** — WhatsApp needs `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` and a pre-approved template (`WHATSAPP_TEMPLATE_NAME`). Callback verification and delivery receipts use `WHATSAPP_VERIFY_TOKEN` and `WHATSAPP_APP_SECRET`; the webhook lives at `POST /api/whatsapp/webhook`.
- **Without WhatsApp** — reminders are recorded with status `manual` and the UI opens WhatsApp with the message pre-filled. The cron route returns `whatsapp: false` and sends nothing.

Notification preferences (WhatsApp / SMS / email, reminder days) are stored per user in `user_settings`. SMS is shown in Settings as the fallback channel but is not connected to a provider yet.

---

## Architecture

```
Browser (React SPA, installable PWA)
        │  fetch /api/* (Bearer JWT)
        ▼
Vercel function  api/index.ts  ──►  Fastify app (apps/api/src/app.ts)
        │                              │
        │                              ├─ Zod validation
        │                              ├─ JWT auth + role guards
        │                              ├─ Drizzle ORM
        │                              ▼
        │                         PostgreSQL (Neon in prod)
        │
        └─ static assets from apps/web/dist (SPA fallback rewrite)

Vercel Cron (07:00) ──► /api/cron/reminders ──► WhatsApp Cloud API
Paystack ──► /api/webhooks/paystack
Meta WhatsApp ──► /api/whatsapp/webhook
```

- One Fastify instance is built once per serverless instance and shared across invocations.
- `vercel.json` rewrites `/api/:path*` to `/api/index?__path=:path*`; `api/index.ts` restores the path and hands plain `req`/`res` to Fastify's HTTP server.
- Auth is stateless: JWT signed with `HS256` (30-day expiry), passwords hashed with `scrypt` and a random salt. The browser stores the token under `haven.token` and sends `Authorization: Bearer <token>`; a `401` fires a global `UNAUTHORIZED_EVENT` that returns the user to login.
- Role guards (`requireUser`, `requireRole`) are applied per route; workspace scoping is enforced in queries with `workspaceId`.

---

## Repository layout

```
haven/
├─ api/
│  └─ index.ts                 # Vercel function entry (rewrites __path → /api/...)
├─ apps/
│  ├─ api/                     # Fastify API
│  │  ├─ src/
│  │  │  ├─ app.ts             # CORS, raw-body parser, error handler, route registration
│  │  │  ├─ server.ts          # Local HTTP server
│  │  │  ├─ serverless.ts      # Vercel handler
│  │  │  ├─ env.ts             # Loads .env / ../../.env when present
│  │  │  ├─ migrate.ts         # Drizzle migrator
│  │  │  ├─ seed.ts            # Demo workspace reset + seed
│  │  │  ├─ db/                # schema.ts, db client
│  │  │  ├─ lib/               # auth, guards, money, rent board, billing, paystack,
│  │  │  │                     # whatsapp, reminders, commission, payments
│  │  │  └─ routes/            # auth, dashboard, history, deals, properties,
│  │  │                        # payments, repairs, reports, workspace, portal,
│  │  │                        # reminders, whatsapp, cron
│  │  └─ drizzle.config.ts
│  └─ web/                     # React SPA
│     ├─ src/
│     │  ├─ pages/             # marketing, auth, manager, tenant, caretaker pages
│     │  ├─ components/        # AppShell, PortalShell, activity feed, modals, UI kit
│     │  ├─ lib/               # api client, types, format, seo
│     │  └─ App.tsx            # All routes
│     └─ vite.config.ts        # Tailwind, PWA, /api dev proxy
├─ db/migrations/              # Drizzle SQL migrations + meta
├─ scripts/migrate-production.mjs
├─ api/index.ts
├─ docker-compose.yml
├─ vercel.json
├─ .env.example
└─ .github/workflows/ci.yml
```

---

## Local development

### Prerequisites

- **Node.js 20+** (CI uses Node 24, and the repo is developed on 24)
- **npm** (the repo uses npm workspaces; `package-lock.json` is committed)
- **PostgreSQL 17** — either Docker (recommended) or your own local server
- Optional: **Docker** for the full stack, **Paystack/WhatsApp credentials** for those integrations

### Quick start (database in Docker, app on the host)

```bash
git clone https://github.com/Dera-prog/Haven-Properties.git
cd Haven-Properties

cp .env.example .env          # fill in anything optional you need
npm install

docker compose up -d db       # Postgres 17 on localhost:5433
npm run db:migrate            # apply db/migrations
npm run db:seed               # create the demo workspace and logins

npm run dev                   # API on :4000, web on :5173
```

Open http://localhost:5173 and sign in with a demo account (below). The Vite dev server proxies `/api` to `http://localhost:4000`; override with `API_PROXY=http://localhost:4001 npm run dev`.

### Alternative: full stack in Docker

```bash
docker compose up --build
```

This builds the API and web images, waits for Postgres, runs migrations, and serves:

- Web (nginx) — http://localhost:5173
- API — http://localhost:4000 (health at `/api/health`)
- Postgres — `localhost:5433` (user `haven`, database `haven`; password from `.env`/compose default for local only)

### Resetting local data

```bash
docker compose down -v       # removes the haven-db volume
docker compose up -d db
npm run db:migrate
npm run db:seed
```

`db:seed` deletes any workspace named **Haven** (and cascades its data) before recreating it. Never point `db:seed` at production data you care about.

### Useful local URLs

| URL | What |
| --- | --- |
| http://localhost:5173 | Manager/agent app + marketing site |
| http://localhost:5173/login | Staff login |
| http://localhost:5173/tenant/login | Tenant login |
| http://localhost:5173/tenant/signup | Tenant signup |
| http://localhost:5173/portal | Tenant portal |
| http://localhost:5173/tasks | Caretaker tasks |
| http://localhost:4000/api/health | API health check |

---

## Environment variables

Copy `.env.example` to `.env` at the repo root. The API loads `.env` from its working directory and then `../../.env`, so root-level values work for both local and Docker runs (Docker injects its own values).

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string. A local default (`postgres://haven:haven_dev_password@localhost:5433/haven`) is used if unset. SSL is enabled automatically for `neon.tech` / `sslmode=require` URLs. |
| `JWT_SECRET` | yes in production | Signs session tokens (30-day expiry). Changing it logs everyone out. The code falls back to a development-only string locally; set a long random value in production. |
| `PORT` | no | API port (default `4000`). |
| `WEB_ORIGIN` | yes in production | Comma-separated allowed browser origins for CORS and checkout redirects (e.g. `https://haven.example.com,https://www.haven.example.com`). `*.vercel.app` origins are also allowed. |
| `PAYSTACK_SECRET_KEY` | no | Enables tenant checkout, payment verification and the Paystack webhook. Without it, online payment is disabled and manual payments still work. |
| `WHATSAPP_TOKEN` | no | WhatsApp Cloud API access token. |
| `WHATSAPP_PHONE_NUMBER_ID` | no | WhatsApp sender phone number ID. |
| `WHATSAPP_TEMPLATE_NAME` | no | Pre-approved reminder template name. If unset, free-form text is sent (only valid inside an open 24-hour customer service window). |
| `WHATSAPP_TEMPLATE_LANG` | no | Template language code (default `en`). |
| `WHATSAPP_VERIFY_TOKEN` | no | Shared secret for Meta's webhook verification handshake. |
| `WHATSAPP_APP_SECRET` | no | Validates `x-hub-signature-256` on incoming WhatsApp webhooks. Without it the webhook rejects requests. |
| `WHATSAPP_API_VERSION` | no | Graph API version (default `v21.0`). |
| `CRON_SECRET` | yes for cron | Bearer token required by `/api/cron/reminders`. Vercel Cron sends it automatically when the variable exists on the project. |
| `VITE_API_URL` | no | Web build-time API origin. Leave empty for same-origin `/api` (default in production and via the Vite dev proxy). |
| `API_PROXY` | no | Vite dev-server proxy target for `/api` (default `http://localhost:4000`). |

Never commit real values. `.env`, `.env.local`, `.env.*.local` and `shots/` are gitignored; `.env.example` contains placeholders only.

---

## Database and migrations

- **Schema:** `apps/api/src/db/schema.ts` (Drizzle PostgreSQL). Tables:
  `workspaces`, `users`, `user_settings`, `properties`, `units`, `tenants`, `leases`, `charges`, `payments`, `payment_attempts`, `maintenance_requests`, `maintenance_messages`, `activity`, `announcements`, `reminders`.
- **Migrations:** SQL files in `db/migrations/`, tracked in `db/migrations/meta` and applied in order.
- **Client:** a shared `pg` pool (`max: 5`) with optional SSL; `DATABASE_URL` comes from the environment.

Commands (run from the repo root):

```bash
npm run db:generate   # diff schema.ts → a new SQL migration (drizzle-kit)
npm run db:migrate    # apply pending migrations
npm run db:seed       # reset the demo workspace and reseed (destructive for that workspace)
```

To change the schema: edit `apps/api/src/db/schema.ts`, run `npm run db:generate`, review the generated SQL, then `npm run db:migrate` locally and commit the migration. Production migrations run automatically on deploy (next section).

---

## API reference

Base path: `/api`. All responses are JSON. Errors use `{ "error": "code", "message": "human readable" }`; Zod validation failures return `400 validation_error`.

### Auth and account

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| POST | `/auth/login` | public | Email + password → `{ token, user }` |
| POST | `/auth/register` | public | Creates a workspace and owner/agent user. Phone must be 11 digits; password ≥ 11 characters |
| POST | `/auth/tenant/register` | public | Tenant account (no workspace yet); optional move-in date and preferred unit |
| GET | `/auth/me` | any signed-in user | Current session user |
| GET | `/profile` | any signed-in user | Profile details |
| PATCH | `/profile` | any signed-in user | Update name/phone |
| POST | `/profile/password` | any signed-in user | Current + new password (≥ 11 characters) |

### Dashboard, history and deals

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| GET | `/dashboard` | owner, agent | Role-aware stats, grouped rent board, activity, deals, commission |
| GET | `/history` | owner, agent | Lifetime/monthly collections, methods, properties, records, commission |
| GET | `/deals/:id` | owner, agent | Deal record built from the `deal` activity entry |
| GET | `/properties` | owner, agent | Property summaries (occupancy, monthly income, arrears) |
| POST | `/properties` | owner, agent | Create a property |
| GET | `/properties/:id` | owner, agent | Property + units + tenants + balances, linked deal |
| PATCH | `/properties/:id/status` | owner, agent | Mark available / rented / sold with party, amount, fee, close date |
| DELETE | `/properties/:id` | owner, agent | `409` if the property has any lease |
| POST | `/properties/:id/units` | owner, agent | Add a unit |
| DELETE | `/units/:id` | owner, agent | Delete a unit |
| GET | `/units/:id` | owner, agent | Unit detail |
| POST | `/units/:id/tenant` | owner, agent | Add tenant → creates tenant, lease, charge schedule, virtual account; links an existing tenant account by email + phone |

### Payments

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| GET | `/payments` | owner, agent | Payment list with tenant, property, unit, method |
| GET | `/payments/:id` | signed-in | Payment/receipt detail |
| POST | `/payments` | owner, agent | Record a manual payment against a lease |
| POST | `/checkout` | tenant | Create a Paystack checkout for the outstanding charge |
| GET | `/checkout/verify` | tenant | Verify a Paystack reference and confirm the payment |
| POST | `/webhooks/paystack` | Paystack | HMAC-validated `charge.success` handling |
| GET | `/public/receipts/:reference` | public | Receipt verification payload |

### Repairs, reports, workspace and portal

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| GET | `/repairs` | signed-in (role-scoped) | Repair queue |
| POST | `/repairs` | tenant (and managers) | File a repair |
| GET | `/repairs/:id` | signed-in (role-scoped) | Repair detail + messages |
| PATCH | `/repairs/:id` | owner, agent, caretaker | Status / assignee |
| POST | `/repairs/:id/messages` | signed-in participants | Add a message |
| GET | `/reports` | owner, agent | Owner statements per property + agent statements (season from February) |
| GET | `/reports/:propertyId` | owner, agent | Single-property statement |
| GET | `/settings` | owner, agent | Workspace settings + integration status |
| PATCH | `/settings/notifications` | signed-in | Notification toggles and reminder days |
| GET | `/team` | owner, agent | Workspace team |
| PATCH | `/workspace` | owner, agent | Rename workspace |
| GET | `/announcements` | owner, agent | Announcement list |
| POST | `/announcements` | owner, agent | Publish an announcement |
| GET | `/me/lease` | tenant | Active lease, ledger, receipts, stats |
| GET | `/me/repairs` | tenant | My repairs |
| GET | `/me/tasks` | caretaker | Assigned tasks |
| GET | `/me/announcements` | tenant | Workspace announcements |
| GET | `/me/directory` | owner, agent, caretaker | Occupied units for pickers |
| POST | `/reminders` | owner, agent | Send or prepare a reminder for a lease |
| GET | `/reminders/:id` | signed-in | Reminder status |
| GET | `/whatsapp/webhook` | Meta | Verification handshake |
| POST | `/whatsapp/webhook` | Meta | Inbound messages / delivery statuses |
| GET | `/cron/reminders` | Vercel Cron | Daily auto-reminder run (Bearer `CRON_SECRET`) |
| GET | `/health` | public | `{ ok: true, service: "haven-api" }` |

---

## Demo data and accounts

`npm run db:seed` creates the **Haven** workspace with three properties (Sunrise Court, Palm View Estate, Ocean Crest), units, tenants, leases, charge schedules, payments back to February, repairs, announcements, reminders and activity. The live demo extends this with the agency dataset (13 properties and closed deals).

| Email | Password | Role |
| --- | --- | --- |
| `ngozi@haven.ng` | `haven2026` | Owner (landlord dashboard, portfolio, statements) |
| `loretta@haven.ng` | `haven2026` | Agent (Haven workspace — the tenant-facing property manager) |
| `tunde@haven.ng` | `haven2026` | Agent (commission, deals, agency properties) |
| `musa@haven.ng` | `haven2026` | Caretaker (tasks, repairs) |
| `amaka@haven.ng` | `haven2026` | Tenant (portal, rent, receipts) |

Tenants added by a manager receive the starter password `haven2026`; the reminder to change it is manual (there is no invite or forgot-password email yet). Demo data is reset by rerunning `db:seed` locally. Do not run it against a production database you want to keep.

---

## Deployment

Production runs on **Vercel** (static SPA + one Node function) with **Neon PostgreSQL**.

A static copy of the marketing pages is also published to **GitHub Pages** at https://dera-prog.github.io/Haven-Properties/ by `.github/workflows/pages.yml`. That build is marketing-only: it uses `VITE_BASE=/Haven-Properties/` and `VITE_PAGES_MIRROR=on`, so it ships no service worker, writes sign-in and app links over to the Vercel deployment, and shows a "static preview" bar. The app itself cannot run on Pages because it needs the Fastify API and Neon.

### Vercel configuration (`vercel.json`)

- `installCommand`: `npm install` (workspaces)
- `buildCommand`: `npm run build && node scripts/migrate-production.mjs`
- `outputDirectory`: `apps/web/dist`
- `regions`: `fra1`
- `crons`: `/api/cron/reminders` at `0 7 * * *` (07:00 daily)
- `rewrites`:
  - `/api/:path*` → `/api/index?__path=:path*`
  - `/:path*` → `/index.html` (SPA fallback)

### Production migrations

`scripts/migrate-production.mjs` only runs when `VERCEL_ENV=production`. It requires `DATABASE_URL` and then runs `npm run db:migrate -w @haven/api`. Preview deployments and local builds skip migrations by design.

### Environment setup

1. Create a Neon project and copy its connection string into Vercel as `DATABASE_URL` (use the pooled connection for serverless).
2. Set `JWT_SECRET` (long random value) and `WEB_ORIGIN` (your production origin, comma-separated if you have more).
3. Set `CRON_SECRET` so Vercel Cron can authenticate; optionally add the Paystack and WhatsApp variables.
4. Push to `main` — Vercel builds the web app, runs pending migrations in production, and publishes.
5. Verify a deploy by checking the served bundle hash changed and by hitting `/api/health`.

### Paystack and WhatsApp callbacks

- Paystack dashboard → webhook URL: `https://<your-domain>/api/webhooks/paystack`
- Meta WhatsApp dashboard → callback URL: `https://<your-domain>/api/whatsapp/webhook`, verify token = `WHATSAPP_VERIFY_TOKEN`

Use separate Paystack/WhatsApp credentials for preview environments or leave them unset; the app degrades gracefully (checkout disabled, reminders manual).

---

## Docker

`docker-compose.yml` defines three services:

| Service | Image/build | Port | Notes |
| --- | --- | --- | --- |
| `db` | `postgres:17-alpine` | `5433:5432` | Volume-backed, health-checked; user/password/database `haven` for local use |
| `api` | `apps/api/Dockerfile` | `4000:4000` | Runs migrations then `tsx watch`; health check on `/api/health` |
| `web` | `apps/web/Dockerfile` | `5173:80` | nginx serving the built SPA |

The API container receives database, JWT, Paystack, WhatsApp and cron variables from the environment (compose defaults are development-only placeholders).

---

## Scripts

Run from the repo root:

| Command | What it does |
| --- | --- |
| `npm run dev` | API (`:4000`) and web (`:5173`) together with `concurrently` |
| `npm run build` | Type-check and build the web app (`apps/web/dist`) |
| `npm run typecheck` | `tsc --noEmit` for API and web |
| `npm run db:generate` | Generate a Drizzle migration from `schema.ts` |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:seed` | Reset and seed the demo workspace |

Workspace-level commands are available too, e.g. `npm run dev -w @haven/api`, `npm run build -w @haven/web`, `npm run start -w @haven/api`.

---

## Testing and QA

There is no automated test suite yet; correctness is gated by TypeScript, the production build and manual end-to-end checks.

```bash
npm run typecheck
npm run build
```

Recommended smoke pass after changes:

1. Login as owner, agent, caretaker and tenant.
2. Add a property and a unit; add a tenant; confirm the charge schedule and rent board entry.
3. Record a payment; confirm the receipt, public verification link and dashboard totals.
4. Send/prepare a reminder; confirm it appears in activity with the right status.
5. File a repair as a tenant; move it through statuses as a caretaker.
6. Mark a property rented/sold; open the deal record and both documents.
7. Check `/history`, `/reports` and the marketing pages.
8. Repeat key screens at a 390 px viewport.

Automated browser checks in this repo use `puppeteer-core` against headless Edge (installed in the dev environment, not a project dependency).

---

## Troubleshooting

| Symptom | Likely cause / fix |
| --- | --- |
| `ECONNREFUSED 127.0.0.1:5433` | Postgres container is not running. `docker compose up -d db` and wait for the health check. |
| API can't connect to Neon | Use the pooled connection string; SSL is automatic for `neon.tech` URLs. Check the variable is set for the right Vercel environment. |
| Browser requests hit the wrong API | Vite proxies `/api` to `API_PROXY` (default `:4000`). For built assets, `VITE_API_URL` is baked in at build time. |
| Login loop / instant `401` | `JWT_SECRET` changed (tokens invalidated) or the token is missing. Sign in again. |
| Checkout says online payment is unavailable | `PAYSTACK_SECRET_KEY` is unset — manual payments still work. |
| Paystack webhook returns `503` / `401` | Missing key or signature mismatch. Confirm the dashboard webhook uses the same secret key. |
| Reminders only produce a WhatsApp link | WhatsApp Cloud API is not configured, or `WHATSAPP_TOKEN` / `PHONE_NUMBER_ID` are missing. |
| Cron does nothing but returns `ok` | `whatsappConfigured()` is false, so the run is a no-op by design. |
| CORS blocked in production | Add the origin to `WEB_ORIGIN` (comma-separated). `*.vercel.app` is always allowed. |
| Stale UI after deploy | The PWA no longer caches `index.html`; a normal reload should pick up the new bundle. If not, clear site data once. |
| Migrations did not run on Vercel | They only run when `VERCEL_ENV=production`; previews intentionally skip them. |
| `db:seed` deleted data | It resets the workspace named "Haven". Never run it against production data. |

---

## Security notes

- No secrets belong in git. `.env*` is ignored (except `.env.example`), and `shots/` is ignored so screenshots and QA scripts do not leak.
- Sessions are JWTs signed with `JWT_SECRET`; passwords are hashed with `scrypt` + a 16-byte random salt and compared in constant time.
- Every manager query is scoped by `workspaceId`; tenant routes resolve the tenant via `tenants.user_id`, so one tenant cannot read another's lease.
- The Paystack webhook validates the HMAC signature against the raw request body (Fastify keeps the raw bytes for this route).
- The WhatsApp webhook validates Meta's `x-hub-signature-256` when `WHATSAPP_APP_SECRET` is set.
- The cron endpoint requires `Authorization: Bearer $CRON_SECRET`; without `CRON_SECRET` it refuses to run.
- CORS is an allow-list (`WEB_ORIGIN`), not a wildcard.
- Deleting a property with any lease is blocked (`409`) so rent history is not silently destroyed.

---

## Current limitations

- **WhatsApp onboarding** — the Meta business/phone verification flow is paused; the integration code is shipped, but sending depends on those credentials and a pre-approved template.
- **SMS** — the preference and UI hooks exist, but no SMS provider is connected.
- **Account recovery** — no invite, forgot-password or email verification flow. Managers provision a starter password; users can change it from Profile.
- **Billing** — pricing plans are presented on the marketing site; there is no in-app subscription billing yet.
- **Statements** — generated from live data and printable from the app; there is no scheduled email delivery.
- **Tests** — no unit/integration test suite yet; CI runs typecheck, build and Docker image builds.

---

Built for landlords and agents in Nigeria. If something is unclear or broken, open an issue on the repository or email support@haven.ng.

---

## License

[MIT](LICENSE) © 2026 Chidera Uzoma.