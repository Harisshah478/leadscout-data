/* Security: injection, redirects, secrets at rest, isolation, headers, brute force. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness"); const fs = require("fs"), path = require("path");
const { signup, login } = require("../integration/01-gate-auth.test.js");
const XSS = '"><img src=x onerror=window.__pwned=1><script>window.__pwned=1</script>';

test("open redirect: ?next= only allows a page on this site", async () => {
  for (const bad of ["https://evil.com", "//evil.com", "javascript:alert(1)", "/\\evil.com", "find-people.html#\"><x", "data:text/html,x"]) {
    H.reset(); H.signIn("a@ex.com"); const p = await H.load("login.html?next=" + encodeURIComponent(bad)); assert.eq(p.navs()[0], "find-people.html", bad);
  }
});
test("XSS: names, list names, billing details and search text are shown as text, never run", async () => {
  await signup("x@ex.com", "Sunshine2026!"); const st = H.getStorage(); st["lsd-user"] = JSON.stringify({ name: XSS, email: "x@ex.com", company: XSS }); H.setStorage(st);
  for (const pg of ["app.html", "account.html", "credits.html", "checkout.html", "lists.html", "find-people.html?q=" + encodeURIComponent(XSS), "find-people.html?company=" + encodeURIComponent(XSS)]) {
    const p = await H.load(pg, { wait: 150 }); assert.ok(!p.w.__pwned, "script ran on " + pg); assert.eq(p.$$("img[src=x]").length, 0, "injected img on " + pg); p.save();
  }
  const p = await H.load("lists.html"); p.$("#newname").value = XSS; p.submit("#newlist"); assert.eq(p.$$("img[src=x]").length, 0); assert.ok(!p.w.__pwned);
});
test("XSS: forgot-password echo is escaped", async () => {
  const p = await H.load("forgot.html"); const f = p.$("#form"); f.email.value = "a<b>@ex.com"; p.submit(f); await p.sleep(20); assert.eq(p.$$("#msg b").length, 0);
});
test("passwords are stored only as a salted PBKDF2 hash, never in the session", async () => {
  await signup("h@ex.com", "Sunshine2026!"); const st = H.getStorage(); const raw = JSON.stringify(st);
  assert.not(raw, "Sunshine2026!"); const u = JSON.parse(st["lsd-users"])[0]; assert.eq(u.pw.hash.length, 64); assert.eq(u.pw.salt.length, 32); assert.ok(u.pw.iter >= 100000); assert.not(st["lsd-user"], "hash");
});
test("two accounts with the same password get different hashes (salted)", async () => {
  await signup("s1@ex.com", "SamePass123!"); H.signOut(); await signup("s2@ex.com", "SamePass123!");
  const us = JSON.parse(H.getStorage()["lsd-users"]); assert.ok(us[0].pw.hash !== us[1].pw.hash);
});
test("brute force: 5 wrong passwords pause sign-in", async () => {
  await signup("b@ex.com", "Sunshine2026!"); H.signOut(); for (let i = 0; i < 5; i++) await login("b@ex.com", "nope-" + i + "-xxxx");
  const p = await login("b@ex.com", "Sunshine2026!"); assert.has(p.text("#msg"), "Too many attempts"); assert.ok(!H.getStorage()["lsd-user"]);
});
test("no full card number or CVC is ever written to storage", async () => {
  H.signIn("c@ex.com"); const p = await H.load("credits.html"); const f = p.$("#cardform"); p.type(f.ccnum, "5555555555554444"); f.ccname.value = "C"; p.type(f.ccexp, "12/30"); f.cccvc.value = "987"; p.submit(f);
  const raw = JSON.stringify(p.raw()); assert.not(raw, "5555555555554444"); assert.not(raw, "987");
});
test("an account cannot read another account's data by editing its own email", async () => {
  H.setStorage({ "lsd-u|victim@ex.com|credits": "500", "lsd-user": JSON.stringify({ email: "attacker@ex.com" }) });
  const p = await H.load("account.html"); const f = p.$("#profile"); f.email.value = "victim@ex.com"; p.submit(f);
  assert.eq(JSON.parse(p.w.localStorage.getItem("lsd-user")).email, "attacker@ex.com");
});
test("security headers: CSP (enforced), HSTS, frame, nosniff, referrer, permissions", async () => {
  const v = JSON.parse(H.read("vercel.json")); const hs = {}; v.headers.forEach(h => h.headers.forEach(x => { hs[x.key] = x.value; }));
  ["Content-Security-Policy", "Strict-Transport-Security", "X-Frame-Options", "X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy"].forEach(k => assert.ok(hs[k], k));
  assert.has(hs["Content-Security-Policy"], "frame-ancestors 'none'"); assert.has(hs["Content-Security-Policy"], "object-src 'none'"); assert.not(hs["Content-Security-Policy"], "unsafe-eval");
});
test("CSP allows every external host the pages actually use (nothing gets blocked)", async () => {
  const csp = JSON.parse(H.read("vercel.json")).headers[0].headers.find(h => h.key === "Content-Security-Policy").value; const hosts = new Set();
  fs.readdirSync(H.ROOT).filter(f => f.endsWith(".html")).forEach(f => { const re = /(?:src|href|action)="https:\/\/([^/"]+)/g; let m; const h = H.read(f); while ((m = re.exec(h))) hosts.add(m[1]); });
  ["leadscout-data.vercel.app", "vercel.com"].forEach(h => hosts.delete(h)); /* plain links, not loaded resources */
  hosts.forEach(h => assert.has(csp, h, "CSP missing " + h));
});
test("no secrets, keys or tokens in the code", async () => {
  const files = fs.readdirSync(path.join(H.ROOT, "js")).map(f => "js/" + f).concat(fs.readdirSync(H.ROOT).filter(f => f.endsWith(".html")));
  const hits = files.filter(f => /(sk_live_|pk_live_|AKIA[0-9A-Z]{16}|mongodb(\+srv)?:\/\/[^"'\s]+:[^"'\s]+@|-----BEGIN [A-Z ]*PRIVATE KEY)/.test(H.read(f)));
  assert.eq(hits.length, 0, hits.join(", "));
});
test("no eval / new Function / document.write in site scripts", async () => {
  const bad = fs.readdirSync(path.join(H.ROOT, "js")).filter(f => /\beval\(|new Function\(|document\.write\(/.test(H.read("js/" + f))); assert.eq(bad.length, 0, bad.join(", "));
});
test("forms post only to this site or Formspree, and external links that open new tabs use rel=noopener", async () => {
  const bad = [];
  fs.readdirSync(H.ROOT).filter(f => f.endsWith(".html")).forEach(f => { const h = H.read(f);
    (h.match(/<form[^>]*action="([^"]+)"/g) || []).forEach(a => { if (!/action="https:\/\/formspree\.io\//.test(a)) bad.push(f + " form " + a); });
    (h.match(/<a [^>]*target="_blank"[^>]*>/g) || []).forEach(a => { if (!/rel="[^"]*noopener/.test(a)) bad.push(f + " " + a.slice(0, 80)); }); });
  assert.eq(bad.length, 0, bad.slice(0, 10).join(" | "));
});
test("CSP blocks inline script: no 'unsafe-inline' for scripts, and no inline scripts or on* handlers in any page", async () => {
  const csp = JSON.parse(H.read("vercel.json")).headers[0].headers.find(h => h.key === "Content-Security-Policy").value;
  assert.not(/script-src[^;]*/.exec(csp)[0], "unsafe-inline");
  const bad = []; fs.readdirSync(H.ROOT).filter(f => f.endsWith(".html")).forEach(f => { const h = H.read(f);
    if (/<script>(?![\s]*<\/script>)/.test(h)) bad.push(f + " inline <script>"); if (/\son[a-z]+="/i.test(h)) bad.push(f + " on* handler"); if (/href="javascript:/i.test(h)) bad.push(f + " javascript: link"); });
  assert.eq(bad.length, 0, bad.join(" | "));
});
test("industries search and home trial pre-fill still work after moving to files", async () => {
  let p = await H.load("index.html?target=SaaS%20CTOs", { wait: 150 }); const t = p.$("#trial-target"); if (t) assert.eq(t.value, "SaaS CTOs");
  p = await H.load("industries.html", { wait: 200 }); const i = p.$("#category-search"); p.type(i, "zzzzqqq"); assert.ok(p.$("#category-empty").style.display === "block", "empty state"); assert.noErrors(p);
});
test("project.html shows 'Evidence needed' boxes for screenshots not yet added", async () => {
  const p = await H.load("project.html", { wait: 150 }); p.$$("img[data-evidence]").forEach(img => img.dispatchEvent(new p.w.Event("error")));
  assert.ok(p.$$(".doc-slot").length >= 9, "boxes " + p.$$(".doc-slot").length);
});
