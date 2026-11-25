/**
 * One data model for every CV we produce (custom CV / job-tailored versions).
 * Shape follows the JSON Resume schema (MIT, jsonresume.org) so the field names
 * are familiar, extended with what we need: language, photo choice and the job
 * a version was tailored to. The same object feeds every template and both
 * languages; templates never invent content, they only lay it out.
 */

export type CvLang = "he" | "en" | "ar";

export interface CvWork {
  name: string;
  position: string;
  location?: string;
  /** "YYYY-MM" or "YYYY". */
  startDate: string;
  /** "YYYY-MM", "YYYY", or empty for a current role. */
  endDate?: string;
  summary?: string;
  highlights: string[];
}

export interface CvEducation {
  institution: string;
  studyType?: string;
  area?: string;
  startDate?: string;
  endDate?: string;
}

export type CvKeyAchievementId = "pnl" | "team" | "targets" | "agreements";

export interface CvKeyAchievement {
  id?: CvKeyAchievementId;
  /** Bold measurable metric value (e.g. "50M ₪", "35 עובדים", "115%", "6 רשתות"). */
  value: string;
  /** Short descriptive label below the value (e.g. "מחזור שנתי מנוהל"). */
  label: string;
}

export interface CvData {
  lang: CvLang;
  basics: {
    name: string;
    label: string;
    email?: string;
    /** Stored as typed; formatted per language at render time. */
    phone?: string;
    location?: string;
    url?: string;
    summary: string;
  };
  work: CvWork[];
  education: CvEducation[];
  skills: string[];
  tools?: string[];
  languages?: Array<{ language: string; fluency: string }>;
  /** Military or national service, one line (e.g. "צה״ל, חיל האוויר, 2010–2013"). Israeli recruiters expect it. */
  service?: string;
  /** Short extra facts the customer wrote: driver's license, car availability, activity area. */
  extras?: string[];
  /** Short achievement lines shown in a highlight box (executive template). */
  achievements?: string[];
  /** Structured Key Achievements strip (3-4 measurable cards, rendered only when >= 2 metrics are entered). */
  keyAchievements?: CvKeyAchievement[];
  /** Photo as a data: URL, already cropped square. Absent = no photo. */
  photo?: string;
  /** The job this version was tailored to, used for the version name. */
  targetJob?: { title: string; company?: string };
  /** Optional second-language version (e.g. English partner in a bilingual he+en CV). */
  bilingualPartner?: CvData;
}

const HE_MONTHS = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];
const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

/** Right-to-left languages. */
export const isRtlLang = (lang: CvLang) => lang === "he" || lang === "ar";

const PRESENT: Record<CvLang, string> = { he: "היום", en: "Present", ar: "حتى الآن" };

/** "2021-03" → "03/2021" (he) or "Mar 2021" (en); a year alone stays a year. */
export function formatCvDate(value: string | undefined, lang: CvLang): string {
  if (!value) return PRESENT[lang];
  const m = value.match(/^(\d{4})(?:-(\d{1,2}))?$/);
  if (!m) return value;
  const year = m[1];
  if (!m[2]) return year;
  const month = Number(m[2]) - 1;
  if (month < 0 || month > 11) return year;
  return lang === "he" ? `${HE_MONTHS[month]}/${year}` : lang === "ar" ? `${AR_MONTHS[month]} ${year}` : `${EN_MONTHS[month]} ${year}`;
}

export function formatCvRange(start: string | undefined, end: string | undefined, lang: CvLang): string {
  if (!start) return end ? formatCvDate(end, lang) : "";
  return `${formatCvDate(start, lang)} – ${formatCvDate(end, lang)}`;
}

/** Israeli numbers: "050-1234567" in Hebrew, "+972 50 123 4567" in English. Anything else is left as typed. */
export function formatCvPhone(phone: string | undefined, lang: CvLang): string {
  if (!phone) return "";
  const digits = phone.replace(/[^\d+]/g, "");
  const local = digits.startsWith("+972") ? `0${digits.slice(4)}` : digits.startsWith("972") ? `0${digits.slice(3)}` : digits;
  if (!/^0\d{8,9}$/.test(local)) return phone.trim();
  if (lang !== "en") return local.length === 10 ? `${local.slice(0, 3)}-${local.slice(3)}` : `${local.slice(0, 2)}-${local.slice(2)}`;
  const n = local.slice(1);
  return n.length === 9 ? `+972 ${n.slice(0, 2)} ${n.slice(2, 5)} ${n.slice(5)}` : `+972 ${n.slice(0, 1)} ${n.slice(1, 4)} ${n.slice(4)}`;
}

/** File/version name, e.g. "קורות חיים — מנהל מכירות, חברת X". */
export function cvVersionName(cv: CvData): string {
  const base = cv.lang === "he" ? "קורות חיים" : cv.lang === "ar" ? "السيرة الذاتية" : "CV";
  if (!cv.targetJob?.title) return `${base} — ${cv.basics.name}`;
  const at = cv.targetJob.company ? (cv.lang === "he" ? `, ${cv.targetJob.company}` : `, ${cv.targetJob.company}`) : "";
  return `${base} — ${cv.targetJob.title}${at}`;
}
