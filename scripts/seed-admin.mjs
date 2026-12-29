import { createHash } from "node:crypto";
import { resolve } from "node:path";
import pg from "pg";
import { loadEnvFile } from "./seed-supabase.mjs";

const PLANS = [
  {
    id: "free",
    name: "Free",
    monthly: 0,
    credits: 100,
    seats: 1,
    live: true,
    extra: {
      sort: 0,
      for: "Try the data before you pay anything.",
      oneOff: true,
      feats: [
        "100 credits on sign up, no card",
        "Search all 27 data fields",
        "Verified date on every record",
        "CSV export",
      ],
      cta: "Start free",
    },
  },
  {
    id: "payg",
    name: "Pay as you go",
    monthly: 0,
    credits: 0,
    seats: 1,
    live: true,
    extra: {
      sort: 1,
      for: "Occasional campaigns. No subscription.",
      perCredit: 0.5,
      feats: [
        "Credit packs from Rs 500",
        "Credits never expire",
        "Bounce-back guarantee",
        "CSV, Excel and Google Sheets",
      ],
      cta: "Buy credits",
    },
  },
  {
    id: "starter",
    name: "Starter",
    monthly: 4900,
    credits: 12000,
    seats: 1,
    live: true,
    extra: {
      sort: 2,
      for: "Freelancers and solo sales reps.",
      rollover: "1×",
      feats: [
        "12,000 credits a month",
        "Unused credits roll over (up to 1×)",
        "Saved searches and job-change alerts",
        "Data enrichment upload",
        "Email support",
      ],
      cta: "Choose Starter",
    },
  },
  {
    id: "growth",
    name: "Growth",
    monthly: 14900,
    credits: 40000,
    seats: 3,
    live: true,
    extra: {
      sort: 3,
      for: "Small sales teams and agencies.",
      rollover: "2×",
      popular: true,
      feats: [
        "40,000 credits a month",
        "3 seats with per-user credit caps",
        "WhatsApp-ready mobile numbers",
        "HubSpot, Zoho and Sheets sync",
        "API access",
        "Priority support",
      ],
      cta: "Choose Growth",
    },
  },
  {
    id: "business",
    name: "Business",
    monthly: 49000,
    credits: 150000,
    seats: 10,
    live: true,
    extra: {
      sort: 4,
      for: "Sales orgs that need control and volume.",
      rollover: "2×",
      feats: [
        "150,000 credits a month",
        "10 seats, roles and audit log",
        "One done-for-you list each month",
        "SSO and data processing agreement",
        "Dedicated account manager",
      ],
      cta: "Talk to sales",
    },
  },
];

const FLAGS = [
  { key: "signupBonus", on: true, extra: { value: 100 } },
  { key: "bounceDays", on: true, extra: { value: 30 } },
  { key: "exitOffer", on: true, extra: {} },
  { key: "whatsapp", on: true, extra: {} },
  { key: "api", on: true, extra: {} },
  { key: "maintenance", on: false, extra: {} },
  { key: "selfServeRefund", on: true, extra: {} },
  { key: "requireMfaStaff", on: false, extra: {} },
];

const COUPONS = [
  { code: "LAUNCH25", off: 25, uses: 0, limit: 200, ends: "31 Jan 2027", on: true },
  { code: "AGENCY10", off: 10, uses: 0, limit: null, ends: "–", on: true },
];

async function main() {
  const env = {
    ...loadEnvFile(resolve(".env.local")),
    ...loadEnvFile(resolve(".env")),
    ...process.env,
  };
  const url = env.SUPABASE_DB_URL ?? env.DATABASE_URL;
  if (!url) {
    console.error("Set SUPABASE_DB_URL in .env.local");
    process.exitCode = 1;
    return;
  }
  const local = /^postgres(ql)?:\/\/[^@]*@(localhost|127\.0\.0\.1)/.test(url);
  const client = new pg.Client({
    connectionString: url,
    ssl: local ? false : { rejectUnauthorized: false },
    connectionTimeoutMillis: 20000,
  });
  await client.connect();
  try {
    for (const p of PLANS) {
      await client.query(
        `insert into public.plans (id, name, price_pkr, price_usd, credits, is_live, extra)
         values ($1, $2, $3, $4, $5, $6, $7::jsonb)
         on conflict (id) do update set
           name = excluded.name,
           extra = coalesce(public.plans.extra, '{}'::jsonb) || excluded.extra,
           updated_at = now()`,
        [
          p.id,
          p.name,
          p.monthly,
          Math.round(p.monthly / 280),
          p.credits,
          p.live,
          JSON.stringify({ ...p.extra, seats: p.seats }),
        ],
      );
    }

    for (const f of FLAGS) {
      await client.query(
        `insert into public.flags (key, "on", extra)
         values ($1, $2, $3::jsonb)
         on conflict (key) do nothing`,
        [f.key, f.on, JSON.stringify(f.extra)],
      );
    }

    for (const c of COUPONS) {
      await client.query(
        `insert into public.coupons (code, off, uses, "limit", ends, "on")
         values ($1, $2, $3, $4, $5, $6)
         on conflict (code) do nothing`,
        [c.code, c.off, c.uses, c.limit, c.ends, c.on],
      );
    }

    const sources = await client.query(
      `select coalesce(nullif(btrim(source), ''), 'Unspecified') as name,
              count(*)::int as records,
              round(avg(greatest(0, coalesce(verified_days, 0))))::int as fresh,
              round(avg(greatest(0, least(100, coalesce(confidence, 0)))))::int as accuracy
         from public.people
        group by 1
        order by records desc`,
    );
    for (const row of sources.rows) {
      const id =
        "src_" +
        createHash("sha1")
          .update(row.name)
          .digest("hex")
          .slice(0, 12);
      const fresh = Number(row.fresh) || 0;
      const status = fresh > 120 ? "Degraded" : fresh > 60 ? "Stale" : "Healthy";
      await client.query(
        `insert into public.data_sources (id, name, records, fresh, accuracy, status, updated_at)
         values ($1, $2, $3, $4, $5, $6, now())
         on conflict (id) do update set
           name = excluded.name,
           records = excluded.records,
           fresh = excluded.fresh,
           accuracy = excluded.accuracy,
           status = excluded.status,
           updated_at = now()`,
        [id, row.name, row.records, fresh, Number(row.accuracy) || 0, status],
      );
    }

    const counts = await client.query(
      `select
        (select count(*)::int from public.plans) as plans,
        (select count(*)::int from public.flags) as flags,
        (select count(*)::int from public.coupons) as coupons,
        (select count(*)::int from public.data_sources) as sources`,
    );
    console.log(
      `Admin config seeded: plans=${counts.rows[0].plans}, flags=${counts.rows[0].flags}, coupons=${counts.rows[0].coupons}, sources=${counts.rows[0].sources}`,
    );
  } finally {
    await client.end().catch(() => {});
  }
}

main().catch((err) => {
  console.error(`Admin seed failed: ${err.message}`);
  process.exitCode = 1;
});
