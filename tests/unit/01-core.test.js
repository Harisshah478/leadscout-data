/* Unit: the shared helpers in core.js and the price list in plans.js. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness");
const core = () => H.scripts(["js/theme.js", "js/core.js", "js/plans.js"]);

test("esc() escapes HTML so user text can never become markup", async () => {
  const p = await core(); const LS = p.w.LS;
  assert.eq(LS.esc('<img src=x onerror="a">&'), "&lt;img src=x onerror=&quot;a&quot;&gt;&amp;"); p.close();
});
test("number and money formatting: Rs with thousands separators, USD keeps small values readable", async () => {
  const p = await core(); const LS = p.w.LS;
  assert.eq(LS.n(1234567), "1,234,567");
  assert.has(LS.money(14900, "PKR"), "14,900");
  assert.has(LS.money(14900, "USD"), "$");
  assert.ok(LS.usd(0.5 / LS.PKR_PER_USD) !== "$0.00", "a per-credit USD price must not round to $0.00"); p.close();
});
test("plans: free plan has 100 credits, Growth is the one marked popular, packs get cheaper per credit as they grow", async () => {
  const p = await core(); const LS = p.w.LS;
  const free = LS.plans.find(x => x.id === "free"); assert.eq(free.credits, 100);
  assert.eq(LS.plans.filter(x => x.popular).map(x => x.id).join(), "growth");
  const per = LS.packs.map(k => k.rs / k.credits);
  for (let i = 1; i < per.length; i++) assert.ok(per[i] <= per[i - 1], "pack " + i + " should not cost more per credit than the smaller one");
  assert.ok(LS.ANNUAL_OFF > 0 && LS.ANNUAL_OFF < 0.5, "annual discount is a sensible fraction"); p.close();
});
test("sample data is deterministic and large enough for search to return results", async () => {
  const a = await core(); const n1 = a.w.LS.data.people.length, first1 = a.w.LS.data.people[0].name; a.close();
  const b = await core(); assert.eq(b.w.LS.data.people.length, n1); assert.eq(b.w.LS.data.people[0].name, first1);
  assert.ok(n1 >= 500, "at least 500 sample people"); b.close();
});
