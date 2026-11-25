import assert from "node:assert/strict";
import { inflateRawSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { formToCvData, extractExecutiveKeyAchievements } from "./cv-form-to-model.ts";
import {
  EXECUTIVE_TEMPLATE_IDS,
  computeA4FitScale,
  formatMetricValueBidi,
  renderCvHtml,
  resolveExecutiveKeyAchievements,
} from "./cv-templates.ts";
import { cvToDocx } from "./cv-docx.ts";
import type { CvData } from "./cv-model.ts";

/** Helper to extract word/document.xml from a .docx Uint8Array (PKZIP buffer). */
function extractDocxXml(buf: Uint8Array): string {
  const b = Buffer.from(buf);
  let offset = 0;
  while (offset + 30 <= b.length) {
    const sig = b.readUInt32LE(offset);
    if (sig !== 0x04034b50) break;
    const compression = b.readUInt16LE(offset + 8);
    const compSize = b.readUInt32LE(offset + 18);
    const nameLen = b.readUInt16LE(offset + 26);
    const extraLen = b.readUInt16LE(offset + 28);
    const name = b.subarray(offset + 30, offset + 30 + nameLen).toString("utf8");
    const dataStart = offset + 30 + nameLen + extraLen;
    const data = b.subarray(dataStart, dataStart + compSize);
    if (name === "word/document.xml") {
      return (compression === 0 ? data : inflateRawSync(data)).toString("utf8");
    }
    offset = dataStart + compSize;
  }
  throw new Error("word/document.xml not found in docx");
}

// ============================================================================
// TC-01: Mobile Grid Layout (< 600px) & Print Single-Row CSS Rules
// ============================================================================
{
  const cv = formToCvData(
    (k) =>
      ({
        name: "רון כהן",
        desiredRole: "סמנכ״ל מכירות",
        standoutQualities: "מנהל מסחרי בכיר.",
        annualRevenueManaged: "50M ₪",
        teamSizeManaged: "35 עובדים",
        targetAchievementPct: "115%",
        tradeAgreementsExp: "6 רשתות",
      })[k] ?? "",
    [{ workplace: "חברת א", roleTitle: "סמנכ״ל", company: "", fromYear: "2020", toYear: "היום", industry: "", description: "", achievements: "" }],
    "executive",
  );
  const html = renderCvHtml(cv, { template: "executive" });
  assert.ok(
    html.includes("@media screen and (max-width: 600px)") && html.includes("grid-template-columns: repeat(2, 1fr); gap: 8px"),
    "TC-01: mobile <=600px switches .key-achievements-container to a 2x2 grid with 8px gap",
  );
  assert.ok(
    html.includes("@media print") && html.includes("flex-direction: row !important"),
    "TC-01: print always enforces single horizontal row",
  );

  const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
  const formSrc = readFileSync(join(root, "src/components/CvPolishForm.astro"), "utf8");
  assert.ok(formSrc.includes('name="annualRevenueManaged"'), "TC-01: Step 2 has P&L metric field");
  assert.ok(formSrc.includes('name="teamSizeManaged"'), "TC-01: Step 2 has Team metric field");
  assert.ok(formSrc.includes('id="cvp-exec-target"'), "TC-01: Step 2 has Executive Target Achievement metric field");
  assert.ok(formSrc.includes('name="tradeAgreementsExp"'), "TC-01: Step 2 has Trade Agreements metric field");
}

// ============================================================================
// TC-02: Bidi & Multilingual Directionality Protection (RTL / LTR / Mixed)
// ============================================================================
{
  const pnlBidi = formatMetricValueBidi("50M ₪");
  assert.equal(pnlBidi.dir, "ltr", "TC-02: '50M ₪' uses LTR isolation so ₪ does not flip to the left");
  assert.equal(pnlBidi.html, '<bdi dir="ltr">50M ₪</bdi>');

  const targetBidi = formatMetricValueBidi("115% Target");
  assert.equal(targetBidi.dir, "ltr", "TC-02: '115% Target' uses LTR isolation");

  const heTeamBidi = formatMetricValueBidi("35 עובדים");
  assert.equal(heTeamBidi.dir, "rtl", "TC-02: Hebrew '35 עובדים' uses RTL isolation");

  const arTeamBidi = formatMetricValueBidi("35 موظف");
  assert.equal(arTeamBidi.dir, "rtl", "TC-02: Arabic '35 موظف' uses RTL isolation");

  for (const lang of ["he", "ar", "en"] as const) {
    const metrics = extractExecutiveKeyAchievements(
      (k) => ({ metric_pnl: "50M ₪", metric_team: lang === "en" ? "35 Reps" : lang === "ar" ? "35 موظف" : "35 עובדים", metric_targets: "115%" })[k] ?? "",
      lang,
    );
    assert.equal(metrics.length, 3, `TC-02: 3 metrics extracted for ${lang}`);
  }
}

// ============================================================================
// TC-03: 5 Executive Templates Matrix & Hot-Swapping Consistency
// ============================================================================
{
  assert.deepEqual(
    EXECUTIVE_TEMPLATE_IDS,
    ["executive", "boardroom", "summit", "ledger", "atlas"],
    "TC-03: exact 5 executive templates supported",
  );

  const cv = formToCvData(
    (k) =>
      ({
        name: "אלון ברק",
        desiredRole: "מנכ״ל / CEO",
        standoutQualities: "מנכ״ל עם ניסיון בהובלת חברות תעשייה ומסחר.",
        metric_pnl: "50M ₪",
        metric_team: "35 עובדים",
        metric_targets: "115%",
        metric_agreements: "6 רשתות",
      })[k] ?? "",
    [{ workplace: "קבוצת ברק", roleTitle: "מנכ״ל", company: "", fromYear: "2019", toYear: "היום", industry: "תעשייה", description: "ניהול P&L מלא", achievements: "צמיחה דו-ספרתית" }],
    "executive",
  );

  assert.equal(cv.keyAchievements?.length, 4, "TC-03: all 4 executive metrics populated");

  for (const template of EXECUTIVE_TEMPLATE_IDS) {
    const html = renderCvHtml(cv, { template });
    assert.ok(html.includes('class="key-achievements-container"'), `TC-03: ${template} renders .key-achievements-container`);
    assert.equal(html.split('class="achievement-card"').length - 1, 4, `TC-03: ${template} renders all 4 achievement cards`);
    for (const val of ["50M ₪", "35 עובדים", "115%", "6 רשתות"]) {
      assert.ok(html.includes(val), `TC-03: ${template} preserves metric value ${val}`);
    }
    // Verify placement: Key Achievements strip is directly after .summary and before .body (work experience)
    const summaryIdx = html.indexOf('class="summary"');
    const stripIdx = html.indexOf('class="key-achievements-container"');
    const bodyIdx = html.indexOf('class="body"');
    assert.ok(summaryIdx < stripIdx && stripIdx < bodyIdx, `TC-03: ${template} places strip between summary and work experience`);
  }

  // Verify specific template CSS rules from Section 4
  const execHtml = renderCvHtml(cv, { template: "executive" });
  assert.ok(execHtml.includes("border: 1px solid var(--accent)"), "TC-03: executive template uses thin burgundy border");

  const boardHtml = renderCvHtml(cv, { template: "boardroom" });
  assert.ok(boardHtml.includes("border: 2px solid var(--amber-gold)"), "TC-03: boardroom template uses 2px gold border");

  const summitHtml = renderCvHtml(cv, { template: "summit" });
  assert.ok(summitHtml.includes("background-color: var(--navy)"), "TC-03: summit template uses dark navy strip");

  const ledgerHtml = renderCvHtml(cv, { template: "ledger" });
  assert.ok(
    ledgerHtml.includes("background: transparent; border-top: 1px solid var(--amber-gold); border-bottom: 1px solid var(--amber-gold); border-inline: 0"),
    "TC-03: ledger template uses transparent background and top/bottom gold borders only",
  );

  const atlasHtml = renderCvHtml(cv, { template: "atlas" });
  assert.ok(atlasHtml.includes("justify-content: center; text-align: center"), "TC-03: atlas template centers the achievement strip");
}

// ============================================================================
// TC-04: A4 Page Boundary Computation (1123px) & Stepped Scale-Down
// ============================================================================
{
  assert.deepEqual(computeA4FitScale(1050, 1123), { scale: 1, scalePct: 100, overflowWarning: false }, "TC-04: fits at 100%");
  assert.deepEqual(computeA4FitScale(1180, 1123), { scale: 0.94, scalePct: 94, overflowWarning: false }, "TC-04: steps down to 94%");
  assert.deepEqual(computeA4FitScale(1260, 1123), { scale: 0.88, scalePct: 88, overflowWarning: false }, "TC-04: steps down to 88%");
  assert.deepEqual(computeA4FitScale(1350, 1123), { scale: 0.88, scalePct: 88, overflowWarning: true }, "TC-04: triggers Page Overflow Warning above 88% capacity");
}

// ============================================================================
// TC-05: Conditional Rendering (< 2 vs >= 2 Metrics), Zero Whitespace & Zero Hallucination
// ============================================================================
{
  // Case A: 0 metrics entered
  const cvZero = formToCvData(
    (k) => ({ name: "יעל לוי", desiredRole: "סמנכ״לית תפעול", standoutQualities: "ניסיון רב בתפעול." })[k] ?? "",
    [{ workplace: "חברת ב", roleTitle: "סמנכ״לית", company: "", fromYear: "2021", toYear: "היום", industry: "", description: "", achievements: "" }],
    "executive",
  );
  assert.equal(cvZero.keyAchievements?.length, 0, "TC-05: 0 metrics -> empty keyAchievements");
  assert.equal(cvZero.achievements?.length, 0, "TC-05: 0 metrics -> no invented achievements");

  // Case B: Only 1 metric entered (below threshold of 2)
  const cvOne = formToCvData(
    (k) => ({ name: "יעל לוי", desiredRole: "סמנכ״לית תפעול", standoutQualities: "ניסיון רב בתפעול.", annualRevenueManaged: "50M ₪" })[k] ?? "",
    [{ workplace: "חברת ב", roleTitle: "סמנכ״לית", company: "", fromYear: "2021", toYear: "היום", industry: "", description: "", achievements: "" }],
    "executive",
  );
  assert.equal(cvOne.keyAchievements?.length, 0, "TC-05: 1 metric (< 2 threshold) -> collapses keyAchievements to []");
  assert.equal(resolveExecutiveKeyAchievements(cvOne).length, 0, "TC-05: resolveExecutiveKeyAchievements returns [] for 1 metric");

  for (const template of EXECUTIVE_TEMPLATE_IDS) {
    const htmlZero = renderCvHtml(cvZero, { template });
    const htmlOne = renderCvHtml(cvOne, { template });
    assert.ok(!htmlZero.includes('<div class="key-achievements-container">') && !htmlZero.includes('<section class="achv'), `TC-05: ${template} completely unmounts strip on 0 metrics (Zero Whitespace)`);
    assert.ok(!htmlOne.includes('<div class="key-achievements-container">') && !htmlOne.includes('<section class="achv'), `TC-05: ${template} completely unmounts strip on 1 metric (Zero Whitespace)`);
    // Summary is followed immediately by .body without any .achv node between them
    assert.ok(htmlOne.includes('</p>\n<div class="body">'), `TC-05: ${template} has zero dead elements between .summary and .body`);
  }

  // Case C: 2 metrics entered (meets threshold >= 2)
  const cvTwo = formToCvData(
    (k) =>
      ({
        name: "יעל לוי",
        desiredRole: "סמנכ״לית תפעול",
        standoutQualities: "ניסיון רב בתפעול.",
        annualRevenueManaged: "50M ₪",
        teamSizeManaged: "35 עובדים",
      })[k] ?? "",
    [{ workplace: "חברת ב", roleTitle: "סמנכ״לית", company: "", fromYear: "2021", toYear: "היום", industry: "", description: "", achievements: "" }],
    "executive",
  );
  assert.equal(cvTwo.keyAchievements?.length, 2, "TC-05: 2 metrics meets threshold and renders 2 cards");
  const htmlTwo = renderCvHtml(cvTwo, { template: "executive" });
  assert.equal(htmlTwo.split('class="achievement-card"').length - 1, 2, "TC-05: 2 cards rendered when 2 metrics entered");
}

// ============================================================================
// TC-06: Dual Export .docx OpenXML ATS Compliance (w:tbl, Zero w:txbx, Linear Order)
// ============================================================================
{
  const cvExec: CvData = formToCvData(
    (k) =>
      ({
        name: "דוד מזרחי",
        desiredRole: "סמנכ״ל סחר ומכירות",
        standoutQualities: "הובלת מערכי סחר קמעונאיים.",
        annualRevenueManaged: "50M ₪",
        teamSizeManaged: "35 עובדים",
        targetAchievementPct: "115%",
        tradeAgreementsExp: "6 רשתות",
      })[k] ?? "",
    [{ workplace: "רשת א", roleTitle: "סמנכ״ל סחר", company: "", fromYear: "2018", toYear: "היום", industry: "קמעונאות", description: "ניהול סחר", achievements: "שיפור רווחיות" }],
    "executive",
  );

  const docxBytes = await cvToDocx(cvExec);
  const xml = extractDocxXml(docxBytes);

  // 1. Clean OpenXML table (w:tbl) with 1 row (w:tr) and 4 cells (w:tc)
  assert.ok(xml.includes("<w:tbl>"), "TC-06: .docx contains standard OpenXML <w:tbl>");
  assert.equal(xml.split("<w:tc>").length - 1, 4, "TC-06: .docx table has 4 <w:tc> cells for the 4 metrics");

  // 2. Strict ban on floating text boxes (w:txbx / v:textbox)
  assert.ok(!xml.includes("w:txbx") && !xml.includes("v:textbox"), "TC-06: .docx has zero floating text boxes (100% ATS compliant)");

  // 3. Linear reading order inside each cell: Metric Value precedes Metric Label
  const pnlValIdx = xml.indexOf("50M ₪");
  const pnlLblIdx = xml.indexOf("מחזור שנתי מנוהל");
  assert.ok(pnlValIdx > 0 && pnlLblIdx > pnlValIdx, "TC-06: Metric Value '50M ₪' precedes Metric Label 'מחזור שנתי מנוהל' in linear XML stream");

  const teamValIdx = xml.indexOf("35 עובדים");
  const teamLblIdx = xml.indexOf("צוות מנוהל");
  assert.ok(teamValIdx > 0 && teamLblIdx > teamValIdx, "TC-06: Metric Value '35 עובדים' precedes Metric Label 'צוות מנוהל' in linear XML stream");

  // 4. When < 2 metrics exist, no Key Achievements table is emitted in .docx
  const cvOneMetric = formToCvData(
    (k) => ({ name: "דוד מזרחי", desiredRole: "סמנכ״ל", standoutQualities: "תקציר", annualRevenueManaged: "50M ₪" })[k] ?? "",
    [],
    "executive",
  );
  const xmlNoStrip = extractDocxXml(await cvToDocx(cvOneMetric));
  assert.ok(!xmlNoStrip.includes("<w:tbl>"), "TC-06: .docx omits <w:tbl> when fewer than 2 metrics are provided");
}

console.log("cv-key-achievements (TC-01..TC-06) ok");
