import { readFileSync } from "node:fs";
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
  connectionTimeoutMillis: 15000,
});

try {
  await client.connect();
  const sql = readFileSync(resolve("supabase/schema.sql"), "utf8");
  await client.query(sql);
  const tables = await client.query(
    "select table_name from information_schema.tables where table_schema = 'public' order by table_name",
  );
  const size = await client.query(
    "select pg_size_pretty(pg_database_size(current_database())) as size",
  );
  console.log(
    `Schema applied: ${tables.rows.length} public tables (${tables.rows.map((r) => r.table_name).join(", ")}).`,
  );
  console.log(`Database size: ${size.rows[0].size}`);
} catch (err) {
  console.error(`Schema apply failed: ${err.code ?? ""} ${err.message}`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
