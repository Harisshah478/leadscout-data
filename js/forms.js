/* Public forms (opt-out / data requests): validate, post to the form service, show the result in place. */
(function () {
  "use strict";
  var $ = LS.$;
  LS.$$("[data-form]").forEach(function (form) {
    var btn = form.querySelector("button[type=submit]");
    var status = document.createElement("div");
    status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite");
    form.appendChild(status);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      status.className = ""; status.textContent = "";
      var bad = Array.prototype.filter.call(form.elements, function (el) { return el.willValidate && !el.checkValidity(); });
      Array.prototype.forEach.call(form.elements, function (el) { el.removeAttribute && el.removeAttribute("aria-invalid"); });
      if (bad.length) {
        bad.forEach(function (el) { el.setAttribute("aria-invalid", "true"); });
        status.className = "callout callout--warn"; status.textContent = "Please complete the highlighted fields.";
        bad[0].focus(); return;
      }
      if (btn.disabled) return;
      var label = btn.textContent; btn.disabled = true; btn.textContent = "Sending…";
      var done = function (ok) {
        btn.disabled = false; btn.textContent = label;
        status.className = "callout " + (ok ? "callout--ok" : "callout--warn");
        status.textContent = ok ? (form.getAttribute("data-success") || "Thanks, we received your request.")
          : "We could not send this. Please email leadscoutdata@gmail.com instead.";
        if (ok) form.reset();
      };
      if (!window.fetch) return done(false);
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (r) { done(r.ok); }, function () { done(false); });
    });
  });
})();
