/* Sign-up wizard and log-in for the prototype.
   No password is stored anywhere: real authentication belongs on the server (see README). */
(function () {
  "use strict";
  var LS = window.LS, $ = LS.$, $$ = LS.$$, esc = LS.esc;
  var params = new URLSearchParams(location.search);
  var FREEMAIL = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "live.com", "icloud.com", "proton.me", "protonmail.com"];
  var emailOk = function (e) { return /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(e) && e.length <= 254; };
  function err(box, field, msg) { box.innerHTML = '<div class="callout callout--warn">' + LS.icon("help") + "<span>" + esc(msg) + "</span></div>"; if (field) { field.setAttribute("aria-invalid", "true"); field.focus(); } }
  function clear(form) { $$("[aria-invalid]", form).forEach(function (f) { f.removeAttribute("aria-invalid"); }); }
  function enter(user, next) { LS.store("user", user); location.href = next || "app.html#/home"; }

  $$("[data-sso]").forEach(function (b) { b.addEventListener("click", function () { LS.toast(b.dataset.sso + " sign-in needs the backend. Using the demo workspace."); setTimeout(function () { enter({ name: "Demo User", email: "demo@yourcompany.com", company: "Your Company", plan: "free" }); }, 700); }); });

  /* ---------- sign up ---------- */
  var s1 = $("#s1");
  if (s1) {
    var data = { plan: params.get("plan") || "free", billing: params.get("billing") || "monthly", q: params.get("q") || "" };
    if (params.get("email")) $("#email").value = params.get("email");
    if (params.get("sample")) $("#sample").checked = true;
    var pw = $("#pw");
    $("#showpw").addEventListener("click", function () { var t = pw.type === "password"; pw.type = t ? "text" : "password"; this.textContent = t ? "Hide" : "Show"; this.setAttribute("aria-label", t ? "Hide password" : "Show password"); });
    pw.addEventListener("input", function () { var v = pw.value, s = 0; if (v.length >= 10) s++; if (v.length >= 14) s++; if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++; if (/[\d\W]/.test(v)) s++; $("#pwm").dataset.s = v ? Math.max(1, s) : 0; });
    var steps = [s1, $("#s2"), $("#s3")];
    function go(i) {
      steps.forEach(function (s, j) { s.hidden = j !== i; });
      $$(".stepper i").forEach(function (b, j) { b.classList.toggle("is-on", j <= i); });
      $("#step-label").textContent = "Step " + (i + 1) + " of 3 · " + ["Your account", "Your company", "Your first search"][i];
      var f = steps[i].querySelector("input,select"); if (f) f.focus();
    }
    $$("[data-back]").forEach(function (b) { b.addEventListener("click", function () { go(+b.dataset.back - 1); }); });

    s1.addEventListener("submit", function (e) {
      e.preventDefault(); clear(s1); var box = $("#err1"); box.innerHTML = "";
      var email = $("#email").value.trim().toLowerCase();
      if (!$("#name").value.trim()) return err(box, $("#name"), "Enter your name so your team can recognise you.");
      if (!emailOk(email)) return err(box, $("#email"), "That email doesn't look right. Check for a typo, like you@company.com.");
      if (pw.value.length < 10) return err(box, pw, "Use at least 10 characters for your password.");
      if (!$("#agree").checked) return err(box, $("#agree"), "Please accept the Terms and Privacy Policy to continue.");
      data.name = $("#name").value.trim().slice(0, 120); data.email = email;
      var dom = email.split("@")[1];
      if (FREEMAIL.indexOf(dom) < 0) {
        var base = dom.split(".")[0].replace(/[-_]/g, " ");
        $("#co").value = base.replace(/\b\w/g, function (c) { return c.toUpperCase(); });
        LS.toast("Found your company from " + dom);
      }
      if (data.q) $("#icp").value = data.q;
      go(1);
    });
    $("#s2").addEventListener("submit", function (e) { e.preventDefault(); data.company = $("#co").value.trim(); data.role = $("#role").value; var t = $("input[name=ts]:checked"); data.team = t ? t.value : ""; go(2); });
    function finish(skip) {
      var icp = skip ? "" : $("#icp").value.trim();
      var user = { name: data.name, email: data.email, company: data.company || "Your Company", role: data.role, team: data.team, plan: data.plan === "free" || data.plan === "payg" ? "free" : data.plan, markets: $$("#s3 input[type=checkbox]:checked").map(function (c) { return c.value; }).filter(Boolean), sample: !skip && $("#sample").checked, created: Date.now() };
      enter(user, icp ? "app.html#/search?q=" + encodeURIComponent(icp) : "app.html#/home");
    }
    $("#s3").addEventListener("submit", function (e) { e.preventDefault(); finish(false); });
    $("#skip3").addEventListener("click", function () { finish(true); });
  }

  /* ---------- log in ---------- */
  var lf = $("#login");
  if (lf) lf.addEventListener("submit", function (e) {
    e.preventDefault(); clear(lf); var box = $("#err"), email = $("#email").value.trim().toLowerCase();
    if (!emailOk(email)) return err(box, $("#email"), "Enter the email you signed up with.");
    if (!$("#pw").value) return err(box, $("#pw"), "Enter your password.");
    var u = LS.store("user") || {};
    enter({ name: u.email === email && u.name ? u.name : email.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); }), email: email, company: u.company || "Your Company", plan: u.plan || "growth" });
  });

  /* ---------- forgot password ---------- */
  var ff = $("#forgot");
  if (ff) ff.addEventListener("submit", function (e) {
    e.preventDefault(); clear(ff); $("#done").innerHTML = "";
    var email = $("#email").value.trim().toLowerCase();
    if (!emailOk(email)) return err($("#err"), $("#email"), "Enter the email you signed up with.");
    $("#done").innerHTML = '<div class="callout callout--ok">' + LS.icon("check") + "<span>If an account exists for <b>" + LS.esc(email) + "</b>, a reset link is on its way. Prototype: no email is sent.</span></div>";
  });
})();
