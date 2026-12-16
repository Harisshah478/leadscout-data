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
  /* ---------- Cards and billing details (per account) ---------- */
  function brandOf(n) { if (/^4/.test(n)) return "Visa"; if (/^(5[1-5]|2(2[2-9][1-9]|2[3-9]|[3-6]|7[01]|720))/.test(n)) return "Mastercard"; if (/^3[47]/.test(n)) return "Amex"; if (/^(6011|65|64[4-9])/.test(n)) return "Discover"; return "Card"; }
  function luhn(n) { var s = 0, d = false; for (var i = n.length - 1; i >= 0; i--) { var x = +n[i]; if (d) { x *= 2; if (x > 9) x -= 9; } s += x; d = !d; } return s % 10 === 0; }
  function note(sel, t, bad) { $(sel).innerHTML = '<div class="alert ' + (bad ? "alert--bad" : "alert--ok") + '">' + esc(t) + "</div>"; }
  function renderCards() {
    var b = L.billing.get(), cards = b.cards;
    $("#cards").innerHTML = cards.map(function (c) { return '<div class="cardrow"><b>' + esc(c.brand) + " &bull;&bull;&bull;&bull; " + esc(c.last4) + '</b><span class="grow">' + esc(c.name) + " &middot; exp " + esc(c.exp) + "</span>" + (c.def ? '<span class="tag">Default</span>' : '<button class="btn btn--ghost" type="button" data-def="' + c.id + '">Make default</button>') + '<button class="btn btn--ghost" type="button" data-rm="' + c.id + '">Remove</button></div>'; }).join("") || '<p class="note">No card saved yet. Add one below to buy credits.</p>';
    var sel = $("#paywith"), cur = sel.value;
    sel.innerHTML = cards.length ? cards.map(function (c) { return '<option value="' + c.id + '">' + esc(c.brand) + " ending " + esc(c.last4) + (c.def ? " (default)" : "") + "</option>"; }).join("") : '<option value="">Add a card first</option>';
    sel.value = cards.some(function (c) { return c.id === cur; }) ? cur : (cards.filter(function (c) { return c.def; })[0] || cards[0] || {}).id || "";
  }
  $("#cards").addEventListener("click", function (e) {
    var b = L.billing.get(), d = e.target.closest("[data-def]"), r = e.target.closest("[data-rm]");
    if (d) b.cards.forEach(function (c) { c.def = c.id === d.getAttribute("data-def"); });
    else if (r) { b.cards = b.cards.filter(function (c) { return c.id !== r.getAttribute("data-rm"); }); if (b.cards.length && !b.cards.some(function (c) { return c.def; })) b.cards[0].def = true; }
    else return;
    L.billing.set(b); renderCards();
  });
  var cf = $("#cardform");
  cf.ccnum.addEventListener("input", function () { var d = this.value.replace(/\D/g, "").slice(0, 19); this.value = d.replace(/(.{4})/g, "$1 ").trim(); });
  cf.ccexp.addEventListener("input", function () { var d = this.value.replace(/\D/g, "").slice(0, 4); this.value = d.length > 2 ? d.slice(0, 2) + "/" + d.slice(2) : d; });
  cf.addEventListener("submit", function (e) {
    e.preventDefault();
    var num = cf.ccnum.value.replace(/\D/g, ""), name = cf.ccname.value.trim(), exp = cf.ccexp.value, cvc = cf.cccvc.value, m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(exp), now = new Date();
    if (!name) return note("#cardmsg", "Enter the name on the card.", true);
    if (num.length < 13 || num.length > 19 || !luhn(num)) return note("#cardmsg", "That card number is not valid. Check it and try again.", true);
    if (!m || +("20" + m[2]) < now.getFullYear() || (+("20" + m[2]) === now.getFullYear() && +m[1] < now.getMonth() + 1)) return note("#cardmsg", "Enter a valid, unexpired date as MM/YY.", true);
    if (!/^\d{3,4}$/.test(cvc)) return note("#cardmsg", "Enter the 3 or 4 digit CVC.", true);
    var b = L.billing.get(), last4 = num.slice(-4), brand = brandOf(num);
    if (b.cards.some(function (c) { return c.last4 === last4 && c.brand === brand && c.exp === exp; })) return note("#cardmsg", "That card is already saved.", true);
    b.cards.push({ id: "c" + Date.now().toString(36), brand: brand, last4: last4, exp: exp, name: name, def: !b.cards.length });
    L.billing.set(b); cf.reset(); num = cvc = null; /* full number and CVC are never kept */
    note("#cardmsg", brand + " ending " + last4 + " saved to your account."); renderCards();
  });
  var inf = $("#infoform"), FIELDS = ["name", "company", "email", "address", "city", "country", "tax"];
  (function () { var i = L.billing.get().info, u = L.user() || {}; FIELDS.forEach(function (k) { inf[k].value = i[k] != null ? i[k] : (k === "email" ? u.email || "" : k === "name" ? u.name || "" : k === "company" ? u.company || "" : ""); }); })();
  inf.addEventListener("submit", function (e) { e.preventDefault(); var b = L.billing.get(); FIELDS.forEach(function (k) { b.info[k] = inf[k].value.trim(); }); L.billing.set(b); note("#infomsg", "Billing details saved to your account."); });

  $("#buyform").addEventListener("submit", function (e) {
    e.preventDefault(); var rs = Math.floor(+$("#rs").value || 0); if (rs < 1) return;
    var card = L.billing.get().cards.filter(function (c) { return c.id === $("#paywith").value; })[0];
    if (!card) { var t0 = $("#toast"); if (t0) { t0.textContent = "Add a card first to buy credits"; t0.hidden = false; setTimeout(function () { t0.hidden = true; }, 2800); } cf.ccname.focus(); return; }
    C.add(C.forRs(rs), "Bought " + C.forRs(rs) + " credits (Rs " + rs + ", " + card.brand + " ending " + card.last4 + ", demo)"); render();
    var t = $("#toast"); if (t) { t.textContent = C.forRs(rs) + " credits added"; t.hidden = false; setTimeout(function () { t.hidden = true; }, 2800); }
  });
  renderCards();
  document.addEventListener("lsd-credits", render); render();
})();
