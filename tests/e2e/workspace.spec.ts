import { expect, test } from "@playwright/test";
import { appReady, deleteUserByEmail, loginAsNewUser, withDb } from "./helpers";

const ROUTES = [
  "/app",
  "/app/search",
  "/app/companies",
  "/app/lists",
  "/app/lists/missing-list",
  "/app/enrich",
  "/app/requests",
  "/app/exports",
  "/app/billing",
  "/app/team",
  "/app/integrations",
  "/app/support",
  "/app/settings",
];

test.describe("workspace views", () => {
  test("every workspace route renders inside the shell", async ({ page }) => {
    test.setTimeout(120_000);
    await loginAsNewUser(page);
    for (const route of ROUTES) {
      await page.goto(route);
      await appReady(page);
      await expect(page.locator(".side__brand")).toContainText("LeadScout");
      await expect(page.locator(".crumbs b")).not.toBeEmpty();
    }
  });

  test("search filters results and unlocks a selection", async ({ page }) => {
    await loginAsNewUser(page);
    await page.goto("/app/search");
    await appReady(page);

    await expect(page.locator(".results__bar b")).toHaveText(/people$/, { timeout: 20_000 });
    await expect(page.locator("tbody tr").first()).toBeVisible({ timeout: 20_000 });

    const first = page.locator("tbody tr").first();
    await first.locator('input[type="checkbox"]').check();
    await expect(page.locator(".bulkbar")).toContainText("1 selected");
    await page.locator(".bulkbar").getByRole("button", { name: "Unlock" }).click();
    await expect(page.locator(".modal")).toBeVisible();
    await page
      .locator(".modal__ft")
      .getByRole("button", { name: /Unlock for/ })
      .click();
    await expect(page.locator(".modal")).toHaveCount(0, { timeout: 15_000 });
    await expect(page.locator(".meter__top b")).toHaveText("99");
  });

  test("creates a list, opens it and renames it", async ({ page }) => {
    await loginAsNewUser(page);
    await page.goto("/app/lists");
    await appReady(page);

    await page.getByRole("button", { name: "New list" }).click();
    await page.locator("#nn").fill("Q1 buyers");
    await page.locator(".modal__ft").getByRole("button", { name: "Create" }).click();
    await expect(page.locator(".modal")).toHaveCount(0);
    await expect(page.locator("tbody")).toContainText("Q1 buyers", { timeout: 15_000 });

    await page.locator("tbody tr", { hasText: "Q1 buyers" }).click();
    await expect(page).toHaveURL(/\/app\/lists\//);
    await expect(page.getByRole("heading", { level: 1, name: "Q1 buyers" })).toBeVisible();

    await page.getByRole("button", { name: "Rename" }).click();
    await page.locator("#rn").fill("Q2 buyers");
    await page.locator(".modal__ft").getByRole("button", { name: "Save" }).click();
    await expect(page.locator(".modal")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1, name: "Q2 buyers" })).toBeVisible({
      timeout: 15_000,
    });
  });

  test("billing toggles the period and applies a coupon in checkout", async ({ page }) => {
    await loginAsNewUser(page);
    await page.goto("/app/billing");
    await appReady(page);

    const starter = page.locator(".plan", { hasText: "Starter" });
    await expect(starter).toContainText("Rs 4,900");
    await page
      .getByRole("group", { name: "Billing period" })
      .getByRole("button", { name: /Yearly/ })
      .click();
    await expect(starter).toContainText("Rs 3,920");

    await page.getByRole("button", { name: "Buy credits" }).first().click();
    await page.getByLabel("Coupon code").fill("LAUNCH25");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.locator(".calc__out")).toContainText("Coupon");
    await expect(page.locator(".calc__out")).toContainText("−Rs 625");
  });

  test("places a manual-payment order and lists it as pending", async ({ page }) => {
    const user = await loginAsNewUser(page);
    try {
      await page.goto("/app/billing");
      await appReady(page);

      await page.getByRole("button", { name: "Buy credits" }).first().click();
      await page.getByLabel("Coupon code").fill("LAUNCH25");
      await page.getByRole("button", { name: "Apply" }).click();
      await expect(page.locator(".calc__out")).toContainText("−Rs 625");
      await page.locator(".modal__ft").getByRole("button", { name: "Place order" }).click();

      await expect(page.getByRole("heading", { name: /Order created/ })).toBeVisible({
        timeout: 15_000,
      });
      const modal = page.locator(".modal");
      await expect(modal).toContainText("Rs 1,875");
      const orderId = (await modal.locator(".calc__out .mono").first().textContent())?.trim() ?? "";
      expect(orderId).toMatch(/^LS-\d{6}-[0-9A-F]{8}$/);
      await modal.getByRole("button", { name: "Done" }).click();

      const row = page.locator("tbody tr", { hasText: orderId });
      await expect(row).toContainText("Pending", { timeout: 15_000 });
      await expect(row).toContainText("JazzCash");
      await expect(row).toContainText("1,875");
    } finally {
      await withDb(async (client) => {
        await client.query("delete from public.orders where owner_id = $1", [user.id]);
      });
      await deleteUserByEmail(user.email);
    }
  });

  test("team invites validates emails and adds a teammate", async ({ page }) => {
    await loginAsNewUser(page);
    await page.goto("/app/team");
    await appReady(page);

    await page.getByRole("button", { name: "Invite people" }).click();
    await page.locator("#ie").fill("not-an-email");
    await page.locator(".modal__ft").getByRole("button", { name: "Send invites" }).click();
    await expect(page.locator("#ie")).toHaveAttribute("aria-invalid", "true");

    await page.locator("#ie").fill("ali@company.com");
    await page.locator(".modal__ft").getByRole("button", { name: "Send invites" }).click();
    await expect(page.locator("tbody").first()).toContainText("ali@company.com");
  });
});
