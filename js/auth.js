(function () {
  "use strict";
  var L = window.LSD, form = document.getElementById("form"), mode = form.getAttribute("data-mode"), msg = document.getElementById("msg");
  function say(t, bad) { msg.innerHTML = '<div class="alert ' + (bad ? "alert--bad" : "alert--ok") + '">' + t + "</div>"; }
  var d = document.querySelector(".demo"); if (d && mode !== "forgot") d.insertAdjacentHTML("afterbegin", "Demo sign-in: any valid email and a password of 8+ characters works. ");
  var nextUrl = new URLSearchParams(location.search).get("next"); if (!/^[a-z0-9-]+\.html$/i.test(nextUrl || "")) nextUrl = "find-people.html";
  if (L.user() && mode !== "forgot") { location.replace(nextUrl); return; }
  var pw = document.getElementById("pass"), show = document.getElementById("showpw");
  if (show) show.addEventListener("click", function () { var t = pw.type === "password"; pw.type = t ? "text" : "password"; show.textContent = t ? "Hide" : "Show"; });
  var meter = document.getElementById("meter");
  if (meter && pw) pw.addEventListener("input", function () { var v = pw.value, s = (v.length >= 8) + (/[A-Z]/.test(v) && /[a-z]/.test(v)) + /\d/.test(v) + /[^A-Za-z0-9]/.test(v); meter.style.width = s * 25 + "%"; meter.style.background = s < 2 ? "#c53030" : s < 3 ? "#b7791f" : "#0f9d58"; });
  var emailOk = function (e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e); };
  form.addEventListener("submit", function (e) {
    e.preventDefault(); msg.innerHTML = "";
    var email = form.email.value.trim().toLowerCase();
    if (!emailOk(email)) return say("Enter a valid email address.", true);
    if (mode === "forgot") return say("If an account exists for " + email.replace(/</g, "") + ", a reset link is on its way. This demo does not send email yet, so contact us at leadscoutdata@gmail.com if you are locked out.");
    if (form.password.value.length < 8) return say("Your password must be at least 8 characters.", true);
    var users = L.store("lsd-users") || [];
    if (mode === "signup") {
      if (!form.name.value.trim()) return say("Enter your name.", true);
      if (!document.getElementById("agree").checked) return say("Please accept the Terms, Acceptable Use and Privacy Policy to continue.", true);
      if (users.some(function (u) { return u.email === email; })) return say('An account with this email already exists on this device. <a href="login.html">Log in</a>.', true);
      var u = { name: form.name.value.trim(), email: email, company: form.company.value.trim(), marketing: document.getElementById("mkt").checked, created: Date.now() };
      users.push(u); L.store("lsd-users", users); L.setUser(u);
    } else {
      var found = users.filter(function (x) { return x.email === email; })[0] || { name: email.split("@")[0], email: email, created: Date.now() };
      L.setUser(found);
    }
    location.href = nextUrl;
  });
})();
