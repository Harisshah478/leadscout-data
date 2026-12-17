/* Admin console (prototype). For LeadScout staff: customers, users, revenue, plans, data quality,
   fulfilment, support, privacy requests, audit and platform settings. All figures are SAMPLE data.
   In production every action here is a server call checked against the staff member's role and written to the audit log. */
(function () {
  "use strict";
  var LS = window.LS, $ = LS.$, $$ = LS.$$, esc = LS.esc, D = LS.data, I = LS.icon;
  var staff = { name: "Haris Shah", role: "Super admin", email: "owner@leadscout.example" };
  var A = LS.store("admin") || {};
  A.plans = A.plans || LS.plans.map(function (p) { return { id: p.id, name: p.name, monthly: p.monthly, credits: p.credits || 0, seats: p.seats, live: true }; });
  A.coupons = A.coupons || [{ code: "LAUNCH25", off: 25, uses: 38, limit: 200, ends: "31 Jan 2027", on: true }, { code: "AGENCY10", off: 10, uses: 12, limit: null, ends: "–", on: true }];
  A.flags = A.flags || { signupBonus: 100, bounceDays: 30, exitOffer: true, whatsapp: true, api: true, maintenance: false, selfServeRefund: true, requireMfaStaff: true };
  A.audit = A.audit || D.audit.slice();
  function save() { LS.store("admin", A); }
  function audit(what, icon) { A.audit.unshift({ who: staff.name, what: what, when: "just now", icon: icon || "edit" }); save(); }
  function org(id) { return D.orgs.filter(function (o) { return o.id === id; })[0]; }
  var SAMPLE = '<span class="badge badge--warn" title="Sample data for the prototype">Sample data</span>';

  var views = {};

  /* ---------- overview ---------- */
  views.overview = function (el) {
    var paid = D.orgs.filter(function (o) { return o.mrr > 0 && o.status !== "Suspended"; }), mrr = paid.reduce(function (a, o) { return a + o.mrr; }, 0);
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], rev = [], packs = [];
    months.forEach(function (m, i) { rev.push(Math.round(mrr * (0.25 + i * 0.07))); packs.push(Math.round(mrr * (0.08 + Math.abs(Math.sin(i)) * 0.12))); });
    var mix = {}; D.orgs.forEach(function (o) { mix[o.plan] = (mix[o.plan] || 0) + 1; });
    var pay = {}; D.orders.forEach(function (o) { pay[o.method] = (pay[o.method] || 0) + o.amount; }); var payTot = Object.keys(pay).reduce(function (a, k) { return a + pay[k]; }, 0);
    el.innerHTML = LS.head("Overview", "Platform health at a glance. " + SAMPLE, '<select class="select" style="width:auto" aria-label="Period"><option>Last 30 days</option><option>Last 90 days</option><option>This year</option></select><button class="btn btn--secondary" type="button" id="exp">' + I("download") + "Export</button>") +
      '<div class="kpis">' + LS.kpi("MRR", LS.rs(mrr), LS.delta(12.4) + " vs last month", "chart") + LS.kpi("Paying workspaces", paid.length, LS.delta(8.1) + " · " + D.orgs.length + " total", "building") + LS.kpi("Credits consumed", LS.n(D.orgs.reduce(function (a, o) { return a + o.used30; }, 0)), LS.delta(17.9) + " · 30 days", "coins") + LS.kpi("Free → paid", "14.6%", LS.delta(-1.2) + " · trial cohort", "arrowUp") + "</div>" +
      '<div class="grid-main"><section class="card"><div class="card__hd"><h2 class="grow">Revenue</h2><div class="legend"><span><i class="dot" style="background:var(--brand)"></i>Subscriptions</span><span><i class="dot" style="background:var(--credit)"></i>Packs &amp; lists</span></div></div><div class="card__bd">' + LS.lineChart([{ data: rev, color: "var(--brand)", fill: true }, { data: packs, color: "var(--credit)" }], { labels: months, fmt: function (v) { return v >= 1e6 ? (v / 1e6).toFixed(1) + "M" : Math.round(v / 1e3) + "k"; }, label: "Monthly revenue in rupees" }) + "</div></section>" +
      '<section class="card"><div class="card__hd"><h2 class="grow">Needs attention</h2></div><ul class="list">' +
      '<li><span class="badge badge--bad">Urgent</span><a class="grow" href="#/support">JazzCash payment taken, credits not added</a></li>' +
      '<li><span class="badge badge--bad">Degraded</span><a class="grow" href="#/data">Email verification service slow</a></li>' +
      '<li><span class="badge badge--warn">' + D.orgs.filter(function (o) { return o.status === "Past due"; }).length + '</span><a class="grow" href="#/customers?status=Past%20due">Workspaces past due</a></li>' +
      '<li><span class="badge badge--warn">Due</span><a class="grow" href="#/requests">REQ-1179 due today, in QA</a></li>' +
      '<li><span class="badge badge--brand">New</span><a class="grow" href="#/privacy">1 new opt-out request</a></li></ul></section></div>' +
      '<div class="grid-3"><section class="card"><div class="card__hd"><h2>Signup funnel</h2></div><div class="card__bd funnel">' + [["Visitors", 18400], ["Signed up", 1210], ["Ran a search", 930], ["Unlocked a contact", 702], ["Paid", 177]].map(function (s, i, a) { return '<div class="funnel__step"><span>' + s[0] + '</span><div class="funnel__bar" style="width:' + Math.max(4, s[1] / a[0][1] * 100) + "%;opacity:" + (1 - i * .15) + '"></div><span class="mono">' + LS.n(s[1]) + "</span></div>"; }).join("") + '<p class="hint">Biggest drop: visitor → sign up (6.6%). Test the hero offer.</p></div></section>' +
      '<section class="card"><div class="card__hd"><h2>Plan mix</h2></div><div class="card__bd bars">' + ["Free", "Pay as you go", "Starter", "Growth", "Business"].map(function (p) { var n = mix[p] || 0; return '<div class="bars__row"><span>' + p + '</span><div class="progress"><i style="width:' + n / D.orgs.length * 100 + '%"></i></div><span class="mono">' + n + "</span></div>"; }).join("") + "</div></section>" +
      '<section class="card"><div class="card__hd"><h2>Payment methods</h2></div><div class="card__bd bars">' + Object.keys(pay).sort(function (a, b) { return pay[b] - pay[a]; }).map(function (k) { return '<div class="bars__row"><span>' + esc(k) + '</span><div class="progress progress--ok"><i style="width:' + pay[k] / payTot * 100 + '%"></i></div><span class="mono">' + Math.round(pay[k] / payTot * 100) + "%</span></div>"; }).join("") + "</div></section></div>" +
      '<section class="card"><div class="card__hd"><h2 class="grow">Latest payments</h2><a class="btn btn--ghost btn--sm" href="#/orders">All payments</a></div><div id="lo"></div></section>';
    ordersTable($("#lo", el), function () { return D.orders.slice(0, 6); }, true);
    $("#exp", el).addEventListener("click", function () { LS.toast("Report export queued. You'll get an email with the CSV."); });
  };

  /* ---------- customers (workspaces) ---------- */
  function orgDrawer(id) {
    var o = org(id), users = D.adminUsers.filter(function (u) { return u.orgId === id; });
    var row = function (k, v) { return '<div class="row row--between" style="padding:9px 0;border-bottom:1px solid var(--line)"><span class="muted">' + k + "</span><span>" + v + "</span></div>"; };
    LS.drawer({ label: o.name, head: '<div class="row">' + LS.av(o.name, true, true) + '<div><h2 style="font-size:17px">' + esc(o.name) + '</h2><p class="muted">' + esc(o.plan) + " · " + esc(o.country) + " · " + LS.statusBadge(o.status) + "</p></div></div>",
      body: '<div class="kpis" style="grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px">' + LS.kpi("Credits", LS.n(o.credits)) + LS.kpi("MRR", LS.rs(o.mrr)) + "</div>" + row("Owner", esc(o.owner)) + row("Seats", o.seats) + row("Used (30 days)", LS.n(o.used30) + " credits") + row("Signed up", LS.date(o.signup)) + row("Pays with", esc(o.pay)) + row("Health score", '<span class="row"><span class="progress ' + (o.health < 40 ? "progress--warn" : "progress--ok") + '" style="width:80px"><i style="width:' + o.health + '%"></i></span><b class="mono">' + o.health + "</b></span>") +
        '<h3 style="font-size:13px;margin:18px 0 6px">Members</h3><ul class="list" style="border:1px solid var(--line);border-radius:var(--r)">' + users.map(function (u) { return "<li>" + LS.av(u.name) + '<div class="grow"><b>' + esc(u.name) + '</b><div class="muted" style="font-size:12.5px">' + esc(u.email) + "</div></div>" + esc(u.role) + "</li>"; }).join("") + "</ul>",
      foot: '<button class="btn btn--primary grow" type="button" data-a="credits">' + I("coins") + 'Adjust credits</button><button class="btn btn--secondary" type="button" data-a="more" aria-label="More actions">' + I("dots") + "</button>",
      onOpen: function (d, close) {
        d.querySelector('[data-a="credits"]').addEventListener("click", function () {
          LS.modal({ title: "Adjust credits for " + o.name, desc: "Current balance: " + LS.n(o.credits) + ". Every adjustment is logged with your name and reason.", body: '<div class="stack"><div class="grid-2"><div class="field"><label for="ca">Change</label><input class="input" id="ca" type="number" step="1" placeholder="e.g. 50 or -20"></div><div class="field"><label for="cr">Reason</label><select class="select" id="cr"><option>Bounce refund</option><option>Goodwill</option><option>Payment reconciled</option><option>Correction</option></select></div></div><div class="field"><label for="cn">Note (required)</label><input class="input" id="cn" placeholder="e.g. Ticket T-3021"></div></div>', ok: "Apply",
            onOk: function (m) { var v = parseInt(m.querySelector("#ca").value, 10), n = m.querySelector("#cn").value.trim(); if (!v) { m.querySelector("#ca").setAttribute("aria-invalid", "true"); return false; } if (!n) { m.querySelector("#cn").setAttribute("aria-invalid", "true"); return false; } if (o.credits + v < 0) { LS.toast("That would make the balance negative", { bad: true }); return false; } o.credits += v; audit((v > 0 ? "added " : "removed ") + Math.abs(v) + " credits " + (v > 0 ? "to " : "from ") + o.name + " (" + m.querySelector("#cr").value + ": " + n + ")", "coins"); LS.toast("Balance is now " + LS.n(o.credits)); close(); LS.rerender(); } });
        });
        d.querySelector('[data-a="more"]').addEventListener("click", function () {
          LS.menu(this, [{ text: "View as this customer", icon: "eye", run: function () { audit("started a support view of " + o.name, "eye"); LS.toast("Support view is read-only and logged. Opening…"); } }, { text: "Change plan", icon: "tag", run: function () { location.hash = "#/plans"; close(); } }, { text: "Send password reset to owner", icon: "mail", run: function () { audit("sent password reset to owner of " + o.name, "mail"); LS.toast("Reset email sent"); } }, "-",
            o.status === "Suspended" ? { text: "Reactivate workspace", icon: "refresh", run: function () { o.status = "Active"; audit("reactivated " + o.name, "refresh"); close(); LS.rerender(); LS.toast(o.name + " reactivated"); } }
              : { text: "Suspend workspace", icon: "lock", danger: true, run: function () { LS.modal({ title: "Suspend " + o.name + "?", desc: "Members can't log in or use credits until you reactivate. Billing pauses.", body: '<div class="field"><label for="sr">Reason (shown in audit log)</label><input class="input" id="sr"></div>', ok: "Suspend", danger: true, onOk: function (m) { var r = m.querySelector("#sr").value.trim(); if (!r) { m.querySelector("#sr").setAttribute("aria-invalid", "true"); return false; } o.status = "Suspended"; audit("suspended " + o.name + " (" + r + ")", "lock"); close(); LS.rerender(); LS.toast(o.name + " suspended"); } }); } }]);
        });
      } });
  }
  views.customers = function (el, ctx) {
    var f = { q: "", plan: "", status: ctx.q.get("status") || "" };
    el.innerHTML = LS.head("Customers", "Every workspace on LeadScout. Click one to manage it.", '<button class="btn btn--secondary" type="button" id="cx">' + I("download") + "Export CSV</button>") +
      '<section class="card"><div class="row row--wrap" style="padding:14px;gap:10px"><div class="input-wrap grow" style="min-width:200px">' + I("search") + '<input class="input" id="q" placeholder="Search workspace or owner" aria-label="Search customers" data-primary-search></div><select class="select" id="fp" style="width:auto" aria-label="Plan"><option value="">All plans</option>' + ["Free", "Pay as you go", "Starter", "Growth", "Business"].map(function (p) { return "<option>" + p + "</option>"; }).join("") + '</select><select class="select" id="fs" style="width:auto" aria-label="Status"><option value="">Any status</option>' + ["Active", "Past due", "Suspended"].map(function (s) { return "<option" + (s === f.status ? " selected" : "") + ">" + s + "</option>"; }).join("") + '</select></div><div id="t"></div></section>';
    var t = LS.table($("#t", el), { rows: function () { var q = f.q.toLowerCase(); return D.orgs.filter(function (o) { return (!q || (o.name + " " + o.owner).toLowerCase().indexOf(q) > -1) && (!f.plan || o.plan === f.plan) && (!f.status || o.status === f.status); }); }, onRow: orgDrawer, select: true, sort: "mrr", dir: -1, cols: [
      { key: "name", label: "Workspace", render: function (o) { return '<div class="person">' + LS.av(o.name, true) + "<div><b>" + esc(o.name) + "</b><span>" + esc(o.owner) + "</span></div></div>"; } },
      { key: "plan", label: "Plan", render: function (o) { return '<span class="badge ' + (o.plan === "Business" ? "badge--info" : o.plan === "Growth" ? "badge--brand" : "") + '">' + esc(o.plan) + "</span>"; } },
      { key: "mrr", label: "MRR", cls: "c-num", render: function (o) { return o.mrr ? LS.rs(o.mrr) : '<span class="muted">–</span>'; } },
      { key: "credits", label: "Credits", cls: "c-num hide-sm", render: function (o) { return LS.n(o.credits); } },
      { key: "used30", label: "Used 30d", cls: "c-num hide-sm hide-md", render: function (o) { return LS.n(o.used30); } },
      { key: "health", label: "Health", cls: "hide-sm hide-md", render: function (o) { return '<div class="progress ' + (o.health < 40 ? "progress--warn" : "progress--ok") + '" style="width:70px" title="' + o.health + '"><i style="width:' + o.health + '%"></i></div>'; } },
      { key: "country", label: "Country", cls: "hide-sm hide-md", render: function (o) { return esc(o.country); } },
      { key: "status", label: "Status", render: function (o) { return LS.statusBadge(o.status); } }
    ] });
    $("#q", el).addEventListener("input", LS.debounce(function () { f.q = this.value; t.draw(); }, 150));
    $("#fp", el).addEventListener("change", function () { f.plan = this.value; t.draw(); });
    $("#fs", el).addEventListener("change", function () { f.status = this.value; t.draw(); });
    $("#cx", el).addEventListener("click", function () { LS.toast("Customer export queued"); });
  };

  /* ---------- users ---------- */
  views.users = function (el) {
    var q = "";
    el.innerHTML = LS.head("Users", "Everyone with a login, across all workspaces.") + '<section class="card"><div style="padding:14px"><div class="input-wrap">' + I("search") + '<input class="input" id="q" placeholder="Search name, email or workspace" aria-label="Search users" data-primary-search></div></div><div id="t"></div></section>';
    var t = LS.table($("#t", el), { rows: function () { var s = q.toLowerCase(); return D.adminUsers.filter(function (u) { return !s || (u.name + u.email + u.org).toLowerCase().indexOf(s) > -1; }); }, cols: [
      { key: "name", label: "User", render: function (u) { return '<div class="person">' + LS.av(u.name) + "<div><b>" + esc(u.name) + "</b><span>" + esc(u.email) + "</span></div></div>"; } },
      { key: "org", label: "Workspace", cls: "hide-sm", render: function (u) { return esc(u.org); } },
      { key: "role", label: "Role", render: function (u) { return esc(u.role); } },
      { key: "mfa", label: "2FA", cls: "hide-sm", render: function (u) { return u.mfa ? LS.statusBadge("Active") : '<span class="badge">Off</span>'; } },
      { key: "last", label: "Last seen", cls: "hide-sm", render: function (u) { return LS.ago(u.last); } },
      { key: "status", label: "Status", render: function (u) { return LS.statusBadge(u.status); } },
      { key: "x", label: "", sortable: false, cls: "c-num", render: function (u) { return '<button class="btn btn--ghost btn--icon btn--sm" type="button" data-um="' + u.id + '" aria-label="Actions for ' + esc(u.name) + '">' + I("dots") + "</button>"; } }
    ] });
    $("#q", el).addEventListener("input", LS.debounce(function () { q = this.value; t.draw(); }, 150));
    $("#t", el).addEventListener("click", function (e) {
      var b = e.target.closest("[data-um]"); if (!b) return; var u = D.adminUsers.filter(function (x) { return x.id === b.dataset.um; })[0];
      LS.menu(b, [{ text: "Send password reset", icon: "mail", run: function () { audit("sent password reset to " + u.email, "mail"); LS.toast("Reset sent"); } }, { text: u.mfa ? "Reset 2FA" : "Require 2FA", icon: "shield", run: function () { audit((u.mfa ? "reset 2FA for " : "required 2FA for ") + u.email, "shield"); LS.toast("Done"); } }, { text: "Sign out of all devices", icon: "logout", run: function () { audit("revoked sessions for " + u.email, "logout"); LS.toast("Sessions revoked"); } }, "-",
        u.status === "Locked" || u.status === "Suspended" ? { text: "Unlock account", icon: "refresh", run: function () { u.status = "Active"; audit("unlocked " + u.email, "refresh"); t.draw(); } } : { text: "Lock account", icon: "lock", danger: true, run: function () { LS.confirm("Lock " + u.name + "?", "They're signed out and can't log in until unlocked.", "Lock account", function () { u.status = "Locked"; audit("locked " + u.email, "lock"); t.draw(); LS.toast("Account locked", { undo: function () { u.status = "Active"; t.draw(); } }); }, true); } }]);
    });
  };

  /* ---------- orders & payments ---------- */
  function ordersTable(host, rows, compact) {
    return LS.table(host, { rows: rows, compact: compact, cols: [
      { key: "id", label: "Invoice", render: function (o) { return '<span class="mono">' + esc(o.id) + "</span>"; } },
      { key: "org", label: "Customer", render: function (o) { return esc(o.org); } },
      { key: "kind", label: "Type", cls: "hide-sm", render: function (o) { return esc(o.kind); } },
      { key: "method", label: "Method", cls: "hide-sm", render: function (o) { return esc(o.method); } },
      { key: "amount", label: "Amount", cls: "c-num", render: function (o) { return LS.rs(o.amount); } },
      { key: "ts", label: "Date", cls: "hide-sm hide-md", render: function (o) { return LS.date(o.ts); } },
      { key: "status", label: "Status", render: function (o) { return LS.statusBadge(o.status); } },
      { key: "x", label: "", sortable: false, cls: "c-num", render: function (o) { return compact ? "" : '<button class="btn btn--ghost btn--icon btn--sm" type="button" data-om="' + o.id + '" aria-label="Actions for ' + o.id + '">' + I("dots") + "</button>"; } }
    ] });
  }
  views.orders = function (el) {
    var st = "", tot = D.orders.filter(function (o) { return o.status === "Paid"; }).reduce(function (a, o) { return a + o.amount; }, 0);
    el.innerHTML = LS.head("Payments", "Subscriptions, credit packs and done-for-you orders. " + SAMPLE) +
      '<div class="kpis">' + LS.kpi("Collected", LS.rs(tot), "last 40 payments", "coins") + LS.kpi("Failed", D.orders.filter(function (o) { return o.status === "Failed"; }).length, '<button class="link-btn" type="button" id="retry">Retry all</button>', "x") + LS.kpi("Pending", D.orders.filter(function (o) { return o.status === "Pending"; }).length, "bank transfers to reconcile", "clock") + LS.kpi("Refunded", D.orders.filter(function (o) { return o.status === "Refunded"; }).length, "", "refresh") + "</div>" +
      '<section class="card"><div class="tabs" role="tablist" id="ot" style="padding:0 14px">' + ["All", "Paid", "Pending", "Failed", "Refunded"].map(function (s, i) { return '<button role="tab" aria-selected="' + !i + '" data-s="' + (i ? s : "") + '">' + s + "</button>"; }).join("") + '</div><div id="t"></div></section>';
    var t = ordersTable($("#t", el), function () { return D.orders.filter(function (o) { return !st || o.status === st; }); });
    $("#ot", el).addEventListener("click", function (e) { var b = e.target.closest("[data-s]"); if (!b) return; st = b.dataset.s; $$("[role=tab]", this).forEach(function (x) { x.setAttribute("aria-selected", x === b); }); t.draw(); });
    $("#retry", el).addEventListener("click", function () { LS.toast("Retrying failed charges with the provider…"); });
    $("#t", el).addEventListener("click", function (e) {
      var b = e.target.closest("[data-om]"); if (!b) return; var o = D.orders.filter(function (x) { return x.id === b.dataset.om; })[0];
      LS.menu(b, [{ text: "Download invoice", icon: "file", run: function () { LS.toast("Invoice PDF generated"); } }, o.status === "Pending" ? { text: "Mark bank transfer received", icon: "check", run: function () { o.status = "Paid"; audit("reconciled " + o.id + " (" + LS.rs(o.amount) + ")", "check"); t.draw(); } } : { text: "Resend receipt", icon: "mail", run: function () { LS.toast("Receipt resent"); } }, "-",
        o.status === "Paid" ? { text: "Refund…", icon: "refresh", danger: true, run: function () { LS.modal({ title: "Refund " + o.id + "?", desc: LS.rs(o.amount) + " to " + esc(o.org) + " via " + esc(o.method) + ". Credits from this payment are removed.", body: '<div class="field"><label for="rr">Reason</label><select class="select" id="rr"><option>Customer request</option><option>Duplicate charge</option><option>Data quality complaint</option></select></div>', ok: "Refund " + LS.rs(o.amount), danger: true, onOk: function (m) { o.status = "Refunded"; audit("refunded " + o.id + " " + LS.rs(o.amount) + " (" + m.querySelector("#rr").value + ")", "refresh"); t.draw(); LS.toast("Refund sent to provider"); } }); } } : { label: "No refund available" }]);
    });
  };

  /* ---------- plans, pricing & coupons ---------- */
  views.plans = function (el) {
    el.innerHTML = LS.head("Plans & pricing", "Changes apply to new subscriptions. Existing customers keep their price until renewal.", '<button class="btn btn--primary" type="button" id="pub">' + I("check") + "Publish changes</button>") +
      '<div class="callout callout--info">' + I("help") + "<span>These are the proposed launch prices. Rs 0.50 per credit (Rs 1 = 2 credits) is the pay-as-you-go anchor from the current site.</span></div>" +
      '<section class="card"><div class="card__hd"><h2>Plans</h2></div><div class="table-wrap"><table class="table"><thead><tr><th>Plan</th><th>Price / month (Rs)</th><th>Credits / month</th><th>Seats</th><th>Per credit</th><th>Live</th></tr></thead><tbody id="pt"></tbody></table></div></section>' +
      '<section class="card"><div class="card__hd"><h2 class="grow">Coupons</h2><button class="btn btn--secondary btn--sm" type="button" id="nc">' + I("plus", "ico--sm") + 'New coupon</button></div><div id="ct"></div></section>' +
      '<section class="card"><div class="card__hd"><h2>Credit packs</h2></div><ul class="list">' + LS.packs.map(function (k) { return "<li><b class=\"mono\">" + LS.rs(k.rs) + '</b><span class="grow">' + LS.n(k.credits) + " credits" + (k.bonus ? " · " + esc(k.bonus) : "") + '</span><span class="muted mono">Rs ' + (k.rs / k.credits).toFixed(2) + "/credit</span></li>"; }).join("") + "</ul></section>";
    function plans() {
      $("#pt", el).innerHTML = A.plans.map(function (p, i) { var fixed = p.id === "free" || p.id === "payg"; return "<tr><td><b>" + esc(p.name) + "</b></td><td>" + (fixed ? '<span class="muted">' + (p.id === "free" ? "0" : "Packs") + "</span>" : '<input class="input input--sm mono" type="number" min="0" step="100" data-p="' + i + '" data-k="monthly" value="' + p.monthly + '" aria-label="' + esc(p.name) + ' price" style="width:120px">') + "</td><td>" + (p.id === "payg" ? '<span class="muted">–</span>' : '<input class="input input--sm mono" type="number" min="0" step="100" data-p="' + i + '" data-k="credits" value="' + p.credits + '" aria-label="' + esc(p.name) + ' credits" style="width:120px">') + "</td><td>" + p.seats + '</td><td class="mono">' + (p.monthly && p.credits ? "Rs " + (p.monthly / p.credits).toFixed(2) : p.id === "payg" ? "Rs 0.50" : "–") + '</td><td><label class="switch"><input type="checkbox" data-live="' + i + '"' + (p.live ? " checked" : "") + '><i></i><span class="sr-only">' + esc(p.name) + " live</span></label></td></tr>"; }).join("");
    }
    plans();
    var dirty = false;
    $("#pt", el).addEventListener("change", function (e) { var inp = e.target.closest("[data-p]"); if (inp) { var p = A.plans[+inp.dataset.p], v = Math.max(0, +inp.value || 0); if (inp.dataset.k === "monthly" && p.credits && v / p.credits > 0.5) { LS.toast("Careful: that's more per credit than pay as you go (Rs 0.50)", { bad: true }); } p[inp.dataset.k] = v; dirty = true; plans(); } var l = e.target.closest("[data-live]"); if (l) { A.plans[+l.dataset.live].live = l.checked; dirty = true; } });
    $("#pub", el).addEventListener("click", function () { if (!dirty) return LS.toast("No changes to publish"); LS.confirm("Publish pricing changes?", "New prices show on the pricing page and checkout right away. Existing subscribers are not affected until renewal.", "Publish", function () { save(); audit("published pricing changes", "tag"); dirty = false; LS.toast("Pricing published"); }); });
    var ct = LS.table($("#ct", el), { rows: function () { return A.coupons.map(function (c) { c.id = c.code; return c; }); }, compact: true, cols: [
      { key: "code", label: "Code", render: function (c) { return '<span class="mono"><b>' + esc(c.code) + "</b></span>"; } }, { key: "off", label: "Discount", render: function (c) { return c.off + "%"; } }, { key: "uses", label: "Used", cls: "c-num", render: function (c) { return c.uses + (c.limit ? " / " + c.limit : ""); } }, { key: "ends", label: "Ends", cls: "hide-sm", render: function (c) { return esc(c.ends); } },
      { key: "on", label: "Active", sortable: false, render: function (c) { return '<label class="switch"><input type="checkbox" data-c="' + esc(c.code) + '"' + (c.on ? " checked" : "") + '><i></i><span class="sr-only">Active</span></label>'; } }] });
    $("#ct", el).addEventListener("change", function (e) { var c = e.target.closest("[data-c]"); if (!c) return; var cp = A.coupons.filter(function (x) { return x.code === c.dataset.c; })[0]; cp.on = c.checked; save(); audit((cp.on ? "enabled" : "disabled") + " coupon " + cp.code, "gift"); });
    $("#nc", el).addEventListener("click", function () { LS.modal({ title: "New coupon", body: '<div class="stack"><div class="grid-2"><div class="field"><label for="cc">Code</label><input class="input mono" id="cc" maxlength="20" placeholder="SUMMER20"></div><div class="field"><label for="co">% off</label><input class="input" id="co" type="number" min="1" max="90" value="20"></div></div><div class="grid-2"><div class="field"><label for="cl">Max uses</label><input class="input" id="cl" type="number" min="1" placeholder="Unlimited"></div><div class="field"><label for="ce">Ends</label><input class="input" id="ce" type="date"></div></div></div>', ok: "Create coupon",
      onOk: function (m) { var code = m.querySelector("#cc").value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ""); if (!code) { m.querySelector("#cc").setAttribute("aria-invalid", "true"); return false; } if (A.coupons.some(function (c) { return c.code === code; })) { LS.toast("That code already exists", { bad: true }); return false; } A.coupons.unshift({ code: code, off: Math.min(90, Math.max(1, +m.querySelector("#co").value || 10)), uses: 0, limit: +m.querySelector("#cl").value || null, ends: m.querySelector("#ce").value || "–", on: true }); save(); audit("created coupon " + code, "gift"); ct.draw(); LS.toast("Coupon " + code + " created"); } }); });
  };

  /* ---------- data quality ---------- */
  views.data = function (el) {
    var cov = [["Pakistan", 642000], ["United Arab Emirates", 214000], ["Saudi Arabia", 131000], ["United Kingdom", 98000], ["United States", 87000], ["Qatar", 41000]], max = cov[0][1];
    el.innerHTML = LS.head("Data quality", "Sources, freshness, accuracy and coverage. " + SAMPLE, '<button class="btn btn--secondary" type="button" id="rv">' + I("refresh") + "Re-verify stale records</button>") +
      '<div class="kpis">' + LS.kpi("Records", "1.24M", LS.delta(3.2) + " this month", "db") + LS.kpi("Verified ≤ 90 days", "87.4%", LS.delta(1.1), "shield") + LS.kpi("Bounce rate (reported)", "3.2%", LS.delta(-.4, false) + " lower is better", "mail") + LS.kpi("Opt-outs suppressed", "1,906", "all time", "lock") + "</div>" +
      '<div class="grid-main"><section class="card"><div class="card__hd"><h2>Sources</h2></div><div id="src"></div></section><section class="card"><div class="card__hd"><h2>Coverage by country</h2></div><div class="card__bd bars">' + cov.map(function (c) { return '<div class="bars__row"><span>' + esc(c[0]) + '</span><div class="progress"><i style="width:' + c[1] / max * 100 + '%"></i></div><span class="mono">' + Math.round(c[1] / 1e3) + "k</span></div>"; }).join("") + '<p class="hint">Gap to fill next: Saudi Arabia, procurement roles.</p></div></section></div>';
    LS.table($("#src", el), { rows: function () { return D.sources.map(function (s, i) { s.id = "s" + i; return s; }); }, cols: [
      { key: "name", label: "Source", render: function (s) { return "<b>" + esc(s.name) + "</b>"; } }, { key: "records", label: "Records", cls: "c-num", render: function (s) { return s.records ? LS.n(s.records) : "–"; } },
      { key: "fresh", label: "Avg age", cls: "c-num hide-sm", render: function (s) { return s.fresh + "d"; } }, { key: "accuracy", label: "Accuracy", cls: "c-num", render: function (s) { return s.accuracy + "%"; } }, { key: "status", label: "Status", render: function (s) { return LS.statusBadge(s.status); } }] });
    $("#rv", el).addEventListener("click", function () { LS.confirm("Re-verify 64,000 stale records?", "Runs in the background over about 6 hours and uses verification-service quota.", "Start job", function () { audit("started re-verification of stale records", "refresh"); LS.toast("Re-verification job queued"); }); });
  };

  /* ---------- fulfilment queue (done-for-you) ---------- */
  views.requests = function (el) {
    el.innerHTML = LS.head("Done-for-you queue", "Custom list orders from customers. Promise: delivered in 1–2 business days.") + '<section class="card" id="t"></section>';
    var t = LS.table($("#t", el), { rows: function () { return D.requests; }, cols: [
      { key: "id", label: "Request", render: function (r) { return '<span class="mono">' + r.id + "</span><div class=\"muted\" style=\"font-size:12.5px\">" + esc(r.org) + "</div>"; } },
      { key: "what", label: "Audience", render: function (r) { return '<span style="display:block;max-width:340px">' + esc(r.what) + "</span>"; } },
      { key: "count", label: "Size", cls: "c-num hide-sm", render: function (r) { return LS.n(r.count); } },
      { key: "due", label: "Due", cls: "hide-sm", render: function (r) { return r.due < 0 ? '<span class="muted">done</span>' : r.due === 0 ? '<span class="badge badge--bad">Today</span>' : "in " + r.due + "d"; } },
      { key: "owner", label: "Owner", cls: "hide-sm", render: function (r) { return '<select class="select input--sm" data-own="' + r.id + '" aria-label="Owner" style="width:auto">' + ["Unassigned", "Data team A", "Data team B"].map(function (o) { return "<option" + (o === r.owner ? " selected" : "") + ">" + o + "</option>"; }).join("") + "</select>"; } },
      { key: "progress", label: "Progress", render: function (r) { return '<div style="min-width:110px">' + LS.statusBadge(r.status) + '<div class="progress" style="margin-top:6px"><i style="width:' + r.progress + '%"></i></div></div>'; } },
      { key: "x", label: "", sortable: false, cls: "c-num", render: function (r) { return r.status === "Delivered" ? "" : '<button class="btn btn--secondary btn--sm" type="button" data-adv="' + r.id + '">Advance</button>'; } }
    ] });
    var flow = ["Queued", "Sourcing", "Verifying", "QA review", "Delivered"];
    $("#t", el).addEventListener("click", function (e) { var b = e.target.closest("[data-adv]"); if (!b) return; var r = D.requests.filter(function (x) { return x.id === b.dataset.adv; })[0], i = flow.indexOf(r.status); r.status = flow[i + 1]; r.progress = [0, 40, 75, 95, 100][i + 1]; if (r.status === "Delivered") r.due = -1; audit("moved " + r.id + " to " + r.status, "inbox"); t.draw(); LS.toast(r.id + " → " + r.status + (r.status === "Delivered" ? ". Customer notified." : "")); });
    $("#t", el).addEventListener("change", function (e) { var s = e.target.closest("[data-own]"); if (!s) return; var r = D.requests.filter(function (x) { return x.id === s.dataset.own; })[0]; r.owner = s.value; audit("assigned " + r.id + " to " + r.owner, "user"); LS.toast("Assigned to " + r.owner); });
  };

  /* ---------- support ---------- */
  views.support = function (el) {
    el.innerHTML = LS.head("Support inbox", "Customer tickets. Target: first reply within 4 business hours.") +
      '<div class="kpis">' + LS.kpi("Open", D.tickets.filter(function (t) { return t.status === "Open"; }).length, "", "inbox") + LS.kpi("First reply (median)", "1h 52m", LS.delta(-8, false), "clock") + LS.kpi("CSAT", "94%", "last 30 days", "star") + LS.kpi("Refund requests", D.tickets.filter(function (t) { return t.tag === "Refund"; }).length, "bounce-backs", "refresh") + "</div><section class=\"card\" id=\"t\"></section>";
    LS.table($("#t", el), { rows: function () { return D.tickets; }, onRow: function (id) {
      var tk = D.tickets.filter(function (x) { return x.id === id; })[0];
      LS.drawer({ label: tk.subject, head: '<p class="mono muted">' + tk.id + " · " + esc(tk.org) + '</p><h2 style="font-size:17px">' + esc(tk.subject) + "</h2>",
        body: '<div class="row row--wrap" style="margin-bottom:14px">' + LS.statusBadge(tk.pri) + LS.statusBadge(tk.status) + '<span class="badge">' + esc(tk.tag) + '</span></div><div class="callout" style="margin-bottom:14px"><span>Hi, I unlocked contacts yesterday and some emails bounced. Can I get the credits back? Thanks.</span></div><div class="field"><label for="rp">Reply</label><textarea class="textarea" id="rp">Hi, thanks for flagging this. I\'ve returned the credits for the bounced emails to your balance and queued those contacts for re-verification.</textarea></div><div class="row" style="margin-top:10px;gap:6px"><button class="btn btn--secondary btn--sm" type="button" data-macro>Insert macro</button><button class="btn btn--secondary btn--sm" type="button" data-refund>Refund 6 credits</button></div>',
        foot: '<button class="btn btn--primary grow" type="button" data-send>Send and solve</button><button class="btn btn--secondary" type="button" data-pend>Send, keep pending</button>',
        onOpen: function (d, close) {
          d.querySelector("[data-send]").addEventListener("click", function () { tk.status = "Solved"; audit("replied to and solved " + tk.id, "inbox"); close(); LS.rerender(); LS.toast("Reply sent. Ticket solved."); });
          d.querySelector("[data-pend]").addEventListener("click", function () { tk.status = "Pending"; close(); LS.rerender(); LS.toast("Reply sent"); });
          d.querySelector("[data-refund]").addEventListener("click", function () { audit("refunded 6 credits to " + tk.org + " for " + tk.id, "coins"); LS.toast("6 credits returned to " + tk.org); });
          d.querySelector("[data-macro]").addEventListener("click", function () { LS.menu(this, ["Bounce refund", "How to add a teammate", "JazzCash reconciliation", "Invoice with NTN"].map(function (m) { return { text: m, icon: "file", run: function () { LS.toast("Macro “" + m + "” inserted"); } }; })); });
        } });
    }, cols: [
      { key: "id", label: "Ticket", render: function (t) { return '<span class="mono">' + t.id + "</span>"; } }, { key: "subject", label: "Subject", render: function (t) { return "<b style=\"font-weight:550\">" + esc(t.subject) + '</b><div class="muted" style="font-size:12.5px">' + esc(t.org) + "</div>"; } },
      { key: "tag", label: "Tag", cls: "hide-sm", render: function (t) { return '<span class="badge">' + esc(t.tag) + "</span>"; } }, { key: "pri", label: "Priority", render: function (t) { return LS.statusBadge(t.pri); } }, { key: "age", label: "Age", cls: "hide-sm", render: function (t) { return t.age < 24 ? t.age + "h" : Math.round(t.age / 24) + "d"; } }, { key: "status", label: "Status", render: function (t) { return LS.statusBadge(t.status); } }] });
  };

  /* ---------- privacy requests (opt-out / access / deletion) ---------- */
  views.privacy = function (el) {
    el.innerHTML = LS.head("Privacy requests", "Opt-outs, access and deletion requests from people in the database. Respond within 30 days.") + '<div class="callout callout--info">' + I("shield") + "<span>Completing an opt-out suppresses the email and phone across every workspace and future imports.</span></div><section class=\"card\" id=\"t\"></section>";
    var t = LS.table($("#t", el), { rows: function () { return D.privacy; }, cols: [
      { key: "id", label: "Request", render: function (r) { return '<span class="mono">' + r.id + "</span>"; } }, { key: "type", label: "Type", render: function (r) { return esc(r.type); } }, { key: "who", label: "Person", render: function (r) { return '<span class="mono">' + esc(r.who) + "</span>"; } },
      { key: "due", label: "Due", render: function (r) { return r.status === "Done" ? '<span class="muted">–</span>' : '<span class="' + (r.due < 7 ? "badge badge--bad" : "") + '">' + r.due + " days</span>"; } }, { key: "status", label: "Status", render: function (r) { return LS.statusBadge(r.status); } },
      { key: "x", label: "", sortable: false, cls: "c-num", render: function (r) { return r.status === "Done" ? "" : '<button class="btn btn--secondary btn--sm" type="button" data-done="' + r.id + '">Complete</button>'; } }] });
    $("#t", el).addEventListener("click", function (e) { var b = e.target.closest("[data-done]"); if (!b) return; var r = D.privacy.filter(function (x) { return x.id === b.dataset.done; })[0]; LS.confirm("Complete " + r.id + "?", r.type === "Deletion" ? "Deletes the record and adds it to the suppression list. This can't be undone." : r.type === "Opt-out" ? "Suppresses this person across all workspaces." : "Emails the person a copy of the data we hold.", "Complete request", function () { r.status = "Done"; audit("completed " + r.type.toLowerCase() + " " + r.id, "shield"); t.draw(); LS.toast(r.id + " completed. Requester notified."); }, r.type === "Deletion"); });
  };

  /* ---------- audit log ---------- */
  views.audit = function (el) {
    el.innerHTML = LS.head("Audit log", "Every staff and system action. Read-only, kept for 2 years.", '<button class="btn btn--secondary" type="button" id="ax">' + I("download") + "Export</button>") + '<section class="card"><ul class="list">' + A.audit.map(function (a) { return "<li>" + '<span class="avatar avatar--sq" style="background:var(--surface-2);color:var(--text-2)">' + I(a.icon || "edit", "ico--sm") + '</span><div class="grow"><b>' + esc(a.who) + "</b> " + esc(a.what) + '</div><span class="muted" style="font-size:12.5px;white-space:nowrap">' + esc(a.when) + "</span></li>"; }).join("") + "</ul></section>";
    $("#ax", el).addEventListener("click", function () { LS.toast("Audit export queued"); });
  };

  /* ---------- staff & roles ---------- */
  views.staff = function (el) {
    var team = [["Haris Shah", "Super admin", 0], ["Ayesha Malik", "Billing", 1], ["Bilal Ahmed", "Support", 0], ["Sana Qureshi", "Data ops", 2]];
    var perms = [["View customers", 1, 1, 1, 1], ["Adjust credits", 1, 1, 1, 0], ["Refund payments", 1, 1, 0, 0], ["Edit plans & coupons", 1, 1, 0, 0], ["Suspend workspaces", 1, 0, 0, 0], ["Complete privacy requests", 1, 0, 1, 1], ["Manage data sources", 1, 0, 0, 1], ["Platform settings", 1, 0, 0, 0]];
    el.innerHTML = LS.head("Staff & roles", "Who can do what in this console. Least privilege by default.", '<button class="btn btn--primary" type="button" id="is">' + I("plus") + "Invite staff</button>") +
      '<section class="card"><ul class="list">' + team.map(function (s) { return "<li>" + LS.av(s[0]) + '<div class="grow"><b>' + esc(s[0]) + '</b><div class="muted" style="font-size:12.5px">Last active ' + LS.ago(s[2]) + '</div></div><span class="badge badge--brand">' + esc(s[1]) + "</span>" + LS.statusBadge("Active") + "</li>"; }).join("") + "</ul></section>" +
      '<section class="card"><div class="card__hd"><h2>Permissions</h2></div><div class="table-wrap"><table class="table table--compact"><thead><tr><th>Permission</th><th>Super admin</th><th>Billing</th><th>Support</th><th>Data ops</th></tr></thead><tbody>' + perms.map(function (r) { return "<tr><td>" + r[0] + "</td>" + r.slice(1).map(function (v) { return "<td>" + (v ? '<span style="color:var(--ok)">' + I("check", "ico--sm") + "</span>" : '<span class="muted">–</span>') + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div></section>";
    $("#is", el).addEventListener("click", function () { LS.modal({ title: "Invite staff member", body: '<div class="stack"><div class="field"><label for="se">Work email</label><input class="input" id="se" type="email"></div><div class="field"><label for="sr">Role</label><select class="select" id="sr"><option>Support</option><option>Billing</option><option>Data ops</option><option>Super admin</option></select></div><p class="hint">Staff must turn on two-factor before their first sign-in.</p></div>', ok: "Send invite", onOk: function (m) { var e = m.querySelector("#se").value.trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) { m.querySelector("#se").setAttribute("aria-invalid", "true"); return false; } audit("invited " + e + " as " + m.querySelector("#sr").value, "users"); LS.toast("Invite sent"); } }); });
  };

  /* ---------- platform settings / feature flags ---------- */
  views.settings = function (el) {
    var F = A.flags;
    var sw = function (k, t, d) { return '<label class="switch" style="align-items:flex-start"><input type="checkbox" data-f="' + k + '"' + (F[k] ? " checked" : "") + "><i style=\"margin-top:2px\"></i><span><b>" + t + '</b><br><span class="muted" style="font-size:13px">' + d + "</span></span></label>"; };
    el.innerHTML = LS.head("Platform settings", "Business rules and feature switches. Every change is logged.") +
      '<div class="grid-2"><section class="card"><div class="card__hd"><h2>Growth levers</h2></div><div class="card__bd stack"><div class="field"><label for="sb">Sign-up bonus credits</label><input class="input" id="sb" type="number" min="0" max="1000" value="' + F.signupBonus + '"><span class="hint">Currently promised on the website as 100. Change the site copy too.</span></div>' + sw("exitOffer", "Exit-intent sample offer", "Offer a free 25-contact sample when visitors try to leave.") + sw("selfServeRefund", "Self-serve bounce refunds", "Customers can return a bounced contact's credit themselves.") + '<div class="field"><label for="bd">Bounce refund window (days)</label><input class="input" id="bd" type="number" min="1" max="90" value="' + F.bounceDays + '"></div></div></section>' +
      '<section class="card"><div class="card__hd"><h2>Features</h2></div><div class="card__bd stack">' + sw("whatsapp", "WhatsApp number flag", "Show the WhatsApp badge on mobile numbers.") + sw("api", "Public API", "Allow Growth and Business keys to call the API.") + sw("requireMfaStaff", "Require 2FA for staff", "Staff can't open the console without two-factor.") + sw("maintenance", "Maintenance mode", "Shows a banner and pauses unlocks and payments.") + "</div></section></div>" +
      '<section class="card"><div class="card__hd"><h2>Payment providers</h2></div><ul class="list">' + [["Card (hosted checkout)", "Connected"], ["JazzCash", "Connected"], ["Easypaisa", "Connected"], ["Bank transfer (manual reconcile)", "Active"]].map(function (p) { return "<li>" + I("card") + '<b class="grow">' + p[0] + "</b>" + LS.statusBadge(p[1]) + '<button class="btn btn--ghost btn--sm" type="button">Configure</button></li>'; }).join("") + '</ul><div class="card__ft"><span class="hint">Prototype: providers are not wired. Keys live in server environment variables, never in this page.</span></div></section>';
    el.addEventListener("change", function (e) {
      var f = e.target.closest("[data-f]");
      if (f) { var k = f.dataset.f; if (k === "maintenance" && f.checked) { f.checked = false; LS.confirm("Turn on maintenance mode?", "Customers can still log in and search, but unlocks and payments pause until you turn it off.", "Turn on", function () { F.maintenance = true; save(); audit("turned ON maintenance mode", "toggle"); LS.rerender(); }, true); return; } F[k] = f.checked; save(); audit((f.checked ? "enabled " : "disabled ") + k, "toggle"); LS.toast("Saved"); }
      if (e.target.id === "sb") { F.signupBonus = Math.max(0, +e.target.value || 0); save(); audit("set sign-up bonus to " + F.signupBonus, "gift"); LS.toast("Sign-up bonus saved"); }
      if (e.target.id === "bd") { F.bounceDays = Math.max(1, +e.target.value || 30); save(); audit("set bounce refund window to " + F.bounceDays + " days", "refresh"); LS.toast("Saved"); }
    });
  };

  LS.shell({
    home: "#/overview", tag: "Admin", user: staff, crumbRoot: "Admin", titleSuffix: "LeadScout Admin", defaultRoute: "overview", views: views, navLabel: "Admin",
    banner: A.flags.maintenance ? '<div class="banner" style="background:var(--bad)"><b>Maintenance mode is on.</b> Unlocks and payments are paused for customers.</div>' : "",
    nav: [{ id: "overview", text: "Overview", icon: "chart" }, { group: "Customers" }, { id: "customers", text: "Customers", icon: "building" }, { id: "users", text: "Users", icon: "users" }, { id: "support", text: "Support inbox", icon: "inbox", badge: String(D.tickets.filter(function (t) { return t.status === "Open"; }).length), badgeCls: "badge--bad" },
      { group: "Revenue" }, { id: "orders", text: "Payments", icon: "card" }, { id: "plans", text: "Plans & pricing", icon: "tag" },
      { group: "Data" }, { id: "data", text: "Data quality", icon: "db" }, { id: "requests", text: "Fulfilment queue", icon: "layers", badge: String(D.requests.filter(function (r) { return r.status !== "Delivered"; }).length) }, { id: "privacy", text: "Privacy requests", icon: "shield" },
      { group: "System" }, { id: "audit", text: "Audit log", icon: "activity" }, { id: "staff", text: "Staff & roles", icon: "lock" }, { id: "settings", text: "Platform settings", icon: "sliders" }],
    bottom: [{ id: "overview", text: "Overview", icon: "chart" }, { id: "customers", text: "Customers", icon: "building" }, { id: "support", text: "Support", icon: "inbox" }, { id: "orders", text: "Payments", icon: "card" }],
    foot: '<div class="meter"><div class="meter__top"><span>Signed in as</span></div><b>' + esc(staff.name) + '</b><div class="muted" style="font-size:12.5px">' + esc(staff.role) + '</div><a class="btn btn--secondary btn--sm btn--block" href="app.html">Open customer app</a></div>',
    goKeys: { h: "overview", c: "customers", u: "users", p: "orders", s: "support", d: "data" },
    shortcuts: [["g then c", "Customers"], ["g then p", "Payments"], ["g then s", "Support"]],
    meMenu: function () { return [{ label: staff.email }, { text: "Customer app", icon: "home", href: "app.html" }, { text: "Marketing site", icon: "globe", href: "index.html" }, "-", { text: "Log out", icon: "logout", run: function () { location.href = "login.html"; } }]; },
    notifications: function () { LS.drawer({ label: "Alerts", head: '<h2 style="font-size:17px">Alerts</h2>', body: '<ul class="timeline">' + A.audit.slice(0, 6).map(function (a) { return "<li>" + esc(a.who + " " + a.what) + "<small>" + esc(a.when) + "</small></li>"; }).join("") + "</ul>" }); },
    commands: function () {
      var c = [["overview", "Overview"], ["customers", "Customers"], ["users", "Users"], ["support", "Support inbox"], ["orders", "Payments"], ["plans", "Plans & pricing"], ["data", "Data quality"], ["requests", "Done-for-you queue"], ["privacy", "Privacy requests"], ["audit", "Audit log"], ["staff", "Staff & roles"], ["settings", "Platform settings"]].map(function (x) { return { group: "Go to", text: x[1], run: function () { location.hash = "#/" + x[0]; } }; });
      D.orgs.forEach(function (o) { c.push({ group: "Customers", text: o.name, icon: "building", run: function () { location.hash = "#/customers"; setTimeout(function () { orgDrawer(o.id); }, 50); } }); });
      return c;
    }
  });
})();
