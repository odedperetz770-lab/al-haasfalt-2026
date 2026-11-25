export type DateUiLang = "he" | "ar" | "en";

export const MONTH_NAMES: Record<DateUiLang, readonly string[]> = {
  he: [
    "ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני",
    "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר",
  ],
  ar: [
    "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
    "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
  ],
  en: [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ],
};

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  if (month < 1 || month > 12) return 31;
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  if (month === 4 || month === 6 || month === 9 || month === 11) return 30;
  return 31;
}

export function formatIsoDate(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, "0");
  const m = String(month).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((iso || "").trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12) return null;
  const maxDay = daysInMonth(year, month);
  if (day < 1 || day > maxDay) return null;
  return { year, month, day };
}

export interface DateValidationResult {
  valid: boolean;
  iso: string;
  reason?: "empty_required" | "partial" | "invalid_day" | "out_of_range";
}

export function validateDateParts(
  yearStr: string,
  monthStr: string,
  dayStr: string,
  opts: { required?: boolean; min?: string; max?: string } = {},
): DateValidationResult {
  const y = yearStr.trim();
  const m = monthStr.trim();
  const d = dayStr.trim();
  if (!y && !m && !d) {
    return opts.required ? { valid: false, iso: "", reason: "empty_required" } : { valid: true, iso: "" };
  }
  if (!y || !m || !d) {
    return { valid: false, iso: "", reason: "partial" };
  }
  const year = Number(y);
  const month = Number(m);
  const day = Number(d);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return { valid: false, iso: "", reason: "invalid_day" };
  }
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    return { valid: false, iso: "", reason: "invalid_day" };
  }
  const iso = formatIsoDate(year, month, day);
  if (opts.min && /^\d{4}-\d{2}-\d{2}$/.test(opts.min) && iso < opts.min) {
    return { valid: false, iso: "", reason: "out_of_range" };
  }
  if (opts.max && /^\d{4}-\d{2}-\d{2}$/.test(opts.max) && iso > opts.max) {
    return { valid: false, iso: "", reason: "out_of_range" };
  }
  return { valid: true, iso };
}

export function yearRangeForInput(
  minAttr: string | null | undefined,
  maxAttr: string | null | undefined,
  hint: string,
  nowYear = new Date().getFullYear(),
): { start: number; end: number } {
  const minY = minAttr && /^\d{4}/.test(minAttr) ? Number(minAttr.slice(0, 4)) : null;
  const maxY = maxAttr && /^\d{4}/.test(maxAttr) ? Number(maxAttr.slice(0, 4)) : null;
  const isBirth = /birth|dob|לידה/i.test(hint);
  const start = minY ?? (isBirth ? 1920 : Math.min(1980, nowYear - 40));
  const end = maxY ?? (isBirth ? nowYear : nowYear + 5);
  return { start: Math.min(start, end), end: Math.max(start, end) };
}
