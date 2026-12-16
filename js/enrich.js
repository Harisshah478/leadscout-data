(function () {
  "use strict";
  var L = window.LSD, $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var rows = [], head = [], MAX = 5 * 1024 * 1024;
  function parseCSV(t) {
    var out = [], row = [], f = "", q = false, i = 0; t = t.replace(/^\uFEFF/, "");
    for (; i < t.length; i++) { var c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true; else if (c === ",") { row.push(f); f = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; row.push(f); f = ""; if (row.length > 1 || row[0] !== "") out.push(row); row = []; }
      else f += c; }
    if (f !== "" || row.length) { row.push(f); out.push(row); } return out;
  }
  function step(n) { var s = document.querySelectorAll("#steps span"); Array.prototype.forEach.call(s, function (el, i) { el.className = i + 1 < n ? "is-done" : i + 1 === n ? "is-active" : ""; }); ["s1", "s2", "s3", "s4"].forEach(function (id, i) { $("#" + id).hidden = i + 1 > n; }); }
  function err(m) { if (m) { rows = []; head = []; step(1); } $("#err").innerHTML = m ? '<div class="alert alert--bad" style="margin-top:12px">' + esc(m) + "</div>" : ""; }
  function load(file) {
    err(""); if (!file) return;
    if (file.size > MAX) return err("That file is over 5 MB. Please split it or email it to us instead.");
    var r = new FileReader(); r.onload = function () {
      var t = parseCSV(String(r.result)); if (t.length < 2) return err("We could not find any data rows. Make sure the first row holds column headers.");
      head = t[0].map(function (h) { return h.trim(); }); rows = t.slice(1); show();
    }; r.onerror = function () { err("We could not read that file."); }; r.readAsText(file);
  }
  function guess(re) { for (var i = 0; i < head.length; i++) if (re.test(head[i])) return i; return -1; }
  function show() {
    var opts = function (g) { return '<option value="-1">Not in my file</option>' + head.map(function (h, i) { return '<option value="' + i + '"' + (i === g ? " selected" : "") + ">" + esc(h || "Column " + (i + 1)) + "</option>"; }).join(""); };
    $("#map").innerHTML = [["email", "Email column", /e-?mail/i], ["name", "Full name column", /^(full )?name$|first/i], ["domain", "Company website or domain column", /website|domain|url/i], ["company", "Company name column", /company|organi[sz]ation/i]].map(function (m) { return '<label class="lbl">' + m[1] + '<select class="field" data-m="' + m[0] + '">' + opts(guess(m[2])) + "</select></label>"; }).join("");
    $("#preview").innerHTML = "<thead><tr>" + head.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") + "</tr></thead><tbody>" + rows.slice(0, 5).map(function (r) { return "<tr>" + head.map(function (_, i) { return "<td>" + esc(r[i] || "") + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody>";
    step(2);
  }
  var file = $("#file"); file.addEventListener("change", function () { load(file.files[0]); });
  var drop = $("#drop"); ["dragover", "dragenter"].forEach(function (e) { drop.addEventListener(e, function (ev) { ev.preventDefault(); drop.classList.add("is-over"); }); });
  ["dragleave", "drop"].forEach(function (e) { drop.addEventListener(e, function (ev) { ev.preventDefault(); drop.classList.remove("is-over"); }); });
  drop.addEventListener("drop", function (ev) { load(ev.dataTransfer.files[0]); });
  $("#sample").addEventListener("click", function () { L.download("leadscout-enrichment-template.csv", "Email,Full Name,Company,Website\njane@example.com,Jane Doe,Example Ltd,example.com\n"); });
  $("#to3").addEventListener("click", function () {
    var any = Array.prototype.some.call(document.querySelectorAll("[data-m]"), function (s) { return s.value !== "-1"; });
    if (!any) { err("Pick at least one matching column."); return; } err(""); step(3);
  });
  $("#fields").innerHTML = L.PEOPLE_COLS.map(function (c) { return '<label class="opt"><input type="checkbox" value="' + c[0] + '" data-f="' + c[1] + '"><span>' + c[1] + "</span></label>"; }).join("");
  $("#all").addEventListener("click", function () { Array.prototype.forEach.call(document.querySelectorAll("#fields input"), function (c) { c.checked = true; }); });
  $("#none").addEventListener("click", function () { Array.prototype.forEach.call(document.querySelectorAll("#fields input"), function (c) { c.checked = false; }); });
  $("#to4").addEventListener("click", function () {
    var f = Array.prototype.filter.call(document.querySelectorAll("#fields input"), function (c) { return c.checked; });
    if (!f.length) { alert("Choose at least one field."); return; }
    $("#e-rows").textContent = rows.length.toLocaleString(); $("#e-fields").textContent = f.length; $("#e-cost").textContent = "Rs " + rows.length.toLocaleString();
    $("#f-rows").value = rows.length; $("#f-fields").value = f.map(function (c) { return c.getAttribute("data-f"); }).join(", ");
    $("#f-match").value = Array.prototype.map.call(document.querySelectorAll("[data-m]"), function (s) { return s.getAttribute("data-m") + "=" + (s.value === "-1" ? "none" : head[+s.value]); }).join("; ");
    step(4);
  });
})();
