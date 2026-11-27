import assert from "node:assert/strict";
import { handleGoReadyR2AnalyzeRequest } from "./goready-r2-analyzer.ts";

// The public route must never read an R2 object named in the request body.
const reads: string[] = [];
const bucket = { get: async (key: string) => { reads.push(key); return { text: async () => "secret file contents" }; } };
const res = await handleGoReadyR2AnalyzeRequest(
  new Request("https://al-haasfalt.com/api/legal-tech/goready-analyzer", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contractFileKey: "private/contract.pdf", actualsFileKey: "private/actuals.csv" }),
  }),
  { EVIDENCE_FILES: bucket, CV_FILES: bucket },
);
assert.equal(reads.length, 0, "no R2 read from request-supplied keys");
assert.equal(res.status, 400, "no inline content means the empty-input error");
