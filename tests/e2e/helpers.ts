import { createHmac, randomUUID } from "node:crypto";
import { lookup } from "node:dns/promises";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, type Page } from "@playwright/test";
import { Pool, type Client as PgClient, type PoolClient } from "pg";

function loadEnv(): Record<string, string> {
  const values: Record<string, string> = {};
  for (const name of [".env.local", ".env"]) {
    let text = "";
    try {
      text = readFileSync(resolve(process.cwd(), name), "utf8");
    } catch {
      continue;
    }
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const at = trimmed.indexOf("=");
      if (at < 1) continue;
      const key = trimmed.slice(0, at).trim();
      values[key] = trimmed
        .slice(at + 1)
        .trim()
        .replace(/^['"]|['"]$/g, "");
    }
  }
  return values;
}

const env = { ...loadEnv(), ...process.env };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface DbTarget {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  ssl: false | { rejectUnauthorized: false; servername: string };
}

let dbPool: { url: string; pool: Pool } | null = null;

async function resolveDbTarget(url: string): Promise<DbTarget> {
  const parsed = new URL(url);
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(parsed.hostname);
  let host = parsed.hostname;
  if (!local) {
    let lastError: unknown;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const result = await lookup(parsed.hostname, { family: 4 });
        host = result.address;
        lastError = undefined;
        break;
      } catch (error) {
        lastError = error;
        await sleep(400 * (attempt + 1));
      }
    }
    if (lastError) throw lastError;
  }
  return {
    host,
    port: parsed.port ? Number(parsed.port) : 5432,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: decodeURIComponent(parsed.pathname.replace(/^\//, "")),
    ssl: local ? false : { rejectUnauthorized: false, servername: parsed.hostname },
  };
}

async function getDbPool(url: string): Promise<Pool> {
  if (dbPool?.url === url) return dbPool.pool;
  const target = await resolveDbTarget(url);
  const pool = new Pool({
    ...target,
    max: 2,
    idleTimeoutMillis: 5000,
    connectionTimeoutMillis: 30000,
    allowExitOnIdle: true,
  });
  pool.on("error", () => {});
  dbPool = { url, pool };
  return pool;
}

export async function withDb<T>(fn: (client: PgClient) => Promise<T>): Promise<T> {
  const url = env.SUPABASE_DB_URL ?? env.DATABASE_URL;
  if (!url) throw new Error("Set SUPABASE_DB_URL in .env.local to run e2e tests");
  let lastError: unknown;
  for (let attempt = 0; attempt < 5; attempt++) {
    let client: PoolClient | null = null;
    try {
      const pool = await getDbPool(url);
      client = await pool.connect();
      try {
        const result = await fn(client);
        client.release();
        return result;
      } catch (error) {
        client.release(true);
        throw error;
      }
    } catch (error) {
      lastError = error;
      const message = error instanceof Error ? error.message : String(error);
      const code =
        error && typeof error === "object" && "code" in error ? String(error.code) : "";
      const transient =
        message.includes("timeout") ||
        message.includes("Connection terminated") ||
        message.includes("ECONNRESET") ||
        message.includes("ECONNREFUSED") ||
        message.includes("ETIMEDOUT") ||
        message.includes("ENOTFOUND") ||
        message.includes("EAI_AGAIN") ||
        message.includes("getaddrinfo") ||
        ["ECONNRESET", "ECONNREFUSED", "ETIMEDOUT", "ENOTFOUND", "EAI_AGAIN"].includes(code);
      if (transient && dbPool) {
        const old = dbPool.pool;
        dbPool = null;
        await old.end().catch(() => {});
      }
      if (!transient || attempt === 4) throw error;
      await sleep(500 * (attempt + 1));
    }
  }
  throw lastError;
}

export interface TestUser {
  id: string;
  email: string;
  password: string;
  name: string;
  company: string;
}

export interface CreateUserOptions {
  prefix?: string;
  name?: string;
  company?: string;
  password?: string;
  role?: "member" | "admin" | "owner";
}

/** Creates a confirmed email/password user via SQL; the auth trigger provisions profile + org. */
export async function createVerifiedUser(options: CreateUserOptions = {}): Promise<TestUser> {
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const id = randomUUID();
  const email = `${options.prefix ?? "e2e"}.${stamp}@leadscout.test`;
  const password = options.password ?? `Tp1!${randomUUID()}`;
  const name = options.name ?? "Jane Doe";
  const company = options.company ?? "Acme Corp";
  const meta = {
    name,
    company,
    role: "Sales",
    team: "1-5",
    plan: "free",
    markets: [],
    sample: false,
  };

  await withDb(async (client) => {
    await client.query(
      `insert into auth.users (
         id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
         raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
         confirmation_token, recovery_token, email_change_token_new, email_change,
         is_sso_user, is_anonymous
       ) values (
         $1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
         $2, extensions.crypt($3, extensions.gen_salt('bf')), now(),
         '{"provider":"email","providers":["email"]}'::jsonb, $4::jsonb, now(), now(),
         '', '', '', '', false, false
       )`,
      [id, email, password, JSON.stringify(meta)],
    );
    await client.query(
      `insert into auth.identities (
         id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
       ) values (
         $1, $1,
         jsonb_build_object('sub', $2::text, 'email', $3::text, 'email_verified', true, 'phone_verified', false),
         'email', $2::text, now(), now(), now()
       )`,
      [id, id, email],
    );
    if (options.role && options.role !== "member") {
      await client.query(`update public.profiles set role = $2 where id = $1`, [id, options.role]);
    }
  });

  return { id, email, password, name, company };
}

/** Removes a user created through the live signup flow together with its starter workspace. */
export async function deleteUserByEmail(email: string): Promise<void> {
  await withDb(async (client) => {
    const user = await client.query<{ id: string }>("select id from auth.users where email = $1", [
      email,
    ]);
    const id = user.rows[0]?.id;
    if (!id) return;
    const orgs = await client.query<{ id: string }>("select id from public.orgs where owner_id = $1", [
      id,
    ]);
    await client.query("delete from auth.users where id = $1", [id]);
    for (const org of orgs.rows) {
      await client.query("delete from public.orgs where id = $1", [org.id]);
    }
  });
}

export async function appReady(page: Page): Promise<void> {
  await expect(page.locator("html[data-app-ready]")).toHaveCount(1, { timeout: 30_000 });
}

export async function login(page: Page, user: TestUser): Promise<void> {
  await page.goto("/login");
  await page.fill("#email", user.email);
  await page.fill("#pw", user.password);
  await page.click('button[type="submit"]');
  await page.waitForURL((url) => url.pathname === "/app", { timeout: 45_000 });
  await appReady(page);
}

export async function loginAsNewUser(
  page: Page,
  options: CreateUserOptions = {},
): Promise<TestUser> {
  const user = await createVerifiedUser(options);
  await login(page, user);
  return user;
}

export async function logout(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: /Log out/i }).click();
  await page.waitForURL((url) => url.pathname === "/", { timeout: 15_000 });
}

function decodeBase32(secret: string): Buffer {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = secret.toUpperCase().replace(/[^A-Z2-7]/g, "");
  const bytes: number[] = [];
  let value = 0;
  let bits = 0;
  for (const char of clean) {
    const index = alphabet.indexOf(char);
    if (index < 0) continue;
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
      value &= (1 << bits) - 1;
    }
  }
  return Buffer.from(bytes);
}

export function totp(secret: string, at = Date.now()): string {
  const counter = Math.floor(at / 1000 / 30);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const hmac = createHmac("sha1", decodeBase32(secret)).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
  return String(code).padStart(6, "0");
}
