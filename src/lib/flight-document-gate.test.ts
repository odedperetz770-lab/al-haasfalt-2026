import assert from "node:assert/strict";
import { gateFlightDocument, isServiceRequestPaid, flightDownloadFilename, renderFlightGatePage } from "./flight-document-gate.ts";

const payload = JSON.stringify({ docHtml: "<p>doc</p>" });
const T = "flight_compensation";

// Unpaid -> 402 with needsPayment, never the document.
for (const status of ["NEW", "AWAITING_PAYMENT", "", null, undefined]) {
  const r = gateFlightDocument({ status, service_type: T, payload_json: payload });
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.equal(r.status, 402);
    assert.equal(r.body.needsPayment, true);
    assert.equal(r.body.error, "המסמך ייפתח אחרי התשלום");
  }
}

// Paid -> html.
for (const status of ["PAID", "COMPLETED", "paid"]) {
  const r = gateFlightDocument({ status, service_type: T, payload_json: payload });
  assert.equal(r.ok, true);
  if (r.ok) assert.equal(r.html, "<p>doc</p>");
}

// Missing request / payload / docHtml / bad JSON -> 404.
assert.equal(gateFlightDocument(null).ok, false);
assert.equal((gateFlightDocument(null) as any).status, 404);
assert.equal((gateFlightDocument({ status: "PAID", service_type: T, payload_json: "{}" }) as any).status, 404);
assert.equal((gateFlightDocument({ status: "PAID", service_type: T, payload_json: "not json" }) as any).status, 404);
assert.equal(isServiceRequestPaid("AWAITING_PAYMENT"), false);

// A paid request of another service never opens a flight document.
assert.equal((gateFlightDocument({ status: "PAID", service_type: "driver_shield", payload_json: payload }) as any).status, 404);
assert.equal((gateFlightDocument({ status: "PAID", payload_json: payload }) as any).status, 404);

assert.equal(flightDownloadFilename('a/../b"c.html'), "flight_compensation_abchtml.html");
assert.match(renderFlightGatePage("המסמך ייפתח אחרי התשלום"), /<p>המסמך ייפתח אחרי התשלום<\/p>/);
assert.ok(!renderFlightGatePage("<script>").includes("<script>"));

console.log("flight-document-gate tests passed");
