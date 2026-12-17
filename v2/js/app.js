/* Customer workspace (prototype). State lives in this browser only; the README lists the server
   endpoints each action maps to. Credits shown here are NOT authoritative and must come from the server. */
(function () {
  "use strict";
  var LS = window.LS, $ = LS.$, $$ = LS.$$, esc = LS.esc, D = LS.data, I = LS.icon;

  var user = LS.store("user");
  if (!user) { location.replace("login.html"); return; }

  /* ---------- state ---------- */
  var S = LS.store("app") || {};
  var planId = user.plan || "free", plan = LS.plans.filter(function (p) { return p.id === planId; })[0] || LS.plans[0];
  S.credits = S.credits != null ? S.credits : (planId === "free" ? 100 : plan.credits - 1840);
  S.unlocked = S.unlocked || {}; S.lists = S.lists || [{ id: "l1", name: "Textile buyers – Faisalabad", ids: ["p3", "p9", "p14", "p21"], created: Date.now() - 6 * 864e5 }, { id: "l2", name: "Dubai SaaS marketing", ids: ["p5", "p40"], created: Date.now() - 2 * 864e5 }];
  S.saved = S.saved || [{ id: "s1", name: "HR managers, Islamabad", q: "hr manager islamabad", alerts: true, newCount: 4 }];
  S.exports = S.exports || [{ id: "e1", name: "Textile buyers – Faisalabad", rows: 4, fmt: "CSV", ts: Date.now() - 5 * 864e5 }];
  S.team = S.team || D.team; S.keys = S.keys || [{ id: "k1", name: "Production", pre: "ls_live_7Hq2", created: Date.now() - 30 * 864e5, last: "2 hours ago" }];
  S.integr = S.integr || { sheets: true }; S.activity = S.activity || [];
  S.check = S.check || {}; S.billing = S.billing || { method: "JazzCash", annual: false };
  S.bounced = S.bounced || {};
  ["p3", "p9", "p14", "p21", "p5", "p40"].forEach(function (id) { S.unlocked[id] = S.unlocked[id] || Date.now() - 5 * 864e5; });
  function save() { LS.store("app", S); paintCredits(); }
  function log(text, icon) { S.activity.unshift({ text: text, icon: icon || "bolt", ts: Date.now() }); S.activity = S.activity.slice(0, 40); }
  function person(id) { return D.people.filter(function (p) { return p.id === id; })[0]; }
  function company(id) { return D.companies.filter(function (c) { return c.id === id; })[0]; }
  function done(key) { if (S.check[key]) return; S.check[key] = true; var item = CHECK.filter(function (c) { return c.key === key; })[0]; if (item && item.reward) { S.credits += item.reward; LS.toast("Checklist step done: +" + item.reward + " bonus credits"); } save(); }

  /* ---------- credits: one place that charges, previews cost and refuses overdraft (error prevention) ---------- */
  function unlock(ids, after) {
    var fresh = ids.filter(function (id) { return !S.unlocked[id]; });
    if (!fresh.length) { LS.toast("Already unlocked. Viewing them again is free."); if (after) after(); return; }
    var cost = fresh.length, free = ids.length - fresh.length;
    if (cost > S.credits) {
      LS.modal({ title: "Not enough credits", desc: "Unlocking " + LS.n(cost) + " contacts needs " + LS.n(cost) + " credits. You have " + LS.n(S.credits) + ".", ok: "Buy credits", onOk: function () { location.hash = "#/billing"; } });
      return;
    }
    LS.modal({
      title: "Unlock " + LS.n(cost) + " contact" + (cost > 1 ? "s" : "") + "?",
      desc: "Uses <b>" + LS.n(cost) + " credit" + (cost > 1 ? "s" : "") + "</b>. You'll have " + LS.n(S.credits - cost) + " left." + (free ? " " + free + " already unlocked, no charge for those." : ""),
      body: '<div class="callout callout--ok">' + I("shield") + "<span>If any email bounces within 30 days, report it and the credit comes back.</span></div>",
      ok: "Unlock for " + cost + " credit" + (cost > 1 ? "s" : ""),
      onOk: function () {
        fresh.forEach(function (id) { S.unlocked[id] = Date.now(); }); S.credits -= cost; log("Unlocked " + cost + " contact" + (cost > 1 ? "s" : ""), "eye"); done("unlock"); save();
        LS.toast("Unlocked " + cost + " contact" + (cost > 1 ? "s" : "") + ". " + LS.n(S.credits) + " credits left", { undo: function () { fresh.forEach(function (id) { delete S.unlocked[id]; }); S.credits += cost; save(); LS.rerender(); } });
        if (after) after();
      }
    });
  }
  function exportRows(name, ids) {
    LS.modal({ title: "Export " + LS.n(ids.length) + " records", desc: "Exports of unlocked contacts are free. Locked contacts are exported without email and phone.",
      body: '<div class="field"><label for="fmt">Format</label><select class="select" id="fmt"><option>CSV</option><option>Excel (.xlsx)</option><option>Google Sheets</option><option>HubSpot</option></select></div>',
      ok: "Export", onOk: function (m) {
        var fmt = m.querySelector("#fmt").value, lk = ids.filter(function (id) { return S.unlocked[id]; }).length;
        if (fmt === "CSV") download(name, ids);
        S.exports.unshift({ id: "e" + Date.now(), name: name, rows: ids.length, fmt: fmt.split(" ")[0], ts: Date.now() }); log("Exported " + ids.length + " records to " + fmt, "download"); done("export"); save();
        LS.toast(fmt === "CSV" ? "Downloaded " + ids.length + " rows (" + lk + " with contact details)" : "Sent " + ids.length + " rows to " + fmt);
      } });
  }
  function download(name, ids) {
    var cols = ["Name", "Title", "Company", "Domain", "Industry", "City", "Country", "Email", "Phone", "Email status", "Last verified (days)", "Source"];
    var q = function (v) { v = String(v == null ? "" : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }; /* CSV-injection safe */
    var lines = [cols.map(q).join(",")].concat(ids.map(person).filter(Boolean).map(function (p) { var u = S.unlocked[p.id]; return [p.name, p.title, p.company, p.domain, p.industry, p.city, p.country, u ? p.email : "", u && p.hasPhone ? p.phone : "", p.emailStatus, p.verifiedDays, p.source].map(q).join(","); }));
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv" })); a.download = name.replace(/[^\w -]/g, "").trim().replace(/\s+/g, "-").toLowerCase() + ".csv"; document.body.appendChild(a); a.click(); a.remove();
  }
  function addToList(ids) {
    LS.modal({ title: "Save " + ids.length + " to a list", body: '<div class="field"><label for="lst">List</label><select class="select" id="lst">' + S.lists.map(function (l) { return '<option value="' + l.id + '">' + esc(l.name) + " (" + l.ids.length + ")</option>"; }).join("") + '<option value="new">+ New list…</option></select></div><div class="field" id="nl" hidden><label for="nln">New list name</label><input class="input" id="nln" maxlength="80"></div><p class="hint" style="margin-top:8px">Saving doesn\'t use credits.</p>',
      ok: "Save", onOpen: function (m) { var s = m.querySelector("#lst"); s.addEventListener("change", function () { m.querySelector("#nl").hidden = s.value !== "new"; if (s.value === "new") m.querySelector("#nln").focus(); }); },
      onOk: function (m) {
        var v = m.querySelector("#lst").value, l;
        if (v === "new") { var nm = m.querySelector("#nln").value.trim(); if (!nm) { m.querySelector("#nln").setAttribute("aria-invalid", "true"); m.querySelector("#nln").focus(); return false; } l = { id: "l" + Date.now(), name: nm.slice(0, 80), ids: [], created: Date.now() }; S.lists.unshift(l); }
        else l = S.lists.filter(function (x) { return x.id === v; })[0];
        var before = l.ids.length; ids.forEach(function (id) { if (l.ids.indexOf(id) < 0) l.ids.push(id); }); done("list"); log("Saved " + (l.ids.length - before) + " to " + l.name, "bookmark"); save();
        LS.toast("Saved " + (l.ids.length - before) + " to “" + l.name + "”");
      } });
  }

  /* ---------- person drawer: full profile, transparency, bounce report ---------- */
  function openPerson(id) {
    var p = person(id), u = S.unlocked[id], co = company(p.companyId);
    var row = function (k, v) { return '<div class="row row--between" style="padding:9px 0;border-bottom:1px solid var(--line)"><span class="muted">' + k + '</span><span style="text-align:right">' + v + "</span></div>"; };
    LS.drawer({ label: p.name,
      head: '<div class="row">' + LS.av(p.name, false, true) + '<div><h2 style="font-size:17px">' + esc(p.name) + '</h2><p class="muted">' + esc(p.title) + " · " + esc(p.company) + "</p></div></div>",
      body: (p.changedJob ? '<div class="callout callout--info" style="margin-bottom:14px">' + I("bolt") + "<span>Recently changed jobs. Good moment to reach out.</span></div>" : "") +
        '<h3 style="font-size:13px;margin-bottom:4px">Contact</h3>' +
        row("Email", u ? '<span class="mono">' + esc(p.email) + "</span> " + LS.statusBadge(p.emailStatus) : '<span class="masked">' + esc(p.email.slice(0, 2)) + "•••••@" + esc(p.domain) + "</span>") +
        row("Phone", p.hasPhone ? (u ? '<span class="mono">' + esc(p.phone) + "</span>" : '<span class="masked">' + esc(p.phone.slice(0, 6)) + " ••• ••••</span>") + (p.hasWhatsApp ? ' <span class="badge badge--ok">WhatsApp</span>' : "") : '<span class="muted">Not available</span>') +
        row("LinkedIn", u ? '<span class="mono">' + esc(p.linkedin) + "</span>" : '<span class="masked">linkedin.com/in/•••••</span>') +
        '<h3 style="font-size:13px;margin:18px 0 4px">Data quality</h3>' +
        row("Last verified", LS.ago(p.verifiedDays)) + row("Confidence", '<span class="row"><span class="progress progress--ok" style="width:80px"><i style="width:' + p.confidence + '%"></i></span><b class="mono">' + p.confidence + "</b></span>") + row("Source", esc(p.source)) +
        '<h3 style="font-size:13px;margin:18px 0 4px">Company</h3>' + row("Industry", esc(co.industry)) + row("Size", esc(co.size) + " employees") + row("Location", esc(co.city + ", " + co.country)) + row("Website", '<span class="mono">' + esc(co.domain) + "</span>") + row("Signals", (co.hiring ? '<span class="badge badge--info">Hiring</span> ' : "") + (co.funding ? '<span class="badge badge--brand">' + esc(co.funding) + "</span>" : "") || "–") +
        (u ? '<p style="margin-top:16px"><button class="link-btn" type="button" id="bounce">Email bounced? Report it and get the credit back</button></p>' : ""),
      foot: u ? '<button class="btn btn--primary grow" type="button" id="d-list">' + I("bookmark") + 'Save to list</button><button class="btn btn--secondary" type="button" id="d-copy">' + I("copy") + "Copy email</button>"
        : '<button class="btn btn--primary grow" type="button" id="d-unlock">' + I("eye") + 'Unlock for 1 credit</button><button class="btn btn--secondary" type="button" id="d-list">Save</button>',
      onOpen: function (d, close) {
        var b = d.querySelector("#d-unlock"); if (b) b.addEventListener("click", function () { close(); unlock([id], function () { openPerson(id); LS.rerender(); }); });
        d.querySelector("#d-list").addEventListener("click", function () { close(); addToList([id]); });
        var c = d.querySelector("#d-copy"); if (c) c.addEventListener("click", function () { if (navigator.clipboard) navigator.clipboard.writeText(p.email); LS.toast("Email copied"); });
        var bo = d.querySelector("#bounce"); if (bo) bo.addEventListener("click", function () {
          if (S.bounced[id]) return LS.toast("Already reported. The credit was returned.");
          LS.confirm("Report a bounced email?", "We'll re-verify " + esc(p.email) + " and return 1 credit to your balance now.", "Report and refund", function () { S.bounced[id] = Date.now(); S.credits += 1; log("Bounce reported for " + p.name + ": +1 credit", "refresh"); save(); LS.toast("Thanks. 1 credit returned"); close(); });
        });
      } });
  }

  /* =====================================================================
     VIEWS
     ===================================================================== */
  var CHECK = [
    { key: "search", text: "Run your first search", go: "#/search", reward: 0 },
    { key: "unlock", text: "Unlock a contact", go: "#/search", reward: 0 },
    { key: "list", text: "Save contacts to a list", go: "#/search", reward: 10 },
    { key: "export", text: "Export a list", go: "#/lists", reward: 10 },
    { key: "invite", text: "Invite a teammate", go: "#/team", reward: 25 },
    { key: "integrate", text: "Connect your CRM or Google Sheets", go: "#/integrations", reward: 25 }
  ];
  var views = {};

  views.home = function (el) {
    var first = user.name.split(" ")[0], n = CHECK.filter(function (c) { return S.check[c.key]; }).length, unl = Object.keys(S.unlocked).length, h = new Date().getHours();
    var spark = [12, 18, 9, 22, 30, 26, 41, 38, 35, 52, 47, 60];
    el.innerHTML = LS.head((h < 12 ? "Good morning, " : h < 18 ? "Good afternoon, " : "Good evening, ") + first, "Here's what's happening in " + esc(user.company) + ".", '<a class="btn btn--secondary" href="#/enrich">' + I("upload") + 'Enrich a file</a><a class="btn btn--primary" href="#/search">' + I("search") + "New search</a>") +
      '<form class="card" id="qs" role="search" style="padding:14px;display:flex;gap:10px;flex-wrap:wrap"><div class="input-wrap grow" style="min-width:220px">' + I("sparkle") + '<input class="input" style="height:44px;font-size:15px" id="qsq" placeholder="Describe who you want to reach, e.g. CFOs at pharma companies in Karachi" aria-label="Describe who you want to reach" data-primary-search></div><button class="btn btn--primary btn--lg" type="submit">Find people</button></form>' +
      '<div class="kpis">' + LS.kpi("Credits left", LS.n(S.credits), '<a href="#/billing">Top up</a>', "coins") + LS.kpi("Contacts unlocked", LS.n(unl), LS.spark(spark), "eye") + LS.kpi("Saved lists", S.lists.length, LS.n(S.lists.reduce(function (a, l) { return a + l.ids.length; }, 0)) + " contacts", "list") + LS.kpi("Email deliverability", "96.8%", '<span class="muted">from bounce reports</span>', "shield") + "</div>" +
      '<div class="grid-main">' +
      '<div class="stack">' +
      (n < CHECK.length ? '<section class="card"><div class="card__hd"><h2 class="grow">Get set up</h2><span class="muted num">' + n + "/" + CHECK.length + '</span></div><div style="padding:14px 18px 4px"><div class="progress progress--ok"><i style="width:' + Math.round(n / CHECK.length * 100) + '%"></i></div><p class="hint" style="margin-top:8px">Finish these to earn up to 70 bonus credits.</p></div><ul class="checklist">' + CHECK.map(function (c) { var d = S.check[c.key]; return '<li class="' + (d ? "is-done" : "") + '"><span class="tick">' + I("check", "ico--sm") + '</span><a class="t" href="' + c.go + '">' + esc(c.text) + "</a>" + (c.reward ? '<span class="reward">+' + c.reward + " credits</span>" : "") + "</li>"; }).join("") + "</ul></section>" : "") +
      '<section class="card"><div class="card__hd"><h2 class="grow">Saved searches</h2><a class="btn btn--ghost btn--sm" href="#/search">New</a></div>' + (S.saved.length ? '<ul class="list">' + S.saved.map(function (s) { return '<li>' + I("bookmark") + '<a class="grow" href="#/search?q=' + encodeURIComponent(s.q) + '"><b>' + esc(s.name) + "</b></a>" + (s.newCount ? '<span class="badge badge--brand">' + s.newCount + " new</span>" : "") + (s.alerts ? '<span class="tip" data-tip="Weekly alert on">' + I("bell", "ico--sm") + "</span>" : "") + "</li>"; }).join("") + "</ul>" : LS.empty("bookmark", "No saved searches", "Save a search to get alerts when new matching contacts appear.")) + "</section>" +
      "</div>" +
      '<div class="stack">' +
      (planId === "free" ? '<section class="card" style="background:var(--ink);border:0;color:#c4d2e3"><div class="card__bd stack"><span class="badge badge--brand" style="justify-self:start">Save 20% yearly</span><h2 style="color:#fff;font-size:18px">Get 40,000 credits a month on Growth</h2><p>3 seats, CRM sync and WhatsApp-ready numbers. Rs 0.37 per contact.</p><a class="btn btn--primary" href="#/billing">See plans</a></div></section>' : "") +
      '<section class="card"><div class="card__hd"><h2 class="grow">Job changes</h2><span class="badge badge--info">3</span></div><ul class="list">' + D.people.filter(function (p) { return p.changedJob; }).slice(0, 3).map(function (p) { return '<li>' + LS.av(p.name) + '<div class="grow"><b>' + esc(p.name) + '</b><div class="muted" style="font-size:12.5px">Now ' + esc(p.title) + " at " + esc(p.company) + '</div></div><button class="btn btn--ghost btn--sm" type="button" data-open="' + p.id + '">View</button></li>'; }).join("") + "</ul></section>" +
      '<section class="card"><div class="card__hd"><h2 class="grow">Recent activity</h2></div>' + (S.activity.length ? '<ul class="timeline" style="padding-top:14px">' + S.activity.slice(0, 6).map(function (a) { return "<li>" + esc(a.text) + "<small>" + new Date(a.ts).toLocaleString() + "</small></li>"; }).join("") + "</ul>" : LS.empty("activity", "No activity yet", "Your unlocks, lists and exports will show up here.")) + "</section>" +
      "</div></div>";
    $("#qs", el).addEventListener("submit", function (e) { e.preventDefault(); location.hash = "#/search?q=" + encodeURIComponent($("#qsq").value.trim()); });
    el.addEventListener("click", function (e) { var b = e.target.closest("[data-open]"); if (b) openPerson(b.dataset.open); });
    if (user.sample && !S.sampleNote) { S.sampleNote = true; save(); LS.toast("Your free 25-contact sample is being prepared. We'll email it within 1–2 business days."); }
  };

  /* ---------- people search ---------- */
  var F = null;
  function blankFilters() { return { q: "", titles: [], seniority: [], dept: [], places: [], industries: [], sizes: [], hasEmail: false, hasPhone: false, whatsapp: false, verified: 90, hiring: false, funded: false, changed: false, hideUnlocked: false }; }
  function parseQuery(q, f) {
    var t = " " + q.toLowerCase() + " ";
    D.places.forEach(function (p) { if (t.indexOf(" " + p[0].toLowerCase()) > -1 && f.places.indexOf(p[0]) < 0) f.places.push(p[0]); });
    var IND = { software: "Software & SaaS", saas: "Software & SaaS", tech: "Software & SaaS", textile: "Textiles & Apparel", apparel: "Textiles & Apparel", garment: "Textiles & Apparel", "real estate": "Real Estate", property: "Real Estate", developer: "Real Estate", logistic: "Logistics", freight: "Logistics", health: "Healthcare", hospital: "Healthcare", education: "Education", school: "Education", fintech: "Fintech", "e-commerce": "E-commerce", ecommerce: "E-commerce", manufactur: "Manufacturing", agenc: "Marketing Agency", pharma: "Pharmaceuticals", construction: "Construction", hotel: "Hospitality", hospitality: "Hospitality", telecom: "Telecom", food: "Food & Beverage" };
    Object.keys(IND).forEach(function (k) { if (new RegExp("\\b" + k).test(t) && f.industries.indexOf(IND[k]) < 0) f.industries.push(IND[k]); });
    var map = { ceo: "C-suite", cfo: "C-suite", cto: "C-suite", chief: "C-suite", founder: "Owner", owner: "Owner", vp: "VP", director: "Director", head: "Head", manager: "Manager" };
    Object.keys(map).forEach(function (k) { if (new RegExp("\\b" + k + "s?\\b").test(t) && f.seniority.indexOf(map[k]) < 0) f.seniority.push(map[k]); });
    var dm = { marketing: "Marketing", sales: "Sales", hr: "Human Resources", "human resources": "Human Resources", finance: "Finance", engineering: "Engineering", procurement: "Operations", operations: "Operations" };
    Object.keys(dm).forEach(function (k) { if (new RegExp("\\b" + k + "\\b").test(t) && f.dept.indexOf(dm[k]) < 0) f.dept.push(dm[k]); });
    return f;
  }
  function match(p, f) {
    var co = company(p.companyId);
    if (f.titles.length && !f.titles.some(function (t) { return p.title.toLowerCase().indexOf(t.toLowerCase()) > -1; })) return false;
    if (f.seniority.length && f.seniority.indexOf(p.seniority) < 0) return false;
    if (f.dept.length && f.dept.indexOf(p.dept) < 0) return false;
    if (f.places.length && f.places.indexOf(p.city) < 0 && f.places.indexOf(p.country) < 0) return false;
    if (f.industries.length && f.industries.indexOf(p.industry) < 0) return false;
    if (f.sizes.length && f.sizes.indexOf(p.size) < 0) return false;
    if (f.hasEmail && p.emailStatus !== "verified") return false;
    if (f.hasPhone && !p.hasPhone) return false;
    if (f.whatsapp && !p.hasWhatsApp) return false;
    if (p.verifiedDays > f.verified) return false;
    if (f.hiring && !co.hiring) return false;
    if (f.funded && !co.funding) return false;
    if (f.changed && !p.changedJob) return false;
    if (f.hideUnlocked && S.unlocked[p.id]) return false;
    return true;
  }
  function facetCount(key, val) { return D.people.filter(function (p) { return key === "places" ? p.city === val || p.country === val : p[key] === val; }).length; }

  views.search = function (el, ctx) {
    var incoming = ctx.q.get("q");
    if (!F || incoming != null) { F = blankFilters(); if (incoming) { F.q = incoming; parseQuery(incoming, F); done("search"); } }
    var GROUPS = [
      { key: "titles", label: "Job title", icon: "user", type: "suggest", src: D.titles, ph: "e.g. Marketing Manager" },
      { key: "seniority", label: "Seniority", icon: "layers", type: "checks", src: D.seniorities, fk: "seniority" },
      { key: "dept", label: "Department", icon: "users", type: "checks", src: D.depts, fk: "dept" },
      { key: "places", label: "Location", icon: "globe", type: "suggest", src: function () { var s = {}; D.places.forEach(function (p) { s[p[0]] = 1; s[p[1]] = 1; }); return Object.keys(s).map(function (k) { return { label: k, count: facetCount("places", k) }; }); }, ph: "City or country" },
      { key: "industries", label: "Industry", icon: "building", type: "suggest", src: function () { return D.industries.map(function (i) { return { label: i, count: facetCount("industry", i) }; }); }, ph: "e.g. Textiles" },
      { key: "sizes", label: "Company size", icon: "chart", type: "checks", src: D.sizes, fk: "size" },
      { key: "contact", label: "Contact data", icon: "mail", type: "flags", flags: [["hasEmail", "Verified email"], ["hasPhone", "Has phone"], ["whatsapp", "On WhatsApp"], ["hideUnlocked", "Hide already unlocked"]] },
      { key: "fresh", label: "Freshness", icon: "clock", type: "range" },
      { key: "signals", label: "Buying signals", icon: "bolt", type: "flags", flags: [["hiring", "Company is hiring"], ["funded", "Recently funded"], ["changed", "Changed job recently"]] }
    ];
    var openG = { titles: true, places: true, seniority: true };
    el.innerHTML = LS.head("Find people", "Preview is free. You only spend credits to unlock contact details.", '<button class="btn btn--secondary only-narrow" type="button" id="f-open">' + I("filter") + 'Filters <span class="badge" id="f-n"></span></button><button class="btn btn--secondary" type="button" id="save-s">' + I("bookmark") + "Save search</button>") +
      '<div class="finder"><aside class="card filters" id="filters" aria-label="Filters"><div class="card__hd"><h2 class="grow">Filters</h2><button class="btn btn--ghost btn--sm" type="button" id="f-clear">Clear all</button><button class="btn btn--ghost btn--icon btn--sm only-narrow" type="button" id="f-close" aria-label="Close filters">' + I("x") + '</button></div><div class="filters__bd" id="fbd"></div></aside>' +
      '<section class="card" aria-label="Results"><div style="padding:14px 14px 0"><form id="sq" role="search"><div class="input-wrap">' + I("search") + '<input class="input" id="sqi" placeholder="Search by name, title, company or describe your buyer…" aria-label="Search" data-primary-search><span class="kbd">/</span></div></form><div class="chips" id="chips" style="margin-top:10px"></div></div>' +
      '<div class="results__bar"><b id="count" aria-live="polite"></b><span class="muted" id="cost-hint"></span><span class="grow"></span><select class="select input--sm" id="sort" aria-label="Sort results" style="width:auto"><option value="fit">Best fit</option><option value="fresh">Most recently verified</option><option value="conf">Highest confidence</option><option value="name">Name A–Z</option></select></div>' +
      '<div id="res"></div></section></div><div id="bulk"></div>';
    var fbd = $("#fbd", el), q = $("#sqi", el); q.value = F.q;

    function drawFilters() {
      fbd.innerHTML = GROUPS.map(function (g) {
        var active = g.type === "flags" ? g.flags.filter(function (fl) { return F[fl[0]]; }).length : g.type === "range" ? (F.verified < 90 ? 1 : 0) : F[g.key].length, o = openG[g.key];
        var inner = "";
        if (g.type === "suggest") inner = '<div class="input-wrap"><input class="input input--sm" data-sg="' + g.key + '" placeholder="' + esc(g.ph) + '" aria-label="Add ' + esc(g.label) + '"></div><div class="chips">' + F[g.key].map(function (v) { return '<span class="chip">' + esc(v) + '<button type="button" data-rm="' + g.key + '" data-v="' + esc(v) + '" aria-label="Remove ' + esc(v) + '">' + I("x", "ico--sm") + "</button></span>"; }).join("") + "</div>";
        if (g.type === "checks") inner = g.src.map(function (v) { return '<label class="check"><input type="checkbox" data-ck="' + g.key + '" value="' + esc(v) + '"' + (F[g.key].indexOf(v) > -1 ? " checked" : "") + "> <span class=\"grow\">" + esc(v) + '</span><span class="muted num" style="font-size:12px">' + facetCount(g.fk, v) + "</span></label>"; }).join("");
        if (g.type === "flags") inner = g.flags.map(function (fl) { return '<label class="switch"><input type="checkbox" data-fl="' + fl[0] + '"' + (F[fl[0]] ? " checked" : "") + "><i></i><span>" + esc(fl[1]) + "</span></label>"; }).join("");
        if (g.type === "range") inner = '<label class="label" for="fr">Verified within <b class="mono" id="frv">' + F.verified + '</b> days</label><input type="range" id="fr" min="7" max="90" step="1" value="' + F.verified + '" style="accent-color:var(--brand)">';
        return '<div class="fgroup"><button type="button" data-g="' + g.key + '" aria-expanded="' + !!o + '">' + I(g.icon, "ico--sm") + esc(g.label) + (active ? '<span class="badge badge--brand">' + active + "</span>" : '<span class="grow"></span>') + I("chev", "ico--sm chev") + "</button><div" + (o ? "" : " hidden") + ">" + inner + "</div></div>";
      }).join("");
      $$("[data-sg]", fbd).forEach(function (inp) { var g = GROUPS.filter(function (x) { return x.key === inp.dataset.sg; })[0]; LS.suggest(inp, g.src, function (v) { if (F[g.key].indexOf(v) < 0) F[g.key].push(v); drawFilters(); results(); setTimeout(function () { var n = $('[data-sg="' + g.key + '"]', fbd); if (n) n.focus(); }, 0); }); });
      var fr = $("#fr", fbd); if (fr) fr.addEventListener("input", function () { F.verified = +fr.value; $("#frv", fbd).textContent = fr.value; results(); });
    }
    fbd.addEventListener("click", function (e) {
      var g = e.target.closest("[data-g]"); if (g) { openG[g.dataset.g] = !openG[g.dataset.g]; drawFilters(); return; }
      var r = e.target.closest("[data-rm]"); if (r) { F[r.dataset.rm] = F[r.dataset.rm].filter(function (v) { return v !== r.dataset.v; }); drawFilters(); results(); }
    });
    fbd.addEventListener("change", function (e) {
      var c = e.target.closest("[data-ck]"); if (c) { var k = c.dataset.ck; if (c.checked) F[k].push(c.value); else F[k] = F[k].filter(function (v) { return v !== c.value; }); drawFilters(); results(); return; }
      var f = e.target.closest("[data-fl]"); if (f) { F[f.dataset.fl] = f.checked; drawFilters(); results(); }
    });

    var table, list = [];
    function results() {
      var term = F.q.trim().toLowerCase(), named = term && D.people.some(function (p) { return (p.name + " " + p.company).toLowerCase().indexOf(term) > -1; });
      list = D.people.filter(function (p) { return match(p, F) && (!named || (p.name + " " + p.company + " " + p.title).toLowerCase().indexOf(term) > -1); });
      var s = $("#sort", el).value;
      list.sort(function (a, b) { return s === "fresh" ? a.verifiedDays - b.verifiedDays : s === "conf" ? b.confidence - a.confidence : s === "name" ? a.name.localeCompare(b.name) : (b.confidence - b.verifiedDays / 3) - (a.confidence - a.verifiedDays / 3); });
      var locked = list.filter(function (p) { return !S.unlocked[p.id]; }).length;
      $("#count", el).textContent = LS.n(list.length) + " people";
      $("#cost-hint", el).textContent = "· " + LS.n(list.length - locked) + " already unlocked";
      var chips = [];
      ["titles", "seniority", "dept", "places", "industries", "sizes"].forEach(function (k) { F[k].forEach(function (v) { chips.push('<span class="chip">' + esc(v) + '<button type="button" data-crm="' + k + '" data-v="' + esc(v) + '" aria-label="Remove ' + esc(v) + '">' + I("x", "ico--sm") + "</button></span>"); }); });
      [["hasEmail", "Verified email"], ["hasPhone", "Has phone"], ["whatsapp", "WhatsApp"], ["hiring", "Hiring"], ["funded", "Funded"], ["changed", "Job change"], ["hideUnlocked", "Hide unlocked"]].forEach(function (fl) { if (F[fl[0]]) chips.push('<span class="chip">' + fl[1] + '<button type="button" data-cfl="' + fl[0] + '" aria-label="Remove ' + fl[1] + '">' + I("x", "ico--sm") + "</button></span>"); });
      if (F.verified < 90) chips.push('<span class="chip">Verified ≤ ' + F.verified + ' days<button type="button" data-cfr aria-label="Remove freshness filter">' + I("x", "ico--sm") + "</button></span>");
      $("#chips", el).innerHTML = chips.join("");
      var nf = chips.length; $("#f-n", el).textContent = nf || "";
      if (table) table.draw(); else table = LS.table($("#res", el), {
        rows: function () { return list; }, select: true, onRow: openPerson, per: 25,
        empty: LS.empty("search", "No one matches all these filters", "Remove a filter or widen the freshness window. Or ask us to build this list for you.", '<a class="btn btn--secondary" href="#/requests">Request a custom list</a>'),
        cols: [
          { key: "name", label: "Name", render: function (p) { return '<div class="person">' + LS.av(p.name) + '<div style="min-width:0"><b class="ellipsis">' + esc(p.name) + (p.changedJob ? ' <span class="badge badge--info" style="height:18px">New role</span>' : "") + '</b><span class="ellipsis">' + esc(p.title) + "</span></div></div>"; } },
          { key: "company", label: "Company", cls: "hide-sm", render: function (p) { return "<b style=\"font-weight:550\">" + esc(p.company) + '</b><div class="muted" style="font-size:12.5px">' + esc(p.industry) + "</div>"; } },
          { key: "city", label: "Location", cls: "hide-sm hide-md", render: function (p) { return esc(p.city) + ", " + esc(p.cc); } },
          { key: "email", label: "Contact", sortable: false, render: function (p) { return S.unlocked[p.id] ? '<div class="mono" style="font-size:12.5px">' + esc(p.email) + '</div><div class="row" style="gap:4px;margin-top:2px">' + LS.statusBadge(p.emailStatus) + (p.hasWhatsApp ? '<span class="badge badge--ok">WA</span>' : "") + "</div>" : '<button class="btn btn--secondary btn--sm" type="button" data-unlock="' + p.id + '">' + I("eye", "ico--sm") + "Unlock · 1 credit</button>"; } },
          { key: "verifiedDays", label: "Verified", cls: "hide-sm", render: function (p) { return '<span class="verified" style="color:' + (p.verifiedDays > 60 ? "var(--warn)" : "var(--ok)") + '">' + I("check", "ico--sm") + LS.ago(p.verifiedDays) + "</span>"; } },
          { key: "confidence", label: "Score", cls: "c-num hide-sm hide-md", render: function (p) { return '<span class="tip" data-tip="Confidence from recency, source agreement and checks">' + p.confidence + "</span>"; } }
        ],
        after: function (st) {
          var ids = Object.keys(st.sel), need = ids.filter(function (id) { return !S.unlocked[id]; }).length;
          $("#bulk", el).innerHTML = ids.length ? '<div class="bulkbar" role="region" aria-label="Bulk actions"><b>' + ids.length + ' selected</b><span class="cost">' + (need ? need + " credits to unlock" : "all unlocked") + '</span><button class="btn btn--primary btn--sm" type="button" data-b="unlock"' + (need ? "" : " disabled") + '>Unlock</button><button class="btn btn--ghost btn--sm" type="button" data-b="list">Save to list</button><button class="btn btn--ghost btn--sm" type="button" data-b="export">Export</button><button class="btn btn--ghost btn--icon btn--sm" type="button" data-b="clear" aria-label="Clear selection">' + I("x") + "</button></div>" : "";
        }
      });
    }
    $("#res", el).addEventListener("click", function (e) { var b = e.target.closest("[data-unlock]"); if (b) unlock([b.dataset.unlock], function () { table.draw(); }); });
    $("#bulk", el).addEventListener("click", function (e) {
      var b = e.target.closest("[data-b]"); if (!b) return; var ids = Object.keys(table.state.sel);
      if (b.dataset.b === "unlock") unlock(ids, function () { table.draw(); });
      if (b.dataset.b === "list") addToList(ids);
      if (b.dataset.b === "export") exportRows("Search export", ids);
      if (b.dataset.b === "clear") table.clearSel();
    });
    $("#chips", el).addEventListener("click", function (e) {
      var c = e.target.closest("[data-crm]"); if (c) F[c.dataset.crm] = F[c.dataset.crm].filter(function (v) { return v !== c.dataset.v; });
      var f = e.target.closest("[data-cfl]"); if (f) F[f.dataset.cfl] = false;
      if (e.target.closest("[data-cfr]")) F.verified = 90;
      if (c || f || e.target.closest("[data-cfr]")) { drawFilters(); results(); }
    });
    $("#sq", el).addEventListener("submit", function (e) { e.preventDefault(); F.q = q.value.trim(); if (F.q) parseQuery(F.q, F); done("search"); drawFilters(); results(); });
    q.addEventListener("input", LS.debounce(function () { F.q = q.value.trim(); results(); }, 200));
    $("#sort", el).addEventListener("change", results);
    $("#f-clear", el).addEventListener("click", function () { var old = F; F = blankFilters(); q.value = ""; drawFilters(); results(); LS.toast("Filters cleared", { undo: function () { F = old; q.value = F.q; drawFilters(); results(); } }); });
    var fp = $("#filters", el);
    $("#f-open", el).addEventListener("click", function () { fp.classList.add("is-open"); var f = fp.querySelector("button"); if (f) f.focus(); });
    $("#f-close", el).addEventListener("click", function () { fp.classList.remove("is-open"); });
    $("#save-s", el).addEventListener("click", function () {
      LS.modal({ title: "Save this search", body: '<div class="field"><label for="ssn">Name</label><input class="input" id="ssn" value="' + esc(F.q || "My search") + '" maxlength="80"></div><label class="switch" style="margin-top:14px"><input type="checkbox" id="ssa" checked><i></i><span>Email me weekly when new people match</span></label>', ok: "Save search",
        onOk: function (m) { S.saved.unshift({ id: "s" + Date.now(), name: m.querySelector("#ssn").value.trim() || "My search", q: F.q, alerts: m.querySelector("#ssa").checked, newCount: 0 }); save(); LS.toast("Search saved"); } });
    });
    drawFilters(); results();
  };

  /* ---------- companies ---------- */
  views.companies = function (el) {
    var f = { q: "", ind: "", size: "", hiring: false };
    el.innerHTML = LS.head("Find companies", "Browse accounts, then see the decision makers inside each one.") +
      '<section class="card"><div class="row row--wrap" style="padding:14px;gap:10px"><div class="input-wrap grow" style="min-width:200px">' + I("search") + '<input class="input" id="cq" placeholder="Company name or domain" aria-label="Search companies" data-primary-search></div><select class="select" id="ci" style="width:auto" aria-label="Industry"><option value="">All industries</option>' + D.industries.map(function (i) { return "<option>" + esc(i) + "</option>"; }).join("") + '</select><select class="select" id="cs" style="width:auto" aria-label="Company size"><option value="">Any size</option>' + D.sizes.map(function (s) { return "<option>" + esc(s) + "</option>"; }).join("") + '</select><label class="switch"><input type="checkbox" id="ch"><i></i><span>Hiring now</span></label></div><div id="ct"></div></section>';
    var t = LS.table($("#ct", el), {
      rows: function () { var q = f.q.toLowerCase(); return D.companies.filter(function (c) { return (!q || (c.name + c.domain).toLowerCase().indexOf(q) > -1) && (!f.ind || c.industry === f.ind) && (!f.size || c.size === f.size) && (!f.hiring || c.hiring); }); },
      onRow: function (id) { var c = company(id); location.hash = "#/search?q=" + encodeURIComponent(c.city); LS.toast("Showing people near " + c.city + ". Tip: add the company's industry filter."); },
      cols: [
        { key: "name", label: "Company", render: function (c) { return '<div class="person">' + LS.av(c.name, true) + "<div><b>" + esc(c.name) + '</b><span class="mono">' + esc(c.domain) + "</span></div></div>"; } },
        { key: "industry", label: "Industry", cls: "hide-sm", render: function (c) { return esc(c.industry); } },
        { key: "size", label: "Employees", cls: "hide-sm", render: function (c) { return esc(c.size); } },
        { key: "city", label: "HQ", render: function (c) { return esc(c.city) + ", " + esc(c.cc); } },
        { key: "revenue", label: "Revenue", cls: "hide-sm hide-md", render: function (c) { return esc(c.revenue); } },
        { key: "signals", label: "Signals", sortable: false, cls: "hide-sm hide-md", render: function (c) { return (c.hiring ? '<span class="badge badge--info">Hiring</span> ' : "") + (c.funding ? '<span class="badge badge--brand">' + esc(c.funding) + "</span>" : ""); } },
        { key: "people", label: "Contacts", cls: "c-num", sortable: false, render: function (c) { return LS.n(D.people.filter(function (p) { return p.companyId === c.id; }).length); } }
      ] });
    $("#cq", el).addEventListener("input", LS.debounce(function () { f.q = this.value; t.draw(); }, 150));
    $("#ci", el).addEventListener("change", function () { f.ind = this.value; t.draw(); });
    $("#cs", el).addEventListener("change", function () { f.size = this.value; t.draw(); });
    $("#ch", el).addEventListener("change", function () { f.hiring = this.checked; t.draw(); });
  };

  /* ---------- lists ---------- */
  views.lists = function (el, ctx) {
    if (ctx.sub) {
      var l = S.lists.filter(function (x) { return x.id === ctx.sub; })[0];
      if (!l) { location.hash = "#/lists"; return; }
      el.innerHTML = '<a href="#/lists" class="muted">← All lists</a>' + LS.head(l.name, LS.n(l.ids.length) + " contacts · created " + LS.date(l.created), '<button class="btn btn--secondary" type="button" id="ren">' + I("edit") + 'Rename</button><button class="btn btn--primary" type="button" id="exp">' + I("download") + "Export</button>") + '<section class="card" id="lt"></section>';
      var t = LS.table($("#lt", el), { rows: function () { return l.ids.map(person).filter(Boolean); }, select: true, onRow: openPerson, cols: [
        { key: "name", label: "Name", render: function (p) { return '<div class="person">' + LS.av(p.name) + "<div><b>" + esc(p.name) + "</b><span>" + esc(p.title) + "</span></div></div>"; } },
        { key: "company", label: "Company", cls: "hide-sm", render: function (p) { return esc(p.company); } },
        { key: "email", label: "Email", sortable: false, render: function (p) { return S.unlocked[p.id] ? '<span class="mono" style="font-size:12.5px">' + esc(p.email) + "</span>" : '<button class="btn btn--secondary btn--sm" type="button" data-unlock="' + p.id + '">Unlock · 1</button>'; } },
        { key: "rm", label: "", sortable: false, cls: "c-num", render: function (p) { return '<button class="btn btn--ghost btn--icon btn--sm" type="button" data-rmp="' + p.id + '" aria-label="Remove ' + esc(p.name) + ' from list">' + I("x") + "</button>"; } }
      ], after: function (st) { var n = Object.keys(st.sel).length; var b = $("#exp", el); if (b) b.innerHTML = I("download") + (n ? "Export " + n + " selected" : "Export"); } });
      $("#lt", el).addEventListener("click", function (e) {
        var u = e.target.closest("[data-unlock]"); if (u) unlock([u.dataset.unlock], t.draw);
        var r = e.target.closest("[data-rmp]"); if (r) { var id = r.dataset.rmp, at = l.ids.indexOf(id); l.ids.splice(at, 1); save(); t.draw(); LS.toast("Removed from list", { undo: function () { l.ids.splice(at, 0, id); save(); t.draw(); } }); }
      });
      $("#exp", el).addEventListener("click", function () { var s = Object.keys(t.state.sel); exportRows(l.name, s.length ? s : l.ids); });
      $("#ren", el).addEventListener("click", function () { LS.modal({ title: "Rename list", body: '<input class="input" id="rn" maxlength="80" value="' + esc(l.name) + '" aria-label="List name">', ok: "Save", onOk: function (m) { var v = m.querySelector("#rn").value.trim(); if (!v) return false; l.name = v; save(); LS.rerender(); } }); });
      return;
    }
    el.innerHTML = LS.head("Lists", "Group contacts for campaigns. Saving and exporting unlocked contacts is free.", '<button class="btn btn--primary" type="button" id="nl">' + I("plus") + "New list</button>") + '<section class="card" id="lsx"></section>';
    var t2 = LS.table($("#lsx", el), { rows: function () { return S.lists; }, onRow: function (id) { location.hash = "#/lists/" + id; },
      empty: LS.empty("list", "No lists yet", "Select people in search and choose “Save to list”.", '<a class="btn btn--primary" href="#/search">Find people</a>'),
      cols: [
        { key: "name", label: "List", render: function (l) { return '<div class="person"><span class="avatar avatar--sq" style="background:var(--brand-tint);color:var(--brand)">' + I("list", "ico--sm") + "</span><b>" + esc(l.name) + "</b></div>"; } },
        { key: "size", label: "Contacts", cls: "c-num", sortVal: function (l) { return l.ids.length; }, render: function (l) { return LS.n(l.ids.length); } },
        { key: "unl", label: "Unlocked", cls: "c-num hide-sm", sortable: false, render: function (l) { return LS.n(l.ids.filter(function (id) { return S.unlocked[id]; }).length); } },
        { key: "created", label: "Created", cls: "hide-sm", render: function (l) { return LS.date(l.created); } },
        { key: "act", label: "", sortable: false, cls: "c-num", render: function (l) { return '<button class="btn btn--ghost btn--icon btn--sm" type="button" data-lm="' + l.id + '" aria-label="More actions for ' + esc(l.name) + '">' + I("dots") + "</button>"; } }
      ] });
    $("#lsx", el).addEventListener("click", function (e) {
      var b = e.target.closest("[data-lm]"); if (!b) return; var l = S.lists.filter(function (x) { return x.id === b.dataset.lm; })[0];
      LS.menu(b, [{ text: "Open", icon: "arrowR", run: function () { location.hash = "#/lists/" + l.id; } }, { text: "Export", icon: "download", run: function () { exportRows(l.name, l.ids); } }, "-", { text: "Delete list", icon: "trash", danger: true, run: function () {
        LS.confirm("Delete “" + l.name + "”?", "The list is removed. Contacts stay unlocked and can be found again in search.", "Delete list", function () { var at = S.lists.indexOf(l); S.lists.splice(at, 1); save(); t2.draw(); LS.toast("List deleted", { undo: function () { S.lists.splice(at, 0, l); save(); t2.draw(); } }); }, true); } }]);
    });
    $("#nl", el).addEventListener("click", function () { LS.modal({ title: "New list", body: '<input class="input" id="nn" maxlength="80" placeholder="e.g. Q1 textile buyers" aria-label="List name">', ok: "Create", onOk: function (m) { var v = m.querySelector("#nn").value.trim(); if (!v) { m.querySelector("#nn").setAttribute("aria-invalid", "true"); return false; } S.lists.unshift({ id: "l" + Date.now(), name: v, ids: [], created: Date.now() }); save(); t2.draw(); LS.toast("List created"); } }); });
  };

  /* ---------- enrichment (CSV upload, mapped, cost-estimated before running) ---------- */
  views.enrich = function (el) {
    el.innerHTML = LS.head("Enrich a file", "Upload names, emails or domains. We fill in the gaps and only charge for rows we enrich.") +
      '<div class="grid-main"><section class="card"><div class="card__bd stack" id="enr">' +
      '<label class="empty" id="drop" for="file" style="border:2px dashed var(--line-strong);border-radius:var(--r-lg);cursor:pointer"><div class="empty__art">' + I("upload", "ico--lg") + '</div><h3>Drop a CSV here or click to choose</h3><p>Up to 10,000 rows. Columns like name, company, domain, email or LinkedIn URL.</p><input type="file" id="file" accept=".csv,text/csv" class="sr-only"></label>' +
      '<div id="map"></div></div></section>' +
      '<aside class="stack"><section class="card"><div class="card__hd"><h2>How it works</h2></div><ol class="timeline" style="padding-top:14px"><li>Upload<small>Your file is read in the browser for this preview.</small></li><li>Map columns<small>We guess the mapping; you confirm.</small></li><li>See the cost<small>Only rows we can enrich are charged.</small></li><li>Download<small>Same file back, with new columns.</small></li></ol></section>' +
      '<section class="card"><div class="card__hd"><h2>Recent jobs</h2></div><ul class="list"><li>' + I("file") + '<div class="grow"><b>expo-visitors.csv</b><div class="muted" style="font-size:12.5px">412 rows · 371 enriched (90%)</div></div>' + LS.statusBadge("Done") + "</li></ul></section></aside></div>";
    var drop = $("#drop", el), file = $("#file", el);
    ["dragover", "dragenter"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.style.borderColor = "var(--brand)"; }); });
    ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function () { drop.style.borderColor = ""; }); });
    drop.addEventListener("drop", function (e) { e.preventDefault(); if (e.dataTransfer.files[0]) read(e.dataTransfer.files[0]); });
    file.addEventListener("change", function () { if (file.files[0]) read(file.files[0]); });
    function read(f) {
      if (!/\.csv$/i.test(f.name)) return LS.toast("Please choose a .csv file", { bad: true });
      if (f.size > 5e6) return LS.toast("That file is over 5 MB. Split it and try again.", { bad: true });
      var r = new FileReader(); r.onload = function () {
        var lines = String(r.result).split(/\r?\n/).filter(function (x) { return x.trim(); }); if (lines.length < 2) return LS.toast("The file has no data rows", { bad: true });
        var head = lines[0].split(",").map(function (h) { return h.replace(/^"|"$/g, "").trim(); }).slice(0, 12), rows = lines.length - 1;
        var guess = function (h) { h = h.toLowerCase(); return /mail/.test(h) ? "Email" : /domain|website|url/.test(h) ? "Domain" : /company|org/.test(h) ? "Company" : /first/.test(h) ? "First name" : /last/.test(h) ? "Last name" : /name/.test(h) ? "Full name" : /linkedin/.test(h) ? "LinkedIn URL" : "Ignore"; };
        var opts = ["Full name", "First name", "Last name", "Company", "Domain", "Email", "LinkedIn URL", "Ignore"];
        var est = Math.round(rows * .86);
        $("#map", el).innerHTML = '<div class="callout callout--info">' + I("file") + "<span><b>" + esc(f.name) + "</b> · " + LS.n(rows) + ' rows</span></div><h3 style="font-size:14px;margin-top:6px">Map your columns</h3><div class="table-wrap"><table class="table table--compact"><thead><tr><th>Your column</th><th>Means</th></tr></thead><tbody>' + head.map(function (h, i) { return "<tr><td><b>" + esc(h) + '</b></td><td><select class="select input--sm" aria-label="Mapping for ' + esc(h) + '">' + opts.map(function (o) { return "<option" + (o === guess(h) ? " selected" : "") + ">" + o + "</option>"; }).join("") + "</select></td></tr>"; }).join("") + '</tbody></table></div><div class="field"><span class="label">Add these fields</span><div class="row row--wrap" style="gap:14px"><label class="check"><input type="checkbox" checked> Work email</label><label class="check"><input type="checkbox" checked> Mobile / WhatsApp</label><label class="check"><input type="checkbox" checked> Job title</label><label class="check"><input type="checkbox"> Company size &amp; industry</label></div></div><div class="callout">' + I("coins") + "<span>Estimated <b>" + LS.n(est) + " credits</b> (about 86% match rate). You have " + LS.n(S.credits) + '. Rows we can\'t enrich are free.</span></div><div class="row"><button class="btn btn--primary" type="button" id="run"' + (est > S.credits ? " disabled" : "") + ">Enrich " + LS.n(rows) + ' rows</button>' + (est > S.credits ? '<a class="btn btn--secondary" href="#/billing">Buy credits</a>' : "") + '</div><div id="prog"></div>';
        var run = $("#run", el); if (run) run.addEventListener("click", function () {
          run.disabled = true; var p = 0, box = $("#prog", el);
          var tick = setInterval(function () { p = Math.min(100, p + 9); box.innerHTML = '<div class="stack" style="gap:6px;margin-top:6px"><div class="row row--between"><span>Enriching… ' + p + '%</span><span class="muted num">' + LS.n(Math.round(rows * p / 100)) + " / " + LS.n(rows) + '</span></div><div class="progress"><i style="width:' + p + '%"></i></div></div>';
            if (p >= 100) { clearInterval(tick); S.credits -= est; log("Enriched " + f.name + " (" + est + " credits)", "upload"); save(); box.innerHTML = '<div class="callout callout--ok">' + I("check") + "<span>Done. " + LS.n(est) + " of " + LS.n(rows) + ' rows enriched. In the real app the file downloads here.</span></div>'; } }, 180);
        });
      };
      r.readAsText(f.slice(0, 2e6));
    }
  };

  /* ---------- done-for-you requests (second revenue stream) ---------- */
  views.requests = function (el) {
    el.innerHTML = LS.head("Done-for-you lists", "Tell us who you need. Our team sources, verifies and delivers the list in 1–2 business days at Rs 1 per contact.") +
      '<div class="grid-main"><section class="card"><form class="card__bd stack" id="rq" novalidate><div class="field"><label for="rw">Who should be on the list?</label><textarea class="textarea" id="rw" placeholder="e.g. Purchase managers at garment exporters in Sialkot and Lahore, 50+ employees" required></textarea></div><div class="grid-2"><div class="field"><label for="rc">How many contacts?</label><input class="input" id="rc" type="number" min="50" max="20000" step="50" value="500"></div><div class="field"><label for="rf">Delivery format</label><select class="select" id="rf"><option>CSV</option><option>Excel</option><option>Google Sheets</option></select></div></div><div class="callout" id="rq-cost"></div><button class="btn btn--primary" type="submit">Place request</button></form></section>' +
      '<section class="card"><div class="card__hd"><h2>Your requests</h2></div><ul class="list"><li><div class="grow"><b>Hospital administrators, Karachi</b><div class="muted" style="font-size:12.5px">180 contacts · delivered ' + LS.date(Date.now() - 864e5) + "</div></div>" + LS.statusBadge("Delivered") + '</li><li><div class="grow"><b>SaaS marketing managers, Dubai</b><div class="progress" style="margin-top:6px"><i style="width:85%"></i></div></div>' + LS.statusBadge("Verifying") + "</li></ul></section></div>";
    var c = $("#rc", el), cost = function () { var n = Math.max(0, +c.value || 0); $("#rq-cost", el).innerHTML = I("coins") + "<span>Estimated <b>" + LS.rs(n) + "</b> for " + LS.n(n) + " verified contacts. You only pay for contacts delivered.</span>"; }; c.addEventListener("input", cost); cost();
    $("#rq", el).addEventListener("submit", function (e) { e.preventDefault(); var w = $("#rw", el); if (w.value.trim().length < 10) { w.setAttribute("aria-invalid", "true"); w.focus(); return LS.toast("Describe the audience in a sentence or two", { bad: true }); } log("Requested a done-for-you list of " + c.value, "inbox"); save(); LS.toast("Request placed. We'll confirm scope within 1 business hour."); w.value = ""; });
  };

  /* ---------- exports ---------- */
  views.exports = function (el) {
    el.innerHTML = LS.head("Exports", "Every file you've exported. Re-downloading is free.") + '<section class="card" id="ex"></section>';
    LS.table($("#ex", el), { rows: function () { return S.exports; }, sort: "ts", dir: -1, empty: LS.empty("download", "No exports yet", "Export a list or search selection and it appears here."), cols: [
      { key: "name", label: "Name", render: function (x) { return '<div class="person">' + I("file") + "<b>" + esc(x.name) + "</b></div>"; } },
      { key: "rows", label: "Rows", cls: "c-num", render: function (x) { return LS.n(x.rows); } },
      { key: "fmt", label: "Format", render: function (x) { return '<span class="badge">' + esc(x.fmt) + "</span>"; } },
      { key: "ts", label: "Date", cls: "hide-sm", render: function (x) { return new Date(x.ts).toLocaleString(); } },
      { key: "dl", label: "", sortable: false, cls: "c-num", render: function () { return '<button class="btn btn--ghost btn--sm" type="button" data-dl>' + I("download", "ico--sm") + "Download</button>"; } }
    ] });
    $("#ex", el).addEventListener("click", function (e) { if (e.target.closest("[data-dl]")) LS.toast("In the real app this re-downloads the file from storage."); });
  };

  /* ---------- billing & plans (checkout flow) ---------- */
  views.billing = function (el) {
    var annual = S.billing.annual, used = planId === "free" ? 100 - Math.min(100, S.credits) : 1840, allow = planId === "free" ? 100 : plan.credits;
    var days = [], labels = []; for (var i = 29; i >= 0; i--) { days.push(Math.round(30 + 50 * Math.abs(Math.sin(i / 3)) + (i % 7 === 0 ? 0 : 20))); var d = new Date(Date.now() - i * 864e5); labels.push(d.getDate() + "/" + (d.getMonth() + 1)); }
    el.innerHTML = LS.head("Billing & credits", "Your plan, balance, payment methods and invoices.", '<button class="btn btn--primary" type="button" id="buy">' + I("plus") + "Buy credits</button>") +
      '<div class="kpis">' + LS.kpi("Current plan", esc(plan.name), plan.monthly ? LS.rs(plan.monthly) + " / month" : "No subscription", "card") + LS.kpi("Credits left", LS.n(S.credits), S.credits < 50 ? '<span class="badge badge--warn">Running low</span>' : "renews on 1 Jan", "coins") + LS.kpi("Used this cycle", LS.n(used), '<div class="progress grow"><i style="width:' + Math.min(100, Math.round(used / allow * 100)) + '%"></i></div>', "chart") + LS.kpi("Payment method", esc(S.billing.method), '<button class="link-btn" type="button" id="pm-chg">Change</button>', "lock") + "</div>" +
      '<section class="card"><div class="card__hd"><h2 class="grow">Credit usage, last 30 days</h2><div class="legend"><span><i class="dot" style="background:var(--brand)"></i>Credits used</span></div></div><div class="card__bd">' + LS.lineChart([{ data: days, color: "var(--brand)", fill: true }], { labels: labels, label: "Daily credits used" }) + "</div></section>" +
      '<section class="stack"><div class="row row--between row--wrap"><h2 style="font-size:18px">Plans</h2><div class="seg" id="bt" role="group" aria-label="Billing period"><button type="button" data-v="m" aria-pressed="' + !annual + '">Monthly</button><button type="button" data-v="y" aria-pressed="' + annual + '">Yearly · save 20%</button></div></div><div class="plans" id="plans"></div></section>' +
      '<section class="card"><div class="card__hd"><h2 class="grow">Invoices</h2><button class="btn btn--ghost btn--sm" type="button" id="tax">' + I("edit", "ico--sm") + 'Tax details (NTN)</button></div><div id="inv"></div></section>';
    function drawPlans() {
      $("#plans", el).innerHTML = LS.plans.filter(function (p) { return p.id !== "payg"; }).map(function (p) {
        var cur = p.id === planId, m = p.monthly ? (annual ? p.monthly * .8 : p.monthly) : 0;
        return '<div class="card plan' + (p.popular ? " is-pop" : "") + (cur ? " is-current" : "") + '">' + (p.popular ? '<span class="plan__tag badge badge--brand">Most popular</span>' : "") + "<h3>" + esc(p.name) + "</h3>" + (annual && p.monthly ? '<span class="was">' + LS.rs(p.monthly) + "</span>" : "") + '<div class="price">' + LS.rs(m) + "<small> / mo</small></div><ul>" + p.feats.slice(0, 4).map(function (f) { return "<li>" + I("check", "ico--sm") + esc(f) + "</li>"; }).join("") + '</ul><button class="btn ' + (cur ? "btn--secondary" : p.popular ? "btn--primary" : "btn--secondary") + ' btn--block" type="button" data-plan="' + p.id + '"' + (cur ? " disabled" : "") + ">" + (cur ? "Current plan" : (LS.plans.indexOf(p) > LS.plans.indexOf(plan) ? "Upgrade" : "Switch")) + "</button></div>";
      }).join("");
    }
    drawPlans();
    $("#bt", el).addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; annual = S.billing.annual = b.dataset.v === "y"; save(); $$("button", this).forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); drawPlans(); });
    $("#plans", el).addEventListener("click", function (e) { var b = e.target.closest("[data-plan]"); if (b) checkout({ kind: "plan", plan: LS.plans.filter(function (p) { return p.id === b.dataset.plan; })[0], annual: annual }); });
    $("#buy", el).addEventListener("click", function () { checkout({ kind: "pack" }); });
    $("#pm-chg", el).addEventListener("click", function () { checkout({ kind: "method" }); });
    $("#tax", el).addEventListener("click", function () { LS.modal({ title: "Tax details", desc: "Shown on every invoice.", body: '<div class="stack"><div class="field"><label for="tn">Legal company name</label><input class="input" id="tn" value="' + esc(user.company) + '"></div><div class="field"><label for="ntn">NTN / tax number</label><input class="input" id="ntn" placeholder="e.g. 1234567-8" inputmode="numeric"></div><div class="field"><label for="ad">Billing address</label><textarea class="textarea" id="ad"></textarea></div></div>', ok: "Save", onOk: function () { LS.toast("Tax details saved"); } }); });
    LS.table($("#inv", el), { rows: function () { return [0, 1, 2, 3].map(function (i) { return { id: "INV-2431" + (8 - i), date: Date.now() - i * 30 * 864e5, amt: plan.monthly || 2500, st: "Paid", m: S.billing.method }; }); }, compact: true, cols: [
      { key: "id", label: "Invoice", render: function (x) { return '<span class="mono">' + x.id + "</span>"; } }, { key: "date", label: "Date", render: function (x) { return LS.date(x.date); } }, { key: "amt", label: "Amount", cls: "c-num", render: function (x) { return LS.rs(x.amt); } }, { key: "m", label: "Method", cls: "hide-sm", render: function (x) { return esc(x.m); } }, { key: "st", label: "Status", render: function (x) { return LS.statusBadge(x.st); } }, { key: "pdf", label: "", sortable: false, cls: "c-num", render: function () { return '<button class="btn btn--ghost btn--sm" type="button">PDF</button>'; } }] });
  };

  /* checkout: plan change, credit pack, or payment method. Card numbers are never typed into LeadScout:
     the real flow redirects to the payment provider's hosted page (PCI scope stays with them). */
  function checkout(o) {
    var methods = [["JazzCash", "Mobile wallet · instant"], ["Easypaisa", "Mobile wallet · instant"], ["Card", "Visa / Mastercard via secure provider page"], ["Bank transfer", "IBFT · applied same business day"]];
    var pack = LS.packs[1], coupon = 0;
    var title = o.kind === "plan" ? "Switch to " + o.plan.name : o.kind === "pack" ? "Buy credits" : "Payment method";
    var body = (o.kind === "pack" ? '<div class="field"><span class="label">Choose a pack</span><div class="choice" id="pk">' + LS.packs.map(function (k, i) { return '<label><input type="radio" name="pk" value="' + i + '"' + (i === 1 ? " checked" : "") + '><span class="grow"><b class="mono">' + LS.n(k.credits) + '</b> credits<br><span class="muted">' + LS.rs(k.rs) + (k.bonus ? " · " + esc(k.bonus) : "") + "</span></span></label>"; }).join("") + "</div></div>" : "") +
      (o.kind === "plan" ? '<div class="callout callout--info">' + I("sparkle") + "<span><b>" + LS.n(o.plan.credits) + " credits</b> every month, " + o.plan.seats + " seat" + (o.plan.seats > 1 ? "s" : "") + ". Upgrades apply now, pro-rated; you can cancel any time.</span></div>" : "") +
      '<div class="field" style="margin-top:14px"><span class="label">Pay with</span><div class="stack" style="gap:8px" id="pm">' + methods.map(function (m) { return '<label class="check" style="padding:12px;border:1px solid var(--line-strong);border-radius:var(--r)"><input type="radio" name="pm" value="' + m[0] + '"' + (m[0] === S.billing.method ? " checked" : "") + '> <span class="grow"><b>' + m[0] + '</b><br><span class="muted" style="font-size:12.5px">' + m[1] + "</span></span></label>"; }).join("") + "</div></div>" +
      (o.kind !== "method" ? '<div class="row" style="margin-top:14px"><input class="input input--sm grow" id="cp" placeholder="Coupon code" aria-label="Coupon code"><button class="btn btn--secondary btn--sm" type="button" id="cpa">Apply</button></div><div id="sum" style="margin-top:14px"></div>' : "") +
      '<p class="hint" style="margin-top:12px">' + I("lock", "ico--sm") + " You'll confirm on the provider's secure page. LeadScout never sees your card or wallet PIN.</p>";
    LS.modal({ title: title, body: body, ok: o.kind === "method" ? "Save method" : "Continue to payment", wide: false,
      onOpen: function (m) {
        function sum() {
          var s = m.querySelector("#sum"); if (!s) return;
          var price = o.kind === "plan" ? (o.annual ? o.plan.monthly * .8 * 12 : o.plan.monthly) : pack.rs, disc = Math.round(price * coupon);
          s.innerHTML = '<div class="calc__out"><div class="row row--between"><span>' + (o.kind === "plan" ? esc(o.plan.name) + (o.annual ? " · yearly" : " · monthly") : LS.n(pack.credits) + " credits") + "</span><b>" + LS.rs(price) + "</b></div>" + (disc ? '<div class="row row--between"><span>Coupon</span><b style="color:var(--ok)">−' + LS.rs(disc) + "</b></div>" : "") + '<div class="row row--between"><span>Total due today</span><b>' + LS.rs(price - disc) + "</b></div></div>";
        }
        var pk = m.querySelector("#pk"); if (pk) pk.addEventListener("change", function (e) { pack = LS.packs[+e.target.value]; sum(); });
        var cpa = m.querySelector("#cpa"); if (cpa) cpa.addEventListener("click", function () { var v = m.querySelector("#cp").value.trim().toUpperCase(); if (v === "LAUNCH25") { coupon = .25; LS.toast("LAUNCH25 applied: 25% off"); } else { coupon = 0; LS.toast("That code isn't valid", { bad: true }); } sum(); });
        sum();
      },
      onOk: function (m) {
        var pm = m.querySelector("input[name=pm]:checked").value; S.billing.method = pm;
        if (o.kind === "pack") { S.credits += pack.credits; log("Bought " + LS.n(pack.credits) + " credits with " + pm, "coins"); }
        if (o.kind === "plan") { user.plan = o.plan.id; LS.store("user", user); planId = o.plan.id; plan = o.plan; S.credits += o.plan.credits; log("Switched to " + o.plan.name, "card"); }
        save();
        LS.modal({ title: o.kind === "method" ? "Payment method saved" : "Payment successful (demo)", cancel: false, ok: "Done", body: '<div class="empty" style="padding:10px"><div class="empty__art" style="background:var(--ok-tint);color:var(--ok)">' + I("check", "ico--lg") + "</div><p>" + (o.kind === "pack" ? LS.n(pack.credits) + " credits added. New balance: <b>" + LS.n(S.credits) + "</b>." : o.kind === "plan" ? "You're on <b>" + esc(o.plan.name) + "</b>. Your invoice is in Billing." : "We'll use " + esc(pm) + " for future payments.") + "</p></div>", onOk: function () { LS.rerender(); } });
      } });
  }

  /* ---------- team & users ---------- */
  views.team = function (el) {
    var seats = plan.seats || 1, active = S.team.length;
    el.innerHTML = LS.head("Team", "Invite people, set roles and give each person a monthly credit cap.", '<button class="btn btn--primary" type="button" id="inv">' + I("plus") + "Invite people</button>") +
      (active >= seats ? '<div class="callout callout--warn">' + I("users") + "<span>You're using " + active + " of " + seats + ' seats on ' + esc(plan.name) + '. <a href="#/billing">Upgrade</a> to add more people.</span></div>' : "") +
      '<div class="kpis">' + LS.kpi("Seats", active + " / " + seats, esc(plan.name) + " plan", "users") + LS.kpi("Credits used by team", LS.n(S.team.reduce(function (a, m) { return a + m.used; }, 0)), "this month", "coins") + LS.kpi("Pending invites", S.team.filter(function (m) { return m.status === "Invited"; }).length, "", "mail") + LS.kpi("Two-factor on", "3 / " + active, '<a href="#/settings">Require for all</a>', "shield") + "</div>" +
      '<section class="card" id="tm"></section><section class="card"><div class="card__hd"><h2>What each role can do</h2></div><div class="table-wrap"><table class="table table--compact"><thead><tr><th>Permission</th><th>Owner</th><th>Admin</th><th>Member</th><th>Viewer</th></tr></thead><tbody>' +
      [["Search and preview", 1, 1, 1, 1], ["Unlock contacts (uses credits)", 1, 1, 1, 0], ["Export and sync", 1, 1, 1, 0], ["Invite and manage people", 1, 1, 0, 0], ["Set credit caps", 1, 1, 0, 0], ["Billing and plan", 1, 0, 0, 0], ["Delete workspace", 1, 0, 0, 0]].map(function (r) { return "<tr><td>" + r[0] + "</td>" + r.slice(1).map(function (v) { return "<td>" + (v ? '<span style="color:var(--ok)">' + I("check", "ico--sm") + "</span>" : '<span class="muted">–</span>') + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div></section>";
    var t = LS.table($("#tm", el), { rows: function () { return S.team; }, cols: [
      { key: "name", label: "Person", render: function (m) { return '<div class="person">' + LS.av(m.name) + "<div><b>" + esc(m.name) + (m.id === "u0" ? ' <span class="muted">(you)</span>' : "") + "</b><span>" + esc(m.email) + "</span></div></div>"; } },
      { key: "role", label: "Role", render: function (m) { return m.role === "Owner" ? "<b>Owner</b>" : '<select class="select input--sm" data-role="' + m.id + '" aria-label="Role for ' + esc(m.name) + '" style="width:auto">' + ["Admin", "Member", "Viewer"].map(function (r) { return "<option" + (r === m.role ? " selected" : "") + ">" + r + "</option>"; }).join("") + "</select>"; } },
      { key: "used", label: "Credits this month", render: function (m) { var cap = m.cap; return '<div style="min-width:150px"><div class="row row--between" style="font-size:12.5px"><span class="mono">' + LS.n(m.used) + (cap != null ? " / " + LS.n(cap) : "") + '</span><button class="link-btn" type="button" data-cap="' + m.id + '" style="font-size:12.5px">' + (cap == null ? "No cap" : "Edit cap") + "</button></div>" + (cap ? '<div class="progress ' + (m.used / cap > .85 ? "progress--warn" : "") + '" style="margin-top:4px"><i style="width:' + Math.min(100, m.used / cap * 100) + '%"></i></div>' : "") + "</div>"; } },
      { key: "last", label: "Last active", cls: "hide-sm", render: function (m) { return m.status === "Invited" ? LS.statusBadge("Invited") : LS.ago(m.last); } },
      { key: "x", label: "", sortable: false, cls: "c-num", render: function (m) { return m.role === "Owner" ? "" : '<button class="btn btn--ghost btn--icon btn--sm" type="button" data-mm="' + m.id + '" aria-label="More for ' + esc(m.name) + '">' + I("dots") + "</button>"; } }
    ] });
    var tm = $("#tm", el);
    tm.addEventListener("change", function (e) { var s = e.target.closest("[data-role]"); if (!s) return; var m = S.team.filter(function (x) { return x.id === s.dataset.role; })[0], old = m.role; m.role = s.value; save(); LS.toast(m.name + " is now " + m.role, { undo: function () { m.role = old; save(); t.draw(); } }); });
    tm.addEventListener("click", function (e) {
      var c = e.target.closest("[data-cap]"); if (c) { var m = S.team.filter(function (x) { return x.id === c.dataset.cap; })[0]; LS.modal({ title: "Monthly credit cap for " + m.name, desc: "When they hit the cap they can still search and preview, but not unlock.", body: '<div class="field"><label for="cv">Credits per month</label><input class="input" id="cv" type="number" min="0" step="100" value="' + (m.cap == null ? "" : m.cap) + '" placeholder="No cap"></div>', ok: "Save cap", onOk: function (md) { var v = md.querySelector("#cv").value; m.cap = v === "" ? null : Math.max(0, +v); save(); t.draw(); LS.toast("Cap updated"); } }); }
      var mm = e.target.closest("[data-mm]"); if (mm) { var p = S.team.filter(function (x) { return x.id === mm.dataset.mm; })[0]; LS.menu(mm, [p.status === "Invited" ? { text: "Resend invite", icon: "mail", run: function () { LS.toast("Invite resent to " + p.email); } } : { text: "Reset their 2FA", icon: "shield", run: function () { LS.toast("2FA reset email sent"); } }, "-", { text: "Remove from workspace", icon: "trash", danger: true, run: function () { LS.confirm("Remove " + p.name + "?", "They lose access immediately. Lists they created stay in the workspace.", "Remove", function () { var at = S.team.indexOf(p); S.team.splice(at, 1); save(); LS.rerender(); LS.toast(p.name + " removed", { undo: function () { S.team.splice(at, 0, p); save(); LS.rerender(); } }); }, true); } }]); }
    });
    $("#inv", el).addEventListener("click", function () {
      LS.modal({ title: "Invite people", desc: "They'll get an email to join " + esc(user.company) + ".", body: '<div class="stack"><div class="field"><label for="ie">Emails</label><textarea class="textarea" id="ie" placeholder="ali@company.com, sara@company.com"></textarea><span class="hint">Separate with commas or new lines.</span></div><div class="grid-2"><div class="field"><label for="ir">Role</label><select class="select" id="ir"><option>Member</option><option>Admin</option><option>Viewer</option></select></div><div class="field"><label for="ic">Monthly credit cap</label><input class="input" id="ic" type="number" min="0" step="100" value="2000"></div></div></div>', ok: "Send invites",
        onOk: function (m) { var em = m.querySelector("#ie").value.split(/[\s,;]+/).filter(function (x) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x); }); if (!em.length) { m.querySelector("#ie").setAttribute("aria-invalid", "true"); LS.toast("Add at least one valid email", { bad: true }); return false; } em.forEach(function (x) { S.team.push({ id: "u" + Date.now() + x, name: x.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); }), email: x, role: m.querySelector("#ir").value, cap: +m.querySelector("#ic").value || null, used: 0, last: 0, status: "Invited" }); }); done("invite"); log("Invited " + em.length + " teammate" + (em.length > 1 ? "s" : ""), "users"); save(); LS.rerender(); LS.toast("Invites sent to " + em.length + " people"); } });
    });
  };

  /* ---------- API & integrations ---------- */
  views.integrations = function (el) {
    var INT = [["hubspot", "HubSpot", "Push contacts and companies, avoid duplicates.", "building"], ["zoho", "Zoho CRM", "Sync leads with owner assignment.", "layers"], ["sheets", "Google Sheets", "Send any list to a live sheet.", "file"], ["salesforce", "Salesforce", "Create leads or contacts on export.", "globe"], ["zapier", "Zapier", "Trigger 6,000+ apps on new unlocks.", "bolt"], ["webhook", "Webhooks", "POST every unlock to your endpoint.", "link"]];
    el.innerHTML = LS.head("API & integrations", "Connect LeadScout to the tools your team already uses.") +
      '<div class="grid-3">' + INT.map(function (x) { var on = S.integr[x[0]]; return '<section class="card"><div class="card__bd stack"><div class="row"><span class="feature__ico">' + I(x[3]) + '</span><b class="grow">' + x[1] + "</b>" + (on ? LS.statusBadge("Connected") : "") + '</div><p class="sub">' + x[2] + '</p><button class="btn ' + (on ? "btn--secondary" : "btn--primary") + '" type="button" data-int="' + x[0] + '" data-n="' + x[1] + '">' + (on ? "Disconnect" : "Connect") + "</button></div></section>"; }).join("") + "</div>" +
      '<section class="card"><div class="card__hd"><h2 class="grow">API keys</h2><button class="btn btn--secondary btn--sm" type="button" id="nk">' + I("plus", "ico--sm") + 'Create key</button></div><div class="card__bd stack">' + (planId === "free" || planId === "starter" ? '<div class="callout callout--info">' + I("key") + '<span>The API is included on Growth and Business. <a href="#/billing">Upgrade</a></span></div>' : "") + '<div id="keys"></div><h3 style="font-size:14px">Quick start</h3><div class="code"><span class="c"># Find people (preview, free)</span>\ncurl https://api.leadscout.example/v1/people/search \\\n  -H <span class="s">"Authorization: Bearer $LEADSCOUT_KEY"</span> \\\n  -d <span class="s">\'{"title":"Marketing Manager","city":"Lahore"}\'</span>\n\n<span class="c"># Unlock (1 credit each)</span>\ncurl -X POST https://api.leadscout.example/v1/people/<span class="k">{id}</span>/unlock</div></div></section>';
    function keys() { $("#keys", el).innerHTML = S.keys.length ? S.keys.map(function (k) { return '<div class="keyrow"><code>' + esc(k.pre) + "••••••••••••••••</code><span class=\"muted hide-sm\" style=\"font-size:12.5px\">" + esc(k.name) + " · used " + esc(k.last) + '</span><button class="btn btn--ghost btn--sm" type="button" data-rev="' + k.id + '">Revoke</button></div>'; }).join("") : '<p class="muted">No keys yet.</p>'; }
    keys();
    el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-int]"); if (b) { var k = b.dataset.int; if (S.integr[k]) { LS.confirm("Disconnect " + b.dataset.n + "?", "Existing synced records stay in " + esc(b.dataset.n) + ". New exports stop syncing.", "Disconnect", function () { delete S.integr[k]; save(); LS.rerender(); }, true); } else { S.integr[k] = true; done("integrate"); log("Connected " + b.dataset.n, "plug"); save(); LS.rerender(); LS.toast(b.dataset.n + " connected (demo)"); } }
      var r = e.target.closest("[data-rev]"); if (r) LS.confirm("Revoke this key?", "Apps using it stop working immediately. This can't be undone.", "Revoke key", function () { S.keys = S.keys.filter(function (k) { return k.id !== r.dataset.rev; }); save(); keys(); LS.toast("Key revoked"); }, true);
    });
    $("#nk", el).addEventListener("click", function () {
      LS.modal({ title: "Create API key", body: '<div class="field"><label for="kn">Name</label><input class="input" id="kn" placeholder="e.g. Zapier" maxlength="40"></div>', ok: "Create", onOk: function (m) {
        var name = m.querySelector("#kn").value.trim() || "Key", raw = "ls_live_" + Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(18)), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
        S.keys.unshift({ id: "k" + Date.now(), name: name, pre: raw.slice(0, 12), created: Date.now(), last: "never" }); save(); keys();
        LS.modal({ title: "Copy your key now", desc: "For your security we only show it once.", cancel: false, ok: "I've copied it", body: '<div class="keyrow"><code>' + esc(raw) + '</code><button class="btn btn--secondary btn--sm" type="button" id="ck">Copy</button></div>', onOpen: function (mm) { mm.querySelector("#ck").addEventListener("click", function () { if (navigator.clipboard) navigator.clipboard.writeText(raw); LS.toast("Copied"); }); } });
      } });
    });
  };

  /* ---------- settings ---------- */
  views.settings = function (el) {
    el.innerHTML = LS.head("Settings") + '<div class="tabs" role="tablist" id="st"><button role="tab" aria-selected="true" data-t="profile">Profile</button><button role="tab" aria-selected="false" data-t="workspace">Workspace</button><button role="tab" aria-selected="false" data-t="notif">Notifications</button><button role="tab" aria-selected="false" data-t="security">Security</button><button role="tab" aria-selected="false" data-t="privacy">Data &amp; privacy</button></div><div id="sp"></div>';
    var P = {
      profile: '<section class="card"><form class="card__bd stack" style="max-width:520px" id="pf"><div class="row">' + LS.av(user.name, false, true) + '<button class="btn btn--secondary btn--sm" type="button">Change photo</button></div><div class="field"><label for="pn">Full name</label><input class="input" id="pn" value="' + esc(user.name) + '"></div><div class="field"><label for="pe">Email</label><input class="input" id="pe" value="' + esc(user.email) + '" disabled><span class="hint">Contact support to change your login email.</span></div><div class="field"><label for="tz">Time zone</label><select class="select" id="tz"><option>Asia/Karachi (PKT)</option><option>Asia/Dubai (GST)</option><option>Europe/London</option></select></div><button class="btn btn--primary" type="submit" style="justify-self:start">Save changes</button></form></section>',
      workspace: '<section class="card"><form class="card__bd stack" style="max-width:520px" id="wf"><div class="field"><label for="wn">Workspace name</label><input class="input" id="wn" value="' + esc(user.company) + '"></div><div class="field"><label for="wd">Default export format</label><select class="select" id="wd"><option>CSV</option><option>Excel</option><option>Google Sheets</option></select></div><label class="switch"><input type="checkbox" checked><i></i><span>Warn me before unlocking more than 100 contacts at once</span></label><label class="switch"><input type="checkbox" checked><i></i><span>Skip contacts already unlocked by teammates</span></label><button class="btn btn--primary" type="submit" style="justify-self:start">Save</button></form></section><section class="card" style="border-color:var(--bad)"><div class="card__bd row row--wrap"><div class="grow"><b>Delete workspace</b><p class="sub">Removes all lists, exports and members. Unused credits are not refunded.</p></div><button class="btn btn--danger" type="button" id="del">Delete workspace</button></div></section>',
      notif: '<section class="card"><div class="card__bd stack" style="max-width:560px">' + [["Weekly saved-search digest", 1], ["Job changes on my saved contacts", 1], ["Low credit balance (under 10%)", 1], ["Done-for-you list delivered", 1], ["Product news and offers", 0]].map(function (n) { return '<label class="switch"><input type="checkbox"' + (n[1] ? " checked" : "") + "><i></i><span>" + n[0] + "</span></label>"; }).join("") + "</div></section>",
      security: '<section class="card"><div class="card__bd stack" style="max-width:600px"><div class="row row--wrap"><div class="grow"><b>Two-factor authentication</b><p class="sub">Use an authenticator app for a 6-digit code at log in.</p></div><button class="btn btn--primary" type="button" id="mfa">Turn on</button></div><hr class="divider"><div class="row row--wrap"><div class="grow"><b>Password</b><p class="sub">Last changed 3 months ago.</p></div><button class="btn btn--secondary" type="button">Change password</button></div><hr class="divider"><b>Active sessions</b><ul class="list" style="border:1px solid var(--line);border-radius:var(--r)"><li>' + I("globe") + '<div class="grow"><b>Chrome on Windows</b><div class="muted" style="font-size:12.5px">Lahore · this device</div></div>' + LS.statusBadge("Active") + "</li><li>" + I("phone") + '<div class="grow"><b>Safari on iPhone</b><div class="muted" style="font-size:12.5px">Karachi · 2 days ago</div></div><button class="btn btn--ghost btn--sm" type="button" data-so>Sign out</button></li></ul></div></section>',
      privacy: '<section class="card"><div class="card__bd stack" style="max-width:600px"><p class="sub">You are the controller of the contact data you export. Keep it for legitimate B2B outreach and honour opt-outs.</p><div class="row row--wrap"><div class="grow"><b>Download my account data</b><p class="sub">Profile, activity log and invoices as a ZIP.</p></div><button class="btn btn--secondary" type="button" id="dl">Request export</button></div><hr class="divider"><div class="row row--wrap"><div class="grow"><b>Data processing agreement</b><p class="sub">Available on the Business plan.</p></div><a class="btn btn--secondary" href="../privacy.html">View policy</a></div></div></section>'
    };
    function show(t) { $$("#st [role=tab]", el).forEach(function (b) { b.setAttribute("aria-selected", b.dataset.t === t); }); $("#sp", el).innerHTML = P[t]; LS.hydrateApp($("#sp", el)); }
    $("#st", el).addEventListener("click", function (e) { var b = e.target.closest("[data-t]"); if (b) show(b.dataset.t); });
    $("#st", el).addEventListener("keydown", function (e) { if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return; var tabs = $$("[role=tab]", this), i = tabs.indexOf(document.activeElement), n = tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length]; n.focus(); show(n.dataset.t); });
    $("#sp", el).addEventListener("submit", function (e) { e.preventDefault(); if (e.target.id === "pf") { user.name = $("#pn").value.trim() || user.name; LS.store("user", user); } if (e.target.id === "wf") { user.company = $("#wn").value.trim() || user.company; LS.store("user", user); } LS.toast("Saved"); });
    $("#sp", el).addEventListener("click", function (e) {
      if (e.target.closest("#del")) LS.modal({ title: "Delete this workspace?", desc: "This permanently deletes all lists, exports and members of " + esc(user.company) + ". It can't be undone.", body: '<div class="field"><label for="dc">Type <b>' + esc(user.company) + "</b> to confirm</label><input class=\"input\" id=\"dc\" autocomplete=\"off\"></div>", ok: "Delete forever", danger: true, onOk: function (m) { if (m.querySelector("#dc").value !== user.company) { m.querySelector("#dc").setAttribute("aria-invalid", "true"); return false; } LS.toast("In the real app the workspace would now be deleted."); } });
      if (e.target.closest("#mfa")) LS.modal({ title: "Set up two-factor", desc: "Scan the code with Google Authenticator or Microsoft Authenticator, then enter the 6-digit code.", body: '<div style="width:140px;height:140px;margin:0 auto 14px;border-radius:12px;background:repeating-conic-gradient(var(--text) 0 25%,transparent 0 50%) 0 0/20px 20px" aria-label="QR code placeholder" role="img"></div><div class="field"><label for="otp">6-digit code</label><input class="input mono" id="otp" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></div>', ok: "Verify", onOk: function (m) { if (!/^\d{6}$/.test(m.querySelector("#otp").value)) { m.querySelector("#otp").setAttribute("aria-invalid", "true"); return false; } LS.toast("Two-factor is on"); } });
      if (e.target.closest("[data-so]")) { e.target.closest("li").remove(); LS.toast("Signed out of that device"); }
      if (e.target.closest("#dl")) LS.toast("We'll email a download link within 24 hours");
    });
    show("profile");
  };

  /* =====================================================================
     SHELL
     ===================================================================== */
  function paintCredits() { var c = $("#credits-top"); if (c) c.innerHTML = I("coins", "ico--sm") + LS.n(S.credits); var m = $("#meter-n"); if (m) m.textContent = LS.n(S.credits); var b = $("#meter-bar"); if (b) b.style.width = Math.min(100, S.credits / (planId === "free" ? 100 : plan.credits) * 100) + "%"; }
  LS.shell({
    home: "#/home", tag: null, user: user, crumbRoot: user.company, titleSuffix: "LeadScout", defaultRoute: "home", views: views,
    banner: planId === "free" && !sessionStorage.getItem("ls2-ban") ? '<div class="banner" id="ban"><b>Launch offer:</b> 25% off your first month with code LAUNCH25.<a class="btn btn--primary btn--sm" href="#/billing">See plans</a><button class="banner__x" type="button" id="ban-x" aria-label="Dismiss offer">' + I("x") + "</button></div>" : "",
    workspace: '<button class="ws" type="button" id="ws">' + LS.av(user.company, true) + '<div class="grow"><b class="ellipsis">' + esc(user.company) + "</b><span>" + esc(plan.name) + " plan</span></div>" + I("chev", "ico--sm") + "</button>",
    nav: [{ id: "home", text: "Home", icon: "home" }, { group: "Prospect" }, { id: "search", text: "Find people", icon: "users" }, { id: "companies", text: "Find companies", icon: "building" }, { id: "lists", text: "Lists", icon: "list", badge: String(S.lists.length) }, { id: "enrich", text: "Enrich a file", icon: "upload" }, { id: "requests", text: "Done-for-you", icon: "inbox" }, { id: "exports", text: "Exports", icon: "download" },
      { group: "Workspace" }, { id: "team", text: "Team", icon: "user" }, { id: "billing", text: "Billing & credits", icon: "card" }, { id: "integrations", text: "API & integrations", icon: "plug" }, { id: "settings", text: "Settings", icon: "gear" }],
    bottom: [{ id: "home", text: "Home", icon: "home" }, { id: "search", text: "Search", icon: "search" }, { id: "lists", text: "Lists", icon: "list" }, { id: "billing", text: "Credits", icon: "coins" }],
    foot: '<div class="meter"><div class="meter__top"><span>Credits</span><b id="meter-n"></b></div><div class="progress"><i id="meter-bar"></i></div><a class="btn btn--secondary btn--sm btn--block" href="#/billing">Get more credits</a></div>',
    topExtra: '<a class="top__credits tip hide-sm" id="credits-top" href="#/billing" data-tip="Credits left"></a>',
    goKeys: { h: "home", s: "search", c: "companies", l: "lists", b: "billing", t: "team" },
    shortcuts: [["g then s", "Find people"], ["g then l", "Lists"], ["g then b", "Billing"]],
    meMenu: function () { return [{ label: user.email }, { text: "Settings", icon: "gear", href: "#/settings" }, { text: "Billing", icon: "card", href: "#/billing" }, { text: "Keyboard shortcuts", icon: "help", run: function () { document.dispatchEvent(new KeyboardEvent("keydown", { key: "?" })); } }, { text: "Admin console (staff)", icon: "shield", href: "admin.html" }, "-", { text: "Reset demo data", icon: "refresh", run: function () { LS.confirm("Reset demo data?", "Clears lists, unlocks and credits stored in this browser.", "Reset", function () { localStorage.removeItem("ls2-app"); location.reload(); }, true); } }, { text: "Log out", icon: "logout", run: function () { localStorage.removeItem("ls2-user"); location.href = "index.html"; } }]; },
    notifications: function () { LS.drawer({ label: "Notifications", head: '<h2 style="font-size:17px">Notifications</h2>', body: '<ul class="timeline">' + [["4 new people match “HR managers, Islamabad”", "today"], ["3 saved contacts changed jobs", "yesterday"], ["Your done-for-you list “Hospital administrators” was delivered", "yesterday"], ["Credits renew on 1 January", "2 days ago"]].map(function (n) { return "<li>" + esc(n[0]) + "<small>" + n[1] + "</small></li>"; }).join("") + "</ul>" }); },
    commands: function () {
      var c = [["home", "Home", "home"], ["search", "Find people", "users"], ["companies", "Find companies", "building"], ["lists", "Lists", "list"], ["enrich", "Enrich a file", "upload"], ["requests", "Done-for-you lists", "inbox"], ["exports", "Exports", "download"], ["team", "Team", "user"], ["billing", "Billing & credits", "card"], ["integrations", "API & integrations", "plug"], ["settings", "Settings", "gear"]].map(function (x) { return { group: "Go to", text: x[1], icon: x[2], run: function () { location.hash = "#/" + x[0]; } }; });
      c.push({ group: "Actions", text: "Buy credits", icon: "coins", run: function () { checkout({ kind: "pack" }); } }, { group: "Actions", text: "Invite a teammate", icon: "plus", run: function () { location.hash = "#/team"; } }, { group: "Actions", text: "Toggle dark mode", icon: "moon", run: LS.toggleTheme });
      S.lists.forEach(function (l) { c.push({ group: "Lists", text: l.name, icon: "list", run: function () { location.hash = "#/lists/" + l.id; } }); });
      return c;
    }
  });
  paintCredits();
  var bx = $("#ban-x"); if (bx) bx.addEventListener("click", function () { $("#ban").remove(); try { sessionStorage.setItem("ls2-ban", "1"); } catch (e) {} });
  $("#ws").addEventListener("click", function () { LS.menu(this, [{ label: "Workspaces" }, { text: user.company + " ✓", icon: "building", run: function () {} }, { text: "Create workspace", icon: "plus", run: function () { LS.toast("Multiple workspaces arrive with the backend."); } }]); });
})();
