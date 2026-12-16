(function () {
  "use strict";
  var L = window.LSD, $ = function (s) { return document.querySelector(s); };
  var u = L.user(); if (!u) { location.replace("login.html?next=account.html"); return; }
  $("#who").textContent = "Signed in as " + u.email;
  var f = $("#profile"); f.name.value = u.name || ""; f.email.value = u.email || ""; f.company.value = u.company || "";
  function msg(id, t, bad) { $(id).innerHTML = '<div class="alert ' + (bad ? "alert--bad" : "alert--ok") + '">' + t + "</div>"; }
  f.addEventListener("submit", function (e) { e.preventDefault(); u.name = f.name.value.trim(); u.company = f.company.value.trim(); L.setUser(u); /* email is the account key, so it is not editable */
    var us = L.store("lsd-users") || []; us.forEach(function (x) { if (x.email === u.email) { x.name = u.name; x.company = u.company; } }); L.store("lsd-users", us); msg("#pmsg", "Profile saved on this device."); $("#who").textContent = "Signed in as " + u.email; });
  Array.prototype.forEach.call(document.querySelectorAll("#tabs button"), function (b) { b.addEventListener("click", function () {
    Array.prototype.forEach.call(document.querySelectorAll("#tabs button"), function (x) { x.classList.toggle("is-active", x === b); x.setAttribute("aria-selected", x === b ? "true" : "false"); x.tabIndex = x === b ? 0 : -1; });
    Array.prototype.forEach.call(document.querySelectorAll("[data-p]"), function (s) { s.hidden = s.getAttribute("data-p") !== b.getAttribute("data-t"); });
  }); });
  document.getElementById("tabs").addEventListener("keydown", function (e) { /* arrow keys move between tabs */
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return; var bs = Array.prototype.slice.call(this.querySelectorAll("button")), i = bs.indexOf(document.activeElement); if (i < 0) return;
    var n = bs[(i + (e.key === "ArrowRight" ? 1 : bs.length - 1)) % bs.length]; n.focus(); n.click();
  });
  var sp = Object.keys(L.savedPeople()).length + Object.keys(L.savedCompanies()).length;
  $("#planstats").innerHTML = [["Rs 1", "per verified contact"], ["100", "free contacts for new businesses"], [sp, "records saved on this device"]].map(function (s) { return '<div class="stat"><b>' + s[0] + "</b><span>" + s[1] + "</span></div>"; }).join("");
  var c = window.lsdConsent && window.lsdConsent.get(); $("#an").textContent = c && c.analytics ? "on" : "off";
  $("#export").addEventListener("click", function () {
    var mine = "lsd-u|" + String(u.email).toLowerCase() + "|", out = {}; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(mine) === 0 || k === "lsd-theme" || k === "lsd-consent") { /* only this account's data */ try { out[k] = JSON.parse(localStorage.getItem(k)); } catch (e) { out[k] = localStorage.getItem(k); } } }
    out.profile = { name: u.name, email: u.email, company: u.company }; L.download("leadscout-my-data.json", JSON.stringify(out, null, 2), "application/json");
  });
  $("#wipe").addEventListener("click", function () {
    if (!confirm("Delete your account data (profile, credits, cards, orders, saved records, lists and history) from this device? Other accounts on this device are not affected. This cannot be undone.")) return;
    var mine = "lsd-u|" + String(u.email).toLowerCase() + "|";
    Object.keys(localStorage).filter(function (k) { return k.indexOf(mine) === 0; }).forEach(function (k) { localStorage.removeItem(k); });
    L.store("lsd-users", (L.store("lsd-users") || []).filter(function (x) { return String(x.email).toLowerCase() !== String(u.email).toLowerCase(); }));
    L.logout(); location.href = "index.html";
  });
  $("#dark").checked = document.documentElement.getAttribute("data-theme") === "dark";
  $("#dark").addEventListener("change", function () { var t = this.checked ? "dark" : "light"; document.documentElement.setAttribute("data-theme", t); try { localStorage.setItem("lsd-theme", t); } catch (e) {} });
  $("#resetcols").addEventListener("click", function () { L.store("lsd-fp-cols", null); L.store("lsd-fc-cols", null); msg("#rmsg", "Table columns reset."); });
  $("#logout2").addEventListener("click", function () { L.logout(); location.href = "login.html"; });
})();
