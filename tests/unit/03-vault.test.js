/* White box, bottom-up level 3: save/unlock vault built on credits. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness");
async function V(kind) { H.signIn("a@ex.com"); const p = await H.scripts(["js/sample-data.js"]); return { v: p.LSD.makeVault(kind || "people"), c: p.LSD.credits, p }; }

test("saving net new records costs 1 credit each", async () => {
  const { v, c } = await V(); const r = v.save(["p1", "p2", "p3"]); assert.eq(r.ok, true); assert.eq(r.cost, 3); assert.eq(c.balance(), 97);
});
test("re-saving or saving an already unlocked record is free", async () => {
  const { v, c } = await V(); v.save(["p1"]); v.unsave("p1"); const r = v.save(["p1"]); assert.eq(r.cost, 0); assert.eq(c.balance(), 99);
});
test("not enough credits: nothing is saved and nothing is charged", async () => {
  const { v, c } = await V(); c.spend(99, "drain"); const r = v.save(["a", "b"]); assert.eq(r.ok, false); assert.eq(r.need, 2); assert.eq(c.balance(), 1); assert.eq(Object.keys(v.saved).length, 0);
});
test("people and companies vaults are separate", async () => {
  const { p } = await V(); const a = p.LSD.makeVault("people"), b = p.LSD.makeVault("companies"); a.save(["x"]); assert.ok(!b.spent.x);
});
