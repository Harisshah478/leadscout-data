import { expect, test } from "@playwright/test";
import { appReady, createVerifiedUser, deleteUserByEmail, login, logout } from "./helpers";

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

  test("signs in with a real account and lands in the workspace", async ({ page }) => {
    const user = await createVerifiedUser({ name: "Jane Doe", company: "Acme Corp" });
    await login(page, user);

    await expect(page.locator(".side__brand")).toContainText("LeadScout");
    await expect(page.locator(".ws")).toContainText("Acme Corp");
    await expect(page.locator(".meter__top b")).toHaveText("100");

    await page.getByRole("button", { name: "Account menu" }).click();
    await expect(page.locator(".menu")).toContainText(user.email);
    await expect(page.locator('button[aria-label="Account menu"] .avatar')).toContainText("JD");
  });

  test("rejects a wrong password without revealing details", async ({ page }) => {
    const user = await createVerifiedUser();
    await page.goto("/login");
    await page.fill("#email", user.email);
    await page.fill("#pw", "definitely-not-the-password");
    await page.click('button[type="submit"]');

    await expect(page.locator(".auth__box [role='alert']").first()).toContainText(
      "That email and password don't match.",
      { timeout: 30_000 },
    );
    await expect(page).toHaveURL(/\/login/);
  });

  test("SSO buttons explain that providers are not configured", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Continue with Google" }).click();
    await expect(page.getByText("Google sign-in isn't set up yet")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("walks the sign-up wizard and opens the workspace without email confirmation", async ({
    page,
  }) => {
    const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const email = `jane.${stamp}@acme.com`;
    try {
      const signupRequestPromise = page.waitForRequest(
        (request) =>
          request.url().includes("/auth/v1/signup") && request.method() === "POST",
      );

      await page.goto("/signup");
      await expect(page.getByText("Step 1 of 3 · Your account")).toBeVisible();

      await page.click('button[type="submit"]');
      await expect(
        page.getByText("Enter your name so your team can recognise you.").first(),
      ).toBeVisible();

      await page.fill("#name", "Jane Doe");
      await page.fill("#email", email);
      await page.fill("#pw", "correct horse battery staple");
      await page.check("#agree");
      await page.click('button[type="submit"]');

      await expect(page.getByRole("heading", { name: "About your company" })).toBeVisible();
      await expect(page.getByText("Step 2 of 3 · Your company")).toBeVisible();
      await expect(page.locator("#co")).toHaveValue("Acme");
      await page.getByRole("button", { name: "Continue" }).click();

      await expect(page.getByRole("heading", { name: "Who do you want to reach?" })).toBeVisible();
      await expect(page.getByText("Step 3 of 3 · Your first search")).toBeVisible();
      await page.fill("#icp", "HR managers");
      await page.getByRole("button", { name: "Open my workspace" }).click();

      const signupRequest = await signupRequestPromise;
      const signupUrl = signupRequest.url();
      const signupBody = signupRequest.postDataJSON() as Record<string, unknown>;
      expect(signupBody.email).toBe(email);
      expect(signupBody.data).toMatchObject({
        name: "Jane Doe",
        company: "Acme",
        role: "Founder / CEO",
        plan: "free",
        autoConfirm: true,
      });
      expect(new URL(signupUrl).searchParams.get("redirect_to")).toBeNull();

      await page.waitForURL(
        (url) => url.pathname === "/app/search" && url.searchParams.get("q") === "HR managers",
        { timeout: 60_000 },
      );
      await appReady(page);
      await expect(page.locator(".side__brand")).toContainText("LeadScout");
      await expect(page.locator(".ws")).toContainText("Acme");
      await expect(page.locator(".meter__top b")).toHaveText("100");
    } finally {
      await deleteUserByEmail(email);
    }
  });

  test("skip for now opens the workspace home without email confirmation", async ({ page }) => {
    const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const email = `sam.${stamp}@acme.com`;
    try {
      const signupRequestPromise = page.waitForRequest(
        (request) =>
          request.url().includes("/auth/v1/signup") && request.method() === "POST",
      );

      await page.goto("/signup");
      await page.fill("#name", "Sam Seller");
      await page.fill("#email", email);
      await page.fill("#pw", "correct horse battery staple");
      await page.check("#agree");
      await page.click('button[type="submit"]');
      await page.getByRole("button", { name: "Continue" }).click();
      await page.getByRole("button", { name: "Skip for now" }).click();

      const signupRequest = await signupRequestPromise;
      expect(new URL(signupRequest.url()).searchParams.get("redirect_to")).toBeNull();
      await page.waitForURL((url) => url.pathname === "/app", { timeout: 60_000 });
      await appReady(page);
      await expect(page.locator(".side__brand")).toContainText("LeadScout");
      await expect(page.locator(".ws")).toContainText("Acme");
      await expect(page).not.toHaveURL(/\/login/);
    } finally {
      await deleteUserByEmail(email);
    }
  });

  test("reset password always confirms without leaking whether the account exists", async ({
    page,
  }) => {
    let recoverUrl = "";
    let recoverBody: Record<string, unknown> | null = null;
    await page.route("**/auth/v1/recover**", async (route) => {
      recoverUrl = route.request().url();
      recoverBody = route.request().postDataJSON() as Record<string, unknown>;
      await route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    });

    await page.goto("/forgot");
    await page.fill("#email", "nobody@acme.com");
    await page.click('button[type="submit"]');

    await expect(page.locator(".callout--ok")).toContainText("nobody@acme.com");
    await expect(page.locator(".callout--ok")).toContainText("a reset link is on its way");
    expect((recoverBody as Record<string, unknown> | null)?.email).toBe("nobody@acme.com");
    const redirect = new URL(recoverUrl).searchParams.get("redirect_to") ?? "";
    expect(decodeURIComponent(redirect)).toContain("/auth/callback?next=/update-password");
  });

  test("updates the password for a signed-in account and signs in with it", async ({ page }) => {
    const user = await createVerifiedUser({ password: "OldPassw0rd!" });
    await login(page, user);

    await page.goto("/update-password");
    await expect(page.getByRole("heading", { name: "Set a new password" })).toBeVisible();

    await page.fill("#pw", "short");
    await page.fill("#pw2", "short");
    await page.click('button[type="submit"]');
    await expect(page.getByText("Use at least 10 characters for your password.")).toBeVisible();

    await page.fill("#pw", "BrandNewPassw0rd!");
    await page.fill("#pw2", "BrandNewPassw0rd!");
    await page.click('button[type="submit"]');

    await page.waitForURL((url) => url.pathname === "/app", { timeout: 45_000 });
    await appReady(page);

    await logout(page);
    await page.goto("/login");
    await page.fill("#email", user.email);
    await page.fill("#pw", "BrandNewPassw0rd!");
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => url.pathname === "/app", { timeout: 45_000 });
    await appReady(page);
  });
});

