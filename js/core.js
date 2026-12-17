/* LeadScout v2 core: helpers, icons, UI primitives (toast, modal, drawer, menu, command palette),
   tiny SVG charts and deterministic sample data. No framework, no inline scripts (CSP: script-src 'self').
   FRONTEND PROTOTYPE: every record below is fictional sample data generated in the browser. */
(function () {
  "use strict";
  var LS = window.LS = {};

  /* ---------- helpers ---------- */
  var esc = LS.esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  LS.$ = function (s, r) { return (r || document).querySelector(s); };
  LS.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  LS.n = function (x) { return Math.round(x).toLocaleString("en-US"); };
  LS.rs = function (x) { return "Rs " + Math.round(x).toLocaleString("en-US"); };
  LS.usd = function (x) { if (x > 0 && x < 0.1) return "$" + x.toFixed(4); return "$" + (Math.round(x * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: x < 100 ? 2 : 0, maximumFractionDigits: 2 }); };
  LS.ago = function (days) { if (days < 1) return "today"; if (days < 2) return "yesterday"; if (days < 30) return Math.round(days) + " days ago"; var m = Math.round(days / 30); return m + (m === 1 ? " month ago" : " months ago"); };
  LS.date = function (ts) { return new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); };
  LS.store = function (k, v) { try { if (arguments.length > 1) { localStorage.setItem("ls2-" + k, JSON.stringify(v)); return v; } var r = localStorage.getItem("ls2-" + k); return r ? JSON.parse(r) : null; } catch (e) { return null; } };
  LS.debounce = function (fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; };

  /* ---------- icons (one stroke set, 24px grid) ---------- */
  var P = {
    logo: '<rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="currentColor" stroke="none"/><path d="M8 7v10h8" stroke="#fff" stroke-width="2.4"/><circle cx="16" cy="9" r="2" fill="#fff" stroke="none"/>',
    home: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.7-3.6 3.2-5.6 6.5-5.6s5.8 2 6.5 5.6M16 4.6a3.5 3.5 0 0 1 0 6.8M21.5 20c-.4-2.4-1.6-4.1-3.5-5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 4-6.5 8-6.5s7.2 2.5 8 6.5"/>',
    building: '<path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M8 8h3M8 12h3M8 16h3M3 21h18"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
    download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h3"/>',
    coins: '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7M3 12v5c0 1.7 2.7 3 6 3 1.3 0 2.5-.2 3.5-.6M15 12.5c3.4 0 6-1.3 6-3M21 9.5v5c0 1.7-2.7 3-6 3"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>',
    plug: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    chev: '<path d="m6 9 6 6 6-6"/>',
    chevR: '<path d="m9 6 6 6-6 6"/>',
    bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6 8.5-6"/>',
    phone: '<path d="M5 3h3l2 5-2.5 1.5a11 11 0 0 0 5 5L14 12l5 2v3a2 2 0 0 1-2 2A15 15 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
    link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
    shield: '<path d="M12 3 4.5 6v6c0 4.4 3.2 8 7.5 9 4.3-1 7.5-4.6 7.5-9V6z"/><path d="m9 12 2 2 4-4"/>',
    bolt: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
    pulse: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    inbox: '<path d="M3 13h5l1.5 3h5L16 13h5M5 5h14l2 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6z"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    db: '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.7-4.3L4 8.5M4 4v4.5h4.5M4 13a8 8 0 0 0 14.7 4.3L20 15.5M20 20v-4.5h-4.5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5h.01"/>',
    logout: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M5.5 7l1 13h11l1-13M9 7V4h6v3"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    save: '<path d="M6 3h10l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8 3v5h7M7 21v-7h10v7"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowUp: '<path d="M7 17 17 7M8 7h9v9"/>',
    gift: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v7h14v-7M12 8v12M12 8S10.5 3 8 4s.5 4 4 4zM12 8s1.5-5 4-4-.5 4-4 4z"/>',
    whatsapp: '<path d="M4 20l1.2-3.6A8 8 0 1 1 8 19z"/><path d="M9 9.5c0 2.5 2.5 5 5 5l1.3-1.3-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5"/>',
    ticket: '<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/><path d="M14 6v12" stroke-dasharray="2 2"/>',
    toggle: '<rect x="2" y="7" width="20" height="10" rx="5"/><circle cx="16" cy="12" r="3"/>',
    activity: '<path d="M4 6h16M4 12h10M4 18h7"/><circle cx="18" cy="16" r="3"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'
  };
  LS.icon = function (name, cls) { return '<svg class="ico ' + (cls || "") + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[name] || P.dots) + "</svg>"; };
  LS.logo = function () { return '<svg class="logo" viewBox="0 0 24 24" aria-hidden="true" style="color:var(--brand)">' + P.logo + "</svg>"; };

  /* ---------- theme ---------- */
  LS.theme = function () { return document.documentElement.getAttribute("data-theme") || "light"; };
  LS.toggleTheme = function () { var t = LS.theme() === "dark" ? "light" : "dark"; document.documentElement.setAttribute("data-theme", t); try { localStorage.setItem("ls2-theme", t); } catch (e) {} return t; };

  /* ---------- toast (with optional undo: user control & freedom) ---------- */
  var toasts;
  LS.toast = function (msg, opts) {
    opts = opts || {};
    if (!toasts) { toasts = document.createElement("div"); toasts.className = "toasts"; toasts.setAttribute("role", "status"); toasts.setAttribute("aria-live", "polite"); document.body.appendChild(toasts); }
    var t = document.createElement("div"); t.className = "toast" + (opts.bad ? " toast--bad" : "");
    t.innerHTML = LS.icon(opts.bad ? "x" : "check") + "<span>" + esc(msg) + "</span>" + (opts.undo ? '<button type="button">Undo</button>' : "");
    toasts.appendChild(t);
    var gone = false, kill = function () { if (gone) return; gone = true; t.remove(); };
    if (opts.undo) t.querySelector("button").addEventListener("click", function () { opts.undo(); kill(); LS.toast("Undone"); });
    setTimeout(kill, opts.undo ? 6000 : 3200);
  };

  /* ---------- overlays: modal / drawer with focus trap, Esc to close, focus return ---------- */
  var openStack = [];
  function trap(panel, onClose) {
    var prev = document.activeElement, scrim = document.createElement("div"); scrim.className = "scrim";
    document.body.appendChild(scrim); document.body.appendChild(panel);
    var close = function () { scrim.remove(); panel.remove(); openStack.pop(); document.removeEventListener("keydown", key, true); if (prev && prev.focus) prev.focus(); if (onClose) onClose(); };
    function key(e) {
      if (openStack[openStack.length - 1] !== close) return;
      if (e.key === "Escape") { e.preventDefault(); close(); }
      if (e.key === "Tab") {
        var f = LS.$$('a[href],button:not([disabled]),input:not([type=hidden]),select,textarea,[tabindex]:not([tabindex="-1"])', panel).filter(function (x) { return x.offsetParent !== null; });
        if (!f.length) return; var a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    }
    document.addEventListener("keydown", key, true); openStack.push(close);
    scrim.addEventListener("click", close);
    LS.$$("[data-close]", panel).forEach(function (b) { b.addEventListener("click", close); });
    setTimeout(function () { var f = panel.querySelector("[autofocus]") || panel.querySelector("input,select,textarea,button:not([data-close])"); if (f) f.focus(); }, 30);
    return close;
  }
  LS.modal = function (o) {
    var m = document.createElement("div"); m.className = "modal" + (o.wide ? " modal--wide" : ""); m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-labelledby", "mdl-t");
    m.innerHTML = '<div class="modal__hd"><div class="grow"><h2 id="mdl-t">' + esc(o.title) + "</h2>" + (o.desc ? "<p>" + o.desc + "</p>" : "") + '</div><button class="btn btn--ghost btn--icon btn--sm" type="button" data-close aria-label="Close">' + LS.icon("x") + "</button></div>" +
      (o.body ? '<div class="modal__bd">' + o.body + "</div>" : "") +
      '<div class="modal__ft">' + (o.cancel === false ? "" : '<button class="btn btn--secondary" type="button" data-close>' + esc(o.cancel || "Cancel") + "</button>") + (o.ok ? '<button class="btn ' + (o.danger ? "btn--danger" : "btn--primary") + '" type="button" data-ok>' + esc(o.ok) + "</button>" : "") + "</div>";
    var close = trap(m, o.onClose);
    var ok = m.querySelector("[data-ok]"); if (ok) ok.addEventListener("click", function () { if (o.onOk && o.onOk(m) === false) return; close(); });
    if (o.onOpen) o.onOpen(m, close);
    return { el: m, close: close };
  };
  LS.confirm = function (title, desc, ok, onOk, danger) { return LS.modal({ title: title, desc: desc, ok: ok, danger: danger, onOk: onOk }); };
  LS.drawer = function (o) {
    var d = document.createElement("aside"); d.className = "drawer"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", o.label || "Details");
    d.innerHTML = '<div class="drawer__hd"><div class="grow">' + o.head + '</div><button class="btn btn--ghost btn--icon btn--sm" type="button" data-close aria-label="Close">' + LS.icon("x") + '</button></div><div class="drawer__bd">' + o.body + "</div>" + (o.foot ? '<div class="drawer__ft">' + o.foot + "</div>" : "");
    var close = trap(d); if (o.onOpen) o.onOpen(d, close); return { el: d, close: close };
  };

  /* ---------- dropdown menu ---------- */
  var openMenu = null;
  LS.menu = function (anchor, items) {
    if (openMenu) { openMenu(); if (openMenu && openMenu.anchor === anchor) return; }
    var m = document.createElement("div"); m.className = "menu"; m.setAttribute("role", "menu");
    m.innerHTML = items.map(function (it, i) {
      if (it === "-") return "<hr>"; if (it.label && !it.run && !it.href) return '<div class="menu__label">' + esc(it.label) + "</div>";
      return it.href ? '<a role="menuitem" href="' + esc(it.href) + '">' + (it.icon ? LS.icon(it.icon) : "") + esc(it.text) + "</a>" : '<button role="menuitem" type="button" data-i="' + i + '" class="' + (it.danger ? "danger" : "") + '">' + (it.icon ? LS.icon(it.icon) : "") + esc(it.text) + "</button>";
    }).join("");
    document.body.appendChild(m);
    var r = anchor.getBoundingClientRect(), w = m.offsetWidth;
    var left = Math.min(window.innerWidth - w - 8, Math.max(8, r.right - w)); if (r.left + w < window.innerWidth - 8 && anchor.dataset.align === "left") left = r.left;
    m.style.left = left + window.scrollX + "px"; m.style.top = r.bottom + 6 + window.scrollY + "px";
    var close = function () { m.remove(); document.removeEventListener("click", outside, true); document.removeEventListener("keydown", key); openMenu = null; };
    close.anchor = anchor;
    function outside(e) { if (!m.contains(e.target) && !anchor.contains(e.target)) close(); }
    function key(e) {
      var b = LS.$$("button,a", m), i = b.indexOf(document.activeElement);
      if (e.key === "Escape") { close(); anchor.focus(); } else if (e.key === "ArrowDown") { e.preventDefault(); b[(i + 1) % b.length].focus(); } else if (e.key === "ArrowUp") { e.preventDefault(); b[(i - 1 + b.length) % b.length].focus(); }
    }
    m.addEventListener("click", function (e) { var b = e.target.closest("[data-i]"); if (!b) return; var it = items[+b.dataset.i]; close(); it.run(); });
    setTimeout(function () { document.addEventListener("click", outside, true); document.addEventListener("keydown", key); var f = m.querySelector("button,a"); if (f) f.focus(); }, 0);
    openMenu = close;
  };

  /* ---------- autocomplete suggestions on an input (recognition over recall) ---------- */
  LS.suggest = function (input, source, onPick) {
    var box = document.createElement("div"); box.className = "suggest"; box.hidden = true; box.setAttribute("role", "listbox");
    input.parentNode.style.position = "relative"; input.parentNode.appendChild(box);
    input.setAttribute("autocomplete", "off"); input.setAttribute("aria-autocomplete", "list");
    var items = [], sel = -1;
    function draw() {
      var q = input.value.trim().toLowerCase(), all = typeof source === "function" ? source() : source;
      items = all.filter(function (s) { var l = (s.label || s).toLowerCase(); return !q || l.indexOf(q) > -1; }).slice(0, 8);
      sel = -1;
      if (!items.length || document.activeElement !== input) { box.hidden = true; return; }
      box.innerHTML = items.map(function (s, i) {
        var l = s.label || s, at = q ? l.toLowerCase().indexOf(q) : -1, html = at > -1 ? esc(l.slice(0, at)) + "<mark>" + esc(l.slice(at, at + q.length)) + "</mark>" + esc(l.slice(at + q.length)) : esc(l);
        return '<button type="button" role="option" data-i="' + i + '"><span>' + html + "</span>" + (s.count != null ? '<span class="muted num">' + LS.n(s.count) + "</span>" : "") + "</button>";
      }).join("");
      box.hidden = false;
    }
    function pick(i) { var s = items[i]; if (!s) return; box.hidden = true; input.value = ""; onPick(s.label || s); }
    input.addEventListener("input", draw); input.addEventListener("focus", draw);
    input.addEventListener("blur", function () { setTimeout(function () { box.hidden = true; }, 150); });
    input.addEventListener("keydown", function (e) {
      var b = LS.$$("button", box);
      if (e.key === "ArrowDown" && !box.hidden) { e.preventDefault(); sel = Math.min(b.length - 1, sel + 1); }
      else if (e.key === "ArrowUp" && !box.hidden) { e.preventDefault(); sel = Math.max(0, sel - 1); }
      else if (e.key === "Enter") { e.preventDefault(); if (sel > -1) pick(sel); else if (input.value.trim()) { var v = input.value.trim(); box.hidden = true; input.value = ""; onPick(v); } return; }
      else if (e.key === "Escape") { box.hidden = true; return; } else return;
      b.forEach(function (x, i) { x.setAttribute("aria-selected", i === sel); });
    });
    box.addEventListener("mousedown", function (e) { e.preventDefault(); });
    box.addEventListener("click", function (e) { var b = e.target.closest("[data-i]"); if (b) pick(+b.dataset.i); });
  };

  /* ---------- command palette (Ctrl/Cmd + K): flexibility & efficiency of use ---------- */
  LS.palette = function (commands) {
    var m = document.createElement("div"); m.className = "modal cmdk"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", "Command palette");
    m.innerHTML = '<div class="cmdk__in">' + LS.icon("search") + '<input type="text" placeholder="Search pages and actions…" aria-label="Search pages and actions" autofocus><span class="kbd">Esc</span></div><div class="cmdk__list" role="listbox"></div>';
    var close = trap(m), input = m.querySelector("input"), list = m.querySelector(".cmdk__list"), sel = 0, shown = [];
    function draw() {
      var q = input.value.trim().toLowerCase(); shown = commands.filter(function (c) { return !q || (c.text + " " + (c.group || "") + " " + (c.keys || "")).toLowerCase().indexOf(q) > -1; }); sel = 0;
      var last = null;
      list.innerHTML = shown.map(function (c, i) { var h = c.group !== last ? '<div class="menu__label">' + esc(c.group) + "</div>" : ""; last = c.group; return h + '<button class="cmdk__item" type="button" role="option" data-i="' + i + '" aria-selected="' + (i === 0) + '">' + LS.icon(c.icon || "arrowR") + "<span>" + esc(c.text) + "</span>" + (c.kbd ? '<span class="kbd">' + esc(c.kbd) + "</span>" : "") + "</button>"; }).join("") || '<p class="muted" style="padding:18px">No matches. Try “billing” or “export”.</p>';
    }
    function run(i) { var c = shown[i]; if (!c) return; close(); c.run(); }
    input.addEventListener("input", draw);
    input.addEventListener("keydown", function (e) {
      var b = LS.$$(".cmdk__item", list);
      if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(b.length - 1, sel + 1); } else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, sel - 1); } else if (e.key === "Enter") { e.preventDefault(); run(sel); return; } else return;
      b.forEach(function (x, i) { x.setAttribute("aria-selected", i === sel); }); if (b[sel]) b[sel].scrollIntoView({ block: "nearest" });
    });
    list.addEventListener("click", function (e) { var b = e.target.closest("[data-i]"); if (b) run(+b.dataset.i); });
    draw();
  };

  /* ---------- charts (SVG, no library) ---------- */
  LS.lineChart = function (series, opts) {
    opts = opts || {}; var W = 640, H = 220, pl = 40, pr = 10, pt = 12, pb = 26, all = [];
    series.forEach(function (s) { all = all.concat(s.data); });
    var max = Math.max.apply(null, all) * 1.1 || 1, n = series[0].data.length;
    var x = function (i) { return pl + i * (W - pl - pr) / (n - 1); }, y = function (v) { return pt + (H - pt - pb) * (1 - v / max); };
    var g = "", i;
    for (i = 0; i <= 4; i++) { var v = max * i / 4; g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (pl - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + (opts.fmt ? opts.fmt(v) : LS.n(v)) + "</text>"; }
    var labels = opts.labels || [], lab = "";
    labels.forEach(function (l, j) { if (j % Math.ceil(n / 7) === 0 || j === n - 1) lab += '<text x="' + x(j) + '" y="' + (H - 6) + '" text-anchor="' + (j === n - 1 ? "end" : j === 0 ? "start" : "middle") + '">' + esc(l) + "</text>"; });
    var paths = series.map(function (s) {
      var d = s.data.map(function (v, j) { return (j ? "L" : "M") + x(j).toFixed(1) + " " + y(v).toFixed(1); }).join(" ");
      var area = s.fill ? '<path d="' + d + " L" + x(n - 1) + " " + y(0) + " L" + x(0) + " " + y(0) + 'Z" fill="' + s.color + '" opacity=".1"/>' : "";
      return area + '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"' + (s.dash ? ' stroke-dasharray="5 5"' : "") + "/>";
    }).join("");
    return '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(opts.label || "Chart") + '"><g class="grid">' + g + "</g>" + lab + paths + "</svg>";
  };
  LS.spark = function (data, color) {
    var W = 96, H = 28, max = Math.max.apply(null, data), min = Math.min.apply(null, data), r = max - min || 1;
    var d = data.map(function (v, i) { return (i ? "L" : "M") + (i * W / (data.length - 1)).toFixed(1) + " " + (H - 2 - (v - min) / r * (H - 4)).toFixed(1); }).join(" ");
    return '<svg width="96" height="28" viewBox="0 0 96 28" aria-hidden="true"><path d="' + d + '" fill="none" stroke="' + (color || "var(--brand)") + '" stroke-width="1.8"/></svg>';
  };

  /* =====================================================================
     SAMPLE DATA (deterministic, so screens look the same on every load)
     ===================================================================== */
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  function int(a, b) { return Math.floor(a + rnd() * (b - a + 1)); }
  var FIRST = ["Ayesha", "Bilal", "Hamza", "Sana", "Usman", "Fatima", "Ali", "Zainab", "Omar", "Hira", "Ahmed", "Mariam", "Saad", "Noor", "Faisal", "Amna", "Danish", "Iqra", "Kamran", "Rabia", "Imran", "Mehwish", "Tariq", "Sara", "Junaid", "Khadija", "Adeel", "Laiba", "Rehan", "Anum", "James", "Priya", "Daniel", "Aisha", "Rohan", "Emma", "Yusuf", "Layla", "Arjun", "Hannah"];
  var LAST = ["Khan", "Ahmed", "Malik", "Hussain", "Sheikh", "Qureshi", "Butt", "Chaudhry", "Raza", "Siddiqui", "Mirza", "Javed", "Iqbal", "Anwar", "Farooq", "Shah", "Abbasi", "Rehman", "Aslam", "Nawaz", "Carter", "Patel", "Wilson", "Al Mansoori", "Sharma", "Brooks"];
  var TITLES = [["Chief Executive Officer", "C-suite", "Executive"], ["Founder", "Owner", "Executive"], ["Head of Marketing", "Head", "Marketing"], ["Marketing Manager", "Manager", "Marketing"], ["VP Sales", "VP", "Sales"], ["Sales Director", "Director", "Sales"], ["Business Development Manager", "Manager", "Sales"], ["Chief Technology Officer", "C-suite", "Engineering"], ["Engineering Manager", "Manager", "Engineering"], ["HR Manager", "Manager", "Human Resources"], ["Head of Procurement", "Head", "Operations"], ["Operations Director", "Director", "Operations"], ["Finance Manager", "Manager", "Finance"], ["Chief Financial Officer", "C-suite", "Finance"], ["Growth Lead", "Senior", "Marketing"], ["Account Executive", "Senior", "Sales"]];
  var INDUSTRIES = ["Software & SaaS", "Textiles & Apparel", "Real Estate", "Logistics", "Healthcare", "Education", "Fintech", "E-commerce", "Manufacturing", "Marketing Agency", "Pharmaceuticals", "Construction", "Hospitality", "Telecom", "Food & Beverage"];
  var PLACES = [["Karachi", "Pakistan", "PK"], ["Lahore", "Pakistan", "PK"], ["Islamabad", "Pakistan", "PK"], ["Faisalabad", "Pakistan", "PK"], ["Rawalpindi", "Pakistan", "PK"], ["Sialkot", "Pakistan", "PK"], ["Dubai", "United Arab Emirates", "AE"], ["Abu Dhabi", "United Arab Emirates", "AE"], ["Riyadh", "Saudi Arabia", "SA"], ["London", "United Kingdom", "GB"], ["Manchester", "United Kingdom", "GB"], ["Austin", "United States", "US"], ["New York", "United States", "US"], ["Toronto", "Canada", "CA"], ["Doha", "Qatar", "QA"]];
  var CO1 = ["Nova", "Indus", "Crescent", "Zarya", "Margalla", "Ravi", "Sapphire", "Falcon", "Orbit", "Cedar", "Summit", "Bolan", "Hilltop", "Pioneer", "Vertex", "Harbor", "Atlas", "Kestrel", "Lumen", "Meridian"];
  var CO2 = ["Labs", "Textiles", "Logistics", "Health", "Digital", "Systems", "Foods", "Realty", "Pharma", "Group", "Technologies", "Ventures", "Solutions", "Media", "Freight"];
  var SIZES = ["1-10", "11-50", "51-200", "201-500", "501-1,000", "1,001-5,000", "5,000+"];
  var COLORS = ["#0a6cdf", "#7c3aed", "#0f9d58", "#d97706", "#db2777", "#0891b2", "#4f46e5", "#b45309", "#059669", "#dc2626"];
  LS.color = function (s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return COLORS[h % COLORS.length]; };
  LS.initials = function (s) { return s.split(/\s+/).map(function (w) { return w[0]; }).join("").slice(0, 2).toUpperCase(); };
  LS.av = function (name, sq, lg) { return '<span class="avatar' + (sq ? " avatar--sq" : "") + (lg ? " avatar--lg" : "") + '" style="background:' + LS.color(name) + '" aria-hidden="true">' + esc(LS.initials(name)) + "</span>"; };

  var companies = [];
  for (var c = 0; c < 140; c++) {
    var nm = CO1[c % CO1.length] + " " + CO2[(c * 7 + int(0, 14)) % CO2.length], pl = rnd() < .55 ? PLACES[int(0, 5)] : pick(PLACES), ind = pick(INDUSTRIES);
    companies.push({ id: "c" + c, name: nm, domain: nm.toLowerCase().replace(/[^a-z]/g, "") + (pl[2] === "PK" ? ".pk" : ".com"), industry: ind, size: pick(SIZES), city: pl[0], country: pl[1], cc: pl[2], revenue: pick(["< $1M", "$1M-10M", "$10M-50M", "$50M-100M", "$100M+"]), founded: int(1978, 2022), tech: [pick(["Shopify", "WordPress", "HubSpot", "Salesforce", "Zoho", "Odoo", "SAP"]), pick(["Google Workspace", "Microsoft 365"])], hiring: rnd() > .55, funding: rnd() > .8 ? pick(["Seed", "Series A", "Series B"]) : null, verifiedDays: int(1, 80) });
  }
  var people = [];
  for (var p = 0; p < 720; p++) {
    var co = companies[int(0, companies.length - 1)], t = pick(TITLES), fn = pick(FIRST), ln = pick(LAST);
    people.push({ id: "p" + p, name: fn + " " + ln, first: fn, title: t[0], seniority: t[1], dept: t[2], company: co.name, companyId: co.id, domain: co.domain, industry: co.industry, size: co.size, city: co.city, country: co.country, cc: co.cc,
      email: (fn[0] + ln).toLowerCase().replace(/[^a-z]/g, "") + "@" + co.domain, phone: co.cc === "PK" ? "+92 3" + int(0, 4) + int(0, 9) + " " + int(100, 999) + " " + int(1000, 9999) : "+1 " + int(200, 989) + " " + int(200, 999) + " " + int(1000, 9999),
      hasPhone: rnd() > .3, hasWhatsApp: co.cc === "PK" || co.cc === "AE" ? rnd() > .35 : false, linkedin: "linkedin.com/in/" + (fn + "-" + ln).toLowerCase().replace(/[^a-z-]/g, ""),
      emailStatus: rnd() > .14 ? "verified" : "likely", confidence: int(78, 99), verifiedDays: int(0, 85), source: pick(["Company website", "Public business registry", "Professional profile", "Event attendee list", "Partner data (licensed)"]), changedJob: rnd() > .9 });
  }
  LS.data = { people: people, companies: companies, industries: INDUSTRIES, places: PLACES, sizes: SIZES, titles: TITLES.map(function (t) { return t[0]; }), seniorities: ["C-suite", "VP", "Director", "Head", "Manager", "Senior", "Owner"], depts: ["Executive", "Sales", "Marketing", "Engineering", "Finance", "Operations", "Human Resources"] };

  /* workspace users (team) */
  var roles = ["Owner", "Admin", "Member", "Member", "Viewer"];
  LS.data.team = ["Haris Shah", "Ayesha Malik", "Bilal Ahmed", "Sana Qureshi", "Omar Farooq"].map(function (n, i) { return { id: "u" + i, name: n, email: n.split(" ")[0].toLowerCase() + "@yourcompany.com", role: roles[i], cap: [null, 5000, 2000, 2000, 0][i], used: [1840, 960, 1430, 310, 0][i], last: [0, 1, 0, 3, 12][i], status: i === 4 ? "Invited" : "Active" }; });

  /* platform customers for the admin console */
  var orgs = [];
  for (var o = 0; o < 48; o++) {
    var on = CO1[(o * 3) % CO1.length] + " " + CO2[(o * 5) % CO2.length], plan = pick(["Free", "Free", "Free", "Pay as you go", "Starter", "Starter", "Growth", "Growth", "Business"]), pl2 = pick(PLACES);
    var mrr = { "Free": 0, "Pay as you go": 0, "Starter": 4900, "Growth": 14900, "Business": 49000 }[plan];
    orgs.push({ id: "o" + o, name: on, owner: pick(FIRST) + " " + pick(LAST), plan: plan, seats: plan === "Business" ? int(10, 40) : plan === "Growth" ? int(3, 5) : 1, mrr: mrr, credits: int(0, 24000), used30: int(0, 18000), country: pl2[1], cc: pl2[2], signup: Date.now() - int(1, 400) * 864e5, status: rnd() > .93 ? "Suspended" : rnd() > .88 ? "Past due" : "Active", health: int(20, 99), pay: pick(["Card", "JazzCash", "Easypaisa", "Bank transfer", "Card"]) });
  }
  LS.data.orgs = orgs;
  LS.data.adminUsers = [];
  orgs.forEach(function (or, i) { var k = Math.min(or.seats, 3); for (var j = 0; j < k; j++) { var nn = j === 0 ? or.owner : pick(FIRST) + " " + pick(LAST); LS.data.adminUsers.push({ id: "au" + i + "-" + j, name: nn, email: nn.split(" ")[0].toLowerCase() + "@" + or.name.toLowerCase().replace(/[^a-z]/g, "") + ".com", org: or.name, orgId: or.id, role: j === 0 ? "Owner" : pick(["Admin", "Member"]), last: int(0, 60), mfa: rnd() > .45, status: or.status === "Suspended" ? "Suspended" : rnd() > .95 ? "Locked" : "Active" }); } });

  LS.data.orders = [];
  for (var q = 0; q < 40; q++) { var oo = orgs[int(0, orgs.length - 1)], kind = pick(["Subscription", "Subscription", "Credit pack", "Credit pack", "Done-for-you list"]), amt = kind === "Subscription" ? (oo.mrr || 4900) : kind === "Credit pack" ? pick([1000, 2500, 5000, 10000]) : pick([3000, 8000, 15000]); LS.data.orders.push({ id: "INV-" + (24310 + q), org: oo.name, kind: kind, amount: amt, method: oo.pay, status: rnd() > .9 ? "Failed" : rnd() > .9 ? "Refunded" : rnd() > .85 ? "Pending" : "Paid", ts: Date.now() - q * int(4, 20) * 36e5 }); }

  LS.data.requests = [
    { id: "REQ-1182", org: "Indus Textiles", what: "500 procurement heads, textile mills, Faisalabad + Sialkot", count: 500, due: 1, status: "Sourcing", owner: "Data team A", progress: 62 },
    { id: "REQ-1181", org: "Nova Labs", what: "Marketing managers at SaaS companies, Dubai", count: 300, due: 2, status: "Verifying", owner: "Data team B", progress: 85 },
    { id: "REQ-1180", org: "Crescent Realty", what: "Real estate developers, Lahore & Islamabad", count: 1200, due: 2, status: "Queued", owner: "Unassigned", progress: 0 },
    { id: "REQ-1179", org: "Falcon Freight", what: "Logistics decision makers, KSA", count: 250, due: 0, status: "QA review", owner: "Data team A", progress: 96 },
    { id: "REQ-1178", org: "Summit Health", what: "Hospital administrators, Karachi", count: 180, due: -1, status: "Delivered", owner: "Data team B", progress: 100 }
  ];
  LS.data.tickets = [
    { id: "T-3021", org: "Orbit Digital", subject: "Bounce on 6 contacts, asking for credit refund", pri: "High", status: "Open", age: 2, tag: "Refund" },
    { id: "T-3020", org: "Margalla Systems", subject: "How do I add a teammate with a credit cap?", pri: "Low", status: "Open", age: 5, tag: "How-to" },
    { id: "T-3019", org: "Cedar Foods", subject: "JazzCash payment taken but credits not added", pri: "Urgent", status: "Open", age: 1, tag: "Billing" },
    { id: "T-3018", org: "Vertex Media", subject: "Need invoice with NTN for tax filing", pri: "Medium", status: "Pending", age: 26, tag: "Billing" },
    { id: "T-3017", org: "Atlas Group", subject: "Request: GDPR data processing agreement", pri: "Medium", status: "Pending", age: 40, tag: "Legal" },
    { id: "T-3016", org: "Lumen Pharma", subject: "Export to HubSpot failing on 2 fields", pri: "High", status: "Solved", age: 70, tag: "Integration" }
  ];
  LS.data.privacy = [
    { id: "DSR-204", type: "Opt-out", who: "s•••@ravilogistics.pk", received: 1, due: 29, status: "New" },
    { id: "DSR-203", type: "Access request", who: "m•••@gmail.com", received: 4, due: 26, status: "In progress" },
    { id: "DSR-202", type: "Deletion", who: "j•••@harbor.co.uk", received: 9, due: 21, status: "In progress" },
    { id: "DSR-201", type: "Opt-out", who: "a•••@zarya.ae", received: 15, due: 15, status: "Done" }
  ];
  LS.data.sources = [
    { name: "Company websites (crawled)", records: 412000, fresh: 21, accuracy: 94, status: "Healthy" },
    { name: "Public business registries", records: 188000, fresh: 45, accuracy: 97, status: "Healthy" },
    { name: "Professional profiles (public)", records: 356000, fresh: 30, accuracy: 91, status: "Healthy" },
    { name: "Event & exhibitor lists", records: 64000, fresh: 90, accuracy: 88, status: "Stale" },
    { name: "Partner data (licensed)", records: 220000, fresh: 14, accuracy: 95, status: "Healthy" },
    { name: "Email verification service", records: 0, fresh: 1, accuracy: 99, status: "Degraded" }
  ];
  LS.data.audit = [
    { who: "Haris Shah", what: "changed Growth plan price from Rs 12,900 to Rs 14,900", when: "12 min ago", icon: "tag" },
    { who: "System", what: "refunded 6 credits to Orbit Digital (bounced emails)", when: "40 min ago", icon: "refresh" },
    { who: "Ayesha Malik", what: "suspended workspace Bolan Ventures (payment dispute)", when: "2 h ago", icon: "lock" },
    { who: "Bilal Ahmed", what: "completed opt-out DSR-201 and suppressed 1 email", when: "5 h ago", icon: "shield" },
    { who: "System", what: "flagged source “Event & exhibitor lists” as stale (90 days)", when: "8 h ago", icon: "flag" },
    { who: "Haris Shah", what: "created coupon LAUNCH25 (25% off first month)", when: "yesterday", icon: "gift" }
  ];
})();
