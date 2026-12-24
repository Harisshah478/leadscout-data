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

/** The shell is in the server HTML; this flag appears once React has mounted. */
async function ready(page: Page) {
  await expect(page.locator("html[data-app-ready]")).toHaveCount(1);
}

test.describe("workspace shell", () => {
  test("renders the sidebar, top bar and credit meter", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));

    await signIn(page);
    await page.goto("/app");
    await ready(page);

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
    await signIn(page);
    await page.goto("/app");
    await ready(page);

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
    await signIn(page);
    await page.goto("/app");
    await ready(page);

    const before = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
    await page.getByRole("button", { name: "Switch colour theme" }).click();
    const after = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
    expect(after).not.toBe(before);
    expect(await page.evaluate(() => localStorage.getItem("ls2-theme"))).toBe(after);
  });

  test("sends signed-out visitors to the login route", async ({ page }) => {
    await page.goto("/app");
    await expect(page).toHaveURL(/\/login$/);
  });
});
