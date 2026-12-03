export function formatScore(value: number | null, digits = 2): string {
  return value === null ? '—' : value.toFixed(digits);
}

/** Matches backend/gradebook precision ("81.25%"), or an em dash when unavailable. */
export function formatPercent(value: number | null): string {
  return value === null ? '—' : `${value.toFixed(2)}%`;
}