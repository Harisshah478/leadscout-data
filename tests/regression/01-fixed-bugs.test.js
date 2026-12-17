/* Regression: problems fixed before must stay fixed. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness"); const fs = require("fs"), path = require("path");
const PAGES = fs.readdirSync(H.ROOT).filter(f => f.endsWith(".html"));
const REMOVED = ["platform","services","portfolio","project","brand","how-we-work","industries","security","find-people","find-companies","lists","enrich","credits","checkout","account"];

test("every removed old page redirects somewhere instead of returning 404", async () => {
  const vj = JSON.parse(H.read("vercel.json")); const src = (vj.redirects || []).map(r => r.source);
  const missing = REMOVED.filter(n => src.indexOf("/" + n + ".html") < 0); assert.eq(missing.length, 0, missing.join(", "));
  assert.ok(src.indexOf("/v2/:path*") >= 0, "old /v2/ links redirect to the root");
});
test("no page or script still points at the old /v2/ folder or a parent folder", async () => {
  const files = PAGES.concat(fs.readdirSync(path.join(H.ROOT, "js")).map(f => "js/" + f));
  const bad = files.filter(f => /(href|src)="\.\.\/|"\/v2\//.test(H.read(f))); assert.eq(bad.length, 0, bad.join(", "));
});
test("search for 'marketing managers in Lahore' is not swallowed by the Marketing Agency industry", async () => {
  H.signIn("r@acme.com"); const p = await H.load("app.html#/search?q=marketing%20managers%20in%20Lahore", { wait: 250 });
  assert.ok(p.$$("#view tbody tr[data-id]").length > 0); p.close();
});
test("route changes do not stack click handlers (one click on Unlock opens one dialog)", async () => {
  H.signIn("r@acme.com"); const p = await H.load("app.html#/search", { wait: 250 });
  p.w.location.hash = "#/home"; await p.sleep(30); p.w.location.hash = "#/search"; await p.sleep(40);
  p.click("[data-unlock]"); await p.sleep(20); assert.eq(p.$$(".modal").length, 1); p.close();
});
test("per-credit price on the pricing page is never shown as Rs 0", async () => {
  const p = await H.load("pricing.html", { wait: 200 }); assert.not(p.text("#packs-grid"), "Rs 0 per"); p.close();
});
