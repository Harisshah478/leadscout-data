import { expect, test } from "@playwright/test";

test.describe("app shell", () => {
  test("renders the landing route with the design system applied", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/");

    await expect(page).toHaveTitle(/LeadScout/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    // Design tokens must resolve on :root.
    const brand = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--brand").trim(),
    );
    expect(brand).toBe("#0a6cdf");

    // The pre-paint theme script must have set data-theme before hydration.
    const theme = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
    expect(["light", "dark"]).toContain(theme);

    expect(errors).toEqual([]);
  });

  test("applies the dark theme token set", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
    const bg = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--bg").trim(),
    );
    expect(bg).toBe("#0a0f16");
  });

  test("serves the compiled design system stylesheet", async ({ page }) => {
    await page.goto("/");
    const css = await page.evaluate(() =>
      Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map((l) =>
        l.getAttribute("href"),
      ),
    );
    expect(css.length).toBeGreaterThan(0);

    const rules = await page.evaluate(() => {
      let n = 0;
      for (const sheet of Array.from(document.styleSheets)) {
        try {
          n += sheet.cssRules.length;
        } catch {
          /* cross-origin */
        }
      }
      return n;
    });
    expect(rules).toBeGreaterThan(500);
  });
});
