/* LeadScout Data: cookie / storage notice. Analytics only load after the visitor accepts. */
(function () {
  "use strict";
  var KEY = "lsd-consent", MAX_AGE = 365 * 24 * 3600 * 1000;
  function read() { try { var v = JSON.parse(localStorage.getItem(KEY)); return v && Date.now() - v.t < MAX_AGE ? v : null; } catch (e) { return null; } }
  function write(analytics) { try { localStorage.setItem(KEY, JSON.stringify({ analytics: !!analytics, t: Date.now() })); } catch (e) {} }
  function loadAnalytics() {
    if (window.__lsdAnalytics) return; window.__lsdAnalytics = true;
    ["/_vercel/insights/script.js", "/_vercel/speed-insights/script.js"].forEach(function (src) {
      var s = document.createElement("script"); s.defer = true; s.src = src; document.head.appendChild(s);
    });
  }
  window.lsdConsent = { get: read, set: function (a) { write(a); if (a) loadAnalytics(); }, reopen: function () { show(true); } };

  var saved = read();
  if (saved && saved.analytics) loadAnalytics();
  if (!saved) show(false);

  function show(manage) {
    var old = document.getElementById("lsd-consent"); if (old) old.remove();
    var css = document.getElementById("lsd-consent-css");
    if (!css) {
      css = document.createElement("style"); css.id = "lsd-consent-css";
      css.textContent = "#lsd-consent{position:fixed;left:16px;right:16px;bottom:16px;z-index:9998;max-width:560px;margin:0 auto 0 0;background:var(--bg,#fff);color:var(--text,#171717);border:1px solid var(--border,#e5e7eb);border-radius:14px;box-shadow:0 12px 40px rgba(16,24,40,.22);padding:18px;font:14px/1.5 var(--font-sans,Inter,system-ui,sans-serif)}" +
        "#lsd-consent h2{margin:0 0 6px;font:700 15px var(--font-sans,Inter,system-ui,sans-serif)}#lsd-consent p{margin:0 0 12px;color:var(--text-secondary,#4b5563)}#lsd-consent a{color:var(--accent,#0074e0);text-decoration:underline}" +
        "#lsd-consent .lsd-row{display:flex;gap:8px;flex-wrap:wrap}#lsd-consent button{font:600 13px var(--font-sans,Inter,system-ui,sans-serif);padding:9px 14px;border-radius:8px;border:1px solid var(--border,#e5e7eb);background:var(--bg,#fff);color:inherit;cursor:pointer}" +
        "#lsd-consent button.lsd-primary{background:var(--accent,#0074e0);border-color:var(--accent,#0074e0);color:#fff}#lsd-consent label{display:flex;gap:10px;align-items:flex-start;margin:0 0 10px;font-size:13px}#lsd-consent input{margin-top:3px;accent-color:var(--accent,#0074e0)}" +
        "@media(max-width:600px){#lsd-consent{left:8px;right:8px;bottom:8px}}";
      document.head.appendChild(css);
    }
    var box = document.createElement("div"); box.id = "lsd-consent"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Cookie and privacy notice");
    var cur = read();
    if (!manage) {
      box.innerHTML = '<h2>Your privacy</h2><p>We store a few essential items (like your theme) and, only if you agree, use privacy-friendly analytics to improve the site. No advertising cookies. See our <a href="cookies.html">Cookie Policy</a> and <a href="privacy.html">Privacy Policy</a>.</p><div class="lsd-row"><button class="lsd-primary" data-a="all">Accept analytics</button><button data-a="none">Essential only</button><button data-a="manage">Manage</button></div>';
    } else {
      box.innerHTML = '<h2>Privacy preferences</h2><label><input type="checkbox" checked disabled><span><b>Essential storage</b><br>Theme, this notice and your demo history. Always on.</span></label><label><input type="checkbox" id="lsd-an"' + (cur && cur.analytics ? " checked" : "") + '><span><b>Analytics</b><br>Anonymous page views and speed measurements from Vercel. No advertising.</span></label><div class="lsd-row"><button class="lsd-primary" data-a="save">Save preferences</button><button data-a="close">Cancel</button></div>';
    }
    box.addEventListener("click", function (e) {
      var a = e.target.getAttribute && e.target.getAttribute("data-a"); if (!a) return;
      if (a === "all") { window.lsdConsent.set(true); box.remove(); }
      else if (a === "none") { window.lsdConsent.set(false); box.remove(); }
      else if (a === "manage") show(true);
      else if (a === "save") { window.lsdConsent.set(document.getElementById("lsd-an").checked); box.remove(); }
      else if (a === "close") box.remove();
    });
    document.body.appendChild(box);
  }
  document.addEventListener("click", function (e) { var t = e.target.closest && e.target.closest("[data-open-consent]"); if (t) { e.preventDefault(); show(true); } });
})();

/* Signed-in shortcut: on the public website, swap the header trial button for "Open app" */
(function () {
  "use strict";
  try {
    var menu0 = document.querySelector("header.nav .nav__links");
    if (!localStorage.getItem("lsd-user")) {
      /* Signed out: the phone menu gets a clear sign-up action next to Log in (the header button is hidden on small screens) */
      if (menu0 && !menu0.querySelector(".nav__mobile-signup")) { var su = document.createElement("a"); su.className = "nav__mobile-signup"; su.href = "signup.html"; su.textContent = "Create free account"; menu0.appendChild(su); }
      return;
    }
    var btn = document.querySelector("header.nav a.btn--primary");
    if (!btn) return;
    btn.textContent = "Open app"; btn.setAttribute("href", "find-people.html");
    var menu = document.querySelector("header.nav .nav__links");
    if (menu && !menu.querySelector(".nav__mobile-app")) { var ma = document.createElement("a"); ma.className = "nav__mobile-app"; ma.href = "find-people.html"; ma.textContent = "Open app"; menu.insertBefore(ma, menu.firstChild); }
    var li = document.querySelector("header.nav a.nav__login"); if (li) { li.textContent = "Account"; li.setAttribute("href", "account.html"); }
  } catch (e) {}
})();
