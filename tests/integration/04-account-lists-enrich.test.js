/* Grey box, top-down level 4: Account, Lists and Enrich. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness");

test("account: email is read-only, name and company save", async () => {
  H.signIn("alice@ex.com"); const p = await H.load("account.html"); const f = p.$("#profile");
  assert.ok(f.email.readOnly, "email readonly"); f.name.value = "Alice B"; f.email.value = "hacker@ex.com"; p.submit(f);
  assert.eq(JSON.parse(p.w.localStorage.getItem("lsd-user")).email, "alice@ex.com"); assert.eq(JSON.parse(p.w.localStorage.getItem("lsd-user")).name, "Alice B");
});
test("account: delete removes only this account's data and signs out", async () => {
  H.setStorage({ "lsd-u|bob@ex.com|credits": "5", "lsd-u|alice@ex.com|credits": "9", "lsd-users": JSON.stringify([{ email: "alice@ex.com" }, { email: "bob@ex.com" }]), "lsd-user": JSON.stringify({ email: "alice@ex.com" }) });
  const p = await H.load("account.html"); p.click("#wipe"); const k = p.keys();
  assert.ok(k.indexOf("lsd-u|bob@ex.com|credits") >= 0, "bob kept"); assert.ok(k.indexOf("lsd-u|alice@ex.com|credits") < 0, "alice gone"); assert.ok(k.indexOf("lsd-user") < 0, "signed out");
  assert.eq(JSON.parse(p.w.localStorage.getItem("lsd-users")).length, 1);
});
test("account: export contains only this account's data", async () => {
  H.setStorage({ "lsd-u|bob@ex.com|lists": "[1]", "lsd-u|alice@ex.com|credits": "9", "lsd-user": JSON.stringify({ email: "alice@ex.com" }) });
  const p = await H.load("account.html"); p.click("#export"); const txt = await p.blobText(p.downloads()[0]); assert.not(txt, "bob@ex.com"); assert.has(txt, "alice");
});
test("lists: create, rename-safe output (no HTML injection)", async () => {
  H.signIn("alice@ex.com"); const p = await H.load("lists.html"); p.$("#newname").value = "<img src=x onerror=alert(1)>"; p.submit("#newlist");
  assert.eq(p.$$("img[src=x]").length, 0, "no injected img"); assert.noErrors(p);
});
test("enrich: a bad upload resets to step 1", async () => {
  H.signIn("alice@ex.com"); const p = await H.load("enrich.html");
  const file = new p.w.File(["Email\n"], "e.csv", { type: "text/csv" }); Object.defineProperty(p.$("#file"), "files", { value: [file] });
  p.$("#file").dispatchEvent(new p.w.Event("change")); await p.sleep(80); assert.has(p.text("#err"), "data rows");
});
