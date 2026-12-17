/* Test harness: loads a real page of the site in jsdom with its real scripts, a persistent localStorage
   across "page loads", captured navigation/downloads, and Web Crypto. No server and no network needed. */
"use strict";
const { JSDOM, VirtualConsole } = require("jsdom");
const fs = require("fs");
const path = require("path");
const { webcrypto } = require("crypto");

const ROOT = path.resolve(__dirname, "..", "..");
let LS = {};

/* jsdom does not expose named form controls as form properties (real browsers do), so add them. */
const FORM_SHIM = "<script>(function(){document.querySelectorAll('form').forEach(function(f){Array.prototype.forEach.call(f.elements,function(el){var n=el.getAttribute('name');if(!n||n==='pm')return;try{Object.defineProperty(f,n,{configurable:true,get:function(){return f.elements.namedItem(n)}})}catch(e){}})})})();</script>";

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), "utf8"); }

function inlineScripts(html, opts) {
  return html.replace(/<script\s+src="(js\/[^"]+)"[^>]*><\/script>/g, function (m, file) {
    if (opts.skip && opts.skip.some(function (s) { return file.indexOf(s) >= 0; })) return "";
    let code = read(file).replace(/<\/script>/g, "<\\/script>")
      .replace(/location\.replace\(/g, "window.__nav(")
      .replace(/location\.href\s*=(?!=)/g, "window.__navTo =");
    const pre = FORM_SHIM; /* before every script: forms may appear after <head> scripts (idempotent) */
    return pre + "<script>" + code + "</script>";
  });
}

async function load(page, opts) {
  opts = opts || {};
  const errors = [];
  const vc = new VirtualConsole();
  vc.on("jsdomError", function (e) {
    const m = e.detail && e.detail.stack ? String(e.detail.stack).split("\n").slice(0, 2).join(" | ") : e.message;
    if (!/navigation|Not implemented: window\.(print|alert|confirm|prompt)|Could not parse CSS/i.test(m)) errors.push(m);
  });
  const file = page.split(/[?#]/)[0];
  const html = inlineScripts(read(file), opts);
  const dom = new JSDOM(html, {
    url: "http://localhost/" + page, runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      w.matchMedia = function (q) { return { matches: !!(opts.mobile && /max-width/.test(q)), media: q, addEventListener() {}, removeEventListener() {}, addListener() {} }; };
      Object.keys(LS).forEach(function (k) { w.localStorage.setItem(k, LS[k]); });
      Object.defineProperty(w, "crypto", { value: webcrypto, configurable: true });
      w.TextEncoder = TextEncoder; w.scrollTo = function () {}; w.HTMLElement.prototype.scrollIntoView = function () {}; w.print = function () {};
      w.__navs = []; w.__nav = function (u) { w.__navs.push(String(u)); };
      Object.defineProperty(w, "__navTo", { set(u) { w.__navs.push(String(u)); }, get() { return w.__navs[w.__navs.length - 1]; } });
      w.confirm = function () { return opts.confirm !== false; }; w.alert = function (m) { w.__alerts.push(String(m)); }; w.__alerts = [];
      w.__downloads = []; w.URL.createObjectURL = function (b) { w.__downloads.push(b); return "blob:test"; }; w.URL.revokeObjectURL = function () {};
      w.addEventListener("error", function (e) { errors.push("window.onerror: " + e.message); });
      if (opts.before) opts.before(w);
    }
  });
  await sleep(opts.wait || 250);
  const w = dom.window, d = w.document;
  const api = {
    w, d, errors,
    $: function (s) { return d.querySelector(s); },
    $$: function (s) { return Array.prototype.slice.call(d.querySelectorAll(s)); },
    el: function (x) { return typeof x === "string" ? d.querySelector(x) : x; },
    click(x) { const e = api.el(x); if (!e) throw new Error("No element for click: " + x); e.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true })); },
    mousedown(x) { const e = api.el(x); if (!e) throw new Error("No element for mousedown: " + x); e.dispatchEvent(new w.MouseEvent("mousedown", { bubbles: true, cancelable: true })); },
    type(x, v) { const e = api.el(x); if (!e) throw new Error("No element for type: " + x); e.focus && e.focus(); e.value = v; e.dispatchEvent(new w.Event("input", { bubbles: true })); },
    key(x, k, extra) { const e = api.el(x); e.dispatchEvent(new w.KeyboardEvent("keydown", Object.assign({ key: k, bubbles: true, cancelable: true }, extra || {}))); },
    check(x, v) { const e = api.el(x); e.checked = v !== false; e.dispatchEvent(new w.Event("change", { bubbles: true })); },
    submit(x) { const e = api.el(x); e.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true })); },
    text(x) { const e = api.el(x); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; },
    navs() { return w.__navs.slice(); },
    downloads() { return w.__downloads; },
    async blobText(b) { return await new Promise(function (r) { const fr = new w.FileReader(); fr.onload = function () { r(fr.result); }; fr.readAsText(b); }); },
    get(k) { const v = w.localStorage.getItem(k); return v == null ? null : JSON.parse(v); },
    keys() { const o = []; for (let i = 0; i < w.localStorage.length; i++) o.push(w.localStorage.key(i)); return o; },
    raw() { const o = {}; api.keys().forEach(function (k) { o[k] = w.localStorage.getItem(k); }); return o; },
    sleep,
    save() { LS = api.raw(); return LS; },
    close() { api.save(); w.close(); }
  };
  return api;
}

function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function reset() { LS = {}; }
function setStorage(o) { LS = Object.assign({}, o); }
function getStorage() { return Object.assign({}, LS); }

/* sign a test user in the way the app does, without the UI */
function signIn(email, name) { LS["ls2-user"] = JSON.stringify({ name: name || "Test User", email: email, company: "Acme", plan: "free" }); }
function signOut() { delete LS["ls2-user"]; }

module.exports = { ROOT, read, load, reset, setStorage, getStorage, signIn, signOut, sleep };

/* Unit-level: run only the given scripts on an empty page (white box access to their globals). */
async function scripts(files, opts) {
  opts = opts || {};
  const body = (opts.body || "") + files.map(function (f) { return "<script>" + read(f).replace(/<\/script>/g, "<\\/script>") + "</script>"; }).join("");
  const errors = []; const vc = new VirtualConsole(); vc.on("jsdomError", function (e) { if (!/navigation/i.test(e.message)) errors.push(e.message); });
  const dom = new JSDOM("<!doctype html><html><head></head><body>" + body + "</body></html>", {
    url: "http://localhost/" + (opts.page || "app.html"), runScripts: "dangerously", virtualConsole: vc,
    beforeParse(w) {
      Object.keys(LS).forEach(function (k) { w.localStorage.setItem(k, LS[k]); });
      Object.defineProperty(w, "crypto", { value: webcrypto, configurable: true }); w.TextEncoder = TextEncoder;
      w.matchMedia = function () { return { matches: false, addEventListener() {}, removeEventListener() {} }; };
    }
  });
  await sleep(20);
  return { w: dom.window, d: dom.window.document, errors, LSD: dom.window.LSD, close() { LS = {}; const w = dom.window; for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); LS[k] = w.localStorage.getItem(k); } w.close(); } };
}
module.exports.scripts = scripts;
