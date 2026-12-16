(function () {
  "use strict";
  var L = window.LSD, $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var lists = L.lists(), cur = "saved-people";
  var CCOLS = [["name", "Company Name"], ["industry", "Industry"], ["employees", "# Employees"], ["website", "Website"], ["coCountry", "Company Country"], ["coPhone", "Company Phone"]];
  var PCOLS = L.PEOPLE_COLS;
  function toast(m) { var t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 2200); }
  function persist() { L.setLists(lists); }
  function sp() { var s = L.savedPeople(); return L.PEOPLE.filter(function (p) { return s[p.id]; }); }
  function sc() { var s = L.savedCompanies(); return L.COMPANIES.filter(function (c) { return s[c.id]; }); }
  function members(id) {
    if (id === "saved-people") return { type: "people", rows: sp(), name: "Saved people", sys: true };
    if (id === "saved-companies") return { type: "companies", rows: sc(), name: "Saved companies", sys: true };
    var l = lists.filter(function (x) { return x.id === id; })[0]; if (!l) return null;
    return { type: "people", rows: L.PEOPLE.filter(function (p) { return l.ids.indexOf(p.id) >= 0; }), name: l.name, list: l };
  }
  function nav() {
    var items = [["saved-people", "Saved people", sp().length], ["saved-companies", "Saved companies", sc().length]].concat(lists.map(function (l) { return [l.id, l.name, l.ids.length]; }));
    $("#listnav").innerHTML = items.map(function (i) { return '<button type="button" data-id="' + i[0] + '" class="' + (i[0] === cur ? "is-active" : "") + '"><span>' + esc(i[1]) + "</span><i>" + i[2] + "</i></button>"; }).join("");
  }
  function detail() {
    var m = members(cur) || members((cur = "saved-people")), cols = m.type === "people" ? [["first", "First"], ["last", "Last"], ["title", "Title"], ["company", "Company"], ["country", "Country"], ["email", "Email"], ["emailStatus", "Email status"]] : CCOLS;
    var h = '<h2>' + esc(m.name) + ' <span style="color:var(--text-3);font-weight:400">(' + m.rows.length + ")</span></h2>";
    h += '<p><button class="btn btn--ghost" id="exp" type="button"' + (m.rows.length ? "" : " disabled") + '>Export CSV</button>';
    if (m.list) h += ' <button class="btn btn--ghost" id="add" type="button">Add saved people</button> <button class="btn btn--ghost" id="ren" type="button">Rename</button> <button class="btn btn--danger" id="del" type="button">Delete list</button>';
    h += '</p><div id="picker"></div>';
    if (!m.rows.length) h += '<p style="color:var(--text-3)">' + (m.sys ? 'Nothing saved yet. Use <b>Save</b> in <a href="' + (m.type === "people" ? "find-people.html" : "find-companies.html") + '" style="color:var(--accent)">the finder</a>.' : "This list is empty. Use <b>Add saved people</b> to fill it.") + "</p>";
    else h += '<div class="scroll"><table class="mini"><thead><tr>' + cols.map(function (c) { return "<th>" + c[1] + "</th>"; }).join("") + (m.list ? "<th></th>" : "") + "</tr></thead><tbody>" + m.rows.map(function (r) { return "<tr>" + cols.map(function (c) { return "<td>" + esc(r[c[0]] == null ? "" : r[c[0]]) + "</td>"; }).join("") + (m.list ? '<td><button class="link" data-rm="' + r.id + '" type="button">Remove</button></td>' : "") + "</tr>"; }).join("") + "</tbody></table></div>";
    $("#detail").innerHTML = h;
    var e = $("#exp"); if (e) e.onclick = function () { L.download("leadscout-" + m.name.toLowerCase().replace(/\s+/g, "-") + ".csv", L.toCSV(m.type === "people" ? PCOLS : [["name", "Company Name"], ["industry", "Industry"], ["keywords", "Keywords"], ["employees", "# Employees"], ["website", "Website"], ["coLi", "Company LinkedIn URL"], ["fb", "Facebook URL"], ["tw", "Twitter URL"], ["coAddress", "Company Address"], ["coCity", "Company City"], ["coState", "Company State"], ["coCountry", "Company Country"], ["coPhone", "Company Phone"]], m.rows)); toast("Exported"); };
    if (m.list) {
      $("#del").onclick = function () { if (confirm('Delete list "' + m.name + '"? The people stay in Saved.')) { lists = lists.filter(function (x) { return x !== m.list; }); persist(); cur = "saved-people"; render(); toast("List deleted"); } };
      $("#ren").onclick = function () { var n = prompt("New name", m.name); if (n && n.trim()) { m.list.name = n.trim().slice(0, 60); persist(); render(); } };
      $("#add").onclick = function () {
        var s = sp().filter(function (p) { return m.list.ids.indexOf(p.id) < 0; });
        if (!s.length) { $("#picker").innerHTML = '<div class="alert">Everything you saved is already in this list. Save more people in <a href="find-people.html">Find people</a>.</div>'; return; }
        $("#picker").innerHTML = '<div class="panel"><b>Choose people to add</b><div class="opts" style="max-height:200px;margin:8px 0">' + s.map(function (p) { return '<label class="opt"><input type="checkbox" value="' + p.id + '"><span>' + esc(p.first + " " + p.last + ", " + p.title + " at " + p.company) + "</span></label>"; }).join("") + '</div><button class="btn btn--primary" id="addgo" type="button">Add selected</button></div>';
        $("#addgo").onclick = function () { Array.prototype.forEach.call(document.querySelectorAll("#picker input:checked"), function (c) { m.list.ids.push(+c.value); }); persist(); render(); toast("Added"); };
      };
      Array.prototype.forEach.call(document.querySelectorAll("[data-rm]"), function (b) { b.onclick = function () { m.list.ids = m.list.ids.filter(function (i) { return i !== +b.getAttribute("data-rm"); }); persist(); render(); }; });
    }
  }
  function render() { nav(); detail(); }
  $("#listnav").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { cur = b.getAttribute("data-id"); render(); } });
  $("#newlist").addEventListener("submit", function (e) { e.preventDefault(); var n = $("#newname").value.trim(); if (!n) return; var l = { id: "l" + Date.now(), name: n.slice(0, 60), ids: [] }; lists.push(l); persist(); cur = l.id; $("#newname").value = ""; render(); toast("List created"); });
  render();
})();
