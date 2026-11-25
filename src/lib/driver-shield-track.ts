/**
 * Driver Shield (מגן נהג) has two fully separate tracks: a police traffic
 * ticket (משטרת ישראל / מפנ״א, points, traffic court) and a municipal ticket
 * (parking / by-laws, appeal to the issuing local authority, no points).
 *
 * This module is the single source of truth for which offense types,
 * request types and extra fields belong to which track. The page renders its
 * options from here, and the worker runs every submission through
 * normalizeDriverShieldSubmission so a field from the other track (a stale
 * autosave, an old cached page, a hand-made request) never leaks into the
 * letter. Every field added for the split is optional - rows submitted
 * before it simply lack them and keep reading as before.
 */

import { DRIVER_SHIELD_STAGE5_LIVE, DRIVER_TRANSFER_LIVE } from "./driver-shield-pending";
import { DRIVER_TRANSFER_COPY } from "../content/disclaimers";
import { verifiedFactValue } from "./legal-facts";
import { isValidIsraeliId } from "./field-validation";

export type DriverTrack = "police" | "municipal";

export const POLICE_AUTHORITY = "משטרת ישראל";

export const TRACK_LABELS: Record<DriverTrack, string> = {
  police: "דוח משטרה (תעבורה)",
  municipal: "דוח עירוני (חניה / רשות מקומית)",
};

export type ChoiceOption = { value: string; label: string; icon: string };

/** Offense types as the page has always listed them, split by the track they belong to. */
export const OFFENSE_OPTIONS: Record<DriverTrack, ChoiceOption[]> = {
  police: [
    { value: "speed", label: "מהירות (א-3 / דבורה / ממל״ז)", icon: "📸" },
    { value: "red_light", label: "מעבר ברמזור אדום", icon: "🚦" },
    { value: "phone", label: "שימוש בטלפון", icon: "📱" },
    { value: "bus_lane", label: "נת״צ (משטרה)", icon: "🚌" },
    { value: "sign", label: "אי-ציות לתמרור", icon: "⛔" },
    { value: "overtake", label: "עקיפה", icon: "🚙" },
    { value: "seatbelt", label: "אי-חגירת חגורה", icon: "🔒" },
    { value: "lane_change", label: "סטייה / החלפת נתיב", icon: "↔️" },
  ],
  municipal: [
    { value: "parking_municipal", label: "חניה עירונית", icon: "🅿️" },
    { value: "red_white", label: "חניה באדום-לבן", icon: "🟥" },
    { value: "loading", label: "פריקה וטעינה", icon: "📦" },
    { value: "no_ticket", label: "חניה ללא תשלום / תו", icon: "🎫" },
    { value: "no_stop", label: "עצירה / חניה במקום אסור", icon: "🚫" },
    { value: "sidewalk", label: "חניה על מדרכה", icon: "🚶" },
    { value: "disabled_parking", label: "חניית נכים", icon: "♿" },
  ],
};

/** "Not sure" and "other" are valid on both tracks. */
const SHARED_OFFENSE_VALUES = ["", "other"];

/**
 * What the driver asks for. Labels reuse the wording already on the site
 * (InteractiveSubmissionGuide, DriverShieldEssentials, the s.229 deadlines
 * note in driver-shield-authorities) - no new legal text.
 */
/** " (תוך N יום)" from a verified legal fact; no parenthesis when the number is not verified. */
function withinDays(factId: string): string {
  const days = verifiedFactValue<number>(factId);
  return days ? ` (תוך ${days} יום)` : "";
}

export const REQUEST_TYPE_OPTIONS: Record<DriverTrack, ChoiceOption[]> = {
  police: [
    { value: "cancel", label: `בקשה לביטול דוח${withinDays("traffic-cancel-request-days")}`, icon: "📝" },
    { value: "be_tried", label: `בקשה להישפט${withinDays("traffic-trial-request-days")}`, icon: "⚖️" },
  ],
  municipal: [
    { value: "cancel", label: `בקשה לביטול דוח לרשות${withinDays("traffic-cancel-request-days")}`, icon: "📝" },
    { value: "be_tried", label: `בקשה להישפט${withinDays("traffic-trial-request-days")}`, icon: "⚖️" },
  ],
};

/** Letter subject per request type; "" (not sure) keeps the original generic subject. */
export const REQUEST_TYPE_SUBJECT: Record<string, string> = {
  cancel: "בקשה לביטול דוח",
  be_tried: "בקשה להישפט",
  "": "בקשה לבחינה מחדש / ביטול דוח",
  driver_transfer: DRIVER_TRANSFER_COPY.subject,
};

/**
 * X3 stage 5: third route, "move the charge to a lighter section". Only offered and accepted
 * while DRIVER_SHIELD_STAGE5_LIVE is true. Wording approved by Oded on 30.10.2026.
 */
export const SECTION_CHANGE_COPY = {
  label: "הסבת סעיף",
  subject: "בקשה להסבת הסעיף שבו נרשמה העבירה",
};
export const SECTION_CHANGE_OPTION: ChoiceOption = { value: "section_change", label: SECTION_CHANGE_COPY.label, icon: "🔁" };

/**
 * X4 stage 8: fourth route, "move the report to the driver who actually drove" (police only, fleet owners and
 * employers). Offered and accepted only while DRIVER_TRANSFER_LIVE is true; wording awaits Oded (disclaimers.ts).
 */
export const DRIVER_TRANSFER_VALUE = "driver_transfer";
export const DRIVER_TRANSFER_OPTION: ChoiceOption = {
  value: DRIVER_TRANSFER_VALUE,
  label: `${DRIVER_TRANSFER_COPY.label}${withinDays("traffic-owner-transfer-days")}`,
  icon: "🚚",
};

export type DriverTransferFields = { actualDriverName: string; actualDriverId: string; actualDriverAddress: string };

/** Field lengths for the actual driver's details (the server caps, the form uses the same numbers). */
export const DRIVER_TRANSFER_MAX = { name: 100, id: 9, address: 160 };

/**
 * The actual driver's details for the transfer route: all three are required and the ID needs a valid
 * check digit. Returns the cleaned fields or a short Hebrew message.
 */
export function validateDriverTransferFields(input: { actualDriverName?: unknown; actualDriverId?: unknown; actualDriverAddress?: unknown }): { ok: true; fields: DriverTransferFields } | { ok: false; error: string } {
  const actualDriverName = str(input.actualDriverName, DRIVER_TRANSFER_MAX.name);
  const actualDriverId = str(input.actualDriverId, 20).replace(/[\s-]/g, "");
  const actualDriverAddress = str(input.actualDriverAddress, DRIVER_TRANSFER_MAX.address);
  if (!actualDriverName || !actualDriverId || !actualDriverAddress) return { ok: false, error: "בהסבת דוח לנהג אחר יש למלא את שם הנוהג, מספר הזהות והמען שלו." };
  if (!isValidIsraeliId(actualDriverId)) return { ok: false, error: "מספר הזהות של הנוהג אינו תקין. בדקו שהקלדתם את כל הספרות." };
  return { ok: true, fields: { actualDriverName, actualDriverId: actualDriverId.padStart(DRIVER_TRANSFER_MAX.id, "0"), actualDriverAddress } };
}

/** Police only: what kind of document arrived (DriverShieldEssentials wording). */
export const POLICE_NOTICE_OPTIONS: ChoiceOption[] = [
  { value: "fine_notice", label: "ברירת קנס — קנס (ולפעמים נקודות)", icon: "🧾" },
  { value: "summons", label: "הזמנה לדין — מועד דיון בבית המשפט לתעבורה", icon: "🏛️" },
];

export const POLICE_POINTS_OPTIONS = ["0", "2", "4", "6", "8", "10"];

export type DriverShieldSubmissionInput = {
  appealTrack?: unknown;
  ticketTypeHint?: unknown;
  requestType?: unknown;
  actualDriverName?: unknown;
  actualDriverId?: unknown;
  actualDriverAddress?: unknown;
  authorityHint?: unknown;
  demeritPointsHint?: unknown;
  policeNoticeKind?: unknown;
  incidentContext?: unknown;
  commercialDeliveryProof?: unknown;
  paidViaApp?: unknown;
  validPermit?: unknown;
  driverLicenseYears?: unknown;
};

export type NormalizedDriverShieldSubmission = {
  track: DriverTrack;
  ticketTypeHint: string;
  requestType: string;
  authorityHint: string;
  demeritPointsHint: number | undefined;
  policeNoticeKind: string;
  incidentContext: string;
  commercialDeliveryProof: boolean;
  paidViaApp: boolean;
  validPermit: boolean;
  driverLicenseYears: string;
  /** Only when requestType is driver_transfer (live); otherwise "". Validated by validateDriverTransferFields. */
  actualDriverName: string;
  actualDriverId: string;
  actualDriverAddress: string;
};

const MUNICIPAL_INCIDENT_CONTEXTS = ["b2b_unloading", "in_vehicle", "customer_visit", "other"];

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.replace(/[\r\n]+/g, " ").trim().slice(0, max) : "";
}

function bool(v: unknown): boolean {
  return v === true || v === "on" || v === "1" || v === "true";
}

/** The track a value belongs to, or null when it is shared / unknown. */
export function offenseTrack(value: string): DriverTrack | null {
  if (OFFENSE_OPTIONS.police.some((o) => o.value === value)) return "police";
  if (OFFENSE_OPTIONS.municipal.some((o) => o.value === value)) return "municipal";
  return null;
}

/** Explicit pick wins; an old client that sent no track falls back to the offense type, as before the split. */
export function resolveSubmittedTrack(appealTrack: unknown, ticketTypeHint: string): DriverTrack {
  if (appealTrack === "police" || appealTrack === "municipal") return appealTrack;
  return offenseTrack(ticketTypeHint) === "municipal" ? "municipal" : "police";
}

/** Drops every field that does not belong to the chosen track. */
export function normalizeDriverShieldSubmission(
  input: DriverShieldSubmissionInput,
  stage5Live: boolean = DRIVER_SHIELD_STAGE5_LIVE,
  transferLive: boolean = DRIVER_TRANSFER_LIVE,
): NormalizedDriverShieldSubmission {
  const rawOffense = str(input.ticketTypeHint, 40);
  const track = resolveSubmittedTrack(input.appealTrack, rawOffense);
  const offenseOk = SHARED_OFFENSE_VALUES.includes(rawOffense) || offenseTrack(rawOffense) === track;
  const rawRequest = str(input.requestType, 20);
  let requestType = REQUEST_TYPE_OPTIONS[track].some((o) => o.value === rawRequest) ? rawRequest : "";
  // Stage 5: "section_change" is accepted only while the flag is live; before that it reads as a plain cancel request.
  if (rawRequest === SECTION_CHANGE_OPTION.value) requestType = stage5Live ? rawRequest : "cancel";
  // X4 stage 8: "driver_transfer" is police only and only while its flag is live; otherwise it reads as cancel and its fields are dropped.
  if (rawRequest === DRIVER_TRANSFER_VALUE) requestType = transferLive && track === "police" ? rawRequest : "cancel";
  const transfer = requestType === DRIVER_TRANSFER_VALUE;
  const transferFields = {
    actualDriverName: transfer ? str(input.actualDriverName, 200) : "",
    actualDriverId: transfer ? str(input.actualDriverId, 40) : "",
    actualDriverAddress: transfer ? str(input.actualDriverAddress, 400) : "",
  };

  if (track === "police") {
    const points = Number(input.demeritPointsHint);
    const notice = str(input.policeNoticeKind, 20);
    return {
      track,
      ticketTypeHint: offenseOk ? rawOffense : "",
      requestType,
      authorityHint: POLICE_AUTHORITY,
      demeritPointsHint:
        input.demeritPointsHint !== "" && input.demeritPointsHint != null && Number.isFinite(points) && points >= 0 ? points : undefined,
      policeNoticeKind: POLICE_NOTICE_OPTIONS.some((o) => o.value === notice) ? notice : "",
      incidentContext: "",
      commercialDeliveryProof: false,
      paidViaApp: false,
      validPermit: false,
      driverLicenseYears: str(input.driverLicenseYears, 120),
      ...transferFields,
    };
  }

  const authority = str(input.authorityHint, 120);
  const context = str(input.incidentContext, 80);
  return {
    track,
    ticketTypeHint: offenseOk ? rawOffense : "",
    requestType,
    // A police authority on a municipal ticket is a leftover from the other track.
    authorityHint: authority && !authority.includes(POLICE_AUTHORITY) ? authority : "",
    demeritPointsHint: undefined,
    policeNoticeKind: "",
    incidentContext: MUNICIPAL_INCIDENT_CONTEXTS.includes(context) ? context : "",
    commercialDeliveryProof: bool(input.commercialDeliveryProof),
    paidViaApp: bool(input.paidViaApp),
    validPermit: bool(input.validPermit),
    driverLicenseYears: "",
    ...transferFields,
  };
}

/**
 * After payment the ticket is read by OCR. A confident classification from
 * the document itself still wins (the document is ground truth), but a
 * failed read no longer silently turns a municipal ticket into a police one:
 * then the driver's own pick decides. `mismatch` flags the case for Oded.
 */
export function resolveTicketTrack(args: {
  chosen: DriverTrack;
  ocrType: DriverTrack;
  ocrConfident: boolean;
}): { track: DriverTrack; mismatch: boolean } {
  if (!args.ocrConfident) return { track: args.chosen, mismatch: false };
  return { track: args.ocrType, mismatch: args.ocrType !== args.chosen };
}

/**
 * The model labels a ticket "police" or "municipal" and also reads the issuing authority. When the two contradict
 * (a ticket that names "משטרת ישראל" labelled municipal turned a police letter into a municipal one and zeroed the
 * points), the authority printed on the ticket wins. Unclear authority text leaves the label as read.
 */
export function reconcileTicketType(label: string | undefined, authority: string | undefined): DriverTrack | undefined {
  const a = (authority ?? "").replace(/["״]/g, "");
  const police = /משטר|מפנא/.test(a); // also tolerates a misread such as משטרות
  const muni = /עיריית|עירייה|מועצה|רשות מקומית/.test(a);
  if (police && !muni) return "police";
  if (muni && !police) return "municipal";
  return label === "municipal" || label === "police" ? label : undefined;
}

export function requestTypeLabel(track: DriverTrack, value: string): string {
  if (value === SECTION_CHANGE_OPTION.value) return SECTION_CHANGE_OPTION.label;
  if (value === DRIVER_TRANSFER_VALUE) return DRIVER_TRANSFER_COPY.label;
  return REQUEST_TYPE_OPTIONS[track].find((o) => o.value === value)?.label ?? "לא נבחר";
}
