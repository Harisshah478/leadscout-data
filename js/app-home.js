(function () {
  "use strict";
  var L = window.LSD, $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var u = L.user(), hist = L.store("lsd-fp-history") || [], sp = Object.keys(L.savedPeople()).length, sc = Object.keys(L.savedCompanies()).length, lists = L.lists();
  $("#hello").textContent = u ? "Welcome back, " + (u.name || u.email).split(" ")[0] : "Welcome to LeadScout";
  $("#stats").innerHTML = [[L.PEOPLE.length, "sample people to search"], [L.COMPANIES.length, "sample companies"], [sp + sc, "saved records"], [lists.length, "custom lists"]].map(function (s) { return '<div class="stat"><b>' + s[0] + "</b><span>" + s[1] + "</span></div>"; }).join("");
  $("#recent").innerHTML = hist.length ? hist.slice(0, 5).map(function (h) {
    var n = 0, bits = []; Object.keys(h.f || {}).forEach(function (k) { var v = h.f[k]; if (Array.isArray(v) && v.length) { n++; bits.push(k + ": " + v.join(", ")); } else if (v && v.inc && v.inc.length) { n++; bits.push("title: " + v.inc.join(", ")); } });
    if (h.q) bits.unshift('"' + h.q + '"');
    return '<a class="hist" href="find-people.html?recent=' + hist.indexOf(h) + '"><div class="hist__main"><div class="hist__top"><b>' + (n + (h.q ? 1 : 0)) + " filters</b></div><div class=\"hist__sum\">" + esc(bits.slice(0, 3).join("  |  ")) + "</div></div></a>";
  }).join("") : '<p style="color:var(--text-3);margin:0">No searches yet. <a href="find-people.html" style="color:var(--accent)">Run your first search</a>.</p>';
  var steps = [["Create an account", !!u, "signup.html"], ["Run a people search", hist.length > 0, "find-people.html"], ["Save a person or company", sp + sc > 0, "find-people.html"], ["Create a list", lists.length > 0, "lists.html"], ["Request your 100 free contacts", !!L.store("lsd-trial-requested"), "index.html#free-trial"]];
  var done = steps.filter(function (s) { return s[1]; }).length;
  $("#bar").style.width = Math.round(done / steps.length * 100) + "%";
  $("#check").innerHTML = steps.map(function (s) { return '<li class="' + (s[1] ? "done" : "") + '"><i class="dot"></i><span>' + s[0] + "</span>" + (s[1] ? "" : '<a href="' + s[2] + '">Start</a>') + "</li>"; }).join("");
})();
