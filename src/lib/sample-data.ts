/**
 * Deterministic sample data — screens look the same on every load.
 * Ported 1:1 from js/core.js: same LCG (seed 7) and same generation order,
 * so record-for-record output matches the original prototype.
 *
 * FRONTEND PROTOTYPE: every record below is fictional sample data.
 */

import type {
  AdminUser,
  AuditEntry,
  Company,
  DataSource,
  FulfilmentRequest,
  Order,
  Org,
  Person,
  PrivacyRequest,
  TeamMember,
  Ticket,
} from "./types";

const FIRST = [
  "Ayesha",
  "Bilal",
  "Hamza",
  "Sana",
  "Usman",
  "Fatima",
  "Ali",
  "Zainab",
  "Omar",
  "Hira",
  "Ahmed",
  "Mariam",
  "Saad",
  "Noor",
  "Faisal",
  "Amna",
  "Danish",
  "Iqra",
  "Kamran",
  "Rabia",
  "Imran",
  "Mehwish",
  "Tariq",
  "Sara",
  "Junaid",
  "Khadija",
  "Adeel",
  "Laiba",
  "Rehan",
  "Anum",
  "James",
  "Priya",
  "Daniel",
  "Aisha",
  "Rohan",
  "Emma",
  "Yusuf",
  "Layla",
  "Arjun",
  "Hannah",
];

const LAST = [
  "Khan",
  "Ahmed",
  "Malik",
  "Hussain",
  "Sheikh",
  "Qureshi",
  "Butt",
  "Chaudhry",
  "Raza",
  "Siddiqui",
  "Mirza",
  "Javed",
  "Iqbal",
  "Anwar",
  "Farooq",
  "Shah",
  "Abbasi",
  "Rehman",
  "Aslam",
  "Nawaz",
  "Carter",
  "Patel",
  "Wilson",
  "Al Mansoori",
  "Sharma",
  "Brooks",
];

/** [title, seniority, department] */
const TITLES: [string, string, string][] = [
  ["Chief Executive Officer", "C-suite", "Executive"],
  ["Founder", "Owner", "Executive"],
  ["Head of Marketing", "Head", "Marketing"],
  ["Marketing Manager", "Manager", "Marketing"],
  ["VP Sales", "VP", "Sales"],
  ["Sales Director", "Director", "Sales"],
  ["Business Development Manager", "Manager", "Sales"],
  ["Chief Technology Officer", "C-suite", "Engineering"],
  ["Engineering Manager", "Manager", "Engineering"],
  ["HR Manager", "Manager", "Human Resources"],
  ["Head of Procurement", "Head", "Operations"],
  ["Operations Director", "Director", "Operations"],
  ["Finance Manager", "Manager", "Finance"],
  ["Chief Financial Officer", "C-suite", "Finance"],
  ["Growth Lead", "Senior", "Marketing"],
  ["Account Executive", "Senior", "Sales"],
];

const INDUSTRIES = [
  "Software & SaaS",
  "Textiles & Apparel",
  "Real Estate",
  "Logistics",
  "Healthcare",
  "Education",
  "Fintech",
  "E-commerce",
  "Manufacturing",
  "Marketing Agency",
  "Pharmaceuticals",
  "Construction",
  "Hospitality",
  "Telecom",
  "Food & Beverage",
];

/** [city, country, countryCode] */
const PLACES: [string, string, string][] = [
  ["Karachi", "Pakistan", "PK"],
  ["Lahore", "Pakistan", "PK"],
  ["Islamabad", "Pakistan", "PK"],
  ["Faisalabad", "Pakistan", "PK"],
  ["Rawalpindi", "Pakistan", "PK"],
  ["Sialkot", "Pakistan", "PK"],
  ["Dubai", "United Arab Emirates", "AE"],
  ["Abu Dhabi", "United Arab Emirates", "AE"],
  ["Riyadh", "Saudi Arabia", "SA"],
  ["London", "United Kingdom", "GB"],
  ["Manchester", "United Kingdom", "GB"],
  ["Austin", "United States", "US"],
  ["New York", "United States", "US"],
  ["Toronto", "Canada", "CA"],
  ["Doha", "Qatar", "QA"],
];

const CO1 = [
  "Nova",
  "Indus",
  "Crescent",
  "Zarya",
  "Margalla",
  "Ravi",
  "Sapphire",
  "Falcon",
  "Orbit",
  "Cedar",
  "Summit",
  "Bolan",
  "Hilltop",
  "Pioneer",
  "Vertex",
  "Harbor",
  "Atlas",
  "Kestrel",
  "Lumen",
  "Meridian",
];
const CO2 = [
  "Labs",
  "Textiles",
  "Logistics",
  "Health",
  "Digital",
  "Systems",
  "Foods",
  "Realty",
  "Pharma",
  "Group",
  "Technologies",
  "Ventures",
  "Solutions",
  "Media",
  "Freight",
];
const SIZES = ["1-10", "11-50", "51-200", "201-500", "501-1,000", "1,001-5,000", "5,000+"];
const REVENUES = ["< $1M", "$1M-10M", "$10M-50M", "$50M-100M", "$100M+"];
const TECH1 = ["Shopify", "WordPress", "HubSpot", "Salesforce", "Zoho", "Odoo", "SAP"];
const TECH2 = ["Google Workspace", "Microsoft 365"];
const FUNDING = ["Seed", "Series A", "Series B"];
const SOURCES = [
  "Company website",
  "Public business registry",
  "Professional profile",
  "Event attendee list",
  "Partner data (licensed)",
];
export const SENIORITIES = ["C-suite", "VP", "Director", "Head", "Manager", "Senior", "Owner"];
export const DEPTS = [
  "Executive",
  "Sales",
  "Marketing",
  "Engineering",
  "Finance",
  "Operations",
  "Human Resources",
];

export interface Data {
  people: Person[];
  companies: Company[];
  industries: string[];
  places: [string, string, string][];
  sizes: string[];
  titles: string[];
  seniorities: string[];
  depts: string[];
  team: TeamMember[];
  orgs: Org[];
  adminUsers: AdminUser[];
  orders: Order[];
  requests: FulfilmentRequest[];
  tickets: Ticket[];
  privacy: PrivacyRequest[];
  sources: DataSource[];
  audit: AuditEntry[];
}

/**
 * Build a full, deterministic dataset. Called once at module load for the app;
 * tests call it directly to assert determinism across "loads".
 */
export function createData(): Data {
  let seed = 7;
  const rnd = (): number => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const pick = <T>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)];
  const int = (a: number, b: number): number => Math.floor(a + rnd() * (b - a + 1));

  const companies: Company[] = [];
  for (let c = 0; c < 140; c++) {
    const nm = CO1[c % CO1.length] + " " + CO2[(c * 7 + int(0, 14)) % CO2.length];
    const pl = rnd() < 0.55 ? PLACES[int(0, 5)] : pick(PLACES);
    companies.push({
      id: "c" + c,
      name: nm,
      domain: nm.toLowerCase().replace(/[^a-z]/g, "") + (pl[2] === "PK" ? ".pk" : ".com"),
      industry: pick(INDUSTRIES),
      size: pick(SIZES),
      city: pl[0],
      country: pl[1],
      cc: pl[2],
      revenue: pick(REVENUES),
      founded: int(1978, 2022),
      tech: [pick(TECH1), pick(TECH2)],
      hiring: rnd() > 0.55,
      funding: rnd() > 0.8 ? pick(FUNDING) : null,
      verifiedDays: int(1, 80),
    });
  }

  const people: Person[] = [];
  for (let p = 0; p < 720; p++) {
    const co = companies[int(0, companies.length - 1)];
    const t = pick(TITLES);
    const fn = pick(FIRST);
    const ln = pick(LAST);
    people.push({
      id: "p" + p,
      name: fn + " " + ln,
      first: fn,
      title: t[0],
      seniority: t[1],
      dept: t[2],
      company: co.name,
      companyId: co.id,
      domain: co.domain,
      industry: co.industry,
      size: co.size,
      city: co.city,
      country: co.country,
      cc: co.cc,
      email: (fn[0] + ln).toLowerCase().replace(/[^a-z]/g, "") + "@" + co.domain,
      phone:
        co.cc === "PK"
          ? "+92 3" + int(0, 4) + int(0, 9) + " " + int(100, 999) + " " + int(1000, 9999)
          : "+1 " + int(200, 989) + " " + int(200, 999) + " " + int(1000, 9999),
      hasPhone: rnd() > 0.3,
      hasWhatsApp: co.cc === "PK" || co.cc === "AE" ? rnd() > 0.35 : false,
      linkedin: "linkedin.com/in/" + (fn + "-" + ln).toLowerCase().replace(/[^a-z-]/g, ""),
      emailStatus: rnd() > 0.14 ? "verified" : "likely",
      confidence: int(78, 99),
      verifiedDays: int(0, 85),
      source: pick(SOURCES),
      changedJob: rnd() > 0.9,
    });
  }

  /* workspace users (team) */
  const roles = ["Owner", "Admin", "Member", "Member", "Viewer"];
  const team: TeamMember[] = [
    "Haris Shah",
    "Ayesha Malik",
    "Bilal Ahmed",
    "Sana Qureshi",
    "Omar Farooq",
  ].map((name, i) => ({
    id: "u" + i,
    name,
    email: name.split(" ")[0].toLowerCase() + "@yourcompany.com",
    role: roles[i],
    cap: [null, 5000, 2000, 2000, 0][i],
    used: [1840, 960, 1430, 310, 0][i],
    last: [0, 1, 0, 3, 12][i],
    status: i === 4 ? "Invited" : "Active",
  }));

  /* platform customers for the admin console */
  const orgs: Org[] = [];
  const mrrByPlan: Record<string, number> = {
    Free: 0,
    "Pay as you go": 0,
    Starter: 4900,
    Growth: 14900,
    Business: 49000,
  };
  for (let o = 0; o < 48; o++) {
    const on = CO1[(o * 3) % CO1.length] + " " + CO2[(o * 5) % CO2.length];
    const plan = pick([
      "Free",
      "Free",
      "Free",
      "Pay as you go",
      "Starter",
      "Starter",
      "Growth",
      "Growth",
      "Business",
    ]);
    const pl2 = pick(PLACES);
    orgs.push({
      id: "o" + o,
      name: on,
      owner: pick(FIRST) + " " + pick(LAST),
      plan,
      seats: plan === "Business" ? int(10, 40) : plan === "Growth" ? int(3, 5) : 1,
      mrr: mrrByPlan[plan],
      credits: int(0, 24000),
      used30: int(0, 18000),
      country: pl2[1],
      cc: pl2[2],
      signup: Date.now() - int(1, 400) * 864e5,
      status: rnd() > 0.93 ? "Suspended" : rnd() > 0.88 ? "Past due" : "Active",
      health: int(20, 99),
      pay: pick(["Card", "JazzCash", "Easypaisa", "Bank transfer", "Card"]),
    });
  }

  const adminUsers: AdminUser[] = [];
  orgs.forEach((or, i) => {
    const k = Math.min(or.seats, 3);
    for (let j = 0; j < k; j++) {
      const nn = j === 0 ? or.owner : pick(FIRST) + " " + pick(LAST);
      adminUsers.push({
        id: "au" + i + "-" + j,
        name: nn,
        email:
          nn.split(" ")[0].toLowerCase() +
          "@" +
          or.name.toLowerCase().replace(/[^a-z]/g, "") +
          ".com",
        org: or.name,
        orgId: or.id,
        role: j === 0 ? "Owner" : pick(["Admin", "Member"]),
        last: int(0, 60),
        mfa: rnd() > 0.45,
        status: or.status === "Suspended" ? "Suspended" : rnd() > 0.95 ? "Locked" : "Active",
      });
    }
  });

  const orders: Order[] = [];
  for (let q = 0; q < 40; q++) {
    const oo = orgs[int(0, orgs.length - 1)];
    const kind = pick([
      "Subscription",
      "Subscription",
      "Credit pack",
      "Credit pack",
      "Done-for-you list",
    ]);
    const amount =
      kind === "Subscription"
        ? oo.mrr || 4900
        : kind === "Credit pack"
          ? pick([1000, 2500, 5000, 10000])
          : pick([3000, 8000, 15000]);
    orders.push({
      id: "INV-" + (24310 + q),
      org: oo.name,
      kind,
      amount,
      method: oo.pay,
      status: rnd() > 0.9 ? "Failed" : rnd() > 0.9 ? "Refunded" : rnd() > 0.85 ? "Pending" : "Paid",
      ts: Date.now() - q * int(4, 20) * 36e5,
    });
  }

  const requests: FulfilmentRequest[] = [
    {
      id: "REQ-1182",
      org: "Indus Textiles",
      what: "500 procurement heads, textile mills, Faisalabad + Sialkot",
      count: 500,
      due: 1,
      status: "Sourcing",
      owner: "Data team A",
      progress: 62,
    },
    {
      id: "REQ-1181",
      org: "Nova Labs",
      what: "Marketing managers at SaaS companies, Dubai",
      count: 300,
      due: 2,
      status: "Verifying",
      owner: "Data team B",
      progress: 85,
    },
    {
      id: "REQ-1180",
      org: "Crescent Realty",
      what: "Real estate developers, Lahore & Islamabad",
      count: 1200,
      due: 2,
      status: "Queued",
      owner: "Unassigned",
      progress: 0,
    },
    {
      id: "REQ-1179",
      org: "Falcon Freight",
      what: "Logistics decision makers, KSA",
      count: 250,
      due: 0,
      status: "QA review",
      owner: "Data team A",
      progress: 96,
    },
    {
      id: "REQ-1178",
      org: "Summit Health",
      what: "Hospital administrators, Karachi",
      count: 180,
      due: -1,
      status: "Delivered",
      owner: "Data team B",
      progress: 100,
    },
  ];

  const tickets: Ticket[] = [
    {
      id: "T-3021",
      org: "Orbit Digital",
      subject: "Bounce on 6 contacts, asking for credit refund",
      pri: "High",
      status: "Open",
      age: 2,
      tag: "Refund",
    },
    {
      id: "T-3020",
      org: "Margalla Systems",
      subject: "How do I add a teammate with a credit cap?",
      pri: "Low",
      status: "Open",
      age: 5,
      tag: "How-to",
    },
    {
      id: "T-3019",
      org: "Cedar Foods",
      subject: "JazzCash payment taken but credits not added",
      pri: "Urgent",
      status: "Open",
      age: 1,
      tag: "Billing",
    },
    {
      id: "T-3018",
      org: "Vertex Media",
      subject: "Need invoice with NTN for tax filing",
      pri: "Medium",
      status: "Pending",
      age: 26,
      tag: "Billing",
    },
    {
      id: "T-3017",
      org: "Atlas Group",
      subject: "Request: GDPR data processing agreement",
      pri: "Medium",
      status: "Pending",
      age: 40,
      tag: "Legal",
    },
    {
      id: "T-3016",
      org: "Lumen Pharma",
      subject: "Export to HubSpot failing on 2 fields",
      pri: "High",
      status: "Solved",
      age: 70,
      tag: "Integration",
    },
  ];

  const privacy: PrivacyRequest[] = [
    {
      id: "DSR-204",
      type: "Opt-out",
      who: "s•••@ravilogistics.pk",
      received: 1,
      due: 29,
      status: "New",
    },
    {
      id: "DSR-203",
      type: "Access request",
      who: "m•••@gmail.com",
      received: 4,
      due: 26,
      status: "In progress",
    },
    {
      id: "DSR-202",
      type: "Deletion",
      who: "j•••@harbor.co.uk",
      received: 9,
      due: 21,
      status: "In progress",
    },
    { id: "DSR-201", type: "Opt-out", who: "a•••@zarya.ae", received: 15, due: 15, status: "Done" },
  ];

  const sources: DataSource[] = [
    {
      name: "Company websites (crawled)",
      records: 412000,
      fresh: 21,
      accuracy: 94,
      status: "Healthy",
    },
    {
      name: "Public business registries",
      records: 188000,
      fresh: 45,
      accuracy: 97,
      status: "Healthy",
    },
    {
      name: "Professional profiles (public)",
      records: 356000,
      fresh: 30,
      accuracy: 91,
      status: "Healthy",
    },
    { name: "Event & exhibitor lists", records: 64000, fresh: 90, accuracy: 88, status: "Stale" },
    {
      name: "Partner data (licensed)",
      records: 220000,
      fresh: 14,
      accuracy: 95,
      status: "Healthy",
    },
    { name: "Email verification service", records: 0, fresh: 1, accuracy: 99, status: "Degraded" },
  ];

  const audit: AuditEntry[] = [
    {
      who: "Haris Shah",
      what: "changed Growth plan price from Rs 12,900 to Rs 14,900",
      when: "12 min ago",
      icon: "tag",
    },
    {
      who: "System",
      what: "refunded 6 credits to Orbit Digital (bounced emails)",
      when: "40 min ago",
      icon: "refresh",
    },
    {
      who: "Ayesha Malik",
      what: "suspended workspace Bolan Ventures (payment dispute)",
      when: "2 h ago",
      icon: "lock",
    },
    {
      who: "Bilal Ahmed",
      what: "completed opt-out DSR-201 and suppressed 1 email",
      when: "5 h ago",
      icon: "shield",
    },
    {
      who: "System",
      what: "flagged source “Event & exhibitor lists” as stale (90 days)",
      when: "8 h ago",
      icon: "flag",
    },
    {
      who: "Haris Shah",
      what: "created coupon LAUNCH25 (25% off first month)",
      when: "yesterday",
      icon: "gift",
    },
  ];

  return {
    people,
    companies,
    industries: INDUSTRIES,
    places: PLACES,
    sizes: SIZES,
    titles: TITLES.map((t) => t[0]),
    seniorities: SENIORITIES,
    depts: DEPTS,
    team,
    orgs,
    adminUsers,
    orders,
    requests,
    tickets,
    privacy,
    sources,
    audit,
  };
}

/** The app-wide dataset. */
export const data: Data = createData();
