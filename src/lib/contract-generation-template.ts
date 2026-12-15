// Deterministic clause assembly - never AI-written, never a legal opinion.
// Every value comes directly from what the requester typed in; a field
// left blank is simply omitted from the contract rather than filled with
// an invented default. This mirrors the "NULL > GUESS" principle used
// throughout this codebase's other real-data work. The generated document
// is explicitly labeled a draft for discussion with a lawyer, matching the
// same "not legal advice" disclaimer already used in before-sign-config.ts.

import type { ContractGenerationRow } from "./contract-generation-db";
import { escapeHtml } from "./admin-shell";
import { LEGAL_DISCLAIMER_PARAGRAPHS } from "./legal-disclaimer";
import { knowledgeAppendixHtml } from "./knowledge-report";
import { scanContractKeywords } from "./knowledge-match";

const EMPLOYMENT_TYPE_LABELS: Record<string, string> = {
  full_time: "משרה מלאה",
  part_time: "משרה חלקית",
};

export function generateContractHtml(row: ContractGenerationRow): string {
  const parties = `
    <section>
      <h2>1. הצדדים להסכם</h2>
      <p><strong>המעסיק:</strong> ${escapeHtml(row.employer_name)}</p>
      <p><strong>העובד/ת:</strong> ${escapeHtml(row.employee_name || "[שם העובד/ת]")}</p>
      <p><strong>התפקיד:</strong> ${escapeHtml(row.role_title)}</p>
      ${row.start_date ? `<p><strong>תאריך תחילת עבודה:</strong> ${escapeHtml(row.start_date)}</p>` : ""}
      ${row.employment_type ? `<p><strong>היקף משרה:</strong> ${escapeHtml(EMPLOYMENT_TYPE_LABELS[row.employment_type] ?? row.employment_type)}</p>` : ""}
    </section>`;

  const hours = (row.work_hours || row.work_days) ? `
    <section>
      <h2>2. שעות ומקום עבודה</h2>
      ${row.work_days ? `<p><strong>ימי עבודה:</strong> ${escapeHtml(row.work_days)}</p>` : ""}
      ${row.work_hours ? `<p><strong>שעות עבודה:</strong> ${escapeHtml(row.work_hours)}</p>` : ""}
    </section>` : "";

  const compensation = `
    <section>
      <h2>3. תמורה</h2>
      ${row.base_salary ? `<p><strong>שכר בסיס:</strong> ${escapeHtml(row.base_salary)}</p>` : `<p class="tbd">שכר בסיס - לא צוין, יש להשלים</p>`}
      ${row.commission_summary ? `<p><strong>עמלות ובונוסים:</strong> ${escapeHtml(row.commission_summary)}</p>` : ""}
    </section>`;

  const benefits = (row.vehicle_terms || row.benefits_summary) ? `
    <section>
      <h2>4. הטבות</h2>
      ${row.vehicle_terms ? `<p><strong>רכב:</strong> ${escapeHtml(row.vehicle_terms)}</p>` : ""}
      ${row.benefits_summary ? `<p><strong>הטבות נוספות:</strong> ${escapeHtml(row.benefits_summary)}</p>` : ""}
    </section>` : "";

  const leave = `
    <section>
      <h2>5. חופשה, מחלה ופנסיה</h2>
      <p>העובד/ת יהיה/תהיה זכאי/ת לימי חופשה, ימי מחלה והפרשות פנסיוניות בהתאם להוראות הדין (חוק חופשה שנתית, חוק דמי מחלה, וחוק פנסיה חובה) כמינימום מחייב.</p>
      ${row.vacation_days ? `<p><strong>ימי חופשה שנתיים מוסכמים:</strong> ${row.vacation_days} (לא פחות מהמינימום הקבוע בחוק)</p>` : ""}
    </section>`;

  const termination = (row.notice_period_days || row.probation_months) ? `
    <section>
      <h2>6. תקופת ניסיון וסיום העסקה</h2>
      ${row.probation_months ? `<p><strong>תקופת ניסיון:</strong> ${row.probation_months} חודשים</p>` : ""}
      ${row.notice_period_days ? `<p><strong>הודעה מוקדמת:</strong> ${row.notice_period_days} ימים, או כמינימום הקבוע בחוק הודעה מוקדמת לפיטורים ולהתפטרות - לפי הגבוה מביניהם.</p>` : ""}
    </section>` : "";

  let nextSection = 7;
  const nonCompeteConfidentiality = (row.non_compete || row.confidentiality) ? `
    <section>
      <h2>${nextSection++}. סודיות ואי-תחרות</h2>
      ${row.confidentiality ? `<p>העובד/ת מתחייב/ת לשמור בסודיות מוחלטת על כל מידע עסקי, מסחרי ומקצועי שהגיע לידיעתו/ה במסגרת העבודה, הן במהלך תקופת ההעסקה והן לאחריה.</p>` : ""}
      ${row.non_compete ? `<p><strong>הגבלת תחרות:</strong> ${escapeHtml(row.non_compete)} - <em>יש לשים לב: תניות אי-תחרות כפופות למבחנים מחמירים (הלכת סער) ואינן אכיפות באופן גורף. לבדיקת עודד / עורך דין.</em></p>` : ""}
    </section>` : "";

  const additional = row.additional_terms ? `
    <section>
      <h2>${nextSection++}. תנאים נוספים</h2>
      <p>${escapeHtml(row.additional_terms).replace(/\n/g, "<br>")}</p>
    </section>` : "";

  const disclaimer = `
    <section class="disclaimer">
      <p><strong>הבהרה:</strong> מסמך זה הינו טיוטה לדיון בין הצדדים, מורכבת אוטומטית מהנתונים שהוזנו על ידכם. ${LEGAL_DISCLAIMER_PARAGRAPHS.join(" ")}</p>
    </section>`;

  // Addition (2.10.2026): the details section 2(a) of the Notice to Employee Law, 2002 requires
  // in the written notice of working conditions, and the sentence section 2(b) requires.
  // Text fetched from Hebrew Wikisource (free source). A missing detail is left as a bracketed
  // placeholder for the parties to complete — never filled with a guess.
  const fill = (v: string | null | undefined, hint: string) => (v && v.trim() ? escapeHtml(v) : `<span class="todo">[להשלים: ${hint}]</span>`);
  const noticeLaw = `
    <section class="notice-law">
      <h2>${nextSection}. פרטים שהחוק דורש בהודעה לעובד <small>(תוספת)</small></h2>
      <p class="muted">לפי סעיף 2(א) לחוק הודעה לעובד ולמועמד לעבודה (תנאי עבודה והליכי מיון וקבלה לעבודה), התשס״ב-2002. מה שמסומן "להשלים" — משלימים לפני החתימה.</p>
      <ol>
        <li>זהות המעסיק והעובד: ${fill(row.employer_name, "שם המעסיק")} / ${fill(row.employee_name, "שם העובד/ת")}</li>
        <li>תאריך תחילת העבודה: ${fill(row.start_date, "תאריך")}. תקופת ההעסקה: <span class="todo">[להשלים: לתקופה קצובה (עד מתי) או לא לתקופה קצובה]</span></li>
        <li>עיקרי התפקיד: ${fill(row.role_title, "תיאור התפקיד")}</li>
        <li>הממונה הישיר (שם או תפקיד): <span class="todo">[להשלים]</span></li>
        <li>סך התשלומים כשכר עבודה: ${fill([row.base_salary, row.commission_summary].filter(Boolean).join(" · "), "שכר ועמלות")}. מועד תשלום השכר: <span class="todo">[להשלים]</span></li>
        <li>אורך יום או שבוע העבודה הרגיל: ${fill([row.work_days, row.work_hours].filter(Boolean).join(" · "), "ימים ושעות")}</li>
        <li>יום המנוחה השבועי: <span class="todo">[להשלים]</span></li>
        <li>תשלומים לתנאים סוציאליים (סוגים, והגופים שאליהם מועברים, למשל קרן הפנסיה): ${fill(row.benefits_summary, "פירוט")}${row.benefits_summary ? ` <span class="todo">[לוודא שמצוין שם הגוף המקבל]</span>` : ""}</li>
        <li>אם יש הסכם קיבוצי החל על העובד: שם ארגון העובדים והמען שלו. <span class="todo">[להשלים, אם רלוונטי]</span></li>
      </ol>
      <p>אין באמור בהודעה זו כדי לגרוע מכל זכות המוקנית לעובד מכוח כל דין, צו הרחבה, הסכם קיבוצי, חוזה עבודה או חוזה אחר הנוגע לתנאי עבודתו.</p>
      <p class="muted">מקור: נוסח החוק בוויקיטקסט (חינמי) — https://he.wikisource.org/wiki/חוק_הודעה_לעובד_ולמועמד_לעבודה_(תנאי_עבודה_והליכי_מיון_וקבלה_לעבודה). נוסח לדוגמה — כדאי לבדוק עם עורך דין לפני שימוש.</p>
    </section>`;

  const checklist = scanContractKeywords(
    [row.non_compete, row.commission_summary, row.vehicle_terms, row.benefits_summary, row.additional_terms, row.base_salary]
      .filter(Boolean)
      .join("\n"),
  );
  const knowledge = knowledgeAppendixHtml("contract-generation", checklist);

  return `<div class="contract-doc">
    <h1>הסכם העסקה - טיוטה</h1>
    ${parties}${hours}${compensation}${benefits}${leave}${termination}${nonCompeteConfidentiality}${additional}${noticeLaw}${knowledge}${disclaimer}
  </div>`;
}
