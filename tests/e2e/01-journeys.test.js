/* End-to-end: what a visitor does, from the landing page to the workspace. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness");

test("landing: the live demo search shows sample results from a suggestion", async () => {
  const p = await H.load("index.html", { wait: 200 }); p.click("#demo-tags button"); await p.sleep(30);
  assert.ok(p.$$("#demo-rows tr").length > 0); assert.noErrors(p); p.close();
});
test("pricing: switching to USD and monthly redraws all five plans", async () => {
  const p = await H.load("pricing.html", { wait: 200 }); p.click('#cur [data-v="USD"]'); p.click('#bill [data-v="m"]'); await p.sleep(20);
  assert.eq(p.$$(".ptier").length, 5); assert.has(p.text("#tiers"), "$"); p.close();
});
test("sign-up: rejects a short password, then carries the search into the workspace without storing the password", async () => {
  const p = await H.load("signup.html?q=HR%20managers%20in%20Lahore&plan=growth", { wait: 200 });
  p.type("#name", "Ali Raza"); p.type("#email", "ali@industextiles.pk"); p.type("#pw", "short"); p.check("#agree");
  p.submit("#s1"); await p.sleep(10); assert.ok(p.text("#err1").length > 0, "short password error");
  p.type("#pw", "a long passphrase here"); p.submit("#s1"); await p.sleep(10);
  assert.eq(p.$("#co").value, "Industextiles", "company filled from the work email domain");
  p.submit("#s2"); await p.sleep(10); assert.eq(p.$("#icp").value, "HR managers in Lahore");
  p.submit("#s3"); await p.sleep(30);
  assert.has(p.navs().join(), "app.html#/search?q=HR%20managers%20in%20Lahore");
  const u = p.get("ls2-user"); assert.eq(u.email, "ali@industextiles.pk"); assert.not(JSON.stringify(u), "passphrase"); p.close();
});
test("log in opens the workspace", async () => {
  const p = await H.load("login.html", { wait: 150 }); p.type("#email", "sara@acme.com"); p.type("#pw", "anything"); p.submit("#login"); await p.sleep(20);
  assert.has(p.navs().join(), "app.html"); p.close();
});
test("forgot password: validates the email, then confirms without revealing whether the account exists", async () => {
  const p = await H.load("forgot.html", { wait: 150 }); p.type("#email", "nope"); p.submit("#forgot"); await p.sleep(10);
  assert.ok(p.text("#err").length > 0); p.type("#email", "sara@acme.com"); p.submit("#forgot"); await p.sleep(10);
  assert.has(p.text("#done"), "If an account exists"); assert.noErrors(p); p.close();
});
test("opt-out: an incomplete request is blocked and the missing fields are marked", async () => {
  const p = await H.load("opt-out.html", { wait: 150 }); p.submit("[data-form]"); await p.sleep(10);
  assert.ok(p.$$('[data-form] [aria-invalid="true"]').length >= 3); assert.has(p.text("[data-form]"), "highlighted"); p.close();
});
