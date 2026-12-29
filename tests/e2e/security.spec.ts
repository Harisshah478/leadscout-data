import { expect, test } from "@playwright/test";
import {
  appReady,
  createVerifiedUser,
  login,
  logout,
  totp,
  withDb,
  type TestUser,
} from "./helpers";

async function cleanupUser(user: TestUser) {
  await withDb(async (client) => {
    await client.query("delete from public.orgs where owner_id = $1", [user.id]);
    await client.query("delete from auth.users where id = $1", [user.id]);
  });
}

test.describe("account security", () => {
  test("enrolls TOTP, challenges the next login, and can be disabled", async ({ page }) => {
    test.setTimeout(150_000);
    const user = await createVerifiedUser({ prefix: "mfa", company: "MFA Co" });
    try {
      await login(page, user);
      await page.goto("/app/settings?tab=security");
      await appReady(page);

      await page.getByRole("button", { name: "Set up 2FA" }).click();
      const secretEl = page.locator("code.mono").first();
      await expect(secretEl).toBeVisible({ timeout: 15_000 });
      const secret = (await secretEl.textContent())?.trim() ?? "";
      expect(secret.length).toBeGreaterThan(10);
      const enrolledAt = Date.now();

      await page.locator("#mfa-enroll-code").fill(totp(secret, enrolledAt));
      await page.getByRole("button", { name: "Verify & enable" }).click();
      await expect(page.getByRole("button", { name: "Disable" })).toBeVisible({
        timeout: 20_000,
      });

      await logout(page);
      await page.goto("/login");
      await page.fill("#email", user.email);
      await page.fill("#pw", user.password);
      await page.click('button[type="submit"]');
      await expect(
        page.getByRole("heading", { name: "Two-factor verification" }),
      ).toBeVisible({ timeout: 30_000 });

      let loginAt = Date.now();
      if (Math.floor(loginAt / 30_000) === Math.floor(enrolledAt / 30_000)) {
        await page.waitForTimeout(30_000 - (loginAt % 30_000) + 500);
        loginAt = Date.now();
      }
      await page.fill("#mfa-code", totp(secret, loginAt));
      await page.getByRole("button", { name: "Verify and continue" }).click();
      await page.waitForURL((url) => url.pathname === "/app", { timeout: 45_000 });
      await appReady(page);

      await page.goto("/app/settings?tab=security");
      await appReady(page);
      await page.getByRole("button", { name: "Disable" }).click();
      await expect(page.locator(".modal")).toContainText(
        "Disable two-factor authentication?",
      );
      await page.locator(".modal__ft").getByRole("button", { name: "Disable 2FA" }).click();
      await expect(page.locator(".modal")).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Set up 2FA" })).toBeVisible({
        timeout: 15_000,
      });
    } finally {
      await cleanupUser(user);
    }
  });

  test("deletes the workspace and account from settings", async ({ page }) => {
    test.setTimeout(120_000);
    const user = await createVerifiedUser({
      prefix: "delete",
      company: `Delete Co ${Date.now()}`,
    });
    try {
      await login(page, user);
      await page.goto("/app/settings?tab=workspace");
      await appReady(page);

      await page.getByRole("button", { name: "Delete workspace" }).click();
      await expect(page.locator(".modal")).toContainText(`Delete ${user.company}?`);
      const confirm = page.locator(".modal__ft").getByRole("button", {
        name: "Delete workspace",
      });
      await page.locator("#delete-confirm").fill("delete");
      await confirm.click();
      await expect(page.locator(".modal")).toBeVisible();
      await page.locator("#delete-confirm").fill("DELETE");
      await page.evaluate(() => {
        const button = Array.from(
          document.querySelectorAll<HTMLButtonElement>(".modal__ft button"),
        ).find((item) => item.textContent?.trim() === "Delete workspace");
        setTimeout(() => button?.click(), 50);
      });
      await page.waitForURL((url) => url.pathname === "/", { timeout: 30_000 });

      await expect
        .poll(
          async () =>
            withDb(async (client) => {
              const result = await client.query<{ count: number }>(
                "select count(*)::int as count from auth.users where id = $1",
                [user.id],
              );
              return result.rows[0]?.count;
            }),
          { timeout: 20_000, intervals: [500, 1000, 2000] },
        )
        .toBe(0);
      await expect
        .poll(
          async () =>
            withDb(async (client) => {
              const result = await client.query<{ count: number }>(
                "select count(*)::int as count from public.orgs where owner_id = $1",
                [user.id],
              );
              return result.rows[0]?.count;
            }),
          { timeout: 20_000, intervals: [500, 1000, 2000] },
        )
        .toBe(0);
    } finally {
      await cleanupUser(user).catch(() => {});
    }
  });

  test("blocks a locked account from the workspace and shows the locked message", async ({
    page,
  }) => {
    const user = await createVerifiedUser({ prefix: "locked" });
    try {
      await login(page, user);
      await withDb(async (client) => {
        await client.query("update public.profiles set status = 'Locked' where id = $1", [
          user.id,
        ]);
      });

      await page.goto("/app");
      await page.waitForURL(
        (url) => url.pathname === "/login" && url.searchParams.get("error") === "locked",
        { timeout: 30_000 },
      );
      await expect(
        page.getByText("This account has been locked. Contact support to restore access."),
      ).toBeVisible();

      await page.fill("#email", user.email);
      await page.fill("#pw", user.password);
      await page.click('button[type="submit"]');
      await expect(
        page.locator(".auth__box [role='alert']").getByText(
          "This account has been locked. Contact support to restore access.",
        ),
      ).toBeVisible({ timeout: 30_000 });
      await expect(page).toHaveURL(/\/login/);
    } finally {
      await cleanupUser(user);
    }
  });
});

