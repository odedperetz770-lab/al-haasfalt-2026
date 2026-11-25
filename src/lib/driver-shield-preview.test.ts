import assert from "node:assert/strict";
import { PREVIEW_MAX_BASE64, SAMPLE_TICKET_PREVIEW, checkPreviewBody, parseTicketPreview } from "./driver-shield-preview.ts";

const now = new Date("2026-10-30T12:00:00Z");

// Valid reply.
assert.deepEqual(parseTicketPreview('{"ticketNumber":"12345678","date":"2026-10-01","amount":250}', now), {
  ticketNumber: "12345678",
  date: "2026-10-01",
  amount: 250,
});
// Fenced JSON, string amount with a currency sign, number with spaces.
assert.deepEqual(parseTicketPreview('```json\n{"ticketNumber":"123 456 78","date":"2026-10-01","amount":"1,000 ₪"}\n```', now), {
  ticketNumber: "12345678",
  date: "2026-10-01",
  amount: 1000,
});
assert.equal(parseTicketPreview('{"ticketNumber":12345678}', now).ticketNumber, "12345678", "numeric ticket number");

// Invalid values become null, one by one.
assert.equal(parseTicketPreview('{"ticketNumber":"AB12"}', now).ticketNumber, null, "letters");
assert.equal(parseTicketPreview('{"ticketNumber":"1234"}', now).ticketNumber, null, "too short");
assert.equal(parseTicketPreview('{"ticketNumber":"1234567890123456"}', now).ticketNumber, null, "too long");
assert.equal(parseTicketPreview('{"date":"2026-02-30"}', now).date, null, "impossible date");
assert.equal(parseTicketPreview('{"date":"01.10.2026"}', now).date, null, "not ISO");
assert.equal(parseTicketPreview('{"date":"2026-12-01"}', now).date, null, "future");
assert.equal(parseTicketPreview('{"date":"2026-10-31"}', now).date, "2026-10-31", "one day slack");
assert.equal(parseTicketPreview('{"date":"2010-01-01"}', now).date, null, "too old");
assert.equal(parseTicketPreview('{"amount":0}', now).amount, null);
assert.equal(parseTicketPreview('{"amount":-5}', now).amount, null);
assert.equal(parseTicketPreview('{"amount":99999}', now).amount, null);
assert.equal(parseTicketPreview('{"amount":"abc"}', now).amount, null);
assert.equal(parseTicketPreview('{"amount":250.4}', now).amount, 250);
assert.equal(parseTicketPreview('{"amount":null,"date":null,"ticketNumber":null}', now).amount, null);

// Garbage in, nulls out.
const empty = { ticketNumber: null, date: null, amount: null };
assert.deepEqual(parseTicketPreview("not json", now), empty);
assert.deepEqual(parseTicketPreview("", now), empty);
assert.deepEqual(parseTicketPreview("[1,2]", now), empty);
assert.deepEqual(parseTicketPreview("null", now), empty);
assert.deepEqual(parseTicketPreview(undefined as unknown as string, now), empty);

// The fixture passes its own validation (same shape the endpoint returns).
assert.deepEqual(
  parseTicketPreview(JSON.stringify(SAMPLE_TICKET_PREVIEW), now),
  { ticketNumber: "12345678", date: "2026-10-01", amount: 250 },
);
assert.equal(SAMPLE_TICKET_PREVIEW.sample, true);

// Request body: images only, 450 KB of base64 at most.
assert.equal(checkPreviewBody({ mimeType: "image/jpeg", data: "QUJD" }).ok, true);
assert.equal(checkPreviewBody({ mimeType: "image/png", data: "data:image/png;base64,QUJD" }).ok, true, "data URL prefix is stripped");
assert.deepEqual(checkPreviewBody({ mimeType: "application/pdf", data: "QUJD" }), { ok: false, status: 400, error: "בקשה לא תקינה." });
assert.equal(checkPreviewBody({ mimeType: "image/jpeg", data: "" }).ok, false);
assert.equal(checkPreviewBody({ mimeType: "image/jpeg", data: "***" }).ok, false, "not base64");
assert.equal(checkPreviewBody(null).ok, false);
assert.equal(checkPreviewBody("x").ok, false);
const big = checkPreviewBody({ mimeType: "image/jpeg", data: "A".repeat(PREVIEW_MAX_BASE64 + 1) });
assert.equal(big.ok, false);
assert.equal(!big.ok && big.status, 413);
assert.equal(checkPreviewBody({ mimeType: "image/jpeg", data: "A".repeat(PREVIEW_MAX_BASE64) }).ok, true, "exactly the limit passes");

console.log("driver-shield-preview tests ok");
