// Constant-time string comparison. Compares over the longer length and folds
// the length difference into the result so timing does not reveal where (or
// whether) two secrets diverge.
export function constantTimeEqual(a: string | null | undefined, b: string | null | undefined): boolean {
  const x = String(a ?? "");
  const y = String(b ?? "");
  const len = Math.max(x.length, y.length);
  let diff = x.length ^ y.length;
  for (let i = 0; i < len; i++) {
    diff |= (x.charCodeAt(i) || 0) ^ (y.charCodeAt(i) || 0);
  }
  return diff === 0;
}

/** Constant-time compare of a non-empty expected secret against a submitted value. Empty expected never matches. */
export function secretMatches(expected: string | null | undefined, submitted: string | null | undefined): boolean {
  if (!expected) return false;
  return constantTimeEqual(expected, submitted);
}
