/**
 * Normalizes a Date to midnight UTC on its Y-M-D, matching how Prisma's
 * `@db.Date` columns (DailyCashClosing.date) actually store/compare dates.
 * Used both for the daily-cash-closing lock lookup and for computing the
 * "on this exact date" totals when closing a day.
 */
export function toDateOnly(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/** Inclusive end-of-day (23:59:59.999 UTC) for the same calendar date as `date`. */
export function endOfDateOnly(date: Date): Date {
  return new Date(toDateOnly(date).getTime() + 24 * 60 * 60 * 1000 - 1);
}
