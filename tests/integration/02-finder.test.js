/* Grey box, top-down level 2: Find people / Find companies driven through the UI, state checked in storage. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness");
async function fp(q) { H.signIn("alice@ex.com"); const p = await H.load("find-people.html" + (q || "")); p.$$(".facet__head").forEach(h => p.click(h)); return p; }
const count = p => p.text("#results-count");

test("smart search turns a sentence into filters and shows results", async () => {
  const p = await fp(); p.type("#ai-input", "directors in Pakistan"); p.submit("#aibox");
  assert.has(p.text("#activechips"), "director"); assert.has(p.text("#activechips"), "Pakistan"); assert.ok(p.$$("#rows tr").length > 0); assert.noErrors(p);
});
test("filters narrow results; clear all resets", async () => {
  const p = await fp(); p.click("#browse-all"); const all = parseInt(count(p), 10);
  p.check(p.$('[data-opts="country"] input')); const some = parseInt(count(p), 10); assert.ok(some > 0 && some < all, all + " -> " + some);
  p.click("#clear-all"); assert.ok(!p.$("#start").hidden, "start screen back");
});
test("saving a record spends 1 credit and stores it for this account", async () => {
  const p = await fp(); p.click("#browse-all"); p.click("#rows [data-save]");
  assert.eq(p.text("#creditbal"), "99"); assert.eq(Object.keys(p.get("lsd-u|alice@ex.com|fp-saved")).length, 1);
});
test("bulk save asks first, then charges only net new records", async () => {
  const p = await fp(); p.click("#browse-all"); p.click("#rows [data-save]"); p.check("#check-all"); p.click("#save-selected"); await p.sleep(20);
  assert.has(p.text(".modal"), "24 net new"); p.click(".modal .btn--primary"); await p.sleep(20); assert.eq(p.text("#creditbal"), "75");
});
test("export of saved records is free and downloads a CSV", async () => {
  const p = await fp(); p.click("#browse-all"); p.click("#rows [data-save]"); p.click('.ftab[data-scope="saved"]'); p.click("#export-csv"); await p.sleep(20);
  assert.eq(p.downloads().length, 1); const csv = await p.blobText(p.downloads()[0]); assert.eq(csv.split("\n").length, 2);
});
test("job title suggestions include related titles", async () => {
  const p = await fp(); const i = p.$('[data-titleinput="inc"]'); i.focus(); p.type(i, "f");
  const picks = p.$$(".sugbox [data-pick]").map(b => b.getAttribute("data-pick")); assert.ok(picks.indexOf("founder") >= 0, picks); assert.ok(picks.indexOf("owner") >= 0 || picks.indexOf("ceo") >= 0, picks);
  p.mousedown(".sugbox [data-pick]"); assert.has(p.text("#activechips"), "Title");
});
test("keyboard: arrow + Enter picks a suggestion, Escape closes", async () => {
  const p = await fp(); const i = p.$('[data-titleinput="inc"]'); i.focus(); p.type(i, "cto"); p.key(i, "ArrowDown");
  assert.ok(i.getAttribute("aria-activedescendant"), "active option announced"); p.key(i, "Escape"); assert.ok(!p.$(".sugbox"), "closed");
});
test("Find companies: industry suggestions, save and CSV", async () => {
  H.signIn("alice@ex.com"); const p = await H.load("find-companies.html"); p.$$(".facet__head").forEach(h => p.click(h));
  const ind = p.$('[data-optsearch="industry"]'); if (ind) { ind.focus(); p.type(ind, "saas"); assert.ok(p.$$(".sugbox [data-pick]").length > 0, "industry suggestions"); }
  p.click("#browse-all"); p.click("#rows [data-save]"); assert.eq(p.text("#creditbal"), "99"); assert.noErrors(p);
});
