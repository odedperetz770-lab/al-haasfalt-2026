import {
  validateSmallClaimPayload,
  generateSmallClaimDraft,
  handleSmallClaimGenerate,
  SMALL_CLAIM_MAX_AMOUNT_ILS,
  SMALL_CLAIM_MANDATORY_DISCLAIMER,
  type SmallClaimPayload,
} from "./small-claim-generator";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// 1. Valid payload test
const validPayload: SmallClaimPayload = {
  plaintiff: {
    fullName: "יוסי ישראלי",
    idNumber: "012345678",
    address: "הרצל 15, תל אביב",
    phone: "050-1234567",
    email: "yossi@example.com",
  },
  defendant: {
    name: "מוסך המהיר בע״מ",
    idOrCorpNumber: "515123456",
    address: "הברזל 20, תל אביב",
    phone: "03-1234567",
  },
  narrative: {
    story: "בתאריך 01/01/2026 הכנסתי את רכבי למוסך הנתבע. הובטח תיקון מנוע מלא, אך בפועל הרכב חזר עם נזק חמור יותר.",
    incidentDate: "01/01/2026",
    promisedVsDelivered: "הובטח תיקון מנוע תקין, סופק מנוע תקול",
  },
  relief: {
    amountIls: 15000,
    damagesBreakdown: "10,000 ₪ עלות התיקון במוסך אחר, 5,000 ₪ אובדן ימי עבודה ועוגמת נפש",
  },
};

const v1 = validateSmallClaimPayload(validPayload);
assert(v1.valid === true, "validPayload should be valid");

// 2. Statutory cap validation (<= 39,900 ILS)
const overCeilingPayload = {
  ...validPayload,
  relief: {
    amountIls: 40000, // exceeds 39,900 cap
    damagesBreakdown: "נזק כספי",
  },
};
const v2 = validateSmallClaimPayload(overCeilingPayload);
assert(v2.valid === false, "overCeilingPayload must be rejected");
assert(
  v2.error?.includes("39,900"),
  "error message must mention statutory ceiling 39,900"
);

// 2b. Regression: 2026 ceiling is 39,900 - a 38,000 ILS claim (over the old 37,700) must pass.
const underNewCeiling = validateSmallClaimPayload({ ...validPayload, relief: { amountIls: 38000, damagesBreakdown: "נזק כספי" } });
assert(underNewCeiling.valid === true, "38,000 ILS is within the 2026 small-claims ceiling");

// 3. Negative / zero amount validation
const zeroAmountPayload = {
  ...validPayload,
  relief: {
    amountIls: 0,
    damagesBreakdown: "נזק",
  },
};
const v3 = validateSmallClaimPayload(zeroAmountPayload);
assert(v3.valid === false, "0 amount must be rejected");

// 4. Missing required plaintiff field validation
const missingPlaintiffPayload = {
  ...validPayload,
  plaintiff: {
    ...validPayload.plaintiff,
    fullName: "",
  },
};
const v4 = validateSmallClaimPayload(missingPlaintiffPayload);
assert(v4.valid === false, "missing plaintiff fullName must be rejected");

// 5. Short narrative validation
const shortNarrativePayload = {
  ...validPayload,
  narrative: {
    story: "הוא רימה",
  },
};
const v5 = validateSmallClaimPayload(shortNarrativePayload);
assert(v5.valid === false, "short narrative must be rejected");

// 6. Draft generation structure test
const draftResult = await generateSmallClaimDraft(validPayload);
assert(typeof draftResult.claimText === "string", "claimText must be string");
assert(
  draftResult.claimText.includes("בבית המשפט לתביעות קטנות ב-__________"),
  "must include court header with blank line"
);
assert(
  draftResult.claimText.includes("יוסי ישראלי"),
  "must include plaintiff name"
);
assert(
  draftResult.claimText.includes("מוסך המהיר בע״מ"),
  "must include defendant name"
);
assert(
  draftResult.claimText.includes("15,000 ₪"),
  "must include formatted relief sum"
);
assert(
  draftResult.htmlContent.includes(SMALL_CLAIM_MANDATORY_DISCLAIMER),
  "HTML output must include mandatory disclaimer"
);
assert(
  draftResult.htmlContent.includes("⚠️ טיוטה אוטומטית להמחשה בלבד"),
  "HTML output must include watermark banner"
);

// 7. API Handler test (POST /api/services/small-claim/generate)
const req = new Request("https://al-haasfalt.com/api/services/small-claim/generate", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(validPayload),
});

const res = await handleSmallClaimGenerate(req, {});
assert(res.status === 200, "API handler should return 200");
const apiData = (await res.json()) as any;
assert(apiData.ok === true, "API response ok: true");
assert(apiData.disclaimer === SMALL_CLAIM_MANDATORY_DISCLAIMER, "API returns disclaimer");
assert(typeof apiData.claimText === "string", "API returns claimText");
assert(typeof apiData.htmlContent === "string", "API returns htmlContent");

// 8. API Handler cap rejection test
const invalidCapReq = new Request("https://al-haasfalt.com/api/services/small-claim/generate", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(overCeilingPayload),
});
const capRes = await handleSmallClaimGenerate(invalidCapReq, {});
assert(capRes.status === 400, "over ceiling request must return 400");
const capData = (await capRes.json()) as any;
assert(capData.ok === false, "cap rejection ok: false");
assert(capData.error.includes("39,900"), "cap rejection mentions 39,900");
