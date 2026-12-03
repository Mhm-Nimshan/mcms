#!/usr/bin/env node
/**
 * Prints fresh random secrets for the production environment.
 *
 *   node scripts/generate-secrets.mjs
 *
 * Output goes to the terminal ONLY - it is never written to disk. Paste each
 * KEY=value pair into the host's "Node.js App > Environment variables" screen.
 *
 * Generate once. Re-running produces different values, and:
 *   - changing the JWT secrets or COOKIE_SECRET signs every user out (harmless);
 *   - changing ENCRYPTION_KEYS_JSON / BLIND_INDEX_SECRET makes already-stored
 *     NIC numbers, phone numbers, incomes and medical notes UNREADABLE and
 *     breaks duplicate-detection. Back these two up somewhere safe (a password
 *     manager) the moment you create them.
 */
import { randomBytes } from "node:crypto";

const hex = () => randomBytes(32).toString("hex");
const base64 = () => randomBytes(32).toString("base64");

const lines = [
  "# --- Auth ---",
  `COOKIE_SECRET=${hex()}`,
  `JWT_ACCESS_SECRET=${hex()}`,
  `JWT_REFRESH_SECRET=${hex()}`,
  "",
  "# --- Field-level encryption: BACK THESE UP, losing them = losing the data ---",
  `ENCRYPTION_KEYS_JSON={"1":"${base64()}"}`,
  "ENCRYPTION_ACTIVE_KEY_VERSION=1",
  `BLIND_INDEX_SECRET=${hex()}`,
];

console.log(lines.join("\n"));
