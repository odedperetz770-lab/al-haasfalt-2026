/**
 * document-delivery-email.ts
 * מודול הפקת תבנית מייל מסמך מוכן + מדריך הגשה צעד-אחר-צעד עבור לקוחות "על האספלט"
 */

import { smallClaimsFeePhrase } from "./small-claims-ceiling.ts";

export interface DocumentDeliveryEmailOptions {
  customerName: string;
  serviceName: string; // למשל: "מגן נהג - פענוח דוח וטיוטת מכתב" או "כתב תביעה קטנה" או "כתב הגנה"
  documentUrl?: string; // קישור לפתיחת/הורדת המסמך או טופס ההגשה
  selectedChannel?: "police" | "small_claim" | "municipal" | "all";
  /** Free 72h revision link (see revision-window.ts). */
  revision?: { html: string; text: string };
}

export interface DocumentDeliveryEmailResult {
  subject: string;
  html: string;
  text: string;
}

export function buildDocumentDeliveryEmail(options: DocumentDeliveryEmailOptions): DocumentDeliveryEmailResult {
  const { customerName, serviceName, documentUrl, selectedChannel = "all", revision } = options;

  const subject = `[על האספלט] המסמך המוכן שלך + מדריך הגשה צעד-אחר-צעד`;

  const showPolice = selectedChannel === "police" || selectedChannel === "all";
  const showSmallClaim = selectedChannel === "small_claim" || selectedChannel === "all";
  const showMunicipal = selectedChannel === "municipal" || selectedChannel === "all";

  const text = `
שלום ${customerName},
מצורף למייל זה קובץ המסמך המקצועי שהוכן עבורך: ${serviceName}.

${documentUrl ? `קישור לצפייה והורדת המסמך: ${documentUrl}\n` : ""}
כדי שהפנייה שלך תטופל בהצלחה, פעל בדיוק לפי השלבים הבאים:

שלב 1: בדיקה וחתימה
1. פתח את הקובץ המצורף וקרא אותו בעיון.
2. ודא שכל הפרטים האישיים, מספרי הדוח/התיק והתאריכים מדויקים.
3. חתום במקום המיועד בתחתית המסמך (חתימה ידנית לאחר הדפסה, או חתימה דיגיטלית).

שלב 2: הכנת הנספחים (חובה!)
לפני השליחה, ודא שמצורפים המסמכים הבאים:
• צילום קריא של הדוח / הודעת התשלום / כתב התביעה המקורי.
• כל ראיה תומכת: תמונות מהשטח, צילומי תמרורים, איכונים, קבלות, תיעוד התכתבויות.

שלב 3: לאן ואיך מגישים?
בחר את הערוץ הרלוונטי לפנייתך:
${showPolice ? `
 א. דוח תנועה של משטרת ישראל (מפנ"א):
ההגשה מתבצעת באופן מקוון באתר הרשמי של מרכז פניות נהגים:
קישור ישיר: https://www.gov.il/he/service/drivers_inquiries_forms
(בוחרים בטופס: 'בקשה לביטול דוח' או 'בקשה להישפט', ומצרפים את הקובץ שקיבלת מאיתנו).
` : ""}${showSmallClaim ? `
 ב. תביעה קטנה (הרשות השופטת):
ההגשה מתבצעת באופן מקוון במערכת 'נט המשפט' בהזדהות לאומית:
קישור למדריך והגשה: https://www.gov.il/he/service/filing_a_small_claim
(אגרה בסיסית של ${smallClaimsFeePhrase()}, משולמת באתר בתי המשפט).
` : ""}${showMunicipal ? `
 ג. דוח חניה / פיקוח של עירייה (רשות מקומית):
יש להיכנס לאתר העירייה הספציפית שנתנה את הדוח, לגשת לאזור 'ערעור על דוח חניה' ולהעלות את המסמך החתום.
` : ""}
שלב 4: שמירת אסמכתא
מיד לאחר השליחה באתר הרלוונטי, שמור צילום מסך או אישור קליטה עם מספר הפנייה למעקב.

${revision ? `${revision.text}\n\n` : ""}לכל שאלה או הבהרה, צוות "על האספלט" עומד לרשותך.
בהצלחה!
`.trim();

  const html = `
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8">
  <title>${escapeXml(subject)}</title>
</head>
<body style="margin: 0; padding: 24px 12px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; color: #1e293b; line-height: 1.6; text-align: right;" dir="rtl">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 620px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.06);">
    <!-- Header -->
    <tr>
      <td style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 28px 32px; text-align: center; border-bottom: 4px solid #f59e0b;">
        <h1 style="color: #ffffff; font-size: 20px; font-weight: 800; margin: 0; letter-spacing: -0.5px;">על האספלט</h1>
        <p style="color: #cbd5e1; font-size: 13px; margin: 6px 0 0 0; font-weight: 500;">המסמך המוכן שלך + מדריך הגשה צעד-אחר-צעד</p>
      </td>
    </tr>

    <!-- Body -->
    <tr>
      <td style="padding: 32px 28px;">
        <p style="font-size: 16px; margin: 0 0 16px 0;">שלום <strong>${escapeXml(customerName)}</strong>,</p>
        <p style="font-size: 15px; margin: 0 0 20px 0; color: #334155;">
          מצורף למייל זה קובץ המסמך המקצועי שהוכן עבורך: <strong>${escapeXml(serviceName)}</strong>.
        </p>

        ${documentUrl ? `
        <div style="text-align: center; margin: 24px 0;">
          <a href="${escapeXml(documentUrl)}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: #f59e0b; color: #0f172a; padding: 13px 28px; font-size: 15px; font-weight: 700; border-radius: 10px; text-decoration: none; box-shadow: 0 2px 6px rgba(245, 158, 11, 0.35);">
            📄 פתיחת המסמך והורדה (PDF) ←
          </a>
        </div>
        ` : ""}

        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px 20px; margin: 24px 0;">
          <p style="margin: 0; font-size: 14px; font-weight: 700; color: #0f172a;">
            💡 כדי שהפנייה שלך תטופל בהצלחה, פעל בדיוק לפי השלבים הבאים:
          </p>
        </div>

        <!-- Step 1 -->
        <div style="margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid #f1f5f9;">
          <h3 style="margin: 0 0 10px 0; font-size: 15px; font-weight: 700; color: #0f172a;">
            שלב 1: בדיקה וחתימה
          </h3>
          <ol style="margin: 0; padding-right: 22px; font-size: 14px; color: #334155; line-height: 1.7;">
            <li style="margin-bottom: 4px;">פתח את הקובץ המצורף וקרא אותו בעיון.</li>
            <li style="margin-bottom: 4px;">ודא שכל הפרטים האישיים, מספרי הדוח/התיק והתאריכים מדויקים.</li>
            <li style="margin-bottom: 4px;">חתום במקום המיועד בתחתית המסמך (חתימה ידנית לאחר הדפסה, או חתימה דיגיטלית).</li>
          </ol>
        </div>

        <!-- Step 2 -->
        <div style="margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid #f1f5f9;">
          <h3 style="margin: 0 0 10px 0; font-size: 15px; font-weight: 700; color: #0f172a;">
            שלב 2: הכנת הנספחים (חובה!)
          </h3>
          <p style="margin: 0 0 8px 0; font-size: 14px; color: #334155;">לפני השליחה, ודא שמצורפים המסמכים הבאים:</p>
          <ul style="margin: 0; padding-right: 22px; font-size: 14px; color: #334155; line-height: 1.7;">
            <li style="margin-bottom: 4px;">צילום קריא של הדוח / הודעת התשלום / כתב התביעה המקורי.</li>
            <li style="margin-bottom: 4px;">כל ראיה תומכת: תמונות מהשטח, צילומי תמרורים, איכונים, קבלות, תיעוד התכתבויות.</li>
          </ul>
        </div>

        <!-- Step 3 -->
        <div style="margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid #f1f5f9;">
          <h3 style="margin: 0 0 12px 0; font-size: 15px; font-weight: 700; color: #0f172a;">
            שלב 3: לאן ואיך מגישים?
          </h3>
          <p style="margin: 0 0 12px 0; font-size: 14px; color: #64748b;">בחר את הערוץ הרלוונטי לפנייתך:</p>

          ${showPolice ? `
          <div style="background: #ffffff; border: 1px solid #cbd5e1; border-right: 4px solid #2563eb; border-radius: 8px; padding: 14px 16px; margin-bottom: 14px;">
            <p style="margin: 0 0 6px 0; font-weight: 700; font-size: 14px; color: #1e3a8a;">
              א. דוח תנועה של משטרת ישראל (מפנ"א):
            </p>
            <p style="margin: 0 0 6px 0; font-size: 13.5px; color: #334155;">
              ההגשה מתבצעת באופן מקוון באתר הרשמי של מרכז פניות נהגים:
            </p>
            <p style="margin: 0 0 6px 0; font-size: 13.5px;">
              <strong>קישור ישיר:</strong>
              <a href="https://www.gov.il/he/service/drivers_inquiries_forms" target="_blank" rel="noopener noreferrer" style="color: #2563eb; text-decoration: underline; font-weight: 600;">
                gov.il/service/drivers_inquiries_forms
              </a>
            </p>
            <p style="margin: 0; font-size: 12.5px; color: #64748b;">
              (בוחרים בטופס: 'בקשה לביטול דוח' או 'בקשה להישפט', ומצרפים את הקובץ שקיבלת מאיתנו).
            </p>
          </div>
          ` : ""}

          ${showSmallClaim ? `
          <div style="background: #ffffff; border: 1px solid #cbd5e1; border-right: 4px solid #059669; border-radius: 8px; padding: 14px 16px; margin-bottom: 14px;">
            <p style="margin: 0 0 6px 0; font-weight: 700; font-size: 14px; color: #065f46;">
              ב. תביעה קטנה (הרשות השופטת):
            </p>
            <p style="margin: 0 0 6px 0; font-size: 13.5px; color: #334155;">
              ההגשה מתבצעת באופן מקוון במערכת 'נט המשפט' בהזדהות לאומית:
            </p>
            <p style="margin: 0 0 6px 0; font-size: 13.5px;">
              <strong>קישור למדריך והגשה:</strong>
              <a href="https://www.gov.il/he/service/filing_a_small_claim" target="_blank" rel="noopener noreferrer" style="color: #059669; text-decoration: underline; font-weight: 600;">
                gov.il/service/filing_a_small_claim
              </a>
            </p>
            <p style="margin: 0; font-size: 12.5px; color: #64748b;">
              (אגרה בסיסית של ${smallClaimsFeePhrase()}, משולמת באתר בתי המשפט).
            </p>
          </div>
          ` : ""}

          ${showMunicipal ? `
          <div style="background: #ffffff; border: 1px solid #cbd5e1; border-right: 4px solid #d97706; border-radius: 8px; padding: 14px 16px; margin-bottom: 14px;">
            <p style="margin: 0 0 6px 0; font-weight: 700; font-size: 14px; color: #92400e;">
              ג. דוח חניה / פיקוח של עירייה (רשות מקומית):
            </p>
            <p style="margin: 0; font-size: 13.5px; color: #334155;">
              יש להיכנס לאתר העירייה הספציפית שנתנה את הדוח, לגשת לאזור 'ערעור על דוח חניה' ולהעלות את המסמך החתום.
            </p>
          </div>
          ` : ""}
        </div>

        <!-- Step 4 -->
        <div style="margin-bottom: 28px;">
          <h3 style="margin: 0 0 10px 0; font-size: 15px; font-weight: 700; color: #0f172a;">
            שלב 4: שמירת אסמכתא
          </h3>
          <p style="margin: 0; font-size: 14px; color: #334155;">
            מיד לאחר השליחה באתר הרלוונטי, שמור צילום מסך או אישור קליטה עם מספר הפנייה למעקב.
          </p>
        </div>

        ${revision ? revision.html : ""}

        <div style="background-color: #f8fafc; border-radius: 12px; padding: 16px 20px; font-size: 13.5px; color: #475569; text-align: center;">
          לכל שאלה או הבהרה, צוות "על האספלט" עומד לרשותך.<br />
          <strong style="color: #0f172a;">בהצלחה!</strong>
        </div>
      </td>
    </tr>

    <!-- Footer -->
    <tr>
      <td style="background-color: #f8fafc; padding: 20px 24px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8;">
        © על האספלט — שירותי בדיקה, ליווי ותמיכה לאנשי שטח | <a href="https://al-haasfalt.com" style="color: #64748b; text-decoration: underline;">al-haasfalt.com</a>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  return { subject, html, text };
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
