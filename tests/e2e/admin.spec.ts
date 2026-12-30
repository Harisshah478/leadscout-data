import { expect, test, type Page } from "@playwright/test";
import { appReady, createVerifiedUser, login, withDb, type TestUser } from "./helpers";

const ROUTES = [
  "/admin",
  "/admin/overview",
  "/admin/customers",
  "/admin/users",
  "/admin/support",
  "/admin/orders",
  "/admin/plans",
  "/admin/data",
  "/admin/requests",
  "/admin/privacy",
  "/admin/audit",
  "/admin/staff",
  "/admin/settings",
];

async function loginAdmin(page: Page) {
  const admin = await createVerifiedUser({ prefix: "admin", role: "admin" });
  await login(page, admin);
  return admin;
}

function stamp() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function cleanupUser(user: TestUser) {
  await withDb(async (client) => {
    await client.query("delete from public.orgs where owner_id = $1", [user.id]);
    await client.query("delete from auth.users where id = $1", [user.id]);
  });
}

test.describe("admin console", () => {
  test("every admin route renders inside the staff shell", async ({ page }) => {
    test.setTimeout(120_000);
    await loginAdmin(page);
    for (const route of ROUTES) {
      await page.goto(route);
      await appReady(page);
      await expect(page.locator(".side__brand")).toContainText("LeadScout");
      await expect(page.locator(".crumbs b")).not.toBeEmpty();
    }
  });

  test("adjusts a customer's credits and records it in the audit log", async ({ page }) => {
    const tag = stamp();
    const company = `Credit Co ${tag}`;
    const note = `Ticket ${tag}`;
    const customer = await createVerifiedUser({
      prefix: "customer",
      name: "Credit Owner",
      company,
    });
    try {
      await loginAdmin(page);
      await page.goto("/admin/customers");
      await appReady(page);

      await page.getByLabel("Search customers").fill(company);
      await page.locator("tbody tr", { hasText: company }).click();
      await expect(page.locator(".drawer")).toBeVisible();
      await page.locator(".drawer").getByRole("button", { name: "Adjust credits" }).click();
      await page.locator("#ca").fill("50");
      await page.locator("#cn").fill(note);
      await page.locator(".modal__ft").getByRole("button", { name: "Apply" }).click();
      await expect(page.locator(".modal")).toHaveCount(0);

      const credits = await withDb(async (client) => {
        const result = await client.query<{ credits: number }>(
          "select credits from public.orgs where owner_id = $1",
          [customer.id],
        );
        return result.rows[0]?.credits;
      });
      expect(credits).toBe(150);

      await page.goto("/admin/audit");
      await appReady(page);
      await expect(page.locator(".list")).toContainText(`added 50 credits to ${company}`);
      await expect(page.locator(".list")).toContainText(note);
    } finally {
      await withDb(async (client) => {
        await client.query("delete from public.audit_log where what like $1", [`%${company}%`]);
      });
      await cleanupUser(customer);
    }
  });

  test("edits a plan price and publishes the change", async ({ page }) => {
    const original = await withDb(async (client) => {
      const result = await client.query<{ price_pkr: number; price_usd: number }>(
        "select price_pkr, price_usd from public.plans where id = 'business'",
      );
      return result.rows[0];
    });
    if (!original) throw new Error("Business plan is not seeded");
    const next = original.price_pkr === 54000 ? 54100 : 54000;
    try {
      await loginAdmin(page);
      await page.goto("/admin/plans");
      await appReady(page);

      const input = page.getByRole("spinbutton", { name: "Business price" });
      await expect(input).toHaveValue(String(original.price_pkr));
      await input.fill(String(next));
      await page.getByRole("button", { name: "Publish changes" }).click();
      await expect(page.locator(".modal")).toContainText("Publish pricing changes?");
      await page.locator(".modal__ft").getByRole("button", { name: "Publish" }).click();
      await expect(page.locator(".modal")).toHaveCount(0);
      await expect(input).toHaveValue(String(next));

      await expect
        .poll(async () =>
          withDb(async (client) => {
            const result = await client.query<{ price_pkr: number }>(
              "select price_pkr from public.plans where id = 'business'",
            );
            return result.rows[0]?.price_pkr;
          }),
        )
        .toBe(next);
    } finally {
      await withDb(async (client) => {
        await client.query(
          "update public.plans set price_pkr = $1, price_usd = $2, updated_at = now() where id = 'business'",
          [original.price_pkr, original.price_usd],
        );
      });
    }
  });

  test("filters payments by status", async ({ page }) => {
    const id = `E2E-ORD-${stamp()}`;
    await withDb(async (client) => {
      await client.query(
        `insert into public.orders (id, org, kind, amount, method, status, ts)
         values ($1, 'E2E Failed Co', 'Credit pack', 4900, 'Manual', 'Failed', $2)`,
        [id, Date.now()],
      );
    });
    try {
      await loginAdmin(page);
      await page.goto("/admin/orders");
      await appReady(page);

      await page.getByRole("tab", { name: "Failed" }).click();
      await expect(page.getByRole("tab", { name: "Failed" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await expect(page.locator("tbody tr", { hasText: id })).toContainText("Failed");
      const statuses = await page.locator("tbody .badge").allTextContents();
      expect(statuses.length).toBeGreaterThan(0);
      expect(statuses.every((s) => s.includes("Failed"))).toBe(true);
    } finally {
      await withDb(async (client) => {
        await client.query("delete from public.orders where id = $1", [id]);
      });
    }
  });

  test("confirms a pending manual payment and adds its credits", async ({ page }) => {
    const id = `E2E-PAY-${stamp()}`;
    const customer = await createVerifiedUser({ prefix: "pay", company: "Manual Pay Co" });
    try {
      await withDb(async (client) => {
        await client.query(
          `insert into public.orders (id, org, org_id, owner_id, kind, amount, method, status, ts, extra)
           select $1, o.name, o.id, o.owner_id, 'Credit pack', 1875, 'JazzCash', 'Pending', $2,
                  jsonb_build_object('credits', 5250, 'customer_email', $3::text)
             from public.orgs o where o.owner_id = $4`,
          [id, Date.now(), customer.email, customer.id],
        );
      });
      await loginAdmin(page);
      await page.goto("/admin/orders");
      await appReady(page);

      await page.getByRole("tab", { name: "Pending" }).click();
      const row = page.locator("tbody tr", { hasText: id });
      await expect(row).toContainText("Pending");
      await page.getByRole("button", { name: `Actions for ${id}` }).click();
      await page.getByRole("menuitem", { name: "Mark payment received" }).click();
      const modal = page.locator(".modal");
      await expect(modal).toContainText("adds 5,250 credits");
      await modal.getByRole("button", { name: "Confirm payment" }).click();
      await expect(modal).toHaveCount(0, { timeout: 15_000 });

      const result = await withDb(async (client) => {
        const order = await client.query<{ status: string }>(
          "select status from public.orders where id = $1",
          [id],
        );
        const org = await client.query<{ credits: number }>(
          "select credits from public.orgs where owner_id = $1",
          [customer.id],
        );
        return { status: order.rows[0]?.status, credits: org.rows[0]?.credits };
      });
      expect(result.status).toBe("Paid");
      expect(result.credits).toBe(5350);

      await page.getByRole("tab", { name: "Paid" }).click();
      await expect(page.locator("tbody tr", { hasText: id })).toContainText("Paid", {
        timeout: 15_000,
      });
    } finally {
      await withDb(async (client) => {
        await client.query("delete from public.orders where id = $1", [id]);
      });
      await cleanupUser(customer);
    }
  });

  test("advances and assigns a fulfilment request", async ({ page }) => {
    const id = `E2E-FR-${stamp()}`;
    await withDb(async (client) => {
      await client.query(
        `insert into public.fulfilment_requests
           (id, org, what, count, due, status, owner, progress)
         values ($1, 'E2E Requests Co', 'E2E custom audience', 250, 2, 'New', 'Unassigned', 0)`,
        [id],
      );
    });
    try {
      await loginAdmin(page);
      await page.goto("/admin/requests");
      await appReady(page);

      const row = page.locator("tbody tr", { hasText: id });
      await expect(row).toContainText("New");
      await row.getByLabel(`Owner for ${id}`).selectOption("Data team A");
      await expect
        .poll(async () =>
          withDb(async (client) => {
            const result = await client.query<{ owner: string }>(
              "select owner from public.fulfilment_requests where id = $1",
              [id],
            );
            return result.rows[0]?.owner;
          }),
        )
        .toBe("Data team A");

      await row.getByRole("button", { name: "Advance" }).click();
      await expect(row).toContainText("Queued", { timeout: 15_000 });
      await expect
        .poll(async () =>
          withDb(async (client) => {
            const result = await client.query<{ status: string; progress: number }>(
              "select status, progress from public.fulfilment_requests where id = $1",
              [id],
            );
            return result.rows[0];
          }),
        )
        .toEqual({ status: "Queued", progress: 10 });
    } finally {
      await withDb(async (client) => {
        await client.query("delete from public.fulfilment_requests where id = $1", [id]);
      });
    }
  });

  test("completes a privacy request after confirmation", async ({ page }) => {
    const id = `E2E-PR-${stamp()}`;
    await withDb(async (client) => {
      await client.query(
        `insert into public.privacy_requests (id, type, who, email, received, due, status)
         values ($1, 'Access', $2, $2, 0, 30, 'New')`,
        [id, `privacy-${id.toLowerCase()}@leadscout.test`],
      );
    });
    try {
      await loginAdmin(page);
      await page.goto("/admin/privacy");
      await appReady(page);

      const row = page.locator("tbody tr", { hasText: id });
      await row.getByRole("button", { name: "Complete" }).click();
      await expect(page.locator(".modal")).toContainText(`Complete ${id}?`);
      await page.locator(".modal__ft").getByRole("button", { name: "Complete request" }).click();
      await expect(page.locator(".modal")).toHaveCount(0);
      await expect(page.locator("tbody tr", { hasText: id })).toContainText("Done");
    } finally {
      await withDb(async (client) => {
        await client.query("delete from public.privacy_requests where id = $1", [id]);
        await client.query("delete from public.audit_log where what like $1", [`%${id}%`]);
      });
    }
  });

  test("grants and removes admin access for a registered account", async ({ page }) => {
    const target = await createVerifiedUser({
      prefix: "grant",
      name: "Grant Target",
      company: `Target Co ${stamp()}`,
    });
    try {
      await loginAdmin(page);
      await page.goto("/admin/staff");
      await appReady(page);

      await page.getByRole("button", { name: "Grant admin access" }).click();
      await page.locator("#se").fill("not-an-email");
      await page.locator(".modal__ft").getByRole("button", { name: "Grant access" }).click();
      await expect(page.locator("#se")).toHaveAttribute("aria-invalid", "true");

      await page.locator("#se").fill(target.email);
      await page.locator(".modal__ft").getByRole("button", { name: "Grant access" }).click();
      await expect(page.locator(".modal")).toHaveCount(0);
      const adminRow = page.locator("ul.list li", { hasText: target.email });
      await expect(adminRow).toContainText("Platform admin");

      await page.getByRole("button", { name: "Actions for Grant Target" }).click();
      await page.getByRole("menuitem", { name: "Remove admin access" }).click();
      await expect(page.locator(".modal")).toContainText(
        "Remove admin access for Grant Target?",
      );
      await page.locator(".modal__ft").getByRole("button", { name: "Remove access" }).click();
      await expect(page.locator(".modal")).toHaveCount(0);
      await expect(adminRow).toHaveCount(0);
      await expect
        .poll(async () =>
          withDb(async (client) => {
            const result = await client.query<{ role: string }>(
              "select role from public.profiles where id = $1",
              [target.id],
            );
            return result.rows[0]?.role;
          }),
        )
        .toBe("member");
    } finally {
      await cleanupUser(target);
    }
  });

  test("turns on maintenance mode only after confirmation", async ({ page }) => {
    await withDb(async (client) => {
      await client.query(
        `update public.flags set "on" = false, updated_at = now() where key = 'maintenance'`,
      );
    });
    try {
      await loginAdmin(page);
      await page.goto("/admin/settings");
      await appReady(page);

      await page.locator('input[data-f="maintenance"]').click({ force: true });
      await expect(page.locator(".modal")).toContainText("Turn on maintenance mode?");
      await page.locator(".modal__ft").getByRole("button", { name: "Turn on" }).click();
      await expect(page.locator(".modal")).toHaveCount(0);
      await expect(page.locator(".banner")).toContainText("Maintenance mode is on");
    } finally {
      await withDb(async (client) => {
        await client.query(
          `update public.flags set "on" = false, updated_at = now() where key = 'maintenance'`,
        );
      });
    }
  });
});
