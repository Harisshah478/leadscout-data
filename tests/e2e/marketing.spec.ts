import { expect, type Page, test } from "@playwright/test";

const ROUTES: [path: string, heading: RegExp][] = [
  ["/", /Reach the decision makers/i],
  ["/about", /.+/],
  ["/contact", /.+/],
  ["/data-sources", /.+/],
  ["/opt-out", /Remove or correct your information/],
  ["/pricing", /Pay for contacts/],
  ["/privacy", /.+/],
  ["/refund-policy", /.+/],
  ["/terms", /.+/],
  ["/acceptable-use", /.+/],
  ["/cookies", /.+/],
];

async function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test.describe("marketing site", () => {
  test("every public route renders inside the site chrome", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = await collectErrors(page);
    for (const [path, heading] of ROUTES) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(200);

      await expect(page.locator("h1").first(), path).toHaveText(heading);
      await expect(page.locator(".snav"), path).toBeVisible();
      await expect(page.locator(".snav .brand"), path).toContainText("LeadScout");
      await expect(page.locator(".foot"), path).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test("header links point at the home sections from other pages", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".snav__links a", { hasText: "Product" })).toHaveAttribute(
      "href",
      "#product",
    );
    // the announcement bar belongs to the home page alone
    await expect(page.locator(".announce")).toBeVisible();

    await page.goto("/about");
    await expect(page.locator(".snav__links a", { hasText: "Product" })).toHaveAttribute(
      "href",
      "/#product",
    );
    await expect(page.locator(".announce")).toHaveCount(0);

    await page.goto("/pricing");
    const current = page.locator('.snav__links a[aria-current="page"]');
    await expect(current).toHaveText("Pricing");
    // the pricing page carries its own billing FAQ section
    await expect(page.locator(".snav__links a", { hasText: "FAQ" })).toHaveAttribute(
      "href",
      "#faq",
    );
    await expect(
      page.locator("#faq summary", { hasText: "What counts as one credit?" }),
    ).toBeVisible();
  });

  test("billing and currency toggles rewrite the tier prices", async ({ page }) => {
    await page.goto("/pricing");
    const starter = page.locator(".ptiers .ptier").nth(2);

    // yearly by default: 20% off the monthly rate, monthly price shown struck through
    await expect(starter.locator(".price")).toContainText("Rs 3,920");
    await expect(starter.locator(".was")).toContainText("Rs 4,900");

    await page.getByRole("button", { name: "Monthly" }).click();
    await expect(starter.locator(".price")).toContainText("Rs 4,900");
    await expect(starter.locator(".was")).toHaveCount(0);

    await page.getByRole("button", { name: "USD" }).click();
    await expect(starter.locator(".price")).toContainText("$");
    await expect(page.locator(".ptiers .ptier").nth(1)).toContainText("never expires");
  });

  test("the cost calculator recommends the cheapest option for the volume", async ({ page }) => {
    await page.goto("/pricing");
    const vol = page.locator("#vol");
    await vol.focus();
    await vol.press("Home");
    await expect(page.locator("#calc-best")).toHaveText("Pay as you go");
    await expect(page.locator("#calc-cost")).toContainText("Rs 250 / month");

    await vol.press("End");
    await expect(page.locator("#calc-best")).toHaveText("Business (yearly)");
    await expect(page.locator("#calc-save")).toContainText("Saves");
    await expect(page.locator("#calc-per")).toContainText("per contact");
  });

  test("the home page demo search filters the sample data", async ({ page }) => {
    await page.goto("/");
    const box = page.getByRole("searchbox", { name: "Describe who you want to reach" });
    const count = page.locator("#demo-count");
    const rows = page.locator(".demo tbody tr");

    // an empty query shows the whole sample set
    await box.fill("");
    await expect(count).toContainText("720 matching contacts");
    await expect(rows).toHaveCount(6);

    await box.fill("HR managers in Islamabad");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(count).not.toContainText("720 matching contacts");

    await page.locator(".demo__tags button", { hasText: "Sales directors in Manchester" }).click();
    await expect(box).toHaveValue("Sales directors in Manchester");
    await expect(count).toContainText("matching contacts");
    await expect(rows.first()).toContainText("Sales Director");
    await expect(rows.first()).toContainText("Manchester, GB");

    // the call to action carries the active query through to sign-up
    await expect(page.locator(".demo__gate a")).toHaveAttribute("href", /^\/signup\?q=/);
  });

  test("the opt-out form posts and reports the result in place", async ({ page }) => {
    const ok: string[] = [];
    page.on("response", (r) => {
      if (r.url().includes("formspree.io")) ok.push(r.url());
    });
    await page.route("**/rpc/submit_privacy_request", (route) => route.abort());
    await page.route("https://formspree.io/**", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
    );

    await page.goto("/opt-out");
    await page.fill('[name="name"]', "Jane Doe");
    await page.fill('[name="email"]', "jane@acme.com");
    await page.selectOption('[name="request_type"]', "remove");
    await page.check('[name="consent"]');
    await page.click('button[type="submit"]');

    await expect(page.locator(".callout--ok")).toContainText(
      "We will confirm by email once it is done",
    );
    expect(ok).toHaveLength(1);
    await expect(page.locator('[name="name"]')).toHaveValue("");
  });

  test("the opt-out form keeps visitors on the page when the service is down", async ({ page }) => {
    await page.route("**/rpc/submit_privacy_request", (route) => route.abort());
    await page.route("https://formspree.io/**", (route) =>
      route.fulfill({ status: 500, contentType: "application/json", body: "{}" }),
    );

    await page.goto("/opt-out");
    await page.fill('[name="name"]', "Jane Doe");
    await page.fill('[name="email"]', "jane@acme.com");
    await page.selectOption('[name="request_type"]', "remove");
    await page.check('[name="consent"]');
    await page.click('button[type="submit"]');

    await expect(page.locator(".callout--warn")).toContainText(
      "Please email leadscoutdata@gmail.com instead.",
    );
    await expect(page).toHaveURL(/\/opt-out/);
  });

  test("public pages expose canonical, social tags and pricing FAQ schema", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://leadscout-data.vercel.app",
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      /\/assets\/og-image\.png/,
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );

    await page.goto("/pricing");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://leadscout-data.vercel.app/pricing",
    );
    const schema = await page.locator('script[type="application/ld+json"]').textContent();
    expect(schema).toContain('"@type":"FAQPage"');
    expect(schema).toContain("What counts as one credit?");
  });
});
