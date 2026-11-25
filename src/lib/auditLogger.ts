/**
 * User Consent & Compliance Audit Trail
 * Implements immutable transaction logging for Section 20 compliance.
 */

export interface ConsentAuditRecord {
  id: string;
  requestId: string;
  customerId?: string | null;
  serviceId: string;
  tosVersion: string;
  tosAccepted: boolean;
  selfHelpAcknowledged: boolean;
  ipHash: string;
  userAgentHash: string;
  timestampUtc: string;
  metadata?: Record<string, unknown>;
}

/**
 * Creates a one-way cryptographic SHA-256 hash of an identifier (IP or User-Agent)
 * to guarantee compliance without storing raw sensitive network telemetry.
 */
export async function hashAuditIdentifier(value: string): Promise<string> {
  if (!value) return "unknown";
  const enc = new TextEncoder().encode(value);
  const hashBuffer = await crypto.subtle.digest("SHA-256", enc);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

/**
 * Logs user consent, terms acceptance, and self-help acknowledgment to the immutable event log.
 */
export async function logConsentAudit(
  db: D1Database | null | undefined,
  input: {
    requestId: string;
    customerId?: string | null;
    serviceId: string;
    tosVersion?: string;
    tosAccepted: boolean;
    selfHelpAcknowledged: boolean;
    clientIp?: string;
    userAgent?: string;
    ipHash?: string;
    userAgentHash?: string;
    metadata?: Record<string, unknown>;
  }
): Promise<ConsentAuditRecord> {
  const id = crypto.randomUUID();
  const timestampUtc = new Date().toISOString();
  const ipHash = input.ipHash || (input.clientIp ? await hashAuditIdentifier(input.clientIp) : "unknown");
  const userAgentHash = input.userAgentHash || (input.userAgent ? await hashAuditIdentifier(input.userAgent) : "unknown");
  const tosVersion = input.tosVersion || "2026.1";

  const record: ConsentAuditRecord = {
    id,
    requestId: input.requestId,
    customerId: input.customerId ?? null,
    serviceId: input.serviceId,
    tosVersion,
    tosAccepted: input.tosAccepted,
    selfHelpAcknowledged: input.selfHelpAcknowledged,
    ipHash,
    userAgentHash,
    timestampUtc,
    metadata: input.metadata,
  };

  if (db) {
    try {
      await db
        .prepare(
          `INSERT INTO event_log (id, request_id, customer_id, service_type, event_type, actor_type, metadata_json, created_at)
           VALUES (?, ?, ?, ?, 'CONSENT_AUDIT_LOGGED', 'client', ?, ?)`
        )
        .bind(
          id,
          input.requestId,
          input.customerId || null,
          input.serviceId,
          JSON.stringify(record),
          timestampUtc
        )
        .run();
    } catch (e) {
      console.warn("[auditLogger] database write failure", e);
    }
  }

  return record;
}

/**
 * Validates whether a transaction satisfies mandatory legal compliance (TOS & Self-Help).
 */
export function verifyComplianceFlags(payload: {
  tosAccepted?: boolean | string | number;
  selfHelpAcknowledged?: boolean | string | number;
}): { valid: boolean; reason?: string } {
  const tos = payload.tosAccepted === true || payload.tosAccepted === "1" || payload.tosAccepted === 1;
  const selfHelp = payload.selfHelpAcknowledged === true || payload.selfHelpAcknowledged === "1" || payload.selfHelpAcknowledged === 1;

  if (!tos) {
    return { valid: false, reason: "חובה לאשר את תנאי השימוש ומדיניות הפרטיות בטרם ביצוע הפעולה." };
  }
  if (!selfHelp) {
    return { valid: false, reason: "חובה לאשר כי השירות הינו כלי טכנולוגי לשירות עצמי בלבד ואינו מהווה ייעוץ משפטי." };
  }

  return { valid: true };
}

/**
 * Queries audit trail record by requestId from the database or audit logs table.
 */
export async function queryAuditLogs(
  db: any,
  requestId: string
): Promise<ConsentAuditRecord | null> {
  if (!db) return null;
  try {
    const row = await db
      .prepare(
        `SELECT metadata_json FROM event_log WHERE request_id = ? AND event_type = 'CONSENT_AUDIT_LOGGED' ORDER BY created_at DESC LIMIT 1`
      )
      .bind(requestId)
      .first();

    if (row && row.metadata_json) {
      return JSON.parse(row.metadata_json) as ConsentAuditRecord;
    }
  } catch (e) {
    console.warn("[auditLogger] queryAuditLogs failure", e);
  }
  return null;
}
