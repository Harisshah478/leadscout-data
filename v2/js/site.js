/* Marketing pages: hydration, nav, live demo search, sticky CTA, exit-intent offer, pricing page. */
(function () {
  "use strict";
  var LS = window.LS, $ = LS.$, $$ = LS.$$, esc = LS.esc;

  /* ---------- hydrate icons / logos / avatars / theme toggle ---------- */
  LS.hydrate = function (root) {
    $$("[data-i]", root).forEach(function (el) { if (!el.firstElementChild || el.firstElementChild.tagName !== "svg") el.insertAdjacentHTML("afterbegin", LS.icon(el.getAttribute("data-i"))); });
    $$("[data-logo]", root).forEach(function (el) { el.innerHTML = LS.logo(); });
    $$("[data-av]", root).forEach(function (el) { el.outerHTML = LS.av(el.getAttribute("data-av"), false, el.hasAttribute("data-lg")); });
    $$("[data-theme-toggle]", root).forEach(function (b) {
      var draw = function () { b.innerHTML = LS.icon(LS.theme() === "dark" ? "sun" : "moon"); };
      draw(); b.addEventListener("click", function () { LS.toggleTheme(); draw(); });
    });
  };
  LS.hydrate(document);

  /* ---------- nav ---------- */
  var nav = $("#snav");
  if (nav) {
    var onScroll = function () { nav.classList.toggle("is-scrolled", scrollY > 8); var s = $("#sticky-cta"); if (s) s.classList.toggle("is-on", scrollY > 640); };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    var mb = $("#mnav-btn"), mn = $("#mnav");
    if (mb) {
      mb.innerHTML = LS.icon("menu");
      mb.addEventListener("click", function () { var o = mn.classList.toggle("is-open"); mb.setAttribute("aria-expanded", o); mb.innerHTML = LS.icon(o ? "x" : "menu"); });
      $$("a", mn).forEach(function (a) { a.addEventListener("click", function () { mn.classList.remove("is-open"); mb.setAttribute("aria-expanded", "false"); mb.innerHTML = LS.icon("menu"); }); });
    }
  }

  /* ---------- live demo search (home) ---------- */
  var form = $("#demo-form");
  if (form) {
    var q = $("#demo-q"), rows = $("#demo-rows"), count = $("#demo-count"), cta = $("#demo-cta");
    var words = function (s) { return s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(function (w) { return w.length > 2 && ["the", "and", "for", "with", "companies", "company", "at", "in", "of"].indexOf(w) < 0; }); };
    var syn = { ceo: "chief executive", ceos: "chief executive", cto: "chief technology", cfo: "chief financial", hr: "human resources", managers: "manager", heads: "head", developers: "real estate", software: "software", textile: "textiles" };
    function run(text) {
      var ws = words(text).map(function (w) { return syn[w] || w; });
      var list = LS.data.people.filter(function (p) {
        if (!ws.length) return true;
        var hay = (p.title + " " + p.dept + " " + p.industry + " " + p.city + " " + p.country + " " + p.seniority).toLowerCase();
        var hits = ws.filter(function (w) { return hay.indexOf(w) > -1; }).length;
        return hits >= Math.min(2, ws.length);
      });
      if (!list.length) list = LS.data.people.slice(0, 6);
      rows.innerHTML = list.slice(0, 6).map(function (p) {
        return "<tr><td><div class=\"person\">" + LS.av(p.name) + "<div><b>" + esc(p.name) + "</b><span>" + esc(p.title) + "</span></div></div></td><td class=\"hide-sm\">" + esc(p.company) + "</td><td class=\"hide-sm\">" + esc(p.city) + ", " + esc(p.cc) + "</td><td><span class=\"masked\">" + esc(p.email.slice(0, 2)) + "•••••@" + esc(p.domain) + "</span></td><td class=\"hide-sm\"><span class=\"verified\">" + LS.icon("check", "ico--sm") + LS.ago(p.verifiedDays) + "</span></td></tr>";
      }).join("");
      count.innerHTML = "<b>" + LS.n(list.length) + "</b> matching contacts in the sample data · showing " + Math.min(6, list.length);
      cta.href = "signup.html" + (text ? "?q=" + encodeURIComponent(text.slice(0, 120)) : "");
    }
    form.addEventListener("submit", function (e) { e.preventDefault(); run(q.value.trim()); });
    q.addEventListener("input", LS.debounce(function () { run(q.value.trim()); }, 250));
    $("#demo-tags").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; q.value = b.textContent; run(b.textContent); });
    run("");
  }

  /* ---------- email capture -> sign-up with email prefilled ---------- */
  var cf = $("#cta-form");
  if (cf) cf.addEventListener("submit", function (e) {
    var v = LS.$("#cta-email").value.trim();
    if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { e.preventDefault(); LS.$("#cta-email").setAttribute("aria-invalid", "true"); LS.$("#cta-email").focus(); LS.toast("Enter a valid work email, like you@company.com", { bad: true }); }
  });

  /* ---------- exit-intent offer (desktop, once per session, never on mobile) ---------- */
  if (document.body.dataset.page === "home" || document.body.dataset.page === "pricing") {
    var shown = false;
    try { shown = sessionStorage.getItem("ls2-exit") === "1"; } catch (e) {}
    document.addEventListener("mouseout", function (e) {
      if (shown || e.relatedTarget || e.clientY > 8 || innerWidth < 900) return;
      shown = true; try { sessionStorage.setItem("ls2-exit", "1"); } catch (x) {}
      LS.modal({ title: "Before you go: a free sample in your niche", desc: "Tell us who you sell to and we'll hand-build 25 verified contacts for you, on top of your 100 free credits.",
        body: '<div class="field"><label for="ex-who">Who do you want to reach?</label><input class="input" id="ex-who" placeholder="e.g. Hospital administrators in Karachi"></div>',
        ok: "Get my free sample", cancel: "No thanks",
        onOk: function (m) { var v = m.querySelector("#ex-who").value.trim(); location.href = "signup.html?sample=1" + (v ? "&q=" + encodeURIComponent(v.slice(0, 120)) : ""); } });
    });
  }

  /* ---------- pricing page ---------- */
  var tiers = $("#tiers");
  if (tiers) {
    var state = { annual: true, cur: "PKR" };
    var money = function (x) { return LS.money(x, state.cur); };
    function drawTiers() {
      tiers.innerHTML = LS.plans.map(function (p) {
        var price, per = "", was = "";
        if (p.monthly === null) { price = money(500) + '<small>pack</small>'; per = (state.cur === "USD" ? LS.usd(p.perCredit / LS.PKR_PER_USD) : "Rs " + p.perCredit.toFixed(2)) + " per credit, never expires"; }
        else if (p.monthly === 0) { price = money(0); per = "Free forever, 1 seat"; }
        else {
          var m = state.annual ? p.monthly * (1 - LS.ANNUAL_OFF) : p.monthly;
          price = money(m) + "<small>/ month</small>";
          if (state.annual) { was = '<span class="was">' + money(p.monthly) + "</span>"; per = "Billed yearly · you save " + money(p.monthly * LS.ANNUAL_OFF * 12) + " a year"; }
          else per = (state.cur === "USD" ? LS.usd(m / p.credits / LS.PKR_PER_USD) : "Rs " + (m / p.credits).toFixed(2)) + " per credit · billed monthly";
        }
        var href = p.id === "business" ? "../contact.html" : "signup.html?plan=" + p.id + (state.annual ? "&billing=annual" : "");
        return '<article class="ptier' + (p.popular ? " is-pop" : "") + '" aria-label="' + esc(p.name) + ' plan">' + (p.popular ? '<span class="ptier__tag">Most popular</span>' : "") +
          "<h3>" + esc(p.name) + '</h3><p class="for">' + esc(p.for) + "</p>" + was + '<div class="price">' + price + '</div><div class="per">' + per + "</div>" +
          '<a class="btn ' + (p.popular ? "btn--primary" : "btn--secondary") + ' btn--block" href="' + href + '">' + esc(p.cta) + "</a>" +
          "<ul>" + p.feats.map(function (f) { return "<li>" + LS.icon("check", "ico--sm") + "<span>" + esc(f) + "</span></li>"; }).join("") + "</ul></article>";
      }).join("");
      var packs = $("#packs-grid");
      if (packs) packs.innerHTML = LS.packs.map(function (k) { return '<div class="card plan' + (k.best ? " is-pop" : "") + '">' + (k.best ? '<span class="plan__tag badge badge--brand">Best value</span>' : "") + '<div class="price">' + money(k.rs) + '</div><div><b class="mono">' + LS.n(k.credits) + "</b> credits</div><div class=\"muted\">" + (k.bonus ? esc(k.bonus) + " · " : "") + (state.cur === "USD" ? LS.usd(k.rs / k.credits / LS.PKR_PER_USD) : "Rs " + (k.rs / k.credits).toFixed(2)) + ' per credit</div><a class="btn btn--secondary btn--block" href="signup.html?pack=' + k.rs + '">Buy pack</a></div>'; }).join("");
      calc();
    }
    function seg(id, key, vals) {
      var el = $(id); if (!el) return;
      el.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; state[key] = vals[b.dataset.v]; $$("button", el).forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); drawTiers(); });
    }
    seg("#bill", "annual", { m: false, y: true });
    seg("#cur", "cur", { PKR: "PKR", USD: "USD" });

    /* cost calculator: recommends the cheapest option for the volume */
    var range = $("#vol");
    function calc() {
      if (!range) return;
      var v = +range.value; $("#vol-out").textContent = LS.n(v);
      var opts = [{ name: "Pay as you go", cost: v * 0.5 }];
      LS.plans.forEach(function (p) { if (p.monthly > 0 && v <= p.credits) opts.push({ name: p.name + (state.annual ? " (yearly)" : ""), cost: p.monthly * (state.annual ? 1 - LS.ANNUAL_OFF : 1) }); });
      opts.sort(function (a, b) { return a.cost - b.cost; });
      var best = opts[0];
      $("#calc-best").textContent = best.name;
      $("#calc-cost").textContent = money(best.cost) + " / month";
      $("#calc-per").textContent = (state.cur === "USD" ? LS.usd(best.cost / v / LS.PKR_PER_USD) : "Rs " + (best.cost / v).toFixed(2)) + " per contact";
      $("#calc-save").textContent = best.cost < v * 0.5 ? "Saves " + money(v * 0.5 - best.cost) + " a month vs pay as you go" : "No subscription needed at this volume";
    }
    if (range) range.addEventListener("input", calc);
    drawTiers();
  }
})();
