/* Grey box, top-down level 1: the login gate in front of every member page, then sign up / log in. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness");
const MEMBER = ["app", "find-people", "find-companies", "lists", "enrich", "credits", "checkout", "account"];

test("every member page sends a signed-out visitor to login, keeping the page and its query", async () => {
  for (const pg of MEMBER) {
    const p = await H.load(pg + ".html?x=1", { wait: 60 });
    assert.ok(p.navs().some(u => u.indexOf("login.html?next=" + encodeURIComponent(pg + ".html?x=1")) === 0), pg + " -> " + p.navs());
  }
});
async function signup(email, pass, extra) {
  const p = await H.load("signup.html" + (extra || "")); const f = p.$("#form");
  f.name.value = "Alice"; f.email.value = email; f.password.value = pass; f.company.value = "Acme"; p.$("#agree").checked = true;
  p.submit(f); await p.sleep(700); p.save(); return p;
}
async function login(email, pass, q) {
  const p = await H.load("login.html" + (q || "")); const f = p.$("#form"); f.email.value = email; f.password.value = pass;
  p.submit(f); await p.sleep(700); p.save(); return p;
}
test("sign up creates the account, signs in and continues to the requested page", async () => {
  const p = await signup("alice@ex.com", "CorrectHorse9!", "?next=credits.html");
  assert.eq(p.navs().pop(), "credits.html"); assert.eq(JSON.parse(H.getStorage()["lsd-user"]).email, "alice@ex.com");
});
test("sign up refuses a missing name, bad email, short password, no consent, duplicate email", async () => {
  let p = await H.load("signup.html"); const f = p.$("#form");
  const go = async () => { p.submit(f); await p.sleep(30); return p.text("#msg"); };
  f.name.value = ""; f.email.value = "a@ex.com"; f.password.value = "longenough1"; assert.has(await go(), "name");
  f.name.value = "A"; f.email.value = "nope"; assert.has(await go(), "valid email");
  f.email.value = "a@ex.com"; f.password.value = "short"; assert.has(await go(), "8 characters");
  f.password.value = "longenough1"; p.$("#agree").checked = false; assert.has(await go(), "accept");
  await signup("dup@ex.com", "longenough1"); H.signOut();
  p = await signup("dup@ex.com", "longenough1"); assert.has(p.text("#msg"), "already exists");
});
test("log in needs the right password; wrong password and unknown email give the same message", async () => {
  await signup("alice@ex.com", "CorrectHorse9!"); H.signOut();
  const bad = await login("alice@ex.com", "WrongPassword1"); const none = await login("nobody@ex.com", "WrongPassword1");
  assert.eq(bad.text("#msg"), none.text("#msg"), "no account enumeration"); assert.ok(!H.getStorage()["lsd-user"], "not signed in");
  const ok = await login("ALICE@ex.com ", "CorrectHorse9!", "?next=lists.html"); assert.eq(ok.navs().pop(), "lists.html");
});
test("a signed-in visitor opening login is sent straight on", async () => {
  H.signIn("a@ex.com"); const p = await H.load("login.html?next=enrich.html"); assert.eq(p.navs()[0], "enrich.html");
});
module.exports = { signup, login };
