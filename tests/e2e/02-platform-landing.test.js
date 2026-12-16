/* Black box: the Lead Finder landing page sends visitors to sign up / log in and the app. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness"); const fs = require("fs");

test("landing page: Create free account and Log in lead into the app", async () => {
  const p = await H.load("platform.html", { wait: 150 }); assert.noErrors(p);
  assert.eq(p.$$("h1").length, 1); assert.has(p.text("h1"), "contacts");
  const hrefs = p.$$("main a").map(a => a.getAttribute("href"));
  assert.ok(hrefs.indexOf("signup.html?next=find-people.html") >= 0, "sign up CTA");
  assert.ok(hrefs.indexOf("login.html?next=find-people.html") >= 0, "log in CTA");
});

test("landing page: header shows Log in / Sign up signed out and Account / Open app signed in", async () => {
  let p = await H.load("platform.html", { wait: 150 });
  assert.deep(p.$$(".nav__quick a").map(a => a.getAttribute("href")), ["login.html", "signup.html"]);
  H.signIn("a@ex.com"); p = await H.load("platform.html", { wait: 150 });
  assert.deep(p.$$(".nav__quick a").map(a => a.getAttribute("href")), ["account.html", "find-people.html"]);
});

test("landing page: sign up from the CTA lands in the finder with 100 credits", async () => {
  const p = await H.load("signup.html?next=find-people.html"); const f = p.$("#form");
  f.name.value = "New"; f.email.value = "new@ex.com"; f.password.value = "Sunshine2026!"; f.company.value = ""; p.$("#agree").checked = true;
  p.submit(f); await p.sleep(700); assert.eq(p.navs().pop(), "find-people.html"); p.save();
  const fp = await H.load("find-people.html"); assert.eq(fp.text("#creditbal"), "100");
});

test("landing page: pricing on the page matches the app (Rs 1 = 2 credits, 100 free)", async () => {
  const t = H.read("platform.html"); assert.has(t, "Rs 1 buys 2 credits"); assert.has(t, "100 free credits");
  const s = await H.scripts(["js/sample-data.js"]); assert.eq(s.LSD.credits.forRs(1), 2);
});

test("every public page links to the landing page from the menu", async () => {
  const bad = fs.readdirSync(H.ROOT).filter(f => f.endsWith(".html")).filter(f => {
    const h = H.read(f); return h.indexOf('<nav class="nav__links">') >= 0 && !/<nav class="nav__links">[\s\S]*?href="platform.html"/.test(h);
  });
  assert.eq(bad.length, 0, bad.join(", "));
});
