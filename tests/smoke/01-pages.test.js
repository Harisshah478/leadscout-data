/* Smoke: every page opens without JavaScript errors, every app/admin route renders, every local link exists. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness"); const fs = require("fs"), path = require("path");
const PAGES = fs.readdirSync(H.ROOT).filter(f => f.endsWith(".html"));
const APP = ["home", "search", "companies", "lists", "enrich", "requests", "exports", "billing", "team", "integrations", "settings"];
const ADMIN = ["overview", "customers", "users", "orders", "plans", "data", "requests", "support", "privacy", "audit", "staff", "settings"];

test("the site has exactly the expected " + 16 + " pages", async () => {
  assert.eq(PAGES.sort().join(","), ["about","acceptable-use","admin","app","contact","cookies","data-sources","forgot","index","login","opt-out","pricing","privacy","refund-policy","signup","terms"].map(x => x + ".html").join(","));
});
test("all pages load without JavaScript errors", async () => {
  const bad = [];
  for (const pg of PAGES) { H.reset(); H.signIn("smoke@acme.com"); const p = await H.load(pg, { wait: 150 }); if (p.errors.length) bad.push(pg + ": " + p.errors[0]); p.close(); }
  assert.eq(bad.length, 0, bad.join(" | "));
});
for (const [page, routes] of [["app.html", APP], ["admin.html", ADMIN]]) {
  test(page + ": all " + routes.length + " routes render a heading without errors", async () => {
    H.signIn("smoke@acme.com"); const p = await H.load(page + "#/" + routes[0], { wait: 200 }); const bad = [];
    for (const r of routes) { p.w.location.hash = "#/" + r; await p.sleep(40); if (!p.$("#view h1")) bad.push(r + ": no h1"); }
    assert.eq(bad.length, 0, bad.join(" | ")); assert.noErrors(p); p.close();
  });
}
test("every local href/src points to a file that exists", async () => {
  const missing = [];
  for (const pg of PAGES) {
    const html = H.read(pg); const re = /(?:href|src)="([^"#?:]+)(?:[?#][^"]*)?"/g; let m;
    while ((m = re.exec(html))) { const u = m[1]; if (u === "/" || u.startsWith("//") || u.startsWith("/_vercel/")) continue; /* /_vercel/* is served by Vercel at runtime, not a repo file */ if (!fs.existsSync(path.join(H.ROOT, u.replace(/^\//, "")))) missing.push(pg + " -> " + u); }
  }
  assert.eq(missing.length, 0, missing.slice(0, 15).join(" | "));
});
