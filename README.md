# OJAS — Premium Ayurvedic Haircare E-Commerce Platform

Production-grade storefront + admin panel for OJAS, an "Ayurvedic Atelier" premium haircare brand. Next.js 15 (App Router) · TypeScript (strict) · Tailwind CSS v4 · MongoDB/Mongoose · Framer Motion.

> This README grows with each build phase; final setup/deploy/admin guides land in Phase 9. See `CLAUDE.md` for the full product spec and phase plan, and `DECISIONS.md` for every judgment call.

## Local development

```bash
# 1. Install dependencies (Node 22+)
npm install

# 2. Configure environment
#    Copy .env.example → .env.local (defaults work for local dev as-is)

# 3. Start MongoDB — either:
docker compose up -d          # primary path (Docker)
npm run dev:db                # no-Docker fallback: local MongoDB on :27017,
                              # data persisted in .mongo-data/ (keep terminal open)

# 4. Run the app
npm run dev                   # http://localhost:3000
```

Health check: `GET /api/health` → `{ ok: true, db: "connected" }` when the app and database are up.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Next.js dev server |
| `npm run dev:db` | Local MongoDB without Docker (mongodb-memory-server, persistent) |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint (flat config, `no-console`, no explicit `any`) |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm test` | Vitest unit + schema smoke tests (real in-memory MongoDB) |

## Project structure

```
src/
  app/            # App Router pages, layouts, route handlers (API)
    api/health/   # health-check endpoint
  lib/            # env (zod-validated), db (cached mongoose), logger (pino), money (integer paise)
  models/         # every Mongoose schema incl. the shared SeoAeoGeo sub-schema
scripts/          # dev-db fallback, (seed.ts arrives in Phase 1)
tests/            # Vitest suites
```

## Quality gates

- Husky pre-commit: lint + typecheck + tests.
- GitHub Actions CI (`.github/workflows/ci.yml`): lint, typecheck, unit tests, build on every push. Playwright E2E joins in Phase 8.
- All money is integer paise; percentages are basis points — see `src/lib/money.ts`.
