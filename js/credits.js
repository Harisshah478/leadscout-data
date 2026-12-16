(function () {
  "use strict";
  var L = window.LSD, C = L.credits, $ = function (s) { return document.querySelector(s); };
  var PACKS = [50, 100, 250, 500, 1000];
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function render() {
    var bal = C.balance(), used = (Object.keys(L.makeVault("people").spent).length + Object.keys(L.makeVault("companies").spent).length);
    $("#c-bal").textContent = bal.toLocaleString(); $("#c-worth").textContent = "Rs " + (bal / C.perRs).toLocaleString(undefined, { maximumFractionDigits: 1 }); $("#c-used").textContent = used.toLocaleString();
    $("#ledger").innerHTML = C.ledger().map(function (e) { return "<tr><td>" + new Date(e.t).toLocaleString() + "</td><td>" + esc(e.note) + '</td><td class="' + (e.delta >= 0 ? "pos" : "neg") + '">' + (e.delta > 0 ? "+" : "") + e.delta + "</td><td>" + e.balance + "</td></tr>"; }).join("") || '<tr><td colspan="4">No activity yet.</td></tr>';
    est();
  }
  function est() { var rs = Math.floor(+$("#rs").value || 0); $("#est").innerHTML = rs > 0 ? "Rs " + rs.toLocaleString() + " &rarr; <b>" + C.forRs(rs).toLocaleString() + " credits</b> (unlocks " + C.forRs(rs).toLocaleString() + " net new records)" : "Enter an amount of Rs 1 or more."; }
  $("#packs").innerHTML = PACKS.map(function (p) { return '<button type="button" class="pack" data-rs="' + p + '"><b>Rs ' + p.toLocaleString() + "</b><span>" + C.forRs(p).toLocaleString() + " credits</span></button>"; }).join("");
  $("#packs").addEventListener("click", function (e) { var b = e.target.closest("[data-rs]"); if (!b) return; $("#rs").value = b.getAttribute("data-rs"); est(); $$packs(b); });
  function $$packs(sel) { document.querySelectorAll(".pack").forEach(function (x) { x.classList.toggle("is-on", x === sel); }); }
  $("#rs").addEventListener("input", function () { est(); $$packs(null); });
  $("#buyform").addEventListener("submit", function (e) {
    e.preventDefault(); var rs = Math.floor(+$("#rs").value || 0); if (rs < 1) return;
    C.add(C.forRs(rs), "Bought " + C.forRs(rs) + " credits (Rs " + rs + ", demo)"); render();
    var t = $("#toast"); if (t) { t.textContent = C.forRs(rs) + " credits added"; t.hidden = false; setTimeout(function () { t.hidden = true; }, 2800); }
  });
  document.addEventListener("lsd-credits", render); render();
})();
