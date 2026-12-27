import { resolve } from "node:path";
import pg from "pg";
import { loadEnvFile } from "./seed-supabase.mjs";

const env = {
  ...loadEnvFile(resolve(".env.local")),
  ...loadEnvFile(resolve(".env")),
  ...process.env,
};
const url = env.SUPABASE_DB_URL ?? env.DATABASE_URL;
if (!url) {
  console.error("Set SUPABASE_DB_URL in .env.local");
  process.exit(1);
}
const local = /^postgres(ql)?:\/\/[^@]*@(localhost|127\.0\.0\.1)/.test(url);
const client = new pg.Client({
  connectionString: url,
  ssl: local ? false : { rejectUnauthorized: false },
  connectionTimeoutMillis: 20000,
});
await client.connect();
try {
  const counts = await client.query(
    "select 'companies' as table_name, count(*)::int as rows from public.companies union all select 'people', count(*)::int from public.people union all select 'plans', count(*)::int from public.plans union all select 'orgs', count(*)::int from public.orgs order by table_name",
  );
  const size = await client.query(
    "select pg_size_pretty(pg_database_size(current_database())) as size, pg_database_size(current_database()) as bytes",
  );
  console.log(counts.rows.map((r) => `${r.table_name}=${r.rows}`).join(", "));
  console.log(
    `Database size: ${size.rows[0].size} (${(size.rows[0].bytes / 1024 / 1024).toFixed(1)} MB of 500 MB)`,
  );
} finally {
  await client.end().catch(() => {});
}
