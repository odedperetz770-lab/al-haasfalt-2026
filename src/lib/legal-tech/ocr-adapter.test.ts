import {
  calculateConfidenceTier,
  processLegalDocumentOcr,
  getSampleArtifactData,
} from "./ocr-adapter";
import {
  LegalArtifactSchemaMap,
  type LegalArtifactType,
} from "./ocr-schemas";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// 1. Test Confidence Tiers mapping
const high = calculateConfidenceTier(0.95);
assert(high.tier === "high", "0.95 should be high tier");
assert(high.status === "auto_populated", "0.95 should be auto_populated");

const medium = calculateConfidenceTier(0.75);
assert(medium.tier === "medium", "0.75 should be medium tier");
assert(medium.status === "review_required", "0.75 should be review_required");

const low = calculateConfidenceTier(0.45);
assert(low.tier === "low", "0.45 should be low tier");
assert(low.status === "manual_entry_required", "0.45 should be manual_entry_required");

// Boundary checks
assert(calculateConfidenceTier(0.85).tier === "high", "0.85 should be high boundary");
assert(calculateConfidenceTier(0.60).tier === "medium", "0.60 should be medium boundary");
assert(calculateConfidenceTier(0.59).tier === "low", "0.59 should be low boundary");

// 2. Test All 14 Schemas against Sample Data
const artifactKeys = Object.keys(LegalArtifactSchemaMap) as LegalArtifactType[];
assert(artifactKeys.length === 14, `Expected exactly 14 schemas, found ${artifactKeys.length}`);

for (const key of artifactKeys) {
  const schema = LegalArtifactSchemaMap[key];
  const sample = getSampleArtifactData(key);
  const parseResult = schema.safeParse(sample);

  assert(
    parseResult.success,
    `Schema validation failed for artifact type "${key}": ${
      parseResult.error ? JSON.stringify(parseResult.error.format()) : ""
    }`
  );
}

// 3. Test processLegalDocumentOcr fallback and processing
async function runAsyncTests() {
  const sampleSalaryOcr = await processLegalDocumentOcr(
    {
      mimeType: "application/pdf",
      base64Data: "dGVzdC1kYXRh",
      filename: "salary_slip_test.pdf",
    },
    "salary_slip"
  );

  assert(sampleSalaryOcr.success === true, "Salary slip processing should succeed");
  assert(sampleSalaryOcr.artifactType === "salary_slip", "Artifact type should match");
  assert(sampleSalaryOcr.confidenceTier === "high", "Fallback confidence should be high");
  assert(sampleSalaryOcr.status === "auto_populated", "Status should be auto_populated");
  assert(sampleSalaryOcr.data.gross_salary === 9500, "Gross salary should match sample");

  const sampleBouncedCheck = await processLegalDocumentOcr(
    {
      mimeType: "image/jpeg",
      base64Data: "dGVzdC1kYXRh",
      filename: "check.jpg",
    },
    "bounced_check"
  );

  assert(sampleBouncedCheck.success === true, "Bounced check processing should succeed");
  assert(sampleBouncedCheck.data.check_amount === 4500, "Check amount should match sample");
  assert(sampleBouncedCheck.data.bounce_reason === "insufficient_funds", "Bounce reason valid");
}

await runAsyncTests();
