/* LeadScout Data: Find companies (demo on fictional sample records; filters map to the 13 company data fields) */
(function () {
  "use strict";
  var L = window.LSD, DATA = L.COMPANIES, BUCKETS = L.BUCKETS;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function lc(s) { return String(s == null ? "" : s).toLowerCase(); }
  var store = L.store;

  var FACETS = [
    { id: "name", label: "Company Name", parts: [{ k: "name", t: "text", l: "Company Name" }] },
    { id: "industry", label: "Industry", parts: [{ k: "industry", t: "multi", l: "Industry" }] },
    { id: "keywords", label: "Keywords", parts: [{ k: "keywords", t: "text", l: "Keywords" }] },
    { id: "emp", label: "# Employees", parts: [{ k: "empBucket", t: "multi", l: "# Employees", order: BUCKETS.map(function (b) { return b[0]; }) }] },
    { id: "web", label: "Website", parts: [{ k: "website", t: "texthas", l: "Website" }] },
    { id: "coli", label: "Company LinkedIn URL", parts: [{ k: "coLi", t: "texthas", l: "Company LinkedIn URL" }] },
    { id: "fb", label: "Facebook URL", parts: [{ k: "fb", t: "texthas", l: "Facebook URL" }] },
    { id: "tw", label: "Twitter URL", parts: [{ k: "tw", t: "texthas", l: "Twitter URL" }] },
    { id: "loc", label: "Company Location", parts: [{ k: "coCountry", t: "multi", l: "Company Country" }, { k: "coState", t: "multi", l: "Company State" }, { k: "coCity", t: "multi", l: "Company City" }, { k: "coAddress", t: "texthas", l: "Company Address" }] },
    { id: "phone", label: "Company Phone", parts: [{ k: "coPhone", t: "texthas", l: "Company Phone" }] }
  ];
  var COLS = [["name", "Company Name"], ["industry", "Industry"], ["keywords", "Keywords"], ["employees", "# Employees"], ["website", "Website"], ["coLi", "Company LinkedIn URL"], ["fb", "Facebook URL"], ["tw", "Twitter URL"], ["coAddress", "Company Address"], ["coCity", "Company City"], ["coState", "Company State"], ["coCountry", "Company Country"], ["coPhone", "Company Phone"], ["contacts", "People in sample"]];
  var DEFAULT_COLS = ["name", "industry", "employees", "website", "coCountry", "coPhone", "contacts"];

  function fresh() { var f = {}; FACETS.forEach(function (fc) { fc.parts.forEach(function (p) { f[p.k] = p.t === "multi" ? [] : p.t === "text" ? "" : { t: "", yes: false, no: false }; }); }); return f; }
  var state = { f: fresh(), q: "", scope: "total", page: 1, showAll: false, cols: store("lsd-fc-cols") || DEFAULT_COLS.slice(), open: { industry: true }, selected: {} };
  var vault = L.makeVault("companies"), saved = vault.saved, PAGE = 25;
  var LOCKED = { coLi: 1, fb: 1, tw: 1, coPhone: 1 };

  function parts(f) {
    var out = [];
    FACETS.forEach(function (fc) { fc.parts.forEach(function (p) {
      var v = f[p.k], txt = "";
      if (p.t === "multi" && v.length) txt = v.join(", ");
      else if (p.t === "text" && v) txt = '"' + v + '"';
      else if (p.t === "texthas") { var b = []; if (v.t) b.push('contains "' + v.t + '"'); if (v.yes) b.push("has value"); if (v.no) b.push("no value"); txt = b.join(", "); }
      if (txt) out.push({ facet: fc.id, key: p.k, label: p.l, text: txt });
    }); });
    return out;
  }
  function matches(r) {
    var f = state.f;
    for (var i = 0; i < FACETS.length; i++) for (var j = 0; j < FACETS[i].parts.length; j++) {
      var p = FACETS[i].parts[j], v = f[p.k], val = r[p.k];
      if (p.t === "multi") { if (v.length && v.indexOf(String(val)) < 0) return false; }
      else if (p.t === "text") { if (v && lc(val).indexOf(lc(v)) < 0) return false; }
      else { if (v.t && LOCKED[p.k] && !vault.spent[r.id]) return false; if (v.t && lc(val).indexOf(lc(v.t)) < 0) return false; if (v.yes && !v.no && !val) return false; if (v.no && !v.yes && val) return false; }
    }
    var q = state.q.trim(); if (q) { var hay = COLS.map(function (c) { return LOCKED[c[0]] && !vault.spent[r.id] ? "" : r[c[0]]; }).join(" ").toLowerCase(); var w = lc(q).split(/\s+/); for (var k = 0; k < w.length; k++) if (hay.indexOf(w[k]) < 0) return false; }
    return true;
  }
  function distinct(key, order) {
    var m = {}; DATA.forEach(function (r) { var v = String(r[key]); if (v) m[v] = (m[v] || 0) + 1; });
    var a = Object.keys(m).map(function (k) { return [k, m[k]]; });
    if (order) a.sort(function (x, y) { return order.indexOf(x[0]) - order.indexOf(y[0]); }); else a.sort(function (x, y) { return y[1] - x[1] || (x[0] < y[0] ? -1 : 1); });
    return a;
  }
  var facetsEl = $("#facets");
  function partHTML(p) {
    var v = state.f[p.k], h = "";
    h += '<p class="subhead">' + esc(p.l) + "</p>";
    if (p.t === "multi") {
      var o = distinct(p.k, p.order);
      if (o.length > 5) h += '<input class="field" data-optsearch="' + p.k + '" type="search" placeholder="Search ' + esc(p.l.toLowerCase()) + '" aria-label="Search ' + esc(p.l) + '">';
      h += '<div class="opts" data-opts="' + p.k + '">' + o.map(function (x) { return '<label class="opt" data-label="' + esc(lc(x[0])) + '"><input type="checkbox" data-k="' + p.k + '" value="' + esc(x[0]) + '"' + (v.indexOf(x[0]) >= 0 ? " checked" : "") + "><span>" + esc(x[0]) + "</span><i>" + x[1] + "</i></label>"; }).join("") + "</div>";
    } else if (p.t === "text") {
      h += '<input class="field" data-k="' + p.k + '" data-text type="text" value="' + esc(v) + '" placeholder="Start typing for suggestions" autocomplete="off" aria-label="' + esc(p.l) + '">';
      if (p.k === "keywords") h += '<div class="suggest">' + ["saas", "ecommerce", "fintech", "seo", "freight", "edtech"].map(function (s) { return '<button type="button" data-kwsuggest="' + s + '">' + s + "</button>"; }).join("") + "</div>";
    } else {
      h += '<input class="field" data-k="' + p.k + '" data-texthas type="text" value="' + esc(v.t) + '" placeholder="Start typing for suggestions" autocomplete="off" aria-label="' + esc(p.l) + '">' +
        '<label class="opt"><input type="checkbox" data-k="' + p.k + '" data-has="yes"' + (v.yes ? " checked" : "") + "><span>Has a value</span></label>" +
        '<label class="opt"><input type="checkbox" data-k="' + p.k + '" data-has="no"' + (v.no ? " checked" : "") + "><span>Has no value</span></label>";
    }
    return h;
  }
  function counts() { var m = {}; parts(state.f).forEach(function (a) { m[a.facet] = (m[a.facet] || 0) + 1; }); return m; }
  function renderFacets() {
    var c = counts(), st = facetsEl.scrollTop;
    facetsEl.innerHTML = FACETS.map(function (fc) {
      var open = state.open[fc.id], n = c[fc.id];
      return '<section class="facet' + (open ? " is-open" : "") + '" data-facet="' + fc.id + '"><button class="facet__head" type="button" aria-expanded="' + !!open + '"><svg viewBox="0 0 24 24"><path d="M5 21V4h9v17M14 9h5v12M8 8h3M8 12h3M8 16h3"/></svg><span class="facet__label">' + esc(fc.label) + "</span>" + (n ? '<span class="facet__badge">' + n + "</span>" : "") + '<span class="facet__caret" aria-hidden="true"></span></button><div class="facet__body">' + fc.parts.map(partHTML).join("") + "</div></section>";
    }).join("");
    facetsEl.scrollTop = st;
  }
  function badges() { var c = counts(); $$(".facet", facetsEl).forEach(function (el) { var id = el.getAttribute("data-facet"), head = $(".facet__head", el), b = $(".facet__badge", head); if (c[id]) { if (!b) { b = document.createElement("span"); b.className = "facet__badge"; head.insertBefore(b, $(".facet__caret", head)); } b.textContent = c[id]; } else if (b) b.remove(); }); }
  facetsEl.addEventListener("click", function (e) {
    var h = e.target.closest(".facet__head"); if (h) { var el = h.parentNode, id = el.getAttribute("data-facet"); state.open[id] = !state.open[id]; el.classList.toggle("is-open", !!state.open[id]); h.setAttribute("aria-expanded", !!state.open[id]); return; }
    var k = e.target.closest("[data-kwsuggest]"); if (k) { state.f.keywords = k.getAttribute("data-kwsuggest"); state.page = 1; renderFacets(); update(); }
  });
  facetsEl.addEventListener("change", function (e) {
    var t = e.target; if (t.type !== "checkbox") return; var v = state.f[t.getAttribute("data-k")];
    if (t.hasAttribute("data-has")) v[t.getAttribute("data-has")] = t.checked; else { var i = v.indexOf(t.value); if (t.checked && i < 0) v.push(t.value); if (!t.checked && i >= 0) v.splice(i, 1); }
    state.page = 1; update();
  });
  L.suggest({
    root: facetsEl, rows: DATA, locked: LOCKED, unlocked: function (r) { return !!vault.spent[r.id]; },
    apply: function (mode, k, val, inp) {
      if (mode === "text") { state.f[k] = val; inp.value = val; }
      else if (mode === "texthas") { state.f[k].t = val; inp.value = val; }
      else if (mode === "opt") {
        var cb = $('[data-opts="' + k + '"] input[type=checkbox][value="' + (window.CSS && CSS.escape ? CSS.escape(String(val)) : String(val).replace(/["\\]/g, "\\$&")) + '"]', facetsEl);
        if (cb && !cb.checked) { cb.checked = true; cb.dispatchEvent(new Event("change", { bubbles: true })); }
        inp.value = ""; $$('[data-opts="' + k + '"] .opt', facetsEl).forEach(function (o) { o.hidden = false; }); return;
      }
      state.page = 1; update();
    }
  });
  facetsEl.addEventListener("input", function (e) {
    var t = e.target;
    if (t.hasAttribute("data-optsearch")) { var q = lc(t.value); $$('[data-opts="' + t.getAttribute("data-optsearch") + '"] .opt', facetsEl).forEach(function (o) { o.hidden = q && o.getAttribute("data-label").indexOf(q) < 0; }); }
    else if (t.hasAttribute("data-text")) { state.f[t.getAttribute("data-k")] = t.value; state.page = 1; update(); }
    else if (t.hasAttribute("data-texthas")) { state.f[t.getAttribute("data-k")].t = t.value; state.page = 1; update(); }
  });

  var startEl = $("#start"), resultsEl = $("#results"), rowsEl = $("#rows");
  function hasAny() { return state.showAll || state.q.trim() || parts(state.f).length > 0; }
  function cell(r, k) {
    var v = r[k];
    if (k === "name") return '<div class="person"><i>' + esc(r.name.slice(0, 2).toUpperCase()) + "</i><b>" + esc(r.name) + "</b></div>";
    if (k === "employees") return esc(Number(v).toLocaleString());
    if (k === "contacts") return v ? '<a class="link" href="find-people.html?company=' + encodeURIComponent(r.name) + '">' + v + " people</a>" : '<span class="mono">0</span>';
    if (v === "" || v == null) return '<span class="mono">None</span>';
    if (["coLi", "fb", "tw", "coPhone"].indexOf(k) >= 0 && !vault.spent[r.id]) return '<span class="mono locked" title="Save this company (1 credit) to reveal">&#128274; ' + esc(L.maskVal(k, v)) + "</span>";
    if (["website", "coLi", "fb", "tw", "coPhone"].indexOf(k) >= 0) return '<span class="mono">' + esc(v) + "</span>";
    return esc(v);
  }
  function update() {
    badges();
    var base = DATA.filter(matches), cs = base.filter(function (r) { return saved[r.id]; }).length;
    $("#count-total").textContent = base.length; $("#count-new").textContent = base.filter(function (r) { return !vault.spent[r.id]; }).length; $("#count-saved").textContent = cs;
    $$(".ftab").forEach(function (b) { var on = b.getAttribute("data-scope") === state.scope; b.classList.toggle("is-active", on); b.setAttribute("aria-selected", on); });
    var show = hasAny(); startEl.hidden = show; resultsEl.hidden = !show; if (!show) { renderStart(); return; }
    var list = state.scope === "saved" ? base.filter(function (r) { return saved[r.id]; }) : state.scope === "new" ? base.filter(function (r) { return !vault.spent[r.id]; }) : base;
    var pages = Math.max(1, Math.ceil(list.length / PAGE)); if (state.page > pages) state.page = pages;
    var slice = list.slice((state.page - 1) * PAGE, state.page * PAGE), cols = COLS.filter(function (c) { return state.cols.indexOf(c[0]) >= 0; });
    $("#thead-row").innerHTML = '<th class="col-check"><input type="checkbox" id="check-all" aria-label="Select all on page"></th>' + cols.map(function (c) { return "<th>" + esc(c[1]) + "</th>"; }).join("") + '<th class="col-act">Action</th>';
    rowsEl.innerHTML = slice.map(function (r) { return '<tr><td class="col-check"><input type="checkbox" data-sel="' + r.id + '"' + (state.selected[r.id] ? " checked" : "") + ' aria-label="Select ' + esc(r.name) + '"></td>' + cols.map(function (c) { return "<td>" + cell(r, c[0]) + "</td>"; }).join("") + '<td class="col-act"><button type="button" class="rowbtn' + (saved[r.id] ? " is-saved" : "") + '" data-save="' + r.id + '">' + (saved[r.id] ? "Saved" : vault.spent[r.id] ? "Save" : "Save &middot; 1 credit") + "</button></td></tr>"; }).join("");
    $("#empty").hidden = list.length > 0; $(".tablewrap").hidden = !list.length; $(".pager").hidden = !list.length;
    $("#results-count").textContent = list.length + " of " + DATA.length + " sample companies"; $("#pageinfo").textContent = "Page " + state.page + " of " + pages;
    $("#prev").disabled = state.page <= 1; $("#next").disabled = state.page >= pages;
    var n = Object.keys(state.selected).length; $("#save-selected").disabled = !n; $("#save-selected").textContent = n ? "Save selected (" + n + ")" : "Save selected";
    var chips = parts(state.f).map(function (a) { return '<span class="tag">' + esc(a.label) + ": " + esc(a.text) + '<button type="button" data-clearpart="' + a.key + '" aria-label="Remove ' + esc(a.label) + ' filter">&times;</button></span>'; });
    if (state.q.trim()) chips.unshift('<span class="tag">Search: ' + esc(state.q.trim()) + '<button type="button" data-clearq aria-label="Clear search">&times;</button></span>');
    $("#activechips").innerHTML = chips.join("");
  }
  $("#activechips").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; if (b.hasAttribute("data-clearq")) { state.q = ""; $("#people-search").value = ""; } else { var k = b.getAttribute("data-clearpart"); state.f[k] = fresh()[k]; renderFacets(); } state.page = 1; update(); });
  rowsEl.addEventListener("click", function (e) {
    var b = e.target.closest("[data-save]"); if (!b) return; var id = +b.getAttribute("data-save");
    if (saved[id]) { vault.unsave(id); update(); toast("Removed from saved (re-saving is free)"); return; }
    var r = vault.save([id]); if (!r.ok) { L.noCredits(r.need, r.have); return; }
    update(); toast(r.cost ? "Saved. 1 credit used, company details unlocked" : "Saved (already unlocked, free)");
  });
  rowsEl.addEventListener("change", function (e) { var s = e.target.getAttribute("data-sel"); if (!s) return; if (e.target.checked) state.selected[s] = 1; else delete state.selected[s]; update(); });
  $("#thead-row").addEventListener("change", function (e) { if (e.target.id !== "check-all") return; $$("[data-sel]", rowsEl).forEach(function (c) { if (e.target.checked) state.selected[c.getAttribute("data-sel")] = 1; else delete state.selected[c.getAttribute("data-sel")]; }); update(); });
  $("#save-selected").addEventListener("click", function () {
    var ids = Object.keys(state.selected).map(Number), nn = vault.netNew(ids).length;
    L.confirmSpend("Save selected companies", nn, ids.length - nn, "company", "Save").then(function (go) {
      if (!go) return; var r = vault.save(ids); if (!r.ok) { L.noCredits(r.need, r.have); return; }
      state.selected = {}; update(); toast(ids.length + " saved, " + r.cost + " credit" + (r.cost === 1 ? "" : "s") + " used");
    });
  });
  $("#prev").addEventListener("click", function () { state.page--; update(); });
  $("#next").addEventListener("click", function () { state.page++; update(); });
  $$(".ftab").forEach(function (b) { b.addEventListener("click", function () { state.scope = b.getAttribute("data-scope"); state.page = 1; state.showAll = state.showAll || state.scope !== "total"; update(); }); });

  var colMenu = $("#col-menu");
  colMenu.innerHTML = '<p class="flyout__title">Columns (13 company fields)</p><div class="colmenu__act"><button class="link" id="col-all" type="button">Show all</button><button class="link" id="col-reset" type="button">Reset</button></div><div class="opts">' + COLS.map(function (c) { return '<label class="opt"><input type="checkbox" data-col="' + c[0] + '"><span>' + esc(c[1]) + "</span></label>"; }).join("") + "</div>";
  function sync() { $$("[data-col]", colMenu).forEach(function (c) { c.checked = state.cols.indexOf(c.getAttribute("data-col")) >= 0; }); } sync();
  colMenu.addEventListener("change", function (e) { var k = e.target.getAttribute("data-col"), i = state.cols.indexOf(k); if (e.target.checked && i < 0) state.cols.push(k); if (!e.target.checked && i >= 0) state.cols.splice(i, 1); if (!state.cols.length) { state.cols = ["name"]; sync(); } store("lsd-fc-cols", state.cols); update(); });
  $("#col-btn").addEventListener("click", function (e) { e.stopPropagation(); colMenu.hidden = !colMenu.hidden; });
  document.addEventListener("click", function (e) { if (!colMenu.contains(e.target)) colMenu.hidden = true; });
  $("#col-all").addEventListener("click", function () { state.cols = COLS.map(function (c) { return c[0]; }); store("lsd-fc-cols", state.cols); sync(); update(); });
  $("#col-reset").addEventListener("click", function () { state.cols = DEFAULT_COLS.slice(); store("lsd-fc-cols", state.cols); sync(); update(); });
  $("#export-csv").addEventListener("click", function () {
    var base = DATA.filter(matches), list = state.scope === "saved" ? base.filter(function (r) { return saved[r.id]; }) : state.scope === "new" ? base.filter(function (r) { return !vault.spent[r.id]; }) : base;
    var ids = list.map(function (r) { return r.id; }), nn = vault.netNew(ids).length; if (!list.length) { toast("Nothing to export"); return; }
    L.confirmSpend("Export companies", nn, ids.length - nn, "company", "Export").then(function (go) {
      if (!go) return; var r = vault.save(ids); if (!r.ok) { L.noCredits(r.need, r.have); return; }
      L.download("leadscout-companies.csv", L.toCSV(COLS, list)); update(); toast("Exported " + list.length + " companies. " + r.cost + " credit" + (r.cost === 1 ? "" : "s") + " used, all now saved");
    });
  });

  function renderStart() {
    var QUICK = { coCountry: ["United States", "Canada", "United Kingdom", "United Arab Emirates", "Pakistan"], industry: ["Information Technology & Services", "Marketing & Advertising", "Retail", "Financial Services"], empBucket: ["1-10", "11-50", "51-200", "201-500"] };
    var map = { countries: "coCountry", industries: "industry", size: "empBucket" };
    $$("[data-quick]").forEach(function (box) { var k = map[box.getAttribute("data-quick")]; box.innerHTML = QUICK[k].map(function (v) { return '<button type="button" class="chip' + (state.f[k].indexOf(v) >= 0 ? " is-on" : "") + '" data-qk="' + k + '" data-qv="' + esc(v) + '">' + esc(v) + "</button>"; }).join(""); });
  }
  document.addEventListener("click", function (e) { var q = e.target.closest("[data-qk]"); if (!q) return; var a = state.f[q.getAttribute("data-qk")], v = q.getAttribute("data-qv"), i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); state.page = 1; renderFacets(); update(); });
  $("#people-search").addEventListener("input", function (e) { state.q = e.target.value; state.page = 1; update(); });
  $("#browse-all").addEventListener("click", function () { state.showAll = true; update(); });
  $("#clear-all").addEventListener("click", function () { state.f = fresh(); state.q = ""; state.showAll = false; state.scope = "total"; state.page = 1; state.selected = {}; $("#people-search").value = ""; renderFacets(); update(); });
  $("#view-all-fields").addEventListener("click", function () { var all = FACETS.every(function (fc) { return state.open[fc.id]; }); FACETS.forEach(function (fc) { state.open[fc.id] = !all; }); renderFacets(); this.textContent = all ? "Expand all 13 fields" : "Collapse all"; });
  var filtersEl = $("#filters"), scrim = $("#scrim");
  function closeDrawer() { filtersEl.classList.remove("is-open"); scrim.hidden = true; }
  $("#toggle-filters").addEventListener("click", function () { var c = filtersEl.classList.toggle("is-collapsed"); this.setAttribute("aria-expanded", !c); $("#toggle-filters-label").textContent = c ? "Show filters" : "Hide filters"; });
  $("#open-filters-bar").addEventListener("click", function () { filtersEl.classList.add("is-open"); scrim.hidden = false; });
  scrim.addEventListener("click", closeDrawer); $("#close-drawer").addEventListener("click", closeDrawer);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { colMenu.hidden = true; closeDrawer(); } });
  var toastEl = $("#toast"), tt; function toast(m) { toastEl.textContent = m; toastEl.hidden = false; clearTimeout(tt); tt = setTimeout(function () { toastEl.hidden = true; }, 2400); }
  renderFacets(); update();
})();
