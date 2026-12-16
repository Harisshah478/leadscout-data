/* White box, bottom-up level 1: the storage layer every other module sits on. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness");
const SD = ["js/sample-data.js"];

test("signed out: per-account keys are never read or written", async () => {
  const p = await H.scripts(SD); const L = p.LSD;
  L.store("lsd-credits", 999); L.store("lsd-lists", [1]);
  assert.eq(L.store("lsd-credits"), null, "read while signed out");
  const keys = Object.keys(p.w.localStorage); assert.eq(keys.length, 0, "nothing written, got " + keys);
});
test("signed in: data is stored under the account's own key", async () => {
  H.signIn("Alice@Ex.com"); const p = await H.scripts(SD); const L = p.LSD;
  L.store("lsd-lists", [{ id: 1 }]);
  assert.ok(p.w.localStorage.getItem("lsd-u|alice@ex.com|lists"), "scoped key (lower-cased email)");
  assert.eq(p.w.localStorage.getItem("lsd-lists"), null, "no shared key");
});
test("two accounts on one browser never see each other's data", async () => {
  H.signIn("a@ex.com"); let p = await H.scripts(SD); p.LSD.store("lsd-credits", 7); p.close();
  H.setStorage(Object.assign(H.getStorage(), { "lsd-user": JSON.stringify({ email: "b@ex.com" }) }));
  p = await H.scripts(SD); assert.eq(p.LSD.store("lsd-credits"), null, "b sees nothing of a"); p.close();
  H.setStorage(Object.assign(H.getStorage(), { "lsd-user": JSON.stringify({ email: "a@ex.com" }) }));
  p = await H.scripts(SD); assert.eq(p.LSD.store("lsd-credits"), 7, "a still has its own value");
});
test("old shared data moves once into the first account that reads it", async () => {
  H.setStorage({ "lsd-credits": "42", "lsd-user": JSON.stringify({ email: "a@ex.com" }) });
  const p = await H.scripts(SD);
  assert.eq(p.LSD.store("lsd-credits"), 42); assert.eq(p.w.localStorage.getItem("lsd-credits"), null, "shared copy removed");
});
test("store(key, null) deletes; corrupt JSON does not crash", async () => {
  H.signIn("a@ex.com"); H.setStorage(Object.assign(H.getStorage(), { "lsd-u|a@ex.com|lists": "{not json" }));
  const p = await H.scripts(SD); assert.eq(p.LSD.store("lsd-lists"), null, "corrupt -> null");
  p.LSD.store("lsd-lists", [1]); p.LSD.store("lsd-lists", null); assert.eq(p.w.localStorage.getItem("lsd-u|a@ex.com|lists"), null);
});
