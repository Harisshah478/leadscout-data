/* Grey box, top-down level 3: Billing page and checkout. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness");
const BK = "lsd-u|alice@ex.com|billing";
async function checkout(q) { H.signIn("alice@ex.com"); return H.load("checkout.html" + (q || "?rs=150")); }
function fillCheckout(p) { const f = p.$("#coform"); f.name.value = "Alice"; f.email.value = "alice@ex.com"; f.country.value = "Pakistan"; f.agree_terms.checked = true; f.agree_digital.checked = true; return f; }
function newCard(p, num, exp, cvc) { const f = p.$("#coform"); const n = p.$$('#methods input').find(i => i.value === "new"); if (n) p.check(n); p.type(f.ccnum, num); f.ccname.value = "Alice"; p.type(f.ccexp, exp); f.cccvc.value = cvc; return f; }

test("checkout shows the amount, credits and a demo pay button", async () => {
  const p = await checkout(); assert.eq(p.text("#s-credits"), "300"); assert.has(p.text("#paybtn"), "Rs 150");
});
test("checkout validates name, email, country, both consents and amount", async () => {
  const p = await checkout(); const f = newCard(p, "4242424242424242", "12/30", "123"); fillCheckout(p); const go = async () => { p.submit(f); await p.sleep(10); return p.text("#comsg"); };
  f.name.value = ""; assert.has(await go(), "full name"); f.name.value = "A";
  f.email.value = "x"; assert.has(await go(), "email"); f.email.value = "a@ex.com";
  f.country.value = ""; assert.has(await go(), "country"); f.country.value = "PK";
  f.agree_terms.checked = false; assert.has(await go(), "Terms"); f.agree_terms.checked = true;
  f.agree_digital.checked = false; assert.has(await go(), "digital"); f.agree_digital.checked = true;
  p.type("#rs", "0"); assert.has(await go(), "Rs 1 or more");
});
test("bad card number, past expiry and short CVC are refused", async () => {
  const p = await checkout(); fillCheckout(p); const go = async () => { p.submit("#coform"); await p.sleep(10); return p.text("#comsg"); };
  newCard(p, "4242424242424241", "12/30", "123"); assert.has(await go(), "not valid");
  newCard(p, "4242424242424242", "01/20", "123"); assert.has(await go(), "expir");
  newCard(p, "4242424242424242", "12/30", "1"); assert.has(await go(), "CVC");
});
test("paying adds credits, records the order and shows a receipt; never stores the card number", async () => {
  const p = await checkout(); fillCheckout(p); const f = newCard(p, "4242 4242 4242 4242", "12/30", "123"); f.savecard.checked = true;
  p.submit(f); await p.sleep(1100);
  const b = p.get(BK); assert.eq(b.orders.length, 1); assert.eq(p.w.LSD.credits.balance(), 400);
  assert.has(p.text("body"), "Receipt"); const raw = JSON.stringify(p.raw()); assert.not(raw, "4242424242424242"); assert.not(raw, '"123"');
});
test("double-clicking Pay charges once", async () => {
  const p = await checkout(); fillCheckout(p); const f = newCard(p, "4242424242424242", "12/30", "123");
  p.submit(f); p.submit(f); p.submit(f); await p.sleep(1200); assert.eq(p.get(BK).orders.length, 1); assert.eq(p.w.LSD.credits.balance(), 400);
});
test("an unknown receipt id shows a clear message", async () => {
  const p = await checkout("?receipt=LSD-NOPE"); assert.has(p.text("#comsg"), "could not find that receipt");
});
test("Billing page shows balance, used, added and the buy form goes to checkout", async () => {
  H.signIn("alice@ex.com"); const p = await H.load("credits.html");
  assert.eq(p.text("#c-bal"), "100"); assert.eq(p.text("#c-spent"), "0"); p.type("#rs", "33"); p.submit("#buyform"); assert.eq(p.navs().pop(), "checkout.html?rs=33");
});
test("Billing page saves a card as brand + last 4 only and rejects an invalid one", async () => {
  H.signIn("alice@ex.com"); const p = await H.load("credits.html"); const f = p.$("#cardform");
  p.type(f.ccnum, "4242424242424241"); f.ccname.value = "A"; p.type(f.ccexp, "12/30"); f.cccvc.value = "123"; p.submit(f); assert.has(p.text("#cardmsg"), "not valid");
  p.type(f.ccnum, "5555555555554444"); p.submit(f); const c = p.get(BK).cards[0]; assert.eq(c.last4, "4444"); assert.eq(c.brand, "Mastercard"); assert.ok(!("num" in c) && !("cvc" in c));
});
