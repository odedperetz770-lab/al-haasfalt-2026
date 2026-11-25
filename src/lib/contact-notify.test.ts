import assert from "node:assert/strict";
import {
  processContactInquiry,
  retryPendingContactNotifications,
  MAX_NOTIFY_ATTEMPTS,
  type ContactDeps,
} from "./contact-notify.ts";

function deps(over: Partial<ContactDeps>, pending: string[] = []): ContactDeps {
  return {
    save: async () => "req-1",
    notify: async () => ({ ok: true }),
    markPending: async (id) => {
      pending.push(id);
    },
    ...over,
  };
}

// email fails + D1 ok -> ok:true and the row is marked pending
{
  const pending: string[] = [];
  const r = await processContactInquiry(deps({ notify: async () => ({ ok: false, error: "RESEND_API_KEY not configured" }) }, pending));
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { ok: true, requestId: "req-1" });
  assert.deepEqual(pending, ["req-1"]);
}

// both ok -> ok:true, nothing pending
{
  const pending: string[] = [];
  const r = await processContactInquiry(deps({}, pending));
  assert.equal(r.body.ok, true);
  assert.deepEqual(pending, []);
}

// D1 fails + email fails -> ok:false with an honest error
{
  const r = await processContactInquiry(
    deps({
      save: async () => {
        throw new Error("D1 down");
      },
      notify: async () => ({ ok: false, error: "resend 500" }),
    }),
  );
  assert.equal(r.body.ok, false);
  assert.ok(r.status >= 500);
  assert.ok("error" in r.body && r.body.error.length > 0);
}

// D1 fails + email ok -> success, nothing to mark
{
  const pending: string[] = [];
  const r = await processContactInquiry(
    deps(
      {
        save: async () => {
          throw new Error("D1 down");
        },
      },
      pending,
    ),
  );
  assert.deepEqual(r.body, { ok: true, requestId: null });
  assert.deepEqual(pending, []);
}

// a throwing notify counts as failure
{
  const pending: string[] = [];
  const r = await processContactInquiry(
    deps(
      {
        notify: async () => {
          throw new Error("network");
        },
      },
      pending,
    ),
  );
  assert.equal(r.body.ok, true);
  assert.deepEqual(pending, ["req-1"]);
}

// retry: success -> sent; failure -> stays pending; last attempt -> failed
{
  const recorded: Array<[string, string, number]> = [];
  const res = await retryPendingContactNotifications({
    now: () => new Date("2026-11-13T10:00:00Z"),
    listPending: async () => [
      { id: "a", notify_attempts: 0 },
      { id: "b", notify_attempts: 1 },
      { id: "c", notify_attempts: MAX_NOTIFY_ATTEMPTS - 1 },
    ],
    resend: async (id) => (id === "a" ? { ok: true } : { ok: false, error: "x" }),
    record: async (id, status, attempts) => {
      recorded.push([id, status, attempts]);
    },
  });
  assert.deepEqual(res, { tried: 3, sent: 1 });
  assert.deepEqual(recorded, [
    ["a", "sent", 1],
    ["b", "pending", 2],
    ["c", "failed", MAX_NOTIFY_ATTEMPTS],
  ]);
}
console.log("contact-notify tests ok");
