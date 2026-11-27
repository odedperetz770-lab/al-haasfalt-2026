// Link-signing key. Signed links and codes (quick-approve, account codes,
// lt-approve/lt-download tokens) use LINK_SIGNING_KEY when it is set, and fall
// back to ADMIN_SECRET until it is. Setting LINK_SIGNING_KEY invalidates links
// signed with the old key, so it is rolled out as a Worker secret on purpose.
export function linkSigningKey(env: { LINK_SIGNING_KEY?: string; ADMIN_SECRET?: string }): string {
  return env.LINK_SIGNING_KEY || env.ADMIN_SECRET || "";
}
