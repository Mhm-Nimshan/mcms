/**
 * Normalizes a person's name for the (name + dob) composite duplicate check.
 * `name`/`dob` are not encrypted fields, so this is a plain indexed column,
 * used only as a secondary/fuzzy signal alongside the NIC/phone blind index.
 */
export function normalizeNameForMatch(fullName: string): string {
  return fullName
    .trim()
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .replace(/\s+/g, " ");
}
