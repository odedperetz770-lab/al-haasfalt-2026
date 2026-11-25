// Hebrew layer for "הזמן המתאים": Hebrew date of birth (with leap-year Adar
// I/II), the month's sign (Sefer Yetzirah), gematria of the customer's and the
// mother's names, and the ascendant from real sidereal time.
//
// The date comes from the runtime's ICU Hebrew calendar (Intl, calendar
// "hebrew") - the same arithmetic calendar every Hebrew-date converter uses -
// so leap years and Adar I/II are exact, not approximated. Everything here is
// deterministic; the AI only interprets these values, it never computes them.

import * as Astronomy from "astronomy-engine";
import { ZODIAC_SIGNS_HE, type ZodiacSign } from "./astrology-engine";

const MONTH_HE: Record<string, string> = {
  Tishri: "תשרי",
  Heshvan: "חשוון",
  Kislev: "כסלו",
  Tevet: "טבת",
  Shevat: "שבט",
  Adar: "אדר",
  "Adar I": "אדר א׳",
  "Adar II": "אדר ב׳",
  Nisan: "ניסן",
  Iyar: "אייר",
  Sivan: "סיוון",
  Tamuz: "תמוז",
  Av: "אב",
  Elul: "אלול",
};

/** Sefer Yetzirah month -> sign. Adar I and Adar II both belong to דגים. */
const MONTH_SIGN: Record<string, ZodiacSign> = {
  Nisan: "טלה",
  Iyar: "שור",
  Sivan: "תאומים",
  Tamuz: "סרטן",
  Av: "אריה",
  Elul: "בתולה",
  Tishri: "מאזניים",
  Heshvan: "עקרב",
  Kislev: "קשת",
  Tevet: "גדי",
  Shevat: "דלי",
  Adar: "דגים",
  "Adar I": "דגים",
  "Adar II": "דגים",
};

const LETTER_VALUES: Record<string, number> = {
  א: 1, ב: 2, ג: 3, ד: 4, ה: 5, ו: 6, ז: 7, ח: 8, ט: 9,
  י: 10, כ: 20, ך: 20, ל: 30, מ: 40, ם: 40, נ: 50, ן: 50, ס: 60, ע: 70, פ: 80, ף: 80, צ: 90, ץ: 90,
  ק: 100, ר: 200, ש: 300, ת: 400,
};

/** Whether a Hebrew year is a leap year (13 months, Adar I + Adar II): 7 of every 19. */
export function isHebrewLeapYear(year: number): boolean {
  return (7 * year + 1) % 19 < 7;
}

/** Hebrew numeral with geresh/gershayim, e.g. 24 -> כ״ד, 15 -> ט״ו, 5745 -> תשמ״ה. */
export function hebrewNumeral(n: number): string {
  let rest = n % 1000;
  const letters: string[] = [];
  for (const [value, letter] of [[400, "ת"], [300, "ש"], [200, "ר"], [100, "ק"]] as const) {
    while (rest >= value) {
      letters.push(letter);
      rest -= value;
    }
  }
  if (rest === 15) letters.push("ט", "ו");
  else if (rest === 16) letters.push("ט", "ז");
  else {
    const tens = ["", "י", "כ", "ל", "מ", "נ", "ס", "ע", "פ", "צ"][Math.floor(rest / 10)];
    const ones = ["", "א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט"][rest % 10];
    if (tens) letters.push(tens);
    if (ones) letters.push(ones);
  }
  if (letters.length === 0) return "";
  if (letters.length === 1) return `${letters[0]}׳`;
  return `${letters.slice(0, -1).join("")}״${letters[letters.length - 1]}`;
}

export interface HebrewDate {
  day: number;
  /** English ICU month key, e.g. "Adar II". */
  monthKey: string;
  monthHe: string;
  year: number;
  isLeapYear: boolean;
  /** e.g. "כ״ד באייר תשמ״ה". */
  formatted: string;
  /** Sign of the Hebrew month per Sefer Yetzirah. */
  monthSign: ZodiacSign;
}

/** Hebrew date of a civil date (Israel time; a birth after sunset is still the civil date's Hebrew date). */
export function toHebrewDate(date: Date): HebrewDate {
  const parts = new Intl.DateTimeFormat("en-u-ca-hebrew", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jerusalem",
  }).formatToParts(date);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  const monthKey = parts.find((p) => p.type === "month")?.value ?? "";
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const monthHe = MONTH_HE[monthKey] ?? monthKey;
  return {
    day,
    monthKey,
    monthHe,
    year,
    isLeapYear: isHebrewLeapYear(year),
    formatted: `${hebrewNumeral(day)} ב${monthHe} ${hebrewNumeral(year)}`,
    monthSign: MONTH_SIGN[monthKey] ?? "דגים",
  };
}

export interface Gematria {
  /** Standard value (mispar hechrechi), final letters = regular letters. */
  standard: number;
  /** Reduced to a single digit 1-9 (mispar katan / digital root). */
  reduced: number;
  letters: number;
}

export function gematria(name: string): Gematria {
  const letters = [...name].filter((c) => c in LETTER_VALUES);
  const standard = letters.reduce((sum, c) => sum + LETTER_VALUES[c], 0);
  const reduced = standard === 0 ? 0 : 1 + ((standard - 1) % 9);
  return { standard, reduced, letters: letters.length };
}

/**
 * Tropical ascendant from birth UTC and place: RAMC from Greenwich apparent
 * sidereal time + longitude, obliquity of the ecliptic, and the standard
 * ASC = atan2(cos RAMC, -(sin RAMC cos ε + tan φ sin ε)). The rising sign
 * changes about every two hours, so it is only as good as the birth time.
 */
export function computeAscendant(birthUtc: Date, lat: number, lon: number): { sign: ZodiacSign; degree: number } {
  const gast = Astronomy.SiderealTime(birthUtc); // hours
  const ramc = ((((gast + lon / 15) * 15) % 360) + 360) % 360;
  const t = (birthUtc.getTime() / 86400000 + 2440587.5 - 2451545.0) / 36525;
  const eps = ((23.439291 - 0.0130042 * t) * Math.PI) / 180;
  const r = (ramc * Math.PI) / 180;
  const phi = (lat * Math.PI) / 180;
  let asc = (Math.atan2(Math.cos(r), -(Math.sin(r) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps))) * 180) / Math.PI;
  asc = ((asc % 360) + 360) % 360;
  return { sign: ZODIAC_SIGNS_HE[Math.floor(asc / 30)], degree: Math.round((asc % 30) * 10) / 10 };
}

export interface HebrewLayer {
  hebrewDob: HebrewDate;
  nameGematria: Gematria;
  motherGematria: Gematria | null;
  ascendant: { sign: ZodiacSign; degree: number } | null;
}

export function computeHebrewLayer(args: {
  birthUtc: Date;
  fullName: string;
  motherName?: string;
  lat?: number;
  lon?: number;
  birthTimeKnown: boolean;
}): HebrewLayer {
  return {
    hebrewDob: toHebrewDate(args.birthUtc),
    nameGematria: gematria(args.fullName),
    motherGematria: args.motherName?.trim() ? gematria(args.motherName) : null,
    ascendant:
      args.birthTimeKnown && typeof args.lat === "number" && typeof args.lon === "number"
        ? computeAscendant(args.birthUtc, args.lat, args.lon)
        : null,
  };
}

/** Structured block for the AI prompt - values to interpret, never to recompute. */
export function formatHebrewLayerForPrompt(layer: HebrewLayer, fullName: string, motherName?: string): string {
  const lines = [
    "נתונים מחושבים (דטרמיניסטיים — לפרש, לא לחשב מחדש):",
    `- תאריך לידה עברי: ${layer.hebrewDob.formatted}${layer.hebrewDob.isLeapYear ? " (שנה מעוברת — 13 חודשים)" : ""}`,
    `- מזל החודש העברי (ספר יצירה): ${layer.hebrewDob.monthSign}`,
    `- גימטריה של "${fullName}": ${layer.nameGematria.standard} (מצומצם: ${layer.nameGematria.reduced})`,
  ];
  if (layer.motherGematria && motherName) {
    lines.push(`- גימטריה של שם האם "${motherName}": ${layer.motherGematria.standard} (מצומצם: ${layer.motherGematria.reduced})`);
  }
  lines.push(
    layer.ascendant
      ? `- אופק (מזל עולה): ${layer.ascendant.sign} ${layer.ascendant.degree}° — מדויק רק אם שעת הלידה מדויקת`
      : "- אופק (מזל עולה): לא חושב — לא הוזנה שעת לידה",
  );
  return lines.join("\n");
}
