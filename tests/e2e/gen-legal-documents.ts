/**
 * Builds the legal deliverables from realistic Hebrew input through the site's own renderers
 * (small claim draft with the official-form page, GoReady report, driver-shield letter) and writes
 * them as HTML, for print-to-PDF and file checks. Usage:
 *   node --experimental-strip-types --import <test-resolve-hook> tests/e2e/gen-legal-documents.ts <outDir>
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { ruleBasedSelfAuthoredDraft, renderSelfAuthoredBody, SELF_AUTHORED_CSS } from "../../src/lib/self-authored-claim.ts";
import { renderGoReadyReportPage } from "../../src/lib/goready-report-html.ts";
import { generateRuleBasedGoReadyAnalysis } from "../../src/lib/goready-ai-analysis.ts";
import { buildDriverShieldLetterHtml } from "../../src/lib/driver-shield-report.ts";

const out = process.argv[2] || "tests/e2e/docs";
mkdirSync(out, { recursive: true });
// Site-absolute font URLs (/fonts/...) point at public/ so a file:// print uses the real Heebo.
const FONTS = new URL("../../public/fonts/", import.meta.url).href;
const local = (html: string) => html.replaceAll("url(/fonts/", `url(${FONTS}`);
const page = (title: string, css: string, body: string) =>
  local(`<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>${title}</title><style>@font-face{font-family:Heebo;font-weight:300 900;src:url(/fonts/heebo/heebo-hebrew.woff2) format("woff2")}${css}</style></head><body style="margin:0">${body}</body></html>`);

const story = `ביום 3.9.2026 הזמנתי מהנתבעת ספה תלת-מושבית במחיר 4,200 ₪, ושילמתי מקדמה של 2,400 ₪.
הנתבעת התחייבה בכתב לספק את הספה עד 1.10.2026.
הספה לא סופקה. פניתי לנתבעת בוואטסאפ ביום 5.10.2026 וביום 12.10.2026 ולא קיבלתי תשובה.
ביום 20.10.2026 שלחתי מכתב התראה ובו ביטלתי את העסקה ודרשתי את החזר המקדמה.
עד היום לא הוחזר לי הכסף. אני תובעת את החזר המקדמה, 2,400 ₪, ועוד 600 ₪ על עוגמת נפש וזמן שהשקעתי.`;
const draft = ruleBasedSelfAuthoredDraft("plaintiff", story, { claimAmount: 3000 });
const claim = renderSelfAuthoredBody(draft, {
  customerName: "דנה כהן-לוי",
  legalNoticeHtml: "<p>הבהרה: כלי טכנולוגי לשירות עצמי. אינו ייעוץ משפטי.</p>",
  form: { plaintiffName: "דנה כהן-לוי", plaintiffCity: "ראשון לציון", plaintiffPhone: "052-3456781", plaintiffEmail: "dana@example.com", defendantName: "רהיטי הבית בע״מ", defendantCity: "חולון", claimAmount: 3000 },
});
writeFileSync(join(out, "small-claim.html"), page("כתב תביעה קטנה", SELF_AUTHORED_CSS, claim));

const analysis = generateRuleBasedGoReadyAnalysis([{ filename: "צילום-הנזק.jpg", mimeType: "image/jpeg" }, { filename: "הזמנה.pdf", mimeType: "application/pdf" }], story);
writeFileSync(join(out, "goready-report.html"), local(renderGoReadyReportPage({
  serviceRequestId: "e2e-goready-1", contactName: "דנה כהן-לוי", contactEmail: "dana@example.com", contactPhone: "052-3456781",
  createdAt: "2026-11-06T08:00:00Z", freeText: story, analysis,
  files: [{ filename: "צילום-הנזק.jpg", mimeType: "image/jpeg", size: 240000 }, { filename: "הזמנה.pdf", mimeType: "application/pdf", size: 81000 }],
  claimAmount: 3000, documentKind: "goready",
})));

const letter = `לכבוד: מחלקת התביעות, משטרת ישראל, מרכז שירות לאזרח – דוחות תעבורה
הנדון: בקשה להישפט / ביטול דוח מס׳ 41-2233445 מיום 14.10.2026

1. ביום 14.10.2026 נרשם לי דוח על נסיעה במהירות 92 קמ״ש בכביש 4, ליד מחלף גהה.
2. במועד הרלוונטי הרכב לא היה בשימושי: הוא היה במוסך "גרין מוטורס" בראשון לציון, כפי שעולה מחשבונית התיקון המצורפת.
3. לאור האמור, אבקש לבטל את הדוח, ולחלופין לאפשר לי להישפט.

בכבוד רב,
דנה כהן-לוי`;
writeFileSync(join(out, "driver-shield-letter.html"), page("מגן נהג", "body{font-family:Heebo,Arial,sans-serif;padding:24px}", buildDriverShieldLetterHtml({ name: "דנה כהן-לוי", letter, channels: [], ticketType: "police", pointsNote: "4 נקודות" })));
console.log(JSON.stringify(["small-claim.html", "goready-report.html", "driver-shield-letter.html"]));
