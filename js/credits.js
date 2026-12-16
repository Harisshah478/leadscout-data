(function () {
  "use strict";
  var L = window.LSD, C = L.credits, $ = function (s) { return document.querySelector(s); };
  var PACKS = [50, 100, 250, 500, 1000];
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function n(x) { return x.toLocaleString(); }
  function render() {
    var bal = C.balance(), t = C.totals(), added = t.bought + t.free, pe = Object.keys(L.makeVault("people").spent).length, co = Object.keys(L.makeVault("companies").spent).length;
    $("#c-bal").textContent = n(bal); $("#c-spent").textContent = n(t.spent); $("#c-added").textContent = n(added);
    $("#c-paid").textContent = "Rs " + (t.bought / C.perRs).toLocaleString(undefined, { maximumFractionDigits: 1 });
    var pct = added ? Math.min(100, Math.round(t.spent / added * 100)) : 0;
    $("#c-barfill").style.width = pct + "%"; $("#c-bar").setAttribute("aria-label", pct + "% of credits used");
    $("#c-barnote").textContent = n(t.spent) + " of " + n(added) + " credits used (" + pct + "%). " + n(bal) + " left, worth Rs " + (bal / C.perRs).toLocaleString(undefined, { maximumFractionDigits: 1 }) + ".";
    $("#c-break").innerHTML = "<li><b>" + n(pe) + "</b> contacts unlocked</li><li><b>" + n(co) + "</b> companies unlocked</li><li><b>" + n(t.bought) + "</b> credits bought, <b>" + n(t.free) + "</b> free (welcome credits)</li>" + (bal < 10 ? '<li class="neg">Running low: add credits below.</li>' : "");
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
