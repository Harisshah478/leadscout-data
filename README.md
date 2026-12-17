# LeadScout: B2B contact data platform (frontend)

A complete frontend for turning LeadScout Data into a sellable data-as-a-service product. It has a marketing site, sign-up, a customer workspace and a staff admin console. It is plain HTML, CSS and JS, with no build step and no inline scripts, so it runs under the site's existing strict CSP on Vercel. Everything lives under `/`, so the live site and its 103 tests are untouched.

> **Prototype:** all people, companies, customers and revenue figures are **fictional sample data** generated in the browser. No real accounts, emails or payments are created.

## Pages

| URL | What it is |
|---|---|
| `/index.html` | Landing page with a live search demo (no login), proof strip, features, comparison, trust, FAQ and email capture |
| `/pricing.html` | 5 tiers, monthly/yearly toggle, PKR/USD toggle, cost calculator, credit packs, comparison table, guarantee, billing FAQ |
| `/signup.html` | 3-step sign-up: account, company (pre-filled from the email domain), first search |
| `/login.html` | Log in. In the prototype, any email and password opens the demo |
| `/app.html` | Customer workspace: Home, Find people, Find companies, Lists, Enrich a file, Done-for-you, Exports, Team, Billing, API & integrations, Settings |
| `/admin.html` | Admin console: Overview, Customers, Users, Support, Payments, Plans & pricing, Data quality, Fulfilment queue, Privacy requests, Audit log, Staff & roles, Platform settings |

Try **Ctrl K** (command palette), **/** (focus search), **?** (shortcuts) and **g then s** (go to search) inside the app and the admin console.

## What was wrong with v1 (and the v2 answer)

| v1 issue | v2 |
|---|---|
| Accounts, credits and cards live in `localStorage`, so anyone can edit their balance | All credit maths goes through a single `unlock()` / `checkout()` path, ready to be replaced by server calls (see "Backend" below) |
| Card numbers typed into our own form (PCI risk) | Checkout never asks for a card. It hands off to the provider's hosted page (card, JazzCash, Easypaisa, bank transfer) |
| No admin panel or user management | Full admin console plus team roles, per-user credit caps, invites and an audit log |
| One flat price (Rs 1 per contact) | Free, pay-as-you-go packs, Starter, Growth, Business, yearly discount, coupons, bonus packs |
| Empty first screen after sign-up | The sign-up query is carried into the first search, and an onboarding checklist rewards each step with credits |
| No visibility of data quality | Verified date, confidence score and source on every record, plus a bounce-back refund |

## Slide rules applied ("Development Phase" mind map and the Branding and Validation decks)

| Rule from the slides | Where it is |
|---|---|
| Homepage communicates value and guides users | `index.html` hero: one promise, one primary CTA, risk reducers under the button |
| Landing page focused on one action: sign up / try | Every CTA leads to `signup.html`; there is also a sticky CTA on phones |
| SaaS dashboard / demo page | Live search demo on the homepage, plus the full workspace in `app.html` |
| Lead capture form | Email capture band that pre-fills sign-up, and an exit-intent "free 25-contact sample" offer |
| Product page: features, benefits, pricing | Feature grid, split sections and `pricing.html` |
| Trust elements (reviews, guarantees, secure payment) | Bounce-back guarantee, source on every record, "we never store card numbers", opt-out, testimonial slots |
| Checkout / conversion flow | In-app checkout: pack or plan, then method, then coupon, then a total with no surprises, then confirmation |
| CTA buttons | Specific verbs ("Get 100 free contacts", "Unlock for 1 credit") |
| Mobile responsiveness | Every screen works at 390px: bottom nav, slide-in filters, bottom-sheet modals |
| Page speed | No framework, 1 stylesheet, no images, fonts with `display=swap` |
| Integration (payments, tools) | Payments page, integrations page and the provider list in admin settings |
| Branding: positioning statement, colours, type, tagline | "Reach the decision makers other databases miss"; trust blue, verified green and credit amber; Fustat, Inter and Geist Mono |
| Validation: competitor complaints | Hidden pricing, expiring credits and USD-only billing are answered directly in the comparison table |

## E-commerce and CRO techniques used

- **Free trial, no card:** 100 credits on sign-up.
- **Try before signing up:** the live demo search carries its query into sign-up (`?q=`).
- **Price anchoring:** the yearly price is shown with the monthly price struck through, and the saving is shown in rupees.
- **Decoy and "Most popular":** Growth is highlighted, and on phones it moves to the top.
- **Volume bonuses:** credit packs give 5%, 10% and 20% bonus credits, with a "Best value" badge.
- **Cost calculator:** recommends the cheapest option for the volume you enter.
- **Risk reversal:** bounce-back guarantee, and credits that never expire on packs.
- **Exit-intent offer:** desktop only, shown once per session.
- **Launch coupon:** a banner in the app, and `LAUNCH25` at checkout.
- **Gamified onboarding:** checklist steps earn up to 70 credits.
- **Upsell moments:** low-credit warnings, a seat-limit callout on Team, an API upgrade callout, and an upgrade card on Home.
- **Retention:** saved-search alerts and job-change alerts.
- **Second revenue stream:** done-for-you lists at Rs 1 per contact.

## Patterns borrowed from 10 competitors

The competitors reviewed were Apollo, ZoomInfo, Lusha, Seamless, RocketReach, Hunter, Cognism, UpLead, Snov and Kaspr.

- Verified date, confidence score and source on every record (Hunter, ZoomInfo).
- A credit refund for bounces (UpLead "Friendly Credits").
- Re-viewing is free once a record is unlocked (Cognism, ZoomInfo).
- A sample query on the homepage that drops the user into results (Lusha).
- Per-user credit caps and a pooled team balance (Apollo).
- A currency toggle (Kaspr) and savings shown in money (Snov).
- Form shortening from the email domain (Clearbit).
- A free data sample (Cognism).
- Rollover on paid plans (Lusha, Snov).

**Differentiators none of them offer:**
- Pakistan and GCC as the core coverage.
- PKR pricing with JazzCash, Easypaisa and bank transfer.
- Credit packs that never expire.
- WhatsApp-ready mobile numbers.
- Phone included in the same credit.

## HCI rules (Nielsen's 10 heuristics, Shneiderman, and UX laws)

1. **Visibility of system status:** live credit meter in the top bar and sidebar, toasts, progress bars, result counts and the bulk bar showing the cost of a selection.
2. **Match with the real world:** plain words ("Unlock · 1 credit") and PKR amounts.
3. **User control and freedom:** **Undo** on unlock, delete, remove, role change and clear filters; Esc closes everything; Back in the wizard.
4. **Consistency and standards:** one design system (`css/ui.css`) shared by the site, app and admin; familiar SaaS layout (Jakob's law).
5. **Error prevention:** the cost is previewed before every charge, overdraft is refused, destructive actions are confirmed, and deleting the workspace requires typing its name.
6. **Recognition over recall:** suggestions with counts on every filter, saved searches, recent activity and a command palette.
7. **Flexibility and efficiency:** Ctrl K, `/`, `g` shortcuts, bulk actions and saved searches.
8. **Aesthetic and minimal design:** three plan tiers in the app (Hick's law), chunked filters (Miller), and large primary targets (Fitts).
9. **Help users recover from errors:** inline messages that say how to fix the problem, and `aria-invalid` focus on the bad field.
10. **Help and documentation:** empty states that explain the next step, a role permission table, a pricing FAQ and an API quick start.

**Accessibility (WCAG 2.2 AA intent):**
- Skip links and visible focus rings.
- Focus trapped in dialogs, and focus returned when they close.
- ARIA roles on tabs, menus and listboxes, plus `aria-live` regions.
- Respects `prefers-reduced-motion`.
- Dark mode via tokens.

## Proposed pricing (owner to confirm in Admin > Plans & pricing)

The anchor is the live rate today: Rs 1 = 2 credits, i.e. Rs 0.50 per credit. One credit = one full contact.

| Plan | Price | Credits | Seats |
|---|---|---|---|
| Free | Rs 0 | 100 once | 1 |
| Pay as you go | Packs from Rs 500 | never expire | 1 |
| Starter | Rs 4,900 / month | 12,000 / month (Rs 0.41) | 1 |
| Growth (most popular) | Rs 14,900 / month | 40,000 / month (Rs 0.37) | 3 |
| Business | Rs 49,000 / month | 150,000 / month (Rs 0.33) | 10 |

Yearly billing is 20% off. These numbers are a starting proposal, not validated prices.

## Backend: what makes this a real product

This is the order of work.

1. **Auth and multi-tenancy.** Server sessions (httpOnly cookies) and organisations with members and roles. Staff use a separate role set (Super admin, Billing, Support, Data ops) with 2FA enforced.
2. **Credit ledger on the server.** This is the single source of truth: an append-only ledger table, with `POST /unlock` debiting atomically and refusing overdraft. Per-user caps are enforced server-side.
3. **Payments.** Card through a hosted checkout, plus JazzCash and Easypaisa APIs and bank transfer reconciliation. Credits are added only from a verified provider webhook.
4. **Data store and search.** MongoDB (already planned) for people and companies, with a search index for filters and facets. Email verification runs as a background job.
5. **Admin endpoints.** Every admin action is a server call that is checked against the staff role and written to the audit log.
6. **Privacy.** Opt-out and DSR intake, plus a suppression list applied at search and at export.

**API surface the frontend already assumes:**
- `/people/search`, `/people/{id}/unlock`, `/lists`, `/exports`, `/enrich/jobs`
- `/billing/checkout`, `/billing/invoices`
- `/team/invites`, `/keys`
- `/admin/orgs`, `/admin/orders/{id}/refund`, `/admin/plans`, `/admin/audit`

## Before going live

- Replace the three **"Sample quote"** testimonials with real, attributed quotes.
- Show only coverage figures that are true. The admin "Data quality" and "Overview" numbers are samples.
- Have the owner or a lawyer approve the bounce-back, rollover and refund wording.

## Device support

| Width | Layout |
|---|---|
| 320–600 px (phones) | Slide-in sidebar, bottom nav, data tables shown as stacked cards, bottom-sheet dialogs, sticky CTA |
| 601–1023 px (tablets, landscape phones) | Icon rail centred vertically, all columns that fit, filters as a slide-in panel |
| 1024 px and up (laptops, iPad Pro, desktops) | Full sidebar with labels; wider content on 1600 px+ screens |

**Browser and OS details:**
- **iOS:** inputs use 16 px on touch screens so the page doesn't auto-zoom; safe areas for notches; `100dvh` with a `100vh` fallback.
- **Safari:** prefixed `backdrop-filter`, and a solid fallback where `color-mix` is unsupported.
- **Touch screens:** 44 px tap targets, and no hover-only tooltips.
- **Mac:** shows ⌘K instead of Ctrl K.

Checked by screenshot at 320, 390, 768, 820, 844×390, 1024, 1024×1366 and 1920 px.

## Site map

| URL | Page |
|---|---|
| `/` | Landing page with live demo search |
| `/pricing.html` | Plans, credit packs, calculator, PKR/USD |
| `/signup.html`, `/login.html`, `/forgot.html` | Account pages |
| `/app.html` | Customer workspace (search, lists, enrich, billing, team, API, settings) |
| `/admin.html` | Staff console (customers, payments, plans, data, support, privacy, audit) |
| `/about.html`, `/contact.html`, `/data-sources.html` | Company pages |
| `/privacy.html`, `/terms.html`, `/cookies.html`, `/acceptable-use.html`, `/refund-policy.html`, `/opt-out.html` | Legal pages |

Old URLs from the first version (`find-people.html`, `platform.html`, `services.html`, `/v2/...` and others) permanently redirect to the matching new page. The redirects are set in `vercel.json`.

**Legal text** was carried over unchanged from the first version. It still describes the old service and browser-only accounts, so it needs a legal review before launch.

## Running locally

This is a plain static site with no build step:

```bash
python -m http.server 8000
cd tests && npm test
```
