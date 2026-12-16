/* White box, bottom-up level 2: credits ledger built on storage. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness");
async function L() { H.signIn("a@ex.com"); const p = await H.scripts(["js/sample-data.js"]); return p.LSD.credits; }

test("new account starts with 100 welcome credits, logged once", async () => {
  const c = await L(); assert.eq(c.balance(), 100); assert.eq(c.balance(), 100); assert.eq(c.ledger().length, 1); assert.has(c.ledger()[0].note, "Welcome");
});
test("Rs 1 buys 2 credits; fractions round down", async () => {
  const c = await L(); assert.eq(c.forRs(1), 2); assert.eq(c.forRs(50), 100); assert.eq(c.forRs(0.4), 0);
});
test("add and spend move the balance and the lifetime totals", async () => {
  const c = await L(); c.add(200, "Bought 200 credits"); assert.ok(c.spend(30, "x")); 
  assert.eq(c.balance(), 270); assert.deep(c.totals(), { bought: 200, free: 100, spent: 30 });
});
test("cannot spend more than the balance", async () => {
  const c = await L(); assert.eq(c.spend(101, "too much"), false); assert.eq(c.balance(), 100);
});
test("negative, fractional or non-numeric amounts are refused (no free credits)", async () => {
  const c = await L();
  assert.eq(c.spend(-50, "trick"), false, "negative spend"); assert.eq(c.spend(1.5, "x"), false, "fractional spend"); assert.eq(c.spend("5", "x"), false, "string spend");
  assert.eq(c.add(-50, "x"), false, "negative add"); assert.eq(c.add(NaN, "x"), false, "NaN add");
  assert.eq(c.balance(), 100, "balance unchanged");
});
test("ledger is capped at 500 entries but totals stay exact", async () => {
  const c = await L(); for (let i = 0; i < 520; i++) c.spend(0 + 1 * (i < 100 ? 1 : 0), "s"); 
  assert.ok(c.ledger().length <= 500); assert.eq(c.totals().spent, 100);
});
