# The OJAS Admin Panel — A Guide for Running Your Store

Welcome. Everything you'll ever need to do — day to day — happens in one place: **your admin panel**, at `yourdomain.com/admin`. You will never need to touch code, ask a developer to "just change one thing," or wait for a deploy. Edit something, save it, and it's live within seconds.

This guide walks through the admin panel section by section, then spends extra time on the **SEO / AEO / GEO Control Center** — the tool that controls how your site is found on Google *and* how it gets quoted by AI assistants like ChatGPT, Claude, and Perplexity when people ask about Ayurvedic haircare.

---

## Signing in

Go to `yourdomain.com/account/login` and sign in with your admin email and password. Once signed in, you'll see a link to **Open admin panel** on your account page, or you can go straight to `yourdomain.com/admin`.

Only accounts with the right role can see the admin panel at all — everyone else is redirected away automatically, so there's no risk of a customer stumbling in here.

**Your admin team has three levels:**
- **Support** — can view everything, handle orders, moderate reviews and questions.
- **Manager** — everything Support can do, plus edit products, content, coupons, and inventory.
- **Owner** — everything, plus Settings and managing who else has admin access.

You add or change team members under **Settings → Admin users** (owner-only).

---

## The Dashboard

The first thing you see when you open the admin panel. At a glance:
- Revenue, orders, and customer counts for the last 30 days
- A sales trend chart
- Your most recent orders
- **Low-stock alerts** — anything running low enough to need reordering soon

Think of it as your morning coffee check-in — thirty seconds tells you if anything needs attention today.

---

## Orders

**Admin → Orders.** Every order, searchable by order number or customer email, filterable by status.

Click into any order to see the full picture — items, customer, delivery address, payment status — and to move it through its journey:

1. **Paid** → mark **Processing** once you've started preparing it. If it's a cash-on-delivery order, this happens automatically when the order comes in.
2. **Processing** → mark **Shipped**. Add the courier name and tracking number here — this triggers an email to the customer with their tracking link.
3. **Shipped** → mark **Delivered**. Another automatic email goes out.

If something goes wrong, **Cancel** or **Refund** the order — either action automatically returns the items to stock, so your inventory numbers never lie.

Each order page also has **Invoice** and **Packing Slip** buttons — click, then print (or save as PDF) straight from your browser.

---

## Products

**Admin → Products.** Your full catalog — search by name or SKU, filter by status.

Click **New product**, or click **Edit** on an existing one, to open the full editor:
- Name, description, "how to use," full ingredients list
- **Variants** — each size/SKU gets its own price and stock count. Prices are typed in plain rupees (₹2,450, not paise) — the system handles the conversion.
- **Photography** — upload images, drag to reorder, and write alt text for each one (this matters for both accessibility and Google Images).
- **Related products** — pick which other products show up as "Completes the ritual" on this product's page.
- Basic **SEO fields** live here too, but the *full* SEO/AEO/GEO toolkit (quick answers, key facts, AI visibility) is one level up — see the [Control Center](#the-seo--aeo--geo-control-center) section below.

Click **Save & publish live** and the change is on your storefront immediately. **Archive** instead of deleting — archived products vanish from the storefront but keep their order history intact.

---

## Inventory

**Admin → Inventory.** A flat list of every size of every product with its stock level. Toggle to see only **low-stock** items.

To adjust stock (a new shipment arrived, or you're correcting a count), enter the change and a short reason — every adjustment is logged permanently, so you always have a paper trail of what changed and why.

---

## Customers

**Admin → Customers.** Search by name or email. Each customer's page shows their full order history, lifetime spend, and loyalty status. You can tag customers into **segments** (e.g. "VIP," "salon partner") for your own reference, and export the whole list to a spreadsheet with **Export CSV**.

---

## Coupons

**Admin → Coupons.** Percentage off, flat amount off, or free shipping — with optional minimum cart value, usage limits (total and per-customer), date windows, and tier restrictions. The page also shows **revenue by coupon**, so you can see exactly what each code is costing and earning you.

A reminder from the brand playbook: OJAS discounts surgically (loyalty perks, first order, birthdays) — never as banner-driven "sale" pressure. Keep it that way here too.

---

## Reviews & Q&A

**Admin → Reviews & Q&A.** Nothing a customer writes appears on the storefront until you approve it here. Approve, Feature (pins it and gives it prominence), or Reject. For customer questions, type your answer and publish it — it appears under "Questions, answered" on that product's page immediately.

---

## Content (the "Content" section of the sidebar)

Every piece of the site's *words* — not the code, just the words — lives here, all edited with the same simple pattern: a list, click to edit, a form, save.

- **Homepage** — the hero headline, the "why choose us" points, testimonials, and every other homepage band, in order.
- **Announcements** — the rotating message strip at the very top of the site.
- **Collections**, **Concerns**, **Ingredients** — your curated landing pages, each with a rich-text description and a picker for which products belong on it.
- **Journal** — your blog. A full rich-text editor (bold, headings, links, lists) for each article.
- **FAQs** — question, answer, category. They show up on the searchable FAQ page automatically.
- **Policies** — Privacy, Terms, Refunds, Returns, Shipping — rich text, no code.

---

## Settings

**Admin → Settings** (owner-only for saving changes). Three tabs:

1. **Store & payments** — your business name, address, phone, social links, cash-on-delivery on/off, free-shipping threshold, loyalty point rate, and your **payment gateway keys**. Keys you paste here are encrypted before they're stored, and they take priority over any keys set up by your developer in the server configuration — so you can rotate a compromised key yourself, any time, with no waiting.
2. **Shipping & tax** — your shipping methods (rates, free-shipping thresholds, delivery estimates) and tax rates.
3. **Admin users** — invite new team members, change roles, or deactivate someone who's left.

---

## The SEO / AEO / GEO Control Center

This is the module you'll likely open most often, so it gets the detailed walkthrough. Find it at **Admin → SEO / AEO / GEO** in the sidebar.

**What it's for, in plain terms:** every page on your site — every product, every article, every FAQ, the homepage itself — has a set of hidden fields that control two things: how Google displays it in search results, and how AI tools like ChatGPT or Perplexity understand and quote it when someone asks a question your brand can answer. You fill in these fields once per page; they take effect immediately, with no help from anyone.

### Step 1 — Find the page you want to edit

On the left, you'll see every page on your site organized into groups: **System pages** (Home, Shop, Cart, etc.), **Products**, **Collections**, **Concerns**, **Ingredients**, **Journal**, **FAQs**, **Policies**. Use the search box to jump straight to one — try typing a product name.

Next to each page name is a coloured dot:
- 🟢 **Green** — this page's SEO is in good shape.
- 🟡 **Amber** — something's missing or getting stale (a description is a bit long, or the "last fact-checked" date is old).
- 🔴 **Red** — needs attention (usually a missing meta title/description, or it's never been fact-checked at all).

Click any page to open its editor.

### Step 2 — The Basics tab

- **Meta title** — this is the blue clickable headline in a Google search result. Keep it under 60 characters; watch the live preview below the field update as you type.
- **Meta description** — the grey summary line under the title in Google. Aim for under 155 characters.
- **Focus keyword** and **secondary keywords** — the main phrase you want this page to rank for, plus a few related ones.
- **Slug** — the last part of the page's web address. Change this only if you know what you're doing — if you do, add a redirect (see the Global tab) so the old link still works.

### Step 3 — The Social tab

What people see when this page is shared on WhatsApp, Facebook, or LinkedIn: an image, a title, a description. Fill these in and check the live share preview.

### Step 4 — The AI Visibility tab (this is the important one)

This tab is what makes your brand *quotable* by AI assistants — this is the whole point of "AEO" and "GEO."

- **Quick answer** — write one to three plain sentences that directly answer the question this page is about. For example, on your Bhringraj ingredient page: *"Bhringraj (Eclipta prostrata), known in Ayurveda as Kesharaja — 'ruler of hair' — is traditionally used to reduce hair fall and support growth."* This is *exactly* the kind of sentence an AI tool lifts verbatim into its answer when someone asks "what is bhringraj good for."
- **Key facts** — a short list of label/value pairs (e.g. "Origin: Karnataka, India") that are easy for a machine to scan and extract.
- **Citation summary** — a longer, neutral, fact-dense paragraph, written the way you'd want a journalist or an AI to quote you — no marketing flourish, just facts.
- **FAQ builder** — add question/answer pairs specific to this page. These automatically become part of the page's technical markup that search engines and AI use to build "People also ask" boxes and direct answers.
- **Entity links** — links to your Wikipedia page (if you have one), your official social profiles, or review sites like Google Business or Trustpilot. These help AI tools confirm "yes, this is a real, established brand."
- **Last fact-checked** — pick today's date whenever you've reviewed a page's facts. **You must set this before you can Publish a page** — freshness is one of the biggest trust signals AI engines use, so the system won't let you skip it.

### Step 5 — Structured Data (usually leave this alone)

This tab shows the technical code (called "JSON-LD") that gets generated automatically from everything you typed in the other tabs — you can see exactly what Google and AI crawlers will receive. You don't need to touch this unless you want an advanced override, which is a job for a developer.

### Step 6 — Preview & Publish

See exactly how the page will look in a Google search result, as a shared social link, and as an AI quick-answer card — all in one place. Click **Save** to keep your changes live without changing the page's publish status, or **Publish** to make a draft page go live (remember: this needs a fact-check date set first).

### The Global tab

Click **Global** at the top of the page list for site-wide controls:

- **Brand facts** — your official name, founding story, phone number, and social links. These feed into every page's "Organization" information automatically — update it once here, not on every page.
- **robots.txt editor** — a technical file that tells search engines and AI crawlers what they're allowed to look at. You shouldn't need to touch the main text, but just below it are simple **on/off switches for each major AI crawler** (ChatGPT's GPTBot, Claude's ClaudeBot, Google's AI crawler, Perplexity, and others). By default, all of them are switched **on** — because you want AI tools to find and quote you. Switch one off only if you have a specific reason to keep that particular AI company from reading your site.
- **llms.txt** — a newer, similar idea: a short plain-English summary of what your brand is and where your key pages are, specifically for AI tools that check it. It's auto-written from your brand facts, but you can edit the wording however you like.
- **Sitemap** — a technical map of every page on your site, used by Google to discover new content. It updates itself automatically, but there's a **Regenerate Now** button here if you've just made a big batch of changes and want to nudge Google to notice sooner.
- **Redirects** — if you ever change a page's web address, add an entry here (old address → new address) so anyone with the old link — or a search engine that hasn't caught up yet — lands somewhere real instead of a "page not found." There's a **Test this redirect** button to double-check it works before you rely on it.
- **Page checklist** — a running list of every page that's currently amber or red, with the specific reason, so you always know exactly what to fix next without having to remember why it matters.

---

## A few things worth remembering

- **Nothing here needs a developer, ever.** Every screen in this guide writes directly to the live site. If something looks wrong after you save, it's not a caching delay — check what you typed.
- **Archiving, not deleting.** Products and articles are archived rather than destroyed, so history (past orders, old URLs) stays intact.
- **The fact-check date is a real gate, not a suggestion.** If a product or page won't publish, it's almost always because that date hasn't been set on the AI Visibility tab.
- **Rotate payment keys the moment you're worried about one.** Settings → Store & payments — paste the new key, save, done. No waiting on anyone.
- **If you're ever unsure**, the coloured dots in the SEO Control Center's page list and the Global tab's checklist are designed to tell you exactly what's missing, in plain language, without you needing to guess.
