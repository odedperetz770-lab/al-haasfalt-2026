/**
 * Official 2026 court locations from the Judicial Authority open data
 * published on data.gov.il (author Shelleyb@court.gov.il / courts.gov.il).
 *
 * Source: "מאגר בתי משפט ובתי דין לעבודה" (CKAN package `court-lost`),
 * resource court-list-1.xlsx, last_modified 2026-08-25.
 * https://data.gov.il/he/datasets/the_judicial_authority/court-lost
 * Datastore: resource 5f8cff43-30fb-449b-96b1-280b2aafb2c3
 *
 * Lists are filtered by `תחום` so labor / small-claims / magistrate never mix.
 * Regional labor courts only (בית הדין הארצי is not a first-instance filing venue).
 */

import {
  SMALL_CLAIMS_CEILING_ILS,
  SMALL_CLAIMS_CEILING_AS_OF_YEAR,
  smallClaimsCeilingShekels,
} from "./small-claims-ceiling";

export const COURT_LIST_SOURCE = "https://data.gov.il/he/datasets/the_judicial_authority/court-lost";
export {
  SMALL_CLAIMS_CEILING_ILS,
  SMALL_CLAIMS_CEILING_AS_OF_YEAR,
  SMALL_CLAIMS_CEILING_SOURCE_URL,
  formatSmallClaimsCeilingIls,
} from "./small-claims-ceiling";

export type CourtVenueId = "labor" | "small_claims" | "magistrate";

export type CourtLocation = {
  id: string;
  label: string;
  officialName: string;
};

export const COURT_VENUE_LABELS: Record<CourtVenueId, string> = {
  labor: "בית הדין האזורי לעבודה",
  small_claims: "בית משפט לתביעות קטנות",
  magistrate: "בית משפט השלום",
};

export const COURT_VENUE_IDS: CourtVenueId[] = ["labor", "small_claims", "magistrate"];

export const LABOR_COURT_LOCATIONS: CourtLocation[] = [
    { id: "jerusalem", label: "ירושלים", officialName: "בית הדין האזורי לעבודה - ירושלים" },
    { id: "nof-hagalil-nazareth", label: "נוף הגליל-נצרת", officialName: "בית הדין האזורי לעבודה - נוף הגליל-נצרת" },
    { id: "beer-sheva", label: "באר שבע", officialName: "בית הדין האזורי לעבודה - באר שבע" },
    { id: "tel-aviv-bat-yam", label: "תל אביב (בת ים)", officialName: "בית הדין האזורי לעבודה - תל אביב (בת ים)" },
    { id: "haifa", label: "חיפה", officialName: "בית הדין האזורי לעבודה - חיפה" },
];

export const SMALL_CLAIMS_COURT_LOCATIONS: CourtLocation[] = [
    { id: "eilat", label: "אילת", officialName: "בית המשפט לתביעות קטנות - אילת" },
    { id: "beer-sheva", label: "באר שבע", officialName: "בית המשפט לתביעות קטנות - באר שבע" },
    { id: "ashkelon", label: "אשקלון", officialName: "בית המשפט לתביעות קטנות - אשקלון" },
    { id: "ashdod", label: "אשדוד", officialName: "בית המשפט לתביעות קטנות - אשדוד" },
    { id: "kiryat-gat", label: "קריית גת", officialName: "בית המשפט לתביעות קטנות - קריית גת" },
    { id: "dimona", label: "דימונה", officialName: "בית המשפט לתביעות קטנות - דימונה" },
    { id: "tel-aviv-weizmann-reception", label: "רחוב ויצמן, תל אביב יפו (ללא דיונים. רק קבלת קהל)", officialName: "בית המשפט לתביעות קטנות - רחוב ויצמן, תל אביב יפו (ללא דיונים. רק קבלת קהל)" },
    { id: "tel-aviv-shoken", label: "רחוב שוקן, תל אביב יפו", officialName: "בית המשפט לתביעות קטנות - רחוב שוקן, תל אביב יפו" },
    { id: "bat-yam", label: "בת ים", officialName: "בית המשפט לתביעות קטנות - בת ים" },
    { id: "herzliya", label: "הרצליה", officialName: "בית המשפט לתביעות קטנות - הרצליה" },
    { id: "jerusalem", label: "ירושלים", officialName: "בית המשפט לתביעות קטנות - ירושלים" },
    { id: "beit-shemesh", label: "בית שמש", officialName: "בית המשפט לתביעות קטנות - בית שמש" },
    { id: "rehovot", label: "רחובות", officialName: "בית המשפט לתביעות קטנות - רחובות" },
    { id: "rishon-lezion", label: "ראשון לציון", officialName: "בית המשפט לתביעות קטנות - ראשון לציון" },
    { id: "ramla", label: "רמלה", officialName: "בית המשפט לתביעות קטנות - רמלה" },
    { id: "petah-tikva", label: "פתח תקווה", officialName: "בית המשפט לתביעות קטנות - פתח תקווה" },
    { id: "kfar-saba", label: "כפר סבא", officialName: "בית המשפט לתביעות קטנות - כפר סבא" },
    { id: "netanya", label: "נתניה", officialName: "בית המשפט לתביעות קטנות - נתניה" },
    { id: "krayot", label: "קריות", officialName: "בית המשפט לתביעות קטנות - קריות" },
    { id: "hadera", label: "חדרה", officialName: "בית המשפט לתביעות קטנות - חדרה" },
    { id: "haifa", label: "חיפה", officialName: "בית המשפט לתביעות קטנות - חיפה" },
    { id: "acre", label: "עכו", officialName: "בית המשפט לתביעות קטנות - עכו" },
    { id: "beit-shean", label: "בית שאן", officialName: "בית המשפט לתביעות קטנות - בית שאן" },
    { id: "afula", label: "עפולה", officialName: "בית המשפט לתביעות קטנות - עפולה" },
    { id: "katsrin", label: "קצרין", officialName: "בית המשפט לתביעות קטנות - קצרין" },
    { id: "masade", label: "מסעדה", officialName: "בית המשפט לתביעות קטנות - מסעדה" },
    { id: "kiryat-shmona", label: "קרית שמונה", officialName: "בית המשפט לתביעות קטנות - קרית שמונה" },
    { id: "tiberias", label: "טבריה", officialName: "בית המשפט לתביעות קטנות - טבריה" },
    { id: "nof-hagalil-nazareth", label: "נוף הגליל-נצרת", officialName: "בית המשפט לתביעות קטנות - נוף הגליל-נצרת" },
    { id: "safed", label: "צפת", officialName: "בית המשפט לתביעות קטנות - צפת" },
];

export const MAGISTRATE_COURT_LOCATIONS: CourtLocation[] = [
    { id: "eilat", label: "אילת", officialName: "בית משפט השלום - אילת" },
    { id: "beer-sheva", label: "באר שבע", officialName: "בית משפט השלום - באר שבע" },
    { id: "ashkelon", label: "אשקלון", officialName: "בית משפט השלום - אשקלון" },
    { id: "ashdod", label: "אשדוד", officialName: "בית משפט השלום - אשדוד" },
    { id: "kiryat-gat", label: "קריית גת", officialName: "בית משפט השלום - קריית גת" },
    { id: "dimona", label: "דימונה", officialName: "בית משפט השלום - דימונה" },
    { id: "tel-aviv-shoken", label: "רחוב שוקן, תל אביב יפו", officialName: "בית משפט השלום - רחוב שוקן, תל אביב יפו" },
    { id: "tel-aviv-weizmann", label: "רחוב ויצמן, תל אביב יפו", officialName: "בית משפט השלום - רחוב ויצמן, תל אביב יפו" },
    { id: "bat-yam", label: "בת ים", officialName: "בית משפט השלום - בת ים" },
    { id: "herzliya", label: "הרצליה", officialName: "בית משפט השלום - הרצליה" },
    { id: "jerusalem", label: "ירושלים", officialName: "בית משפט השלום - ירושלים" },
    { id: "beit-shemesh", label: "בית שמש", officialName: "בית משפט השלום - בית שמש" },
    { id: "rehovot", label: "רחובות", officialName: "בית משפט השלום - רחובות" },
    { id: "ramla", label: "רמלה", officialName: "בית משפט השלום - רמלה" },
    { id: "rishon-lezion", label: "ראשון לציון", officialName: "בית משפט השלום - ראשון לציון" },
    { id: "petah-tikva", label: "פתח תקווה", officialName: "בית משפט השלום - פתח תקווה" },
    { id: "kfar-saba", label: "כפר סבא", officialName: "בית משפט השלום (אזרחי) - כפר סבא" },
    { id: "netanya", label: "נתניה", officialName: "בית משפט השלום - נתניה" },
    { id: "krayot", label: "קריות", officialName: "בית משפט השלום - קריות" },
    { id: "hadera", label: "חדרה", officialName: "בית משפט השלום - חדרה" },
    { id: "haifa", label: "חיפה", officialName: "בית משפט השלום - חיפה" },
    { id: "acre", label: "עכו", officialName: "בית משפט השלום - עכו" },
    { id: "nof-hagalil-nazareth", label: "נוף הגליל-נצרת", officialName: "בית משפט השלום - נוף הגליל-נצרת" },
    { id: "beit-shean", label: "בית שאן", officialName: "בית משפט השלום - בית שאן" },
    { id: "kiryat-shmona", label: "קריית שמונה", officialName: "בית משפט השלום - קריית שמונה" },
    { id: "tiberias", label: "טבריה", officialName: "בית משפט השלום - טבריה" },
    { id: "afula", label: "עפולה", officialName: "בית משפט השלום - עפולה" },
    { id: "katsrin", label: "קצרין", officialName: "בית משפט השלום - קצרין" },
    { id: "masade", label: "מסעדה", officialName: "בית משפט השלום - מסעדה" },
    { id: "safed", label: "צפת", officialName: "בית משפט השלום - צפת" },
];

export const COURT_LOCATIONS: Record<CourtVenueId, CourtLocation[]> = {
  labor: LABOR_COURT_LOCATIONS,
  small_claims: SMALL_CLAIMS_COURT_LOCATIONS,
  magistrate: MAGISTRATE_COURT_LOCATIONS,
};

export function isCourtVenueId(value: string): value is CourtVenueId {
  return COURT_VENUE_IDS.includes(value as CourtVenueId);
}

export function getCourtLocation(venue: string, locationId: string): CourtLocation | undefined {
  if (!isCourtVenueId(venue) || !locationId) return undefined;
  return COURT_LOCATIONS[venue].find((loc) => loc.id === locationId);
}

export function formatCourtAddressee(venue: CourtVenueId, location: CourtLocation): string {
  return `לכבוד ${COURT_VENUE_LABELS[venue]} הנמצא ב${location.label}`;
}

export function parseSmallClaimsAmount(raw: string): number | null {
  const normalized = raw.replace(/[,\s]/g, "").replace("₪", "");
  if (!normalized) return null;
  const n = Number(normalized);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100) / 100;
}

export function smallClaimsAmountError(amount: number | null): string | null {
  const ceiling = smallClaimsCeilingShekels();
  const ceilingKnown = SMALL_CLAIMS_CEILING_ILS > 0;
  if (amount === null) {
    return `בתביעות קטנות יש לציין סכום תביעה עד ${ceiling} (תקרה נכון ל-${SMALL_CLAIMS_CEILING_AS_OF_YEAR}).`;
  }
  if (ceilingKnown && amount > SMALL_CLAIMS_CEILING_ILS) {
    return `סכום התביעה חורג מתקרת תביעות קטנות (${ceiling} נכון ל-${SMALL_CLAIMS_CEILING_AS_OF_YEAR}). יש לבחור ערכאה אחרת או להפחית את הסכום.`;
  }
  return null;
}
