/* Tiny test framework: test(name, fn) with a few asserts. No dependencies beyond Node. */
"use strict";
const tests = [];
function test(name, fn) { tests.push({ name, fn }); }
function fail(msg) { throw new Error(msg); }
const assert = {
  ok(v, msg) { if (!v) fail(msg || "expected a truthy value"); },
  eq(a, b, msg) { if (a !== b) fail((msg ? msg + ": " : "") + "expected " + JSON.stringify(b) + ", got " + JSON.stringify(a)); },
  deep(a, b, msg) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) fail((msg ? msg + ": " : "") + "expected " + y + ", got " + x); },
  has(s, part, msg) { if (String(s).indexOf(part) < 0) fail((msg ? msg + ": " : "") + JSON.stringify(part) + " not found in " + JSON.stringify(String(s).slice(0, 200))); },
  not(s, part, msg) { if (String(s).indexOf(part) >= 0) fail((msg ? msg + ": " : "") + JSON.stringify(part) + " should not appear in " + JSON.stringify(String(s).slice(0, 200))); },
  noErrors(page, msg) { if (page.errors.length) fail((msg ? msg + ": " : "") + "JavaScript errors: " + page.errors.join(" || ")); }
};
module.exports = { test, assert, tests };
