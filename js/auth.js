(function () {
  "use strict";

  /* Where users go after a successful sign-in. */
  var AFTER_LOGIN = "lead-finder.html";

  /* Sign-in is NOT connected to a real service yet. When an auth provider is
     chosen (Firebase, Supabase, Clerk and so on), define window.lsdAuth before
     this script loads, with these promise-returning methods:

       window.lsdAuth = {
         signInWithEmail:  function (email, password) { return Promise },
         signUpWithEmail:  function (name, email, password) { return Promise },
         signInWithProvider: function ("google" | "microsoft") { return Promise },
         sendPasswordReset: function (email) { return Promise }
       };

     Each should resolve on success; reject with an Error (its message is shown
     to the user) on failure. Until then every action shows a clear
     "not connected yet" notice and nothing is stored or sent anywhere. */

  var NOT_CONNECTED = "Sign-in is not connected yet. This page is a preview of the login screen, so no account was created or checked.";

  var form = document.querySelector("[data-auth-form]");
  if (!form) return;

  var mode = form.getAttribute("data-auth-form"); /* login | signup */
  var status = document.getElementById("auth-status");
  var submit = form.querySelector("button[type=submit]");

  function showStatus(text) {
    status.textContent = text;
    status.hidden = false;
  }

  function setError(input, message) {
    var out = document.getElementById(input.id + "-error");
    if (message) {
      input.setAttribute("aria-invalid", "true");
      out.textContent = message;
      out.hidden = false;
    } else {
      input.removeAttribute("aria-invalid");
      out.textContent = "";
      out.hidden = true;
    }
  }

  function validEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  }

  function run(promiseFactory, onSuccess) {
    var auth = window.lsdAuth;
    if (!auth) { showStatus(NOT_CONNECTED); return; }
    status.hidden = true;
    if (submit) submit.disabled = true;
    promiseFactory(auth)
      .then(function () { (onSuccess || function () { window.location.href = AFTER_LOGIN; })(); })
      .catch(function (err) { showStatus((err && err.message) || "Something went wrong. Please try again."); })
      .then(function () { if (submit) submit.disabled = false; });
  }

  /* show / hide password */
  var toggles = document.querySelectorAll("[data-toggle-password]");
  Array.prototype.forEach.call(toggles, function (btn) {
    var input = document.getElementById(btn.getAttribute("data-toggle-password"));
    btn.addEventListener("click", function () {
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "Hide" : "Show";
      btn.setAttribute("aria-pressed", show ? "true" : "false");
    });
  });

  /* provider buttons */
  var providerBtns = document.querySelectorAll("[data-provider]");
  Array.prototype.forEach.call(providerBtns, function (btn) {
    btn.addEventListener("click", function () {
      run(function (auth) { return auth.signInWithProvider(btn.getAttribute("data-provider")); });
    });
  });

  /* login view <-> forgot password view */
  var viewLogin = document.getElementById("view-login");
  var viewReset = document.getElementById("view-reset");
  var resetForm = document.getElementById("reset-form");

  function showView(name) {
    if (!viewReset) return;
    viewLogin.hidden = name !== "login";
    viewReset.hidden = name !== "reset";
    status.hidden = true;
    var focusEl = name === "reset" ? document.getElementById("reset-email") : document.getElementById("email");
    if (focusEl) focusEl.focus();
  }

  var openReset = document.getElementById("open-reset");
  var closeReset = document.getElementById("close-reset");
  if (openReset) openReset.addEventListener("click", function () { showView("reset"); });
  if (closeReset) closeReset.addEventListener("click", function () { showView("login"); });

  if (resetForm) {
    resetForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var input = document.getElementById("reset-email");
      var v = input.value.trim();
      if (!validEmail(v)) { setError(input, "Enter a valid email address."); return; }
      setError(input, "");
      run(
        function (auth) { return auth.sendPasswordReset(v); },
        function () { showStatus("If an account exists for that email, a reset link is on its way."); }
      );
    });
  }

  /* main form */
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var email = document.getElementById("email");
    var pass = document.getElementById("password");
    var name = document.getElementById("name");
    var ok = true;

    if (name) {
      if (!name.value.trim()) { setError(name, "Enter your full name."); ok = false; } else setError(name, "");
    }
    if (!validEmail(email.value.trim())) { setError(email, "Enter a valid work email address."); ok = false; } else setError(email, "");
    if (mode === "signup") {
      if (pass.value.length < 8) { setError(pass, "Use at least 8 characters."); ok = false; } else setError(pass, "");
    } else if (!pass.value) {
      setError(pass, "Enter your password."); ok = false;
    } else setError(pass, "");
    if (!ok) return;

    if (mode === "signup") {
      run(function (auth) { return auth.signUpWithEmail(name.value.trim(), email.value.trim(), pass.value); });
    } else {
      run(function (auth) { return auth.signInWithEmail(email.value.trim(), pass.value); });
    }
  });
})();
