/* Black box user acceptance: real user journeys through the UI only, judged on what the user sees. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness");
const { signup, login } = require("../integration/01-gate-auth.test.js");

test("UAT-1 new visitor: home -> Sign up -> lands in the finder with 100 credits", async () => {
  const home = await H.load("index.html", { wait: 150 }); assert.ok(home.$('.nav__quick a[href="signup.html"]'), "Sign up visible in header");
  await signup("new@ex.com", "Sunshine2026!", "?next=find-people.html");
  const fp = await H.load("find-people.html"); assert.eq(fp.text("#creditbal"), "100"); assert.ok(!fp.$("#start").hidden, "welcome/start screen");
});
test("UAT-2 find leads: search -> save 3 -> export them -> balance shows 97", async () => {
  H.signIn("u@ex.com"); const p = await H.load("find-people.html"); p.type("#ai-input", "marketing directors"); p.submit("#aibox");
  for (let i = 0; i < 3; i++) p.click(p.$("#rows [data-save]:not(.is-saved)")); /* table redraws after each save */ assert.eq(p.text("#creditbal"), "97");
  p.click('.ftab[data-scope="saved"]'); p.click("#export-csv"); await p.sleep(20); const csv = await p.blobText(p.downloads()[0]); assert.eq(csv.trim().split("\n").length, 4, "header + 3 rows");
});
test("UAT-3 run out of credits -> told how many are needed -> taken to checkout", async () => {
  H.signIn("u@ex.com"); const p = await H.load("find-people.html"); p.w.LSD.credits.spend(100, "drain"); p.click("#browse-all"); p.click("#rows [data-save]"); await p.sleep(20);
  assert.has(p.text(".modal"), "Not enough credits"); p.click(".modal .btn--primary"); await p.sleep(10); assert.has(p.navs().pop(), "checkout.html");
});
test("UAT-4 buy credits with a card -> receipt -> Billing shows the order and new balance", async () => {
  H.signIn("u@ex.com"); let p = await H.load("checkout.html?rs=100"); const f = p.$("#coform");
  f.name.value = "U"; f.email.value = "u@ex.com"; f.country.value = "Pakistan"; f.agree_terms.checked = true; f.agree_digital.checked = true;
  const nw = p.$$("#methods input").find(i => i.value === "new"); if (nw) p.check(nw); p.type(f.ccnum, "4242424242424242"); f.ccname.value = "U"; p.type(f.ccexp, "11/31"); f.cccvc.value = "321";
  p.submit(f); await p.sleep(1100); assert.has(p.text("body"), "Payment complete"); p.save();
  p = await H.load("credits.html"); assert.eq(p.text("#c-bal"), "300"); assert.has(p.text("body"), "Rs 100");
});
test("UAT-5 returning user logs out and back in; their data is still there", async () => {
  await signup("back@ex.com", "Sunshine2026!"); H.signIn("back@ex.com");
  let p = await H.load("find-people.html"); p.click("#browse-all"); p.click("#rows [data-save]"); p.save();
  p = await H.load("account.html"); p.click("#logout2"); p.save(); assert.ok(!H.getStorage()["lsd-user"], "signed out");
  await login("back@ex.com", "Sunshine2026!"); p = await H.load("find-people.html"); assert.eq(p.text("#creditbal"), "99");
});
test("UAT-6 phone: the menu button opens the sidebar above its overlay and the Filters drawer opens", async () => {
  H.signIn("u@ex.com"); const p = await H.load("find-people.html", { mobile: true }); p.click("#open-nav");
  assert.ok(p.$(".rail").classList.contains("is-open")); assert.eq(p.$("#open-nav").getAttribute("aria-expanded"), "true");
  const css = H.read("css/app.css"); assert.ok(/\.rail\s*\{[^}]*z-index:\s*70/.test(css) && /\.scrim\s*\{[^}]*z-index:\s*55/.test(css), "sidebar sits above overlay on phones");
});
