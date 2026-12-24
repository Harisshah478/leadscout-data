import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";

const APP_DIR = join(process.cwd(), ".next", "server", "app");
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

function routeFor(file) {
  const rel = relative(APP_DIR, file).split(sep).join("/");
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
const frequency = new Map();

for (const file of walk(APP_DIR)) {
  const hashes = inlineHashes(readFileSync(file, "utf8"));
  routes[routeFor(file)] = hashes;
  for (const h of hashes) frequency.set(h, (frequency.get(h) ?? 0) + 1);
}

const total = Object.keys(routes).length;
const emptyScriptHash = createHash("sha256").update("", "utf8").digest("base64");
const common = [
  emptyScriptHash,
  ...[...frequency.entries()]
    .filter(([, count]) => count >= Math.max(1, Math.floor(total * 0.8)))
    .map(([hash]) => hash),
].sort();

const content = JSON.stringify({ common, routes }, null, 2) + "\n";
if (!existsSync(OUT_FILE) || readFileSync(OUT_FILE, "utf8") !== content) {
  writeFileSync(OUT_FILE, content, "utf8");
}
console.log(
  `CSP hashes: ${total} routes, ${frequency.size} unique inline scripts, ${common.length} common`,
);
