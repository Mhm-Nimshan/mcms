#!/usr/bin/env node
/**
 * Assembles the self-contained folder that gets uploaded to the host: ./deploy-bundle
 *
 *   deploy-bundle/
 *     server.js                 startup file (API + UI in one process)
 *     package.json              merged runtime deps; `npm install` runs ON THE SERVER
 *     package-lock.json         (with --lock) reproducible installs
 *     prisma/                   schema + migrations (applied at start when RUN_MIGRATIONS=true)
 *     scripts/seed-production.js
 *     api/dist/                 compiled NestJS API (+ @mcms/shared, see below)
 *     web/.next/                Next.js production build
 *     tmp/restart.txt           touched on every deploy -> Passenger restarts the app
 *
 * node_modules is intentionally NOT shipped: native pieces (Prisma's query
 * engine) are platform specific, so the host installs them for itself, and
 * uploading thousands of small files over FTP is slow and fragile.
 *
 * Prerequisite: run the builds first (pnpm build). Usage:
 *   node scripts/assemble-deploy.mjs [--lock]
 */
import { execSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "deploy-bundle");
const withLock = process.argv.includes("--lock");

const p = (...parts) => join(root, ...parts);
const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
const fail = (message) => {
  console.error(`\nassemble-deploy: ${message}\n`);
  process.exit(1);
};

// ---- preflight: everything must already be built --------------------------
const required = [
  [p("apps/api/dist/bootstrap.js"), "API build (pnpm --filter @mcms/api build)"],
  [p("packages/shared/dist/index.js"), "shared build (pnpm --filter @mcms/shared build)"],
  [p("apps/web/.next/BUILD_ID"), "web build (pnpm --filter @mcms/web build)"],
];
for (const [file, what] of required) {
  if (!existsSync(file)) fail(`missing ${relative(root, file)} - run the ${what} first.`);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// ---- files ----------------------------------------------------------------
cpSync(p("deploy/server.js"), join(out, "server.js"));
cpSync(p("deploy/seed-production.js"), join(out, "scripts/seed-production.js"));

cpSync(p("apps/api/dist"), join(out, "api/dist"), { recursive: true });
// Resolved by Node from api/dist/** via api/dist/node_modules. Shipping it as
// plain files (not an npm dependency) keeps it in lock-step with every deploy:
// `npm install` is only re-run by hand, so an npm-installed copy could go stale.
const sharedDest = join(out, "api/dist/node_modules/@mcms/shared");
mkdirSync(sharedDest, { recursive: true });
cpSync(p("packages/shared/package.json"), join(sharedDest, "package.json"));
cpSync(p("packages/shared/dist"), join(sharedDest, "dist"), { recursive: true });

mkdirSync(join(out, "prisma"), { recursive: true });
cpSync(p("apps/api/prisma/schema.prisma"), join(out, "prisma/schema.prisma"));
cpSync(p("apps/api/prisma/migrations"), join(out, "prisma/migrations"), { recursive: true });

const SKIP_IN_NEXT = new Set(["cache", "dev", "diagnostics", "trace", "types", "standalone"]);
cpSync(p("apps/web/.next"), join(out, "web/.next"), {
  recursive: true,
  filter: (src) => {
    const rel = relative(p("apps/web/.next"), src);
    return !(rel && SKIP_IN_NEXT.has(rel.split(sep)[0]));
  },
});
if (existsSync(p("apps/web/public"))) cpSync(p("apps/web/public"), join(out, "web/public"), { recursive: true });
writeFileSync(join(out, "web/package.json"), JSON.stringify({ name: "mcms-web", private: true }, null, 2) + "\n");

// ---- merged package.json --------------------------------------------------
// The host runs `npm install` itself, so it must install EXACTLY the versions this
// build was compiled against - not whatever a "^" range resolves to that day. A
// Next.js 16.3 build served by a newer Next runtime is a different program (it
// even expects files the older build never wrote). So read each dependency's
// installed version from the pnpm install that produced the build, and pin it.
const api = readJson(p("apps/api/package.json"));
const web = readJson(p("apps/web/package.json"));

function installedVersion(workspaceDir, name) {
  try {
    return readJson(join(workspaceDir, "node_modules", name, "package.json")).version;
  } catch {
    return undefined;
  }
}
// Version of a transitive dependency as seen by another package (pnpm keeps a
// package's own deps next to its real location, so resolve from there).
function siblingVersion(workspaceDir, viaPackage, name) {
  try {
    const via = realpathSync(join(workspaceDir, "node_modules", viaPackage));
    const up = viaPackage.startsWith("@") ? join(via, "..", "..") : join(via, "..");
    return readJson(join(up, name, "package.json")).version;
  } catch {
    return undefined;
  }
}

// Where the API and web resolved the same package differently, prefer one.
// zod: web pins 3.24.1 (bundled into its build, so irrelevant at runtime) while
// the API/shared resolve 3.25.x - which is also what @hookform/resolvers' npm
// peer range (^3.25) demands. The server only ever loads the API's copy.
const PREFER_API = new Set(["zod"]);

const wanted = new Map(); // name -> [{ from, version }]
const want = (name, from, version) => {
  if (!wanted.has(name)) wanted.set(name, []);
  wanted.get(name).push({ from, version });
};
for (const name of Object.keys(api.dependencies)) want(name, "api", installedVersion(p("apps/api"), name));
for (const name of Object.keys(web.dependencies)) want(name, "web", installedVersion(p("apps/web"), name));
// Needed at runtime on the server, not just in dev:
want("prisma", "api", installedVersion(p("apps/api"), "prisma")); // CLI: generate on install, migrate on start
want("express", "api", siblingVersion(p("apps/api"), "@nestjs/platform-express", "express")); // server.js hosts Next + Nest

const deps = {};
for (const [name, sources] of wanted) {
  if (name === "@mcms/shared") continue; // shipped as files above
  const missing = sources.filter((s) => !s.version);
  if (missing.length) {
    fail(`cannot find the installed version of "${name}" for ${missing.map((m) => m.from).join(", ")} - run "pnpm install" first.`);
  }
  const versions = [...new Set(sources.map((s) => s.version))];
  if (versions.length === 1) deps[name] = versions[0];
  else if (PREFER_API.has(name)) deps[name] = sources.find((s) => s.from === "api").version;
  else fail(`API and web resolved "${name}" to different versions (${versions.join(" vs ")}); decide in PREFER_API.`);
}

const sorted = Object.fromEntries(Object.entries(deps).sort(([a], [b]) => a.localeCompare(b)));
const serverPackage = {
  name: "mcms",
  version: api.version,
  private: true,
  engines: { node: ">=20.9" },
  scripts: {
    start: "node server.js",
    // No "postinstall": the hosting panel runs npm from a folder that is not the
    // app root, so a relative schema path fails there. server.js generates the
    // Prisma client at start-up with an absolute path instead.
    migrate: "prisma migrate deploy --schema prisma/schema.prisma",
    seed: "node scripts/seed-production.js",
  },
  dependencies: sorted,
};
writeFileSync(join(out, "package.json"), JSON.stringify(serverPackage, null, 2) + "\n");

// ---- restart marker -------------------------------------------------------
mkdirSync(join(out, "tmp"), { recursive: true });
writeFileSync(join(out, "tmp/restart.txt"), `${process.env.GITHUB_SHA ?? "local"} ${new Date().toISOString()}\n`);

// ---- optional lockfile ----------------------------------------------------
if (withLock) {
  execSync("npm install --package-lock-only --ignore-scripts --no-audit --no-fund", { cwd: out, stdio: "inherit" });
}

// ---- sanity checks + report -----------------------------------------------
let files = 0;
let bytes = 0;
const symlinks = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const stat = lstatSync(full);
    if (stat.isSymbolicLink()) symlinks.push(relative(out, full));
    else if (stat.isDirectory()) walk(full);
    else {
      files += 1;
      bytes += stat.size;
    }
  }
})(out);

if (symlinks.length) {
  fail(`symlinks cannot be uploaded over FTP, but the bundle contains:\n  ${symlinks.join("\n  ")}`);
}
console.log(`\nassembled deploy-bundle/ : ${files} files, ${(bytes / 1024 / 1024).toFixed(1)} MB`);
console.log(`runtime dependencies: ${Object.keys(sorted).length}`);
