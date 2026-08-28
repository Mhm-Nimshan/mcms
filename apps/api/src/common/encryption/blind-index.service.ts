import { BadRequestException, Injectable, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHmac } from "node:crypto";
import { normalizeNicForHash, normalizePhoneForHash } from "@mcms/shared";
import { Env } from "../../config/env.schema";

/**
 * Deterministic HMAC-SHA256 blind indexing for encrypted searchable fields
 * (NIC, phone). The same secret + normalized input always produces the same
 * hash, so exact-match duplicate lookups work without decrypting the table —
 * but the hash alone does not reveal the plaintext (unlike a plain unsalted
 * hash, HMAC requires the secret to be forged/brute-forced offline).
 *
 * This secret is intentionally separate from the field-encryption master
 * keys in EncryptionService: it is never used to encrypt/decrypt data, only
 * to compute lookup hashes, so leaking one does not compromise the other.
 */
@Injectable()
export class BlindIndexService implements OnModuleInit {
  private secret!: Buffer;

  constructor(private readonly config: ConfigService<Env, true>) {}

  onModuleInit(): void {
    const secret: string = this.config.get("BLIND_INDEX_SECRET", { infer: true });
    this.secret = Buffer.from(secret, "utf8");
  }

  private hash(normalized: string): string {
    return createHmac("sha256", this.secret).update(normalized, "utf8").digest("hex");
  }

  /**
   * Accepts either NIC format; both forms for the same person hash
   * identically. normalizeNicForHash throws a plain Error on malformed
   * input — recast as a BadRequestException here (the chokepoint every
   * caller goes through) so bad user input 400s instead of crashing as an
   * unhandled 500.
   */
  hashNic(rawNic: string): string {
    try {
      return this.hash(normalizeNicForHash(rawNic));
    } catch {
      throw new BadRequestException(`Invalid NIC format: "${rawNic}"`);
    }
  }

  /** Accepts any of the supported Sri Lankan phone input forms. */
  hashPhone(rawPhone: string): string {
    try {
      return this.hash(normalizePhoneForHash(rawPhone));
    } catch {
      throw new BadRequestException(`Invalid Sri Lankan phone number: "${rawPhone}"`);
    }
  }
}
