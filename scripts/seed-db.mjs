import { createReadStream } from "node:fs";
import { extname, relative, resolve } from "node:path";
import pg from "pg";
import {
  TABLE_COLUMNS,
  dataFiles,
  detectTable,
  loadEnvFile,
  normaliseRow,
  parseCsvStream,
  zipTextEntries,
} from "./seed-supabase.mjs";

const COLUMN_SETS = {
  companies: [...TABLE_COLUMNS.companies, "extra"],
  people: [...TABLE_COLUMNS.people, "extra"],
};

function parseArgs(argv) {
  const opts = { table: null, batch: 1000, limit: Infinity, offset: 0, dir: resolve("data") };
  for (const arg of argv) {
    if (arg.startsWith("--table=")) opts.table = arg.slice("--table=".length);
    else if (arg.startsWith("--batch=")) opts.batch = Math.max(1, Number(arg.slice(8)) || 1000);
    else if (arg.startsWith("--limit=")) opts.limit = Number(arg.slice(8)) || Infinity;
    else if (arg.startsWith("--offset=")) opts.offset = Math.max(0, Number(arg.slice(9)) || 0);
    else if (arg.startsWith("--dir=")) opts.dir = resolve(arg.slice(6));
  }
  return opts;
}

function valueFor(column, row) {
  if (column === "extra") return JSON.stringify(row.extra ?? {});
  if (column === "tech") return row.tech ?? [];
  return row[column] ?? null;
}

async function upsertRows(client, table, rows) {
  const columns = COLUMN_SETS[table];
  const params = [];
  const placeholders = rows.map((row) => {
    const cells = columns.map((col) => {
      params.push(valueFor(col, row));
      return `$${params.length}`;
    });
    return `(${cells.join(",")})`;
  });
  const colList = columns.map((c) => `"${c}"`).join(",");
  const updates = columns
    .filter((c) => c !== "id")
    .map((c) => `"${c}" = excluded."${c}"`)
    .join(", ");
  const sql = `insert into public.${table} (${colList}) values ${placeholders.join(",")} on conflict (id) do update set ${updates}`;
  await client.query(sql, params);
}

async function readJsonFile(file) {
  const { readFileSync } = await import("node:fs");
  const parsed = JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
  if (Array.isArray(parsed)) return parsed;
  for (const key of ["data", "rows", "records", "items", "results"]) {
    if (Array.isArray(parsed?.[key])) return parsed[key];
  }
  throw new Error("JSON root is not an array or { data | rows | records | items }");
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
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
  const files = dataFiles(opts.dir);
  if (files.length === 0) {
    console.error(`No CSV/JSON/ZIP files in ${opts.dir}`);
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

  let totalOk = 0;
  let totalFailed = 0;
  try {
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
        if (!table || !COLUMN_SETS[table]) {
          console.error(
            `Skipping ${isZip ? entry.name : label}: unsupported table ${table ?? "unknown"}`,
          );
          continue;
        }
        const ext = extname(entry.name).toLowerCase();
        const source = entry.stream ?? createReadStream(file);
        const entryLabel = isZip ? `${label}!${entry.name}` : label;
        let entryOk = 0;
        let rowOffset = 0;
        let printed = 0;

        const flush = async (rawRows) => {
          const rows = rawRows.map((raw, i) => normaliseRow(table, raw, rowOffset + i));
          rowOffset += rawRows.length;
          const unique = [...new Map(rows.map((r) => [r.id, r])).values()];
          for (let i = 0; i < unique.length; i += opts.batch) {
            const chunk = unique.slice(i, i + opts.batch);
            try {
              await upsertRows(client, table, chunk);
              entryOk += chunk.length;
            } catch (err) {
              totalFailed += chunk.length;
              console.error(
                `Batch failed (${entryLabel} rows ${rowOffset - unique.length + i}): ${err.message}`,
              );
              if (/disk|size|quota|limit/i.test(err.message)) throw err;
            }
            if (entryOk - printed >= 20000) {
              console.log(`${entryLabel} -> ${table}: ${entryOk} rows upserted`);
              printed = entryOk;
            }
          }
        };

        if (ext === ".csv") {
          for await (const batch of parseCsvStream(source, {
            batchSize: Math.max(2000, opts.batch),
            limit: opts.limit,
            offset: opts.offset,
          })) {
            await flush(batch);
          }
        } else {
          const parsed = await readJsonFile(file);
          const end = opts.limit === Infinity ? undefined : opts.offset + opts.limit;
          await flush(parsed.slice(opts.offset, end));
        }
        totalOk += entryOk;
        console.log(`${entryLabel} -> ${table}: ${entryOk} rows upserted`);
      }
    }

    const counts = await client.query(
      "select 'companies' as table_name, count(*)::int as rows from public.companies union all select 'people', count(*)::int from public.people order by table_name",
    );
    const size = await client.query(
      "select pg_size_pretty(pg_database_size(current_database())) as size",
    );
    console.log(`Seed complete: ${totalOk} rows upserted, ${totalFailed} failed.`);
    console.log(`Rows: ${counts.rows.map((r) => `${r.table_name}=${r.rows}`).join(", ")}`);
    console.log(`Database size: ${size.rows[0].size}`);
    if (totalFailed > 0) process.exitCode = 1;
  } finally {
    await client.end().catch(() => {});
  }
}

main().catch((err) => {
  console.error(`Seed failed: ${err.message}`);
  process.exitCode = 1;
});
