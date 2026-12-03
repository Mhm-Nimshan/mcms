#!/usr/bin/env node
/**
 * Boots the assembled deploy bundle (deploy-bundle/) exactly the way the host will -
 * `node server.js` with migrations + the production seed enabled - against a
 * MySQL database, then drives the UI and the API through the single port.
 *
 * Prerequisites:
 *   1. pnpm build, then: node scripts/assemble-deploy.mjs
 *   2. (cd deploy-bundle && npm install)       <- what the host does on first deploy
 *   3. DATABASE_URL pointing at an EMPTY MySQL database you can write to
 *
 *   DATABASE_URL=mysql://root:pw@127.0.0.1:3306/mcms_smoke node scripts/smoke-test-bundle.mjs
 *
 * Catches the failures that only appear in the deployed shape: a missing
 * runtime dependency, an unresolvable @mcms/shared, a bad migration, the Next
 * proxy not seeing the API's cookies, static assets not being served.
 */
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const bundle = join(root, "deploy-bundle");
const port = Number(process.env.SMOKE_PORT || 4310);
const base = `http://127.0.0.1:${port}`;

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required (an empty MySQL database).");
  process.exit(2);
}
if (!existsSync(join(bundle, "node_modules"))) {
  console.error("Run `npm install` inside deploy-bundle/ first - the bundle ships without node_modules.");
  process.exit(2);
}

const hex = () => randomBytes(32).toString("hex");
const adminEmail = "smoke-admin@example.test";
const adminPassword = randomBytes(12).toString("hex");

const env = {
  ...process.env,
  NODE_ENV: "production",
  PORT: String(port),
  WEB_ORIGIN: base,
  COOKIE_SECRET: hex(),
  JWT_ACCESS_SECRET: hex(),
  JWT_REFRESH_SECRET: hex(),
  ENCRYPTION_KEYS_JSON: JSON.stringify({ 1: randomBytes(32).toString("base64") }),
  ENCRYPTION_ACTIVE_KEY_VERSION: "1",
  BLIND_INDEX_SECRET: hex(),
  UPLOAD_DIR: mkdtempSync(join(tmpdir(), "mcms-smoke-uploads-")),
  RUN_MIGRATIONS: "true",
  RUN_SEED: "true",
  SEED_ADMIN_EMAIL: adminEmail,
  SEED_ADMIN_PASSWORD: adminPassword,
  SEED_MOSQUE_NAME: "Smoke Test Mosque",
  SEED_GN_DIVISIONS: "Test GN|Test DS|Test District",
};

let log = "";
const child = spawn(process.execPath, ["server.js"], { cwd: bundle, env, stdio: ["ignore", "pipe", "pipe"] });
child.stdout.on("data", (d) => (log += d));
child.stderr.on("data", (d) => (log += d));
let exited = false;
child.on("exit", (code) => {
  exited = true;
  log += `\n[smoke] server exited with code ${code}\n`;
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `  -> ${detail}`}`);
}

async function waitForHealth() {
  const deadline = Date.now() + 240_000;
  while (Date.now() < deadline) {
    if (exited) return false;
    try {
      const res = await fetch(`${base}/api/v1/health`);
      if (res.ok) return true;
    } catch {
      /* not listening yet */
    }
    await sleep(1500);
  }
  return false;
}

async function run() {
  if (!(await waitForHealth())) {
    console.error("\nServer never became healthy. Output:\n" + log);
    return false;
  }

  const health = await fetch(`${base}/api/v1/health`);
  check("GET /api/v1/health -> 200 {status: ok}", health.status === 200 && (await health.json()).status === "ok");

  const login = await fetch(`${base}/login`);
  const loginHtml = await login.text();
  check("GET /login (Next UI) -> 200 HTML", login.status === 200 && /text\/html/.test(login.headers.get("content-type") || ""));

  const asset = loginHtml.match(/\/_next\/static\/[^"')\s]+\.(?:js|css)/)?.[0];
  const assetRes = asset ? await fetch(`${base}${asset}`) : null;
  check("Next static asset is served", assetRes?.status === 200, asset ?? "no /_next/static asset found in HTML");

  const anon = await fetch(`${base}/dashboard`, { redirect: "manual" });
  check(
    "Unauthenticated /dashboard redirects to /login (Next proxy)",
    [302, 303, 307, 308].includes(anon.status) && (anon.headers.get("location") || "").includes("/login"),
    `status ${anon.status}`,
  );

  const bad = await fetch(`${base}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: adminEmail, password: "definitely-wrong-password" }),
  });
  check("Wrong password -> 401", bad.status === 401, `status ${bad.status}`);

  const good = await fetch(`${base}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: adminEmail, password: adminPassword }),
  });
  const cookies = good.headers.getSetCookie().map((c) => c.split(";")[0]);
  const accessCookie = cookies.find((c) => c.startsWith("access_token="));
  check("Seeded admin can log in (cookies set)", good.status === 200 && Boolean(accessCookie), `status ${good.status}`);
  if (!accessCookie) return false;

  const me = await fetch(`${base}/api/v1/auth/me`, { headers: { Cookie: accessCookie } });
  const meBody = me.ok ? await me.json() : null;
  check("GET /api/v1/auth/me returns the admin", me.status === 200 && meBody?.user?.email === adminEmail, `status ${me.status}`);

  const dash = await fetch(`${base}/dashboard`, { headers: { Cookie: accessCookie }, redirect: "manual" });
  check("Authenticated /dashboard -> 200", dash.status === 200, `status ${dash.status}`);

  const gn = await fetch(`${base}/api/v1/gn-divisions`, { headers: { Cookie: accessCookie } });
  const gnBody = gn.ok ? JSON.stringify(await gn.json()) : "";
  check("Seeded GN division is readable via the API (DB round-trip)", gn.status === 200 && gnBody.includes("Test GN"), `status ${gn.status}`);

  return results.every((r) => r.ok);
}

let ok = false;
try {
  ok = await run();
} catch (err) {
  console.error("smoke test crashed:", err);
} finally {
  child.kill();
}

if (!ok) console.error("\n--- server output ---\n" + log);
console.log(ok ? "\nSmoke test passed." : "\nSmoke test FAILED.");
process.exit(ok ? 0 : 1);
