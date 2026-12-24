import { expect, test } from "@playwright/test";

test.describe("auth routes", () => {
  test("rejects a bad email before signing in", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();

    await page.fill("#email", "not-an-email");
    await page.fill("#pw", "hunter2hunter2");
    await page.click('button[type="submit"]');

    await expect(page.getByText("Enter the email you signed up with.")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("logs in with any credentials and lands in the workspace", async ({ page }) => {
    await page.goto("/login");
    await page.fill("#email", "jane.doe@acme.com");
    await page.fill("#pw", "hunter2hunter2");
    await page.click('button[type="submit"]');

    await page.waitForURL((u) => u.pathname === "/app");
    await expect(page.locator("html[data-app-ready]")).toHaveCount(1);
    await expect(page.locator(".side__brand")).toContainText("LeadScout");
    // display name is derived from the email local part
    await page.getByRole("button", { name: "Account menu" }).click();
    await expect(page.locator(".menu")).toContainText("jane.doe@acme.com");
    await expect(page.locator('button[aria-label="Account menu"] .avatar')).toContainText("JD");
  });

  test("SSO buttons fall back to the demo workspace", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Continue with Google" }).click();
    await expect(page.getByText("Google sign-in needs the backend.")).toBeVisible();

    await page.waitForURL((u) => u.pathname === "/app");
    await expect(page.locator(".side__brand")).toContainText("LeadScout");
  });

  test("walks the three-step sign-up wizard", async ({ page }) => {
    await page.goto("/signup");
    await expect(page.getByText("Step 1 of 3 · Your account")).toBeVisible();

    // step 1 validation
    await page.click('button[type="submit"]');
    await expect(page.getByText("Enter your name so your team can recognise you.")).toBeVisible();

    await page.fill("#name", "Jane Doe");
    await page.fill("#email", "jane@acme.com");
    await page.fill("#pw", "correct horse battery staple");
    await page.check("#agree");
    await page.click('button[type="submit"]');

    // step 2 — company guessed from the email domain
    await expect(page.getByRole("heading", { name: "About your company" })).toBeVisible();
    await expect(page.getByText("Step 2 of 3 · Your company")).toBeVisible();
    await expect(page.locator("#co")).toHaveValue("Acme");
    await page.getByRole("button", { name: "Continue" }).click();

    // step 3
    await expect(page.getByRole("heading", { name: "Who do you want to reach?" })).toBeVisible();
    await expect(page.getByText("Step 3 of 3 · Your first search")).toBeVisible();
    await page.fill("#icp", "HR managers");
    await page.getByRole("button", { name: "Open my workspace" }).click();

    await page.waitForURL(
      (u) => u.pathname === "/app/search" && u.searchParams.get("q") === "HR managers",
    );
  });

  test("skip for now opens the workspace on the home route", async ({ page }) => {
    await page.goto("/signup");
    await page.fill("#name", "Sam Seller");
    await page.fill("#email", "sam@acme.com");
    await page.fill("#pw", "correct horse battery staple");
    await page.check("#agree");
    await page.click('button[type="submit"]');
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Skip for now" }).click();

    await page.waitForURL((u) => u.pathname === "/app");
    await expect(page.locator(".side__brand")).toContainText("LeadScout");
  });

  test("reset password confirms without leaking whether the account exists", async ({ page }) => {
    await page.goto("/forgot");
    await page.fill("#email", "jane@acme.com");
    await page.click('button[type="submit"]');

    await expect(page.getByText("a reset link is on its way")).toBeVisible();
    await expect(page.locator(".callout--ok")).toContainText("jane@acme.com");
  });
});
