import { expect, test, type Page } from "@playwright/test";
import { appReady, createVerifiedUser, login } from "./helpers";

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
    await loginAdmin(page);
    await page.goto("/admin/customers");
    await appReady(page);

    await page.locator("tbody tr").first().click();
    await expect(page.locator(".drawer")).toBeVisible();
    await page.locator(".drawer").getByRole("button", { name: "Adjust credits" }).click();
    await page.locator("#ca").fill("50");
    await page.locator("#cn").fill("Ticket T-3021");
    await page.locator(".modal__ft").getByRole("button", { name: "Apply" }).click();
    await expect(page.locator(".modal")).toHaveCount(0);

    await page.goto("/admin/audit");
    await appReady(page);
    await expect(page.locator(".list")).toContainText("added 50 credits");
  });

  test("edits a plan price and publishes the change", async ({ page }) => {
    await loginAdmin(page);
    await page.goto("/admin/plans");
    await appReady(page);

    await page.getByRole("spinbutton", { name: "Starter price" }).fill("5400");
    await page.getByRole("button", { name: "Publish changes" }).click();
    await expect(page.locator(".modal")).toContainText("Publish pricing changes?");
    await page.locator(".modal__ft").getByRole("button", { name: "Publish" }).click();
    await expect(page.locator(".modal")).toHaveCount(0);
    await expect(page.getByRole("spinbutton", { name: "Starter price" })).toHaveValue("5400");
  });

  test("filters payments by status", async ({ page }) => {
    await loginAdmin(page);
    await page.goto("/admin/orders");
    await appReady(page);

    await page.getByRole("tab", { name: "Failed" }).click();
    await expect(page.getByRole("tab", { name: "Failed" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    const statuses = await page.locator("tbody .badge").allTextContents();
    expect(statuses.length).toBeGreaterThan(0);
    expect(statuses.every((s) => s.includes("Failed"))).toBe(true);
  });

  test("completes a privacy request after confirmation", async ({ page }) => {
    await loginAdmin(page);
    await page.goto("/admin/privacy");
    await appReady(page);

    const first = page.locator("tbody tr").first();
    const id = await first.locator(".mono").first().textContent();
    await first.getByRole("button", { name: "Complete" }).click();
    await expect(page.locator(".modal")).toContainText(`Complete ${id}?`);
    await page.locator(".modal__ft").getByRole("button", { name: "Complete request" }).click();
    await expect(page.locator(".modal")).toHaveCount(0);
    await expect(page.locator("tbody tr").first()).toContainText("Done");
  });

  test("turns on maintenance mode only after confirmation", async ({ page }) => {
    await loginAdmin(page);
    await page.goto("/admin/settings");
    await appReady(page);

    await page.locator('input[data-f="maintenance"]').click({ force: true });
    await expect(page.locator(".modal")).toContainText("Turn on maintenance mode?");
    await page.locator(".modal__ft").getByRole("button", { name: "Turn on" }).click();
    await expect(page.locator(".modal")).toHaveCount(0);
    await expect(page.locator(".banner")).toContainText("Maintenance mode is on");
  });
});
