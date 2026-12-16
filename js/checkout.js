(function () {
  "use strict";
  var L = window.LSD, C = L.credits, $ = function (s) { return document.querySelector(s); };
  var PACKS = [50, 100, 250, 500, 1000], MAX_RS = 100000;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function rsText(n) { return "Rs " + n.toLocaleString(); }
  var qs = new URLSearchParams(location.search), f = $("#coform"), paying = false;

  /* ---------- Receipt view ---------- */
  function showReceipt(o, fresh) {
    $("#checkout").hidden = true; $("#receipt").hidden = false;
    var d = new Date(o.t), line = function (a, b) { return '<div class="sumrow"><span>' + a + "</span><b>" + b + "</b></div>"; };
    $("#receipt-body").innerHTML =
      (fresh ? '<div class="alert alert--ok"><b>Payment complete (demo).</b> ' + o.credits.toLocaleString() + " credits were added to your account. A copy is kept under Billing.</div>" : "") +
      "<h1>Receipt</h1><p class=\"note\"><b>Demo receipt:</b> issued by a demo checkout where no money moved. It is not a tax invoice.</p>" +
      line("Order number", esc(o.id)) + line("Date", esc(d.toLocaleString())) +
      line("Billed to", esc(o.name) + (o.company ? ", " + esc(o.company) : "")) + line("Email", esc(o.email)) +
      (o.address || o.city || o.country ? line("Address", esc([o.address, o.city, o.country].filter(Boolean).join(", "))) : "") +
      (o.tax ? line("Tax / NTN", esc(o.tax)) : "") +
      line("Item", o.credits.toLocaleString() + " LeadScout Data credits") + line("Rate", "Rs 1 = 2 credits") +
      line("Taxes", "None added") + '<div class="sumrow sumrow--total"><span>Total paid</span><b>' + rsText(o.rs) + " PKR</b></div>" +
      line("Payment method", esc(o.brand) + " ending " + esc(o.last4)) +
      '<p class="note">Seller: LeadScout Data, leadscoutdata@gmail.com. Credits are delivered digitally to your account immediately. Refunds and replacements: see the <a href="refund-policy.html">Refund Policy</a>.</p>';
  }
  if (qs.get("receipt")) {
    var found = (L.billing.get().orders || []).filter(function (o) { return o.id === qs.get("receipt"); })[0];
    if (found) { showReceipt(found, false); } else { $("#checkout").hidden = false; }
    if (found) { $("#print").addEventListener("click", function () { window.print(); }); return; }
    $("#comsg").innerHTML = '<div class="alert alert--bad" role="alert">We could not find that receipt in this account. Your orders are listed on the <a href="credits.html">Billing page</a>.</div>';
  }
  $("#print").addEventListener("click", function () { window.print(); });

  /* ---------- Order summary ---------- */
  function amount() { var v = Math.floor(+$("#rs").value || 0); return Math.max(0, Math.min(MAX_RS, v)); }
  function summary() {
    var rs = amount();
    $("#s-credits").textContent = C.forRs(rs).toLocaleString(); $("#s-sub").textContent = rsText(rs); $("#s-total").textContent = rsText(rs);
    $("#paybtn").textContent = rs > 0 ? "Pay " + rsText(rs) + " (demo)" : "Enter an amount";
    document.querySelectorAll(".pack").forEach(function (x) { x.classList.toggle("is-on", +x.getAttribute("data-rs") === rs); });
  }
  $("#packs").innerHTML = PACKS.map(function (p) { return '<button type="button" class="pack" data-rs="' + p + '"><b>' + rsText(p) + "</b><span>" + C.forRs(p).toLocaleString() + " credits</span></button>"; }).join("");
  $("#packs").addEventListener("click", function (e) { var b = e.target.closest("[data-rs]"); if (b) { $("#rs").value = b.getAttribute("data-rs"); summary(); } });
  $("#rs").addEventListener("input", summary);
  var pre = Math.floor(+qs.get("rs") || 0); if (pre > 0) $("#rs").value = Math.min(pre, MAX_RS);

  /* ---------- Billing details (prefilled from the account) ---------- */
  var b0 = L.billing.get(), info = b0.info || {}, u = L.user() || {};
  ["name", "company", "email", "address", "city", "country", "tax"].forEach(function (k) { f[k].value = info[k] != null && info[k] !== "" ? info[k] : (k === "email" ? u.email || "" : k === "name" ? u.name || "" : k === "company" ? u.company || "" : ""); });

  /* ---------- Payment method ---------- */
  function brandOf(n) { if (/^4/.test(n)) return "Visa"; if (/^(5[1-5]|2(2[2-9][1-9]|2[3-9]|[3-6]|7[01]|720))/.test(n)) return "Mastercard"; if (/^3[47]/.test(n)) return "Amex"; if (/^(6011|65|64[4-9])/.test(n)) return "Discover"; return "Card"; }
  function luhn(n) { var s = 0, d = false; for (var i = n.length - 1; i >= 0; i--) { var x = +n[i]; if (d) { x *= 2; if (x > 9) x -= 9; } s += x; d = !d; } return s % 10 === 0; }
  function renderMethods() {
    var cards = L.billing.get().cards;
    $("#methods").innerHTML = cards.map(function (c, i) { return '<label class="pm"><input type="radio" name="pm" value="' + c.id + '"' + ((c.def || (!cards.some(function (x) { return x.def; }) && i === 0)) ? " checked" : "") + "><b>" + esc(c.brand) + " &bull;&bull;&bull;&bull; " + esc(c.last4) + "</b><span>exp " + esc(c.exp) + "</span></label>"; }).join("") +
      '<label class="pm"><input type="radio" name="pm" value="new"' + (cards.length ? "" : " checked") + "><b>Use a new card</b></label>";
    toggleNew();
  }
  function pm() { var r = f.querySelector('input[name="pm"]:checked'); return r ? r.value : "new"; }
  function toggleNew() { $("#newcard").hidden = pm() !== "new"; }
  $("#methods").addEventListener("change", toggleNew);
  f.ccnum.addEventListener("input", function () { var d = this.value.replace(/\D/g, "").slice(0, 19); this.value = d.replace(/(.{4})/g, "$1 ").trim(); });
  f.ccexp.addEventListener("input", function () { var d = this.value.replace(/\D/g, "").slice(0, 4); this.value = d.length > 2 ? d.slice(0, 2) + "/" + d.slice(2) : d; });

  function fail(t, el) { $("#comsg").innerHTML = '<div class="alert alert--bad" role="alert">' + esc(t) + "</div>"; if (el && el.focus) el.focus(); return false; }

  /* ---------- Pay ---------- */
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    if (paying) return; /* never charge twice for one click/Enter */
    var rs = amount(); if (rs < 1) return fail("Enter an amount of Rs 1 or more.", $("#rs"));
    if (!f.name.value.trim()) return fail("Enter your full name for the receipt.", f.name);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.value.trim())) return fail("Enter a valid email address for your receipt.", f.email);
    if (!f.country.value.trim()) return fail("Enter your country.", f.country);
    var billing = L.billing.get(), card, method = pm();
    if (method === "new") {
      var num = f.ccnum.value.replace(/\D/g, ""), exp = f.ccexp.value, cvc = f.cccvc.value, m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(exp), now = new Date();
      if (!f.ccname.value.trim()) return fail("Enter the name on the card.", f.ccname);
      if (num.length < 13 || num.length > 19 || !luhn(num)) return fail("That card number is not valid. Check it and try again.", f.ccnum);
      if (!m || +("20" + m[2]) < now.getFullYear() || (+("20" + m[2]) === now.getFullYear() && +m[1] < now.getMonth() + 1)) return fail("Enter a valid, unexpired date as MM/YY.", f.ccexp);
      if (!/^\d{3,4}$/.test(cvc)) return fail("Enter the 3 or 4 digit CVC.", f.cccvc);
      card = { id: "c" + Date.now().toString(36), brand: brandOf(num), last4: num.slice(-4), exp: exp, name: f.ccname.value.trim(), def: !billing.cards.length };
    } else {
      card = billing.cards.filter(function (c) { return c.id === method; })[0]; if (!card) return fail("Choose a payment method.", null);
      var cm = /^(\d{2})\/(\d{2})$/.exec(card.exp || ""), nw = new Date();
      if (!cm || +("20" + cm[2]) < nw.getFullYear() || (+("20" + cm[2]) === nw.getFullYear() && +cm[1] < nw.getMonth() + 1)) return fail("That saved card has expired. Use a new card or remove it on the Billing page.", null);
    }
    if (!f.agree_terms.checked) return fail("Please agree to the Terms, Privacy Policy and Refund Policy to continue.", f.agree_terms);
    if (!f.agree_digital.checked) return fail("Please confirm you understand how digital credits and refunds work.", f.agree_digital);

    paying = true; var btn = $("#paybtn"); btn.disabled = true; btn.textContent = "Processing\u2026"; $("#comsg").innerHTML = "";
    var saveIt = method === "new" && f.savecard.checked;
    f.cccvc.value = ""; f.ccnum.value = ""; /* the full number and CVC are never kept anywhere */
    setTimeout(function () { /* stands in for the payment provider round trip */
      var credits = C.forRs(rs), id = "LSD-" + Date.now().toString(36).toUpperCase();
      var order = { id: id, t: Date.now(), rs: rs, credits: credits, brand: card.brand, last4: card.last4, name: f.name.value.trim(), company: f.company.value.trim(), email: f.email.value.trim(), address: f.address.value.trim(), city: f.city.value.trim(), country: f.country.value.trim(), tax: f.tax.value.trim() };
      var b = L.billing.get(); b.orders = b.orders || []; b.orders.unshift(order);
      ["name", "company", "email", "address", "city", "country", "tax"].forEach(function (k) { b.info[k] = order[k]; });
      if (saveIt && !b.cards.some(function (c) { return c.last4 === card.last4 && c.brand === card.brand && c.exp === card.exp; })) b.cards.push(card);
      L.billing.set(b);
      C.add(credits, "Bought " + credits + " credits (Rs " + rs + ", " + card.brand + " ending " + card.last4 + ", order " + id + ", demo)");
      history.replaceState(null, "", "checkout.html?receipt=" + encodeURIComponent(id));
      showReceipt(order, true); window.scrollTo(0, 0);
    }, 900);
  });

  renderMethods(); summary();
})();
