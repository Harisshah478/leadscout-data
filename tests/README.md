# Tests

Automated tests for the LeadScout Data site. They load the real pages and scripts in a headless browser engine (jsdom), so no server is needed.

```
cd tests
npm install      # once: installs jsdom
npm test         # runs everything and writes REPORT.md
node run.js security e2e   # run only some suites
```

## What each suite covers

| Folder | Test type | What it proves |
|---|---|---|
| `unit/` | White box, bottom-up | Internal modules checked from the lowest layer up: storage, then credits, then the save vault, CSV export and masking. |
| `integration/` | Grey box, top-down | Pages driven through the UI from the top (login gate, then sign up / log in, finder, billing and checkout, account, lists, enrich), with saved data checked behind the scenes. |
| `smoke/` | Smoke | Every page opens without JavaScript errors, signed in and out; every local link, script and image exists; every page has a title, description and language. |
| `e2e/` | Black box, user acceptance | Real journeys judged only on what the user sees: sign up, find and save leads, run out of credits, buy credits, log out and back in, phone menu. |
| `regression/` | Regression | One test per bug that was reported or found and fixed, so it cannot return. |
| `security/` | Security | Open redirects, XSS, password hashing and salting, brute-force pause, card data at rest, account isolation, security headers and CSP, secrets in code, unsafe JavaScript, form targets. |
| `nonfunctional/` | Non-functional | Accessibility (alt text, labels, headings, landmarks, button names, contrast, reduced motion), SEO (noindex, sitemap, canonical, JSON-LD), performance budgets, render-blocking scripts, caching, mobile viewport, CSS validity. |

Not covered here (need a real browser or real users): visual layout and pixel checks, real phones, screen-reader listening tests, and usability sessions with customers.
