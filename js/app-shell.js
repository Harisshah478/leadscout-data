/* LeadScout Data: shared app shell (icon rail, top bar, user menu, legal strip) for the member-area pages */
(function () {
  "use strict";
  var L = window.LSD, page = document.body.getAttribute("data-page") || "";
  var main = document.getElementById("appmain");
  if (!main) return;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var I = {
    home: '<path d="M4 11l8-7 8 7v9H4z"/>', people: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c.7-3.5 3.3-5.5 7-5.5s6.3 2 7 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2 .6 3.4 2.4 4 5.2"/>',
    companies: '<path d="M5 21V4h9v17M14 9h5v12M8 8h3M8 12h3M8 16h3"/>', lists: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', enrich: '<path d="M12 15V4M8 8l4-4 4 4M5 15v5h14v-5"/>',
    price: '<path d="M12 3v18M16 7.5C15 6.5 13.7 6 12 6c-2.2 0-4 1-4 3s1.8 2.6 4 3 4 1 4 3-1.8 3-4 3c-1.8 0-3.2-.6-4.2-1.7"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
    web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>'
  };
  function ic(p) { return '<svg viewBox="0 0 24 24">' + I[p] + "</svg>"; }
  function item(id, href, icon, label) { return '<a class="rail__btn rail__item' + (page === id ? " is-active" : "") + '" href="' + href + '"' + (page === id ? ' aria-current="page"' : "") + ">" + ic(icon) + "<span>" + label + "</span></a>"; }
  var u = L.user();
  if (!u) { location.replace("login.html?next=" + encodeURIComponent(location.pathname.split("/").pop() + location.search)); return; }

  var app = document.createElement("div"); app.className = "app";
  app.innerHTML =
    '<nav class="rail" id="rail" aria-label="Primary">' +
    '<a class="rail__logo" href="index.html" aria-label="LeadScout Data website"><svg viewBox="0 0 24 24"><path d="M6 5 V17 A4 4 0 0 0 10 21 H14"/><path d="M18 5 A3.5 3.5 0 0 1 18 12 L14.5 12 L19.5 19"/></svg></a>' +
    item("home", "app.html", "home", "Home") + item("people", "find-people.html", "people", "Contacts") + item("companies", "find-companies.html", "companies", "Companies") + item("lists", "lists.html", "lists", "Lists") + item("enrich", "enrich.html", "enrich", "Enrich") + item("credits", "credits.html", "price", "Billing") +
    '<span class="rail__spacer"></span>' +
    
    item("account", "account.html", "user", "Account") + item("site", "index.html", "web", "Website") + "</nav>" +
    '<div class="scrim" id="nav-scrim" hidden></div>' +
    '<div class="main"><header class="topbar">' +
    '<button class="icon-btn mobile-only" id="open-nav" type="button" aria-label="Open menu">' + ic("menu") + "</button>" +
    '<form class="gsearch" id="gform" role="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg><input id="gsearch" type="search" placeholder="Search people, e.g. directors in Pakistan" autocomplete="off" aria-label="Search people"><kbd>Ctrl K</kbd></form>' +
    '<a class="creditpill" id="creditpill" href="checkout.html" title="Credits: 1 per net new record. Saved records are free."><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5h4a1.8 1.8 0 0 1 0 3.6h-3a1.8 1.8 0 0 0 0 3.6h4.2"/></svg><b id="creditbal">0</b><span>credits</span></a>' +
    '<a class="btn btn--dark topbar__cta" href="checkout.html">Buy credits</a>' +
    '<button class="icon-btn theme-btn" id="theme-toggle" type="button" title="Switch theme" aria-label="Switch theme"><svg class="theme-btn__moon" viewBox="0 0 24 24"><path d="M20.5 14.5A8.38 8.38 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/></svg><svg class="theme-btn__sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4l1.4-1.4M17 7l1.4-1.4"/></svg></button>' +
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
  function closeAll() { ["user-menu"].forEach(function (id) { var b = document.getElementById(id); if (b) b.hidden = true; }); ["user-btn"].forEach(function (id) { var b = document.getElementById(id); if (b) b.setAttribute("aria-expanded", "false"); }); }
  function showBal() { var e = document.getElementById("creditbal"); if (e) e.textContent = L.credits.balance().toLocaleString(); }
  showBal(); document.addEventListener("lsd-credits", showBal); window.addEventListener("storage", showBal);
  menu(document.getElementById("user-btn"), document.getElementById("user-menu"));
  document.addEventListener("click", closeAll);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeAll(); closeNav(); } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); document.getElementById("gsearch").focus(); } });
  var lo = document.getElementById("logout"); if (lo) lo.addEventListener("click", function () { L.logout(); location.href = "login.html"; });
  document.getElementById("gform").addEventListener("submit", function (e) { e.preventDefault(); var v = document.getElementById("gsearch").value.trim(); if (v) location.href = "find-people.html?q=" + encodeURIComponent(v); });
  document.getElementById("theme-toggle").addEventListener("click", function () {
    var t = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark"; document.documentElement.setAttribute("data-theme", t); try { localStorage.setItem("lsd-theme", t); } catch (e) {}
  });
  var rail = document.getElementById("rail"), scrim = document.getElementById("nav-scrim");
  var navBtn = document.getElementById("open-nav"); navBtn.setAttribute("aria-expanded", "false"); navBtn.setAttribute("aria-controls", "rail");
  function closeNav() { rail.classList.remove("is-open"); scrim.hidden = true; navBtn.setAttribute("aria-expanded", "false"); }
  document.getElementById("open-nav").addEventListener("click", function (e) { e.stopPropagation(); rail.classList.add("is-open"); scrim.hidden = false; navBtn.setAttribute("aria-expanded", "true"); var first = rail.querySelector("a"); if (first) first.focus(); });
  scrim.addEventListener("click", closeNav);
})();
