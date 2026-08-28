import { z } from "zod";

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  API_PREFIX: z.string().default("api/v1"),
  WEB_ORIGIN: z.string().url(),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  COOKIE_SECRET: z.string().min(16, "COOKIE_SECRET must be at least 16 characters"),

  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_SECRET: z.string().min(16),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),

  // JSON map of keyVersion -> base64-encoded 32-byte AES key, e.g. {"1":"<base64>"}
  ENCRYPTION_KEYS_JSON: z.string().min(1),
  ENCRYPTION_ACTIVE_KEY_VERSION: z.coerce.number().int().positive(),
  BLIND_INDEX_SECRET: z.string().min(16),

  UPLOAD_DIR: z.string().default("./uploads"),
  MAX_UPLOAD_MB: z.coerce.number().positive().default(10),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return parsed.data;
}
