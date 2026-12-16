(function () {
  "use strict";
  var L = window.LSD, $ = function (s) { return document.querySelector(s); };
  var u = L.user(); if (!u) { location.replace("login.html?next=account.html"); return; }
  $("#who").textContent = "Signed in as " + u.email;
  var f = $("#profile"); f.name.value = u.name || ""; f.email.value = u.email || ""; f.company.value = u.company || "";
  function msg(id, t, bad) { $(id).innerHTML = '<div class="alert ' + (bad ? "alert--bad" : "alert--ok") + '">' + t + "</div>"; }
  f.addEventListener("submit", function (e) { e.preventDefault(); u.name = f.name.value.trim(); u.email = f.email.value.trim(); u.company = f.company.value.trim(); L.setUser(u); msg("#pmsg", "Profile saved on this device."); $("#who").textContent = "Signed in as " + u.email; });
  Array.prototype.forEach.call(document.querySelectorAll("#tabs button"), function (b) { b.addEventListener("click", function () {
    Array.prototype.forEach.call(document.querySelectorAll("#tabs button"), function (x) { x.classList.toggle("is-active", x === b); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-p]"), function (s) { s.hidden = s.getAttribute("data-p") !== b.getAttribute("data-t"); });
  }); });
  var sp = Object.keys(L.savedPeople()).length + Object.keys(L.savedCompanies()).length;
  $("#planstats").innerHTML = [["Rs 1", "per verified contact"], ["100", "free contacts for new businesses"], [sp, "records saved on this device"]].map(function (s) { return '<div class="stat"><b>' + s[0] + "</b><span>" + s[1] + "</span></div>"; }).join("");
  var c = window.lsdConsent && window.lsdConsent.get(); $("#an").textContent = c && c.analytics ? "on" : "off";
  $("#export").addEventListener("click", function () {
    var out = {}; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^lsd-/.test(k) && k !== "lsd-user" && (!/^lsd-u\|/.test(k) || k.indexOf("lsd-u|" + String(u.email).toLowerCase() + "|") === 0)) { try { out[k] = JSON.parse(localStorage.getItem(k)); } catch (e) { out[k] = localStorage.getItem(k); } } }
    out.profile = { name: u.name, email: u.email, company: u.company }; L.download("leadscout-my-data.json", JSON.stringify(out, null, 2), "application/json");
  });
  $("#wipe").addEventListener("click", function () {
    if (!confirm("Delete your profile, saved records, lists and history from this device? This cannot be undone.")) return;
    Object.keys(localStorage).filter(function (k) { return /^lsd-/.test(k) && k !== "lsd-theme"; }).forEach(function (k) { localStorage.removeItem(k); }); location.href = "index.html";
  });
  $("#dark").checked = document.documentElement.getAttribute("data-theme") === "dark";
  $("#dark").addEventListener("change", function () { var t = this.checked ? "dark" : "light"; document.documentElement.setAttribute("data-theme", t); try { localStorage.setItem("lsd-theme", t); } catch (e) {} });
  $("#resetcols").addEventListener("click", function () { localStorage.removeItem("lsd-fp-cols"); localStorage.removeItem("lsd-fc-cols"); msg("#rmsg", "Table columns reset."); });
  $("#logout2").addEventListener("click", function () { L.logout(); location.href = "login.html"; });
})();
