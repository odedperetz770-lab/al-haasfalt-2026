// Cryptographically random, unguessable tokens for client portal links and
// admin sessions. 256 bits of entropy, hex-encoded.

export function generateSecureToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
