// X4 stage 8: disclaimers, file footer notice, driver transfer route, venue basis, catalog ceiling.
import assert from "node:assert/strict";
import fs from "node:fs";
import JSZip from "jszip";
import { SERVICE_START_NOTICE, FILE_FOOTER_NOTICE, SELF_HELP_ACK_TEXT as ACK } from "../content/disclaimers.ts";
import { SELF_HELP_ACK_TEXT } from "./self-help.ts";
import { blocksToDocx, blocksToPdf } from "./doc-render.ts";
import { isLegalDeliveryPath, withPrintFooter } from "./delivery-document.ts";
import { draftPdfDocument } from "./draft-pdf.ts";
import { REQUEST_TYPE_OPTIONS, DRIVER_TRANSFER_OPTION, normalizeDriverShieldSubmission, validateDriverTransferFields } from "./driver-shield-track.ts";
import { DRIVER_TRANSFER_LIVE } from "./driver-shield-pending.ts";
import { draftDriverAppealLetter } from "./driver-shield-letter.ts";
import { buildDriverShieldLetterHtml } from "./driver-shield-report.ts";
import { parseVenueBasis, venueBasisLine } from "./small-claim-generator.ts";
import { SITE_CATALOG } from "./ai-agents/site-catalog.ts";

assert.equal(FILE_FOOTER_NOTICE, "מסמך זה הופק כטיוטה לעיון ולשימוש עצמי בלבד באמצעות כלי עזר טכנולוגי (Self-Help) על בסיס הנתונים שהזין המשתמש. המסמך אינו מהווה ייעוץ משפטי, חוות דעת משפטית או תחליף לייצוג בידי עורך דין.");
assert.equal(SELF_HELP_ACK_TEXT, ACK);

// Lock 2: Word footer + PDF + print footer.
const blocks = [{ t: "h1" as const, s: "כותרת" }, { t: "p" as const, s: "גוף" }];
const docx = await blocksToDocx(blocks, { title: "t", notice: FILE_FOOTER_NOTICE });
const zip = await JSZip.loadAsync(docx);
const footers = await Promise.all(Object.keys(zip.files).filter((n) => /word\/footer\d*\.xml$/.test(n)).map((n) => zip.file(n)!.async("string")));
assert.ok(footers.some((x) => x.includes("מסמך זה הופק כטיוטה לעיון ולשימוש עצמי")), "docx footer carries the notice");
const plain = await JSZip.loadAsync(await blocksToDocx(blocks, { title: "t" }));
const plainFooters = await Promise.all(Object.keys(plain.files).filter((n) => /word\/footer\d*\.xml$/.test(n)).map((n) => plain.file(n)!.async("string")));
assert.ok(plainFooters.some((x) => x.includes("מסמך זה הופק כטיוטה לעיון ולשימוש עצמי")), "hard footer present even without extra notice");
const font = (n: string) => fs.readFileSync(new URL(`../../public/fonts/${n}`, import.meta.url)).buffer;
const pdf = await blocksToPdf(blocks, { title: "t", notice: FILE_FOOTER_NOTICE }, { regular: font("LiberationSans-Regular.ttf"), bold: font("LiberationSans-Bold.ttf") });
assert.equal(new TextDecoder().decode(pdf.slice(0, 5)), "%PDF-");
assert.equal(isLegalDeliveryPath("/right-timing/view/" + "a".repeat(64)), false);
assert.equal(isLegalDeliveryPath("/small-claim-filing/report/" + "a".repeat(64)), true);
const printed = withPrintFooter("<html><body><p>x</p></body></html>", "a<b>&");
assert.ok(printed.includes("@bottom-center") && printed.includes('content:"a\\3C b>&"') && printed.indexOf("ah-file-footer") < printed.indexOf("</body>"), "print footer is an escaped @page margin box");
assert.ok(!withPrintFooter("<html><head></head><body></body></html>", 'x"</style>').includes('x"</style>'), "a quote or </style> in the notice cannot break out of the CSS string");
const draft = draftPdfDocument({ bodyHtml: "<p>x</p>", title: "t", lang: "he", stylesheets: [], fontCss: "" });
assert.ok(draft.includes(FILE_FOOTER_NOTICE), "free draft PDF carries the footer notice");

// Driver transfer route.
assert.equal(DRIVER_TRANSFER_LIVE, false);
assert.ok(!REQUEST_TYPE_OPTIONS.police.some((o) => o.value === "driver_transfer"), "not in the offered list while hidden");
assert.equal(DRIVER_TRANSFER_OPTION.label, "הסבת דוח לנהג אחר (בעלי ציים ומעסיקים) (תוך 90 יום)");
assert.equal(REQUEST_TYPE_OPTIONS.police[0].label, "בקשה לביטול דוח (תוך 30 יום)");
assert.equal(REQUEST_TYPE_OPTIONS.police[1].label, "בקשה להישפט (תוך 90 יום)");
assert.equal(REQUEST_TYPE_OPTIONS.municipal[0].label, "בקשה לביטול דוח לרשות (תוך 30 יום)");
const raw = { appealTrack: "police", requestType: "driver_transfer", actualDriverName: "דן", actualDriverId: "123456782", actualDriverAddress: "חיפה" };
const off = normalizeDriverShieldSubmission(raw);
assert.equal(off.requestType, "cancel");
assert.equal(off.actualDriverName + off.actualDriverId + off.actualDriverAddress, "");
const on = normalizeDriverShieldSubmission(raw, true, true);
assert.equal(on.requestType, "driver_transfer");
assert.equal(on.actualDriverId, "123456782");
assert.equal(normalizeDriverShieldSubmission({ ...raw, appealTrack: "municipal" }, true, true).requestType, "cancel", "police only");
assert.equal(validateDriverTransferFields({ actualDriverName: "דן", actualDriverId: "123456782", actualDriverAddress: "חיפה" }).ok, true);
assert.equal(validateDriverTransferFields({ actualDriverName: "דן", actualDriverId: "123456789", actualDriverAddress: "חיפה" }).ok, false, "bad check digit");
assert.equal(validateDriverTransferFields({ actualDriverName: "", actualDriverId: "123456782", actualDriverAddress: "חיפה" }).ok, false, "missing name");
const analysis = { ticket_number: "1", ticket_type: "police", issuing_authority: "משטרת ישראל", offense_type: "x", penalty_amount: 500, points_assigned: 0, procedural_flaws: [] } as never;
const letter = draftDriverAppealLetter({ name: "אבי", analysis, requestType: "driver_transfer", actualDriverName: "דן כהן", actualDriverId: "123456782", actualDriverAddress: "חיפה" });
assert.ok(letter.includes("בקשה לביטול הודעת תשלום קנס והסבתה לנוהג ברכב"));
assert.ok(letter.includes("נהג ברכב (או החזיק בו) דן כהן, ת״ז 123456782, מען חיפה."));
assert.ok(!letter.includes("המועד להגשת בקשה כזו"), "the letter carries no deadline line");
const dollar = draftDriverAppealLetter({ name: "אבי", analysis, requestType: "driver_transfer", actualDriverName: "$& דן", actualDriverId: "123456782", actualDriverAddress: "חיפה" });
assert.ok(dollar.includes("$& דן, ת״ז"), "replacement patterns in names are literal");
const html = buildDriverShieldLetterHtml({ name: "אבי", letter, channels: [], requestType: "driver_transfer" });
assert.ok(html.includes("בהסבת דוח לנהג אחר: מצרפים"));
assert.ok(html.includes("המועד להגשת בקשה כזו: בעל רכב שמבקש"), "deadline sits in the filing guide");
assert.ok(!buildDriverShieldLetterHtml({ name: "אבי", letter, channels: [] }).includes("בהסבת דוח לנהג אחר"));

// Venue basis: hidden while the rule is unverified.
assert.equal(parseVenueBasis("defendant"), undefined);
assert.equal(parseVenueBasis("defendant", [{ id: "small-claims-venue-rule", text: "t", source: "s", verified: true }]), "defendant");
assert.equal(parseVenueBasis("bogus", [{ id: "small-claims-venue-rule", text: "t", source: "s", verified: true }]), undefined);
const { generateSmallClaimDraft } = await import("./small-claim-generator.ts");
const gen = await generateSmallClaimDraft({ plaintiff: { fullName: "א", idNumber: "1", address: "x", phone: "1", email: "a@b.c" }, defendant: { fullName: "ב", address: "y" }, narrative: { story: "s" }, relief: { amountIls: 100, damagesBreakdown: "d" }, venueBasis: "property" } as never);
assert.ok(!gen.claimText.includes("הסמכות המקומית") && !gen.htmlContent.includes("הסמכות המקומית"), "generate endpoint is fact-gated too");
assert.equal(venueBasisLine("property"), "הסמכות המקומית: מקום הנכס");
assert.equal(venueBasisLine(undefined), null);

// Catalog ceiling.
assert.ok(SITE_CATALOG.find((e) => e.category === "small_claims")!.why.includes("עד 39,900 ₪"));

console.log("x4-stage8 tests ok");
