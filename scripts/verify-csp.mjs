import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";

const PORT = Number(process.env.CSP_PORT ?? 3100);
const BASE = `http://localhost:${PORT}`;
const ROUTES = [
  "/",
  "/pricing",
  "/about",
  "/contact",
  "/data-sources",
  "/opt-out",
  "/privacy",
  "/terms",
  "/cookies",
  "/acceptable-use",
  "/refund-policy",
  "/login",
  "/signup",
  "/forgot",
  "/update-password",
  "/app",
  "/app/search",
  "/app/companies",
  "/app/lists",
  "/app/lists/lst-1",
  "/app/enrich",
  "/app/requests",
  "/app/exports",
  "/app/billing",
  "/app/team",
  "/app/integrations",
  "/app/support",
  "/app/settings",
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

const server = spawn(
  process.platform === "win32" ? "node.exe" : "node",
  ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)],
  { stdio: "ignore" },
);

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(BASE);
      if (res.ok) return;
    } catch {
      // server not ready yet
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("next start did not become ready");
}

try {
  await waitForServer();
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const violations = [];
  // Playwright has no CSP event; Chromium reports violations as console errors.
  page.on("console", (message) => {
    if (/Content Security Policy/i.test(message.text())) {
      violations.push(`${message.text()} at ${page.url()}`);
    }
  });
  page.on("pageerror", (error) => {
    violations.push(`page error: ${error.message} at ${page.url()}`);
  });
  for (const route of ROUTES) {
    const response = await page.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
    const csp = response?.headers()["content-security-policy"] ?? "";
    if (!csp.includes("'sha256-") || csp.includes("script-src 'self' 'unsafe-inline'")) {
      violations.push(`missing strict hashing CSP on ${route}`);
    }
  }
  await browser.close();
  if (violations.length) {
    console.error(violations.join("\n"));
    process.exitCode = 1;
  } else {
    console.log(
      `CSP verified on ${ROUTES.length} production routes (no violations, no unsafe-inline)`,
    );
  }
} finally {
  server.kill();
}
