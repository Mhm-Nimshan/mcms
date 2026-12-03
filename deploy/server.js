"use strict";
/**
 * Production entry point — the "Application startup file" for DirectAdmin /
 * CloudLinux Node.js Selector (Passenger).
 *
 * One Node process serves the whole site on a single domain:
 *   <API_PREFIX>/**   -> NestJS API   (api/dist)
 *   everything else   -> Next.js UI   (web/.next)
 *
 * Same origin means no CORS and first-party auth cookies, which the Next.js
 * proxy (apps/web/src/proxy.ts) relies on to see the session.
 *
 * Optional one-shot tasks, driven by environment variables set in the panel:
 *   RUN_MIGRATIONS=true  apply pending Prisma migrations before listening
 *   RUN_SEED=true        run scripts/seed-production.js (see its header)
 */
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

process.env.NODE_ENV = process.env.NODE_ENV || "production";
process.chdir(__dirname);

/**
 * Deploys upload code but never node_modules, so a release that adds a
 * dependency needs "Run NPM Install" in the hosting panel before the restart.
 * Say so plainly instead of dying with a bare MODULE_NOT_FOUND.
 */
function assertDependenciesInstalled() {
  const { dependencies = {} } = require("./package.json");
  const missing = Object.keys(dependencies).filter((name) => {
    try {
      require.resolve(`${name}/package.json`);
      return false;
    } catch (err) {
      return err.code === "MODULE_NOT_FOUND";
    }
  });
  if (missing.length > 0) {
    console.error(`[startup] Dependencies are not installed: ${missing.join(", ")}.`);
    console.error('[startup] In the hosting panel open Node.js App > this app > "Run NPM Install", then restart.');
    process.exit(1);
  }
}

/**
 * Generates the Prisma client for THIS machine when it is missing or stale.
 * Done here (absolute paths) rather than in an npm "postinstall", because the
 * hosting panel runs npm from a folder that is not the app root.
 */
function ensurePrismaClient() {
  const schemaPath = path.join(__dirname, "prisma", "schema.prisma");
  const normalise = (text) => text.replace(/\r\n/g, "\n");
  try {
    const clientDir = path.dirname(require.resolve("@prisma/client/package.json"));
    const generated = path.join(clientDir, "..", "..", ".prisma", "client", "schema.prisma");
    if (normalise(fs.readFileSync(generated, "utf8")) === normalise(fs.readFileSync(schemaPath, "utf8"))) return;
  } catch {
    // not generated yet - fall through and generate
  }
  console.log("[startup] generating the Prisma client...");
  const prismaCli = require.resolve("prisma/build/index.js");
  const result = spawnSync(process.execPath, [prismaCli, "generate", "--schema", schemaPath], {
    stdio: "inherit",
    env: process.env,
    timeout: 180000,
  });
  if (result.status !== 0) {
    console.error("[startup] prisma generate failed - refusing to start.");
    process.exit(1);
  }
}

function runMigrations() {
  if (process.env.RUN_MIGRATIONS !== "true") return;
  console.log("[startup] applying database migrations...");
  const prismaCli = require.resolve("prisma/build/index.js");
  const result = spawnSync(
    process.execPath,
    [prismaCli, "migrate", "deploy", "--schema", path.join(__dirname, "prisma", "schema.prisma")],
    { stdio: "inherit", env: process.env, timeout: 120000 },
  );
  if (result.status !== 0) {
    // Fail fast: starting against a half-migrated schema would corrupt data.
    console.error("[startup] prisma migrate deploy failed - refusing to start.");
    process.exit(1);
  }
}

async function runSeed() {
  if (process.env.RUN_SEED !== "true") return;
  try {
    await require("./scripts/seed-production.js").seed();
  } catch (err) {
    // A bad seed config must not take the site down; the message is in the log.
    console.error("[startup] seed failed:", err.message || err);
  }
}

async function main() {
  assertDependenciesInstalled();
  ensurePrismaClient();
  runMigrations();
  await runSeed();

  const express = require("express");
  const next = require("next");
  const { createApp } = require("./api/dist/bootstrap");

  const port = Number(process.env.PORT) || 3000;
  const apiPrefix = "/" + String(process.env.API_PREFIX || "api/v1").replace(/^\/+|\/+$/g, "");

  const nextApp = next({ dev: false, dir: path.join(__dirname, "web"), hostname: "localhost", port });
  await nextApp.prepare();
  const handleNext = nextApp.getRequestHandler();

  const server = express();
  server.disable("x-powered-by");
  // Registered BEFORE Nest initialises, so UI requests never pass through the
  // API's helmet/CSP or body parsers.
  server.use((req, res, nextMiddleware) => {
    const url = req.url;
    const isApi = url === apiPrefix || url.startsWith(apiPrefix + "/") || url.startsWith(apiPrefix + "?");
    return isApi ? nextMiddleware() : handleNext(req, res);
  });

  const api = await createApp(server);
  await api.listen(port);
  console.log(`[startup] MCMS ready: UI + API (${apiPrefix}) on port ${port}`);
}

main().catch((err) => {
  console.error("[startup] fatal:", err);
  process.exit(1);
});
