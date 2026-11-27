// Input size caps for public (unauthenticated) endpoints.
export const MAX_PUBLIC_TEXT_CHARS = 20_000;
export const MAX_CLAUSE_TEXT_CHARS = 5_000;
export const TEXT_TOO_LONG_MESSAGE = "הטקסט ארוך מדי.";

/** Longest string found anywhere in a JSON-ish value (arrays and objects walked, depth-limited). */
export function maxStringLength(value: unknown, depth = 0): number {
  if (typeof value === "string") return value.length;
  if (depth > 6 || value === null || typeof value !== "object") return 0;
  let max = 0;
  for (const v of Array.isArray(value) ? value : Object.values(value as Record<string, unknown>)) {
    max = Math.max(max, maxStringLength(v, depth + 1));
  }
  return max;
}

/** Total characters across all strings in a JSON-ish value. */
export function totalStringLength(value: unknown, depth = 0): number {
  if (typeof value === "string") return value.length;
  if (depth > 6 || value === null || typeof value !== "object") return 0;
  let sum = 0;
  for (const v of Array.isArray(value) ? value : Object.values(value as Record<string, unknown>)) sum += totalStringLength(v, depth + 1);
  return sum;
}

/** True if any single string field exceeds `maxField` or the whole payload exceeds `maxTotal`. */
export function exceedsTextCaps(value: unknown, maxField = MAX_PUBLIC_TEXT_CHARS, maxTotal = MAX_PUBLIC_TEXT_CHARS * 3): boolean {
  return maxStringLength(value) > maxField || totalStringLength(value) > maxTotal;
}

/** Trim and cap a string field. */
export function capText(value: unknown, max: number): string {
  return String(value ?? "").slice(0, max);
}
