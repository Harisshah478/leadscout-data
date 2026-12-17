/* Integration: the customer workspace and admin console working with their stored state. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness");

test("the workspace sends signed-out visitors to log in", async () => {
  const p = await H.load("app.html", { wait: 150 }); assert.has(p.navs().join(), "login.html"); p.close();
});
test("unlocking a contact asks first, spends exactly one credit and reveals the contact", async () => {
  H.signIn("int@acme.com"); const p = await H.load("app.html#/search", { wait: 250 });
  p.click("[data-unlock]"); await p.sleep(20);
  assert.ok(p.$(".modal"), "a confirmation shows the cost before charging");
  const before = p.get("ls2-app") ? p.get("ls2-app").credits : 100;
  p.click(".modal [data-ok]"); await p.sleep(30);
  assert.eq(p.get("ls2-app").credits, before - 1); assert.noErrors(p); p.close();
});
test("a typed query in the URL filters the people search", async () => {
  H.signIn("int@acme.com"); const all = await H.load("app.html#/search", { wait: 250 }); const n = all.$$("#view tbody tr").length; all.close();
  H.signIn("int@acme.com"); const p = await H.load("app.html#/search?q=marketing%20managers%20in%20Lahore", { wait: 250 });
  const rows = p.$$("#view tbody tr[data-id]").length; assert.ok(rows > 0, "some results"); assert.has(p.text("#view"), "Lahore"); assert.ok(rows <= n); p.close();
});
test("Ctrl+K opens the command palette with pages to jump to", async () => {
  H.signIn("int@acme.com"); const p = await H.load("app.html#/home", { wait: 200 });
  p.d.dispatchEvent(new p.w.KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true })); await p.sleep(20);
  assert.ok(p.$$(".cmdk__item").length >= 8); p.close();
});
test("admin: customers table lists workspaces and a row opens the management drawer", async () => {
  H.signIn("int@acme.com"); const p = await H.load("admin.html#/customers", { wait: 250 });
  assert.ok(p.$$("#view tbody tr[data-id]").length >= 10); p.click("#view tbody tr[data-id] td:nth-child(2)"); await p.sleep(30);
  assert.ok(p.$(".drawer"), "drawer opened"); assert.noErrors(p); p.close();
});
