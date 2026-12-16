# LeadScout Data — Personal Website

A static landing page for a personal data-extraction / lead-sourcing service. Pulls together business & contact data (name, title, phone, company, industry, keyword, company number, location, LinkedIn URL, company URL, Google Maps listing data) from Google Maps, LinkedIn, Apollo.io, ZoomInfo, Clay and other sales intelligence tools, and presents it as a service offering — dark agency-style theme, with a free-trial lead capture form.

## Structure

```
index.html           Home (hero, free-trial form, stats, sources, dashboard preview, process, CTA)
about.html            About
services.html         Services & pricing
find-people.html      App-style people finder: 18 filters covering all 27 data fields, smart search, saved people, column picker, CSV export (400 fictional sample records)
industries.html       Category directory — 37 main software categories, click through to 474 subcategories
portfolio.html        Samples (illustrative example datasets)
contact.html          Contact
css/styles.css        All styling (shared across every marketing page)
css/app.css           Styling for find-people.html only (standalone app shell)
js/find-people.js     Sample data, filter engine and UI for find-people.html
js/animations.js      Scroll-reveal, entrance animation, stat count-up, cursor glow (vanilla JS, no dependencies)
assets/favicon.svg    Site favicon
robots.txt            Crawler rules + sitemap reference
sitemap.xml           Page list for search engines
Industries.txt        Source data for the old flat 1,757-category list (superseded by categories-data.json, kept for reference)
categories-data.json  Source data for industries.html's category → subcategory hierarchy, extracted from a real ~39,600-company dataset (kept for reference/regeneration)
design-mockup/        Editable design canvas mockups explored during the build (not all reflect the live site)
CONVERSATION_LOG.md   Running log of decisions made while building this site
```

## Member area and compliance (added December 2026)

Front end only (no server). Every app page runs on 400 fictional people and 60 fictional companies in `js/sample-data.js`; accounts, saved records and lists live in the visitor's browser (`localStorage`, keys start with `lsd-`).

```
app.html              Dashboard: stats, shortcuts, recent searches, getting-started checklist
find-people.html      People finder: 18 filters covering all 27 data fields, smart search, saved, columns, CSV export
find-companies.html   Company finder: filters for the 13 company fields
lists.html            Custom lists from saved people, export CSV
enrich.html           Data enrichment wizard: CSV upload (parsed in browser), column match, field choice, cost estimate, request via Formspree
account.html          Profile, plan and credits, privacy (export or delete local data), preferences
login.html / signup.html / forgot.html   Demo auth (no password leaves the browser)
privacy / terms / cookies / acceptable-use / refund-policy / security / data-sources / opt-out .html   Legal and trust pages
project.html / brand.html / how-we-work.html   Course assignment content (A1 validation, A2 operations, A3 branding) and public brand and process pages
js/consent.js         Cookie notice; Vercel Analytics and Speed Insights load ONLY after the visitor accepts
js/app-shell.js       Shared rail, top bar, user menu and legal strip for app pages
css/app.css           App styling (standalone, does not load styles.css)
.well-known/security.txt
```

Before going live with real customers, have the Privacy Policy, Terms and Refund Policy reviewed by a qualified lawyer. They are drafted from how the site actually works, but the governing-law clause (Pakistan), the 30-day request window, the 7-day replacement window and the 24-month retention period are business decisions to confirm or change.

## Running locally

This is a plain static site — no build step. Just open `index.html` in a browser, or serve it:

```bash
python -m http.server 8000
```

## Status

- [x] Multi-page static site built (Home, About, Services, Samples, Contact)
- [x] Real contact details wired in (email, WhatsApp, LinkedIn)
- [x] Dark agency-style theme (inspired by paidmediaguys.com)
- [x] Scroll/entrance animations, stat count-up
- [x] SEO: per-page meta titles/descriptions, Open Graph + Twitter cards, canonical links, JSON-LD structured data (homepage), `robots.txt`, `sitemap.xml`
- [x] Free-trial lead capture form ("Get 100 Free Verified Contacts") on the homepage
- [x] Category directory at `industries.html` — 37 main software categories, click-through to 474 subcategories, built from a real ~39,600-company dataset
- [x] Free-trial form wired to a real Formspree endpoint (`https://formspree.io/f/mwlkyaoe`) — submissions email Haris automatically
- [x] Deployed and live on Vercel: https://leadscout-data.vercel.app (auto-deploys on push to `main`)
- [x] Vercel Web Analytics + Speed Insights installed (script tags on every page — no package install needed for a plain static site; the `/_vercel/...` paths are served automatically once enabled in the Vercel dashboard)
- [ ] `robots.txt`, `sitemap.xml`, and every page's canonical/OG URL use a **placeholder domain** (`https://leadscoutdata.com`) — update all of these once the real domain is purchased.
- [ ] Facebook contact link intentionally removed (was a placeholder, Haris asked to drop it)
- [ ] Domain purchased
