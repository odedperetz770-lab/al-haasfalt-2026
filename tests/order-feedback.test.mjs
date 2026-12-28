import assert from "node:assert/strict";
import { test } from "vitest";
import {
  buildFeedbackEmail,
  buildFeedbackUrls,
  extractFirstName,
  maskEmail,
  signFeedbackToken,
  verifyFeedbackToken,
  submitOrderFeedback,
  unsubscribeOrderFeedback,
  runOrderFeedbackSweep,
} from "../src/lib/order-feedback.ts";

function makeMockDb() {
  const requests = new Map();
  const feedback = new Map();
  return {
    requests,
    feedback,
    prepare(sql) {
      let args = [];
      const stmt = {
        bind(...a) {
          args = a;
          return stmt;
        },
        async run() {
          if (sql.includes("CREATE TABLE IF NOT EXISTS order_feedback")) {
            return { meta: { changes: 0 } };
          }
          if (sql.includes("INSERT OR IGNORE INTO order_feedback")) {
            const [id, reqId, st, email, first, sentAt] = args;
            if (feedback.has(reqId)) return { meta: { changes: 0 } };
            feedback.set(reqId, {
              id,
              service_request_id: reqId,
              service_type: st,
              contact_email: email,
              first_name: first,
              rating: null,
              comment: "",
              can_publish: 0,
              display_mode: "anonymous",
              approved: 0,
              unsubscribed: 0,
              email_sent_at: sentAt,
              submitted_at: null,
              unsubscribed_at: null,
            });
            return { meta: { changes: 1 } };
          }
          if (sql.includes("INSERT INTO order_feedback") && sql.includes("submitted_at")) {
            const [id, reqId, st, email, first, rating, comment, canPub, mode, nowIso] = args;
            feedback.set(reqId, {
              id,
              service_request_id: reqId,
              service_type: st,
              contact_email: email,
              first_name: first,
              rating,
              comment,
              can_publish: canPub,
              display_mode: mode,
              approved: 0,
              unsubscribed: 0,
              email_sent_at: null,
              submitted_at: nowIso,
              unsubscribed_at: null,
            });
            return { meta: { changes: 1 } };
          }
          if (sql.includes("UPDATE order_feedback") && sql.includes("SET rating =")) {
            const [rating, comment, canPub, mode, nowIso, reqId] = args;
            const row = feedback.get(reqId);
            if (!row || row.submitted_at) return { meta: { changes: 0 } };
            Object.assign(row, {
              rating,
              comment,
              can_publish: canPub,
              display_mode: mode,
              approved: 0,
              submitted_at: nowIso,
            });
            return { meta: { changes: 1 } };
          }
          if (sql.includes("UPDATE order_feedback SET unsubscribed = 1")) {
            const [nowIso, reqId] = args;
            const row = feedback.get(reqId);
            if (row) {
              row.unsubscribed = 1;
              row.unsubscribed_at = nowIso;
              return { meta: { changes: 1 } };
            }
            return { meta: { changes: 0 } };
          }
          return { meta: { changes: 0 } };
        },
        async first() {
          if (sql.includes("FROM order_feedback WHERE service_request_id =")) {
            return feedback.get(args[0]) ?? null;
          }
          if (sql.includes("FROM service_requests WHERE id =")) {
            return requests.get(args[0]) ?? null;
          }
          return null;
        },
        async all() {
          if (sql.includes("FROM service_requests r")) {
            const [olderThan, newerThan] = args;
            const unsubEmails = new Set(
              [...feedback.values()]
                .filter((f) => f.unsubscribed === 1)
                .map((f) => f.contact_email.toLowerCase()),
            );
            const results = [...requests.values()].filter((r) => {
              if (!r.delivered_at || !r.contact_email) return false;
              if (r.contact_email.toLowerCase().endsWith("@example.com")) return false;
              if (r.delivered_at > olderThan || r.delivered_at < newerThan) return false;
              if (feedback.has(r.id)) return false;
              if (unsubEmails.has(r.contact_email.toLowerCase())) return false;
              return true;
            });
            return { results };
          }
          return { results: [] };
        },
      };
      return stmt;
    },
  };
}

test("HMAC feedback token verifies valid order and rejects tampered order", async () => {
  const key = "test-signing-key-32-bytes-minimum";
  const token = await signFeedbackToken(key, "ord-123");
  assert.equal(await verifyFeedbackToken(key, "ord-123", token), true);
  assert.equal(await verifyFeedbackToken(key, "ord-999", token), false);
  assert.equal(await verifyFeedbackToken(key, "ord-123", "0".repeat(40)), false);
});

test("extractFirstName and maskEmail format safely", () => {
  assert.equal(extractFirstName("דניאל כהן"), "דניאל");
  assert.equal(extractFirstName("  "), "");
  assert.equal(maskEmail("daniel@company.co.il"), "da***@company.co.il");
});

test("buildFeedbackEmail includes question, feedback link, and unsubscribe link", () => {
  const urls = buildFeedbackUrls("https://al-haasfalt.com", "ord-1", "a".repeat(40));
  const mail = buildFeedbackEmail({
    firstName: "דניאל",
    serviceType: "cv_polish",
    ...urls,
  });
  assert.match(mail.html, /הכלי עזר לך/);
  assert.match(mail.html, /\/feedback\/\?order=ord-1/);
  assert.match(mail.html, /action=unsubscribe/);
});

test("dry-run sweep finds 48h orders without sending or writing, live sweep sends once and respects unsubscribe", async () => {
  const db = makeMockDb();
  const now = Date.parse("2026-12-28T10:00:00.000Z");
  const delivered50hAgo = new Date(now - 50 * 3600_000).toISOString();
  const delivered10hAgo = new Date(now - 10 * 3600_000).toISOString();

  db.requests.set("ord-ready", {
    id: "ord-ready",
    service_type: "cv_polish",
    contact_name: "רוני לוי",
    contact_email: "roni@realdomain.co.il",
    delivered_at: delivered50hAgo,
  });
  db.requests.set("ord-too-new", {
    id: "ord-too-new",
    service_type: "small_claim_filing",
    contact_name: "טל כהן",
    contact_email: "tal@realdomain.co.il",
    delivered_at: delivered10hAgo,
  });

  const sent = [];
  const dry = await runOrderFeedbackSweep(db, {
    signingKey: "secret-key",
    baseUrl: "https://al-haasfalt.com",
    dryRun: true,
    nowMs: now,
    sendEmail: async (m) => sent.push(m),
  });
  assert.equal(dry.dryRun, true);
  assert.equal(dry.eligibleCount, 1);
  assert.equal(dry.sentCount, 0);
  assert.equal(sent.length, 0);
  assert.equal(db.feedback.size, 0);

  const live = await runOrderFeedbackSweep(db, {
    signingKey: "secret-key",
    baseUrl: "https://al-haasfalt.com",
    dryRun: false,
    nowMs: now,
    sendEmail: async (m) => sent.push(m),
  });
  assert.equal(live.sentCount, 1);
  assert.equal(sent.length, 1);

  // Submit feedback: approved stays 0, duplicate rejected
  const sub1 = await submitOrderFeedback(db, {
    orderId: "ord-ready",
    rating: 5,
    comment: "כלי מצוין ומהיר",
    canPublish: true,
    displayMode: "first_name",
    nowMs: now,
  });
  assert.equal(sub1.ok, true);
  const stored = db.feedback.get("ord-ready");
  assert.equal(stored.approved, 0);
  assert.equal(stored.can_publish, 1);
  assert.equal(stored.display_mode, "first_name");

  const sub2 = await submitOrderFeedback(db, {
    orderId: "ord-ready",
    rating: 4,
    nowMs: now,
  });
  assert.deepEqual(sub2, { ok: false, error: "already_submitted" });

  // Unsubscribe blocks future orders for same email
  await unsubscribeOrderFeedback(db, "ord-ready", now);
  db.requests.set("ord-future", {
    id: "ord-future",
    service_type: "database_access",
    contact_name: "רוני לוי",
    contact_email: "roni@realdomain.co.il",
    delivered_at: delivered50hAgo,
  });
  const afterUnsub = await runOrderFeedbackSweep(db, {
    signingKey: "secret-key",
    baseUrl: "https://al-haasfalt.com",
    dryRun: true,
    nowMs: now,
    sendEmail: async () => {},
  });
  assert.equal(afterUnsub.eligibleCount, 0);
});
