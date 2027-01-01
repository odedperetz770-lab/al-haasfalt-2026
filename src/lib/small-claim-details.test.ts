// What the customer fills in step 1 of the small claim must be in the document (bug of 28.12.2026).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { appendClaimDetails, readClaimDetails } from "./small-claim-details.ts";
import { renderSelfAuthoredBody, ruleBasedSelfAuthoredDraft, selfAuthoredPrompt } from "./self-authored-claim.ts";

const typed: Record<string, string> = { "sc-p-id": "ID-A", "sc-p-address": "רחוב א 1, עיר א", "sc-d-id": "ID-B", "sc-d-address": "רחוב ב 2, עיר ב", "sc-d-phone": "PHONE-B", "sc-incident-date": "DATE-1", "sc-court-city": "עיר ג" };
const data = new FormData();
appendClaimDetails(data, { getElementById: (id: string) => (id in typed ? { value: ` ${typed[id]} ` } : null) } as any);
const details = readClaimDetails(data);
assert.deepEqual(details, { plaintiffId: "ID-A", plaintiffAddress: "רחוב א 1, עיר א", defendantId: "ID-B", defendantAddress: "רחוב ב 2, עיר ב", defendantPhone: "PHONE-B", incidentDate: "DATE-1", courtCity: "עיר ג" });

const facts = { myCity: "עיר א", opposingPartyCity: "עיר ב", claimAmount: 2400 };
const draft = ruleBasedSelfAuthoredDraft("plaintiff", "הזמנתי ארון. הארון לא הגיע.", facts);
const page = (form: object) => renderSelfAuthoredBody(draft, { customerName: "צד א", legalNoticeHtml: "", form });
const html = page({ ...details, plaintiffName: "צד א", plaintiffCity: "עיר א", defendantName: "צד ב", defendantCity: "עיר ב", claimAmount: 2400 });
for (const v of Object.values(details)) assert.ok(html.includes(v), `missing from the document: ${v}`);
assert.ok(!html.includes("(רחוב ומספר)"), "a full address leaves no blank for the street");

const empty = page({ plaintiffName: "צד א", plaintiffCity: "עיר א" });
assert.ok(empty.includes("(רחוב ומספר)") && empty.includes("מספר זהות"), "without them the blanks stay");
assert.ok(!selfAuthoredPrompt("plaintiff", "x", facts).includes("ID-A"), "the ID number is not sent to the AI");
assert.ok(!/[<>\n]/.test(readClaimDetails(new Map([["plaintiffId", "<b>1\n2"]]) as any).plaintiffId!), "no markup or line breaks");

// Both pages send them, and the server stores and prints them.
for (const f of ["src/pages/services/small-claim-filing.astro", "src/pages/ar/services/small-claim-filing.astro"]) assert.ok(readFileSync(f, "utf8").includes("appendClaimDetails(formData)"), f);
const server = readFileSync("src/worker.ts", "utf8");
assert.ok(server.includes("readClaimDetails(form)") && server.includes("...(payload.claimDetails ?? {})"));
console.log("small claim details: ok");
