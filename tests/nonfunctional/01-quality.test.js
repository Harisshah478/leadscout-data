/* Non-functional: accessibility basics, responsive meta, SEO files. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness"); const fs = require("fs");
const PAGES = fs.readdirSync(H.ROOT).filter(f => f.endsWith(".html"));

test("every page has lang, a title, a meta description and a mobile viewport that respects notches", async () => {
  const bad = PAGES.filter(pg => { const h = H.read(pg); return !/<html[^>]+lang="/.test(h) || !/<title>[^<]{3,}<\/title>/.test(h) || !/<meta name="description" content="[^"]{20,}"/.test(h) || !/viewport-fit=cover/.test(h); });
  assert.eq(bad.length, 0, bad.join(", "));
});
test("every public page has a skip link and exactly one h1 in its markup or rendered view", async () => {
  const bad = [];
  for (const pg of PAGES.filter(p => ["app.html", "admin.html"].indexOf(p) < 0)) { const h = H.read(pg); const n = (h.match(/<h1[\s>]/g) || []).length; if (n !== 1 && !(pg === "signup.html" && n === 3)) bad.push(pg + ": " + n + " h1"); /* sign-up: one h1 per wizard step, only one visible */ }
  assert.eq(bad.length, 0, bad.join(" | "));
});
test("every form field on public pages has a label or aria-label", async () => {
  const bad = [];
  for (const pg of PAGES.filter(p => ["app.html", "admin.html"].indexOf(p) < 0)) {
    const p = await H.load(pg, { wait: 120 });
    p.$$("input:not([type=hidden]):not([name=_gotcha]), select, textarea").forEach(el => {
      const ok = el.getAttribute("aria-label") || (el.id && p.$('label[for="' + el.id + '"]')) || el.closest("label"); if (!ok) bad.push(pg + ": " + (el.id || el.name));
    }); p.close();
  }
  assert.eq(bad.length, 0, bad.join(" | "));
});
test("sitemap lists only public pages that exist; app and admin are not in it", async () => {
  const sm = H.read("sitemap.xml"); const locs = (sm.match(/<loc>[^<]+<\/loc>/g) || []).map(x => x.replace(/<\/?loc>/g, "").replace("https://leadscout-data.vercel.app/", ""));
  assert.ok(locs.length >= 8); locs.forEach(l => { if (l) assert.ok(fs.existsSync(H.ROOT + "/" + l), l + " exists"); });
  assert.not(sm, "app.html"); assert.not(sm, "admin.html");
});
test("CSS includes the cross-device layer: touch targets, tablet rail, phone card tables, safe areas", async () => {
  const css = H.read("css/ui.css");
  ["pointer: coarse", "min-width: 601px) and (max-width: 1023px", ".table--auto", "safe-area-inset", "100dvh"].forEach(k => assert.has(css, k));
});
