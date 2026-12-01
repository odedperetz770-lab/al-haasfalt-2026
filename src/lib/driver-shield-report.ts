import { knowledgeAppendixHtml } from "./knowledge-report";
import { escapeHtml } from "./admin-shell";
import { formatAppealChannelsHtml, type AppealChannel } from "./driver-shield-authorities";
import { DRIVER_TRANSFER_COPY } from "../content/disclaimers";
import { verifiedFactText } from "./legal-facts";
import { smallClaimsFeePhrase } from "./small-claims-ceiling";

/**
 * Generic "how to submit" steps - the procedural shape (find the appeal
 * page, enter ticket details, attach the letter, keep the confirmation) is
 * the same across Israeli portals, but exact button/page wording differs
 * per authority and was not individually verified for all of them. Phrased
 * as guidance, not a claim that this exact wording appears on every site.
 */
function howToSubmitHtml(ticketType: "police" | "municipal" | string, requestType?: string): string {
  const isMuni = ticketType === "municipal";
  // X4 stage 8: one extra line for the "move the report to another driver" route.
  const transferDeadline = requestType === "driver_transfer" ? verifiedFactText("traffic-owner-transfer-days") : null;
  const transferLine = requestType === "driver_transfer" ? `<p style="margin:0 0 14px 0;font-size:14px;color:#334155;">${escapeHtml(DRIVER_TRANSFER_COPY.guideLine)}${transferDeadline ? ` ${escapeHtml(DRIVER_TRANSFER_COPY.deadlinePrefix)} ${escapeHtml(transferDeadline)}.` : ""}</p>` : "";
  return `
    <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:20px;margin:16px 0;line-height:1.7;color:#1e293b;">
      <h3 style="margin-top:0;color:#0f172a;font-size:16px;font-weight:bold;">מדריך הגשה צעד-אחר-צעד (המדריך המלא לסיום הטיפול):</h3>
      ${transferLine}
      
      <div style="margin-bottom:14px;">
        <strong style="color:#2563eb;">שלב 1: בדיקת הקובץ והדפסה / חתימה</strong>
        <p style="margin:4px 0 0 0;font-size:14px;color:#334155;">
          קראו את המכתב שלמעלה בעיון, ודאו שכל הפרטים והתאריכים מדויקים, וחתמו בתחתיתו (חתימה ידנית או דיגיטלית).
        </p>
      </div>

      <div style="margin-bottom:14px;">
        <strong style="color:#f59e0b;">שלב 2: צירוף נספחים וראיות מהשטח (חובה)</strong>
        <p style="margin:4px 0 0 0;font-size:14px;color:#334155;">
          הכינו צילום קריא של הדוח המקורי, צילומי תמרורים/מצלמות מהשטח, איכונים, ותעודת משלוח (אם ציינתם פריקה/טעינה מסחרית).
        </p>
      </div>

      <div style="margin-bottom:16px;">
        <strong style="color:#059669;">שלב 3: הגשה בערוץ המתאים</strong>
        <div style="display:flex;flex-direction:column;gap:10px;margin-top:8px;">
          <div style="background:#f0f9ff;border-right:4px solid #2563eb;padding:10px 14px;border-radius:8px;">
            <p style="margin:0 0 6px 0;font-weight:bold;font-size:13.5px;color:#1e3a8a;">עבור דוחות משטרת ישראל (מפנ״א):</p>
            <p style="margin:0 0 8px 0;font-size:13px;color:#334155;">הגשה מקוונת בטופס מרכז פניות נהגים: בחרו 'בקשה לביטול דוח' או 'בקשה להישפט'.</p>
            <a href="https://www.gov.il/he/service/drivers_inquiries_forms" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#2563eb;color:#ffffff;padding:8px 16px;font-size:13px;font-weight:bold;border-radius:8px;text-decoration:none;">
              להשגה ב-gov.il (מפנ״א) ↗
            </a>
          </div>

          <div style="background:#fffbeb;border-right:4px solid #d97706;padding:10px 14px;border-radius:8px;">
            <p style="margin:0 0 6px 0;font-weight:bold;font-size:13.5px;color:#92400e;">עבור דוחות עירייה / פיקוח מקומי:</p>
            <p style="margin:0 0 8px 0;font-size:13px;color:#334155;">חניה עירונית אינה מוגשת במשטרה! יש לפנות ישירות לפורטל העירייה הספציפית שנתנה את הדוח.</p>
            <a href="https://www.gov.il/he/departments/units/center_local_authorities/govil-landing-page" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#d97706;color:#ffffff;padding:8px 16px;font-size:13px;font-weight:bold;border-radius:8px;text-decoration:none;">
              איתור פורטל הרשות המקומית (gov.il) ↗
            </a>
          </div>

          <div style="background:#ecfdf5;border-right:4px solid #059669;padding:10px 14px;border-radius:8px;">
            <p style="margin:0 0 6px 0;font-weight:bold;font-size:13.5px;color:#065f46;">עבור תביעות קטנות (בתי משפט):</p>
            <p style="margin:0 0 8px 0;font-size:13px;color:#334155;">הגשה מקוונת במערכת 'נט המשפט' בהזדהות לאומית (אגרה בסיסית: ${smallClaimsFeePhrase()}).</p>
            <a href="https://www.gov.il/he/service/filing_a_small_claim" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#059669;color:#ffffff;padding:8px 16px;font-size:13px;font-weight:bold;border-radius:8px;text-decoration:none;">
              מדריך והגשת תביעה קטנה ב-gov.il ↗
            </a>
          </div>
        </div>
      </div>

      <div>
        <strong style="color:#475569;">שלב 4: שמירת מספר מעקב ואסמכתא</strong>
        <p style="margin:4px 0 0 0;font-size:14px;color:#334155;">
          מיד לאחר השליחה באתר הרלוונטי, שמרו צילום מסך או אישור קליטה עם מספר הפנייה למעקב.
        </p>
      </div>
    </div>`;
}

export function buildDriverShieldLetterHtml(args: {
  name: string;
  letter: string;
  channels: AppealChannel[];
  pointsNote?: string;
  extraHits?: string[];
  ticketType?: "police" | "municipal" | string;
  requestType?: string;
}): string {
  return `<article dir="rtl" style="font-family:Heebo,sans-serif;max-width:800px;overflow-wrap:anywhere;word-break:break-word">
    <h1>טיוטת מכתב — מגן נהג</h1>
    <p>שלום ${escapeHtml(args.name)}. זה מסמך עבודה לפי הדוח שהועלה ומאגר הידע של השירות. אינו ייעוץ משפטי ואינו הבטחה לביטול.</p>
    <p>ההגשה בפועל היא באחריותכם, דרך הפורטל הרשמי — לפי ההנחיה למטה.</p>
    ${args.pointsNote ? `<p><strong>רף ניקוד (דוח זה בלבד):</strong> ${escapeHtml(args.pointsNote)}</p>` : ""}
    <h2>המכתב</h2>
    <pre style="white-space:pre-wrap;font-family:inherit;background:#f8fafc;padding:1rem;border-radius:12px">${escapeHtml(args.letter)}</pre>
    <h2>לאן להגיש</h2>
    ${formatAppealChannelsHtml(args.channels)}
    <h2>איך להגיש בפועל</h2>
    ${howToSubmitHtml(args.ticketType ?? "police", args.requestType)}
    ${knowledgeAppendixHtml("driver-shield", args.extraHits ?? [])}
  </article>`;
}
