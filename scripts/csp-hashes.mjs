import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";

const SERVER_DIR = join(process.cwd(), ".next", "server");
// Run with --check after the final build: fails if a shipped page has an unapproved script.
const CHECK = process.argv.includes("--check");
const OUT_FILE = join(process.cwd(), "src", "generated", "csp-hashes.json");

function walk(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.name.endsWith(".html")) out.push(full);
  }
  return out;
}

/**
 * Where prerendered pages live. A plain build writes .next/server/app; a build with a deployment
 * adapter (Vercel) writes .next/server/route-cache/APP_PAGE/<hash>/$ instead.
 */
function pageRoots() {
  const cache = join(SERVER_DIR, "route-cache", "APP_PAGE");
  const cached = existsSync(cache) ? readdirSync(cache).map((dir) => join(cache, dir, "$")) : [];
  return [join(SERVER_DIR, "app"), ...cached];
}

function routeFor(root, file) {
  const rel = relative(root, file).split(sep).join("/");
  const route = "/" + rel.replace(/\.html$/, "").replace(/(^|\/)index$/, "");
  return route === "/" ? "/" : route;
}

function inlineHashes(html) {
  const hashes = new Set();
  for (const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
    hashes.add(createHash("sha256").update(match[1], "utf8").digest("base64"));
  }
  return [...hashes].sort();
}

const routes = {};
for (const root of pageRoots()) {
  for (const file of walk(root)) {
    const route = routeFor(root, file);
    const hashes = inlineHashes(readFileSync(file, "utf8"));
    routes[route] = [...new Set([...(routes[route] ?? []), ...hashes])].sort();
  }
}

const total = Object.keys(routes).length;
if (!routes["/"] || !routes["/login"]) {
  console.error(
    `CSP hashes: found ${total} pages in .next/server, without / or /login. ` +
      "Shipping now would block every inline script, so the build stops here.",
  );
  process.exit(1);
}

if (CHECK) {
  const approved = JSON.parse(readFileSync(OUT_FILE, "utf8"));
  const bad = Object.entries(routes).filter(([route, hashes]) => {
    const allowed = new Set([...approved.common, ...(approved.routes[route] ?? [])]);
    return hashes.some((h) => !allowed.has(h));
  });
  if (bad.length) {
    console.error(`CSP hashes: unapproved scripts on ${bad.map(([route]) => route).join(", ")}`);
    process.exit(1);
  }
  console.log(`CSP hashes: all scripts approved on ${total} routes`);
  process.exit(0);
}

const frequency = new Map();
for (const hashes of Object.values(routes)) {
  for (const h of hashes) frequency.set(h, (frequency.get(h) ?? 0) + 1);
}

const emptyScriptHash = createHash("sha256").update("", "utf8").digest("base64");
const common = [
  ...new Set([
    emptyScriptHash,
    ...[...frequency.entries()]
      .filter(([, count]) => count >= Math.max(1, Math.floor(total * 0.8)))
      .map(([hash]) => hash),
  ]),
].sort();

const content = JSON.stringify({ common, routes }, null, 2) + "\n";
if (!existsSync(OUT_FILE) || readFileSync(OUT_FILE, "utf8") !== content) {
  writeFileSync(OUT_FILE, content, "utf8");
}
console.log(
  `CSP hashes: ${total} routes, ${frequency.size} unique inline scripts, ${common.length} common`,
);
