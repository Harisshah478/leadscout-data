import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, type Page } from "@playwright/test";
import pg, { type Client as PgClient } from "pg";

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

export async function withDb<T>(fn: (client: PgClient) => Promise<T>): Promise<T> {
  const url = env.SUPABASE_DB_URL ?? env.DATABASE_URL;
  if (!url) throw new Error("Set SUPABASE_DB_URL in .env.local to run e2e tests");
  const local = /^postgres(ql)?:\/\/[^@]*@(localhost|127\.0\.0\.1)/.test(url);
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    const client = new pg.Client({
      connectionString: url,
      ssl: local ? false : { rejectUnauthorized: false },
      connectionTimeoutMillis: 30000,
    });
    try {
      await client.connect();
      try {
        return await fn(client);
      } finally {
        await client.end().catch(() => {});
      }
    } catch (error) {
      await client.end().catch(() => {});
      lastError = error;
      const message = error instanceof Error ? error.message : String(error);
      const transient =
        message.includes("timeout") ||
        message.includes("Connection terminated") ||
        message.includes("ECONNRESET");
      if (!transient || attempt === 2) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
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
  const password = options.password ?? "TestPassw0rd!";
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
