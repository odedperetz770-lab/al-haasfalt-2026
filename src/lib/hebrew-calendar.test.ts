import { toHebrewDate, isHebrewLeapYear, hebrewNumeral, gematria, computeAscendant } from "./hebrew-calendar.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// Leap years: 7 of every 19 (5784 leap, 5783 not).
assert(isHebrewLeapYear(5784) && !isHebrewLeapYear(5783), "leap-year rule");

// Adar II exists only in a leap year; Adar alone otherwise.
const adar2 = toHebrewDate(new Date("2024-03-15T12:00:00Z"));
assert(adar2.monthHe === "אדר ב׳" && adar2.day === 5 && adar2.year === 5784 && adar2.isLeapYear, `Adar II 5784, got ${JSON.stringify(adar2)}`);
assert(adar2.monthSign === "דגים", "Adar II -> Pisces");
const adar = toHebrewDate(new Date("2023-03-10T12:00:00Z"));
assert(adar.monthHe === "אדר" && !adar.isLeapYear, "plain Adar in a common year");
const iyar = toHebrewDate(new Date("1985-05-15T12:00:00Z"));
assert(iyar.formatted === "כ״ד באייר תשמ״ה", `formatted Hebrew date, got ${iyar.formatted}`);
assert(iyar.monthSign === "שור", "Iyar -> Taurus");

// Hebrew numerals: 15/16 use ט״ו / ט״ז, never יה / יו.
assert(hebrewNumeral(15) === "ט״ו" && hebrewNumeral(16) === "ט״ז", "15/16");
assert(hebrewNumeral(5784) === "תשפ״ד", "year numeral");
assert(hebrewNumeral(1) === "א׳", "single letter geresh");

// Gematria: final letters count like regular ones.
assert(gematria("משה").standard === 345, "משה = 345");
assert(gematria("שלום").standard === gematria("שלומ").standard, "final mem = mem");
assert(gematria("משה").reduced === 3, "345 -> 3");
assert(gematria("Moshe").standard === 0, "non-Hebrew letters ignored");

// Ascendant sanity: result is a real sign and a degree within it.
const asc = computeAscendant(new Date("1985-05-15T08:00:00Z"), 32.08, 34.78);
assert(typeof asc.sign === "string" && asc.degree >= 0 && asc.degree < 30, `ascendant shape, got ${JSON.stringify(asc)}`);
// The rising sign moves ~1 sign per 2 hours: 12 hours later it is roughly opposite.
const later = computeAscendant(new Date("1985-05-15T20:00:00Z"), 32.08, 34.78);
assert(later.sign !== asc.sign, "ascendant changes over the day");
