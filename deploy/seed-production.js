"use strict";
/**
 * Production bootstrap — NOT the demo seed (prisma/seed.ts creates accounts with
 * a publicly documented password and must never run against a live database).
 *
 * Creates, idempotently:
 *   - the first mosque (only if the database has none)
 *   - its default chart of accounts + collection types
 *   - optional GN divisions
 *   - the first admin user
 *
 * Configuration (environment variables):
 *   SEED_ADMIN_EMAIL            required
 *   SEED_ADMIN_PASSWORD         required, >= 12 characters
 *   SEED_MOSQUE_NAME            required when no mosque exists yet
 *   SEED_ADMIN_NAME             default "System Administrator"
 *   SEED_ADMIN_ROLE             MOSQUE_ADMIN (default) | SUPER_ADMIN
 *   SEED_MOSQUE_ADDRESS         optional
 *   SEED_GN_DIVISIONS           optional: "Name|DS Division|District;Name|DS Division|District"
 *   SEED_RESET_ADMIN_PASSWORD   "true" to overwrite the password of an EXISTING admin
 *
 * Run it with `npm run seed`, or set RUN_SEED=true for one start (server.js).
 * Remove the SEED_* variables afterwards — they hold a password.
 */
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const KNOWN_DEMO_PASSWORD = "Password123!";
const ALLOWED_ROLES = ["MOSQUE_ADMIN", "SUPER_ADMIN"];

const ACCOUNTS = [
  { name: "Cash in Hand", code: "CASH", type: "ASSET", isInternal: true },
  { name: "Bank Account", code: "BANK", type: "ASSET", isInternal: true },
  { name: "Donation Income", code: "INCOME_DONATIONS", type: "INCOME" },
  { name: "Zakat Income", code: "INCOME_ZAKAT", type: "INCOME" },
  { name: "General Expenses", code: "EXPENSE_GENERAL", type: "EXPENSE" },
  { name: "Welfare Payouts", code: "EXPENSE_WELFARE", type: "EXPENSE" },
];

const COLLECTION_TYPES = [
  { name: "Monthly Subscription", code: "MONTHLY_SUBSCRIPTION", incomeAccountCode: "INCOME_DONATIONS" },
  { name: "Palli Vari", code: "PALLI_VARI", incomeAccountCode: "INCOME_DONATIONS" },
  { name: "Zakat", code: "ZAKAT", incomeAccountCode: "INCOME_ZAKAT" },
  { name: "Sadaqah", code: "SADAQAH", incomeAccountCode: "INCOME_DONATIONS" },
  { name: "Fitrah", code: "FITRAH", incomeAccountCode: "INCOME_DONATIONS" },
  { name: "Waqf", code: "WAQF", incomeAccountCode: "INCOME_DONATIONS" },
  { name: "Building Fund", code: "BUILDING_FUND", incomeAccountCode: "INCOME_DONATIONS" },
];

function readConfig(env) {
  const email = (env.SEED_ADMIN_EMAIL || "").trim().toLowerCase();
  const password = env.SEED_ADMIN_PASSWORD || "";
  const role = env.SEED_ADMIN_ROLE || "MOSQUE_ADMIN";

  const problems = [];
  if (!email || !email.includes("@")) problems.push("SEED_ADMIN_EMAIL must be a valid email address");
  if (password.length < 12) problems.push("SEED_ADMIN_PASSWORD must be at least 12 characters");
  if (password === KNOWN_DEMO_PASSWORD) problems.push("SEED_ADMIN_PASSWORD must not be the demo password");
  if (!ALLOWED_ROLES.includes(role)) problems.push(`SEED_ADMIN_ROLE must be one of ${ALLOWED_ROLES.join(", ")}`);
  if (problems.length) throw new Error("Invalid seed configuration:\n  - " + problems.join("\n  - "));

  const gnDivisions = (env.SEED_GN_DIVISIONS || "")
    .split(";")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [name, dsDivision, district] = entry.split("|").map((part) => (part || "").trim());
      if (!name || !dsDivision || !district) {
        throw new Error(`SEED_GN_DIVISIONS entry "${entry}" must look like "Name|DS Division|District"`);
      }
      return { name, dsDivision, district };
    });

  return {
    email,
    password,
    role,
    fullName: (env.SEED_ADMIN_NAME || "System Administrator").trim(),
    mosqueName: (env.SEED_MOSQUE_NAME || "").trim(),
    mosqueAddress: (env.SEED_MOSQUE_ADDRESS || "").trim() || null,
    resetPassword: env.SEED_RESET_ADMIN_PASSWORD === "true",
    gnDivisions,
  };
}

async function seed(env = process.env) {
  const cfg = readConfig(env);
  const prisma = new PrismaClient();
  try {
    let mosque = await prisma.mosque.findFirst({ orderBy: { createdAt: "asc" } });
    if (!mosque) {
      if (!cfg.mosqueName) throw new Error("SEED_MOSQUE_NAME is required because the database has no mosque yet");
      mosque = await prisma.mosque.create({ data: { name: cfg.mosqueName, address: cfg.mosqueAddress } });
      console.log(`[seed] created mosque "${mosque.name}"`);
    } else {
      console.log(`[seed] using existing mosque "${mosque.name}"`);
    }

    const accountIdByCode = new Map();
    for (const account of ACCOUNTS) {
      const row = await prisma.account.upsert({
        where: { mosqueId_code: { mosqueId: mosque.id, code: account.code } },
        update: {},
        create: { ...account, mosqueId: mosque.id },
      });
      accountIdByCode.set(account.code, row.id);
    }

    for (const type of COLLECTION_TYPES) {
      const defaultIncomeAccountId = accountIdByCode.get(type.incomeAccountCode);
      await prisma.collectionType.upsert({
        where: { mosqueId_code: { mosqueId: mosque.id, code: type.code } },
        update: {},
        create: { name: type.name, code: type.code, mosqueId: mosque.id, defaultIncomeAccountId },
      });
    }

    for (const gn of cfg.gnDivisions) {
      await prisma.gnDivision.upsert({
        where: { mosqueId_name: { mosqueId: mosque.id, name: gn.name } },
        update: {},
        create: { ...gn, mosqueId: mosque.id },
      });
    }

    const existing = await prisma.user.findUnique({ where: { email: cfg.email } });
    if (!existing) {
      await prisma.user.create({
        data: {
          email: cfg.email,
          fullName: cfg.fullName,
          role: cfg.role,
          passwordHash: await bcrypt.hash(cfg.password, 12),
          mosqueId: cfg.role === "SUPER_ADMIN" ? null : mosque.id,
          isActive: true,
        },
      });
      console.log(`[seed] created ${cfg.role} ${cfg.email}`);
    } else if (cfg.resetPassword) {
      await prisma.user.update({
        where: { id: existing.id },
        // Clearing the refresh-token hash also signs the user out everywhere.
        data: { passwordHash: await bcrypt.hash(cfg.password, 12), refreshTokenHash: null, isActive: true },
      });
      console.log(`[seed] reset password for ${cfg.email}`);
    } else {
      console.log(`[seed] ${cfg.email} already exists - password left unchanged (set SEED_RESET_ADMIN_PASSWORD=true to reset)`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

module.exports = { seed, readConfig };

if (require.main === module) {
  seed().catch((err) => {
    console.error("[seed] failed:", err.message || err);
    process.exit(1);
  });
}
