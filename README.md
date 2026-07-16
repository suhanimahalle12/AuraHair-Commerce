# OJAS — Premium Ayurvedic Haircare E-Commerce Platform

Production-grade storefront + admin panel for OJAS, an "Ayurvedic Atelier" premium haircare brand. Next.js 15 (App Router) · TypeScript (strict) · Tailwind CSS v4 · MongoDB/Mongoose · Framer Motion · NextAuth v4 · Razorpay/Stripe.

See [`CLAUDE.md`](./CLAUDE.md) for the full product spec and phase-by-phase build tracker, and [`DECISIONS.md`](./DECISIONS.md) for every judgment call made along the way (94 entries). This README is the practical setup/operate/deploy guide; [`POST-LAUNCH-GUIDE.md`](./POST-LAUNCH-GUIDE.md) is written for the **non-technical store owner** who will only ever use the admin panel.

---

## 1. Quick start (local development)

> Need more detail — Windows/PowerShell commands, troubleshooting stale locks or port conflicts, running tests? See [`LOCAL_SETUP.md`](./LOCAL_SETUP.md).

```bash
# 1. Install dependencies (Node 22+)
npm install

# 2. Configure environment
cp .env.example .env.local
# Generate a real secret and paste it in:
openssl rand -base64 32   # → NEXTAUTH_SECRET

# 3. Start MongoDB — either:
docker compose up -d mongo     # primary path (Docker)
npm run dev:db                 # no-Docker fallback: persistent local MongoDB
                                # on :27017 (data in .mongo-data/, keep terminal open)

# 4. Seed realistic demo data (products, content, settings — all with SEO/AEO/GEO fields)
npm run seed

# 5. Run the app
npm run dev                    # http://localhost:3000
```

Health check: `GET /api/health` → `{ ok: true, db: "connected" }` when the app and database are both up.

**Seeded logins** (change these before any shared/public deployment — see [§6](#6-environment-variables)):

| Role | Email | Password |
|---|---|---|
| Owner (admin) | `admin@ojas.in` | `OjasOwner!2026` |
| Customer | `customer@ojas.in` | `OjasCustomer!2026` |

Admin panel: [http://localhost:3000/admin](http://localhost:3000/admin)

---

## 2. One-command Docker run

```bash
docker compose up -d --build
```

This brings up **MongoDB and the app** together (the acceptance-checklist requirement) — a multi-stage `Dockerfile` builds a lean standalone Next.js server image (`output: "standalone"`, non-root user, ~150 MB) and `docker-compose.yml` wires it to the `mongo` service with a health-gated startup.

The app reads the rest of its configuration from `.env.local` (`env_file:` in compose); `MONGODB_URI`/`NEXT_PUBLIC_SITE_URL`/`NEXTAUTH_URL` are overridden inside the compose network automatically. Seed the database once (from the host, since `mongo`'s port is published to `127.0.0.1:27017`):

```bash
npm install        # if you haven't already — only needed to run the seed script
npm run seed
```

Then visit [http://localhost:3000](http://localhost:3000).

To rebuild after a code change: `docker compose up -d --build app`. To stop: `docker compose down` (add `-v` to also delete the MongoDB volume — this deletes all data).

---

## 3. Production deployment

The app is a standard Next.js server (not edge-only — NextAuth, Mongoose, and the AES-256-GCM payment-key encryption all need a Node runtime), so any Node-hosting platform or the Docker image above works.

**Database:** point `MONGODB_URI` at a MongoDB Atlas cluster (Atlas → *Create Cluster* → *Connect* → *Drivers* → copy the `mongodb+srv://` string). Local/self-hosted MongoDB works identically if you manage your own replica set.

**Deploying the Docker image** (any container host — Fly.io, Render, ECS, a VPS):
1. `docker build -t ojas-app .`
2. Push to your registry, run it with your production `.env` supplied as real environment variables (never bake secrets into the image — the Dockerfile's build-stage env vars are placeholders only, see the comment in `Dockerfile`).
3. Point `NEXT_PUBLIC_SITE_URL` and `NEXTAUTH_URL` at your real domain (both must match, over `https://`, or NextAuth cookies and canonical URLs will be wrong).

**Deploying without Docker** (Vercel, a bare Node host, etc.): `npm ci && npm run build && npm start`, with the same environment variables set on the platform.

**After first deploy**, run the seed script once against production `MONGODB_URI` to create the initial admin account and non-empty CMS content — or skip it and create the first owner account directly (see [§7](#7-creating-the-first-admin-user)).

**Payment webhooks:** Razorpay/Stripe must reach `https://yourdomain.com/api/webhooks/razorpay` and `/api/webhooks/stripe` — configure these URLs in each gateway's dashboard, and paste the resulting webhook secret into Admin → Settings → Store & payments (preferred, encrypted at rest) or the `RAZORPAY_WEBHOOK_SECRET`/`STRIPE_WEBHOOK_SECRET` env vars.

---

## 4. Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Next.js dev server |
| `npm run dev:db` | Local MongoDB without Docker (mongodb-memory-server, persistent storage) |
| `npm run build` / `npm start` | Production build / serve |
| `npm run seed` | Idempotent demo-data seed (upserts by slug/email/code — safe to re-run) |
| `npm run seed:reset` | **Drops the database**, then seeds fresh (refused if `NODE_ENV=production`) |
| `npm run lint` | ESLint (flat config, `no-console`, no explicit `any`) |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm test` | Vitest unit tests (real in-memory MongoDB per suite) |
| `npm run e2e` | Playwright E2E against a production build (`npm start` + seeded DB) |

---

## 5. Project structure

```
src/
  app/
    (storefront)/       # every public page — layout.tsx is the global shell
    account/            # login/register/reset + protected /account, /account/orders
    admin/               # role-gated admin panel (one page per module)
    api/                 # route handlers: auth, cart, checkout, webhooks, admin/*, admin/seo/*
    robots.txt, sitemap.xml, sitemap-images.xml, llms.txt   # generated live from the DB
    [...notFound]/       # redirect-map catch-all → branded 404
  components/            # storefront, admin, cart, product, seo, ui — mirrors src/app
  lib/                    # env, db, logger, money, auth/, checkout/, orders/, payments/,
                           # admin/ (resources registry, analytics, seoCenter, crypto…), jsonld, sitemap, robots
  models/                 # every Mongoose schema, incl. the shared SeoAeoGeo sub-schema
scripts/
  seed/                   # seed data (products, ingredients, concerns, journal, FAQs…) + runner
  dev-db.ts               # no-Docker MongoDB fallback
e2e/                       # Playwright specs (3 critical flows) + global setup
tests/                     # Vitest suites (75 tests: pricing, orders, admin, seo, cart, models…)
```

**Architecture decisions worth knowing before you dig in** (all reasoned through in `DECISIONS.md`):
- Everything is one Next.js app — Route Handlers, no separate API service.
- All money is integer paise; all percentages are basis points (`src/lib/money.ts` is the only place currency is formatted).
- Every CMS-style collection (collections, concerns, ingredients, journal, FAQs, policies, homepage sections, announcements, coupons, redirects, shipping/tax) is served by **one** registry-driven CRUD API + one `<ResourceManager>` admin UI — not eleven bespoke modules.
- SEO/AEO/GEO data lives in one shared `SeoAeoGeo` sub-document on every content type; one JSON-LD composer (`src/lib/jsonld.ts`) renders it on the storefront **and** powers the admin's live preview — preview is reality by construction.

---

## 6. Environment variables

Every variable the app reads is documented in [`.env.example`](./.env.example) with where to get it. Summary by concern:

| Concern | Required? | Notes |
|---|---|---|
| `MONGODB_URI` | **Required** | See §1/§2/§3 above for local/Docker/Atlas |
| `NEXT_PUBLIC_SITE_URL`, `NEXTAUTH_URL` | **Required** | Must match your real domain in production |
| `NEXTAUTH_SECRET` | **Required** | `openssl rand -base64 32` — also derives the payment-key encryption key |
| `GOOGLE_CLIENT_ID/SECRET` | Optional | Google sign-in hides itself when blank |
| `SEED_ADMIN_PASSWORD`, `SEED_CUSTOMER_PASSWORD` | Optional | Override the seeded demo passwords |
| `PAYMENT_PROVIDER`, `RAZORPAY_*`, `STRIPE_*` | Optional | Can also be set (encrypted) in Admin → Settings, which takes precedence |
| `S3_*` | Optional | Local disk fallback (`public/uploads`) when blank |
| `RESEND_API_KEY`, `EMAIL_FROM` | Optional | Emails log to the console when blank — the full flow still works locally |
| `LOG_LEVEL` | Optional | pino level, default `info` |

---

## 7. Creating the first admin user

**Fastest path — seed it:** `npm run seed` creates `admin@ojas.in` with the `owner` role (password from `SEED_ADMIN_PASSWORD` or the default above). Log in, then change the password and email from Admin → Settings → Admin users, or create your own owner account and deactivate the seeded one.

**Without seeding** (e.g. a production DB you don't want demo content in): register a normal account at `/account/register`, then promote it directly in MongoDB:

```js
db.users.updateOne({ email: "you@yourdomain.com" }, { $set: { role: "owner" } })
```

Every subsequent admin user is created from inside the panel itself: **Admin → Settings → Admin users** (owner-only) — name, email, temporary password, role (`support` / `manager` / `owner`).

---

## 8. The SEO / AEO / GEO Control Center

**Admin → SEO / AEO / GEO** (`/admin/seo`) is the dedicated module described in the spec's §7A — a page-picker tree covering every system page, product, collection, concern, ingredient, journal post, FAQ and policy, each with the same 5-tab editor (Basics, Social, AI Visibility, Structured Data, Preview & Publish) and a Global tab for brand facts, `robots.txt`, `llms.txt`, the sitemap, and redirects.

It maps directly onto public, live-generated endpoints:

| Admin control | Live URL |
|---|---|
| Global tab → robots.txt editor + AI-crawler toggles | `/robots.txt` |
| Global tab → llms.txt | `/llms.txt` |
| Global tab → "Regenerate sitemap" | `/sitemap.xml`, `/sitemap-images.xml` (always live from the DB regardless — this button just recomputes eagerly and stamps a timestamp) |
| Global tab → redirect manager | Any unmatched path (`src/app/[...notFound]/page.tsx`) |
| Per-page Structured Data tab | `<script type="application/ld+json">` in that page's HTML |

For the full walkthrough written for a non-technical owner, see **`POST-LAUNCH-GUIDE.md`**.

---

## 9. Quality gates

- **Husky pre-commit:** lint + typecheck + unit tests, on every commit.
- **GitHub Actions CI** (`.github/workflows/ci.yml`): a `quality` job (lint, typecheck, unit tests, build) and a separate `e2e` job (production build + seeded MongoDB + Playwright, with failure traces uploaded as artifacts) run on every push.
- **75 unit tests** across pricing/GST/coupons, inventory reservation, the order state machine, webhook idempotency, cart, search, the ritual quiz, admin CRUD/auth-guard/crypto/analytics, and schema validation — all against a real in-memory MongoDB, nothing mocked.
- **3 Playwright E2E specs** covering the spec's named critical flows: guest browse→cart→COD checkout→confirmation; admin creates a product→live on the storefront; admin edits SEO fields→reflected in rendered HTML/JSON-LD.
- **Lighthouse** (Home/PLP/PDP): accessibility 100, SEO 100, CLS 0. Performance measured 83–85 on a loaded local dev machine with every code-level Core Web Vitals fix applied (see `DECISIONS.md` #80–84); re-run [PageSpeed Insights](https://pagespeed.web.dev/) against your production URL after deploy to confirm ≥ 90 there.
