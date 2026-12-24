import { expect, test, type Page } from "@playwright/test";

const USER = {
  state: {
    user: {
      name: "Demo User",
      email: "demo@yourcompany.com",
      company: "Your Company",
      plan: "free",
    },
  },
  version: 0,
};

async function signIn(page: Page) {
  await page.addInitScript((u) => {
    localStorage.setItem("ls2-user", JSON.stringify(u));
  }, USER);
}

async function ready(page: Page) {
  await expect(page.locator("html[data-app-ready]")).toHaveCount(1);
}

const ROUTES = [
  "/app",
  "/app/search",
  "/app/companies",
  "/app/lists",
  "/app/lists/l1",
  "/app/enrich",
  "/app/requests",
  "/app/exports",
  "/app/billing",
  "/app/team",
  "/app/integrations",
  "/app/settings",
];

test.describe("workspace views", () => {
  test("every workspace route renders inside the shell", async ({ page }) => {
    test.setTimeout(90_000);
    await signIn(page);
    for (const route of ROUTES) {
      await page.goto(route);
      await ready(page);
      await expect(page.locator(".side__brand")).toContainText("LeadScout");
      await expect(page.locator(".crumbs b")).not.toBeEmpty();
    }
  });

  test("search filters results and unlocks a selection", async ({ page }) => {
    await signIn(page);
    await page.goto("/app/search?q=marketing");
    await ready(page);

    const count = parseInt((await page.locator(".results__bar b").textContent()) ?? "0", 10);
    expect(count).toBeGreaterThan(0);

    const first = page.locator("tbody tr").first();
    await first.locator('input[type="checkbox"]').check();
    await expect(page.locator(".bulkbar")).toContainText("1 selected");
    await page.locator(".bulkbar").getByRole("button", { name: "Unlock" }).click();
    await expect(page.locator(".modal")).toBeVisible();
    await page
      .locator(".modal__ft")
      .getByRole("button", { name: /Unlock for/ })
      .click();
    await expect(page.locator(".modal")).toHaveCount(0);
    await expect(page.locator(".meter__top b")).toHaveText("99");
  });

  test("creates a list, opens it and renames it", async ({ page }) => {
    await signIn(page);
    await page.goto("/app/lists");
    await ready(page);

    await page.getByRole("button", { name: "New list" }).click();
    await page.locator("#nn").fill("Q1 buyers");
    await page.locator(".modal__ft").getByRole("button", { name: "Create" }).click();
    await expect(page.locator("tbody")).toContainText("Q1 buyers");

    await page.locator("tbody tr", { hasText: "Q1 buyers" }).click();
    await expect(page).toHaveURL(/\/app\/lists\/l/);
    await expect(page.getByRole("heading", { level: 1, name: "Q1 buyers" })).toBeVisible();

    await page.getByRole("button", { name: "Rename" }).click();
    await page.locator("#rn").fill("Q2 buyers");
    await page.locator(".modal__ft").getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Q2 buyers" })).toBeVisible();
  });

  test("billing toggles the period and applies a coupon in checkout", async ({ page }) => {
    await signIn(page);
    await page.goto("/app/billing");
    await ready(page);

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

  test("team invites validates emails and adds a teammate", async ({ page }) => {
    await signIn(page);
    await page.goto("/app/team");
    await ready(page);

    await page.getByRole("button", { name: "Invite people" }).click();
    await page.locator("#ie").fill("not-an-email");
    await page.locator(".modal__ft").getByRole("button", { name: "Send invites" }).click();
    await expect(page.locator("#ie")).toHaveAttribute("aria-invalid", "true");

    await page.locator("#ie").fill("ali@company.com");
    await page.locator(".modal__ft").getByRole("button", { name: "Send invites" }).click();
    await expect(page.locator("tbody").first()).toContainText("ali@company.com");
  });
});
