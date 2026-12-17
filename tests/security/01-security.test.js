/* Security: CSP-safe markup, headers, no secrets or passwords stored, staff and app pages kept out of search. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness"); const fs = require("fs"), path = require("path");
const PAGES = fs.readdirSync(H.ROOT).filter(f => f.endsWith(".html"));

test("no inline scripts or inline event handlers (CSP script-src 'self' would block them)", async () => {
  const bad = [];
  PAGES.forEach(pg => { const h = H.read(pg); if (/<script(?![^>]*\bsrc=)[^>]*>/.test(h)) bad.push(pg + ": inline <script>"); if (/\son[a-z]+="/i.test(h)) bad.push(pg + ": on* handler"); });
  assert.eq(bad.length, 0, bad.join(" | "));
});
test("vercel.json sends CSP, HSTS, frame and content-type protections on every path", async () => {
  const vj = JSON.parse(H.read("vercel.json")); const all = vj.headers.find(h => h.source === "/(.*)").headers.map(h => h.key);
  ["Content-Security-Policy", "Strict-Transport-Security", "X-Frame-Options", "X-Content-Type-Options", "Referrer-Policy"].forEach(k => assert.ok(all.indexOf(k) >= 0, k));
  const csp = vj.headers.find(h => h.source === "/(.*)").headers.find(h => h.key === "Content-Security-Policy").value;
  assert.has(csp, "script-src 'self';"); assert.has(csp, "frame-ancestors 'none'");
});
test("app, admin, sign-up, log-in and reset pages are noindex; robots.txt keeps crawlers out of app and admin", async () => {
  ["app.html", "admin.html", "signup.html", "login.html", "forgot.html"].forEach(pg => assert.has(H.read(pg), 'content="noindex', pg));
  const r = H.read("robots.txt"); assert.has(r, "Disallow: /app.html"); assert.has(r, "Disallow: /admin.html");
});
test("CSV export neutralises spreadsheet formulas", async () => {
  const src = H.read("js/app.js"); assert.ok(/\[=+\-@\]|\^\[=\+\\-@/.test(src) || /=\+\-@/.test(src), "app.js guards cells starting with = + - @");
});
test("no API keys, tokens or passwords committed in the site", async () => {
  const files = PAGES.concat(fs.readdirSync(path.join(H.ROOT, "js")).map(f => "js/" + f));
  const bad = files.filter(f => /(sk_live|pk_live|AKIA[0-9A-Z]{12}|mongodb(\+srv)?:\/\/[^"'\s]*@|password\s*[:=]\s*["'][^"']{4,})/i.test(H.read(f)));
  assert.eq(bad.length, 0, bad.join(", "));
});
