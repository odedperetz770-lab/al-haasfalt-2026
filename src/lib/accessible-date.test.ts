import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MONTH_NAMES,
  daysInMonth,
  formatIsoDate,
  isLeapYear,
  parseIsoDate,
  validateDateParts,
  yearRangeForInput,
} from "./accessible-date.ts";

test("month lengths and leap years", () => {
  assert.equal(isLeapYear(2024), true);
  assert.equal(isLeapYear(2025), false);
  assert.equal(isLeapYear(2000), true);
  assert.equal(isLeapYear(1900), false);
  assert.equal(daysInMonth(2024, 2), 29);
  assert.equal(daysInMonth(2025, 2), 28);
  assert.equal(daysInMonth(2025, 4), 30);
  assert.equal(daysInMonth(2025, 1), 31);
  assert.equal(daysInMonth(2025, 11), 30);
});

test("validates leap dates, rejects invalid dates, supports optional empty & min/max", () => {
  assert.deepEqual(validateDateParts("2024", "02", "29"), { valid: true, iso: "2024-02-29" });
  assert.deepEqual(validateDateParts("2025", "02", "29"), { valid: false, iso: "", reason: "invalid_day" });
  assert.deepEqual(validateDateParts("2025", "04", "31"), { valid: false, iso: "", reason: "invalid_day" });
  assert.deepEqual(validateDateParts("2025", "05", ""), { valid: false, iso: "", reason: "partial" });
  assert.deepEqual(validateDateParts("", "", "", { required: false }), { valid: true, iso: "" });
  assert.deepEqual(validateDateParts("", "", "", { required: true }), { valid: false, iso: "", reason: "empty_required" });
  assert.deepEqual(
    validateDateParts("2026", "12", "01", { max: "2026-11-23" }),
    { valid: false, iso: "", reason: "out_of_range" },
  );
  assert.deepEqual(
    validateDateParts("2026", "11", "20", { min: "2026-01-01", max: "2026-11-23" }),
    { valid: true, iso: "2026-11-20" },
  );
});

test("parseIsoDate, formatIsoDate, year ranges, and multilingual month names", () => {
  assert.deepEqual(parseIsoDate("2024-02-29"), { year: 2024, month: 2, day: 29 });
  assert.equal(parseIsoDate("2025-02-29"), null);
  assert.equal(formatIsoDate(2026, 3, 7), "2026-03-07");
  assert.equal(MONTH_NAMES.he.length, 12);
  assert.equal(MONTH_NAMES.ar.length, 12);
  assert.equal(MONTH_NAMES.en.length, 12);
  assert.equal(MONTH_NAMES.he[1], "פברואר");
  assert.equal(MONTH_NAMES.ar[1], "فبراير");
  const birth = yearRangeForInput(null, null, "birthDate", 2026);
  assert.equal(birth.start, 1920);
  assert.equal(birth.end, 2026);
  const pastMax = yearRangeForInput(null, "2026-11-23", "dl-start", 2026);
  assert.equal(pastMax.end, 2026);
  const startDate = yearRangeForInput(null, null, "cc-start-date startDate", 2026);
  assert.equal(startDate.end, 2028);
  const startDateNextYear = yearRangeForInput(null, null, "cc-start-date startDate", 2027);
  assert.equal(startDateNextYear.end, 2029);
  assert.deepEqual(validateDateParts("2027", "01", "15"), { valid: true, iso: "2027-01-15" });
});
