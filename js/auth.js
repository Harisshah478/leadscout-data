(function () {
  "use strict";
  /* Sign up / log in / forgot password.
     Accounts live only in this browser (no server yet). Passwords are never stored: only a salted
     PBKDF2-SHA-256 hash (150,000 iterations, random 16-byte salt) is kept, and login verifies it. */
  var L = window.LSD, form = document.getElementById("form"), mode = form.getAttribute("data-mode"), msg = document.getElementById("msg");
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function say(html, bad) { msg.innerHTML = '<div class="alert ' + (bad ? "alert--bad" : "alert--ok") + '">' + html + "</div>"; }
  var d = document.querySelector(".demo"); if (d && mode !== "forgot") d.insertAdjacentHTML("afterbegin", "Accounts are stored only in this browser. Your password is hashed and never leaves your device. ");
  var nextUrl = new URLSearchParams(location.search).get("next"); if (!/^[a-z0-9-]+\.html(\?[^#<>"\s]*)?$/i.test(nextUrl || "")) nextUrl = "find-people.html";
  if (L.user() && mode !== "forgot") { location.replace(nextUrl); return; }
  var pw = document.getElementById("pass"), show = document.getElementById("showpw");
  if (show) show.addEventListener("click", function () { var t = pw.type === "password"; pw.type = t ? "text" : "password"; show.textContent = t ? "Hide" : "Show"; show.setAttribute("aria-label", t ? "Hide password" : "Show password"); });
  var meter = document.getElementById("meter");
  if (meter && pw) pw.addEventListener("input", function () { var v = pw.value, s = (v.length >= 8) + (/[A-Z]/.test(v) && /[a-z]/.test(v)) + /\d/.test(v) + /[^A-Za-z0-9]/.test(v); meter.style.width = s * 25 + "%"; meter.style.background = s < 2 ? "#c53030" : s < 3 ? "#b7791f" : "#0f9d58"; });
  var emailOk = function (e) { return /^[^\s@<>"'&]+@[^\s@<>"'&]+\.[^\s@<>"'&]{2,}$/.test(e) && e.length <= 254; };

  /* ---- password hashing (Web Crypto) ---- */
  var ITER = 150000;
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }
  function unhex(h) { var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16); return a; }
  function hashPw(pass, saltHex, iter) {
    var salt = saltHex ? unhex(saltHex) : crypto.getRandomValues(new Uint8Array(16)), it = iter || ITER;
    return crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveBits"])
      .then(function (k) { return crypto.subtle.deriveBits({ name: "PBKDF2", salt: salt, iterations: it, hash: "SHA-256" }, k, 256); })
      .then(function (bits) { return { salt: hex(salt), hash: hex(bits), iter: it }; });
  }
  function same(a, b) { if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
  function publicUser(u) { return { name: u.name, email: u.email, company: u.company || "", created: u.created }; } /* never put the hash in the session */

  /* ---- simple attempt limiter: 5 wrong passwords -> wait 60 s ---- */
  function lockInfo() { return L.store("lsd-auth-fail") || {}; } /* shared by every tab of this browser */
  function setLock(o) { L.store("lsd-auth-fail", o); }

  var busy = false, btn = form.querySelector("button[type=submit]");
  form.addEventListener("submit", function (e) {
    e.preventDefault(); if (busy) return; msg.innerHTML = "";
    var email = form.email.value.trim().toLowerCase();
    if (!emailOk(email)) return say("Enter a valid email address.", true);
    if (mode === "forgot") return say("If an account exists for " + esc(email) + ", you can reset it here once email sending is switched on. Until then, contact us at leadscoutdata@gmail.com if you are locked out.");
    var pass = form.password.value;
    if (pass.length < 8) return say("Your password must be at least 8 characters.", true);
    if (pass.length > 200) return say("That password is too long.", true);
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) return say("Your browser cannot sign in securely here. Please use an up-to-date browser over HTTPS.", true);
    var users = L.store("lsd-users") || [];
    var lk = lockInfo(); if (lk.until && Date.now() < lk.until) return say("Too many attempts. Please wait a minute and try again.", true);

    busy = true; if (btn) btn.disabled = true;
    function done() { busy = false; if (btn) btn.disabled = false; }

    if (mode === "signup") {
      if (!form.name.value.trim()) { done(); return say("Enter your name.", true); }
      if (!document.getElementById("agree").checked) { done(); return say("Please accept the Terms, Acceptable Use and Privacy Policy to continue.", true); }
      if (users.some(function (u) { return u.email === email; })) { done(); return say('An account with this email already exists on this device. <a href="login.html">Log in</a>.', true); }
      hashPw(pass).then(function (h) {
        var u = { name: form.name.value.trim().slice(0, 120), email: email, company: form.company.value.trim().slice(0, 160), marketing: document.getElementById("mkt").checked, created: Date.now(), pw: h };
        users.push(u); L.store("lsd-users", users); L.setUser(publicUser(u)); location.href = nextUrl;
      }).catch(function () { done(); say("Something went wrong creating your account. Please try again.", true); });
      return;
    }

    /* log in */
    var found = users.filter(function (x) { return x.email === email; })[0];
    function fail() {
      var l = lockInfo(), n = (l.n || 0) + 1; setLock(n >= 5 ? { n: 0, until: Date.now() + 60000 } : { n: n });
      done(); say('Email or password is incorrect. New here? <a href="signup.html">Create an account</a>.', true);
    }
    if (!found) { hashPw(pass).then(fail, fail); return; } /* same work either way, so timing does not reveal which emails exist */
    var check = found.pw ? hashPw(pass, found.pw.salt, found.pw.iter).then(function (h) { return same(h.hash, found.pw.hash); })
                         : hashPw(pass).then(function (h) { found.pw = h; L.store("lsd-users", users); return true; }); /* older account without a password: this login sets it */
    check.then(function (ok) {
      if (!ok) return fail();
      setLock({}); L.setUser(publicUser(found)); location.href = nextUrl;
    }).catch(function () { done(); say("Something went wrong signing in. Please try again.", true); });
  });
})();
