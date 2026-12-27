import { expect, test } from "@playwright/test";
import { appReady, createVerifiedUser, login, loginAsNewUser, logout } from "./helpers";

test.describe("workspace shell", () => {
  test("renders the sidebar, top bar and credit meter", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));

    await loginAsNewUser(page, { name: "Demo User", company: "Your Company" });

    await expect(page.locator(".side__brand")).toContainText("LeadScout");
    await expect(page.locator(".side__brand small")).toHaveCount(0);

    // grouped nav with the active item marked
    await expect(page.locator(".nav__group").first()).toHaveText("Prospect");
    const home = page.locator('.nav a[href="/app"]');
    await expect(home).toHaveAttribute("aria-current", "page");
    await expect(page.locator('.nav a[href="/app/search"]')).toBeVisible();

    // workspace switcher + credit meter
    await expect(page.locator(".ws")).toContainText("Your Company");
    await expect(page.locator(".ws")).toContainText("Free plan");
    await expect(page.locator(".meter__top b")).toHaveText("100");

    // phone bottom nav
    await expect(page.locator(".bottom-nav a")).toHaveCount(4);

    // breadcrumb shows the workspace then the page
    await expect(page.locator(".crumbs b")).toHaveText("Home");

    expect(errors).toEqual([]);
  });

  test("opens the command palette with Ctrl+K", async ({ page }) => {
    await loginAsNewUser(page);

    await page.keyboard.press("Control+k");
    const dialog = page.locator(".cmdk");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator("input")).toBeFocused();

    await page.keyboard.type("Find people");
    await expect(dialog.locator('.cmdk__item[aria-selected="true"]')).toContainText("Find people");

    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/app\/search$/);
  });

  test("toggles the colour theme from the top bar", async ({ page }) => {
    await loginAsNewUser(page);

    const before = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
    await page.getByRole("button", { name: "Switch colour theme" }).click();
    const after = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
    expect(after).not.toBe(before);
    expect(await page.evaluate(() => localStorage.getItem("ls2-theme"))).toBe(after);
  });

  test("logs out and protects workspace routes again", async ({ page }) => {
    const user = await createVerifiedUser();
    await login(page, user);
    await logout(page);

    await page.goto("/app/search");
    await expect(page).toHaveURL(/\/login/);
  });

  test("sends signed-out visitors to the login route", async ({ page }) => {
    await page.goto("/app");
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/update-password");
    await expect(page).toHaveURL(/\/login/);
  });

  test("keeps signed-in members out of the admin console", async ({ page }) => {
    await loginAsNewUser(page);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/app$/);
    await appReady(page);
  });
});
