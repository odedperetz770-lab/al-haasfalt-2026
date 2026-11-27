import {
  parseCsvData,
  matchContractWithActuals,
  compileFinalGoReadyReport,
  handleGoReadyAnalyze,
  handleGoReadyCompileReport,
  GOREADY_DISCLAIMER_TEXT,
  GOREADY_MANUAL_REVIEW_MESSAGE,
  escapeHtml,
  filterDiscrepanciesByInputAmounts,
  buildGoReadyReportHtml,
  type DiscrepancyItem,
} from "./goready-matcher";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// 1. Test CSV Parser
const csvSample = `תאריך,חשבונית,סכום_מכירות,עמלה_מדווחת
01/01/2026,1001,"50,000 ₪",2500
15/01/2026,1002,30000,1500
01/02/2026,1003,75000,3750`;

const parsedRows = parseCsvData(csvSample);
assert(parsedRows.length === 3, "CSV parser should extract 3 rows");
assert(parsedRows[0]["סכום_מכירות"] === 50000, "Should parse formatted number 50000");
assert(parsedRows[1]["חשבונית"] === 1002, "Should parse numeric invoice");

// 2. Test Matcher Engine
const contractText = `
הסכם הפצה ושיווק בלעדי
סעיף 4: עמלות מכירה - המפיץ זכאי לעמלה בשיעור 8% מכלל המכירות החודשיות.
סעיף 8: תנאי תשלום - שוטף+30. איסור קיזוז חד צדדי.
`;

const matchResult = await matchContractWithActuals(
  contractText,
  parsedRows,
  "agent_distribution"
);

assert(matchResult.disputeType === "agent_distribution", "Dispute type match");
assert(Array.isArray(matchResult.discrepancies), "Discrepancies is array");
// No AI key: nothing is invented, the request goes to manual review.
assert(matchResult.discrepancies.length === 0, "No AI: zero discrepancies (no fabricated findings)");
assert(matchResult.totalPotentialGapIls === 0, "No AI: zero gap");
assert(matchResult.status === "needs_manual_review", "No AI: needs_manual_review");
assert(matchResult.statusMessage === "הניתוח האוטומטי לא הושלם. הבקשה תעבור לבדיקה ידנית.", "Manual review message");
assert(GOREADY_MANUAL_REVIEW_MESSAGE === matchResult.statusMessage, "Message constant");
assert(matchResult.timeline.length === 0 && matchResult.contractTerms.keyClauses.length === 0, "No fabricated timeline or clauses");
assert(!JSON.stringify(matchResult).includes("חשבונית #101"), "No sample invoice");

// 3. Test Argument Selector & Report Compilation
const sampleDiscrepancies: DiscrepancyItem[] = [
  {
    id: "gap-1",
    title: "פער בעמלות חודש ינואר",
    category: "commission_gap",
    contractClauseRef: "סעיף 4",
    expectedValue: "8% (4,000 ₪)",
    actualValue: "5% (2,500 ₪)",
    differenceIls: 1500,
    evidenceLineRef: "שורה 1",
    description: "אי תשלום עמלה מלאה",
    impactSeverity: "high",
  },
  {
    id: "gap-2",
    title: "קיזוז הוצאות רכב שלא סוכם",
    category: "unauthorized_offset",
    contractClauseRef: "סעיף 8",
    expectedValue: "0 ₪",
    actualValue: "קוזז 2,000 ₪",
    differenceIls: 2000,
    evidenceLineRef: "חשבונית 1002",
    description: "קיזוז ללא הסכמה",
    impactSeverity: "medium",
  },
  {
    id: "gap-3",
    title: "איחור בתשלום שוטף+90",
    category: "delayed_payment",
    contractClauseRef: "סעיף 8",
    expectedValue: "שוטף+30",
    actualValue: "שולם באיחור 60 יום",
    differenceIls: 500,
    evidenceLineRef: "דפי בנק",
    description: "הפרשי ריבית פיגורים",
    impactSeverity: "low",
  },
];

// User selects only gap-1 and gap-2 (leaving gap-3 out)
const finalReport = compileFinalGoReadyReport(
  ["gap-1", "gap-2"],
  sampleDiscrepancies,
  {
    disputeType: "agent_distribution",
    claimantName: "סוכנות השרון",
    respondentName: "יבואן האופנה בע״מ",
    timeline: [{ date: "01/01/2026", event: "חתימה" }],
  }
);

assert(finalReport.selectedArguments.length === 2, "Only 2 selected arguments included");
assert(finalReport.totalClaimValueIls === 3500, "Total claim value is 1500 + 2000 = 3500");
assert(finalReport.annexes.length === 2, "2 annexes created");
assert(finalReport.htmlContent.includes(GOREADY_DISCLAIMER_TEXT), "Report HTML contains disclaimer");
assert(finalReport.htmlContent.includes("סוכנות השרון"), "Report HTML contains claimant name");

// 4. Test handleGoReadyAnalyze API handler
const analyzeReq = new Request("https://al-haasfalt.com/api/goready/analyze", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    contractText,
    actualsData: csvSample,
    disputeType: "agent_distribution",
  }),
});

const analyzeRes = await handleGoReadyAnalyze(analyzeReq, {});
assert(analyzeRes.status === 200, "Analyze endpoint returns 200");
const analyzeData = (await analyzeRes.json()) as any;
assert(analyzeData.ok === true, "Analyze ok: true");
assert(Array.isArray(analyzeData.discrepancies), "Analyze returns discrepancies");

// 5. Test handleGoReadyCompileReport API handler
const compileReq = new Request("https://al-haasfalt.com/api/goready/compile-report", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    selectedDiscrepancyIds: ["gap-1", "gap-2"],
    allDiscrepancies: sampleDiscrepancies,
    metadata: {
      disputeType: "agent_distribution",
      claimantName: "סוכן בדיקה",
      respondentName: "מפיץ בדיקה",
    },
  }),
});

const compileRes = await handleGoReadyCompileReport(compileReq, {});
assert(compileRes.status === 200, "Compile endpoint returns 200");
const compileData = (await compileRes.json()) as any;
assert(compileData.ok === true, "Compile ok: true");
assert(compileData.report.totalClaimValueIls === 3500, "Claim total 3500 in API");

// 6. Escaping
assert(escapeHtml("<img src=x onerror=1>") === "&lt;img src=x onerror=1&gt;", "escapeHtml neutralises tags");
assert(!escapeHtml("<img src=x onerror=1>").includes("<"), "no raw angle bracket");
assert(escapeHtml(`"a" & b`) === "&quot;a&quot; &amp; b", "quotes and ampersand");
const evil = "<img src=x onerror=1>";
const evilReport = compileFinalGoReadyReport(["e"], [{ ...sampleDiscrepancies[0], id: "e", title: evil, description: evil, contractClauseRef: evil, expectedValue: evil, actualValue: evil, evidenceLineRef: evil }], {
  disputeType: "agent_distribution", claimantName: evil, respondentName: evil, timeline: [{ date: evil, event: evil, documentRef: evil }],
});
assert(!evilReport.htmlContent.includes("<img"), "report HTML has no raw model/user tag");
assert(!buildGoReadyReportHtml(evilReport).includes("<img src=x"), "rebuilt report HTML has no raw tag");

// 7. Amounts must come from the input
const rows = [{ differenceIls: 2000 }, { differenceIls: 77777 }, { differenceIls: 0 }];
const grounded = filterDiscrepanciesByInputAmounts(rows, "הפרש 2,000 ₪ בין 5000 ל-3000");
assert(grounded.kept.length === 2 && grounded.dropped === 1, "invented amount 77777 dropped");
const diffOnly = filterDiscrepanciesByInputAmounts([{ differenceIls: 2000 }], "מחזור 5000 שולם 3000");
assert(diffOnly.kept.length === 1, "difference of two input numbers is allowed");

// 8. AI output with an invented amount is dropped; all dropped = manual review
const fakeEnv = { ANTHROPIC_API_KEY: "x" } as any;
const realFetch = globalThis.fetch;
globalThis.fetch = (async () =>
  new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify({ contractTerms: { keyClauses: [] }, timeline: [], discrepancies: [{ id: "a", title: "x", differenceIls: 99999 }] }) }] }), { status: 200 })) as any;
try {
  const ai = await matchContractWithActuals("הסכם עמלה 5%", "חודש,מחזור\nינואר,1000", "agent_distribution", fakeEnv);
  assert(ai.discrepancies.length === 0, "AI row with an amount not in the input is dropped");
  assert(ai.status === "needs_manual_review", "all rows dropped: needs_manual_review");
  assert(ai.modelUsed !== "none", "the mocked AI path was actually used");
} finally {
  globalThis.fetch = realFetch;
}

// 9. Computed gaps are grounded: rate x quantity - paid, percent of sales
const calc = "עמלה 120 לכל יחידה, נמכרו 50 יחידות, שולם 4000. מכירות 100000 בעמלה של 8.5%";
assert(filterDiscrepanciesByInputAmounts([{ differenceIls: 2000 }], calc).kept.length === 1, "120*50-4000 = 2000 allowed");
assert(filterDiscrepanciesByInputAmounts([{ differenceIls: 8500 }], calc).kept.length === 1, "8.5% of 100000 allowed");
assert(filterDiscrepanciesByInputAmounts([{ differenceIls: 2000.6 }], calc).kept.length === 1, "within 1 ILS rounding");
assert(filterDiscrepanciesByInputAmounts([{ differenceIls: 123457 }], calc).dropped === 1, "unrelated amount still dropped");

// 10. Any dropped row -> needs_manual_review with the partial message
{
  const realFetch2 = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify({ contractTerms: { keyClauses: [] }, timeline: [], discrepancies: [{ id: "a", title: "x", differenceIls: 1000 }, { id: "b", title: "y", differenceIls: 88888 }] }) }] }), { status: 200 })) as any;
  try {
    const r = await matchContractWithActuals("הסכם עמלה", "חודש,מחזור\nינואר,1000", "agent_distribution", { ANTHROPIC_API_KEY: "x" } as any);
    assert(r.discrepancies.length === 1, "grounded row kept, invented dropped");
    assert(r.status === "needs_manual_review", "partial drop: needs_manual_review");
    assert(r.statusMessage === "חלק מהממצאים דורשים בדיקה ידנית לפני מסירה.", "partial message");
  } finally {
    globalThis.fetch = realFetch2;
  }
}
