/**
 * email.ts - מערך תבניות המיילים הממותגים והמענה האוטומטי של «על האספלט»
 *
 * כולל:
 * 1. מענה אוטומטי מעוצב, מכבד וחם ללקוח הפונה בטופס יצירת קשר (/contact) או טופס ליד
 * 2. התאמה אישית של שלבי ההמשך לפי השירות שנבחר
 * 3. ציון SLA ברור: מענה תוך 1–2 ימי עסקים (ללא שבתות וחגים)
 * 4. כפתור פנייה ישירה לוואטסאפ במקרים דחופים
 * 5. חתימה רשמית: "בברכה, צוות על האספלט"
 * 6. התראת מנהל מעוצבת ומקיפה ל-Oded ו-Shelly
 */

import { SLA_EMAIL_PAREN, SLA_REPLY_SHORT } from "./sla";
import { ASPHALT_SYSTEM_EMAIL, ODED_OPS_EMAIL, SHELLY_GMAIL, OPS_ALERT_RECIPIENTS, OPS_PAYMENT_RECIPIENTS, BRANDED_FROM_DEFAULT } from "./ops-contacts";

export { ASPHALT_SYSTEM_EMAIL, ODED_OPS_EMAIL, SHELLY_GMAIL, OPS_ALERT_RECIPIENTS, OPS_PAYMENT_RECIPIENTS, BRANDED_FROM_DEFAULT };

export interface ContactEmailPayload {
  name: string;
  email: string;
  phone: string;
  service?: string;
  subject?: string;
  message?: string;
  requestId: string;
}

export interface ServiceGuidance {
  serviceName: string;
  categoryBadge: string;
  nextSteps: string;
}

/**
 * מזהה את השירות שנבחר ומחזיר פירוט מותאם אישית של שלבי ההמשך
 */
export function getServiceGuidance(serviceRaw?: string, subjectRaw?: string): ServiceGuidance {
  const combined = `${serviceRaw || ""} ${subjectRaw || ""}`.toLowerCase();

  if (combined.includes("גיוס") || combined.includes("match") || combined.includes("השמה")) {
    return {
      serviceName: "גיוס והשמת סוכני שטח (Smart MATCH)",
      categoryBadge: "גיוס וטאלנט שטח",
      nextSteps:
        "הפנייה תועבר ישירות למנהל הגיוס המסחרי. אנו נבחן את הדרישות הטריטוריאליות, פרופיל הענף ודרישות השכר, ונחזור אליך לשיחת אפיון ממוקדת כדי להציג מועמדים מתאימים ומאומתים מתוך מאגר הסוכנים.",
    };
  }

  if (combined.includes("onboarding") || combined.includes("קליטה") || combined.includes("חפיפה")) {
    return {
      serviceName: "Onboarding וקליטה מהירה בשטח",
      categoryBadge: "שגרות ניהול שטח",
      nextSteps:
        "אנו נבנה עבורכם מתווה קליטה שבועי מובנה: מרמת תיק המוצרים והטריטוריה ועד הצטרפות לימי שטח ומדדי תפוקה (KPI) ל-90 הימים הראשונים של הסוכן בחברה.",
    };
  }

  if (combined.includes("קו״ח") || combined.includes("קו\"ח") || combined.includes("קורות חיים") || combined.includes("שדרוג") || combined.includes("שפצור")) {
    return {
      serviceName: "שדרוג קורות חיים לשטח (ATS)",
      categoryBadge: "פיתוח קריירה",
      nextSteps:
        "קורות החיים והפרטים שהזנת יעובדו אוטומטית (מערכת ובינה מלאכותית), כדי להבליט יעדי מכירה, פתיחת נקודות ומחזורים מסחריים מול מערכות הסינון של החברות המובילות.",
    };
  }

  if (combined.includes("ראיון") || combined.includes("הכנה") || combined.includes("סימולציה")) {
    return {
      serviceName: "הכנה מעשית לראיון שטח",
      categoryBadge: "הכנה למכירות שטח",
      nextSteps:
        "ניצור איתך קשר לתיאום מועד לסימולציית ראיון שטח מול מנהל מסחרי ותיק, כולל ניתוח התנגדויות בזמן אמת ודיוק מסרי המכירה האישיים שלך.",
    };
  }

  if (combined.includes("ייעוץ") || combined.includes("מסחרי") || combined.includes("סחר") || combined.includes("מערכי")) {
    return {
      serviceName: "ייעוץ מסחרי וליווי מערכי מכירות",
      categoryBadge: "ייעוץ וניהול עסקי",
      nextSteps:
        "נציג בכיר מטעמנו יבחן את מבנה מערך המכירות הנוכחי שלכם, יעדי הפריסה ושיטת התגמול, ויתאם עמכם שיחת עומק לבחינת מנופי הצמיחה והרווחיות בשטח.",
    };
  }

  if (combined.includes("משפטי") || combined.includes("goready") || combined.includes("חוזה") || combined.includes("שימוע") || combined.includes("דיון")) {
    return {
      serviceName: "הסכמי שטח והיערכות לדיון (מגיעים מוכנים)",
      categoryBadge: "הסדרת יחסי שטח",
      nextSteps:
        "הפרטים ייבחנו לבדיקת סעיפי השטח המהותיים (רכב, עמלות, הוצאות, קיזוזים). נסייע בגיבוש סדר עובדתי וראייתי ממוקד לקראת המשך צעדים מול המעסיק או עורכי הדין.",
    };
  }

  if (combined.includes("מאגר") || combined.includes("b2b") || combined.includes("עסקים")) {
    return {
      serviceName: "מאגר לקוחות ועסקים B2B",
      categoryBadge: "דאטה ומכירות שטח",
      nextSteps:
        "הפנייה נרשמה במערכת המאגר המסחרי. נחזור אליך עם פילוח מדויק של נקודות המכירה והעסקים לפי ענף ואזור גיאוגרפי מבוקש.",
    };
  }

  // ברירת מחדל לפנייה כללית
  return {
    serviceName: serviceRaw || subjectRaw || "פנייה כללית",
    categoryBadge: "שירות לקוחות ופניות שטח",
    nextSteps:
      "פנייתך נקלטה במערכת המרכזית של 'על האספלט'. צוות השירות ינתב את הפנייה לגורם המקצועי הרלוונטי ביותר ויחזור אליך עם מענה יסודי וממוקד.",
  };
}

function escapeHtml(str: string): string {
  return (str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * בונה מייל מעוצב, חם, מקצועי וממותג ללקוח הפונה
 */
export function buildContactCustomerEmail(payload: ContactEmailPayload): {
  subject: string;
  html: string;
  text: string;
} {
  const name = payload.name.trim() || "שלום";
  const phone = payload.phone.trim();
  const guidance = getServiceGuidance(payload.service, payload.subject);
  const subject = `על האספלט | קיבלנו את פנייתך בנושא ${guidance.serviceName} (פנייה #${payload.requestId})`;

  const messageExcerpt = payload.message?.trim()
    ? `<div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin: 20px 0;">
        <p style="margin: 0 0 6px 0; font-size: 13px; font-weight: 700; color: #475569;">תוכן פנייתך כפי שנקלטה:</p>
        <p style="margin: 0; font-size: 14px; color: #1e293b; line-height: 1.6; white-space: pre-line;">${escapeHtml(payload.message)}</p>
      </div>`
    : "";

  const html = `
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
</head>
<body dir="rtl" style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a; line-height: 1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f1f5f9; padding: 32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" max-width="600" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 20px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05);">
          
          <!-- Header Banner -->
          <tr>
            <td style="background-color: #24282C; padding: 28px 32px; text-align: right; border-bottom: 3px solid #1F5FBF;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="vertical-align: middle;">
                    <img src="https://al-haasfalt.com/email/logo.png" width="42" height="42" alt="על האספלט" style="display: inline-block; vertical-align: middle; margin-left: 12px; border-radius: 8px;" />
                    <span style="display: inline-block; vertical-align: middle; color: #ffffff; font-size: 22px; font-weight: 900; letter-spacing: -0.5px;">על האספלט</span>
                  </td>
                  <td style="text-align: left; vertical-align: middle;">
                    <span style="display: inline-block; background-color: rgba(255, 255, 255, 0.15); color: #ffffff; border: 1px solid rgba(255, 255, 255, 0.3); font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 20px;">
                      פנייה #${escapeHtml(payload.requestId)}
                    </span>
                  </td>
                </tr>
              </table>
              <p style="margin: 12px 0 0 0; color: #94a3b8; font-size: 13px; font-weight: 500;">
                מכירות שטח B2B · גיוס והשמה · ליווי והסכמים מסחריים
              </p>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 36px 32px 28px 32px; text-align: right;">
              <h2 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 800; color: #0f172a;">
                שלום ${escapeHtml(name)},
              </h2>
              <p style="margin: 0 0 16px 0; font-size: 15px; color: #334155; line-height: 1.7;">
                תודה שפנית אלינו. קיבלנו את פרטי פנייתך במוקד <strong>«על האספלט»</strong>, והיא הועברה לטיפול.
              </p>

              <!-- Service Badge Card -->
              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-right: 4px solid #1F5FBF; border-radius: 12px; padding: 18px 20px; margin: 24px 0;">
                <div style="font-size: 12px; font-weight: 800; color: #1F5FBF; text-transform: uppercase; margin-bottom: 6px;">
                  ${escapeHtml(guidance.categoryBadge)}
                </div>
                <div style="font-size: 16px; font-weight: 800; color: #0f172a; margin-bottom: 8px;">
                  ${escapeHtml(guidance.serviceName)}
                </div>
                <p style="margin: 0; font-size: 14px; color: #475569; line-height: 1.65;">
                  ${guidance.nextSteps}
                </p>
              </div>

              ${messageExcerpt}

              <!-- SLA Box -->
              <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-right: 4px solid #16a34a; border-radius: 12px; padding: 16px 20px; margin: 24px 0;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td style="vertical-align: middle;">
                      <p style="margin: 0; font-size: 14px; font-weight: 800; color: #15803d;">
                        ⏱️ זמני מענה (SLA):
                      </p>
                      <p style="margin: 4px 0 0 0; font-size: 13.5px; color: #166534; line-height: 1.5;">
                        אנו מתחייבים למענה יסודי תוך <strong>1–2 ימי עסקים</strong> (ללא שבתות וחגים). נחזור אליך במספר הטלפון שנמסר: <strong>${escapeHtml(phone)}</strong> או בדוא״ל חוזר.
                      </p>
                    </td>
                  </tr>
                </table>
              </div>

              <!-- Formal Closing Signature -->
              <div style="margin-top: 32px; padding-top: 20px; border-top: 1px solid #f1f5f9;">
                <p style="margin: 0 0 4px 0; font-size: 15px; font-weight: 700; color: #0f172a;">
                  בברכה,
                </p>
                <p style="margin: 0 0 4px 0; font-size: 16px; font-weight: 900; color: #0f172a;">
                  צוות על האספלט
                </p>
                <p style="margin: 0; font-size: 13px; color: #64748b;">
                  הבית המקצועי של אנשי ומנהלי מכירות השטח בישראל
                </p>
              </div>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 32px; text-align: center; font-size: 12px; color: #64748b;">
              <p style="margin: 0 0 6px 0;">
                על האספלט · <a href="https://al-haasfalt.com/contact/" style="color: #1F5FBF; text-decoration: none;">יצירת קשר</a> · <a href="https://al-haasfalt.com" style="color: #1F5FBF; text-decoration: none;">al-haasfalt.com</a>
              </p>
              <p style="margin: 0; font-size: 11px; color: #94a3b8;">
                הודעה זו נשלחה באופן אוטומטי כאישור קליטת פנייתך במערכת.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

  const text = `שלום ${name},\n\nקיבלנו את פנייתך במוקד «על האספלט» (פנייה #${payload.requestId}) בנושא: ${guidance.serviceName}.\n\nשלבי ההמשך:\n${guidance.nextSteps}\n\nזמני מענה (SLA):\nאנו מתחייבים למענה תוך 1–2 ימי עסקים (ללא שבתות וחגים) בטלפון ${phone} או דרך טופס יצירת הקשר: https://al-haasfalt.com/contact/.\n\nבברכה,\nצוות על האספלט\nal-haasfalt.com`;

  return { subject, html, text };
}

/**
 * בונה התראת מנהל מעוצבת ומקיפה ל-Oded ו-Shelly
 */
export function buildContactAdminAlertEmail(payload: ContactEmailPayload): {
  subject: string;
  html: string;
} {
  const guidance = getServiceGuidance(payload.service, payload.subject);
  const cleanPhone = payload.phone.replace(/[-\s]/g, "");
  const waUrl = `https://wa.me/972${cleanPhone.replace(/^0/, "")}`;
  const crmUrl = `https://al-haasfalt.com/admin/requests/${payload.requestId}`;

  const subject = `🚨 פנייה חדשה באתר | ${guidance.serviceName} | ${payload.name} (${cleanPhone})`;

  const html = `
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(subject)}</title>
</head>
<body dir="rtl" style="margin: 0; padding: 24px; background-color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #f8fafc;">
  <div style="max-width: 620px; margin: 0 auto; background-color: #1e293b; border-radius: 16px; overflow: hidden; border: 1px solid #334155; border-top: 6px solid #f4a236;">
    
    <!-- Header -->
    <div style="padding: 24px 28px; background-color: #0f172a; border-bottom: 1px solid #334155;">
      <span style="background-color: #f4a236; color: #0f172a; font-size: 11px; font-weight: 900; padding: 4px 10px; border-radius: 12px; display: inline-block; margin-bottom: 8px;">
        פניית לקוח חדשה
      </span>
      <h2 style="margin: 0; color: #f8fafc; font-size: 20px; font-weight: 800;">
        ${escapeHtml(guidance.serviceName)}
      </h2>
      <p style="margin: 6px 0 0 0; color: #94a3b8; font-size: 13px;">
        מזהה פנייה: #${escapeHtml(payload.requestId)} · יעד SLA: 1–2 ימי עסקים
      </p>
    </div>

    <!-- Details -->
    <div style="padding: 28px;">
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #94a3b8; font-size: 13px; width: 110px;">שם מלא:</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #f8fafc; font-size: 15px; font-weight: 700;">${escapeHtml(payload.name)}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #94a3b8; font-size: 13px;">טלפון ליצירת קשר:</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #38bdf8; font-size: 15px; font-weight: 700;">
            <a href="tel:${escapeHtml(cleanPhone)}" style="color: #38bdf8; text-decoration: none;">${escapeHtml(payload.phone)}</a>
          </td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #94a3b8; font-size: 13px;">דוא״ל:</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #f8fafc; font-size: 14px;">
            <a href="mailto:${escapeHtml(payload.email)}" style="color: #38bdf8; text-decoration: none;">${escapeHtml(payload.email || "לא צוין")}</a>
          </td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #94a3b8; font-size: 13px;">שירות מבוקש:</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #f4a236; font-size: 14px; font-weight: 700;">${escapeHtml(payload.service || "כללי")}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #94a3b8; font-size: 13px;">נושא:</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #f8fafc; font-size: 14px;">${escapeHtml(payload.subject || "ללא נושא")}</td>
        </tr>
      </table>

      <!-- Message -->
      <div style="background-color: #0f172a; border: 1px solid #334155; border-radius: 12px; padding: 18px; margin-bottom: 26px;">
        <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 700; color: #94a3b8;">תוכן הפנייה:</p>
        <p style="margin: 0; font-size: 14px; color: #e2e8f0; line-height: 1.6; white-space: pre-line;">${escapeHtml(payload.message || "ללא תוכן נוסף")}</p>
      </div>

      <!-- Quick Action Buttons -->
      <table style="width: 100%; border-collapse: separate; border-spacing: 10px 0; margin-bottom: 10px;">
        <tr>
          <td align="center" style="background-color: #25d366; border-radius: 10px; padding: 12px;">
            <a href="${waUrl}" target="_blank" rel="noopener noreferrer" style="color: #ffffff; text-decoration: none; font-weight: 800; font-size: 13px; display: block;">
              💬 פתיחת וואטסאפ ללקוח
            </a>
          </td>
          <td align="center" style="background-color: #0284c7; border-radius: 10px; padding: 12px;">
            <a href="tel:${escapeHtml(cleanPhone)}" style="color: #ffffff; text-decoration: none; font-weight: 800; font-size: 13px; display: block;">
              📞 חיוג מיידי ללקוח
            </a>
          </td>
          <td align="center" style="background-color: #f4a236; border-radius: 10px; padding: 12px;">
            <a href="${crmUrl}" style="color: #0f172a; text-decoration: none; font-weight: 800; font-size: 13px; display: block;">
              📂 פתיחה ב-CRM
            </a>
          </td>
        </tr>
      </table>
    </div>

    <!-- Footer -->
    <div style="background-color: #0f172a; padding: 14px 28px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #334155;">
      התראה זו נשלחה לצוות הניהול של «על האספלט»
    </div>
  </div>
</body>
</html>
`;

  return { subject, html };
}
