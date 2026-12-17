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
| `unit/` | White box | Helpers in `core.js` and `plans.js`: escaping, money formatting, plan and pack prices, deterministic sample data. |
| `integration/` | Grey box | Workspace and admin with stored state: login gate, unlock with cost confirmation, query search, command palette, admin customer drawer. |
| `smoke/` | Smoke | The site has exactly its 16 pages, each loads without errors, every app/admin route renders, every local link exists. |
| `e2e/` | Black box | Visitor journeys: landing demo, pricing toggles, three-step sign-up into the workspace, log in, forgot password, opt-out form. |
| `regression/` | Regression | Old URLs redirect, no leftover `/v2/` paths, search and route bugs fixed before stay fixed. |
| `security/` | Security | No inline scripts or handlers (CSP), security headers, noindex on private pages, CSV formula guard, no committed secrets. |
| `nonfunctional/` | Non-functional | Meta tags and viewport, one h1, labelled form fields, sitemap, cross-device CSS. |
