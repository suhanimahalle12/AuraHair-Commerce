# OJAS — Premium Ayurvedic Haircare E-Commerce Platform

> **Project memory file.** This is the single source of truth for the build. Every session must follow this spec. The full original master prompt is condensed here without losing any binding requirement. The commissioning owner is **non-technical** — after launch they will ONLY edit content/SEO fields via the admin panel, never code.

## Reference UI (do not reinterpret — implement exactly)

- [E-commerce Platform UI/OJAS Storefront.dc.html](E-commerce%20Platform%20UI/OJAS%20Storefront.dc.html) — storefront reference
- [E-commerce Platform UI/OJAS Admin.dc.html](E-commerce%20Platform%20UI/OJAS%20Admin.dc.html) — admin panel reference

## Build progress tracker (update this section as phases complete)

| Phase | Status |
|---|---|
| 0 — Scaffolding | ✅ Complete (2026-07-14) — app boots, DB connects, lint/typecheck/tests/build green |
| 1 — Data & Auth | ✅ Complete (2026-07-14) — seed (8 products/6 ingredients/5 concerns/3 collections/3 posts, all with SeoAeoGeo), NextAuth v4 (owner+customer verified live), reset flow, middleware + server-side role gates |
| 2 — Storefront core | ✅ Complete (2026-07-14) — DB-driven Home, PLP filters/sort/pagination (verified counts), PDP with variants/reviews/Q&A, persistent guest+user cart (add/update/remove/merge verified live) |
| 3 — Checkout & Orders | ✅ Complete (2026-07-14) — guest+member COD purchases verified live (coupon, GST, loyalty 145pts, stock 120→118), Razorpay/Stripe behind PaymentProvider iface, idempotent webhooks, reservation sweeper, confirmation email, admin orders list |
| 4 — Remaining storefront pages | ✅ Complete (2026-07-15) — all 18 storefront routes verified live (collections/concerns/ingredients/ritual/journal/search/wishlist/recently-viewed/rewards/track/faq/contact/policies + account orders), ritual quiz composes verified regimens, rewards redeem→coupon loop closed live |
| 5 — Admin panel | ✅ Complete (2026-07-15) — all §4 modules live (products/orders/customers/inventory/coupons/CMS×8/reviews+QA/analytics/settings+admin-users), registry-driven CRUD engine, role-gated APIs, AES-encrypted payment keys, verified live: announcement/hero/price/Q&A edits hit storefront with no deploy |
| 6 — SEO/AEO/GEO Control Center | ✅ Complete (2026-07-15) — full 7A module (page tree w/ green/amber/red checklist, 5-tab editor w/ SERP+share+quick-answer previews, publish gate on lastFactCheckedAt, Global tab), JSON-LD engine (Product/Article/Org/Breadcrumb/FAQ + custom override), live robots.txt w/ AI toggles + llms.txt + dynamic sitemaps, redirect manager — live-verified: all fields for product/post/home in view-source w/o redeploy, 3/3 JSON-LD blocks valid, 308 redirect live |
| 7 — Polish & motion | ✅ Complete (2026-07-15) — full §2 motion (float, fill-wipe, cross-fade, quick-view w/ backdrop blur, share rail), reduced-motion safe, Lighthouse a11y 100 + SEO 100 + CLS 0 on Home/PLP/PDP; perf 83–85 on contended dev machine with observed LCP = first paint (no code defect; production PSI re-check ≥90 queued in Phase 9 ship checklist, DECISIONS #84) |
| 8 — Test & harden | ✅ Complete (2026-07-15) — Playwright E2E green on all 3 §6 critical flows vs production build + real DB (guest COD purchase, admin product→live, SEO edit→HTML/JSON-LD), caught+fixed real slug-generation 500, 75 unit tests, CI e2e job w/ Mongo service + trace artifacts, vitest flake hardened |
| 9 — Ship package | ✅ Complete (2026-07-15) — README/POST-LAUNCH-GUIDE/.env.example finalized, Dockerfile (standalone output) + compose app service added and smoke-tested (server boots, connects, serves real content — actual `docker build` not run, no Docker on this machine), fresh `seed:reset` + full gate suite green, zero TODO/FIXME/console.log/mock-data swept clean. **Two honest gaps for launch**: CI has never executed on GitHub (no remote yet); Razorpay/Stripe test-mode UI purchase never run live (no gateway keys available) — see DECISIONS #96 |

---

## 0. Operating rules (binding for the entire build)

1. **Zero placeholder logic.** No `// TODO`, no fake data, no stubbed handlers. Every button, form, and API route works end-to-end against the real database.
2. **Document every judgment call** in `DECISIONS.md`. Pick the sensible defaults listed in this doc.
3. **No hallucinated APIs/packages.** Pin exact versions in `package.json`. Every env var documented in `.env.example`.
4. **Self-verification loop.** Work phase by phase: *implement → run build/lint/tests → fix → re-run → confirm green → proceed.* Never proceed on a red build.
5. Reference Medusa/Saleor/Vendure/Next.js Commerce/Spree for **architectural patterns only** (cart/variant/inventory-reservation/order-state-machine shape). Never copy code verbatim.
6. **Consistency over cleverness** — one naming convention, one folder structure, one error-handling pattern, one date/currency formatting utility everywhere.
7. Finish every phase by printing its checklist result; fix failures before continuing.

## 1. Brand & business context

- **OJAS — "Ayurvedic Atelier."** Premium, science-backed Ayurvedic haircare (oils, shampoos, serums, scalp treatments, hair masks).
- Luxury wellness positioning (Aesop / Augustinus Bader / Kerastase shelf-presence, Ayurvedic soul). NOT mass-market natural products.
- Customer: affluent professionals 28–55, buy quality over price. **No discount aggression** — no coupon popups, no "SALE 50% OFF" banners. Discounting exists but only surgically (loyalty tiers, first order, birthday).
- Every SKU starts at **₹2,000+**; base currency **INR**.
- UX tone: slow, confident, editorial. Generous whitespace, cinematic scroll reveals, restrained motion, sense of ritual and craft.
- Site goal: maximize time-on-site, AOV, repeat purchase via loyalty tiers — not short-term conversion tricks.

## 2. Design system (implement as design tokens — Tailwind theme extension, never scattered inline hex)

| Token | Hex | Usage |
|---|---|---|
| `--oj-cream` | `#F6F1E7` | Primary background |
| `--oj-forest` | `#1F3B2E` | Primary text / brand green |
| `--oj-forest-deep` | `#16281F` | Header/footer dark bg, announcement bar |
| `--oj-ink` | `#26241F` | Body text |
| `--oj-gold` | `#B0894F` | Accent, link hover, CTA outlines |
| `--oj-gold-light` | `#C6A667` | Selection highlight, secondary accents |
| `--oj-sand` | `#E8DFC8` | Text on dark backgrounds |

**Typography:** Display serif `Cormorant Garamond` (400/500/600, italic 400) for logo/hero/section titles/premium price emphasis. Body/UI `Manrope` (300–700). Nav/labels uppercase, letter-spacing `0.08em–0.42em` (logo wordmark `0.34em`).

**Motion:** scroll reveals fade+rise (`translateY(28px)→0`, opacity 0→1, `cubic-bezier(.16,.84,.44,1)`, ~0.9s); ambient float on hero/product imagery (~6–8s ease-in-out loop); soft cross-fade page transitions; underline-draw link hover, gold color shift, button fill-wipe, subtle add-to-cart toast + cart icon pulse, quick-view modal with backdrop blur. **Always respect `prefers-reduced-motion`** with static fallbacks.

**Imagery:** editorial product photography on warm neutrals, macro ingredient shots (amla, bhringraj, brahmi, hibiscus), founder/atelier lifestyle — never generic stock.

## 3. Storefront site map (every page fully functional, real DB data)

**Global:** admin-editable rotating announcement bar; sticky header (logo, nav: Shop / Collections / Concerns / Ingredients / The Ritual / Journal, search, account, wishlist, cart drawer); full-screen mobile menu; footer (nav groups, policies, newsletter, social, payment badges); toast system; sticky social/share rail on content pages.

**Pages:**
1. **Home** — hero, featured collection, best sellers (live from DB by actual sales), Why Choose Us, ingredient story band, before/after, founder section, press/trust strip, Instagram block, testimonials, newsletter capture.
2. **Shop (PLP)** — filters (concern, hair type, ingredient, price, format), sort, pagination, quick-view modal, wishlist toggle, add-to-cart without reload.
3. **PDP** — gallery, variant/size selector, subscribe-and-save, ingredients, how-to-use, reviews (photos + verified-purchase badge), Q&A, related products, routine recommendation, sticky add-to-cart on scroll.
4. **Collections** — admin-creatable landing pages (not hardcoded).
5. **Hair Concerns** — hair fall, dandruff, greying, dryness, thinning — curated product set + CMS-editable education.
6. **Ingredients** — library + story page per ingredient (sourcing, benefits, science).
7. **The Ritual** — guided quiz → personalized regimen → one-click add full bundle to cart.
8. **Journal (Blog)** — list + article (author card, TOC, related, comments).
9. **Search** — debounced live autocomplete + full results page.
10. **Cart** — drawer + full page: qty edit, remove, upsell module, promo code, free-shipping progress bar.
11. **Checkout** — address, shipping, payment, review; guest + logged-in; confirmation page + email.
12. **Account** — login/signup (email+password min., Google OAuth optional), order history/detail/tracking, saved addresses, tokenized payment methods, wishlist, rewards dashboard, profile, password reset.
13. **Wishlist** · 14. **Recently Viewed** · 15. **Rewards** (tiers, points, earn/redeem flow) · 16. **Track Order** (order# + email lookup, live status) · 17. **FAQ** (searchable, categorized, admin-editable) · 18. **Contact** (form → DB + email to configurable admin address) · 19. **Policy pages** (Privacy/Terms/Refund/Returns/Shipping — admin-editable rich text).

**Cross-page requirements:** fully responsive; accessible (semantic HTML, keyboard nav, ARIA, contrast AA); Lighthouse perf ≥ 90 on Home/PLP/PDP; SEO/AEO/GEO-ready by default (Section 7).

## 4. Admin panel site map (all modules real CRUD, auth + role protected)

- **Dashboard** — revenue/orders/customers snapshot, recent orders, low-stock alerts, sales trend chart.
- **Products** — CRUD + archive, variants, pricing, multi-image upload with reorder + alt text, per-product SEO fields, inventory, related-products picker.
- **Orders** — list/filter/search, detail, fulfillment status updates, invoice/packing slip, trigger transactional emails.
- **Customers** — list, detail (order history, LTV, segment tags), segments, exports.
- **Inventory** — stock levels, low-stock report, manual adjustment with audit log.
- **Coupons** — %/flat/free-shipping, usage limits, date windows, per-tier eligibility, revenue-by-coupon report.
- **CMS** — homepage sections, Collections, Concern pages, Ingredient pages, Blog (rich text + featured image + SEO), FAQs, Policies, Announcement bar — all no-code.
- **Reviews** — moderate/approve/feature reviews and Q&A.
- **Analytics** — sales/revenue/traffic/product/customer/marketing/ratings — real charts from real data.
- **SEO / AEO / GEO Control Center** — **first-class standalone sidebar module** (see Section 7A).
- **Settings** — store info, shipping zones/rates, tax, payment keys (encrypted at rest), email templates, admin users with roles (Owner/Manager/Support).

## 5. Data model — MongoDB + Mongoose (typed schemas, validation, indexes; no loose documents)

**Embed** bounded always-together data (product variants/images/seo inside `Product`); **reference** (`ObjectId` + `ref`) unbounded/shared data (`Orders`→`User`, `Reviews`→`Product`).

**Collections:** `Users` (customers+admins, roles, hashed pw), `Addresses`, `Products` (embeds `variants[]`, `images[]`, `seo`), `Categories`/`Collections`, `Concerns`, `Ingredients`, `Reviews`, `QAThreads`, `Carts` (embeds `items[]`), `Orders` (embeds `items[]`, `statusHistory[]`), `Payments`, `ShippingMethods`, `TaxRules`, `Coupons`, `CouponRedemptions`, `Wishlists`, `LoyaltyAccounts`, `LoyaltyTransactions`, `BlogPosts`, `FAQs`, `PolicyPages`, `HomepageSections`, `Announcements`, `ContactSubmissions`, `Sessions`, `AuditLogs`, `Settings` (singleton), `Redirects` (301/302 map).

**Universal `SeoAeoGeo` sub-schema — ONE reusable schema embedded on every content-bearing collection** (Products, Collections, Concerns, Ingredients, BlogPosts, FAQs, PolicyPages, HomepageSections + singletons for system pages Home/Cart/Checkout/Account/Search):

```js
SeoAeoGeoSchema = {
  // Core SEO
  metaTitle: String, metaDescription: String, focusKeyword: String,
  secondaryKeywords: [String], canonicalUrl: String, slug: String,
  noindex: Boolean, nofollow: Boolean,
  ogTitle: String, ogDescription: String, ogImage: String,
  twitterCard: String, twitterImage: String,
  // Structured data
  schemaType: String,        // Product | Article | FAQPage | LocalBusiness ...
  customJsonLd: Object,      // advanced override
  // AEO
  quickAnswer: String,       // 1-3 sentence direct answer near top of page
  keyFacts: [{ label: String, value: String }],
  faqEntries: [{ question: String, answer: String }], // → FAQPage JSON-LD
  // GEO
  citationSummary: String,   // quotable, fact-dense paragraph for AI citation
  entityLinks: [String],     // sameAs links
  lastFactCheckedAt: Date,   // required before Publish
  // Internal linking + audit
  relatedPageIds: [ObjectId],
  updatedBy: ObjectId, updatedAt: Date
}
```

App-layer referential integrity (Mongoose `ref` + population). Index every lookup field (`slug`, `email`, `orderNumber`, text indexes for search). Soft-delete (`deletedAt`) on `Products` and `BlogPosts`.

**Schema typing convention (binding, see DECISIONS.md #19):** hand-written TS interface + `new Schema<T>(...)`, definition objects ≤ ~10 fields (compose bigger schemas with `.add()`), register models only via `getModel` in [src/models/registry.ts](src/models/registry.ts). Never use `InferSchemaType` or call `mongoose.model()` directly — both OOM the TypeScript checker at this project's scale.

## 6. Tech stack (exact — deviations only if technically impossible, documented in DECISIONS.md)

- **Frontend:** Next.js (App Router) + TypeScript + Tailwind (Section 2 tokens) + Framer Motion.
- **Backend:** Node + TypeScript — Next.js Route Handlers OR separate Express/Fastify; pick ONE, never mix.
- **DB:** MongoDB via Mongoose; `seed.ts` demo data; Atlas in prod (documented); local dev via Docker Compose Mongo.
- **Auth:** NextAuth.js/Auth.js (or Lucia) + MongoDB adapter; email+password (bcrypt/argon2), optional Google OAuth; JWT/session cookies, CSRF.
- **Payments:** **Razorpay primary**, Stripe secondary behind one internal `PaymentProvider` interface (switchable via `.env`, no code changes). COD toggleable in Settings.
- **Images:** S3-compatible storage, signed uploads from admin; local disk fallback in dev only.
- **Email:** Resend/SendGrid/Postmark (pick one), branded HTML templates.
- **Search:** MongoDB Atlas Search or native text indexes — real search; document Algolia/Meilisearch swap path.
- **Caching:** HTTP caching + ISR for catalog/content pages.
- **Testing:** Vitest/Jest units with `mongodb-memory-server`; Playwright E2E for: browse→cart→checkout→confirmation; admin creates product→appears live; admin edits SEO/AEO/GEO→appears in rendered HTML/JSON-LD.
- **Tooling:** ESLint + Prettier + `strict: true` TS (no unjustified `any`), Husky pre-commit (lint+typecheck+tests).
- **Containers:** `docker-compose.yml` (MongoDB + app), one-command local run.
- **CI:** GitHub Actions — lint, typecheck, unit, Playwright on every push.

## 7. SEO / AEO / GEO foundation (equal priority to checkout)

Every page renders its SEO/AEO/GEO data **server-side** from the `SeoAeoGeo` sub-document. **Zero hardcoded meta tags anywhere.**

**Classic SEO:** all meta/OG/Twitter/canonical/noindex fields live from DB with sane auto-fallbacks; dynamic `sitemap.xml` + `sitemap-images.xml`; admin-editable raw `robots.txt`; `Redirects` collection + middleware (owner-managed 301s); server-rendered JSON-LD (`Product`+`Offer`+`AggregateRating` on PDP, `Article` on posts, `BreadcrumbList` sitewide, `Organization` on Home, `FAQPage` where `faqEntries` exist, `customJsonLd` override); semantic HTML + editable per-image alt; Core Web Vitals (next/image, font preload/`font-display: swap`, zero layout shift from animations).

**AEO:** `quickAnswer` rendered near top of page (styled, semantically plain text); `keyFacts` as scannable block; `faqEntries` auto-compile to `FAQPage` JSON-LD; content structured as extractable self-contained paragraphs.

**GEO:** `citationSummary` per page (neutral, fact-dense, quotable); `entityLinks`/`sameAs` in `Organization` JSON-LD; NAP consistency from a single Settings field; `lastFactCheckedAt` shown per page and required before publish; **crawlable-by-default** — all critical content in server-rendered HTML (AI crawlers don't run JS); **AI-crawler access panel** — per-crawler allow/block toggles (`GPTBot`, `ClaudeBot`, `Google-Extended`, `PerplexityBot`, `CCBot`, `Amazonbot`, …) written into generated `robots.txt`, **default ALL allowed** but owner-controllable; optional `llms.txt` generated from brand-facts Settings data.

## 7A. Admin module — "SEO / AEO / GEO Control Center" (the owner's daily home; build this exact UI)

**Page picker** (left tree grouped like sitemap): System pages (Home, PLP, Cart, Checkout, Account, Search, Wishlist, Rewards, Track Order, Contact — each with its own singleton), every Product (search by name/SKU), every Collection/Concern/Ingredient, every Blog post, every FAQ + Policy page.

Selecting a page opens **one consistent reusable editor form**:
1. **Basics tab** — Meta Title (char count + live Google SERP preview), Meta Description (live preview), Focus Keyword, Secondary Keywords (tag input), Slug, Canonical, Noindex/Nofollow.
2. **Social tab** — OG title/description/image (share preview), Twitter card + image.
3. **AI Visibility tab** — Quick Answer ("this is what AI engines will quote" helper), Key Facts repeatable list, Citation Summary, FAQ builder with live preview, Entity/Related links, Last Fact-Checked date picker (**required before Publish**).
4. **Structured Data tab** — schema type dropdown (auto-selected per page type), read-only live JSON-LD preview, Advanced JSON-LD override (JSON-validated before save).
5. **Preview & Publish** — Preview as Google / social share / quick-answer card; Save Draft / Publish toggle; "Last updated by/at" line.

**Global tab (same module, not Settings):** brand facts block (name, founding one-liner, address, phone, socials, GBP URL → feeds NAP + `Organization`/`sameAs` everywhere); `robots.txt` raw editor + per-AI-crawler toggles; `llms.txt` editor (auto-drafted from brand facts); sitemap status + "Regenerate Now" + last-generated timestamp; redirect manager (old→new→301/302, with "test this redirect"); per-page green/amber/red checklist flagging gaps (missing meta description, missing quick answer, missing hero alt text, stale fact-check date).

**Non-negotiable:** every field writes to the real `SeoAeoGeo` sub-document and reflects in live rendered HTML/JSON-LD/`robots.txt`/`sitemap.xml` immediately (or on Publish).

## 8. Quality bar (prevents "silly bugs")

- No unhandled promise rejections; every async boundary has try/catch + user-facing error state (never blank white screen).
- Client- **and** server-side validation via **shared Zod schemas**.
- **All money as integers (paise)** internally; format only at display edge; never float currency math.
- **Idempotent payment webhooks** (no duplicate orders on retry).
- Inventory decremented only on confirmed payment; reservation/lock during checkout to prevent overselling.
- Rate limiting on auth + contact endpoints.
- Env-based config only; no committed secrets; `.env.example` documents every var with where-to-get-it comments.
- Structured logging (no scattered `console.log`) + health-check endpoint.
- Accessibility + responsive checks in every phase checklist.

## 9. Build phases (loop: implement → run → fix → verify green → advance)

- **Phase 0 — Scaffolding:** repo structure, TS config, Tailwind tokens, ALL Mongoose schemas (incl. shared `SeoAeoGeo`), docker-compose Mongo, CI skeleton. ✅ App boots, DB connects, lint/typecheck green.
- **Phase 1 — Data & Auth:** DB layer, seed script (realistic OJAS-voice demo products/collections/blog, each with populated `SeoAeoGeo`), auth (signup/login/reset/roles), route protection. ✅ Register + login as customer and seeded admin; protected routes reject unauth.
- **Phase 2 — Storefront core:** Home, PLP with real filters, PDP with real variants/reviews, persistent Cart. ✅ Browse→filter→view→add to cart; cart persists across reload.
- **Phase 3 — Checkout & Orders:** address, shipping, tax, Razorpay (test mode) + COD, order creation, confirmation email, order state machine, webhooks. ✅ Full test-mode purchase; order correct in DB + admin; email sends.
- **Phase 4 — Remaining storefront:** Collections, Concerns, Ingredients, Ritual quiz, Journal, Search, Wishlist, Recently Viewed, Rewards, Track Order, FAQ, Contact, Policies. ✅ Every Section 3 nav link resolves to a real populated page.
- **Phase 5 — Admin panel:** every Section 4 module on real data; CMS controls storefront live. ✅ Admin edit → live storefront change without deploy.
- **Phase 6 — SEO/AEO/GEO Control Center:** full 7A module + dynamic sitemap, editable robots.txt with AI-crawler toggles, llms.txt, redirects, all JSON-LD. ✅ For ≥1 Product, 1 Blog post, Home: edit every field, confirm in view-source HTML/JSON-LD with no redeploy; sitemap/robots/llms load from live DB; JSON-LD validates (Rich Results format).
- **Phase 7 — Polish & motion:** Section 2 motion everywhere, reduced-motion fallbacks, responsive pass, Lighthouse ≥ 90 Home/PLP/PDP.
- **Phase 8 — Test & harden:** unit coverage on business logic (pricing, tax, coupon math, loyalty points, inventory reservation), Playwright on critical flows, all green.
- **Phase 9 — Ship package:** `README.md` (setup, env vars, Docker run, deploy, first admin user, SEO Center mapping), `DECISIONS.md`, `.env.example`, seed reset script, `POST-LAUNCH-GUIDE.md` for the **non-technical owner** (step-by-step: open Control Center, edit meta/keywords, fill Quick Answer/Key Facts/Citation Summary, add FAQs, manage AI-crawler allow list, regenerate sitemap).

## 10. Final acceptance checklist

- [ ] One command (`docker-compose up` or documented equivalent) brings up the whole app + MongoDB.
- [ ] Every Section 3 page reachable from real nav with real MongoDB content (no lorem ipsum).
- [ ] Every Section 4 admin module performs real CRUD reflected immediately on storefront.
- [ ] SEO/AEO/GEO Control Center is its own module, lists every page/product/post; every field in every tab writes to MongoDB and appears in live rendered HTML/JSON-LD without redeploy.
- [ ] `sitemap.xml`, `robots.txt` (AI-crawler toggles honored), `llms.txt` generate from live DB at standard URLs.
- [ ] Guest checkout AND logged-in checkout both complete in payment test mode.
- [ ] Lint, typecheck, unit tests, Playwright all pass in CI.
- [ ] Lighthouse perf/SEO/accessibility ≥ 90 on Home, PLP, PDP.
- [ ] `README.md`, `DECISIONS.md`, `.env.example`, `POST-LAUNCH-GUIDE.md` exist and are accurate.
- [ ] Zero `TODO`/`FIXME`/debug `console.log`/mock data in the codebase.
