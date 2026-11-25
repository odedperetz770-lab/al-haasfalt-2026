import {
  parseCsvData,
  matchContractWithActuals,
  compileFinalGoReadyReport,
  handleGoReadyAnalyze,
  handleGoReadyCompileReport,
  GOREADY_DISCLAIMER_TEXT,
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
assert(matchResult.discrepancies.length > 0, "Found at least 1 discrepancy");
assert(matchResult.totalPotentialGapIls > 0, "Calculated positive potential gap");
assert(Array.isArray(matchResult.timeline), "Extracted timeline array");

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
