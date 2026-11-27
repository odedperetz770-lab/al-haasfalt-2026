import { constantTimeEqual } from "./constant-time";

/**
 * Case-sensitive. Accepts only the Cloudflare ADMIN_SECRET. There is no hardcoded fallback:
 * when ADMIN_SECRET is missing or empty nothing matches here (the D1 admin password still works).
 */
export function isAcceptedAdminLoginSecret(
  submitted: string,
  adminSecret: string | undefined,
): boolean {
  if (!submitted || !adminSecret) return false;
  return constantTimeEqual(submitted, adminSecret);
}
