/* LeadScout Data: shared fictional sample dataset + local app storage helpers (front end only, nothing is sent anywhere) */
(function () {
  "use strict";
  /* ------------------------------------------------------------------ */
  /* Sample data: 400 fictional people, each with all 27 fields          */
  /* ------------------------------------------------------------------ */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var rand = rng(20260916);
  function pick(a) { return a[Math.floor(rand() * a.length)]; }

  var GEO = {
    "United States": { dial: "+1", cities: [["Austin", "Texas"], ["Denver", "Colorado"], ["Boston", "Massachusetts"], ["Seattle", "Washington"], ["Atlanta", "Georgia"]] },
    "Canada": { dial: "+1", cities: [["Toronto", "Ontario"], ["Vancouver", "British Columbia"], ["Calgary", "Alberta"]] },
    "United Kingdom": { dial: "+44", cities: [["Manchester", "England"], ["London", "England"], ["Edinburgh", "Scotland"]] },
    "United Arab Emirates": { dial: "+971", cities: [["Dubai", "Dubai"], ["Abu Dhabi", "Abu Dhabi"], ["Sharjah", "Sharjah"]] },
    "Pakistan": { dial: "+92", cities: [["Lahore", "Punjab"], ["Karachi", "Sindh"], ["Islamabad", "Islamabad Capital Territory"]] },
    "Australia": { dial: "+61", cities: [["Sydney", "New South Wales"], ["Melbourne", "Victoria"], ["Brisbane", "Queensland"]] },
    "Germany": { dial: "+49", cities: [["Berlin", "Berlin"], ["Munich", "Bavaria"], ["Hamburg", "Hamburg"]] },
    "Singapore": { dial: "+65", cities: [["Singapore", "Singapore"]] }
  };
  var COUNTRIES = Object.keys(GEO);

  var INDUSTRIES = [
    { n: "Information Technology & Services", s: "Software", k: ["saas", "cloud", "cybersecurity", "analytics", "automation"] },
    { n: "Marketing & Advertising", s: "Marketing", k: ["digital marketing", "seo", "branding", "lead generation", "content"] },
    { n: "Retail", s: "Retail", k: ["ecommerce", "consumer goods", "omnichannel", "fashion", "marketplace"] },
    { n: "Financial Services", s: "Capital", k: ["fintech", "payments", "lending", "wealth", "insurance"] },
    { n: "Hospital & Health Care", s: "Health", k: ["telehealth", "clinics", "medical devices", "diagnostics", "wellness"] },
    { n: "Logistics & Supply Chain", s: "Logistics", k: ["freight", "warehousing", "last mile", "fulfillment", "procurement"] },
    { n: "Management Consulting", s: "Consulting", k: ["strategy", "operations", "transformation", "advisory", "b2b services"] },
    { n: "Machinery Manufacturing", s: "Manufacturing", k: ["industrial", "automation", "oem", "components", "factory"] },
    { n: "Education Management", s: "Education", k: ["edtech", "training", "e-learning", "certification", "k12"] },
    { n: "Real Estate", s: "Realty", k: ["property management", "commercial", "residential", "proptech", "leasing"] }
  ];
  var PREFIX = ["Brightpath", "Northvale", "Kestrel", "Alder", "Quantum Ridge", "Bluepine", "Harborline", "Meridian Oak", "Stonebridge", "Lumen", "Redwood Crest", "Silverleaf", "Ironwood", "Clearwater", "Falcon Reach", "Orchid", "Summit Arc", "Tidewater", "Vertex Hill", "Willow", "Zenith", "Cobalt Bay", "Maple Grove", "Nimbus", "Oakridge", "Pioneer Field", "Quill", "Ridgeway", "Sable", "Topaz"];
  var EMP = [5, 24, 85, 320, 740, 2400, 7800];
  var STREETS = ["Market Street", "Park Avenue", "Harbour Road", "King Street", "Station Road", "Commerce Way", "Garden Lane", "Union Square"];
  var FIRST = ["James", "Maria", "Omar", "Sofia", "Daniel", "Ayesha", "Liam", "Hira", "Noah", "Zara", "Ethan", "Mehwish", "Lucas", "Priya", "Adam", "Fatima", "Oliver", "Sana", "Henry", "Layla", "Marcus", "Nadia", "Victor", "Elena", "Samuel", "Rida", "Tobias", "Amira", "Felix", "Hassan"];
  var LAST = ["Carter", "Alvi", "Novak", "Iqbal", "Brooks", "Khan", "Meyer", "Ahmed", "Walsh", "Rehman", "Fischer", "Malik", "Reid", "Sharma", "Hughes", "Qureshi", "Nguyen", "Ali", "Bennett", "Siddiqui", "Hayes", "Raza", "Keller", "Farooq", "Doyle", "Butt", "Lang", "Hashmi", "Price", "Chaudhry"];
  var ROLES = [
    { t: "Founder", s: "Founder", d: "Executive", sd: "Founders" },
    { t: "Co-Founder", s: "Founder", d: "Executive", sd: "Founders" },
    { t: "CEO", s: "C-Suite", d: "Executive", sd: "C-Level" },
    { t: "CTO", s: "C-Suite", d: "Information Technology", sd: "Engineering" },
    { t: "Chief Marketing Officer", s: "C-Suite", d: "Marketing", sd: "Brand Management" },
    { t: "VP of Sales", s: "VP", d: "Sales", sd: "Business Development" },
    { t: "Sales Director", s: "Director", d: "Sales", sd: "Business Development" },
    { t: "Sales Manager", s: "Manager", d: "Sales", sd: "Account Management" },
    { t: "Account Executive", s: "Senior", d: "Sales", sd: "Account Management" },
    { t: "Marketing Director", s: "Director", d: "Marketing", sd: "Demand Generation" },
    { t: "Marketing Manager", s: "Manager", d: "Marketing", sd: "Content Marketing" },
    { t: "Head of Growth", s: "Head", d: "Marketing", sd: "Demand Generation" },
    { t: "IT Manager", s: "Manager", d: "Information Technology", sd: "IT Operations" },
    { t: "Head of Engineering", s: "Head", d: "Information Technology", sd: "Engineering" },
    { t: "Operations Manager", s: "Manager", d: "Operations", sd: "Business Operations" },
    { t: "Procurement Lead", s: "Senior", d: "Operations", sd: "Procurement" },
    { t: "Supply Chain Director", s: "Director", d: "Operations", sd: "Supply Chain" },
    { t: "Finance Director", s: "Director", d: "Finance", sd: "Accounting" },
    { t: "HR Manager", s: "Manager", d: "Human Resources", sd: "Talent Acquisition" },
    { t: "Owner", s: "Owner", d: "Executive", sd: "Founders" }
  ];

  function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, ""); }
  function digits(n) { var o = ""; for (var i = 0; i < n; i++) o += Math.floor(rand() * 10); return o; }

  var COMPANIES = Array.apply(null, Array(60)).map(function (_, i) {
    var p = PREFIX[i % PREFIX.length];
    var ind = INDUSTRIES[(i * 7 + Math.floor(i / 30) * 3) % INDUSTRIES.length];
    var country = pick(COUNTRIES);
    var g = GEO[country], c = pick(g.cities);
    var name = p + " " + ind.s, sl = slug(name);
    var kw = []; var pool = ind.k.slice();
    while (kw.length < 3) kw.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    return {
      name: name, industry: ind.n, keywords: kw.join(", "), employees: EMP[i % EMP.length] + Math.floor(rand() * 4),
      website: sl + ".example",
      coLi: "linkedin.com/company/" + sl + "-" + digits(3),
      fb: rand() < 0.7 ? "facebook.com/" + sl + "-" + digits(3) : "",
      tw: rand() < 0.55 ? "x.com/" + sl + "_" + digits(2) : "",
      coAddress: (10 + Math.floor(rand() * 190)) + " " + pick(STREETS),
      coCity: c[0], coState: c[1], coCountry: country,
      coPhone: g.dial + " 555 01" + digits(2) + " " + digits(4), sl: sl
    };
  });

  var PEOPLE = [];
  for (var i = 0; i < 400; i++) {
    var co = COMPANIES[Math.floor(rand() * COMPANIES.length)];
    var role = pick(ROLES), fn = pick(FIRST), ln = pick(LAST);
    var remote = rand() < 0.15;
    var country = remote ? pick(COUNTRIES) : co.coCountry;
    var geo = GEO[country];
    var loc = remote ? pick(geo.cities) : [co.coCity, co.coState];
    var r = rand();
    var es = r < 0.65 ? "Verified" : r < 0.85 ? "Unverified" : "Unavailable";
    PEOPLE.push({
      id: i + 1, first: fn, last: ln, title: role.t, seniority: role.s, dept: role.d, subdept: role.sd,
      email: es === "Unavailable" ? "" : fn.toLowerCase() + "." + ln.toLowerCase() + "@" + co.website,
      emailStatus: es,
      phone: rand() < 0.8 ? geo.dial + " 555 01" + digits(2) + " " + digits(4) : "",
      liUrl: "linkedin.com/in/" + fn.toLowerCase() + "-" + ln.toLowerCase() + "-" + digits(4),
      address: remote ? (10 + Math.floor(rand() * 190)) + " " + pick(STREETS) : co.coAddress,
      city: loc[0], state: loc[1], country: country,
      company: co.name, industry: co.industry, keywords: co.keywords, employees: co.employees,
      website: co.website, coLi: co.coLi, fb: co.fb, tw: co.tw,
      coAddress: co.coAddress, coCity: co.coCity, coState: co.coState, coCountry: co.coCountry, coPhone: co.coPhone
    });
  }

  var BUCKETS = [["1-10", 1, 10], ["11-50", 11, 50], ["51-200", 51, 200], ["201-500", 201, 500], ["501-1000", 501, 1000], ["1001-5000", 1001, 5000], ["5001+", 5001, 1e9]];
  function bucketOf(n) { for (var b = 0; b < BUCKETS.length; b++) if (n >= BUCKETS[b][1] && n <= BUCKETS[b][2]) return BUCKETS[b][0]; return ""; }
  PEOPLE.forEach(function (p) { p.empBucket = bucketOf(p.employees); });
  COMPANIES.forEach(function (c, i) { c.id = i + 1; c.empBucket = bucketOf(c.employees); c.contacts = PEOPLE.filter(function (p) { return p.company === c.name; }).length; });


  /* local storage helpers shared by every app page */
  /* Per-account storage: these keys are saved under the signed-in user's email, so two people on one browser never share credits, cards, lists or saved records. */
  var PER_USER = { "lsd-credits": 1, "lsd-ledger": 1, "lsd-credit-totals": 1, "lsd-billing": 1, "lsd-lists": 1, "lsd-fp-saved": 1, "lsd-fc-saved": 1, "lsd-fp-spent": 1, "lsd-fc-spent": 1, "lsd-fp-history": 1, "lsd-fp-cols": 1, "lsd-fc-cols": 1 };
  function scoped(key) {
    if (!PER_USER[key]) return key;
    var u = null; try { u = JSON.parse(localStorage.getItem("lsd-user")); } catch (e) {}
    return u && u.email ? "lsd-u|" + String(u.email).toLowerCase() + "|" + key.slice(4) : null; /* null = signed out: never touch shared keys */
  }
  function store(key, val) {
    try {
      var k = scoped(key);
      if (k === null) return null;
      if (val === undefined) {
        var v = localStorage.getItem(k);
        if (v == null && k !== key) { v = localStorage.getItem(key); if (v != null) { localStorage.setItem(k, v); localStorage.removeItem(key); } } /* one-time move of pre-account data to the first account that reads it */
        return v ? JSON.parse(v) : null;
      }
      if (val === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(val));
    } catch (e) { return null; }
  }
  var LSD = {
    PEOPLE: PEOPLE, COMPANIES: COMPANIES, COUNTRIES: COUNTRIES, GEO: GEO, INDUSTRIES: INDUSTRIES, BUCKETS: BUCKETS, ROLES: ROLES, bucketOf: bucketOf, store: store,
    PEOPLE_COLS: [
      ["first", "First Name"], ["last", "Last Name"], ["title", "Title"], ["seniority", "Seniority"], ["dept", "Departments"], ["subdept", "Sub Departments"],
      ["email", "Email"], ["emailStatus", "Email Status"], ["phone", "Phone Number"], ["liUrl", "Person LinkedIn URL"], ["address", "Address"], ["city", "City"], ["state", "State"], ["country", "Country"],
      ["company", "Company Name"], ["industry", "Industry"], ["keywords", "Keywords"], ["employees", "# Employees"], ["website", "Website"], ["coLi", "Company LinkedIn URL"], ["fb", "Facebook URL"], ["tw", "Twitter URL"],
      ["coAddress", "Company Address"], ["coCity", "Company City"], ["coState", "Company State"], ["coCountry", "Company Country"], ["coPhone", "Company Phone"]
    ],
    user: function () { return store("lsd-user"); },
    setUser: function (u) { store("lsd-user", u); },
    logout: function () { store("lsd-user", null); },
    /* Billing profile + cards on file, per account. Only the brand, last 4 digits, expiry and cardholder name are ever kept: never the full number or CVC. */
    billing: {
      get: function () { var b = store("lsd-billing") || {}; b.cards = b.cards || []; b.info = b.info || {}; return b; },
      set: function (b) { store("lsd-billing", b); }
    },
    lists: function () { return store("lsd-lists") || []; },
    setLists: function (l) { store("lsd-lists", l); },
    savedPeople: function () { return store("lsd-fp-saved") || {}; },
    savedCompanies: function () { return store("lsd-fc-saved") || {}; },
    toCSV: function (cols, rows) {
      function q(v) { v = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; /* stop spreadsheet formula injection */ return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
      return [cols.map(function (c) { return q(c[1]); }).join(",")].concat(rows.map(function (r) { return cols.map(function (c) { return q(r[c[0]]); }).join(","); })).join("\n");
    },
    download: function (name, text, type) { var b = new Blob([text], { type: type || "text/csv;charset=utf-8" }), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  };

  /* ---------------- Credits: Rs 1 = 2 credits, 1 credit per NET NEW record, saved/unlocked records are free ---------------- */
  var CREDITS_PER_RS = 2, COST_PER_NEW = 1, FREE_CREDITS = 100;
  function okAmount(n) { return typeof n === "number" && isFinite(n) && n >= 0 && Math.floor(n) === n; } /* whole, non-negative credits only */
  var credits = {
    perRs: CREDITS_PER_RS, costPerNew: COST_PER_NEW,
    balance: function () { var c = store("lsd-credits"); if (c == null) { c = FREE_CREDITS; store("lsd-credits", c); credits.log("Welcome credits (free trial)", FREE_CREDITS, c); } return c; },
    ledger: function () { return store("lsd-ledger") || []; },
    /* Lifetime totals survive the ledger cap. bought = credits paid for; free = welcome/other; spent = credits used. */
    totals: function () {
      var t = store("lsd-credit-totals");
      if (!t) { t = { bought: 0, free: 0, spent: 0 }; credits.ledger().forEach(function (e) { if (e.delta < 0) t.spent -= e.delta; else if (/^Bought/.test(e.note)) t.bought += e.delta; else t.free += e.delta; }); store("lsd-credit-totals", t); }
      return t;
    },
    log: function (note, delta, bal) {
      var t = credits.totals(), l = credits.ledger();
      if (delta < 0) t.spent -= delta; else if (/^Bought/.test(note)) t.bought += delta; else t.free += delta;
      store("lsd-credit-totals", t);
      l.unshift({ t: Date.now(), note: note, delta: delta, balance: bal }); store("lsd-ledger", l.slice(0, 500));
    },
    changed: function () { try { document.dispatchEvent(new CustomEvent("lsd-credits")); } catch (e) {} },
    add: function (n, note) { if (!okAmount(n)) return false; var b = credits.balance() + n; store("lsd-credits", b); credits.log(note || "Credits added", n, b); credits.changed(); return b; },
    spend: function (n, note) { if (!okAmount(n)) return false; var b = credits.balance(); if (n > b) return false; b -= n; store("lsd-credits", b); if (n) credits.log(note, -n, b); credits.changed(); return true; },
    forRs: function (rs) { return Math.floor(rs * CREDITS_PER_RS); }
  };
  /* A vault tracks which records are saved (a list you can view free) and which were ever unlocked (spent). */
  function makeVault(kind) {
    var sk = kind === "people" ? "lsd-fp-saved" : "lsd-fc-saved", uk = kind === "people" ? "lsd-fp-spent" : "lsd-fc-spent";
    var saved = store(sk) || {}, spent = store(uk) || {};
    Object.keys(saved).forEach(function (id) { spent[id] = spent[id] || saved[id]; });
    function persist() { store(sk, saved); store(uk, spent); }
    var noun = kind === "people" ? "contact" : "company";
    return {
      saved: saved, spent: spent, noun: noun,
      netNew: function (ids) { return ids.filter(function (id) { return !spent[id]; }); },
      /* Save (and unlock) records. Net new ones cost 1 credit each; already-unlocked ones are free. */
      save: function (ids) {
        var nn = this.netNew(ids), cost = nn.length * COST_PER_NEW;
        if (cost > credits.balance()) return { ok: false, need: cost, have: credits.balance() };
        if (cost) credits.spend(cost, cost + " net new " + noun + (cost === 1 ? "" : "s") + " unlocked");
        var now = Date.now(); ids.forEach(function (id) { saved[id] = saved[id] || now; spent[id] = spent[id] || now; });
        persist(); return { ok: true, cost: cost };
      },
      unsave: function (id) { delete saved[id]; persist(); }
    };
  }
  function maskVal(key, v) {
    if (v === "" || v == null) return v;
    v = String(v);
    if (key === "email") { var p = v.split("@"); return p[0].charAt(0) + "\u2022\u2022\u2022@" + (p[1] || ""); }
    if (key === "phone" || key === "coPhone") return v.slice(0, v.length > 8 ? 6 : 3) + " \u2022\u2022\u2022 \u2022\u2022\u2022\u2022";
    if (key === "liUrl" || key === "coLi" || key === "fb" || key === "tw") return v.split("/")[0] + "/\u2022\u2022\u2022\u2022\u2022\u2022";
    return v;
  }
  /* Small promise-based modal used for spend confirmations and "not enough credits" */
  function modal(o) {
    return new Promise(function (resolve) {
      var wrap = document.createElement("div"); wrap.className = "modal"; wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true"); wrap.setAttribute("aria-label", o.title);
      wrap.innerHTML = '<div class="modal__box"><h2>' + o.title + "</h2><div class=\"modal__body\">" + o.html + '</div><div class="modal__act">' + o.actions.map(function (a, i) { return '<button type="button" class="btn ' + (a.primary ? "btn--primary" : "btn--ghost") + '" data-i="' + i + '">' + a.label + "</button>"; }).join("") + "</div></div>";
      var opener = document.activeElement;
      function close(v) { wrap.remove(); document.removeEventListener("keydown", esc); if (opener && opener.focus) try { opener.focus(); } catch (x) {} resolve(v); }
      function esc(e) {
        if (e.key === "Escape") return close(null);
        if (e.key === "Tab") { /* keep keyboard focus inside the dialog */
          var fs = Array.prototype.slice.call(wrap.querySelectorAll("button, a[href], input, select, textarea")); if (!fs.length) return;
          var i = fs.indexOf(document.activeElement);
          if (e.shiftKey && i <= 0) { e.preventDefault(); fs[fs.length - 1].focus(); } else if (!e.shiftKey && i === fs.length - 1) { e.preventDefault(); fs[0].focus(); }
        }
      }
      wrap.addEventListener("click", function (e) { var b = e.target.closest("[data-i]"); if (b) close(o.actions[+b.getAttribute("data-i")].value); else if (e.target === wrap) close(null); });
      document.addEventListener("keydown", esc); document.body.appendChild(wrap);
      var f = wrap.querySelector(".btn--primary") || wrap.querySelector("button"); if (f) f.focus();
    });
  }
  function noCredits(need, have) {
    return modal({ title: "Not enough credits", html: "<p>This needs <b>" + need + "</b> credit" + (need === 1 ? "" : "s") + " (1 per net new record) and you have <b>" + have + "</b>. Rs 1 buys 2 credits. Records you already saved are always free.</p>", actions: [{ label: "Cancel", value: null }, { label: "Buy credits", primary: true, value: "buy" }] }).then(function (v) { if (v === "buy") location.href = "checkout.html"; });
  }
  /* Ask before spending: resolves true if the user confirms (or nothing is spent). */
  function confirmSpend(title, newCount, freeCount, noun, verb) {
    if (!newCount) return Promise.resolve(true);
    if (newCount > credits.balance()) return noCredits(newCount, credits.balance()).then(function () { return false; });
    return modal({ title: title, html: "<p>" + verb + " <b>" + (newCount + freeCount) + "</b> " + noun + (newCount + freeCount === 1 ? "" : "s") + ":</p><ul><li><b>" + newCount + " net new</b> use <b>" + newCount + " credit" + (newCount === 1 ? "" : "s") + "</b></li><li>" + freeCount + " already saved: <b>free</b></li></ul><p>Your balance: " + credits.balance() + " credits.</p>", actions: [{ label: "Cancel", value: false }, { label: "Use " + newCount + " credit" + (newCount === 1 ? "" : "s"), primary: true, value: true }] }).then(function (v) { return !!v; });
  }
  LSD.credits = credits; LSD.makeVault = makeVault; LSD.maskVal = maskVal; LSD.modal = modal; LSD.noCredits = noCredits; LSD.confirmSpend = confirmSpend;
  window.LSD = LSD;
})();
