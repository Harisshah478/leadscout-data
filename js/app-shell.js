/* LeadScout Data: shared app shell (icon rail, top bar, user menu, legal strip) for the member-area pages */
(function () {
  "use strict";
  var L = window.LSD, page = document.body.getAttribute("data-page") || "";
  var main = document.getElementById("appmain");
  if (!main) return;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var I = {
    home: '<path d="M4 11l8-7 8 7v9H4z"/>', search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', price: '<path d="M12 3v18M16 7.5C15 6.5 13.7 6 12 6c-2.2 0-4 1-4 3s1.8 2.6 4 3 4 1 4 3-1.8 3-4 3c-1.8 0-3.2-.6-4.2-1.7"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
    web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>'
  };
  function ic(p) { return '<svg viewBox="0 0 24 24">' + I[p] + "</svg>"; }
  var prospect = ["people", "companies", "lists", "enrich"].indexOf(page) >= 0;
  var u = L.user();

  var app = document.createElement("div"); app.className = "app";
  app.innerHTML =
    '<nav class="rail" id="rail" aria-label="Primary">' +
    '<a class="rail__logo" href="index.html" aria-label="LeadScout Data website"><svg viewBox="0 0 24 24"><path d="M6 5 V17 A4 4 0 0 0 10 21 H14"/><path d="M18 5 A3.5 3.5 0 0 1 18 12 L14.5 12 L19.5 19"/></svg></a>' +
    '<a class="rail__btn' + (page === "home" ? " is-active" : "") + '" href="app.html" title="Home" aria-label="Home">' + ic("home") + "</a>" +
    '<div class="rail__group"><button class="rail__btn' + (prospect ? " is-active" : "") + '" id="prospect-btn" type="button" aria-label="Prospect and enrich" aria-haspopup="true" aria-expanded="false" title="Prospect and enrich">' + ic("search") + "</button>" +
    '<div class="flyout" id="prospect-menu" role="menu" hidden><p class="flyout__title">Prospect and enrich</p>' +
    [["people", "find-people.html", "People"], ["companies", "find-companies.html", "Companies"], ["lists", "lists.html", "Lists"], ["enrich", "enrich.html", "Data enrichment"]].map(function (x) { return '<a role="menuitem" class="' + (page === x[0] ? "is-active" : "") + '" href="' + x[1] + '">' + x[2] + "</a>"; }).join("") + "</div></div>" +
    '<a class="rail__btn" href="pricing.html" title="Pricing" aria-label="Pricing">' + ic("price") + "</a>" +
    '<span class="rail__spacer"></span>' +
    '<button class="rail__btn" id="theme-toggle" type="button" title="Toggle theme" aria-label="Toggle theme">' + ic("sun") + "</button>" +
    '<a class="rail__btn' + (page === "account" ? " is-active" : "") + '" href="account.html" title="Account" aria-label="Account">' + ic("user") + "</a>" +
    '<a class="rail__btn" href="index.html" title="Back to website" aria-label="Back to website">' + ic("web") + "</a></nav>" +
    '<div class="scrim" id="nav-scrim" hidden></div>' +
    '<div class="main"><header class="topbar">' +
    '<button class="icon-btn mobile-only" id="open-nav" type="button" aria-label="Open menu">' + ic("menu") + "</button>" +
    '<form class="gsearch" id="gform" role="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg><input id="gsearch" type="search" placeholder="Search people, e.g. directors in Pakistan" autocomplete="off" aria-label="Search people"><kbd>Ctrl K</kbd></form>' +
    '<a class="btn btn--dark topbar__cta" href="index.html#free-trial">Get 100 free contacts</a>' +
    '<div class="usermenu"><button class="avatar" id="user-btn" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Account menu">' + (u ? esc((u.name || u.email || "U").trim().slice(0, 2).toUpperCase()) : "?") + "</button>" +
    '<div class="flyout flyout--right" id="user-menu" role="menu" hidden>' +
    (u ? '<p class="flyout__title">' + esc(u.email) + '</p><a role="menuitem" href="account.html">Account settings</a><a role="menuitem" href="pricing.html">Pricing and credits</a><a role="menuitem" href="opt-out.html">Data removal request</a><button role="menuitem" id="logout" type="button">Log out</button>'
      : '<p class="flyout__title">Not signed in</p><a role="menuitem" href="login.html">Log in</a><a role="menuitem" href="signup.html">Create account</a><a role="menuitem" href="pricing.html">Pricing</a>') +
    "</div></div></header></div>";
  main.parentNode.insertBefore(app, main);
  var mainWrap = app.querySelector(".main"); mainWrap.appendChild(main);

  var legal = document.createElement("footer"); legal.className = "applegal";
  legal.innerHTML = '<span>© 2026 LeadScout Data. Sample records are fictional.</span><span><a href="privacy.html">Privacy</a> · <a href="terms.html">Terms</a> · <a href="cookies.html">Cookies</a> · <a href="acceptable-use.html">Acceptable use</a> · <a href="refund-policy.html">Refunds</a> · <a href="security.html">Security</a> · <a href="data-sources.html">Data sources</a> · <a href="opt-out.html">Opt out</a> · <button type="button" data-open-consent>Cookie settings</button></span>';
  if (main.classList.contains("appmain--tool")) { legal.className = "applegal applegal--bar"; mainWrap.appendChild(legal); } else main.appendChild(legal);

  function menu(btn, box) {
    btn.addEventListener("click", function (e) { e.stopPropagation(); var open = box.hidden; closeAll(); box.hidden = !open; btn.setAttribute("aria-expanded", open); });
  }
  function closeAll() { ["prospect-menu", "user-menu"].forEach(function (id) { var b = document.getElementById(id); if (b) b.hidden = true; }); ["prospect-btn", "user-btn"].forEach(function (id) { var b = document.getElementById(id); if (b) b.setAttribute("aria-expanded", "false"); }); }
  menu(document.getElementById("prospect-btn"), document.getElementById("prospect-menu"));
  menu(document.getElementById("user-btn"), document.getElementById("user-menu"));
  document.addEventListener("click", closeAll);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeAll(); closeNav(); } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); document.getElementById("gsearch").focus(); } });
  var lo = document.getElementById("logout"); if (lo) lo.addEventListener("click", function () { L.logout(); location.href = "login.html"; });
  document.getElementById("gform").addEventListener("submit", function (e) { e.preventDefault(); var v = document.getElementById("gsearch").value.trim(); if (v) location.href = "find-people.html?q=" + encodeURIComponent(v); });
  document.getElementById("theme-toggle").addEventListener("click", function () {
    var t = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark"; document.documentElement.setAttribute("data-theme", t); try { localStorage.setItem("lsd-theme", t); } catch (e) {}
  });
  var rail = document.getElementById("rail"), scrim = document.getElementById("nav-scrim");
  function closeNav() { rail.classList.remove("is-open"); scrim.hidden = true; }
  document.getElementById("open-nav").addEventListener("click", function (e) { e.stopPropagation(); rail.classList.add("is-open"); scrim.hidden = false; });
  scrim.addEventListener("click", closeNav);
})();
