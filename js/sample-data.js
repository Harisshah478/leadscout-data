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
  function store(key, val) { try { if (val === undefined) { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } if (val === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(val)); } catch (e) { return null; } }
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
    lists: function () { return store("lsd-lists") || []; },
    setLists: function (l) { store("lsd-lists", l); },
    savedPeople: function () { return store("lsd-fp-saved") || {}; },
    savedCompanies: function () { return store("lsd-fc-saved") || {}; },
    toCSV: function (cols, rows) {
      function q(v) { v = String(v == null ? "" : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
      return [cols.map(function (c) { return q(c[1]); }).join(",")].concat(rows.map(function (r) { return cols.map(function (c) { return q(r[c[0]]); }).join(","); })).join("\n");
    },
    download: function (name, text, type) { var b = new Blob([text], { type: type || "text/csv;charset=utf-8" }), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  };
  window.LSD = LSD;
})();
