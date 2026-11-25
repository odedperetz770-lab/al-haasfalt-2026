import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  normalizeDriverShieldSubmission,
  resolveSubmittedTrack,
  resolveTicketTrack,
  reconcileTicketType,
  offenseTrack,
  OFFENSE_OPTIONS,
  REQUEST_TYPE_OPTIONS,
  POLICE_AUTHORITY,
} from "./driver-shield-track.ts";
import { draftDriverAppealLetter } from "./driver-shield-letter.ts";
import type { DriverShieldTicketAnalysis } from "./driver-shield-ocr.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// --- Track routing ---
assert(resolveSubmittedTrack("municipal", "speed") === "municipal", "explicit pick wins over offense");
assert(resolveSubmittedTrack("police", "red_white") === "police", "explicit police pick wins");
assert(resolveSubmittedTrack(undefined, "red_white") === "municipal", "old client: parking offense -> municipal");
assert(resolveSubmittedTrack("", "loading") === "municipal", "old client: loading -> municipal");
assert(resolveSubmittedTrack(undefined, "speed") === "police", "old client: speed -> police");
assert(resolveSubmittedTrack("bogus", "") === "police", "unknown track defaults to police");

// Every offense belongs to exactly one track.
const police = new Set(OFFENSE_OPTIONS.police.map((o) => o.value));
assert(OFFENSE_OPTIONS.municipal.every((o) => !police.has(o.value)), "no offense in both tracks");
assert(offenseTrack("bus_lane") === "police" && offenseTrack("no_ticket") === "municipal", "offenseTrack");
assert(offenseTrack("other") === null && offenseTrack("") === null, "shared offense values");

// --- Police submission: municipal leftovers are dropped ---
const p = normalizeDriverShieldSubmission({
  appealTrack: "police",
  ticketTypeHint: "red_white", // municipal offense from a stale autosave
  requestType: "be_tried",
  authorityHint: "עיריית תל אביב-יפו",
  demeritPointsHint: "4",
  policeNoticeKind: "summons",
  incidentContext: "b2b_unloading",
  commercialDeliveryProof: true,
  paidViaApp: true,
  validPermit: "on",
  driverLicenseYears: "12",
});
assert(p.track === "police", "police track");
assert(p.ticketTypeHint === "", "municipal offense dropped on police track");
assert(p.authorityHint === POLICE_AUTHORITY, "police authority forced");
assert(p.requestType === "be_tried", "police request type kept");
assert(p.demeritPointsHint === 4, "points kept on police");
assert(p.policeNoticeKind === "summons", "notice kind kept");
assert(!p.commercialDeliveryProof && !p.paidViaApp && !p.validPermit && p.incidentContext === "", "parking fields dropped on police");
assert(p.driverLicenseYears === "12", "license years kept on police");
assert(normalizeDriverShieldSubmission({ appealTrack: "police", demeritPointsHint: "" }).demeritPointsHint === undefined, "empty points = unknown");
assert(normalizeDriverShieldSubmission({ appealTrack: "police", policeNoticeKind: "x" }).policeNoticeKind === "", "bad notice kind dropped");

// --- Municipal submission: police leftovers are dropped ---
const m = normalizeDriverShieldSubmission({
  appealTrack: "municipal",
  ticketTypeHint: "speed", // police offense
  requestType: "cancel",
  authorityHint: "משטרת ישראל",
  demeritPointsHint: "6",
  policeNoticeKind: "summons",
  incidentContext: "in_vehicle",
  commercialDeliveryProof: "on",
  paidViaApp: true,
  driverLicenseYears: "12",
});
assert(m.track === "municipal", "municipal track");
assert(m.ticketTypeHint === "", "police offense dropped on municipal track");
assert(m.authorityHint === "", "police authority dropped on municipal track");
assert(m.demeritPointsHint === undefined, "no points on municipal");
assert(m.policeNoticeKind === "" && m.driverLicenseYears === "", "police-only fields dropped");
assert(m.incidentContext === "in_vehicle" && m.commercialDeliveryProof && m.paidViaApp && !m.validPermit, "parking fields kept");
assert(m.requestType === "cancel", "municipal request type kept");
const m2 = normalizeDriverShieldSubmission({ appealTrack: "municipal", ticketTypeHint: "loading", authorityHint: "עיריית חיפה", requestType: "transfer" });
assert(m2.ticketTypeHint === "loading" && m2.authorityHint === "עיריית חיפה", "municipal values kept");
assert(m2.requestType === "", "unknown request type dropped");
assert(normalizeDriverShieldSubmission({ appealTrack: "municipal", ticketTypeHint: "other" }).ticketTypeHint === "other", "other is valid on both");
assert(REQUEST_TYPE_OPTIONS.police.length === 2 && REQUEST_TYPE_OPTIONS.municipal.length === 2, "two request types per track");

// --- Post-payment resolution against OCR ---
assert(resolveTicketTrack({ chosen: "municipal", ocrType: "police", ocrConfident: false }).track === "municipal", "failed OCR keeps the driver's pick");
const mis = resolveTicketTrack({ chosen: "municipal", ocrType: "police", ocrConfident: true });
assert(mis.track === "police" && mis.mismatch, "confident OCR wins and flags mismatch");
assert(!resolveTicketTrack({ chosen: "police", ocrType: "police", ocrConfident: true }).mismatch, "agreeing OCR: no mismatch");

// --- Letter differs by track ---
const base: DriverShieldTicketAnalysis = {
  ticket_number: "555",
  ticket_type: "police",
  issuing_authority: "משטרת ישראל",
  incident_date: "",
  incident_time: "",
  incident_location: "",
  offense_type: "מהירות",
  penalty_amount: 750,
  points_assigned: 8,
  measuring_device: "",
  ticket_description: "",
  procedural_flaws: [],
};
const policeLetter = draftDriverAppealLetter({ name: "בדיקה", analysis: base, requestType: "be_tried", policeNoticeKind: "fine_notice", licenseYears: "10", vehiclePlate: "1234567", paidViaApp: true });
assert(policeLetter.includes("הנדון: בקשה להישפט — דוח מספר 555, רכב מספר 1234567"), "police subject by request type");
assert(policeLetter.includes("נקודות: 8") && policeLetter.includes("תקנה 544"), "police letter keeps points");
assert(policeLetter.includes("ברירת קנס") && policeLetter.includes("ותק רישיון"), "police-only lines");
assert(!policeLetter.includes("באפליקציה"), "parking line never on a police letter");

const muniLetter = draftDriverAppealLetter({
  name: "בדיקה",
  analysis: { ...base, ticket_type: "municipal", issuing_authority: "עיריית חיפה", points_assigned: 0 },
  requestType: "cancel",
  paidViaApp: true,
  commercialDeliveryProof: true,
  licenseYears: "10",
  policeNoticeKind: "summons",
});
assert(muniLetter.includes("לכבוד עיריית חיפה"), "municipal addressee");
assert(muniLetter.includes("הנדון: בקשה לביטול דוח — דוח מספר 555"), "municipal subject");
assert(!muniLetter.includes("נקודות") && !muniLetter.includes("תקנה 544"), "no points on a municipal letter");
assert(muniLetter.includes("באפליקציה") && muniLetter.includes("פריקה/טעינה"), "parking lines on municipal");
assert(!muniLetter.includes("ותק רישיון") && !muniLetter.includes("הזמנה לדין"), "police-only lines never on municipal");
assert(!muniLetter.includes("\n\n\n"), "no empty gaps from skipped lines");

// Old rows (before the split) still draft: no requestType -> original generic subject.
const legacy = draftDriverAppealLetter({ name: "בדיקה", analysis: base });
assert(legacy.includes("הנדון: בקשה לבחינה מחדש / ביטול דוח — דוח מספר 555"), "legacy subject unchanged");

// --- Page wiring ---
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const page = readFileSync(join(root, "pages/services/driver-shield.astro"), "utf8");
assert(page.includes('data-track-fieldset="police"') && page.includes('data-track-fieldset="municipal"'), "one fieldset per track");
assert((page.match(/data-track-fieldset="[a-z]+"[^>]*disabled/g) || []).length >= 3, "track fieldsets start disabled until a pick");
assert(page.includes('id="appealTrack" value=""'), "no default track");
assert(page.includes('id="upload-section" class="hidden'), "form hidden until a track is picked");
assert(page.includes("onlyChannel"), "submission guide locked to the track");

// X3 stage 5: section_change only while the flag is live, otherwise it reads as cancel.
const rt = (track: string, requestType: string, live?: boolean) =>
  (live === undefined ? normalizeDriverShieldSubmission({ appealTrack: track, requestType }) : normalizeDriverShieldSubmission({ appealTrack: track, requestType }, live)).requestType;
assert(rt("police", "section_change", true) === "section_change", "police section_change when live");
assert(rt("municipal", "section_change", true) === "section_change", "municipal section_change when live");
assert(rt("police", "section_change", false) === "cancel", "flag off falls back to cancel");
assert(rt("police", "section_change") === "section_change", "default flag is on (Oded approved 30.10.2026)");
assert(rt("police", "be_tried", true) === "be_tried", "existing types unchanged");
assert(rt("police", "junk", true) === "", "unknown stays empty");
assert(!REQUEST_TYPE_OPTIONS.police.some((o) => o.value === "section_change"), "the old option lists are untouched");

console.log("driver-shield-track tests passed");

// The authority printed on the ticket wins over a contradicting label from the reader.
assert(reconcileTicketType("municipal", "משטרת ישראל - מרכז פיקוח נהגים") === "police", "police authority beats a municipal label");
assert(reconcileTicketType("police", "עיריית תל אביב-יפו") === "municipal", "municipal authority beats a police label");
assert(reconcileTicketType("municipal", "מועצה אזורית גזר") === "municipal", "consistent municipal stays");
assert(reconcileTicketType("police", "לא צוין בדוח") === "police", "unclear authority keeps the label");
assert(reconcileTicketType(undefined, "לא צוין בדוח") === undefined, "nothing read stays unconfident");
assert(reconcileTicketType("municipal", "משטרות ישראל - מרכז פנויות נהגים") === "police", "a slightly misread police authority still resolves to police");
