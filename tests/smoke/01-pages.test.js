/* Smoke: every page opens with no JavaScript errors, and every local link, script, style and image exists. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness"); const fs = require("fs"), path = require("path");
const PAGES = fs.readdirSync(H.ROOT).filter(f => f.endsWith(".html"));
const MEMBER = ["app.html", "find-people.html", "find-companies.html", "lists.html", "enrich.html", "credits.html", "checkout.html", "account.html"];

test("all " + PAGES.length + " pages load signed out without JavaScript errors", async () => {
  const bad = [];
  for (const pg of PAGES) { H.reset(); const p = await H.load(pg, { wait: 120 }); if (p.errors.length) bad.push(pg + ": " + p.errors[0]); }
  assert.eq(bad.length, 0, bad.join(" | "));
});
test("all member pages load signed in without JavaScript errors and show the app shell", async () => {
  const bad = [];
  for (const pg of MEMBER) { H.reset(); H.signIn("smoke@ex.com"); const p = await H.load(pg, { wait: 150 }); if (p.errors.length) bad.push(pg + ": " + p.errors[0]); if (!p.$(".rail")) bad.push(pg + ": no sidebar"); }
  assert.eq(bad.length, 0, bad.join(" | "));
});
test("every local href/src in every page points to a file that exists", async () => {
  const missing = [];
  for (const pg of PAGES) {
    const html = H.read(pg); const re = /(?:href|src)="([^"#?:]+)(?:[?#][^"]*)?"/g; let m;
    while ((m = re.exec(html))) { const u = m[1]; if (/^(mailto|tel|data|javascript)/.test(u) || u.startsWith("//") || u === "/" ) continue; const f = path.join(H.ROOT, u.replace(/^\//, "")); if (!fs.existsSync(f)) missing.push(pg + " -> " + u); }
  }
  /* Known content gap: project.html shows an "Evidence needed" box until the owner adds these screenshots. */
  const KNOWN = /^project\.html -> assets\/evidence\//; const real = missing.filter(m => !KNOWN.test(m));
  if (missing.length !== real.length) console.log("        note: " + (missing.length - real.length) + " evidence screenshots on project.html still to be added by the owner");
  assert.eq(real.length, 0, real.slice(0, 15).join(" | "));
});
test("every page has a title, a meta description and lang attribute", async () => {
  const bad = PAGES.filter(pg => { const h = H.read(pg); return !/<title>[^<]{3,}<\/title>/.test(h) || !/<meta name="description" content="[^"]{20,}"/.test(h) || !/<html[^>]+lang="/.test(h); });
  assert.eq(bad.length, 0, bad.join(", "));
});
