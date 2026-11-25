/** Structured CV draft from intake fields only — never invents achievements. */

import { knowledgeAppendixHtml } from "./knowledge-report";

export function buildCvDraftHtml(args: {
  track: string;
  name: string;
  phone: string;
  email: string;
  desiredRole?: string;
  workArea?: string;
  experience?: string;
  salesDomain?: string;
  standoutQualities?: string;
  underratedAchievements?: string;
  freeText?: string;
  atsPercent?: number | null;
  atsMatched?: string[];
  atsMissing?: string[];
  extractedClip?: string;
  extra?: Record<string, string>;
  aiSuggestion?: { summary: string; actionBullets: string[]; skillsKeywords: string[] } | null;
}): string {
  const exec = args.track === "executive";
  const title = exec ? "טיוטת קו״ח — מסלול בכירים / מנהלי מכירות" : "טיוטת קו״ח — סוכן ומנהל שטח";
  const star = exec
    ? "נוסחת STAR לבכירים: פועל + היקף P&amp;L / צוות / הסכמי סחר + תוצאה באחוזים או במחזור. אין להמציא מספרים שלא נמסרו."
    : "נוסחת STAR לשטח: פועל + טריטוריה / תיק לקוחות + מדד (פתיחת נקודות, עמידה ביעד). אין להמציא מספרים שלא נמסרו.";
  const line = (label: string, value?: string) =>
    value?.trim() ? `<p><strong>${label}:</strong> ${escape(value)}</p>` : "";

  return `<article dir="rtl" style="font-family:Heebo,sans-serif;max-width:720px">
    <h1>${title}</h1>
    <p>טיוטת עבודה פנימית למנהל: מהטופס, מהטקסט שחולץ וממנוע ATS. נשלחת ללקוח רק אחרי אישור במערכת הניהול. אין המצאת הישגים.</p>
    <h2>${escape(args.name)}</h2>
    <p>${escape(args.phone)} · ${escape(args.email)}</p>
    ${line("תבנית עיצוב שנבחרה", [args.extra?.cvTemplate, args.extra?.cvVariant === "ats" ? "ATS" : ""].filter(Boolean).join(" · "))}
    ${line("תפקיד מבוקש", args.desiredRole)}
    ${line("אזור", args.workArea)}
    ${line("תחום", args.salesDomain)}
    ${line("ניסיון", args.experience)}
    ${args.extra?.workHistoryText ? `<h3>היסטוריית עבודה</h3><pre style="white-space:pre-wrap;font-family:inherit">${escape(args.extra.workHistoryText)}</pre>` : ""}
    ${line("שפות", args.extra?.languages)}
    ${line("שירות צבאי", /לא רלוונטי|לא שירת|פטור/.test(args.extra?.militaryService ?? "") ? "" : [args.extra?.militaryService, args.extra?.militaryDetail].filter(Boolean).join(" — "))}
    ${line("השכלה", [args.extra?.educationDegree, args.extra?.educationInstitution, args.extra?.educationYears].filter(Boolean).join(" · "))}
    ${line("מחזור מנוהל", args.extra?.annualRevenueManaged)}
    ${line("צוות מנוהל", args.extra?.teamSizeManaged)}
    ${line("ממשק לדירקטוריון", args.extra?.boardInterface)}
    ${args.atsPercent != null ? `<p><strong>התאמת מילות מפתח (${exec ? "ניהול/סחר" : "שטח"}):</strong> ${args.atsPercent}%</p>` : ""}
    ${args.atsMatched?.length ? `<p><strong>נמצאו במסמך:</strong> ${escape(args.atsMatched.join(", "))}</p>` : ""}
    ${args.atsMissing?.length ? `<p><strong>חסרות במסמך (לא הומצאו):</strong> ${escape(args.atsMissing.join(", "))}</p>` : ""}
    ${args.extractedClip?.trim() ? `<h3>ציטוט מהקובץ שהועלה</h3><pre style="white-space:pre-wrap;font-family:inherit">${escape(args.extractedClip.trim().slice(0, 1200))}</pre>` : ""}
    ${
      args.aiSuggestion
        ? `<div style="background:#fff7ed;border-right:4px solid #f97316;padding:14px;margin:16px 0;border-radius:8px">
      <h3 style="margin-top:0">הצעת ניסוח מ-AI (לבדיקה ועריכה — לא לשליחה כמו שהיא)</h3>
      <p><strong>תקציר מוצע:</strong> ${escape(args.aiSuggestion.summary)}</p>
      ${args.aiSuggestion.actionBullets.length ? `<ul>${args.aiSuggestion.actionBullets.map((b) => `<li>${escape(b)}</li>`).join("")}</ul>` : ""}
      ${args.aiSuggestion.skillsKeywords.length ? `<p><strong>מילות מפתח:</strong> ${escape(args.aiSuggestion.skillsKeywords.join(", "))}</p>` : ""}
    </div>`
        : ""
    }
    <h3>דיווח עצמי — לא מאומת</h3>
    ${line("מה מייחד", args.standoutQualities)}
    ${line("הישגים שלדעתו חסרים במסמך", args.underratedAchievements)}
    ${line("טקסט חופשי", args.freeText)}
    <p style="background:#f4f4f4;padding:12px">${star}</p>
    ${knowledgeAppendixHtml("cv-polish")}
  </article>`;
}

function escape(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
