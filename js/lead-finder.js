(function () {
  "use strict";

  /* Illustrative sample records only. Names, companies and domains are
     fictional; phones and emails are masked. This is a demo of the filter
     interface, not a searchable database. */
  var ROWS = [
    ["Maya", "Chen", "Founder & CEO", "Brightline Health", "Founder", "Executive", "Healthcare", 38, "Boston", "US", "Verified"],
    ["Owen", "Park", "Chief Operating Officer", "Meridian Clinics", "C-Suite", "Operations", "Healthcare", 150, "Birmingham", "UK", "Verified"],
    ["Ingrid", "Voss", "Medical Director", "Nordholm Health Group", "Director", "Medical & Health", "Healthcare", 420, "Munich", "DE", "Verified"],
    ["Rafael", "Costa", "Co-CEO", "Lumen Care Partners", "C-Suite", "Executive", "Healthcare", 72, "Lisbon", "PT", "Verified"],
    ["J.", "Carter", "Operations Manager", "Summit Freight Co.", "Manager", "Operations", "Logistics", 240, "Austin", "US", "Verified"],
    ["M.", "Alvi", "Marketing Director", "Northline Retail", "Director", "Marketing", "Retail", 610, "Manchester", "UK", "Verified"],
    ["S.", "Novak", "Founder", "Harbor Route Logistics", "Founder", "Executive", "Logistics", 14, "Toronto", "CA", "Unverified"],
    ["R.", "Iqbal", "Procurement Lead", "Delta Manufacturing", "Senior", "Operations", "Manufacturing", 880, "Dubai", "AE", "Verified"],
    ["Priya", "Nair", "VP of Sales", "Cloudwright Software", "VP", "Sales", "Software", 160, "Singapore", "SG", "Verified"],
    ["Daniel", "Okafor", "Head of Growth", "Stackwell", "Director", "Marketing", "Software", 55, "London", "UK", "Verified"],
    ["Hannah", "Meyer", "Chief Financial Officer", "Kestrel Capital", "C-Suite", "Finance", "Financial Services", 320, "Frankfurt", "DE", "Verified"],
    ["Liam", "Fraser", "Sales Manager", "Pinecrest Realty", "Manager", "Sales", "Real Estate", 22, "Sydney", "AU", "Unverified"],
    ["Aisha", "Rahman", "Co-founder", "Tiletrail", "Founder", "Executive", "Software", 9, "Lahore", "PK", "Verified"],
    ["Marcus", "Webb", "Director of Engineering", "Orbital Data Systems", "Director", "Engineering", "Software", 480, "Austin", "US", "Verified"],
    ["Sofia", "Lindqvist", "HR Director", "Fjordline Manufacturing", "Director", "Human Resources", "Manufacturing", 1200, "Hamburg", "DE", "Verified"],
    ["Karim", "Haddad", "Managing Director", "Oasis Property Group", "C-Suite", "Executive", "Real Estate", 95, "Dubai", "AE", "Verified"],
    ["Emily", "Tran", "Marketing Manager", "Brightpath Learning", "Manager", "Marketing", "Education", 48, "Melbourne", "AU", "Verified"],
    ["Noah", "Fischer", "Senior Account Executive", "Ledgerly", "Senior", "Sales", "Financial Services", 130, "Toronto", "CA", "Unverified"],
    ["Zara", "Ahmed", "Chief Marketing Officer", "Marigold Commerce", "C-Suite", "Marketing", "Retail", 560, "London", "UK", "Verified"],
    ["Tomas", "Beck", "VP of Operations", "Railgate Logistics", "VP", "Operations", "Logistics", 2100, "Rotterdam", "NL", "Verified"],
    ["Grace", "Lim", "Founder & CEO", "Pocketbook Finance", "Founder", "Executive", "Financial Services", 18, "Singapore", "SG", "Verified"],
    ["Hamza", "Siddiqui", "Head of Sales", "Craftline Furniture", "Director", "Sales", "Retail", 85, "Karachi", "PK", "Unverified"],
    ["Olivia", "Grant", "Director of Admissions", "Westbrook Academy", "Director", "Education", "Education", 210, "Boston", "US", "Verified"],
    ["Pedro", "Alves", "Engineering Manager", "Nimbus Analytics", "Manager", "Engineering", "Software", 75, "Lisbon", "PT", "Verified"],
    ["Fatima", "Zahra", "Chief Executive Officer", "Safehaven Clinics", "C-Suite", "Executive", "Healthcare", 260, "Dubai", "AE", "Verified"],
    ["Ethan", "Cole", "Finance Manager", "Ironvale Manufacturing", "Manager", "Finance", "Manufacturing", 720, "Chicago", "US", "Verified"],
    ["Chloe", "Dubois", "Head of People", "Lumen Retail Group", "Director", "Human Resources", "Retail", 1500, "Paris", "FR", "Verified"],
    ["Arjun", "Mehta", "Co-founder & CTO", "Routewise", "Founder", "Engineering", "Logistics", 31, "Singapore", "SG", "Verified"],
    ["Beth", "Harlow", "Business Development Manager", "Greenfield Realty", "Manager", "Sales", "Real Estate", 40, "Manchester", "UK", "Unverified"],
    ["Yusuf", "Karaman", "Procurement Director", "Anatolia Industrial", "Director", "Operations", "Manufacturing", 950, "Istanbul", "TR", "Verified"],
    ["Natalie", "Brooks", "VP of Marketing", "Quillpad Software", "VP", "Marketing", "Software", 190, "Toronto", "CA", "Verified"],
    ["Samuel", "Osei", "Founder", "Kente Digital Studio", "Founder", "Executive", "Software", 6, "London", "UK", "Verified"],
    ["Mei", "Tanaka", "Director of Operations", "Sakura Care Homes", "Director", "Operations", "Healthcare", 340, "Sydney", "AU", "Verified"],
    ["Victor", "Moreau", "Sales Director", "Atelier Moreau", "Director", "Sales", "Retail", 64, "Paris", "FR", "Verified"],
    ["Anya", "Petrova", "Chief Technology Officer", "Vertex Cloud", "C-Suite", "Engineering", "Software", 410, "Berlin", "DE", "Verified"],
    ["Imran", "Qureshi", "Operations Lead", "Indus Freight", "Senior", "Operations", "Logistics", 120, "Lahore", "PK", "Unverified"],
    ["Rachel", "Stein", "Account Manager", "Bluebird Education", "Manager", "Sales", "Education", 28, "Chicago", "US", "Verified"],
    ["Leo", "Santos", "Head of Finance", "Tidewater Properties", "Director", "Finance", "Real Estate", 105, "Lisbon", "PT", "Verified"],
    ["Hana", "Kobayashi", "VP of Engineering", "Prism Health Tech", "VP", "Engineering", "Healthcare", 530, "Toronto", "CA", "Verified"],
    ["Jack", "Donovan", "Marketing Coordinator", "Harborview Retail", "Entry", "Marketing", "Retail", 90, "Melbourne", "AU", "Unverified"],
    ["Nadia", "Farouk", "Director of Partnerships", "Cairo Pay", "Director", "Sales", "Financial Services", 230, "Dubai", "AE", "Verified"],
    ["Peter", "Lang", "Managing Partner", "Langford Advisory", "Founder", "Executive", "Financial Services", 12, "Frankfurt", "DE", "Verified"]
  ];

  var COUNTRIES = {
    US: "United States", UK: "United Kingdom", CA: "Canada", AE: "United Arab Emirates",
    DE: "Germany", AU: "Australia", PK: "Pakistan", SG: "Singapore", PT: "Portugal",
    NL: "Netherlands", FR: "France", TR: "Turkey"
  };
  var PHONE = {
    US: "+1 512", UK: "+44 161", CA: "+1 416", AE: "+971 4", DE: "+49 89", AU: "+61 2",
    PK: "+92 42", SG: "+65 6", PT: "+351 21", NL: "+31 10", FR: "+33 1", TR: "+90 212"
  };
  var SIZE_BUCKETS = [
    { id: "1-10", label: "1 to 10", min: 1, max: 10 },
    { id: "11-50", label: "11 to 50", min: 11, max: 50 },
    { id: "51-200", label: "51 to 200", min: 51, max: 200 },
    { id: "201-500", label: "201 to 500", min: 201, max: 500 },
    { id: "501-1000", label: "501 to 1,000", min: 501, max: 1000 },
    { id: "1001+", label: "1,001 and above", min: 1001, max: Infinity }
  ];
  var SENIORITY_ORDER = ["Founder", "C-Suite", "VP", "Director", "Manager", "Senior", "Entry"];

  function bucketOf(n) {
    for (var i = 0; i < SIZE_BUCKETS.length; i++) {
      if (n >= SIZE_BUCKETS[i].min && n <= SIZE_BUCKETS[i].max) return SIZE_BUCKETS[i].id;
    }
    return "";
  }

  var records = ROWS.map(function (r, i) {
    var domain = r[3].toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "") + ".example";
    var tail = String(10 + ((i * 7) % 90));
    return {
      id: i,
      name: r[0] + " " + r[1],
      title: r[2],
      company: r[3],
      seniority: r[4],
      department: r[5],
      industry: r[6],
      employees: r[7],
      size: bucketOf(r[7]),
      city: r[8],
      country: r[9],
      email: r[10],
      emailMasked: r[0].charAt(0).toLowerCase() + "•••@" + domain,
      phone: (PHONE[r[9]] || "+0") + " •• •• " + tail
    };
  });

  var GROUPS = [
    { key: "seniority", label: "Seniority", open: true },
    { key: "department", label: "Department", open: true },
    { key: "industry", label: "Industry", open: true },
    { key: "size", label: "Company size (employees)", open: false },
    { key: "country", label: "Location", open: false },
    { key: "email", label: "Email status", open: false }
  ];

  var state = {
    q: "",
    titles: [],
    sets: { seniority: {}, department: {}, industry: {}, size: {}, country: {}, email: {} },
    sort: "name",
    page: 1,
    selected: {}
  };
  var PAGE_SIZE = 10;

  var $ = function (id) { return document.getElementById(id); };
  var el = {
    groups: $("lf-groups"),
    q: $("lf-q"),
    titleInput: $("lf-title"),
    titleAdd: $("lf-title-add"),
    titleList: $("lf-title-list"),
    count: $("lf-count"),
    active: $("lf-active"),
    sort: $("lf-sort"),
    body: $("lf-body"),
    empty: $("lf-empty"),
    emptyClear: $("lf-empty-clear"),
    tableWrap: $("lf-table-wrap"),
    prev: $("lf-prev"),
    next: $("lf-next"),
    pageInfo: $("lf-page-info"),
    selectAll: $("lf-select-all"),
    request: $("lf-request"),
    requestNote: $("lf-request-note"),
    clear: $("lf-clear"),
    panel: $("lf-panel"),
    openPanel: $("lf-open-panel"),
    closePanel: $("lf-close-panel"),
    scrim: $("lf-scrim"),
    showResults: $("lf-show-results")
  };

  function valueFor(rec, key) {
    return rec[key];
  }

  function labelFor(key, value) {
    if (key === "country") return COUNTRIES[value] || value;
    if (key === "size") {
      for (var i = 0; i < SIZE_BUCKETS.length; i++) if (SIZE_BUCKETS[i].id === value) return SIZE_BUCKETS[i].label;
    }
    return value;
  }

  function optionsFor(key) {
    var counts = {};
    records.forEach(function (r) {
      var v = valueFor(r, key);
      counts[v] = (counts[v] || 0) + 1;
    });
    var values = Object.keys(counts);
    if (key === "seniority") {
      values.sort(function (a, b) { return SENIORITY_ORDER.indexOf(a) - SENIORITY_ORDER.indexOf(b); });
    } else if (key === "size") {
      values.sort(function (a, b) {
        return SIZE_BUCKETS.map(function (s) { return s.id; }).indexOf(a) - SIZE_BUCKETS.map(function (s) { return s.id; }).indexOf(b);
      });
    } else if (key === "country") {
      values.sort(function (a, b) { return labelFor(key, a).localeCompare(labelFor(key, b)); });
    } else {
      values.sort();
    }
    return values.map(function (v) { return { value: v, label: labelFor(key, v), count: counts[v] }; });
  }

  function node(tag, className, text) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- filter panel ---------- */

  function buildGroups() {
    el.groups.textContent = "";
    GROUPS.forEach(function (g) {
      var details = node("details", "lf-group");
      if (g.open) details.open = true;
      var summary = node("summary", "lf-group__summary", g.label);
      details.appendChild(summary);
      var list = node("div", "lf-group__list");
      optionsFor(g.key).forEach(function (o) {
        var label = node("label", "lf-check");
        var input = document.createElement("input");
        input.type = "checkbox";
        input.value = o.value;
        input.setAttribute("data-group", g.key);
        label.appendChild(input);
        label.appendChild(node("span", "lf-check__label", o.label));
        label.appendChild(node("span", "lf-check__n", String(o.count)));
        list.appendChild(label);
      });
      details.appendChild(list);
      el.groups.appendChild(details);
    });
  }

  function syncCheckboxes() {
    var boxes = el.groups.querySelectorAll("input[type=checkbox]");
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      b.checked = !!state.sets[b.getAttribute("data-group")][b.value];
    }
  }

  function renderTitleChips() {
    el.titleList.textContent = "";
    state.titles.forEach(function (t) {
      var chip = node("span", "lf-chip");
      chip.appendChild(node("span", null, t));
      var x = node("button", "lf-chip__x", "×");
      x.type = "button";
      x.setAttribute("aria-label", "Remove job title " + t);
      x.addEventListener("click", function () {
        state.titles = state.titles.filter(function (v) { return v !== t; });
        state.page = 1;
        update();
      });
      chip.appendChild(x);
      el.titleList.appendChild(chip);
    });
    el.titleList.hidden = state.titles.length === 0;
  }

  /* ---------- filtering ---------- */

  function anySet(set) {
    for (var k in set) if (set[k]) return true;
    return false;
  }

  function matches(rec) {
    if (state.q) {
      var hay = (rec.name + " " + rec.company + " " + rec.title).toLowerCase();
      if (hay.indexOf(state.q.toLowerCase()) === -1) return false;
    }
    if (state.titles.length) {
      var t = rec.title.toLowerCase();
      var hit = state.titles.some(function (v) { return t.indexOf(v.toLowerCase()) !== -1; });
      if (!hit) return false;
    }
    for (var key in state.sets) {
      var set = state.sets[key];
      if (anySet(set) && !set[valueFor(rec, key)]) return false;
    }
    return true;
  }

  function sorted(list) {
    var out = list.slice();
    var by = state.sort;
    out.sort(function (a, b) {
      if (by === "company") return a.company.localeCompare(b.company);
      if (by === "size-desc") return b.employees - a.employees;
      if (by === "size-asc") return a.employees - b.employees;
      return a.name.localeCompare(b.name);
    });
    return out;
  }

  /* ---------- active filter summary ---------- */

  function activeFilters() {
    var items = [];
    if (state.q) items.push({ text: "Search: " + state.q, remove: function () { state.q = ""; el.q.value = ""; } });
    state.titles.forEach(function (t) {
      items.push({ text: "Title: " + t, remove: function () { state.titles = state.titles.filter(function (v) { return v !== t; }); } });
    });
    GROUPS.forEach(function (g) {
      Object.keys(state.sets[g.key]).forEach(function (v) {
        if (!state.sets[g.key][v]) return;
        items.push({
          text: g.label.replace(/ \(.*\)/, "") + ": " + labelFor(g.key, v),
          remove: function () { delete state.sets[g.key][v]; }
        });
      });
    });
    return items;
  }

  function requestSummary() {
    var parts = [];
    if (state.q) parts.push("Search " + state.q);
    if (state.titles.length) parts.push("Titles " + state.titles.join(", "));
    GROUPS.forEach(function (g) {
      var vals = Object.keys(state.sets[g.key]).filter(function (v) { return state.sets[g.key][v]; });
      if (vals.length) {
        parts.push(g.label.replace(/ \(.*\)/, "") + " " + vals.map(function (v) { return labelFor(g.key, v); }).join(", "));
      }
    });
    return parts.length ? parts.join("; ") : "Custom lead list";
  }

  /* ---------- render ---------- */

  function selectedCount() {
    var n = 0;
    for (var k in state.selected) if (state.selected[k]) n++;
    return n;
  }

  function render(rows, total) {
    el.body.textContent = "";
    var pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (state.page > pages) state.page = pages;
    var start = (state.page - 1) * PAGE_SIZE;
    var slice = rows.slice(start, start + PAGE_SIZE);

    slice.forEach(function (r) {
      var tr = document.createElement("tr");

      var tdCheck = document.createElement("td");
      tdCheck.className = "lf-col-check";
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = !!state.selected[r.id];
      cb.setAttribute("aria-label", "Select " + r.name);
      cb.addEventListener("change", function () {
        state.selected[r.id] = cb.checked;
        syncSelectAll(slice);
        renderRequest();
      });
      tdCheck.appendChild(cb);
      tr.appendChild(tdCheck);

      var tdName = document.createElement("td");
      tdName.appendChild(node("div", "lf-name", r.name));
      tdName.appendChild(node("div", "lf-sub", r.emailMasked));
      tr.appendChild(tdName);

      var tdTitle = document.createElement("td");
      tdTitle.appendChild(node("div", null, r.title));
      tdTitle.appendChild(node("div", "lf-sub", r.seniority + " · " + r.department));
      tr.appendChild(tdTitle);

      var tdCo = document.createElement("td");
      tdCo.appendChild(node("div", null, r.company));
      tdCo.appendChild(node("div", "lf-sub", r.industry + " \u00b7 " + r.employees + " employees"));
      tr.appendChild(tdCo);

      var tdLoc = document.createElement("td");
      tdLoc.appendChild(node("div", null, r.city + ", " + r.country));
      tdLoc.appendChild(node("div", "lf-sub lf-mono", r.phone));
      tr.appendChild(tdLoc);

      var tdEmail = document.createElement("td");
      tdEmail.appendChild(node("span", "lf-status lf-status--" + r.email.toLowerCase(), r.email));
      tr.appendChild(tdEmail);

      el.body.appendChild(tr);
    });

    syncSelectAll(slice);
    el.tableWrap.hidden = total === 0;
    el.empty.hidden = total !== 0;
    el.pageInfo.textContent = total ? "Page " + state.page + " of " + pages : "";
    el.prev.disabled = state.page <= 1;
    el.next.disabled = state.page >= pages;
    el.prev.parentNode.hidden = total === 0;
  }

  function syncSelectAll(slice) {
    if (!slice.length) { el.selectAll.checked = false; return; }
    el.selectAll.checked = slice.every(function (r) { return state.selected[r.id]; });
  }

  function renderActive() {
    el.active.textContent = "";
    var items = activeFilters();
    items.forEach(function (it) {
      var chip = node("span", "lf-chip");
      chip.appendChild(node("span", null, it.text));
      var x = node("button", "lf-chip__x", "×");
      x.type = "button";
      x.setAttribute("aria-label", "Remove filter " + it.text);
      x.addEventListener("click", function () {
        it.remove();
        state.page = 1;
        update();
      });
      chip.appendChild(x);
      el.active.appendChild(chip);
    });
    el.active.hidden = items.length === 0;
    el.clear.hidden = items.length === 0;
  }

  function renderRequest() {
    var n = selectedCount();
    var summary = requestSummary();
    el.request.href = "index.html?target=" + encodeURIComponent(summary) + "#free-trial";
    el.requestNote.textContent = n
      ? n + " sample " + (n === 1 ? "record" : "records") + " selected. Your selection shows us the kind of contact you want."
      : "Your filters are passed into the free-trial form.";
  }

  function update() {
    var rows = sorted(records.filter(matches));
    el.count.textContent = rows.length + " of " + records.length + " sample records";
    el.showResults.textContent = "Show " + rows.length + " results";
    syncCheckboxes();
    renderTitleChips();
    renderActive();
    render(rows, rows.length);
    renderRequest();
  }

  /* ---------- events ---------- */

  function addTitle() {
    var v = el.titleInput.value.trim();
    if (!v) return;
    if (state.titles.map(function (t) { return t.toLowerCase(); }).indexOf(v.toLowerCase()) === -1) {
      state.titles.push(v);
    }
    el.titleInput.value = "";
    state.page = 1;
    update();
  }

  el.titleAdd.addEventListener("click", addTitle);
  el.titleInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); addTitle(); }
  });

  el.q.addEventListener("input", function () {
    state.q = el.q.value.trim();
    state.page = 1;
    update();
  });

  el.groups.addEventListener("change", function (e) {
    var t = e.target;
    if (!t || t.type !== "checkbox") return;
    state.sets[t.getAttribute("data-group")][t.value] = t.checked;
    state.page = 1;
    update();
  });

  el.sort.addEventListener("change", function () {
    state.sort = el.sort.value;
    state.page = 1;
    update();
  });

  function clearAll() {
    state.q = "";
    el.q.value = "";
    state.titles = [];
    for (var k in state.sets) state.sets[k] = {};
    state.page = 1;
    update();
  }
  el.clear.addEventListener("click", clearAll);
  el.emptyClear.addEventListener("click", clearAll);

  el.prev.addEventListener("click", function () { state.page--; update(); scrollToResults(); });
  el.next.addEventListener("click", function () { state.page++; update(); scrollToResults(); });

  function scrollToResults() {
    var top = $("lf-results").getBoundingClientRect().top + window.pageYOffset - 90;
    window.scrollTo(0, Math.max(0, top));
  }

  el.selectAll.addEventListener("change", function () {
    var rows = sorted(records.filter(matches));
    var start = (state.page - 1) * PAGE_SIZE;
    rows.slice(start, start + PAGE_SIZE).forEach(function (r) { state.selected[r.id] = el.selectAll.checked; });
    update();
  });

  /* mobile filter drawer */
  var panelHome = document.createComment("lf-panel-home");
  el.panel.parentNode.insertBefore(panelHome, el.panel);
  var restoreTimer = null;
  function setPanel(open) {
    window.clearTimeout(restoreTimer);
    if (open) {
      /* Lift the drawer out of the page sections so it stacks above the nav. */
      document.body.appendChild(el.panel);
      void el.panel.offsetWidth;
    } else {
      restoreTimer = window.setTimeout(function () {
        if (!el.panel.classList.contains("is-open")) {
          panelHome.parentNode.insertBefore(el.panel, panelHome.nextSibling);
        }
      }, 260);
    }
    el.panel.classList.toggle("is-open", open);
    el.scrim.hidden = !open;
    el.openPanel.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.classList.toggle("lf-lock", open);
  }
  el.openPanel.addEventListener("click", function () { setPanel(true); });
  el.closePanel.addEventListener("click", function () { setPanel(false); });
  el.showResults.addEventListener("click", function () { setPanel(false); });
  el.scrim.addEventListener("click", function () { setPanel(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && el.panel.classList.contains("is-open")) setPanel(false);
  });
  window.matchMedia("(min-width: 1101px)").addEventListener("change", function (e) {
    if (e.matches && el.panel.classList.contains("is-open")) setPanel(false);
  });

  buildGroups();
  update();
})();
