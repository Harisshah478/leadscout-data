/* Regression: each test pins a bug that was reported or found and fixed, so it cannot come back. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness");
const css = () => H.read("css/app.css"), pub = () => H.read("css/styles.css");

test("phone menu taps reached the overlay, not the menu (rail above scrim)", async () => { assert.ok(/\.rail\s*\{[^}]*z-index:\s*70/.test(css())); });
test("header 'Open app' button was clipped (no shrink, no clipping)", async () => { assert.ok(/flex-shrink:\s*0/.test(pub())); });
test("phone header shows Log in / Sign up (signed out) and Account / Open app (signed in)", async () => {
  let p = await H.load("index.html", { wait: 150 }); assert.deep(p.$$(".nav__quick a").map(a => a.getAttribute("href")), ["login.html", "signup.html"]);
  H.signIn("a@ex.com"); p = await H.load("index.html", { wait: 150 }); assert.deep(p.$$(".nav__quick a").map(a => a.getAttribute("href")), ["account.html", "find-people.html"]);
});
test("'Illustrative sample data' badge stays removed", async () => { ["find-people.html", "find-companies.html"].forEach(f => assert.not(H.read(f), "Illustrative sample data", f)); });
test("theme toggle lives in the top bar, not the sidebar", async () => { H.signIn("a@ex.com"); const p = await H.load("app.html"); assert.ok(p.$(".theme-btn#theme-toggle")); assert.ok(!p.$(".rail #theme-toggle")); });
test("locked emails/phones are not leaked by suggestions", async () => {
  H.signIn("a@ex.com"); const p = await H.load("find-people.html"); p.$$(".facet__head").forEach(h => p.click(h));
  const e = p.$('[data-k="email"][data-texthas]'); e.focus(); p.type(e, "a"); assert.eq(p.$$(".sugbox [data-pick]").length, 0);
});
test("locked values are not searchable through the 'contains' filter", async () => {
  H.signIn("a@ex.com"); const p = await H.load("find-people.html"); p.$$(".facet__head").forEach(h => p.click(h));
  p.type('[data-k="email"][data-texthas]', "@"); assert.ok(/^0\b/.test(p.text("#results-count")) || p.$$("#rows tr").length === 0, p.text("#results-count"));
});
test("changing the email on Account could mint 100 new credits", async () => { assert.ok(/name="email"[^>]*readonly/.test(H.read("account.html"))); });
test("Pay could be submitted twice", async () => { assert.has(H.read("js/checkout.js"), "if (paying) return"); });
test("negative credit amounts could add credits", async () => { H.signIn("a@ex.com"); const p = await H.scripts(["js/sample-data.js"]); assert.eq(p.LSD.credits.spend(-5, "x"), false); });
test("account delete used to wipe every account on the device", async () => { assert.not(H.read("js/account.js"), 'k !== "lsd-theme"; })'); });
test("find-people history/columns were shared between accounts", async () => { assert.has(H.read("js/find-people.js"), "var store = window.LSD.store"); });
test("login lost the query string of the page you came from", async () => { H.signIn("a@ex.com"); const p = await H.load("login.html?next=" + encodeURIComponent("find-people.html?company=Acme")); assert.eq(p.navs()[0], "find-people.html?company=Acme"); });
