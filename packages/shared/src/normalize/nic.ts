/**
 * Sri Lankan NIC normalization for cross-format duplicate matching.
 *
 * Old format: 9 digits + a trailing V/X letter — YY(2) DDD(3) SSSS(4) + letter.
 *   The letter denotes citizenship/registration category, not a checksum.
 * New format: 12 digits — CCYY(4) DDD(3) SSSS(4) + check-digit(1).
 *
 * The two formats encode the same YY+DDD+SSSS core (birth year, day-of-year
 * with a +500 offset baked in for females, and serial). The trailing
 * character differs in *meaning* between formats (citizenship letter vs a
 * government checksum digit) and is not needed to tell whether two NICs
 * belong to the same person, so canonicalization here drops it and instead
 * produces an 11-digit `century+YY+DDD+SSSS` string that is identical for
 * the old- and new-format NIC of the same person. This is a matching key
 * for blind-index/duplicate detection, NOT an official checksum validator.
 *
 * Century assumption: old-format NICs were only issued to people who could
 * have been old enough to register before the new format's ~2016 rollout,
 * so every real old-format holder was born in the 1900s. We default the
 * century to "19". This is a documented simplification, not a general
 * solution for arbitrary historical years.
 */

const OLD_NIC_RE = /^(\d{9})([vVxX])$/;
const NEW_NIC_RE = /^\d{12}$/;

export type NicFormat = "OLD" | "NEW";

export interface ParsedNic {
  raw: string;
  format: NicFormat;
  /** 11-digit century+YY+DDD+SSSS canonical matching key. */
  canonical: string;
}

/** Strips whitespace/hyphens and uppercases the trailing letter, if any. */
export function cleanNicInput(input: string): string {
  return input.trim().replace(/[\s-]/g, "").toUpperCase();
}

export function isValidNic(input: string): boolean {
  const cleaned = cleanNicInput(input);
  return OLD_NIC_RE.test(cleaned) || NEW_NIC_RE.test(cleaned);
}

/**
 * Parses either NIC format and returns the canonical 11-digit matching key.
 * Throws if the input matches neither format.
 */
export function parseNic(input: string, defaultCentury = "19"): ParsedNic {
  const cleaned = cleanNicInput(input);

  const oldMatch = OLD_NIC_RE.exec(cleaned);
  if (oldMatch) {
    const digits = oldMatch[1]; // YY DDD SSSS (9 digits)
    return {
      raw: cleaned,
      format: "OLD",
      canonical: `${defaultCentury}${digits}`,
    };
  }

  if (NEW_NIC_RE.test(cleaned)) {
    // CCYY DDD SSSS (11) + check digit (1) -> drop the check digit
    return {
      raw: cleaned,
      format: "NEW",
      canonical: cleaned.slice(0, 11),
    };
  }

  throw new Error(`Invalid NIC format: "${input}"`);
}

/** Convenience wrapper for blind-index hashing: throws on invalid input. */
export function normalizeNicForHash(input: string, defaultCentury = "19"): string {
  return parseNic(input, defaultCentury).canonical;
}
