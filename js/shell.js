/* Shared app shell for the customer workspace and the admin console:
   sidebar (logo top, grouped nav), top bar (breadcrumb, Ctrl+K search, credits, notifications, theme, profile),
   phone bottom nav, hash router and keyboard shortcuts. */
(function () {
  "use strict";
  var LS = window.LS, $ = LS.$, $$ = LS.$$, esc = LS.esc;

  LS.modKey = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent) ? "⌘" : "Ctrl";
  LS.shell = function (cfg) {
    var root = document.getElementById("root");
    root.innerHTML =
      '<a class="skip" href="#view">Skip to content</a>' + (cfg.banner || "") +
      '<div class="shell">' +
      '<aside class="side" id="side" aria-label="Sidebar">' +
      '<a class="side__brand" href="' + cfg.home + '">' + LS.logo() + "LeadScout" + (cfg.tag ? "<small>" + esc(cfg.tag) + "</small>" : "") + "</a>" +
      (cfg.workspace || "") +
      '<nav class="nav" aria-label="' + esc(cfg.navLabel || "Main") + '">' + cfg.nav.map(function (n) {
        if (n.group) return '<div class="nav__group">' + esc(n.group) + "</div>";
        return '<a href="#/' + n.id + '" data-nav="' + n.id + '" title="' + esc(n.text) + '" aria-label="' + esc(n.text) + (n.badge ? " (" + esc(n.badge) + ")" : "") + '">' + LS.icon(n.icon) + "<span>" + esc(n.text) + "</span>" + (n.badge ? '<span class="badge ' + (n.badgeCls || "") + '">' + esc(n.badge) + "</span>" : "") + "</a>";
      }).join("") + "</nav>" +
      '<div class="side__foot" id="side-foot">' + (cfg.foot || "") + "</div></aside>" +
      '<div class="main"><header class="top">' +
      '<button class="btn btn--ghost btn--icon menu-btn" type="button" id="menu-btn" aria-label="Open navigation" aria-controls="side" aria-expanded="false">' + LS.icon("menu") + "</button>" +
      '<div class="crumbs" id="crumbs"></div>' +
      '<button class="search-trigger" type="button" id="cmdk-btn" aria-label="Search and commands">' + LS.icon("search", "ico--sm") + "<span>Search or jump to…</span><span class=\"kbd\">" + LS.modKey + " K</span></button>" +
      (cfg.topExtra || "") +
      '<button class="btn btn--ghost btn--icon tip" type="button" id="notif-btn" data-tip="Notifications" aria-label="Notifications" style="position:relative">' + LS.icon("bell") + '<span class="notif-dot" id="notif-dot"></span></button>' +
      '<button class="btn btn--ghost btn--icon tip hide-sm" type="button" id="theme-btn" data-tip="Theme" aria-label="Switch colour theme"></button>' +
      '<button class="btn btn--ghost btn--icon" type="button" id="me-btn" aria-label="Account menu" aria-haspopup="menu">' + LS.av(cfg.user.name) + "</button>" +
      '</header><main class="page" id="view" tabindex="-1"></main></div></div>' +
      '<nav class="bottom-nav" aria-label="Quick">' + cfg.bottom.map(function (b) { return '<a href="#/' + b.id + '" data-nav="' + b.id + '">' + LS.icon(b.icon) + "<span>" + esc(b.text) + "</span></a>"; }).join("") + "</nav>";

    var side = $("#side"), mb = $("#menu-btn");
    function setSide(o) { side.classList.toggle("is-open", o); mb.setAttribute("aria-expanded", o); var s = $(".scrim.side-scrim"); if (o && !s) { s = document.createElement("div"); s.className = "scrim side-scrim"; s.style.zIndex = 94; s.addEventListener("click", function () { setSide(false); }); document.body.appendChild(s); } else if (!o && s) s.remove(); }
    mb.addEventListener("click", function () { setSide(!side.classList.contains("is-open")); });
    var tb = $("#theme-btn"), drawT = function () { tb.innerHTML = LS.icon(LS.theme() === "dark" ? "sun" : "moon"); }; drawT();
    tb.addEventListener("click", function () { LS.toggleTheme(); drawT(); });
    $("#me-btn").addEventListener("click", function () { LS.menu(this, cfg.meMenu()); });
    $("#notif-btn").addEventListener("click", function () { $("#notif-dot").hidden = true; cfg.notifications(); });
    $("#cmdk-btn").addEventListener("click", function () { LS.palette(cfg.commands()); });

    /* keyboard: Ctrl/Cmd+K palette, "/" focus search, "?" shortcuts, g+key go to */
    var gWait = false;
    document.addEventListener("keydown", function (e) {
      var typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (!$(".cmdk")) LS.palette(cfg.commands()); return; }
      if (typing || e.ctrlKey || e.metaKey || e.altKey || $(".modal,.drawer")) return;
      if (e.key === "/") { var s = $("[data-primary-search]"); if (s) { e.preventDefault(); s.focus(); } }
      else if (e.key === "?") { e.preventDefault(); LS.modal({ title: "Keyboard shortcuts", cancel: "Close", body: '<table class="table table--compact"><tbody>' + [[LS.modKey + " K", "Search pages and actions"], ["/", "Focus the search box"], ["g then h", "Go home"]].concat(cfg.shortcuts || []).concat([["?", "Show this list"], ["Esc", "Close dialogs and menus"]]).map(function (r) { return '<tr><td style="width:120px"><span class="kbd">' + esc(r[0]) + "</span></td><td>" + esc(r[1]) + "</td></tr>"; }).join("") + "</tbody></table>" }); }
      else if (e.key === "g") { gWait = true; setTimeout(function () { gWait = false; }, 900); }
      else if (gWait && cfg.goKeys && cfg.goKeys[e.key]) { gWait = false; location.hash = "#/" + cfg.goKeys[e.key]; }
    });

    /* router */
    function route() {
      var h = location.hash.replace(/^#\/?/, "") || cfg.defaultRoute, parts = h.split("?"), path = parts[0].split("/"), id = path[0];
      var q = new URLSearchParams(parts[1] || "");
      var view = cfg.views[id] ? id : cfg.defaultRoute;
      $$("[data-nav]").forEach(function (a) { if (a.dataset.nav === view) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
      var item = cfg.nav.filter(function (n) { return n.id === view; })[0] || {};
      $("#crumbs").innerHTML = '<span class="hide-sm">' + esc(cfg.crumbRoot) + '</span><span class="hide-sm">' + LS.icon("chevR", "ico--sm") + "</span><b>" + esc(item.text || "") + "</b>";
      document.title = (item.text || "") + " | " + cfg.titleSuffix;
      setSide(false);
      var old = $("#view"), el = old.cloneNode(false); old.replaceWith(el); /* fresh node: no listeners carried between routes */
      cfg.views[view](el, { sub: path[1], q: q });
      LS.hydrateApp(el);
      window.scrollTo(0, 0);
      if (LS._routed) el.focus({ preventScroll: true }); LS._routed = true;
    }
    addEventListener("hashchange", route);
    LS.rerender = route;
    LS.hydrateApp(root);
    route();
  };

  LS.hydrateApp = function (root) {
    $$("[data-i]", root).forEach(function (el) { if (!el.querySelector("svg")) el.insertAdjacentHTML("afterbegin", LS.icon(el.getAttribute("data-i"))); });
    $$("[data-av]", root).forEach(function (el) { el.outerHTML = LS.av(el.getAttribute("data-av")); });
  };

  /* shared page header */
  LS.head = function (title, desc, actions) { return '<div class="page__hd"><div><h1>' + esc(title) + "</h1>" + (desc ? "<p>" + desc + "</p>" : "") + "</div>" + (actions ? '<div class="actions">' + actions + "</div>" : "") + "</div>"; };
  LS.kpi = function (label, value, foot, icon) { return '<div class="card kpi"><div class="kpi__label">' + (icon ? LS.icon(icon, "ico--sm") : "") + esc(label) + '</div><div class="kpi__value">' + value + '</div><div class="kpi__foot">' + (foot || "") + "</div></div>"; };
  LS.delta = function (v, goodUp) { var up = v >= 0, good = goodUp === false ? !up : up; return '<span class="delta ' + (good ? "delta--up" : "delta--down") + '">' + (up ? "▲" : "▼") + " " + Math.abs(v).toFixed(1) + "%</span>"; };
  LS.empty = function (icon, title, text, action) { return '<div class="empty"><div class="empty__art">' + LS.icon(icon, "ico--lg") + "</div><h3>" + esc(title) + "</h3><p>" + text + "</p>" + (action || "") + "</div>"; };
  LS.statusBadge = function (s) {
    var m = { Active: "ok", Paid: "ok", Healthy: "ok", Delivered: "ok", Done: "ok", Solved: "ok", Connected: "ok", verified: "ok", Verified: "ok",
      Pending: "warn", "Past due": "warn", Invited: "warn", Stale: "warn", "In progress": "warn", Verifying: "info", Sourcing: "info", "QA review": "info", Queued: "", likely: "warn", Open: "brand", New: "brand", Medium: "warn",
      Failed: "bad", Suspended: "bad", Locked: "bad", Refunded: "", Degraded: "bad", Urgent: "bad", High: "bad", Low: "" }[s];
    return '<span class="badge badge--dot ' + (m ? "badge--" + m : "") + '">' + esc(s) + "</span>";
  };
  /* generic sortable / selectable / paginated table */
  LS.table = function (host, o) {
    var st = { sort: o.sort || null, dir: o.dir || 1, page: 0, sel: o.sel || {} }, per = o.per || 25;
    function draw() {
      var rows = o.rows().slice();
      if (st.sort) { var col = o.cols.filter(function (c) { return c.key === st.sort; })[0]; rows.sort(function (a, b) { var x = col.sortVal ? col.sortVal(a) : a[st.sort], y = col.sortVal ? col.sortVal(b) : b[st.sort]; return (x > y ? 1 : x < y ? -1 : 0) * st.dir; }); }
      var pages = Math.max(1, Math.ceil(rows.length / per)); if (st.page >= pages) st.page = pages - 1;
      var view = rows.slice(st.page * per, st.page * per + per);
      var allSel = o.select && view.length && view.every(function (r) { return st.sel[r.id]; });
      host.innerHTML = '<div class="table-wrap"><table class="table table--auto' + (o.compact ? " table--compact" : "") + '"><thead><tr>' + (o.select ? '<th class="c-check"><input type="checkbox" class="check" data-all aria-label="Select all on this page"' + (allSel ? " checked" : "") + "></th>" : "") +
        o.cols.map(function (c) { var s = st.sort === c.key; return '<th class="' + (c.cls || "") + '"' + (s ? ' aria-sort="' + (st.dir > 0 ? "ascending" : "descending") + '"' : "") + ">" + (c.sortable === false || !c.key ? esc(c.label) : '<button type="button" data-sort="' + c.key + '">' + esc(c.label) + (s ? (st.dir > 0 ? " ↑" : " ↓") : "") + "</button>") + "</th>"; }).join("") + "</tr></thead><tbody>" +
        (view.length ? view.map(function (r) { return '<tr data-id="' + esc(r.id) + '"' + (st.sel[r.id] ? ' class="is-sel"' : "") + (o.onRow ? ' style="cursor:pointer"' : "") + ">" + (o.select ? '<td class="c-check"><input type="checkbox" data-sel aria-label="Select ' + esc(r.name || r.id) + '"' + (st.sel[r.id] ? " checked" : "") + "></td>" : "") + o.cols.map(function (c, i) { return '<td class="' + (c.cls || "") + (i === 0 ? " c-first" : "") + '" data-label="' + esc(c.label) + '">' + c.render(r) + "</td>"; }).join("") + "</tr>"; }).join("")
          : '<tr><td colspan="' + (o.cols.length + (o.select ? 1 : 0)) + '">' + (o.empty || LS.empty("search", "Nothing here yet", "Try changing your filters.")) + "</td></tr>") +
        "</tbody></table></div>" +
        (rows.length > per || o.alwaysPager ? '<div class="pager"><span class="grow">' + LS.n(st.page * per + 1) + "–" + LS.n(Math.min(rows.length, st.page * per + per)) + " of " + LS.n(rows.length) + '</span><button class="btn btn--secondary btn--sm" type="button" data-pg="-1"' + (st.page ? "" : " disabled") + '>Previous</button><button class="btn btn--secondary btn--sm" type="button" data-pg="1"' + (st.page < pages - 1 ? "" : " disabled") + ">Next</button></div>" : "");
      if (o.after) o.after(st);
    }
    host.addEventListener("click", function (e) {
      var s = e.target.closest("[data-sort]"); if (s) { var k = s.dataset.sort; st.dir = st.sort === k ? -st.dir : 1; st.sort = k; draw(); return; }
      var pg = e.target.closest("[data-pg]"); if (pg) { st.page += +pg.dataset.pg; draw(); host.scrollIntoView({ block: "start", behavior: "smooth" }); return; }
      if (e.target.closest("[data-all]")) { var on = e.target.checked; LS.$$("tbody tr[data-id]", host).forEach(function (tr) { if (on) st.sel[tr.dataset.id] = true; else delete st.sel[tr.dataset.id]; }); draw(); return; }
      if (e.target.closest("[data-sel]")) { var id = e.target.closest("tr").dataset.id; if (e.target.checked) st.sel[id] = true; else delete st.sel[id]; draw(); return; }
      if (e.target.closest("button,a,input,select,label")) return;
      var tr = e.target.closest("tr[data-id]"); if (tr && o.onRow) o.onRow(tr.dataset.id);
    });
    draw();
    return { draw: draw, state: st, clearSel: function () { st.sel = {}; draw(); } };
  };
})();
