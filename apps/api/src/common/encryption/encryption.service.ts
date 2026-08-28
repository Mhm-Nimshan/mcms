import { Injectable, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { Env } from "../../config/env.schema";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // GCM standard nonce size
const TAG_LENGTH = 16;
const KEY_LENGTH = 32; // AES-256

/**
 * Application-level field encryption (AES-256-GCM) with key-rotation support.
 *
 * Each ciphertext blob is a base64 string encoding:
 *   [1 byte keyVersion][12 byte IV][16 byte auth tag][ciphertext]
 * so a record encrypted under an older key version stays decryptable after
 * `ENCRYPTION_ACTIVE_KEY_VERSION` is rotated forward — as long as the old
 * version's key remains present in `ENCRYPTION_KEYS_JSON`.
 *
 * A per-field subkey is derived from the versioned master key via HKDF using
 * the field name as context ("domain separation"), so compromising one
 * field's derived key does not expose the master key or other fields' keys.
 */
@Injectable()
export class EncryptionService implements OnModuleInit {
  private masterKeys = new Map<number, Buffer>();
  private activeKeyVersion!: number;

  constructor(private readonly config: ConfigService<Env, true>) {}

  onModuleInit(): void {
    const rawKeys = JSON.parse(this.config.get("ENCRYPTION_KEYS_JSON", { infer: true }));
    for (const [version, base64Key] of Object.entries(rawKeys)) {
      const key = Buffer.from(base64Key as string, "base64");
      if (key.length !== KEY_LENGTH) {
        throw new Error(
          `ENCRYPTION_KEYS_JSON version ${version} must decode to ${KEY_LENGTH} bytes, got ${key.length}`,
        );
      }
      this.masterKeys.set(Number(version), key);
    }

    this.activeKeyVersion = this.config.get("ENCRYPTION_ACTIVE_KEY_VERSION", { infer: true });
    if (!this.masterKeys.has(this.activeKeyVersion)) {
      throw new Error(
        `ENCRYPTION_ACTIVE_KEY_VERSION=${this.activeKeyVersion} has no matching entry in ENCRYPTION_KEYS_JSON`,
      );
    }
  }

  /** Encrypts `plaintext` under the currently-active key version. */
  encrypt(plaintext: string, fieldName: string): string {
    const key = this.deriveFieldKey(this.activeKeyVersion, fieldName);
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, key, iv);
    const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();

    return Buffer.concat([Buffer.from([this.activeKeyVersion]), iv, tag, ciphertext]).toString(
      "base64",
    );
  }

  /** Decrypts a blob produced by {@link encrypt}, using whichever key version it was sealed with. */
  decrypt(blob: string, fieldName: string): string {
    const payload = Buffer.from(blob, "base64");
    const version = payload.readUInt8(0);
    const iv = payload.subarray(1, 1 + IV_LENGTH);
    const tag = payload.subarray(1 + IV_LENGTH, 1 + IV_LENGTH + TAG_LENGTH);
    const ciphertext = payload.subarray(1 + IV_LENGTH + TAG_LENGTH);

    const key = this.deriveFieldKey(version, fieldName);
    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);

    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
  }

  encryptNullable(plaintext: string | null | undefined, fieldName: string): string | null {
    return plaintext == null || plaintext === "" ? null : this.encrypt(plaintext, fieldName);
  }

  decryptNullable(blob: string | null | undefined, fieldName: string): string | null {
    return blob == null ? null : this.decrypt(blob, fieldName);
  }

  private deriveFieldKey(version: number, fieldName: string): Buffer {
    const masterKey = this.masterKeys.get(version);
    if (!masterKey) {
      throw new Error(
        `No encryption key configured for version ${version} (required to decrypt field "${fieldName}"). ` +
          `Old key versions must stay in ENCRYPTION_KEYS_JSON until all data is re-encrypted.`,
      );
    }
    const info = Buffer.from(`mcms:field:${fieldName}`, "utf8");
    return Buffer.from(hkdfSync("sha256", masterKey, Buffer.alloc(0), info, KEY_LENGTH));
  }
}
