/**
 * Parses a strictly positive integer route parameter (e.g. "42").
 * Returns null for missing values, non-digits, zero, negatives, decimals, or overflow.
 */
export function parsePositiveIntParam(raw?: string): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}
