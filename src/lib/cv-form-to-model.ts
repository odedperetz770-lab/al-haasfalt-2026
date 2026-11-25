/**
 * Maps the CV intake form (CvPolishForm.astro) to CvData so the visitor can see the
 * chosen template filled with their own details before paying. Only what was typed
 * is used: empty fields stay empty, nothing is invented. The delivered CV is the
 * polished version of the same facts.
 */
import type { CvData, CvKeyAchievement, CvLang, CvWork } from "./cv-model";

export interface WorkRowInput {
  workplace: string;
  roleTitle: string;
  company: string;
  fromYear: string;
  toYear: string;
  industry: string;
  description: string;
  achievements: string;
}

export type FieldGetter = (name: string) => string;

/**
 * One list item per line of what the visitor typed. Splits on new lines and on ";", "؛" and bullet
 * glyphs; strips a leading "-", "*", "•" or "1." marker. Commas are NOT split (they live inside sentences).
 */
export function splitBulletLines(s: string): string[] {
  return (s ?? "")
    .split(/\r?\n|\s*[;؛•●▪◦‣]\s*/)
    .map((l) => l.replace(/^[\s\-–—*·]+/, "").replace(/^\d{1,2}[.)]\s+/, "").trim())
    .filter(Boolean);
}

const lines = splitBulletLines;

export const escHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Achievements typed in the form as a real bullet list (one <li> each), HTML-escaped. Empty input gives "". */
export function bulletListHtml(raw: string, listClass = ""): string {
  const items = splitBulletLines(raw);
  if (!items.length) return "";
  return `<ul${listClass ? ` class="${listClass}"` : ""}>${items.map((i) => `<li>${escHtml(i)}</li>`).join("")}</ul>`;
}

const year = (s: string) => {
  const m = s.match(/(19|20)\d{2}/);
  return m ? m[0] : "";
};

const LANGS: Array<[string, string, string]> = [
  ["langHebrew", "langHebrewLevel", "עברית"],
  ["langEnglish", "langEnglishLevel", "אנגלית"],
  ["langArabic", "langArabicLevel", "ערבית"],
  ["langRussian", "langRussianLevel", "רוסית"],
];

export const EXEC_METRIC_LABELS: Record<CvLang, Record<"pnl" | "team" | "targets" | "agreements", string>> = {
  he: {
    pnl: "מחזור שנתי מנוהל",
    team: "צוות מנוהל",
    targets: "עמידה ביעדי מכירות",
    agreements: "ניהול הסכמי סחר",
  },
  en: {
    pnl: "Annual P&L Managed",
    team: "Team Managed",
    targets: "Target Achievement",
    agreements: "Trade Agreements",
  },
  ar: {
    pnl: "الميزانية السنوية المدارة",
    team: "الفريق المدار",
    targets: "تحقيق الأهداف",
    agreements: "إدارة الاتفاقيات التجارية",
  },
};

export function extractExecutiveKeyAchievements(get: FieldGetter, lang: CvLang = "he"): CvKeyAchievement[] {
  const v = (n: string) => (get(n) ?? "").trim();
  const labels = EXEC_METRIC_LABELS[lang] ?? EXEC_METRIC_LABELS.he;
  const pnl = v("metric_pnl") || v("annualRevenueManaged");
  const team = v("metric_team") || v("teamSizeManaged");
  const targets = v("metric_targets") || v("execTargetPct") || v("targetAchievementPct");
  const agreements = v("metric_agreements") || v("tradeAgreementsExp");

  const raw: CvKeyAchievement[] = [];
  if (pnl) raw.push({ id: "pnl", value: pnl, label: labels.pnl });
  if (team) raw.push({ id: "team", value: team, label: labels.team });
  if (targets) raw.push({ id: "targets", value: targets, label: labels.targets });
  if (agreements) raw.push({ id: "agreements", value: agreements, label: labels.agreements });

  // Strict conditional threshold: Key Achievements strip only activates when >= 2 measurable metrics exist.
  return raw.length >= 2 ? raw.slice(0, 4) : [];
}

export function formToCvData(get: FieldGetter, rows: WorkRowInput[], track: "field_agent" | "executive" | "general"): CvData {
  const v = (n: string) => (get(n) ?? "").trim();
  const rawLang = v("cvLang").toLowerCase();
  const lang: CvLang = rawLang === "en" || rawLang === "ar" ? rawLang : "he";

  const work: CvWork[] = rows
    .filter((r) => r.workplace.trim() || r.roleTitle.trim())
    .map((r) => {
      const toRaw = r.toYear.trim();
      const current = !toRaw || /היום|כיום|עד\s*היום|present|now/i.test(toRaw);
      return {
        name: [r.workplace.trim(), r.company.trim() && r.company.trim() !== r.workplace.trim() ? `(${r.company.trim()})` : ""].filter(Boolean).join(" "),
        position: r.roleTitle.trim(),
        location: r.industry.trim() || undefined,
        startDate: year(r.fromYear),
        endDate: current ? undefined : year(toRaw) || toRaw,
        summary: r.description.trim() || undefined,
        highlights: lines(r.achievements),
      };
    });

  const achievements: string[] = [];
  let keyAchievements: CvKeyAchievement[] = [];

  if (track === "executive") {
    keyAchievements = extractExecutiveKeyAchievements(get, lang);
    // Only populate metric achievement lines when the >= 2 metric threshold is satisfied (Zero Whitespace on 0 or 1 metric).
    if (keyAchievements.length >= 2) {
      const pnl = v("metric_pnl") || v("annualRevenueManaged");
      const team = v("metric_team") || v("teamSizeManaged");
      const targets = v("metric_targets") || v("execTargetPct") || v("targetAchievementPct");
      const agreements = v("metric_agreements") || v("tradeAgreementsExp");
      if (pnl) achievements.push(`היקף כספי: ${pnl}`);
      if (team) achievements.push(`צוות: ${team}`);
      if (targets) achievements.push(`עמידה ביעד: ${targets}`);
      if (agreements) achievements.push(`הסכמי סחר: ${agreements}`);
    }
  } else if (track === "field_agent") {
    if (v("portfolioSize")) achievements.push(`תיק לקוחות: ${v("portfolioSize")}`);
    if (v("newAccountsMonthly")) achievements.push(`לקוחות חדשים בחודש: ${v("newAccountsMonthly")}`);
    if (v("targetAchievementPct")) achievements.push(`עמידה ביעד: ${v("targetAchievementPct")}`);
  }
  achievements.push(...lines(v("underratedAchievements")).slice(0, 4));

  const languages = LANGS.filter(([on]) => {
    const x = v(on);
    return x && x !== "false" && x !== "off" && x !== "0";
  }).map(([, lvl, label]) => ({ language: label, fluency: v(lvl) || "" }));
  for (const other of lines(v("languagesOther"))) languages.push({ language: other, fluency: "" });

  const education =
    v("educationDegree") || v("educationInstitution")
      ? [{ institution: v("educationInstitution"), studyType: v("educationDegree") || undefined, endDate: year(v("educationYears")) || undefined }]
      : [];

  const skills = [v("salesDomain"), v("execSegments"), v("incentiveModelsExp"), v("boardInterface"), v("debtCollectionExp")]
    .flatMap((s) => s.split(/[,،\n]/))
    .map((s) => s.trim())
    .filter((s) => s && s.length <= 40);

  const desiredRole = v("desiredRole") || (track === "executive" ? v("exec_title") : "");

  return {
    lang,
    basics: {
      name: v("name"),
      label: desiredRole,
      email: v("email") || undefined,
      phone: v("phone") || undefined,
      location: [v("cvCity"), v("workArea")].filter(Boolean).join(" · ") || undefined,
      summary: v("standoutQualities"),
    },
    work,
    education,
    skills: [...new Set(skills)].slice(0, 12),
    languages,
    achievements: achievements.slice(0, 6),
    keyAchievements,
  };
}

/** What is still missing for a meaningful preview (shown as gentle hints, never blocking). */
export function previewGaps(cv: CvData): string[] {
  const gaps: string[] = [];
  if (!cv.basics.name) gaps.push("שם מלא");
  if (!cv.basics.label) gaps.push("התפקיד המבוקש");
  if (!cv.basics.summary) gaps.push("משפט פתיחה עליכם");
  if (!cv.work.length) gaps.push("לפחות מקום עבודה אחד");
  return gaps;
}
