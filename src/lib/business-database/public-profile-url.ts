/** Prefer a real homepage; keep Facebook/Instagram only when that is what the source listed. */

export function preferredPublicUrl(raw?: string | null): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (!/^https?:\/\//i.test(trimmed)) return "";
  try {
    new URL(trimmed);
    return trimmed.slice(0, 400);
  } catch {
    return "";
  }
}

export function isSocialProfileUrl(raw?: string | null): boolean {
  if (!raw) return false;
  try {
    const host = new URL(raw).hostname.replace(/^www\./, "").toLowerCase();
    return host.includes("facebook.com") || host.includes("instagram.com") || host.includes("fb.com");
  } catch {
    return false;
  }
}
