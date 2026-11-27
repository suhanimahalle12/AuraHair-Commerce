# Local Changes vs Remote — Detailed Report

> **Generated**: 2026-09-04 · Workspace: `d:\temp\crm`
> **Branch**: `main` (tracking `deploy/main`) · **1 commit** in local history
> **Commit**: `af6df84 Initial commit: Comp AI CRM current state`

---

## Remote Configuration

| Remote | URL |
|---|---|
| `origin` | https://github.com/HerbsMagic/AI-Crm.git |
| `deploy` | https://github.com/suhanimahalle12/CRM_deployment.git |
| `upstream-trycompai` | https://github.com/trycompai/crm.git |

> **Key fact**: `main` tracks `deploy/main`, not `origin/main`.  
> `git log origin/main..HEAD` shows **0 commits** — your local `main` is already ahead of `origin/main` at the working-tree level (all changes are **uncommitted**, not unpushed commits).

---

## Summary: What Is Not On GitHub

**317 files with local changes — none committed to any remote.**

| Category | Count |
|---|---|
| Modified files (tracked, unstaged) | ~270 |
| New / untracked files | ~47 |

All changes live **only in your working tree**. There is exactly **1 committed state** (`af6df84`). Every change below is unstaged.

---

## Feature Area 1 — MFA (Multi-Factor Authentication)

**Status**: Entire feature is new, untracked, not on GitHub.

### New Files
| File | Purpose |
|---|---|
| [`packages/auth/src/mfa.ts`](file:///d:/temp/crm/packages/auth/src/mfa.ts) | MFA logic — TOTP generation, verification |
| [`packages/auth/src/mfa-config.ts`](file:///d:/temp/crm/packages/auth/src/mfa-config.ts) | MFA configuration constants |
| [`packages/auth/test/mfa.integration.spec.ts`](file:///d:/temp/crm/packages/auth/test/mfa.integration.spec.ts) | Integration tests for MFA |
| [`apps/api/src/security/security.contracts.ts`](file:///d:/temp/crm/apps/api/src/security/security.contracts.ts) | tRPC contracts for security endpoints |
| [`apps/api/src/security/security.module.ts`](file:///d:/temp/crm/apps/api/src/security/security.module.ts) | NestJS module for security |
| [`apps/api/src/security/security.router.ts`](file:///d:/temp/crm/apps/api/src/security/security.router.ts) | tRPC router for MFA setup/verify |
| [`apps/api/src/security/security.service.ts`](file:///d:/temp/crm/apps/api/src/security/security.service.ts) | Service layer for MFA operations |
| [`apps/api/src/trpc/middlewares/mfa-required.middleware.ts`](file:///d:/temp/crm/apps/api/src/trpc/middlewares/mfa-required.middleware.ts) | tRPC middleware — blocks non-MFA sessions |
| [`apps/app/app/(app)/[slug]/settings/security/`](file:///d:/temp/crm/apps/app/app/(app)/[slug]/settings/security/) | Settings → Security page (new route) |
| [`apps/app/app/(landing)/enable-mfa/`](file:///d:/temp/crm/apps/app/app/(landing)/enable-mfa/) | MFA enrollment landing page |
| [`apps/app/components/security/mfa-setup.tsx`](file:///d:/temp/crm/apps/app/components/security/mfa-setup.tsx) | MFA setup UI component |
| [`packages/db/prisma/migrations/20260904053703_add_mfa/`](file:///d:/temp/crm/packages/db/prisma/migrations/20260904053703_add_mfa/) | DB migration — adds MFA tables |

### Modified Files (related)
- [`packages/auth/src/auth.ts`](file:///d:/temp/crm/packages/auth/src/auth.ts) — MFA plugin registered
- [`packages/auth/src/client.ts`](file:///d:/temp/crm/packages/auth/src/client.ts) — client-side MFA hooks
- [`packages/auth/src/index.ts`](file:///d:/temp/crm/packages/auth/src/index.ts) — exports updated
- [`packages/auth/src/scopes.ts`](file:///d:/temp/crm/packages/auth/src/scopes.ts) — new MFA scope added
- [`packages/db/prisma/schema.prisma`](file:///d:/temp/crm/packages/db/prisma/schema.prisma) — MFA model added

---

## Feature Area 2 — Documents Module

**Status**: Entire feature is new, untracked, not on GitHub.

### New Files
| File | Purpose |
|---|---|
| [`apps/api/src/documents/documents-config.ts`](file:///d:/temp/crm/apps/api/src/documents/documents-config.ts) | Document storage config (bucket, limits) |
| [`apps/api/src/documents/documents-upload.controller.ts`](file:///d:/temp/crm/apps/api/src/documents/documents-upload.controller.ts) | REST upload endpoint controller |
| [`apps/api/src/documents/documents.contracts.ts`](file:///d:/temp/crm/apps/api/src/documents/documents.contracts.ts) | tRPC contracts for documents |
| [`apps/api/src/documents/documents.module.ts`](file:///d:/temp/crm/apps/api/src/documents/documents.module.ts) | NestJS documents module |
| [`apps/api/src/documents/documents.router.ts`](file:///d:/temp/crm/apps/api/src/documents/documents.router.ts) | tRPC document router |
| [`apps/api/src/documents/documents.service.ts`](file:///d:/temp/crm/apps/api/src/documents/documents.service.ts) | Document CRUD service |
| [`apps/app/components/crm/documents-panel.tsx`](file:///d:/temp/crm/apps/app/components/crm/documents-panel.tsx) | Documents panel in record sheet |
| [`apps/api/test/documents.spec.ts`](file:///d:/temp/crm/apps/api/test/documents.spec.ts) | Unit tests for documents |
| [`apps/api/test/e2e-document-merge.spec.ts`](file:///d:/temp/crm/apps/api/test/e2e-document-merge.spec.ts) | E2E test for document merge flow |
| [`packages/db/prisma/migrations/20260831062253_add_document_model/`](file:///d:/temp/crm/packages/db/prisma/migrations/20260831062253_add_document_model/) | DB migration — adds Document table |

---

## Feature Area 3 — MCP (Model Context Protocol) Server

**Status**: Entire feature is new, untracked, not on GitHub.

### New Files
| File | Purpose |
|---|---|
| [`apps/api/src/mcp/mcp-config.ts`](file:///d:/temp/crm/apps/api/src/mcp/mcp-config.ts) | MCP server config (tool limits, timeout) |
| [`apps/api/src/mcp/mcp-permissions.ts`](file:///d:/temp/crm/apps/api/src/mcp/mcp-permissions.ts) | Permission checks per MCP tool call |
| [`apps/api/src/mcp/mcp-read-tools.ts`](file:///d:/temp/crm/apps/api/src/mcp/mcp-read-tools.ts) | Read-only CRM tools exposed over MCP |
| [`apps/api/src/mcp/mcp-request-timeout.ts`](file:///d:/temp/crm/apps/api/src/mcp/mcp-request-timeout.ts) | Request timeout guard |
| [`apps/api/src/mcp/mcp-server.ts`](file:///d:/temp/crm/apps/api/src/mcp/mcp-server.ts) | MCP HTTP server bootstrap |
| [`apps/api/src/mcp/mcp-tool-result.ts`](file:///d:/temp/crm/apps/api/src/mcp/mcp-tool-result.ts) | Tool result serialization |
| [`apps/api/src/mcp/mcp-write-tools.ts`](file:///d:/temp/crm/apps/api/src/mcp/mcp-write-tools.ts) | Write/mutation CRM tools over MCP |
| [`apps/api/src/mcp/mcp.controller.ts`](file:///d:/temp/crm/apps/api/src/mcp/mcp.controller.ts) | HTTP controller for MCP protocol |
| [`apps/api/src/mcp/mcp.module.ts`](file:///d:/temp/crm/apps/api/src/mcp/mcp.module.ts) | NestJS MCP module |
| [`packages/db/prisma/migrations/20260903094518_add_mcp_idempotency_record/`](file:///d:/temp/crm/packages/db/prisma/migrations/20260903094518_add_mcp_idempotency_record/) | DB migration — idempotency for MCP calls |
| [`apps/api/test/mcp-core.integration.spec.ts`](file:///d:/temp/crm/apps/api/test/mcp-core.integration.spec.ts) | MCP core integration tests |
| [`apps/api/test/mcp-http.integration.spec.ts`](file:///d:/temp/crm/apps/api/test/mcp-http.integration.spec.ts) | MCP HTTP layer tests |
| [`apps/api/test/mcp-request-timeout.spec.ts`](file:///d:/temp/crm/apps/api/test/mcp-request-timeout.spec.ts) | Timeout handling tests |
| [`apps/api/test/e2e-mcp-journey.spec.ts`](file:///d:/temp/crm/apps/api/test/e2e-mcp-journey.spec.ts) | Full MCP end-to-end journey test |

---

## Feature Area 4 — Contact Merge

**Status**: New files, not on GitHub.

### New Files
| File | Purpose |
|---|---|
| [`apps/app/components/crm/contact-picker.tsx`](file:///d:/temp/crm/apps/app/components/crm/contact-picker.tsx) | Contact picker used in merge flow |
| [`apps/app/components/crm/record-sheet/merge-contact-action.tsx`](file:///d:/temp/crm/apps/app/components/crm/record-sheet/merge-contact-action.tsx) | Merge action button in contact sheet |
| [`packages/db/src/contact-mutations.ts`](file:///d:/temp/crm/packages/db/src/contact-mutations.ts) | DB-level contact merge primitives |
| [`apps/api/test/contacts-merge.spec.ts`](file:///d:/temp/crm/apps/api/test/contacts-merge.spec.ts) | Tests for contact merge |

---

## Feature Area 5 — Deal Mutations

**Status**: New file, not on GitHub.

### New Files
| File | Purpose |
|---|---|
| [`packages/db/src/deal-mutations.ts`](file:///d:/temp/crm/packages/db/src/deal-mutations.ts) | Deal mutation primitives (shared layer) |

---

## Feature Area 6 — CRM Analytics (Agent Tool)

**Status**: New files, not on GitHub.

### New Files
| File | Purpose |
|---|---|
| [`apps/agent/agent/lib/analytics.ts`](file:///d:/temp/crm/apps/agent/agent/lib/analytics.ts) | Analytics computation in agent |
| [`apps/agent/agent/tools/crm_analytics.ts`](file:///d:/temp/crm/apps/agent/agent/tools/crm_analytics.ts) | Agent tool — CRM analytics queries |
| [`apps/agent/agent/lib/mutation-actor.ts`](file:///d:/temp/crm/apps/agent/agent/lib/mutation-actor.ts) | Agent mutation actor identity lib |
| [`apps/agent/test/crm-analytics.integration.spec.ts`](file:///d:/temp/crm/apps/agent/test/crm-analytics.integration.spec.ts) | CRM analytics integration tests |
| [`apps/agent/test/mutation-actor.spec.ts`](file:///d:/temp/crm/apps/agent/test/mutation-actor.spec.ts) | Mutation actor unit tests |
| [`apps/app/components/agent-builder/crm-analytics-result.tsx`](file:///d:/temp/crm/apps/app/components/agent-builder/crm-analytics-result.tsx) | UI component for analytics results |
| [`apps/app/test/crm-analytics-result.spec.ts`](file:///d:/temp/crm/apps/app/test/crm-analytics-result.spec.ts) | UI component tests |

---

## Feature Area 7 — E2E & Integration Tests (New)

### New Test Files
| File | What It Tests |
|---|---|
| [`apps/api/test/all-exceptions.filter.spec.ts`](file:///d:/temp/crm/apps/api/test/all-exceptions.filter.spec.ts) | Global exception filter |
| [`apps/api/test/e2e-lead-to-deal.spec.ts`](file:///d:/temp/crm/apps/api/test/e2e-lead-to-deal.spec.ts) | Lead-to-deal conversion E2E |
| [`apps/app/app/(app)/[slug]/quotes/[quoteId]/page.tsx`](file:///d:/temp/crm/apps/app/app/[slug]/quotes/[quoteId]/page.tsx) | New quote detail page |

---

## Feature Area 8 — Architecture Decision Records

### New Files
| File | Topic |
|---|---|
| [`docs/adr/0001-extraction-boundary.md`](file:///d:/temp/crm/docs/adr/0001-extraction-boundary.md) | Extraction boundary ADR |
| [`docs/adr/0001-shared-crm-mutation-primitives.md`](file:///d:/temp/crm/docs/adr/0001-shared-crm-mutation-primitives.md) | Shared mutation primitives ADR |
| [`docs/adr/0002-agent-mutation-actor-identity.md`](file:///d:/temp/crm/docs/adr/0002-agent-mutation-actor-identity.md) | Agent mutation actor identity ADR |

---

## Modified Files — By Package

### `packages/db` — Schema & Domain Logic

| File | Change Description |
|---|---|
| [`prisma/schema.prisma`](file:///d:/temp/crm/packages/db/prisma/schema.prisma) | New models: Document, MCP idempotency, MFA |
| [`prisma/seed.ts`](file:///d:/temp/crm/packages/db/prisma/seed.ts) | Seed updated for new models |
| [`src/idempotency.ts`](file:///d:/temp/crm/packages/db/src/idempotency.ts) | Idempotency support for MCP |
| [`src/gamification.ts`](file:///d:/temp/crm/packages/db/src/gamification.ts) | Gamification logic updates |
| [`src/gamification-config.ts`](file:///d:/temp/crm/packages/db/src/gamification-config.ts) | Config for gamification rules |
| [`src/deal-health.ts`](file:///d:/temp/crm/packages/db/src/deal-health.ts) | Deal health scoring updates |
| [`src/forecast-math.ts`](file:///d:/temp/crm/packages/db/src/forecast-math.ts) | Forecast calculation logic |
| [`src/workflow-engine.ts`](file:///d:/temp/crm/packages/db/src/workflow-engine.ts) | Workflow engine updates |
| [`src/nba-rules.ts`](file:///d:/temp/crm/packages/db/src/nba-rules.ts) | Next Best Action rules |
| [`src/quote-totals.ts`](file:///d:/temp/crm/packages/db/src/quote-totals.ts) | Quote total calculations |
| [`src/lead-score.ts`](file:///d:/temp/crm/packages/db/src/lead-score.ts) | Lead scoring logic |
| + 10 test files | Updated to cover new logic |

### `packages/auth` — Authentication

| File | Change Description |
|---|---|
| `src/auth.ts` | MFA plugin integration |
| `src/client.ts` | Client-side MFA support |
| `src/scopes.ts` | New MFA scope |

### `packages/validation` — Shared Schemas

| File | Change Description |
|---|---|
| `src/gamification.ts` | Gamification schema updates |
| `src/recommendation.ts` | Recommendation schema updates |
| `src/workflow-definition.ts` | Workflow schema updates |

### `apps/app` — Frontend (Next.js)

~70 modified files across:

- **Dashboard**: `dashboard-summary.tsx`, `dashboard-charts.tsx`, `progress-card.tsx`
- **Deals**: `deals-board.tsx`, `close-reason-dialog.tsx`
- **Forecast**: `forecast-view.tsx`, `forecast-view.tsx`
- **Workflows**: entire `workflows/` directory (~7 files)
- **Sequences**: `sequence-detail.tsx`, `create-sequence-sheet.tsx`
- **Quotes**: `quote-detail.tsx`, `create-quote-sheet.tsx`, `quotes-table.tsx`
- **Recommendations**: `recommendations-feed.tsx`
- **Notifications**: `notifications-view.tsx`
- **Agent**: `agent-composer.tsx`, `agent-result.tsx`, `agent-create-chat.tsx`
- **Record Sheets**: `company-sheet.tsx`, `contact-sheet.tsx`, `deal-sheet.tsx`
- **Landing Pages**: `page.tsx`, `benefits-section.tsx`, `problem-section.tsx`, `gamification-section.tsx`, `security-section.tsx`, etc.
- **App-wide**: `layout.tsx`, `app-header.tsx`, `session.ts`, `seo.ts`, `analytics.ts`

### `apps/api` — Backend Tests (Modified)

~24 existing test files updated to reflect new API contracts and new features:
- `agent-events.spec.ts`, `auth.e2e.spec.ts`, `bulk.spec.ts`
- `gamification.spec.ts`, `forecast.spec.ts`, `recommendations.spec.ts`
- `workflows.spec.ts`, `sequences.spec.ts`, `reports.spec.ts`
- `pipelines.spec.ts`, `notifications.spec.ts`, etc.

### Root / Config Files

| File | Change Description |
|---|---|
| `bun.lock` | New dependencies added (MFA, documents, MCP) |
| `knip.json` | Dead code analysis config updated |
| `packages/ui/src/styles/globals.css` | Global CSS token updates |
| `packages/telemetry/src/allowlist.ts` | New telemetry events allowlisted |
| `tools/oxlint/anti-slop/shared/dictionary-types.ts` | Lint dictionary updated |

---

## Report Files (Root — Untracked)

These appear to be agent-generated summaries sitting at the repo root:

| File | Description |
|---|---|
| [`FINAL_REPORT.md`](file:///d:/temp/crm/FINAL_REPORT.md) | Final status report |
| [`OPEN_ISSUES.md`](file:///d:/temp/crm/OPEN_ISSUES.md) | Open issues list |
| [`TEST_EVIDENCE.md`](file:///d:/temp/crm/TEST_EVIDENCE.md) | Test evidence log |

---

## New DB Migrations (Not On GitHub)

| Migration | Feature |
|---|---|
| `20260831062253_add_document_model` | Documents feature |
| `20260903094518_add_mcp_idempotency_record` | MCP idempotency |
| `20260904053703_add_mfa` | Multi-factor authentication |

---

## Issues

1. RISK — All 317 changed files are **unstaged and uncommitted**. A hard reset or checkout destroys all work with no recovery.
   Fix: Stage and commit all changes immediately with a meaningful message.
2. RISK — The local branch tracks `deploy/main`, not `origin/main`. Pushing to `origin` requires `git push origin main` explicitly.
   Fix: Confirm the correct remote target before any push.
3. NOT DONE — The three new DB migrations exist locally. They have not been applied to any remote database.
   Fix: Run `bunx prisma migrate deploy` after the code is pushed.
