/**
 * Unified Israeli date formatting (DD.MM.YYYY in Asia/Jerusalem) — א5.
 * Never shifts dates by 1 day due to UTC parsing of YYYY-MM-DD strings.
 */

export function formatDateIL(input?: string | Date | null): string {
  if (!input) return "";
  if (typeof input === "string") {
    const trimmed = input.trim();
    const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
    if (iso) {
      return `${iso[3]}.${iso[2]}.${iso[1]}`;
    }
    const dmy = /^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/.exec(trimmed);
    if (dmy) {
      const y = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
      return `${dmy[1].padStart(2, "0")}.${dmy[2].padStart(2, "0")}.${y}`;
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return formatDateIL(parsed);
    }
    return trimmed;
  }
  if (Number.isNaN(input.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jerusalem",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(input);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "";
  const d = get("day");
  const m = get("month");
  const y = get("year");
  return d && m && y ? `${d}.${m}.${y}` : "";
}

export function todayIL(): string {
  return formatDateIL(new Date());
}

export function todayIsoIL(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}
