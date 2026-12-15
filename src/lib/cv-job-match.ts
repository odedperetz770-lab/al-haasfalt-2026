/**
 * Job-tailored CV: the deterministic parts around the AI step.
 *
 *  - parseJobAd: requirements (must / advantage), known tools and skills, years
 *    of experience asked for, and the ad's language.
 *  - matchCvToJob: a plain-language match report — what is already prominent,
 *    what exists but is buried, and what is missing (and will not be invented).
 *  - checkNoInvention: after the AI rewrites the CV, every number, year, tool and
 *    degree in the new version must appear in the original CV or in the
 *    customer's own answers. Anything else stops the delivery for a human check.
 */
import type { CvData, CvLang } from "./cv-model";

/** Tools and skills we recognise in Israeli field-sales / management ads. Each entry: canonical name + ways it is written. */
const VOCAB: Array<{ name: string; kind: "tool" | "skill"; re: RegExp }> = [
  { name: "Salesforce", kind: "tool", re: /salesforce|סיילספורס/i },
  { name: "Priority", kind: "tool", re: /priority|פריוריטי/i },
  { name: "SAP", kind: "tool", re: /\bsap\b|סאפ/i },
  { name: "Excel", kind: "tool", re: /excel|אקסל/i },
  { name: "Power BI", kind: "tool", re: /power\s?bi/i },
  { name: "HubSpot", kind: "tool", re: /hubspot/i },
  { name: "Monday", kind: "tool", re: /monday/i },
  { name: "CRM", kind: "tool", re: /\bcrm\b/i },
  { name: "ניהול צוות", kind: "skill", re: /ניהול (צוות|עובדים|סוכנים)|team (lead|management)|lead(ing)? a team|manage(s|d)? .{0,12}reps/i },
  { name: "פתיחת לקוחות חדשים", kind: "skill", re: /פתיחת (לקוחות|נקודות)|new (accounts?|business)|account acquisition|business development/i },
  { name: "עבודה מול רשתות", kind: "skill", re: /רשתות|קניינים|key accounts?|chains?|buyers?/i },
  { name: "ניהול מבצעים", kind: "skill", re: /מבצעים|trade promotions?|promotions/i },
  { name: "ניתוח נתונים", kind: "skill", re: /ניתוח (נתוני?ם?|מכירות)|analytics|data[- ]driven|sales data/i },
  { name: "תכנון מסלולים", kind: "skill", re: /מסלול|route planning|territory/i },
  { name: "גבייה", kind: "skill", re: /גבייה|collections?/i },
  { name: "מכירות שטח", kind: "skill", re: /מכירות\s*שטח|סוכ(?:ן|נת)\s*שטח|עבודת\s*שטח|field\s*sales/i },
  { name: "ניהול אזור", kind: "skill", re: /ניהול\s*אזור|מנהל(?:ת)?\s*אזור|regional\s*manager|area\s*manager/i },
  { name: "ניהול תיקי לקוחות", kind: "skill", re: /תיקי\s*לקוחות|ניהול\s*לקוחות|מנהל(?:ת)?\s*תיקי\s*לקוחות|account\s*manager/i },
  { name: "משא ומתן", kind: "skill", re: /משא\s*ומתן|מו["״']מ|negotiat/i },
  { name: "עמידה ביעדים", kind: "skill", re: /עמידה\s*ביעד|יעדי?\s*מכיר|יעד\b|quota|kpi/i },
  { name: "מכירות B2B", kind: "skill", re: /\bb2b\b|עסקי(?:ם|ת)|לעסקים/i },
  { name: "עבודה מול מוסדות", kind: "skill", re: /מוסדות|מכרזים|קבלנים|חומרי\s*בנייה|תעשייה/i },
  { name: "רישיון נהיגה", kind: "skill", re: /רישיון נהיגה|driving licen[cs]e/i },
  { name: "אנגלית", kind: "skill", re: /אנגלית|english/i },
  { name: "FMCG", kind: "skill", re: /fmcg|מוצרי צריכה|מזון ומשקאות|food and beverage/i },
];

export interface JobRequirement {
  text: string;
  level: "must" | "advantage";
  keywords: string[];
}

export interface ParsedJob {
  lang: CvLang;
  title: string;
  requirements: JobRequirement[];
  keywords: string[];
  yearsRequired: number | null;
  seniority: "junior" | "mid" | "senior" | "manager";
}

const ADVANTAGE = /יתרון|advantage|nice to have|preferred|a plus|bonus/i;

function keywordsIn(text: string): string[] {
  return VOCAB.filter((v) => v.re.test(text)).map((v) => v.name);
}

/** Reads a pasted job ad. Works line by line; bullet characters are ignored. */
export function parseJobAd(ad: string): ParsedJob {
  const hebrew = (ad.match(/[א-ת]/g) ?? []).length;
  const latin = (ad.match(/[A-Za-z]/g) ?? []).length;
  const lang: CvLang = hebrew >= latin ? "he" : "en";
  const lines = ad.split(/\r?\n|•|·(?=\s)|(?<=\.)\s+(?=[-*])/).map((l) => l.replace(/^[\s\-*–•\d.)]+/, "").trim()).filter((l) => l.length > 3);
  const title = lines[0] ?? "";
  const requirements = lines.slice(1).map((text) => ({ text, level: ADVANTAGE.test(text) ? ("advantage" as const) : ("must" as const), keywords: keywordsIn(text) }))
    .filter((r) => r.keywords.length || /ניסיון|experience|שנ(ה|ות|תיים)|years?/i.test(r.text));
  const years = ad.match(/(\d+)\+?\s*(?:שנות|שנים|years?)/i) ?? (/שנתיים/.test(ad) ? ["", "2"] : null);
  const yearsRequired = years ? Number(years[1]) : null;
  const seniority = /מנהל|manager|head of|director/i.test(title) ? "manager" : /בכיר|senior/i.test(title) ? "senior" : yearsRequired !== null && yearsRequired <= 1 ? "junior" : "mid";
  return { lang, title, requirements, keywords: [...new Set(lines.flatMap(keywordsIn))], yearsRequired, seniority };
}

export interface MatchItem {
  keyword: string;
  level: "must" | "advantage";
  status: "prominent" | "buried" | "missing";
  /** Where it was found, in plain words, for the report. */
  where?: string;
}

export interface MatchReport {
  score: number;
  items: MatchItem[];
  yearsInCv: number;
  yearsRequired: number | null;
  /** Short questions to ask instead of guessing. */
  questions: string[];
}

function yearsOfExperience(cv: CvData, now = new Date()): number {
  const years = cv.work.map((w) => {
    const s = Number(w.startDate.slice(0, 4));
    const e = w.endDate ? Number(w.endDate.slice(0, 4)) : now.getFullYear();
    return [s, e] as const;
  }).filter(([s]) => s > 1950);
  if (!years.length) return 0;
  return Math.max(...years.map(([, e]) => e)) - Math.min(...years.map(([s]) => s));
}

/** Prominent = in the title line, summary, skills/tools, or the first two bullets of the latest job. */
export function matchCvToJob(cv: CvData, job: ParsedJob): MatchReport {
  const prominentText = [cv.basics.label, cv.basics.summary, cv.skills.join(" "), (cv.tools ?? []).join(" "), ...(cv.work[0]?.highlights.slice(0, 2) ?? [])].join("\n");
  const allText = [prominentText, ...cv.work.flatMap((w) => [w.position, w.summary ?? "", ...w.highlights]), ...cv.education.map((e) => `${e.studyType} ${e.area} ${e.institution}`), ...(cv.languages ?? []).map((l) => `${l.language} ${l.fluency}`)].join("\n");
  const levelOf = (k: string) => (job.requirements.some((r) => r.level === "must" && r.keywords.includes(k)) ? "must" : "advantage");
  const items: MatchItem[] = job.keywords.map((keyword) => {
    const v = VOCAB.find((x) => x.name === keyword)!;
    const level = levelOf(keyword);
    if (v.re.test(prominentText)) return { keyword, level, status: "prominent" };
    const hit = cv.work.find((w) => v.re.test([w.position, w.summary ?? "", ...w.highlights].join(" ")));
    if (hit || v.re.test(allText)) return { keyword, level, status: "buried", where: hit ? `${hit.position}, ${hit.name}` : undefined };
    return { keyword, level, status: "missing" };
  });
  const weight = (i: MatchItem) => (i.level === "must" ? 2 : 1);
  const total = items.reduce((s, i) => s + weight(i), 0);
  const got = items.reduce((s, i) => s + (i.status === "prominent" ? weight(i) : i.status === "buried" ? weight(i) * 0.75 : 0), 0);
  const yearsInCv = yearsOfExperience(cv);
  let score = total ? got / total : 0;
  if (job.yearsRequired && yearsInCv < job.yearsRequired) score *= Math.max(0.6, yearsInCv / job.yearsRequired);
  const he = cv.lang !== "en";
  const questions = items.filter((i) => i.status === "missing").map((i) =>
    he ? `עבדת עם ${i.keyword}? אם כן — באיזה היקף ובאיזו משרה?` : `Have you worked with ${i.keyword}? If so, in which role and to what extent?`,
  );
  return { score: Math.round(score * 100), items, yearsInCv, yearsRequired: job.yearsRequired, questions };
}

/** Every number (incl. %, years) in a text, normalised ("1,200" → "1200"). */
function numbersIn(text: string): string[] {
  return (text.match(/\d[\d,.]*%?/g) ?? []).map((n) => n.replace(/,(?=\d{3})/g, "").replace(/[.,]$/, ""));
}

function cvText(cv: CvData): string {
  return [cv.basics.label, cv.basics.summary, ...cv.skills, ...(cv.tools ?? []), ...(cv.achievements ?? []),
    ...cv.work.flatMap((w) => [w.name, w.position, w.location ?? "", w.startDate, w.endDate ?? "", w.summary ?? "", ...w.highlights]),
    ...cv.education.flatMap((e) => [e.institution, e.studyType ?? "", e.area ?? "", e.startDate ?? "", e.endDate ?? ""]),
    ...(cv.languages ?? []).flatMap((l) => [l.language, l.fluency])].join("\n");
}

export interface InventionIssue {
  kind: "number" | "tool" | "employer" | "degree";
  value: string;
}

/**
 * Compares the tailored CV with the original CV plus the customer's own answers.
 * Returns every number, tool, employer or degree that appears only in the new version.
 * An empty list means nothing was invented. Wording may change; facts may not.
 * Dates are compared by year, so "03/2021" and "Mar 2021" are the same fact.
 */
export function checkNoInvention(original: CvData, tailored: CvData, customerAnswers = ""): InventionIssue[] {
  const source = `${cvText(original)}\n${customerAnswers}`;
  const sourceNums = new Set(numbersIn(source));
  const issues: InventionIssue[] = [];
  for (const n of new Set(numbersIn(cvText(tailored)))) if (!sourceNums.has(n)) issues.push({ kind: "number", value: n });
  for (const v of VOCAB.filter((x) => x.kind === "tool")) if (v.re.test(cvText(tailored)) && !v.re.test(source)) issues.push({ kind: "tool", value: v.name });
  const known = new Set([...original.work.map((w) => w.name), ...customerAnswers.split(/\n/)].map((s) => s.trim()));
  for (const w of tailored.work) {
    // Employers keep their identity across languages through the same order and dates.
    const twin = original.work.find((o) => o.startDate.slice(0, 4) === w.startDate.slice(0, 4) && (o.endDate ?? "").slice(0, 4) === (w.endDate ?? "").slice(0, 4));
    if (!twin && !known.has(w.name)) issues.push({ kind: "employer", value: w.name });
  }
  if (tailored.education.length > original.education.length) {
    for (const e of tailored.education.slice(original.education.length)) issues.push({ kind: "degree", value: `${e.studyType ?? ""} ${e.area ?? ""}`.trim() });
  }
  return issues;
}
