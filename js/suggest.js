/* Shared filter suggestions for the Contacts and Companies finders.
   Covers: job titles (with related titles), keywords (with related keywords), every text / "contains" box
   (suggested from the values in the data), and the searchable option lists such as Industry and Country. */
(function () {
  "use strict";
  var L = window.LSD;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function lc(s) { return String(s == null ? "" : s).toLowerCase(); }
  function wordStart(t, q) { return t.split(/[\s\-\/&,()._@:]+/).some(function (w) { return w.indexOf(q) === 0; }); }

  var TITLE_GROUPS = [
    ["founder", "co-founder", "owner", "co-owner", "ceo", "chief executive officer", "managing director", "president", "entrepreneur", "partner", "chairman"],
    ["cto", "chief technology officer", "vp of engineering", "head of engineering", "engineering director", "it director", "it manager"],
    ["sales director", "sales manager", "vp of sales", "head of sales", "business development manager", "account executive", "chief revenue officer"],
    ["marketing director", "marketing manager", "head of growth", "chief marketing officer", "vp of marketing", "growth manager"],
    ["operations manager", "operations director", "head of operations", "coo", "chief operating officer", "general manager"],
    ["cfo", "chief financial officer", "finance director", "finance manager", "head of finance", "controller"],
    ["hr manager", "hr director", "head of hr", "chief people officer", "talent acquisition manager"],
    ["procurement lead", "procurement manager", "head of procurement", "purchasing manager", "supply chain director"]
  ];
  var KW_GROUPS = [
    ["saas", "software", "cloud", "b2b", "platform", "api", "subscription", "crm", "analytics"],
    ["ecommerce", "retail", "marketplace", "d2c", "shopify", "online store", "fashion"],
    ["fintech", "payments", "banking", "lending", "insurance", "finance", "crypto"],
    ["seo", "marketing", "content", "advertising", "digital marketing", "branding", "social media"],
    ["freight", "logistics", "supply chain", "shipping", "trucking", "warehousing", "delivery"],
    ["edtech", "education", "e-learning", "training", "schools", "tutoring"],
    ["healthcare", "medical", "pharma", "biotech", "hospital", "wellness"],
    ["manufacturing", "industrial", "construction", "engineering", "automotive", "energy"]
  ];

  L.suggest = function (cfg) {
    var root = cfg.root, rows = cfg.rows || [], titleKey = cfg.titleKey, cache = {};

    /* distinct values for a field, with counts (keywords are split into single terms) */
    function vals(key) {
      if (cache[key]) return cache[key];
      var m = {};
      rows.forEach(function (r) {
        var raw = String(r[key] == null ? "" : r[key]); if (!raw) return;
        (key === "keywords" ? raw.split(/\s*,\s*/) : [raw]).forEach(function (v) { v = v.trim(); if (v) m[v] = (m[v] || 0) + 1; });
      });
      return (cache[key] = Object.keys(m).map(function (k) { return { v: k, l: lc(k), n: m[k] }; }));
    }
    function lockedVals(key) { /* never reveal hidden values: only from records already unlocked */
      var m = {}; rows.forEach(function (r) { if (!cfg.unlocked || !cfg.unlocked(r)) return; var v = String(r[key] == null ? "" : r[key]).trim(); if (v) m[v] = (m[v] || 0) + 1; });
      return Object.keys(m).map(function (k) { return { v: k, l: lc(k), n: m[k] }; });
    }
    var titleBlob = titleKey ? "\n" + vals(titleKey).map(function (x) { return x.l; }).join("\n") : "";
    function titleExists(t) { return titleBlob.indexOf(t) >= 0; }

    function rank(list, q) {
      return list.filter(function (x) { return x.l.indexOf(q) === 0 || wordStart(x.l, q) || (q.length > 2 && x.l.indexOf(q) >= 0); })
        .sort(function (a, b) { return (b.l.indexOf(q) === 0) - (a.l.indexOf(q) === 0) || b.n - a.n || a.l.length - b.l.length; });
    }
    function groupRelated(groups, q, exists, skip) {
      var out = [];
      groups.forEach(function (g) {
        if (g.some(function (t) { return t.indexOf(q) === 0 || wordStart(t, q); })) g.forEach(function (t) { if (skip.indexOf(t) < 0 && out.indexOf(t) < 0 && exists(t)) out.push(t); });
      });
      return out;
    }

    /* what to suggest for one input */
    function candidates(inp) {
      var q = lc(inp.value).trim(), mode, key, direct = [], related = [], heading = "";
      if (inp.hasAttribute("data-titleinput")) {
        mode = "title"; key = inp.getAttribute("data-titleinput");
        var taken = cfg.taken ? cfg.taken() : [];
        var all = vals(titleKey).concat(TITLE_GROUPS.reduce(function (a, g) { return a.concat(g); }, []).map(function (t) { return { v: t, l: t, n: 0 }; }));
        var seen = {}; all = all.filter(function (x) { if (seen[x.l] || taken.indexOf(x.l) >= 0) return false; return (seen[x.l] = 1); });
        if (!q) { direct = all.filter(function (x) { return titleExists(x.l); }).sort(function (a, b) { return b.n - a.n; }).slice(0, 6).map(function (x) { return x.l; }); heading = "Popular titles"; }
        else {
          direct = rank(all, q).filter(function (x) { return titleExists(x.l); }).slice(0, 6).map(function (x) { return x.l; });
          related = groupRelated(TITLE_GROUPS, q, function (t) { return titleExists(t) && taken.indexOf(t) < 0; }, direct).slice(0, Math.max(0, 10 - direct.length));
        }
      } else if (inp.hasAttribute("data-optsearch")) {
        mode = "opt"; key = inp.getAttribute("data-optsearch");
        var opts = Array.prototype.slice.call(root.querySelectorAll('[data-opts="' + key + '"] input[type=checkbox]')).filter(function (c) { return !c.checked; })
          .map(function (c) { var i = c.parentNode.querySelector("i"); return { v: c.value, l: lc(c.value), n: i ? +i.textContent || 0 : 0 }; });
        if (!q) return { mode: mode, key: key, direct: [], related: [], heading: "" };
        direct = rank(opts, q).slice(0, 8).map(function (x) { return x.v; });
        if (key === "industry" || key === "industries") {
          var tally = {}; rows.forEach(function (r) { if (lc(r.keywords).indexOf(q) >= 0 && r.industry && direct.indexOf(r.industry) < 0) tally[r.industry] = (tally[r.industry] || 0) + 1; });
          var avail = opts.map(function (o) { return o.v; });
          related = Object.keys(tally).filter(function (k) { return avail.indexOf(k) >= 0; }).sort(function (a, b) { return tally[b] - tally[a]; }).slice(0, 4);
        }
      } else if (inp.hasAttribute("data-text") || inp.hasAttribute("data-texthas")) {
        mode = inp.hasAttribute("data-text") ? "text" : "texthas"; key = inp.getAttribute("data-k");
        var pool = cfg.locked && cfg.locked[key] ? lockedVals(key) : vals(key), cur = lc(inp.value).trim();
        if (!q) { direct = pool.slice().sort(function (a, b) { return b.n - a.n; }).slice(0, 6).map(function (x) { return x.v; }); heading = key === "keywords" ? "Popular keywords" : "Suggestions"; if (pool.length > 40 && key !== "keywords") direct = []; }
        else {
          direct = rank(pool, q).filter(function (x) { return x.l !== cur; }).slice(0, 8).map(function (x) { return x.v; });
          if (key === "keywords") related = groupRelated(KW_GROUPS, q, function (t) { return pool.some(function (x) { return x.l === t; }); }, direct.map(lc)).slice(0, Math.max(0, 10 - direct.length));
        }
      } else return null;
      return { mode: mode, key: key, direct: direct, related: related, heading: heading };
    }

    function hl(t, q) { q = lc(q).trim(); var i = q ? lc(t).indexOf(q) : -1; return i < 0 ? esc(t) : esc(t.slice(0, i)) + "<b>" + esc(t.slice(i, i + q.length)) + "</b>" + esc(t.slice(i + q.length)); }
    var sugN = 0;
    function close() { var o = root.querySelector(".sugbox"); if (o) { var i = o.previousElementSibling; if (i) { i.setAttribute("aria-expanded", "false"); i.removeAttribute("aria-activedescendant"); } o.remove(); } }
    function show(inp) {
      close(); var c = candidates(inp); if (!c || (!c.direct.length && !c.related.length)) return;
      var h = c.heading ? '<p class="sugbox__h">' + esc(c.heading) + "</p>" : "";
      h += c.direct.map(function (t) { return '<button type="button" role="option" data-pick="' + esc(t) + '">' + hl(t, inp.value) + "</button>"; }).join("");
      if (c.related.length) h += '<p class="sugbox__h">Related</p>' + c.related.map(function (t) { return '<button type="button" role="option" data-pick="' + esc(t) + '">' + esc(t) + "</button>"; }).join("");
      var box = document.createElement("div"); box.className = "sugbox"; box.setAttribute("role", "listbox"); box.id = "sugbox-" + (++sugN);
      inp.setAttribute("role", "combobox"); inp.setAttribute("aria-autocomplete", "list"); inp.setAttribute("aria-expanded", "true"); inp.setAttribute("aria-controls", box.id); box.setAttribute("data-mode", c.mode); box.setAttribute("data-k", c.key); box.innerHTML = h;
      Array.prototype.forEach.call(box.querySelectorAll("[data-pick]"), function (b, i) { b.id = box.id + "-o" + i; b.tabIndex = -1; });
      inp.insertAdjacentElement("afterend", box);
    }
    function pick(box, val) { cfg.apply(box.getAttribute("data-mode"), box.getAttribute("data-k"), val, box.previousElementSibling); close(); }
    function isField(t) { return t && t.hasAttribute && (t.hasAttribute("data-titleinput") || t.hasAttribute("data-optsearch") || t.hasAttribute("data-text") || t.hasAttribute("data-texthas")); }

    root.addEventListener("input", function (e) { if (isField(e.target)) show(e.target); });
    root.addEventListener("focusin", function (e) { if (isField(e.target)) show(e.target); });
    root.addEventListener("mousedown", function (e) { var b = e.target.closest && e.target.closest("[data-pick]"); if (b) { e.preventDefault(); pick(b.parentNode, b.getAttribute("data-pick")); } });
    document.addEventListener("click", function (e) { if (!(e.target.closest && e.target.closest(".sugbox")) && !isField(e.target)) close(); });
    root.addEventListener("keydown", function (e) {
      var t = e.target; if (!isField(t)) return;
      var box = root.querySelector(".sugbox"), items = box ? Array.prototype.slice.call(box.querySelectorAll("[data-pick]")) : [], cur = items.filter(function (x) { return x.classList.contains("is-active"); })[0];
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (!items.length) return; e.preventDefault();
        var i = items.indexOf(cur) + (e.key === "ArrowDown" ? 1 : -1); if (i < 0) i = items.length - 1; if (i >= items.length) i = 0;
        items.forEach(function (x) { x.classList.remove("is-active"); x.setAttribute("aria-selected", "false"); }); items[i].classList.add("is-active"); items[i].setAttribute("aria-selected", "true"); t.setAttribute("aria-activedescendant", items[i].id); items[i].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Escape") close();
      else if (e.key === "Enter") {
        if (cur) { e.preventDefault(); pick(box, cur.getAttribute("data-pick")); }
        else if (t.hasAttribute("data-titleinput")) { e.preventDefault(); cfg.apply("title", t.getAttribute("data-titleinput"), t.value, t); }
      }
    });
  };
})();
