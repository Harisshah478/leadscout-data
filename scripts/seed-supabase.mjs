import { readFileSync, readdirSync, existsSync, createReadStream } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import yauzl from "yauzl";

export const TABLE_COLUMNS = {
  profiles: ["id", "name", "email", "role", "org_id"],
  companies: [
    "id",
    "name",
    "domain",
    "industry",
    "size",
    "city",
    "country",
    "cc",
    "revenue",
    "founded",
    "tech",
    "hiring",
    "funding",
    "verified_days",
  ],
  people: [
    "id",
    "name",
    "first",
    "title",
    "seniority",
    "dept",
    "company",
    "company_id",
    "domain",
    "industry",
    "size",
    "city",
    "country",
    "cc",
    "email",
    "phone",
    "has_phone",
    "has_whatsapp",
    "linkedin",
    "email_status",
    "confidence",
    "verified_days",
    "source",
    "changed_job",
  ],
  orgs: [
    "id",
    "owner_id",
    "name",
    "owner",
    "plan",
    "seats",
    "mrr",
    "credits",
    "used30",
    "country",
    "cc",
    "signup",
    "status",
    "health",
    "pay",
  ],
  team_members: [
    "id",
    "org_id",
    "owner_id",
    "name",
    "email",
    "role",
    "cap",
    "used",
    "last",
    "status",
  ],
  admin_users: ["id", "name", "email", "org", "org_id", "role", "last", "mfa", "status"],
  orders: ["id", "org", "org_id", "owner_id", "kind", "amount", "method", "status", "ts"],
  fulfilment_requests: ["id", "org", "what", "count", "due", "status", "owner", "progress"],
  tickets: ["id", "org", "subject", "pri", "status", "age", "tag"],
  privacy_requests: ["id", "type", "who", "email", "received", "due", "status"],
  data_sources: ["id", "name", "records", "fresh", "accuracy", "status"],
  audit_log: ["id", "who", "what", "when_at", "icon", "owner_id"],
  plans: ["id", "name", "price_pkr", "price_usd", "credits", "is_live"],
  coupons: ["code", "off", "uses", "limit", "ends", "on"],
  flags: ["key", "on"],
  lists: ["id", "owner_id", "name", "description"],
  list_items: ["id", "list_id", "person_id", "company_id", "note"],
  unlocks: ["id", "owner_id", "person_id", "company_id", "at"],
};

const TABLE_ALIASES = {
  company: "companies",
  companies: "companies",
  org_companies: "companies",
  person: "people",
  people: "people",
  contact: "people",
  contacts: "people",
  leads: "people",
  prospects: "people",
  employees: "people",
  org: "orgs",
  orgs: "orgs",
  organizations: "orgs",
  organisations: "orgs",
  accounts: "orgs",
  team: "team_members",
  team_members: "team_members",
  members: "team_members",
  seats: "team_members",
  admin_users: "admin_users",
  staff: "admin_users",
  order: "orders",
  orders: "orders",
  payments: "orders",
  invoices: "orders",
  transactions: "orders",
  fulfilment: "fulfilment_requests",
  fulfillment: "fulfilment_requests",
  fulfilment_requests: "fulfilment_requests",
  fulfillment_requests: "fulfilment_requests",
  requests: "fulfilment_requests",
  ticket: "tickets",
  tickets: "tickets",
  support: "tickets",
  privacy: "privacy_requests",
  privacy_requests: "privacy_requests",
  opt_out: "privacy_requests",
  sources: "data_sources",
  data_sources: "data_sources",
  audit: "audit_log",
  audit_log: "audit_log",
  plan: "plans",
  plans: "plans",
  tiers: "plans",
  coupon: "coupons",
  coupons: "coupons",
  discounts: "coupons",
  flags: "flags",
  feature_flags: "flags",
  lists: "lists",
  list_items: "list_items",
  unlocks: "unlocks",
};

const HEADER_ALIASES = {
  id: "id",
  uuid: "id",
  recordid: "id",
  record_id: "id",
  name: "name",
  fullname: "name",
  full_name: "name",
  contactname: "name",
  contact_name: "name",
  firstname: "first",
  first_name: "first",
  givenname: "first",
  lastname: "extra_last_name",
  surname: "extra_last_name",
  title: "title",
  jobtitle: "title",
  job_title: "title",
  designation: "title",
  position: "title",
  seniority: "seniority",
  level: "seniority",
  dept: "dept",
  department: "dept",
  company: "company",
  companyname: "company",
  company_name: "company",
  organisation: "company",
  organization: "company",
  account: "company",
  employer: "company",
  companyid: "company_id",
  accountid: "company_id",
  domain: "domain",
  website: "domain",
  companydomain: "domain",
  company_domain: "domain",
  industry: "industry",
  sector: "industry",
  size: "size",
  companysize: "size",
  employee_range: "size",
  employees_range: "size",
  employee_count: "size",
  city: "city",
  location: "city",
  town: "city",
  country: "country",
  country_name: "country",
  cc: "cc",
  countrycode: "cc",
  country_code: "cc",
  iso: "cc",
  revenue: "revenue",
  annualrevenue: "revenue",
  revenue_range: "revenue",
  arr: "revenue",
  founded: "founded",
  foundedyear: "founded",
  founded_year: "founded",
  yearfounded: "founded",
  tech: "tech",
  technologies: "tech",
  technology_stack: "tech",
  tech_stack: "tech",
  stack: "tech",
  tools: "tech",
  hiring: "hiring",
  ishiring: "hiring",
  is_hiring: "hiring",
  funding: "funding",
  fundingstage: "funding",
  funding_stage: "funding",
  email: "email",
  workemail: "email",
  work_email: "email",
  emailaddress: "email",
  email_address: "email",
  work_email_address: "email",
  business_email_address: "email",
  businessemail: "email",
  e_mail: "email",
  phone: "phone",
  phonenumber: "phone",
  phone_number: "phone",
  mobile: "phone",
  telephone: "phone",
  cell: "phone",
  hasphone: "has_phone",
  has_phone: "has_phone",
  haswhatsapp: "has_whatsapp",
  has_whatsapp: "has_whatsapp",
  whatsapp: "has_whatsapp",
  linkedin: "linkedin",
  linkedinurl: "linkedin",
  linkedin_url: "linkedin",
  emailstatus: "email_status",
  email_status: "email_status",
  verificationstatus: "email_status",
  confidence: "confidence",
  confidence_score: "confidence",
  score: "confidence",
  verifieddays: "verified_days",
  verified_days: "verified_days",
  source: "source",
  datasource: "source",
  data_source: "source",
  changedjob: "changed_job",
  changed_job: "changed_job",
  jobchange: "changed_job",
  plan: "plan",
  plan_name: "plan",
  tier: "plan",
  seats: "seats",
  mrr: "mrr",
  credits: "credits",
  used30: "used30",
  used_30: "used30",
  health: "health",
  pay: "pay",
  owner: "owner",
  ownerid: "owner_id",
  owner_id: "owner_id",
  status: "status",
  state: "status",
  kind: "kind",
  type: "type",
  amount: "amount",
  total: "amount",
  price: "amount",
  method: "method",
  paymentmethod: "method",
  payment_method: "method",
  ts: "ts",
  timestamp: "ts",
  date: "ts",
  created_at: "ts",
  what: "what",
  count: "count",
  quantity: "count",
  due: "due",
  progress: "progress",
  subject: "subject",
  pri: "pri",
  priority: "pri",
  age: "age",
  tag: "tag",
  who: "who",
  received: "received",
  records: "records",
  fresh: "fresh",
  accuracy: "accuracy",
  pricepkr: "price_pkr",
  price_pkr: "price_pkr",
  priceusd: "price_usd",
  price_usd: "price_usd",
  islive: "is_live",
  is_live: "is_live",
  live: "is_live",
  off: "off",
  discount: "off",
  uses: "uses",
  limit: "limit",
  ends: "ends",
  on: "on",
  enabled: "on",
  active: "on",
  key: "key",
  feature: "key",
  listid: "list_id",
  list_id: "list_id",
  personid: "person_id",
  person_id: "person_id",
  note: "note",
  description: "description",
  direct_phone: "phone",
};

const TABLE_HEADER_ALIASES = {
  companies: {
    company_id: "id",
    companyid: "id",
    company_name: "name",
    companyname: "name",
    website: "website",
  },
  people: {
    contact_id: "id",
    contactid: "id",
  },
};

const BOOLEAN_COLUMNS = new Set([
  "hiring",
  "has_phone",
  "has_whatsapp",
  "changed_job",
  "mfa",
  "is_live",
  "on",
  "do_not_contact",
]);
const INTEGER_COLUMNS = new Set([
  "founded",
  "verified_days",
  "confidence",
  "seats",
  "credits",
  "used30",
  "health",
  "count",
  "due",
  "progress",
  "age",
  "records",
  "fresh",
  "accuracy",
  "price_pkr",
  "price_usd",
  "off",
  "uses",
  "limit",
  "cap",
  "used",
  "last",
  "signup",
  "ts",
  "received",
  "at",
]);
const NUMERIC_COLUMNS = new Set(["mrr", "amount"]);
const ARRAY_COLUMNS = new Set(["tech"]);
const EXTRA_TABLES = new Set([
  "companies",
  "people",
  "orgs",
  "team_members",
  "admin_users",
  "orders",
  "fulfilment_requests",
  "tickets",
  "privacy_requests",
  "data_sources",
  "plans",
  "coupons",
  "flags",
  "unlocks",
]);

export function parseCsv(text) {
  const src = text.replace(/^\uFEFF/, "");
  const records = [];
  let row = [];
  let field = "";
  let quoted = false;
  const pushRow = () => {
    row.push(field);
    field = "";
    if (row.some((cell) => cell !== "")) records.push(row);
    row = [];
  };
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"' && field === "") {
      quoted = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      pushRow();
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) pushRow();
  if (records.length === 0) return [];
  const headers = records[0].map((h) => h.trim());
  return records.slice(1).map((cells) => {
    const obj = {};
    headers.forEach((h, i) => {
      if (h !== "") obj[h] = cells[i] ?? "";
    });
    return obj;
  });
}

export async function* parseCsvStream(
  source,
  { batchSize = 2000, limit = Infinity, offset = 0 } = {},
) {
  const decoder = new TextDecoder("utf-8");
  let headers = null;
  let row = [];
  let field = "";
  let quoted = false;
  let pendingCR = false;
  let pendingQuote = false;
  let out = [];
  let seen = 0;
  let skipped = 0;
  let stopped = false;

  const finishField = () => {
    row.push(field);
    field = "";
  };

  const finishRow = () => {
    finishField();
    if (row.some((cell) => cell !== "")) {
      if (!headers) {
        headers = row.map((h) => h.replace(/^\uFEFF/, "").trim());
      } else if (skipped < offset) {
        skipped++;
      } else if (seen < limit) {
        const obj = {};
        for (let i = 0; i < headers.length; i++) {
          if (headers[i] !== "") obj[headers[i]] = row[i] ?? "";
        }
        out.push(obj);
        seen++;
        if (seen >= limit) stopped = true;
      }
    }
    row = [];
  };

  const feed = (ch) => {
    if (pendingCR) {
      pendingCR = false;
      if (ch === "\n") return;
    }
    if (pendingQuote) {
      pendingQuote = false;
      if (ch === '"') {
        field += '"';
        return;
      }
      quoted = false;
    }
    if (quoted) {
      if (ch === '"') pendingQuote = true;
      else field += ch;
      return;
    }
    if (ch === '"' && field === "") {
      quoted = true;
      return;
    }
    if (ch === ",") {
      finishField();
      return;
    }
    if (ch === "\r") {
      pendingCR = true;
      finishRow();
      return;
    }
    if (ch === "\n") {
      finishRow();
      return;
    }
    field += ch;
  };

  for await (const chunk of source) {
    const text = typeof chunk === "string" ? chunk : decoder.decode(chunk, { stream: true });
    for (let i = 0; i < text.length; i++) {
      feed(text[i]);
      if (stopped) break;
    }
    if (out.length >= batchSize) {
      yield out;
      out = [];
    }
    if (stopped) break;
  }
  if (!stopped) {
    const tail = decoder.decode();
    for (const ch of tail) feed(ch);
    if (pendingQuote) {
      quoted = false;
      pendingQuote = false;
    }
    if (field !== "" || row.length > 0) finishRow();
  }
  if (stopped && source && typeof source.destroy === "function") source.destroy();
  if (out.length > 0) yield out;
}

export function normaliseHeader(header, table) {
  const key = String(header)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  const compact = key.replace(/_/g, "");
  if (table && TABLE_HEADER_ALIASES[table]?.[key]) return TABLE_HEADER_ALIASES[table][key];
  if (table && TABLE_HEADER_ALIASES[table]?.[compact]) return TABLE_HEADER_ALIASES[table][compact];
  return HEADER_ALIASES[key] ?? HEADER_ALIASES[compact] ?? key;
}

export function detectTable(filePath, override) {
  if (override) return override;
  const absolute = resolve(filePath);
  const dataDir = resolve("data");
  const rel = absolute.startsWith(dataDir) ? relative(dataDir, absolute) : filePath;
  const parts = rel
    .split(/[\\/]/)
    .map((p) =>
      p
        .replace(/\.[^.]+$/, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_"),
    )
    .filter(Boolean);
  for (const part of parts.reverse()) {
    if (TABLE_ALIASES[part]) return TABLE_ALIASES[part];
    for (const [alias, table] of Object.entries(TABLE_ALIASES)) {
      if (part.includes(alias)) return table;
    }
  }
  return null;
}

export function parseValue(column, raw) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== "string") return raw;
  const s = raw.trim();
  if (s === "" || s === "null" || s === "N/A" || s === "-" || s === "–") return null;
  if (BOOLEAN_COLUMNS.has(column)) {
    if (/^(true|yes|1|y|on|active|verified)$/i.test(s)) return true;
    if (/^(false|no|0|n|off|inactive)$/i.test(s)) return false;
  }
  if (ARRAY_COLUMNS.has(column)) {
    return s
      .split(/[;|]/)
      .map((x) => x.trim())
      .filter(Boolean);
  }
  if (INTEGER_COLUMNS.has(column) || NUMERIC_COLUMNS.has(column)) {
    const num = Number(s.replace(/[^0-9.-]/g, ""));
    if (Number.isFinite(num)) return INTEGER_COLUMNS.has(column) ? Math.round(num) : num;
  }
  return s;
}

export function rowId(table, row, index) {
  const existing = row.id ?? row.code ?? row.key;
  if (existing !== undefined && existing !== null && String(existing).trim() !== "") {
    return String(existing).trim();
  }
  const natural =
    table === "companies"
      ? (row.domain ?? row.name)
      : table === "people"
        ? (row.email ?? `${row.domain ?? ""}:${row.name ?? ""}`)
        : table === "coupons"
          ? row.code
          : table === "flags"
            ? row.key
            : null;
  const source = natural
    ? String(natural).toLowerCase()
    : `${table}:${index}:${JSON.stringify(row)}`;
  const hash = createHash("sha256").update(source).digest("hex").slice(0, 24);
  return `${table.slice(0, 3)}_${hash}`;
}

export function normaliseRow(table, raw, index = 0) {
  const allowed = new Set(TABLE_COLUMNS[table]);
  const canonical = {};
  const extra = {};
  for (const [header, value] of Object.entries(raw)) {
    if (header === "" || header.startsWith("__")) continue;
    const col = normaliseHeader(header, table);
    const parsed = parseValue(col, value);
    if (allowed.has(col)) {
      canonical[col] = parsed;
    } else if (parsed !== null && parsed !== undefined) {
      extra[header] = parsed;
    }
  }
  if (table === "people") {
    if (canonical.phone == null && extra.mobile_phone != null) {
      canonical.phone = parseValue("phone", extra.mobile_phone);
    }
    if (extra.job_changed_at != null) canonical.changed_job = true;
  }
  canonical.id = rowId(table, canonical, index);
  for (const [key, value] of Object.entries(canonical)) {
    if (value === null || value === undefined) delete canonical[key];
  }
  if (table === "people") {
    canonical.has_phone = canonical.phone != null;
    canonical.has_whatsapp = extra.whatsapp_number != null;
    canonical.has_whatsapp ??= false;
    canonical.changed_job ??= false;
    canonical.confidence ??= 0;
    canonical.verified_days ??= 0;
    canonical.email_status ??= "likely";
  }
  if (table === "companies") {
    canonical.hiring ??= false;
    canonical.verified_days ??= 0;
    canonical.tech ??= [];
  }
  if (EXTRA_TABLES.has(table)) canonical.extra = extra;
  return canonical;
}

export function readRecords(filePath) {
  const text = readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
  const ext = extname(filePath).toLowerCase();
  if (ext === ".csv") return parseCsv(text);
  if (ext === ".ndjson" || ext === ".jsonl") {
    return text
      .split(/\r?\n/)
      .filter((line) => line.trim() !== "")
      .map((line) => JSON.parse(line));
  }
  const parsed = JSON.parse(text);
  if (Array.isArray(parsed)) return parsed;
  for (const key of ["data", "rows", "records", "items", "results"]) {
    if (Array.isArray(parsed?.[key])) return parsed[key];
  }
  throw new Error("JSON root is not an array or { data | rows | records | items }");
}

export function loadEnvFile(filePath) {
  const result = {};
  if (!existsSync(filePath)) return result;
  for (const line of readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m) continue;
    result[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return result;
}

export function dataFiles(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (
        [".csv", ".json", ".ndjson", ".jsonl", ".zip"].includes(extname(entry.name).toLowerCase())
      ) {
        out.push(full);
      }
    }
  };
  walk(dir);
  return out.sort();
}

export async function* zipTextEntries(file) {
  const zipfile = await new Promise((res, rej) =>
    yauzl.open(file, { lazyEntries: true, autoClose: true }, (err, z) => (err ? rej(err) : res(z))),
  );
  try {
    while (true) {
      const entry = await new Promise((res, rej) => {
        const cleanup = () => {
          zipfile.off("entry", onEntry);
          zipfile.off("end", onEnd);
          zipfile.off("error", onError);
        };
        const onEntry = (e) => {
          cleanup();
          res(e);
        };
        const onEnd = () => {
          cleanup();
          res(null);
        };
        const onError = (e) => {
          cleanup();
          rej(e);
        };
        zipfile.on("entry", onEntry);
        zipfile.on("end", onEnd);
        zipfile.on("error", onError);
        zipfile.readEntry();
      });
      if (!entry) return;
      const name = entry.fileName;
      if (name.endsWith("/") || !/\.(csv|json|ndjson|jsonl)$/i.test(name)) {
        continue;
      }
      const stream = await new Promise((res, rej) =>
        zipfile.openReadStream(entry, (err, s) => (err ? rej(err) : res(s))),
      );
      yield { name, stream };
    }
  } finally {
    zipfile.close();
  }
}

async function readJsonStream(stream) {
  let text = "";
  for await (const chunk of stream) text += chunk.toString("utf8");
  const parsed = JSON.parse(text.replace(/^\uFEFF/, ""));
  if (Array.isArray(parsed)) return parsed;
  for (const key of ["data", "rows", "records", "items", "results"]) {
    if (Array.isArray(parsed?.[key])) return parsed[key];
  }
  throw new Error("JSON root is not an array or { data | rows | records | items }");
}

function parseArgs(argv) {
  const opts = {
    dryRun: false,
    table: null,
    batch: 1000,
    limit: Infinity,
    concurrency: 4,
    sample: 5,
    dir: resolve("data"),
  };
  for (const arg of argv) {
    if (arg === "--dry-run") opts.dryRun = true;
    else if (arg.startsWith("--table=")) opts.table = arg.slice("--table=".length);
    else if (arg.startsWith("--batch=")) opts.batch = Math.max(1, Number(arg.slice(8)) || 1000);
    else if (arg.startsWith("--limit=")) opts.limit = Number(arg.slice(8)) || Infinity;
    else if (arg.startsWith("--concurrency="))
      opts.concurrency = Math.max(1, Number(arg.slice(14)) || 4);
    else if (arg.startsWith("--sample=")) opts.sample = Math.max(1, Number(arg.slice(9)) || 5);
    else if (arg.startsWith("--dir=")) opts.dir = resolve(arg.slice(6));
    else if (arg === "--help") opts.help = true;
  }
  return opts;
}

async function upsertWithRetry(supabase, table, chunk, attempts = 3) {
  let last = null;
  for (let a = 1; a <= attempts; a++) {
    try {
      const { error } = await supabase.from(table).upsert(chunk, { onConflict: "id" });
      if (!error) return null;
      last = error.message;
    } catch (err) {
      last = err.message;
    }
    if (a < attempts) await new Promise((r) => setTimeout(r, 400 * a));
  }
  return last;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(
      "Usage: npm run db:seed -- [--dry-run] [--table=people] [--limit=N] [--batch=1000] [--concurrency=4] [--sample=5] [--dir=data]",
    );
    return;
  }
  const files = dataFiles(opts.dir);
  if (files.length === 0) {
    console.log(
      `No CSV/JSON files in ${opts.dir}. Drop your exports there and re-run npm run db:seed.`,
    );
    return;
  }

  let supabase = null;
  if (!opts.dryRun) {
    const env = {
      ...loadEnvFile(resolve(".env.local")),
      ...loadEnvFile(resolve(".env")),
      ...process.env,
    };
    const url = env.SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL;
    const key = env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SECRET_KEY;
    if (!url || !key) {
      console.error(
        "Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY) in .env.local. The publishable key cannot write data.",
      );
      process.exitCode = 1;
      return;
    }
    supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  let ok = 0;
  let failed = 0;
  const failedEntries = [];

  for (const file of files) {
    const label = relative(process.cwd(), file);
    const isZip = extname(file).toLowerCase() === ".zip";
    const entries = isZip
      ? zipTextEntries(file)
      : (async function* () {
          yield { name: label, stream: null };
        })();

    for await (const entry of entries) {
      const table = detectTable(isZip ? entry.name : file, opts.table);
      if (!table || !TABLE_COLUMNS[table]) {
        console.error(
          `Cannot map ${isZip ? entry.name : label} to a table. Rename the file/folder or pass --table=<name>.`,
        );
        console.error(`Known tables: ${Object.keys(TABLE_COLUMNS).join(", ")}`);
        process.exitCode = 1;
        continue;
      }

      const ext = extname(entry.name).toLowerCase();
      const source = entry.stream ?? createReadStream(file);
      const isCsv = ext === ".csv";
      const entryLabel = isZip ? `${label}!${entry.name}` : label;

      if (opts.dryRun) {
        let rows = [];
        if (isCsv) {
          for await (const batch of parseCsvStream(source, {
            limit: opts.sample,
            batchSize: 100,
          })) {
            rows = rows.concat(batch);
          }
        } else {
          const parsed = await readJsonStream(source);
          rows = parsed.slice(0, opts.sample);
        }
        const normalised = rows.map((raw, i) => normaliseRow(table, raw, i));
        const unmapped = new Set();
        for (const row of normalised) {
          for (const key of Object.keys(row.extra ?? {})) unmapped.add(key);
        }
        const first = normalised[0] ?? {};
        console.log(
          `${entryLabel} -> ${table}: sampled ${normalised.length} rows; id=${first.id ?? "?"}; extra columns: ${[...unmapped].join(", ") || "(none)"}`,
        );
        continue;
      }

      let entryOk = 0;
      let entryFailed = 0;
      let rowOffset = 0;
      let printed = 0;
      const inflight = new Set();

      const submit = async (chunk) => {
        while (inflight.size >= opts.concurrency) await Promise.race(inflight);
        const task = (async () => {
          const err = await upsertWithRetry(supabase, table, chunk);
          if (err) {
            entryFailed += chunk.length;
            failedEntries.push(`${entryLabel}: ${err}`);
          } else {
            entryOk += chunk.length;
          }
          if (entryOk - printed >= 50000) {
            console.log(`${entryLabel} -> ${table}: ${entryOk} rows upserted`);
            printed = entryOk;
          }
        })();
        inflight.add(task);
        task.finally(() => inflight.delete(task));
      };

      const handleRows = async (rawRows) => {
        const normalised = rawRows.map((raw, i) => normaliseRow(table, raw, rowOffset + i));
        rowOffset += rawRows.length;
        const unique = [...new Map(normalised.map((row) => [row.id, row])).values()];
        for (let i = 0; i < unique.length; i += opts.batch) {
          await submit(unique.slice(i, i + opts.batch));
        }
      };

      if (isCsv) {
        for await (const batch of parseCsvStream(source, {
          batchSize: Math.max(2000, opts.batch),
          limit: opts.limit,
        })) {
          await handleRows(batch);
        }
      } else {
        const parsed = await readJsonStream(source);
        await handleRows(parsed.slice(0, opts.limit === Infinity ? undefined : opts.limit));
      }
      await Promise.all(inflight);

      ok += entryOk;
      failed += entryFailed;
      console.log(
        `${entryLabel} -> ${table}: ${entryOk} rows upserted${entryFailed ? `, ${entryFailed} failed` : ""}`,
      );
    }
  }

  if (opts.dryRun) {
    console.log(`Dry run complete: ${files.length} file(s) sampled. No Supabase connection used.`);
    return;
  }
  console.log(`Seed complete: ${ok} upserted, ${failed} failed.`);
  if (failed > 0) {
    for (const line of failedEntries.slice(0, 5)) console.error(` - ${line}`);
    process.exitCode = 1;
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) ===
    resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"))
) {
  main();
}
