/** Extra CV intake fields shared by the polish/executive POST payload, admin, and email. */

import { normalizeCvFit, normalizeCvTemplateChoice } from "./cv-templates";

export type SanitizeFn = (value: unknown, maxLen?: number) => string;

const LANG_KEYS = [
  ["langHebrew", "langHebrewLevel", "עברית"],
  ["langEnglish", "langEnglishLevel", "אנגלית"],
  ["langArabic", "langArabicLevel", "ערבית"],
  ["langRussian", "langRussianLevel", "רוסית"],
] as const;

export type WorkHistoryEntry = {
  workplace: string;
  fromYear: string;
  toYear: string;
  roleDescription: string;
  company: string;
  industry: string;
  /** Job title in that workplace (e.g. סוכן שטח / מנהל מכירות / סמנכ״ל). */
  roleTitle: string;
  /** Key achievements in that role, as the candidate wrote them. */
  achievements: string;
};

export function composeLanguages(form: FormData, sanitize: SanitizeFn): string {
  const parts: string[] = [];
  for (const [flag, levelName, label] of LANG_KEYS) {
    if (form.get(flag) !== "on") continue;
    const level = sanitize(form.get(levelName), 40);
    parts.push(level ? `${label}: ${level}` : label);
  }
  const other = sanitize(form.get("languagesOther"), 80);
  if (other) parts.push(other);
  return parts.join(" · ").slice(0, 300);
}

export function collectWorkHistory(form: FormData, sanitize: SanitizeFn): WorkHistoryEntry[] {
  const workplaces = form.getAll("whWorkplace");
  const fromYears = form.getAll("whFromYear");
  const toYears = form.getAll("whToYear");
  const roles = form.getAll("whRoleDescription");
  const companies = form.getAll("whCompany");
  const industries = form.getAll("whIndustry");
  const roleTitles = form.getAll("whRoleTitle");
  const achievements = form.getAll("whAchievements");
  const rows: WorkHistoryEntry[] = [];
  for (let i = 0; i < workplaces.length; i++) {
    const workplace = sanitize(workplaces[i], 150);
    if (!workplace) continue;
    rows.push({
      workplace,
      fromYear: sanitize(fromYears[i], 12),
      toYear: sanitize(toYears[i], 12),
      roleDescription: sanitize(roles[i], 1500),
      company: sanitize(companies[i], 150),
      industry: sanitize(industries[i], 100),
      roleTitle: sanitize(roleTitles[i], 120),
      achievements: (() => {
        const rawAch = achievements[i];
        return typeof rawAch === "string"
          ? rawAch.split(/\r?\n/).map((line: string) => sanitize(line, 400)).filter(Boolean).join("\n").slice(0, 1500)
          : sanitize(rawAch, 1500);
      })(),
    });
  }
  return rows.slice(0, 12);
}

export function formatWorkHistoryText(rows: WorkHistoryEntry[]): string {
  return rows
    .map((row, i) => {
      const years = [row.fromYear, row.toYear].filter(Boolean).join("–");
      const extra = [row.company, row.industry].filter(Boolean).join(" · ");
      const head = [years, row.roleTitle, row.workplace, extra].filter(Boolean).join(" · ");
      const body = [
        row.roleDescription ? `תיאור: ${row.roleDescription}` : "",
        row.achievements ? `הישגים: ${row.achievements}` : "",
      ].filter(Boolean);
      return `${i + 1}. ${head}${body.length ? `\n${body.join("\n")}` : ""}`;
    })
    .join("\n\n")
    .slice(0, 6000);
}

export function collectCvPolishExtraPayload(form: FormData, sanitize: SanitizeFn): Record<string, string> {
  const workHistory = collectWorkHistory(form, sanitize);
  const execSegments = form
    .getAll("execSegments")
    .map((v) => sanitize(v, 80))
    .filter(Boolean)
    .join(" · ")
    .slice(0, 240);
  // Template chosen in CvTemplatePicker (synced into the form's hidden
  // cv_template input). Whitelisted against the real themes in cv-templates.ts.
  const { cvTemplate, cvVariant } = normalizeCvTemplateChoice(form.get("cv_template"));
  // Density / font size picked in the full preview (whitelisted; empty = the template's own). The PDF uses the same.
  const fit = normalizeCvFit({ density: form.get("cv_fit_density"), fontSize: form.get("cv_fit_fontsize") });
  return {
    cvTemplate,
    cvVariant,
    cvFitDensity: fit?.density ?? "",
    cvFitFontSize: fit?.fontSize ?? "",
    cvCity: sanitize(form.get("cvCity"), 80),
    // Optional cover letter: the customer's own request and wording; nothing is generated from it here.
    coverLetterRequested: form.get("coverLetterRequested") ? "1" : "",
    coverLetterNotes: form.get("coverLetterRequested") ? sanitize(form.get("coverLetterNotes"), 1500) : "",
    portfolioSize: sanitize(form.get("portfolioSize"), 20),
    newAccountsMonthly: sanitize(form.get("newAccountsMonthly"), 20),
    targetAchievementPct: sanitize(form.get("targetAchievementPct") ?? form.get("execTargetPct") ?? form.get("metric_targets"), 20),
    debtCollectionExp: sanitize(form.get("debtCollectionExp"), 10),
    teamSizeManaged: sanitize(form.get("teamSizeManaged") ?? form.get("metric_team"), 80),
    annualRevenueManaged: sanitize(form.get("annualRevenueManaged") ?? form.get("metric_pnl"), 40),
    tradeAgreementsExp: sanitize(form.get("tradeAgreementsExp") ?? form.get("metric_agreements"), 200),
    incentiveModelsExp: sanitize(form.get("incentiveModelsExp"), 200),
    boardInterface: sanitize(form.get("boardInterface"), 120),
    languages: composeLanguages(form, sanitize),
    militaryService: sanitize(form.get("militaryService"), 80),
    militaryDetail: sanitize(form.get("militaryDetail"), 200),
    educationDegree: sanitize(form.get("educationDegree"), 80),
    educationInstitution: sanitize(form.get("educationInstitution"), 150),
    educationYears: sanitize(form.get("educationYears"), 40),
    execSegments,
    workHistoryJson: JSON.stringify(workHistory).slice(0, 8000),
    workHistoryText: formatWorkHistoryText(workHistory),
  };
}

const ADMIN_EXTRA_LINES: Array<[string, string]> = [
  ["עיר מגורים", "cvCity"],
  ["שפות", "languages"],
  ["שירות צבאי", "militaryService"],
  ["פירוט שירות", "militaryDetail"],
  ["תואר / הכשרה", "educationDegree"],
  ["מוסד לימודים", "educationInstitution"],
  ["שנות לימוד", "educationYears"],
  ["היסטוריית עבודה", "workHistoryText"],
  ["גודל תיק לקוחות", "portfolioSize"],
  ["פתיחת נקודות בחודש", "newAccountsMonthly"],
  ["עמידה ביעד", "targetAchievementPct"],
  ["גבייה / אובליגו", "debtCollectionExp"],
  ["סגמנטים B2B", "execSegments"],
  ["מחזור שנתי מנוהל", "annualRevenueManaged"],
  ["גודל צוות מנוהל", "teamSizeManaged"],
  ["הסכמי סחר", "tradeAgreementsExp"],
  ["תוכניות תמרוץ", "incentiveModelsExp"],
  ["ממשק לדירקטוריון", "boardInterface"],
];

export function cvIntakeExtraHtml(
  payload: Record<string, unknown>,
  escapeHtml: (s: string) => string,
): string {
  return ADMIN_EXTRA_LINES.map(([label, key]) => {
    const raw = payload[key];
    const value = typeof raw === "string" ? raw.trim() : "";
    if (!value) return "";
    if (key === "workHistoryText") {
      return `<p><strong>${label}:</strong></p><pre style="white-space:pre-wrap;font-family:inherit;background:#f8f9fa;padding:12px;border-radius:8px">${escapeHtml(value)}</pre>`;
    }
    return `<p><strong>${label}:</strong> ${escapeHtml(value)}</p>`;
  }).join("");
}
