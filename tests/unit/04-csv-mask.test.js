/* White box: CSV export builder and masking of locked values. */
const { test, assert } = require("../lib/t"); const H = require("../lib/harness");
async function L() { const p = await H.scripts(["js/sample-data.js"]); return p.LSD; }

test("CSV quotes commas, quotes and new lines", async () => {
  const csv = (await L()).toCSV([["a", "A"], ["b", "B"]], [{ a: 'x,"y"', b: "line1\nline2" }]);
  assert.eq(csv, 'A,B\n"x,""y""","line1\nline2"');
});
test("CSV neutralises spreadsheet formulas (=, +, -, @)", async () => {
  const csv = (await L()).toCSV([["a", "A"]], [{ a: "=HYPERLINK(\"http://evil\")" }, { a: "+1" }, { a: "-2" }, { a: "@SUM(A1)" }]);
  csv.split("\n").slice(1).forEach(function (line) { assert.ok(/^"?'/.test(line), "not neutralised: " + line); });
});
test("masking hides emails, phones and profile links", async () => {
  const L2 = await L();
  assert.eq(L2.maskVal("email", "james.smith@acme.com"), "j\u2022\u2022\u2022@acme.com");
  assert.not(L2.maskVal("phone", "+92 300 1234567"), "1234567");
  assert.not(L2.maskVal("liUrl", "linkedin.com/in/james-smith"), "james");
  assert.eq(L2.maskVal("first", "James"), "James", "other fields untouched");
});
