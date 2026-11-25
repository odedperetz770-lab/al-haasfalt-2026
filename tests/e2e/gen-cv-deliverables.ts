// Run with the repo's strip-types hook (see core-services.e2e.mjs). Writes the CV files the worker would store after approval:
// Word (cvToDocx) and the designed / ATS HTML (renderCvHtml). The HTML is turned into PDF by the E2E suite with local Chromium
// (stand-in for the Cloudflare BROWSER binding, which wrangler --local does not provide).
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { cvToDocx } from "../../src/lib/cv-docx.ts";
import { renderCvHtml } from "../../src/lib/cv-templates.ts";
import { cvFontCss } from "../../src/lib/cv-fonts.ts";
import type { CvData } from "../../src/lib/cv-model.ts";

const out = process.argv[2];
const base = process.argv[3];
mkdirSync(out, { recursive: true });

const he: CvData = {
  lang: "he",
  basics: {
    name: "דנה כהן-לוי",
    label: "סוכנת מכירות שטח B2B",
    email: "dana.levi.e2e@example.com",
    phone: "052-3456781",
    location: "ראשון לציון",
    summary: "סוכנת מכירות שטח עם 7 שנות ניסיון בתחום כלי העבודה וחומרי הבניין. מנהלת תיק של 120 לקוחות פעילים באזור המרכז והשרון, עם עמידה עקבית ביעדים.",
  },
  work: [
    { name: "אלפא כלי עבודה בע\"מ", position: "סוכנת מכירות שטח", startDate: "2019", endDate: "", summary: "ניהול תיק לקוחות B2B באזור המרכז.", highlights: ["פתיחת 25 נקודות מכירה חדשות", "עמידה ביעד חודשי ב-11 מתוך 12 חודשים", "גידול של 18% במחזור התיק"] },
    { name: "בטא חומרי בניין", position: "נציגת מכירות", startDate: "2016", endDate: "2019", highlights: ["ניהול קו לקוחות קבלנים", "שימור 90% מהלקוחות"] },
  ],
  education: [{ institution: "המכללה למינהל", studyType: "תעודת הסמכה", area: "מכירות ושיווק", startDate: "2014", endDate: "2016" }],
  skills: ["משא ומתן", "פתיחת לקוחות", "סגירת עסקאות", "ניהול זמן"],
  tools: ["CRM", "Excel"],
  languages: [{ language: "עברית", fluency: "שפת אם" }, { language: "אנגלית", fluency: "טובה" }],
  service: "צה\"ל, חיל הלוגיסטיקה, 2012–2014",
  extras: ["רישיון נהיגה ב', רכב חברה", "אזור פעילות: מרכז והשרון"],
  achievements: ["25 נקודות מכירה חדשות בשנה", "גידול של 18% במחזור"],
  targetJob: { title: "סוכנת מכירות שטח", company: "אלפא כלי עבודה" },
};
const en: CvData = {
  lang: "en",
  basics: { name: "Dana Cohen-Levi", label: "Field sales agent (B2B)", email: "dana.levi.e2e@example.com", phone: "052-3456781", location: "Rishon LeZion", summary: "Field sales agent with 7 years of B2B experience in tools and building materials, managing 120 active accounts in central Israel." },
  work: [{ name: "Alpha Tools Ltd.", position: "Field sales agent", startDate: "2019", endDate: "", highlights: ["Opened 25 new points of sale", "Met the monthly quota in 11 of 12 months"] }],
  education: [{ institution: "College of Management", studyType: "Diploma", area: "Sales and marketing", startDate: "2014", endDate: "2016" }],
  skills: ["Negotiation", "Account opening", "Closing"],
  languages: [{ language: "Hebrew", fluency: "Native" }, { language: "English", fluency: "Good" }],
};

const fontCss = cvFontCss(`${base}/fonts/cv`);
const written: string[] = [];
for (const cv of [he, en]) {
  writeFileSync(join(out, `cv-${cv.lang}.docx`), await cvToDocx(cv));
  written.push(`cv-${cv.lang}.docx`);
  for (const template of ["classic", "executive", "sidebar", "timeline", "agency", "compact"] as const) {
    for (const variant of ["designed", "ats"] as const) {
      const html = renderCvHtml(cv, { template, variant, fontCss });
      const name = `cv-${cv.lang}-${template}-${variant}.html`;
      writeFileSync(join(out, name), html);
      written.push(name);
    }
  }
}
console.log(JSON.stringify(written));
