/* LeadScout Data: Find people (demo on fictional sample records, filters built from the 27 data fields) */
(function () {
  "use strict";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function store(key, val) { try { if (val === undefined) { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } localStorage.setItem(key, JSON.stringify(val)); } catch (e) { return null; } }

  /* Shared sample dataset lives in js/sample-data.js */
  var L = window.LSD, PEOPLE = L.PEOPLE, COMPANIES = L.COMPANIES, COUNTRIES = L.COUNTRIES, GEO = L.GEO, INDUSTRIES = L.INDUSTRIES, BUCKETS = L.BUCKETS, ROLES = L.ROLES;

  /* ------------------------------------------------------------------ */
  /* Filters: one per data field (14 contact + 13 company)               */
  /* part types: text | texthas | multi | titles                         */
  /* ------------------------------------------------------------------ */
  var ICON = {
    user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
    pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/></svg>',
    bldg: '<svg viewBox="0 0 24 24"><path d="M5 21V4h9v17M14 9h5v12M8 8h3M8 12h3M8 16h3"/></svg>',
    mail: '<svg viewBox="0 0 24 24"><path d="M4 6h16v12H4zM4 7l8 6 8-6"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><path d="M6 3h4l2 5-2.5 1.5a11 11 0 0 0 5 5L16 12l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z"/></svg>',
    link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    tag: '<svg viewBox="0 0 24 24"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1"/></svg>',
    users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c.7-3.5 3.3-5.5 7-5.5s6.3 2 7 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2 .6 3.4 2.4 4 5.2"/></svg>',
    globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>',
    brief: '<svg viewBox="0 0 24 24"><path d="M4 8h16v11H4zM9 8V5h6v3"/></svg>',
    layers: '<svg viewBox="0 0 24 24"><path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/></svg>',
    badge: '<svg viewBox="0 0 24 24"><path d="M12 3l2.5 2 3.2-.3.8 3.1 2.7 1.8-1.2 3 1.2 3-2.7 1.8-.8 3.1-3.2-.3L12 21l-2.5-2-3.2.3-.8-3.1L2.8 14.4 4 11.4 2.8 8.4l2.7-1.8.8-3.1 3.2.3z"/></svg>'
  };

  var FACETS = [
    { id: "name", label: "Name", icon: ICON.user, parts: [{ k: "first", t: "text", l: "First Name" }, { k: "last", t: "text", l: "Last Name" }] },
    { id: "titles", label: "Job Titles", icon: ICON.brief, parts: [{ k: "title", t: "titles", l: "Title" }] },
    { id: "seniority", label: "Seniority", icon: ICON.layers, parts: [{ k: "seniority", t: "multi", l: "Seniority" }] },
    { id: "dept", label: "Departments", icon: ICON.users, parts: [{ k: "dept", t: "multi", l: "Departments" }, { k: "subdept", t: "multi", l: "Sub Departments" }] },
    { id: "email", label: "Email", icon: ICON.mail, parts: [{ k: "emailStatus", t: "multi", l: "Email Status" }, { k: "email", t: "texthas", l: "Email" }] },
    { id: "phone", label: "Phone Number", icon: ICON.phone, parts: [{ k: "phone", t: "texthas", l: "Phone Number" }] },
    { id: "li", label: "Person LinkedIn URL", icon: ICON.link, parts: [{ k: "liUrl", t: "texthas", l: "Person LinkedIn URL" }] },
    { id: "loc", label: "Person Location", icon: ICON.pin, parts: [{ k: "country", t: "multi", l: "Country" }, { k: "state", t: "multi", l: "State" }, { k: "city", t: "multi", l: "City" }, { k: "address", t: "texthas", l: "Address" }] },
    { id: "company", label: "Company Name", icon: ICON.bldg, parts: [{ k: "company", t: "text", l: "Company Name" }] },
    { id: "industry", label: "Industry", icon: ICON.tag, parts: [{ k: "industry", t: "multi", l: "Industry" }] },
    { id: "keywords", label: "Keywords", icon: ICON.tag, parts: [{ k: "keywords", t: "text", l: "Keywords" }] },
    { id: "emp", label: "# Employees", icon: ICON.users, parts: [{ k: "empBucket", t: "multi", l: "# Employees", order: BUCKETS.map(function (b) { return b[0]; }) }] },
    { id: "web", label: "Website", icon: ICON.globe, parts: [{ k: "website", t: "texthas", l: "Website" }] },
    { id: "coli", label: "Company LinkedIn URL", icon: ICON.link, parts: [{ k: "coLi", t: "texthas", l: "Company LinkedIn URL" }] },
    { id: "fb", label: "Facebook URL", icon: ICON.link, parts: [{ k: "fb", t: "texthas", l: "Facebook URL" }] },
    { id: "tw", label: "Twitter URL", icon: ICON.link, parts: [{ k: "tw", t: "texthas", l: "Twitter URL" }] },
    { id: "coloc", label: "Company Location", icon: ICON.pin, parts: [{ k: "coCountry", t: "multi", l: "Company Country" }, { k: "coState", t: "multi", l: "Company State" }, { k: "coCity", t: "multi", l: "Company City" }, { k: "coAddress", t: "texthas", l: "Company Address" }] },
    { id: "cophone", label: "Company Phone", icon: ICON.phone, parts: [{ k: "coPhone", t: "texthas", l: "Company Phone" }] }
  ];

  /* Columns = the 27 fields, in the order the Services page lists them */
  var COLS = [
    ["first", "First Name"], ["last", "Last Name"], ["title", "Title"], ["seniority", "Seniority"], ["dept", "Departments"], ["subdept", "Sub Departments"],
    ["email", "Email"], ["emailStatus", "Email Status"], ["phone", "Phone Number"], ["liUrl", "Person LinkedIn URL"], ["address", "Address"], ["city", "City"], ["state", "State"], ["country", "Country"],
    ["company", "Company Name"], ["industry", "Industry"], ["keywords", "Keywords"], ["employees", "# Employees"], ["website", "Website"], ["coLi", "Company LinkedIn URL"], ["fb", "Facebook URL"], ["tw", "Twitter URL"],
    ["coAddress", "Company Address"], ["coCity", "Company City"], ["coState", "Company State"], ["coCountry", "Company Country"], ["coPhone", "Company Phone"]
  ];
  var DEFAULT_COLS = ["first", "last", "title", "company", "country", "email", "emailStatus", "phone"];

  var TITLE_SUGGEST = ["founder", "ceo", "sales manager", "marketing director", "cto", "operations manager", "procurement lead"];

  /* ------------------------------------------------------------------ */
  /* State                                                               */
  /* ------------------------------------------------------------------ */
  function freshFilters() {
    var f = {};
    FACETS.forEach(function (fc) {
      fc.parts.forEach(function (p) {
        f[p.k] = p.t === "multi" ? [] : p.t === "text" ? "" : p.t === "texthas" ? { t: "", yes: false, no: false } : { inc: [], exc: [] };
      });
    });
    return f;
  }
  var state = { f: freshFilters(), q: "", scope: "total", page: 1, showAll: false, cols: store("lsd-fp-cols") || DEFAULT_COLS.slice(), selected: {}, open: { titles: true } };
  var vault = L.makeVault("people"), saved = vault.saved;
  var PAGE = 25;

  function activeParts(f) {
    var out = [];
    FACETS.forEach(function (fc) {
      fc.parts.forEach(function (p) {
        var v = f[p.k], txt = "";
        if (p.t === "multi" && v.length) txt = v.join(", ");
        else if (p.t === "text" && v) txt = '"' + v + '"';
        else if (p.t === "texthas") {
          var bits = []; if (v.t) bits.push('contains "' + v.t + '"'); if (v.yes) bits.push("has value"); if (v.no) bits.push("no value"); txt = bits.join(", ");
        } else if (p.t === "titles") {
          var b2 = []; if (v.inc.length) b2.push("include " + v.inc.join(", ")); if (v.exc.length) b2.push("exclude " + v.exc.join(", ")); txt = b2.join("; ");
        }
        if (txt) out.push({ facet: fc.id, key: p.k, label: p.l, text: txt });
      });
    });
    return out;
  }
  function countByFacet(f) {
    var m = {}; activeParts(f).forEach(function (a) { m[a.facet] = (m[a.facet] || 0) + 1; }); return m;
  }
  function hasAny() { return state.showAll || state.q.trim() || activeParts(state.f).length > 0; }

  /* ------------------------------------------------------------------ */
  /* Matching                                                            */
  /* ------------------------------------------------------------------ */
  function lc(s) { return String(s == null ? "" : s).toLowerCase(); }
  function matches(r, f, q) {
    for (var fi = 0; fi < FACETS.length; fi++) {
      var parts = FACETS[fi].parts;
      for (var pi = 0; pi < parts.length; pi++) {
        var p = parts[pi], v = f[p.k], val = r[p.k];
        if (p.t === "multi") { if (v.length && v.indexOf(String(val)) < 0) return false; }
        else if (p.t === "text") { if (v && lc(val).indexOf(lc(v)) < 0) return false; }
        else if (p.t === "texthas") {
          if (v.t && lc(val).indexOf(lc(v.t)) < 0) return false;
          if (v.yes && !v.no && !val) return false;
          if (v.no && !v.yes && val) return false;
        } else if (p.t === "titles") {
          var t = lc(val), j;
          if (v.inc.length) { var ok = false; for (j = 0; j < v.inc.length; j++) if (t.indexOf(lc(v.inc[j])) >= 0) ok = true; if (!ok) return false; }
          for (j = 0; j < v.exc.length; j++) if (t.indexOf(lc(v.exc[j])) >= 0) return false;
        }
      }
    }
    if (q) {
      var hay = COLS.map(function (c) { return r[c[0]]; }).join(" ").toLowerCase();
      var words = lc(q).split(/\s+/).filter(Boolean);
      for (var w = 0; w < words.length; w++) if (hay.indexOf(words[w]) < 0) return false;
    }
    return true;
  }
  function filtered() {
    var base = PEOPLE.filter(function (r) { return matches(r, state.f, state.q.trim()); });
    return base;
  }
  function scoped(list) {
    if (state.scope === "saved") return list.filter(function (r) { return saved[r.id]; });
    if (state.scope === "new") return list.filter(function (r) { return !vault.spent[r.id]; });
    return list;
  }

  /* ------------------------------------------------------------------ */
  /* Facet rendering                                                     */
  /* ------------------------------------------------------------------ */
  var facetsEl = $("#facets");

  function distinct(key, order) {
    var m = {}; PEOPLE.forEach(function (r) { var v = String(r[key]); if (v) m[v] = (m[v] || 0) + 1; });
    var arr = Object.keys(m).map(function (k) { return [k, m[k]]; });
    if (order) arr.sort(function (a, b) { return order.indexOf(a[0]) - order.indexOf(b[0]); });
    else arr.sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); });
    return arr;
  }

  function partHTML(p) {
    var v = state.f[p.k], h = "";
    if (p.t === "multi") {
      var opts = distinct(p.k, p.order);
      h += '<p class="subhead">' + esc(p.l) + "</p>";
      if (opts.length > 8) h += '<input class="field" data-optsearch="' + p.k + '" type="search" placeholder="Search ' + esc(p.l.toLowerCase()) + '" aria-label="Search ' + esc(p.l) + '">';
      h += '<div class="opts" data-opts="' + p.k + '">';
      opts.forEach(function (o) {
        h += '<label class="opt" data-label="' + esc(lc(o[0])) + '"><input type="checkbox" data-k="' + p.k + '" value="' + esc(o[0]) + '"' + (v.indexOf(o[0]) >= 0 ? " checked" : "") + "><span>" + esc(o[0]) + "</span><i>" + o[1] + "</i></label>";
      });
      h += "</div>";
    } else if (p.t === "text") {
      h += '<p class="subhead">' + esc(p.l) + '</p><input class="field" data-k="' + p.k + '" data-text type="text" value="' + esc(v) + '" placeholder="Contains..." aria-label="' + esc(p.l) + '">';
      if (p.k === "keywords") {
        h += '<div class="suggest">';
        ["saas", "ecommerce", "fintech", "seo", "freight", "edtech"].forEach(function (s) { h += '<button type="button" data-kwsuggest="' + s + '">' + s + "</button>"; });
        h += "</div>";
      }
    } else if (p.t === "texthas") {
      h += '<p class="subhead">' + esc(p.l) + '</p><input class="field" data-k="' + p.k + '" data-texthas type="text" value="' + esc(v.t) + '" placeholder="Contains..." aria-label="' + esc(p.l) + '">';
      h += '<label class="opt"><input type="checkbox" data-k="' + p.k + '" data-has="yes"' + (v.yes ? " checked" : "") + "><span>Has a value</span></label>";
      h += '<label class="opt"><input type="checkbox" data-k="' + p.k + '" data-has="no"' + (v.no ? " checked" : "") + "><span>Has no value</span></label>";
    } else if (p.t === "titles") {
      h += '<p class="subhead">Include titles</p><div class="tags">';
      v.inc.forEach(function (t, i) { h += '<span class="tag">' + esc(t) + '<button type="button" data-rmtitle="inc" data-i="' + i + '" aria-label="Remove ' + esc(t) + '">&times;</button></span>'; });
      h += '</div><input class="field" data-titleinput="inc" type="text" placeholder="Type a title, e.g. founder" autocomplete="off" aria-label="Include job title">';
      h += '<p class="subhead">Exclude titles</p><div class="tags">';
      v.exc.forEach(function (t, i) { h += '<span class="tag tag--exc">' + esc(t) + '<button type="button" data-rmtitle="exc" data-i="' + i + '" aria-label="Remove ' + esc(t) + '">&times;</button></span>'; });
      h += '</div><input class="field" data-titleinput="exc" type="text" placeholder="Type a title to exclude" autocomplete="off" aria-label="Exclude job title">';
      h += '<p class="subhead">Suggestions</p><div class="suggest">';
      TITLE_SUGGEST.forEach(function (s) { h += '<button type="button" data-titlesuggest="' + s + '">' + s + "</button>"; });
      h += "</div>";
    }
    return h;
  }

  function renderFacets() {
    var counts = countByFacet(state.f);
    var scrollTop = $("#facets").scrollTop;
    facetsEl.innerHTML = FACETS.map(function (fc) {
      var open = state.open[fc.id], n = counts[fc.id];
      return '<section class="facet' + (open ? " is-open" : "") + '" data-facet="' + fc.id + '">' +
        '<button class="facet__head" type="button" aria-expanded="' + (!!open) + '">' + fc.icon +
        '<span class="facet__label">' + esc(fc.label) + "</span>" + (n ? '<span class="facet__badge">' + n + "</span>" : "") +
        '<span class="facet__caret" aria-hidden="true"></span></button>' +
        '<div class="facet__body">' + fc.parts.map(partHTML).join("") + "</div></section>";
    }).join("");
    facetsEl.scrollTop = scrollTop;
  }

  function refreshBadges() {
    var counts = countByFacet(state.f);
    $$(".facet", facetsEl).forEach(function (el) {
      var id = el.getAttribute("data-facet"), head = $(".facet__head", el), b = $(".facet__badge", head);
      if (counts[id]) { if (!b) { b = document.createElement("span"); b.className = "facet__badge"; head.insertBefore(b, $(".facet__caret", head)); } b.textContent = counts[id]; }
      else if (b) b.remove();
    });
  }

  /* Facet events (delegated) */
  facetsEl.addEventListener("click", function (e) {
    var head = e.target.closest(".facet__head");
    if (head) {
      var el = head.parentNode, id = el.getAttribute("data-facet");
      state.open[id] = !state.open[id]; el.classList.toggle("is-open", state.open[id]); head.setAttribute("aria-expanded", !!state.open[id]);
      return;
    }
    var rm = e.target.closest("[data-rmtitle]");
    if (rm) { state.f.title[rm.getAttribute("data-rmtitle")].splice(+rm.getAttribute("data-i"), 1); state.page = 1; renderFacets(); update(); return; }
    var ts = e.target.closest("[data-titlesuggest]");
    if (ts) { addTitle("inc", ts.getAttribute("data-titlesuggest")); return; }
    var ks = e.target.closest("[data-kwsuggest]");
    if (ks) { state.f.keywords = ks.getAttribute("data-kwsuggest"); state.page = 1; renderFacets(); update(); }
  });
  facetsEl.addEventListener("change", function (e) {
    var t = e.target; if (t.type !== "checkbox") return;
    var k = t.getAttribute("data-k"), v = state.f[k];
    if (t.hasAttribute("data-has")) v[t.getAttribute("data-has")] = t.checked;
    else { var i = v.indexOf(t.value); if (t.checked && i < 0) v.push(t.value); if (!t.checked && i >= 0) v.splice(i, 1); }
    state.page = 1; update();
  });
  facetsEl.addEventListener("input", function (e) {
    var t = e.target;
    if (t.hasAttribute("data-optsearch")) {
      var q = lc(t.value);
      $$('[data-opts="' + t.getAttribute("data-optsearch") + '"] .opt', facetsEl).forEach(function (o) { o.hidden = q && o.getAttribute("data-label").indexOf(q) < 0; });
    } else if (t.hasAttribute("data-text")) { state.f[t.getAttribute("data-k")] = t.value; state.page = 1; update(); }
    else if (t.hasAttribute("data-texthas")) { state.f[t.getAttribute("data-k")].t = t.value; state.page = 1; update(); }
  });
  facetsEl.addEventListener("keydown", function (e) {
    var t = e.target;
    if (t.hasAttribute("data-titleinput")) {
      var box = facetsEl.querySelector(".sugbox"), items = box ? Array.prototype.slice.call(box.querySelectorAll("[data-pick]")) : [], cur = items.filter(function (x) { return x.classList.contains("is-active"); })[0];
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (!items.length) return; e.preventDefault(); var i = items.indexOf(cur) + (e.key === "ArrowDown" ? 1 : -1); if (i < 0) i = items.length - 1; if (i >= items.length) i = 0; items.forEach(function (x) { x.classList.remove("is-active"); }); items[i].classList.add("is-active"); items[i].scrollIntoView({ block: "nearest" }); return; }
      if (e.key === "Escape") { closeSuggest(); return; }
      if (e.key === "Enter") { e.preventDefault(); addTitle(t.getAttribute("data-titleinput"), cur ? cur.getAttribute("data-pick") : t.value); }
    }
  });
  /* ---------- Job title autocomplete: matches as you type, plus related titles ---------- */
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
  var TITLE_CATALOG = (function () {
    var seen = {}, out = [];
    function add(t) { t = String(t || "").trim().toLowerCase(); if (t && !seen[t]) { seen[t] = 1; out.push(t); } }
    (L.ROLES || []).forEach(function (r) { add(r.t); }); TITLE_GROUPS.forEach(function (g) { g.forEach(add); }); TITLE_SUGGEST.forEach(add);
    (L.PEOPLE || []).forEach(function (p) { add(p.title); });
    return out;
  })();
  function wordStart(t, q) { return t.split(/[\s\-\/&,()]+/).some(function (w) { return w.indexOf(q) === 0; }); }
  function titleMatches(q, taken) {
    q = q.trim().toLowerCase(); if (!q) return { direct: [], related: [] };
    var direct = TITLE_CATALOG.filter(function (t) { return taken.indexOf(t) < 0 && (t.indexOf(q) === 0 || wordStart(t, q) || (q.length > 2 && t.indexOf(q) >= 0)); })
      .sort(function (a, b) { return (b.indexOf(q) === 0) - (a.indexOf(q) === 0) || a.length - b.length; }).slice(0, 6);
    var related = [];
    TITLE_GROUPS.forEach(function (g) {
      if (g.some(function (t) { return t.indexOf(q) === 0 || wordStart(t, q); })) g.forEach(function (t) { if (direct.indexOf(t) < 0 && related.indexOf(t) < 0 && taken.indexOf(t) < 0) related.push(t); });
    });
    return { direct: direct, related: related.slice(0, Math.max(0, 10 - direct.length)) };
  }
  function hl(t, q) { var i = t.indexOf(q.trim().toLowerCase()); return i < 0 ? esc(t) : esc(t.slice(0, i)) + "<b>" + esc(t.slice(i, i + q.trim().length)) + "</b>" + esc(t.slice(i + q.trim().length)); }
  function closeSuggest() { var o = facetsEl.querySelector(".sugbox"); if (o) o.remove(); }
  function showSuggest(inp) {
    closeSuggest(); var kind = inp.getAttribute("data-titleinput"), q = inp.value;
    var m = titleMatches(q, state.f.title.inc.concat(state.f.title.exc)); if (!m.direct.length && !m.related.length) return;
    var h = m.direct.map(function (t) { return '<button type="button" role="option" data-pick="' + esc(t) + '">' + hl(t, q) + "</button>"; }).join("");
    if (m.related.length) h += '<p class="sugbox__h">Related titles</p>' + m.related.map(function (t) { return '<button type="button" role="option" data-pick="' + esc(t) + '">' + esc(t) + "</button>"; }).join("");
    var box = document.createElement("div"); box.className = "sugbox"; box.setAttribute("role", "listbox"); box.setAttribute("data-kind", kind); box.innerHTML = h; inp.insertAdjacentElement("afterend", box);
  }
  facetsEl.addEventListener("input", function (e) { if (e.target.hasAttribute("data-titleinput")) showSuggest(e.target); });
  facetsEl.addEventListener("focusin", function (e) { if (e.target.hasAttribute("data-titleinput") && e.target.value.trim()) showSuggest(e.target); });
  facetsEl.addEventListener("mousedown", function (e) { var b = e.target.closest("[data-pick]"); if (b) { e.preventDefault(); addTitle(b.parentNode.getAttribute("data-kind"), b.getAttribute("data-pick")); } });
  document.addEventListener("click", function (e) { if (!e.target.closest(".sugbox") && !(e.target.hasAttribute && e.target.hasAttribute("data-titleinput"))) closeSuggest(); });

  function addTitle(kind, val) {
    val = val.trim().toLowerCase(); if (!val) return;
    var arr = state.f.title[kind]; if (arr.indexOf(val) < 0) arr.push(val);
    state.open.titles = true; state.page = 1; renderFacets(); update();
    var inp = $('[data-titleinput="' + kind + '"]', facetsEl); if (inp) inp.focus();
  }

  /* ------------------------------------------------------------------ */
  /* Results                                                             */
  /* ------------------------------------------------------------------ */
  var startEl = $("#start"), resultsEl = $("#results"), rowsEl = $("#rows");

  function cell(r, k) {
    var v = r[k];
    if (k === "emailStatus") return '<span class="status status--' + (v === "Verified" ? "v" : v === "Unverified" ? "u" : "n") + '">' + esc(v) + "</span>";
    if (k === "first") return '<div class="person"><i>' + esc(r.first[0] + r.last[0]) + "</i><b>" + esc(r.first) + "</b></div>";
    if (k === "employees") return esc(Number(v).toLocaleString());
    if (v === "" || v == null) return '<span class="mono">None</span>';
    if ((k === "email" || k === "phone" || k === "liUrl") && !vault.spent[r.id]) return '<span class="mono locked" title="Save this contact (1 credit) to reveal">&#128274; ' + esc(L.maskVal(k, v)) + "</span>";
    if (k === "email" || k === "phone" || k === "liUrl" || k === "website" || k === "coLi" || k === "fb" || k === "tw" || k === "coPhone") return '<span class="mono">' + esc(v) + "</span>";
    return esc(v);
  }

  function update() {
    refreshBadges();
    var base = filtered();
    var cTotal = base.length, cSaved = base.filter(function (r) { return saved[r.id]; }).length;
    $("#count-total").textContent = cTotal; $("#count-new").textContent = base.filter(function (r) { return !vault.spent[r.id]; }).length; $("#count-saved").textContent = cSaved;
    $$(".ftab").forEach(function (b) { var on = b.getAttribute("data-scope") === state.scope; b.classList.toggle("is-active", on); b.setAttribute("aria-selected", on); });

    var show = hasAny();
    startEl.hidden = show; resultsEl.hidden = !show;
    if (!show) { renderStart(); return; }

    var list = scoped(base), pages = Math.max(1, Math.ceil(list.length / PAGE));
    if (state.page > pages) state.page = pages;
    var slice = list.slice((state.page - 1) * PAGE, state.page * PAGE);

    var cols = COLS.filter(function (c) { return state.cols.indexOf(c[0]) >= 0; });
    $("#thead-row").innerHTML = '<th class="col-check"><input type="checkbox" id="check-all" aria-label="Select all on page"></th>' + cols.map(function (c) { return "<th>" + esc(c[1]) + "</th>"; }).join("") + '<th class="col-act">Action</th>';
    rowsEl.innerHTML = slice.map(function (r) {
      return '<tr><td class="col-check"><input type="checkbox" data-sel="' + r.id + '"' + (state.selected[r.id] ? " checked" : "") + ' aria-label="Select ' + esc(r.first + " " + r.last) + '"></td>' +
        cols.map(function (c) { return "<td>" + cell(r, c[0]) + "</td>"; }).join("") +
        '<td class="col-act"><button type="button" class="rowbtn' + (saved[r.id] ? " is-saved" : "") + '" data-save="' + r.id + '">' + (saved[r.id] ? "Saved" : vault.spent[r.id] ? "Save" : "Save &middot; 1 credit") + "</button></td></tr>";
    }).join("");
    $("#empty").hidden = list.length > 0;
    $(".tablewrap").hidden = list.length === 0; $(".pager").hidden = list.length === 0;
    $("#results-count").textContent = list.length + " of " + PEOPLE.length + " sample people";
    $("#pageinfo").textContent = "Page " + state.page + " of " + pages;
    $("#prev").disabled = state.page <= 1; $("#next").disabled = state.page >= pages;
    var nsel = Object.keys(state.selected).length; $("#save-selected").disabled = nsel === 0; $("#save-selected").textContent = nsel ? "Save selected (" + nsel + ")" : "Save selected";

    var chips = activeParts(state.f).map(function (a) { return '<span class="tag">' + esc(a.label) + ": " + esc(a.text) + '<button type="button" data-clearpart="' + a.key + '" aria-label="Remove ' + esc(a.label) + ' filter">&times;</button></span>'; });
    if (state.q.trim()) chips.unshift('<span class="tag">Search: ' + esc(state.q.trim()) + '<button type="button" data-clearq aria-label="Clear search">&times;</button></span>');
    $("#activechips").innerHTML = chips.join("");
  }

  /* Results interactions */
  $("#activechips").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.hasAttribute("data-clearq")) { state.q = ""; $("#people-search").value = ""; $("#gsearch").value = ""; }
    else { var k = b.getAttribute("data-clearpart"), fresh = freshFilters(); state.f[k] = fresh[k]; renderFacets(); }
    state.page = 1; update();
  });
  rowsEl.addEventListener("click", function (e) {
    var b = e.target.closest("[data-save]"); if (!b) return;
    var id = +b.getAttribute("data-save");
    if (saved[id]) { vault.unsave(id); update(); toast("Removed from saved (no credits refunded, re-saving is free)"); return; }
    var r = vault.save([id]);
    if (!r.ok) { L.noCredits(r.need, r.have); return; }
    update(); toast(r.cost ? "Saved. 1 credit used, contact details unlocked" : "Saved (already unlocked, free)");
  });
  rowsEl.addEventListener("change", function (e) {
    var s = e.target.getAttribute("data-sel"); if (!s) return;
    if (e.target.checked) state.selected[s] = 1; else delete state.selected[s]; update();
  });
  $("#thead-row").addEventListener("change", function (e) {
    if (e.target.id !== "check-all") return;
    $$("[data-sel]", rowsEl).forEach(function (c) { if (e.target.checked) state.selected[c.getAttribute("data-sel")] = 1; else delete state.selected[c.getAttribute("data-sel")]; });
    update();
  });
  $("#save-selected").addEventListener("click", function () {
    var ids = Object.keys(state.selected).map(Number), nn = vault.netNew(ids).length;
    L.confirmSpend("Save selected contacts", nn, ids.length - nn, "contact", "Save").then(function (go) {
      if (!go) return; var r = vault.save(ids);
      if (!r.ok) { L.noCredits(r.need, r.have); return; }
      state.selected = {}; update(); toast(ids.length + " saved, " + r.cost + " credit" + (r.cost === 1 ? "" : "s") + " used");
    });
  });
  $("#prev").addEventListener("click", function () { state.page--; update(); $("#content").scrollTop = 0; });
  $("#next").addEventListener("click", function () { state.page++; update(); $("#content").scrollTop = 0; });
  $$(".ftab").forEach(function (b) { b.addEventListener("click", function () { state.scope = b.getAttribute("data-scope"); state.page = 1; state.showAll = state.showAll || state.scope !== "total"; update(); }); });

  /* Column picker */
  var colMenu = $("#col-menu");
  colMenu.innerHTML = '<p class="flyout__title">Columns (all 27 data fields)</p><div class="colmenu__act"><button class="link" id="col-all" type="button">Show all 27</button><button class="link" id="col-reset" type="button">Reset</button></div><div class="opts">' + COLS.map(function (c) {
    return '<label class="opt"><input type="checkbox" data-col="' + c[0] + '"><span>' + esc(c[1]) + "</span></label>";
  }).join("") + "</div>";
  function syncColMenu() { $$("[data-col]", colMenu).forEach(function (c) { c.checked = state.cols.indexOf(c.getAttribute("data-col")) >= 0; }); }
  syncColMenu();
  colMenu.addEventListener("change", function (e) {
    var k = e.target.getAttribute("data-col"), i = state.cols.indexOf(k);
    if (e.target.checked && i < 0) state.cols.push(k); if (!e.target.checked && i >= 0) state.cols.splice(i, 1);
    if (!state.cols.length) { state.cols = ["first"]; syncColMenu(); }
    store("lsd-fp-cols", state.cols); update();
  });
  $("#col-btn").addEventListener("click", function (e) { e.stopPropagation(); colMenu.hidden = !colMenu.hidden; });
  document.addEventListener("click", function (e) { if (!colMenu.contains(e.target)) colMenu.hidden = true; });
  $("#col-all").addEventListener("click", function () { state.cols = COLS.map(function (c) { return c[0]; }); store("lsd-fp-cols", state.cols); syncColMenu(); update(); });
  $("#col-reset").addEventListener("click", function () { state.cols = DEFAULT_COLS.slice(); store("lsd-fp-cols", state.cols); syncColMenu(); update(); });

  /* CSV export: all 27 fields */
  $("#export-csv").addEventListener("click", function () {
    var list = scoped(filtered()), ids = list.map(function (r) { return r.id; }), nn = vault.netNew(ids).length;
    if (!list.length) { toast("Nothing to export"); return; }
    L.confirmSpend("Export contacts", nn, ids.length - nn, "contact", "Export").then(function (go) {
      if (!go) return; var r = vault.save(ids);
      if (!r.ok) { L.noCredits(r.need, r.have); return; }
      L.download("leadscout-contacts.csv", L.toCSV(COLS, list)); update();
      toast("Exported " + list.length + " contacts with all 27 fields. " + r.cost + " credit" + (r.cost === 1 ? "" : "s") + " used, all now saved");
    });
  });

  /* ------------------------------------------------------------------ */
  /* Start screen: history, quick filters                                */
  /* ------------------------------------------------------------------ */
  var histMode = "searched";
  function ago(ts) { var m = Math.round((Date.now() - ts) / 60000); return m < 1 ? "just now" : m < 60 ? m + " minutes ago" : Math.round(m / 60) + " hours ago"; }
  function renderStart() {
    var items = histMode === "searched" ? (store("lsd-fp-history") || []) : Object.keys(saved).sort(function (a, b) { return saved[b] - saved[a]; }).slice(0, 5).map(function (id) { return PEOPLE[id - 1]; });
    var h = "";
    if (!items.length) h = '<p class="emptyhist">' + (histMode === "searched" ? "No searches yet. Try smart search or a quick filter." : "Nothing saved yet. Save people from the results table.") + "</p>";
    else if (histMode === "searched") {
      items.forEach(function (it, i) {
        var parts = activeParts(it.f), nF = parts.length + (it.q ? 1 : 0);
        var sum = parts.slice(0, 2).map(function (a) { return a.label + ": " + a.text; });
        if (it.q) sum.unshift('Search: "' + it.q + '"');
        h += '<button type="button" class="hist" data-hist="' + i + '"><div class="hist__main"><div class="hist__top"><b>' + nF + " filter" + (nF === 1 ? "" : "s") + "</b> &middot; " + ago(it.ts) + '</div><div class="hist__sum">' + esc(sum.join("  |  ")) + "</div></div>" + (nF > 2 ? '<span class="hist__more">+' + (nF - 2) + "</span>" : "") + '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>';
      });
    } else {
      items.forEach(function (r) { h += '<div class="hist"><div class="hist__main"><div class="hist__top"><b>' + esc(r.first + " " + r.last) + "</b></div><div class=\"hist__sum\">" + esc(r.title + " at " + r.company + ", " + r.country) + "</div></div></div>"; });
    }
    $("#history").innerHTML = h;
    var QUICK = {
      country: ["United States", "Canada", "United Kingdom", "United Arab Emirates"],
      emailStatus: ["Verified", "Unverified", "Unavailable"],
      title: ["founder", "sales manager", "marketing director"],
      industry: ["Information Technology & Services", "Marketing & Advertising", "Retail"]
    };
    var map = { countries: "country", email: "emailStatus", titles: "title", industries: "industry" };
    $$("[data-quick]").forEach(function (box) {
      var k = map[box.getAttribute("data-quick")];
      box.innerHTML = QUICK[k].map(function (v) {
        var on = k === "title" ? state.f.title.inc.indexOf(v) >= 0 : state.f[k].indexOf(v) >= 0;
        return '<button type="button" class="chip' + (on ? " is-on" : "") + '" data-qk="' + k + '" data-qv="' + esc(v) + '">' + esc(v) + "</button>";
      }).join("");
    });
  }
  document.addEventListener("click", function (e) {
    var q = e.target.closest("[data-qk]");
    if (q) {
      var k = q.getAttribute("data-qk"), v = q.getAttribute("data-qv");
      var arr = k === "title" ? state.f.title.inc : state.f[k], i = arr.indexOf(v);
      if (i >= 0) arr.splice(i, 1); else arr.push(v);
      state.page = 1; remember(); renderFacets(); update(); return;
    }
    var hh = e.target.closest("[data-hist]");
    if (hh && hh.getAttribute("data-hist") !== "searched" && hh.getAttribute("data-hist") !== "saved" && hh.tagName === "BUTTON") {
      var it = (store("lsd-fp-history") || [])[+hh.getAttribute("data-hist")];
      if (it) { state.f = mergeFilters(it.f); state.q = it.q || ""; $("#people-search").value = state.q; state.page = 1; renderFacets(); update(); }
      return;
    }
    var sg = e.target.closest(".seg__btn");
    if (sg) { histMode = sg.getAttribute("data-hist"); $$(".seg__btn").forEach(function (b) { b.classList.toggle("is-active", b === sg); }); renderStart(); }
  });
  function mergeFilters(saved) { var f = freshFilters(); Object.keys(saved).forEach(function (k) { if (k in f) f[k] = saved[k]; }); return f; }
  function remember() {
    if (!activeParts(state.f).length && !state.q.trim()) return;
    var h = store("lsd-fp-history") || [], snap = JSON.stringify({ f: state.f, q: state.q.trim() });
    h = h.filter(function (x) { return JSON.stringify({ f: x.f, q: x.q || "" }) !== snap; });
    h.unshift({ f: JSON.parse(JSON.stringify(state.f)), q: state.q.trim(), ts: Date.now() }); store("lsd-fp-history", h.slice(0, 8));
  }

  /* ------------------------------------------------------------------ */
  /* Smart search: sentence -> filters (rule based, on the sample data)  */
  /* ------------------------------------------------------------------ */
  var ALIAS = { "uae": "United Arab Emirates", "dubai": "United Arab Emirates", "emirates": "United Arab Emirates", "us": "United States", "usa": "United States", "america": "United States", "uk": "United Kingdom", "britain": "United Kingdom", "england": "United Kingdom" };
  function smart(text) {
    var f = freshFilters(), l = " " + lc(text).replace(/[^a-z0-9&+ -]/g, " ") + " ", hit = false;
    function has(w) { return l.indexOf(" " + w + " ") >= 0 || l.indexOf(" " + w + "s ") >= 0; }
    COUNTRIES.forEach(function (c) { if (l.indexOf(" " + lc(c) + " ") >= 0) { f.country.push(c); hit = true; } });
    Object.keys(ALIAS).forEach(function (a) { if (has(a) && f.country.indexOf(ALIAS[a]) < 0) { f.country.push(ALIAS[a]); hit = true; } });
    var ROLEWORDS = TITLE_SUGGEST.concat(["owner", "co-founder", "head of growth", "vp of sales", "sales director", "account executive", "it manager", "finance director", "hr manager", "supply chain director", "chief marketing officer"]);
    var multi = ["marketing director", "sales manager", "operations manager"];
    ROLEWORDS.forEach(function (t) { if (has(t)) { if (f.title.inc.indexOf(t) < 0) { f.title.inc.push(t); hit = true; } } });
    if (!f.title.inc.length) {
      ["director", "manager", "vp", "head", "chief", "senior"].forEach(function (t) { if (has(t)) { f.title.inc.push(t); hit = true; } });
      distinct("dept").forEach(function (d) { if (l.indexOf(" " + lc(d[0]) + " ") >= 0) { f.dept.push(d[0]); hit = true; } });
    }
    f.title.inc.forEach(function (t) { l = l.split(" " + t + "s ").join(" ").split(" " + t + " ").join(" "); });
    INDUSTRIES.forEach(function (ind) {
      var words = ind.n.toLowerCase().split(/[ &]+/).filter(function (w) { return w.length > 3; });
      if (l.indexOf(" " + lc(ind.n) + " ") >= 0 || (ind.s === "Software" && (has("software") || has("saas") || has("it"))) || (ind.s !== "Software" && has(lc(ind.s))) || (ind.s === "Capital" && (has("finance") || has("fintech") || has("banking")))) { if (f.industry.indexOf(ind.n) < 0) { f.industry.push(ind.n); hit = true; } }
    });
    if (has("verified")) { f.emailStatus.push("Verified"); hit = true; }
    var emp = l.match(/(\d+)\s*(?:-|to)\s*(\d+)\s*employees/);
    if (emp) { BUCKETS.forEach(function (b) { if (b[1] <= +emp[2] && b[2] >= +emp[1]) f.empBucket.push(b[0]); }); hit = true; }
    return { f: f, hit: hit };
  }
  function runSmart(text) {
    text = text.trim(); if (!text) return;
    var r = smart(text);
    state.f = r.f; state.q = r.hit ? "" : text; state.page = 1; state.scope = "total"; state.showAll = false;
    $("#people-search").value = state.q; $("#gsearch").value = "";
    if (state.f.title.inc.length) state.open.titles = true;
    remember(); renderFacets(); update();
    toast(r.hit ? "Smart search turned your sentence into " + activeParts(state.f).length + " filters" : "No filters recognised, searching all fields for \"" + text + "\"");
  }
  $("#aibox").addEventListener("submit", function (e) { e.preventDefault(); runSmart($("#ai-input").value); });
  $("#btn-smart").addEventListener("click", function () { state.f = freshFilters(); state.q = ""; state.showAll = false; $("#people-search").value = ""; renderFacets(); update(); $("#ai-input").focus(); });
  $("#people-search").addEventListener("input", function (e) { state.q = e.target.value; state.page = 1; update(); });
  $("#people-search").addEventListener("change", remember);
  $("#browse-all").addEventListener("click", function () { state.showAll = true; update(); });

  /* ------------------------------------------------------------------ */
  /* Chrome: clear, collapse, drawer, flyout, theme, save search, toast  */
  /* ------------------------------------------------------------------ */
  $("#clear-all").addEventListener("click", function () { state.f = freshFilters(); state.q = ""; state.showAll = false; state.scope = "total"; state.page = 1; state.selected = {}; $("#people-search").value = ""; renderFacets(); update(); });
  $("#view-all-fields").addEventListener("click", function () {
    var all = FACETS.every(function (fc) { return state.open[fc.id]; });
    FACETS.forEach(function (fc) { state.open[fc.id] = !all; }); renderFacets();
    this.textContent = all ? "Expand all 27 fields" : "Collapse all";
  });

  var filtersEl = $("#filters"), scrim = $("#scrim"), mobile = window.matchMedia("(max-width: 900px)");
  function closeDrawer() { filtersEl.classList.remove("is-open"); scrim.hidden = true; }
  $("#toggle-filters").addEventListener("click", function () {
    var c = filtersEl.classList.toggle("is-collapsed"); this.setAttribute("aria-expanded", !c); $("#toggle-filters-label").textContent = c ? "Show filters" : "Hide filters";
  });
  $("#open-filters-top").addEventListener("click", function () { filtersEl.classList.add("is-open"); scrim.hidden = false; });
  $("#open-filters-bar").addEventListener("click", function () { filtersEl.classList.add("is-open"); scrim.hidden = false; });
  scrim.addEventListener("click", closeDrawer);
  $("#close-drawer").addEventListener("click", closeDrawer);
  mobile.addEventListener && mobile.addEventListener("change", closeDrawer);

  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { colMenu.hidden = true; closeDrawer(); } });

  $("#btn-save-search").addEventListener("click", function () {
    if (!activeParts(state.f).length && !state.q.trim()) { toast("Add a filter or search first"); return; }
    remember(); toast("Search saved under Recently searched");
  });

  var toastEl = $("#toast"), toastT;
  function toast(msg) { toastEl.textContent = msg; toastEl.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { toastEl.hidden = true; }, 2600); }

  renderFacets(); update();

  /* deep links: ?q=smart search sentence, ?company=Company Name, ?recent=history index */
  var qs = new URLSearchParams(location.search);
  if (qs.get("recent") !== null) { var it = (store("lsd-fp-history") || [])[+qs.get("recent")]; if (it) { state.f = mergeFilters(it.f); state.q = it.q || ""; $("#people-search").value = state.q; renderFacets(); update(); } }
  else if (qs.get("company")) { state.f.company = qs.get("company"); state.open.company = true; renderFacets(); update(); }
  else if (qs.get("q")) { $("#ai-input").value = qs.get("q"); runSmart(qs.get("q")); }
})();
