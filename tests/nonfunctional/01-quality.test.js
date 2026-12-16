/* Non-functional: accessibility, SEO, performance and configuration checks. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness"); const fs = require("fs");
const PAGES = fs.readdirSync(H.ROOT).filter(f => f.endsWith(".html"));
const MEMBER = ["app.html", "find-people.html", "find-companies.html", "lists.html", "enrich.html", "credits.html", "checkout.html", "account.html", "login.html", "signup.html", "forgot.html"];

test("accessibility: every image has alt text", async () => { const bad = []; PAGES.forEach(f => (H.read(f).match(/<img(?![^>]*\balt=)[^>]*>/g) || []).forEach(i => bad.push(f + " " + i.slice(0, 60)))); assert.eq(bad.length, 0, bad.slice(0, 8).join(" | ")); });
test("accessibility: every page has exactly one h1 and a main landmark", async () => {
  const bad = []; for (const f of PAGES) { H.reset(); if (MEMBER.indexOf(f) >= 0) H.signIn("a@ex.com"); const p = await H.load(f, { wait: 120 }); const h1 = p.$$("h1").length; if (h1 !== 1) bad.push(f + " h1=" + h1); if (!p.$("main, [role=main]")) bad.push(f + " no main"); }
  assert.eq(bad.length, 0, bad.join(" | "));
});
test("accessibility: form fields have a label (signed in, after scripts run)", async () => {
  const bad = [];
  for (const f of MEMBER) { H.reset(); H.signIn("a@ex.com"); const p = await H.load(f, { wait: 150 });
    p.$$("input:not([type=hidden]):not([type=submit]):not([tabindex='-1']), select, textarea").forEach(el => {
      const ok = el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.closest("label") || (el.id && p.$('label[for="' + el.id + '"]')) || el.getAttribute("title");
      if (!ok) bad.push(f + " " + (el.id || el.name || el.outerHTML.slice(0, 60))); }); }
  assert.eq(bad.length, 0, bad.slice(0, 12).join(" | "));
});
test("accessibility: duplicate ids are not used", async () => {
  const bad = []; PAGES.forEach(f => { const ids = (H.read(f).match(/\sid="([^"]+)"/g) || []).map(x => x.slice(5, -1)); const seen = {}; ids.forEach(i => { if (seen[i]) bad.push(f + " #" + i); seen[i] = 1; }); });
  assert.eq(bad.length, 0, bad.slice(0, 10).join(" | "));
});
test("accessibility: buttons have an accessible name", async () => {
  const bad = []; for (const f of MEMBER) { H.reset(); H.signIn("a@ex.com"); const p = await H.load(f, { wait: 150 }); p.$$("button").forEach(b => { if (!(b.textContent.trim() || b.getAttribute("aria-label") || b.getAttribute("title"))) bad.push(f + " " + b.outerHTML.slice(0, 70)); }); }
  assert.eq(bad.length, 0, bad.slice(0, 10).join(" | "));
});
test("accessibility: dark-theme text and buttons meet WCAG AA contrast (4.5:1)", async () => {
  function lum(h) { const c = h.replace("#", "").match(/../g).map(x => parseInt(x, 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function ratio(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  [["#ffffff", "#1976d2", "dark primary button"], ["#8591a1", "#0a0e14", "dark muted text"], ["#f87171", "#0a0e14", "dark error text"], ["#0b7a45", "#ffffff", "light success text"], ["#92600e", "#ffffff", "light warning text"]]
    .forEach(([fg, bg, what]) => assert.ok(ratio(fg, bg) >= 4.5, what + " " + ratio(fg, bg).toFixed(2)));
});
test("accessibility: the reduced-motion preference is respected", async () => { assert.has(H.read("css/app.css"), "prefers-reduced-motion"); assert.has(H.read("css/styles.css"), "prefers-reduced-motion"); });
test("SEO: member and auth pages are noindex, and none of them are in the sitemap", async () => {
  const sm = H.read("sitemap.xml"); MEMBER.forEach(f => { assert.ok(/name="robots" content="noindex/.test(H.read(f)), f + " noindex"); assert.not(sm, "/" + f, f + " in sitemap"); });
});
test("SEO: every sitemap URL is a real public page with a canonical link", async () => {
  const urls = (H.read("sitemap.xml").match(/<loc>[^<]+<\/loc>/g) || []).map(x => x.replace(/<\/?loc>/g, "").replace("https://leadscout-data.vercel.app/", "") || "index.html");
  urls.forEach(u => { assert.ok(fs.existsSync(H.ROOT + "/" + u), u + " missing"); assert.ok(/rel="canonical"/.test(H.read(u)), u + " canonical"); });
});
test("SEO: JSON-LD blocks parse", async () => { PAGES.forEach(f => { const re = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g; let m; while ((m = re.exec(H.read(f)))) { try { JSON.parse(m[1]); } catch (e) { throw new Error(f + " JSON-LD: " + e.message); } } }); });
test("performance: page weight budgets (HTML < 300 KB except the industries catalogue, CSS < 200 KB, each JS < 60 KB)", async () => {
  const big = []; PAGES.forEach(f => { const n = fs.statSync(H.ROOT + "/" + f).size; if (n > 300000 && f !== "industries.html") big.push(f + " " + Math.round(n / 1024) + "KB"); });
  fs.readdirSync(H.ROOT + "/css").forEach(f => { const n = fs.statSync(H.ROOT + "/css/" + f).size; if (n > 200000) big.push("css/" + f); });
  fs.readdirSync(H.ROOT + "/js").forEach(f => { const n = fs.statSync(H.ROOT + "/js/" + f).size; if (n > 60000) big.push("js/" + f + " " + Math.round(n / 1024) + "KB"); });
  assert.eq(big.length, 0, big.join(", "));
});
test("performance: scripts do not block rendering (defer or end of body)", async () => {
  const bad = []; PAGES.forEach(f => { const h = H.read(f); const head = h.split("</head>")[0]; (head.match(/<script src="[^"]+"(?![^>]*\b(defer|async)\b)[^>]*>/g) || []).filter(s => s.indexOf("js/preloader.js") < 0 && s.indexOf("js/theme-init.js") < 0 /* must run before first paint; both tiny */).forEach(s => bad.push(f + " " + s)); });
  assert.eq(bad.length, 0, bad.slice(0, 8).join(" | "));
});
test("performance: static assets are cached; vercel.json is valid", async () => { const v = JSON.parse(H.read("vercel.json")); assert.ok(v.headers.some(h => /css\|js/.test(h.source) && h.headers.some(x => x.key === "Cache-Control"))); });
test("responsive: every page has a mobile viewport meta tag", async () => { const bad = PAGES.filter(f => !/<meta name="viewport" content="width=device-width/.test(H.read(f))); assert.eq(bad.length, 0, bad.join(", ")); });
test("CSS files have balanced braces", async () => { ["css/app.css", "css/styles.css"].forEach(f => { const s = H.read(f).replace(/\/\*[\s\S]*?\*\//g, ""); let d = 0; for (const c of s) { if (c === "{") d++; if (c === "}") d--; if (d < 0) break; } assert.eq(d, 0, f); }); });
