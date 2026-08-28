/**
 * Sri Lankan phone normalization to a canonical E.164-ish `+94XXXXXXXXX`
 * form, so the same number entered as `0771234567`, `771234567`,
 * `+94771234567`, or `0094771234567` all hash to the same blind index.
 */

export function isValidSriLankanPhone(input: string): boolean {
  try {
    normalizePhoneForHash(input);
    return true;
  } catch {
    return false;
  }
}

export function normalizePhoneForHash(input: string): string {
  let digits = input.trim().replace(/[^\d+]/g, "");

  if (digits.startsWith("+94")) {
    digits = digits.slice(3);
  } else if (digits.startsWith("0094")) {
    digits = digits.slice(4);
  } else if (digits.startsWith("94") && digits.length === 11) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 10) {
    digits = digits.slice(1);
  }
  // else: assume it's already a bare 9-digit local subscriber number

  if (!/^\d{9}$/.test(digits)) {
    throw new Error(`Invalid Sri Lankan phone number: "${input}"`);
  }

  return `+94${digits}`;
}
