// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { beforeAll, describe, expect, it } from "vitest";

/* Runs supabase/schema.sql in an in-memory Postgres and attacks it as a client would. */

const ALICE = "00000000-0000-0000-0000-00000000000a";
const MFA = "00000000-0000-0000-0000-00000000000b";
const ADMIN = "00000000-0000-0000-0000-00000000000c";
const LOCKED = "00000000-0000-0000-0000-00000000000d";

// The parts of a Supabase project the schema relies on, including its open default grants.
const SUPABASE = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema extensions; create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb not null default '{}', email_confirmed_at timestamptz, invited_at timestamptz, is_sso_user boolean, is_anonymous boolean, confirmation_token text, confirmation_sent_at timestamptz);
  create type auth.factor_status as enum ('unverified', 'verified');
  create table auth.mfa_factors (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade, status auth.factor_status not null);
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$;
  grant usage on schema public, auth, extensions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

let db: PGlite;

async function as<T = Record<string, unknown>>(
  who: { id?: string; aal?: string } | null,
  sql: string,
): Promise<T[]> {
  return db.transaction(async (tx) => {
    const claims = who ? JSON.stringify({ sub: who.id, aal: who.aal ?? "aal1" }) : "";
    await tx.query("select set_config('request.jwt.claims', $1, true)", [claims]);
    await tx.exec(`set local role ${who ? "authenticated" : "anon"}`);
    return (await tx.query<T>(sql)).rows;
  });
}

beforeAll(async () => {
  db = await PGlite.create({ extensions: { pg_trgm } });
  await db.exec(SUPABASE);
  const schema = readFileSync(resolve("supabase/schema.sql"), "utf8");
  await db.exec(schema);
  await db.exec(schema); // must be safe to apply again
  await db.exec(`
    insert into auth.users (id, email) values
      ('${ALICE}', 'alice@x.test'), ('${MFA}', 'mfa@x.test'), ('${ADMIN}', 'admin@x.test'), ('${LOCKED}', 'locked@x.test');
    update public.profiles set role = 'admin' where id = '${ADMIN}';
    update public.profiles set status = 'Locked' where id = '${LOCKED}';
    insert into auth.mfa_factors (user_id, status) values ('${MFA}', 'verified'), ('${ALICE}', 'unverified');
    insert into public.companies (id, name) values ('c1', 'Acme');
    insert into public.people (id, name, company_id, email, phone, linkedin) values
      ('p1', 'One', 'c1', 'one@acme.test', '111', 'in/one'), ('p2', 'Two', 'c1', 'two@acme.test', '222', 'in/two');
    insert into public.flags (key, "on") values ('requireMfaStaff', false);
  `);
}, 60_000);

describe("visitors who are not signed in", () => {
  it.each(["people", "companies", "orgs", "unlocks", "profiles"])("cannot read %s", async (t) => {
    const rows = await as(null, `select id from public.${t}`).catch(() => []);
    expect(rows).toHaveLength(0);
  });
  it("can read plans and check a coupon", async () => {
    await expect(as(null, "select id from public.plans")).resolves.toEqual([]);
    await expect(as(null, "select * from public.validate_coupon('X')")).resolves.toEqual([]);
  });
  it("can file a privacy request once, only through the function", async () => {
    await expect(
      as(null, "insert into public.privacy_requests (id) values ('pr1')"),
    ).rejects.toThrow(/policy/);
    const file = (type: string, email: string) =>
      as(null, `select public.submit_privacy_request('${type}', '${email}', 'Jane')`);
    await file("remove", "Jane@Acme.test");
    await file("remove", "jane@acme.test");
    await expect(file("remove", "not-an-email")).rejects.toThrow(/valid email/);
    await expect(file("hack", "a@b.test")).rejects.toThrow(/Unknown/);
    const { rows } = await db.query("select type, email, status from public.privacy_requests");
    expect(rows).toEqual([{ type: "Deletion", email: "jane@acme.test", status: "New" }]);
    expect(await as(null, "select id from public.privacy_requests")).toEqual([]);
  });
  it("cannot call workspace functions", async () => {
    await expect(as(null, "select public.company_contact_counts('{c1}')")).rejects.toThrow(/permission/);
  });
});

describe("signed-in customers", () => {
  const alice = { id: ALICE };
  it("can search contacts without contact details", async () => {
    expect(await as(alice, "select id, name, has_phone from public.people")).toHaveLength(2);
  });
  it.each(["email", "phone", "linkedin", "extra", "*"])("cannot read people.%s", async (col) => {
    await expect(as(alice, `select ${col} from public.people`)).rejects.toThrow(/permission/);
  });
  it("cannot filter by email to guess it", async () => {
    await expect(
      as(alice, "select id from public.people where email like 'one%'"),
    ).rejects.toThrow(/permission/);
  });
  it("cannot unlock without paying, or fake an order", async () => {
    await expect(
      as(alice, `insert into public.unlocks (id, owner_id, person_id) values ('x', '${ALICE}', 'p1')`),
    ).rejects.toThrow(/permission|policy/);
    await expect(
      as(alice, `insert into public.orders (id, owner_id, status) values ('x', '${ALICE}', 'Paid')`),
    ).rejects.toThrow(/permission|policy/);
  });
  it("cannot change their own credits or role", async () => {
    await as(alice, "update public.orgs set credits = 999999").catch(() => []);
    await as(alice, `update public.profiles set role = 'admin' where id = '${ALICE}'`).catch(() => []);
    const { rows } = await db.query(
      `select o.credits, p.role from public.orgs o join public.profiles p on p.id = o.owner_id where p.id = '${ALICE}'`,
    );
    expect(rows).toEqual([{ credits: 100, role: "member" }]);
  });
  it("cannot forge admin audit entries", async () => {
    await expect(as(alice, "select public.admin_write_audit('x', 'edit')")).rejects.toThrow(/permission/);
  });
  it("gets details only for contacts they unlocked, for one credit each", async () => {
    const sql = "select * from public.unlocked_contacts('{p1,p2}')";
    expect(await as(alice, sql)).toEqual([]);
    await as(alice, "select public.unlock_people('{p1}')");
    expect(await as(alice, sql)).toEqual([
      { id: "p1", email: "one@acme.test", phone: "111", linkedin: "in/one" },
    ]);
    expect(await as(alice, "select credits from public.orgs")).toEqual([{ credits: 99 }]);
    expect(await as({ id: ADMIN }, sql)).toEqual([]);
  });
  it("matches an uploaded file without revealing contact details", async () => {
    const rows = JSON.stringify([
      { i: 0, email: "ONE@acme.test" },
      { i: 1, name: "two", company: "acme" },
      { i: 2, name: "Two", company: "Other" },
      { i: 3, email: "nobody@x.test" },
    ]);
    const sql = `select * from public.enrich_match('${rows}')`;
    expect(await as(alice, sql)).toEqual([
      { i: 0, person_id: "p1" },
      { i: 1, person_id: "p2" },
      { i: 2, person_id: null },
      { i: 3, person_id: null },
    ]);
    await expect(as(null, sql)).rejects.toThrow(/permission/);
  });
  it("can open a support ticket that others cannot see", async () => {
    await as(alice, `insert into public.tickets (id, owner_id, subject, pri, status) values ('t1', '${ALICE}', 'Help', 'Medium', 'Open')`);
    expect(await as(alice, "select id from public.tickets")).toHaveLength(1);
    expect(await as({ id: MFA, aal: "aal2" }, "select id from public.tickets")).toEqual([]);
    expect(await as({ id: ADMIN }, "select id from public.tickets")).toHaveLength(1);
  });
  it("can still use lists", async () => {
    await as(alice, `insert into public.lists (id, owner_id, name) values ('l1', '${ALICE}', 'L')`);
    await as(alice, "insert into public.list_items (id, list_id, person_id) values ('i1', 'l1', 'p1')");
    expect(await as(alice, "select person_id from public.list_items")).toHaveLength(1);
  });
});

describe("two-factor", () => {
  const half = { id: MFA };
  const full = { id: MFA, aal: "aal2" };
  it("blocks data and functions until the code is entered", async () => {
    expect(await as(half, "select public.session_ok() as ok")).toEqual([{ ok: false }]);
    expect(await as(half, "select id from public.people")).toEqual([]);
    expect(await as(half, "select id from public.orgs")).toEqual([]);
    for (const call of ["unlock_people('{p1}')", "delete_workspace()", "unlocked_contacts('{p1}')"]) {
      await expect(as(half, `select public.${call}`)).rejects.toThrow(/Two-factor/);
    }
  });
  it("allows access after the code", async () => {
    expect(await as(full, "select id from public.people")).toHaveLength(2);
    expect(await as(full, "select id from public.orgs")).toHaveLength(1);
  });
  it("still lets sign-in read the account status", async () => {
    expect(await as(half, "select status from public.profiles")).toEqual([{ status: "Active" }]);
  });
});

describe("locked accounts and staff", () => {
  it("blocks a locked account from data", async () => {
    expect(await as({ id: LOCKED }, "select id from public.people")).toEqual([]);
  });
  it("applies the staff two-factor flag to tables as well as functions", async () => {
    const admin = { id: ADMIN };
    expect((await as(admin, "select id from public.profiles")).length).toBe(4);
    await db.exec(`update public.flags set "on" = true where key = 'requireMfaStaff'`);
    expect((await as(admin, "select id from public.profiles")).length).toBe(1);
    await expect(as(admin, "select public.admin_data_stats()")).rejects.toThrow(/Two-factor/);
    expect((await as({ id: ADMIN, aal: "aal2" }, "select id from public.profiles")).length).toBe(4);
    await expect(as({ id: ADMIN, aal: "aal2" }, "select public.admin_data_stats()")).resolves.toHaveLength(1);
  });
});

describe("manual payment orders", () => {
  const alice = { id: ALICE };
  const admin = { id: ADMIN, aal: "aal2" };
  it("stays pending until an admin confirms, and credits are added once", async () => {
    const credits = async () =>
      (await db.query<{ credits: number }>(`select credits from public.orgs where owner_id = '${ALICE}'`)).rows[0].credits;
    const before = await credits();
    const [{ o }] = await as<{ o: { id: string; amount: number; status: string } }>(
      alice,
      "select public.create_payment_order('pack', '500', 'JazzCash') as o",
    );
    expect(o).toMatchObject({ amount: 500, status: "Pending" });
    expect(await credits()).toBe(before);
    const confirm = `select public.admin_confirm_order_payment('${o.id}')`;
    await expect(as(alice, confirm)).rejects.toThrow();
    await as(admin, confirm);
    expect(await credits()).toBe(before + 1000);
    await expect(as(admin, confirm)).rejects.toThrow(/already/);
    expect(await credits()).toBe(before + 1000);
  });
  it("refuses visitors and unknown packs", async () => {
    const sql = "select public.create_payment_order('pack', '1', 'JazzCash')";
    await expect(as(null, sql)).rejects.toThrow();
    await expect(as(alice, sql)).rejects.toThrow(/Unknown/);
  });
});
