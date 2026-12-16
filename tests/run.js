/* Runs every suite in order: bottom-up (unit) first, then integration (top-down), smoke, end-to-end (UAT),
   regression, security and non-functional. Usage: node tests/run.js [suite ...] */
"use strict";
const fs = require("fs"), path = require("path");
const ORDER = [
  ["unit", "Unit (white box, bottom-up)"],
  ["integration", "Integration (grey box, top-down)"],
  ["smoke", "Smoke (every page loads)"],
  ["e2e", "End-to-end / user acceptance (black box)"],
  ["regression", "Regression (bugs fixed before)"],
  ["security", "Security"],
  ["nonfunctional", "Non-functional (accessibility, SEO, performance, config)"]
];
const only = process.argv.slice(2);
(async function () {
  let pass = 0, failN = 0; const lines = [], failures = [];
  for (const [dir, label] of ORDER) {
    if (only.length && only.indexOf(dir) < 0) continue;
    const files = fs.readdirSync(path.join(__dirname, dir)).filter(f => f.endsWith(".test.js")).sort();
    let sp = 0, sf = 0;
    console.log("\n== " + label);
    for (const f of files) {
      const mod = path.join(__dirname, dir, f);
      delete require.cache[require.resolve("./lib/t")];
      const T = require("./lib/t");
      require("./lib/harness").reset();
      require(mod);
      for (const t of T.tests) {
        require("./lib/harness").reset();
        try { await t.fn(); sp++; console.log("  pass  " + f.replace(".test.js", "") + ": " + t.name); }
        catch (e) { sf++; failures.push(dir + "/" + f + ": " + t.name + "\n      " + e.message); console.log("  FAIL  " + f.replace(".test.js", "") + ": " + t.name + "\n        " + e.message); }
      }
      delete require.cache[mod];
    }
    pass += sp; failN += sf; lines.push("| " + label + " | " + sp + " | " + sf + " |");
  }
  const report = "# Test report\n\nRun: " + new Date().toISOString() + "\n\n| Suite | Passed | Failed |\n|---|---|---|\n" + lines.join("\n") + "\n| **Total** | **" + pass + "** | **" + failN + "** |\n" + (failures.length ? "\n## Failures\n\n" + failures.map(x => "- " + x).join("\n") + "\n" : "");
  if (!only.length) fs.writeFileSync(path.join(__dirname, "REPORT.md"), report);
  console.log("\n" + pass + " passed, " + failN + " failed");
  process.exit(failN ? 1 : 0);
})();
