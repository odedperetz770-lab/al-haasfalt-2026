// email-service.ts - מנוע שליחת מיילים ואוטומציות תקשורת לקוח/מנהל (Resend Integration)
import { calculateSlaDeadline } from './sla-calculator';
import { SLA_EMAIL_PAREN } from './sla';
import { priceLabel } from '../config/prices';

export interface EmailNotificationPayload {
  to: string;
  subject: string;
  customerName: string;
  serviceName: string;
  statusStep: 'received' | 'processing' | 'admin_review' | 'completed';
  detailsHtml?: string;
  adminCopy?: boolean;
}

export interface FormSubmissionPayload {
  formType: 'agent_registration' | 'employer_inquiry' | 'match_result' | 'contract_review' | 'goready_intake' | 'right_timing' | 'contact_us';
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  details?: Record<string, any>;
}

export class EmailService {
  private static RESEND_API_URL = 'https://api.resend.com/emails';
  public static ADMIN_EMAIL = 'odedperetz770@gmail.com';
  private static opsOverride = '';

  /** Reads the ops mailbox from the Worker env (OPS_EMAIL); when unset the built-in default stays. */
  public static useEnv(env?: { OPS_EMAIL?: string } | null): void {
    const v = String(env?.OPS_EMAIL ?? '').trim();
    this.opsOverride = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v : '';
  }

  /** The ops mailbox: env.OPS_EMAIL first, then the default. */
  public static adminEmail(): string {
    return this.opsOverride || this.ADMIN_EMAIL;
  }

  /**
   * Universal Double-Notification Dispatcher:
   * Sends confirmation email to Customer AND alert email to Admin (Oded Peretz).
   */
  public static async sendFormSubmissionNotifications(
    payload: FormSubmissionPayload,
    resendApiKey?: string
  ): Promise<{ success: boolean; customerMessageId?: string; adminMessageId?: string; error?: string }> {
    const sla = calculateSlaDeadline();
    let titleHebrew = 'פנייה חדשה התקבלה';
    let serviceTag = '[על האספלט]';

    switch (payload.formType) {
      case 'agent_registration':
        titleHebrew = 'הרשמת סוכן מכירות שטח למאגר';
        serviceTag = '[על האספלט - הרשמת סוכן]';
        break;
      case 'employer_inquiry':
        titleHebrew = 'פניית מעסיק לבניית צוות/גיוס';
        serviceTag = '[על האספלט - פניית מעסיק]';
        break;
      case 'match_result':
        titleHebrew = 'תוצאת התאמה Smart MATCH';
        serviceTag = '[על האספלט - מנוע MATCH]';
        break;
      case 'contract_review':
        titleHebrew = 'בקשת בדיקת/בניית חוזה העסקה';
        serviceTag = '[על האספלט - חוזי העסקה]';
        break;
      case 'goready_intake':
        titleHebrew = 'העלאת חומרים לבדיקת מגיעים מוכנים';
        serviceTag = '[על האספלט - GOREADY]';
        break;
      case 'right_timing':
        titleHebrew = 'בקשת אבחון עיתוי שטח';
        serviceTag = '[על האספלט - הזמן הנכון]';
        break;
      case 'contact_us':
        titleHebrew = 'הודעה חדשה מטופס צור קשר';
        serviceTag = '[על האספלט - צור קשר]';
        break;
    }

    // Details HTML formatting
    const detailsHtml = payload.details
      ? Object.entries(payload.details)
          .map(([k, v]) => `<p style="margin:4px 0;"><strong>${k}:</strong> ${v}</p>`)
          .join('')
      : '';

    // Customer Email Template
    const customerSubject = `${serviceTag} אישור קבלת פנייה - ${titleHebrew}`;
    const customerHtml = `
      <div dir="rtl" style="font-family: Arial, sans-serif; background-color: #f4f6f8; padding: 20px; color: #1a2b49;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; padding: 30px; border-top: 6px solid #f97316; border: 1px solid #e5e7eb;">
          <h2 style="color: #0f172a; margin-top: 0; font-size: 22px;">על האספלט | ${titleHebrew}</h2>
          <p style="font-size: 15px;">שלום <strong>${payload.customerName}</strong>,</p>
          <p style="font-size: 14px; line-height: 1.6;">
            פנייתך נקלטה בהצלחה במערכת. צוות "על האספלט" יעבור על הנתונים ויחזרו אליך בהתאם לסטנדרט השירות.
          </p>
          <div style="background-color: #f8fafc; border-right: 4px solid #1e40af; padding: 15px; margin: 20px 0; font-size: 13px; border-radius: 8px;">
            <p style="margin:0 0 6px 0; font-weight:bold; color:#1e40af;">⏱️ זמני מענה (SLA):</p>
            <p style="margin:0;">זמינות מענה משוערת: <strong>${sla.formattedDeadlineHebrew}</strong> (${SLA_EMAIL_PAREN}).</p>
          </div>
          ${detailsHtml ? `<div style="background-color: #fff7ed; border-right: 4px solid #f97316; padding: 15px; margin: 20px 0; font-size: 13px; border-radius: 8px;">${detailsHtml}</div>` : ''}
          <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 25px 0; color: #0f172a;">
            <h4 style="color: #1F5FBF; margin: 0 0 10px 0; font-size: 15px;">🌟 שירותים מומלצים נוספים עבורך:</h4>
            <div style="font-size: 13px; line-height: 1.6; color: #334155;">
              <p style="margin: 6px 0;">• <strong>שדרוג קורות חיים ל-ATS:</strong> <a href="https://al-haasfalt.com/services/cv-polish?utm_source=email_cross_sell" style="color: #0284c7; text-decoration: underline;">התאמת קו״ח למערכות סינון שטח (${priceLabel('cv_polish')})</a></p>
              <p style="margin: 6px 0;">• <strong>מגיעים מוכנים - הכנה לדיון:</strong> <a href="https://al-haasfalt.com/goready?utm_source=email_cross_sell" style="color: #0284c7; text-decoration: underline;">סידור טענות ומסמכים ותרגול לפני הדיון</a></p>
              <p style="margin: 6px 0;">• <strong>MATCH:</strong> <a href="https://al-haasfalt.com/match?utm_source=email_cross_sell" style="color: #0284c7; text-decoration: underline;">חיבור ישיר ודיסקרטי בין מעסיקים לסוכנים</a></p>
            </div>
            <div style="margin-top: 15px; padding-top: 10px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
              🔑 <strong>אזור אישי ומעקב פניות:</strong> <a href="https://al-haasfalt.com/account/?utm_source=email_account_link" style="color: #1F5FBF; text-decoration: underline;">כניסה לפורטל ניהול הבקשות והחשבון שלך</a>
            </div>
          </div>
          <hr style="border: 0; border-top: 1px solid #eeeeee; margin: 25px 0;" />
          <p style="font-size: 11px; color: #6b7280; text-align: center;">
            על האספלט - גיוס, ייעוץ ומצוינות לאנשי מכירות שטח | יצירת קשר: al-haasfalt.com/contact/
          </p>
        </div>
      </div>
    `;

    // Admin Alert Email Template
    const adminSubject = `🚨 ${serviceTag} פנייה חדשה מ- ${payload.customerName} (${payload.customerPhone})`;
    const adminHtml = `
      <div dir="rtl" style="font-family: Arial, sans-serif; background-color: #0f172a; padding: 20px; color: #f8fafc;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #1e293b; border-radius: 16px; padding: 30px; border-top: 6px solid #facc15; border: 1px solid #334155;">
          <h2 style="color: #facc15; margin-top: 0;">🚨 התראה למערכת - ${titleHebrew}</h2>
          <p style="font-size: 14px;"><strong>שם הלקוח/פונה:</strong> ${payload.customerName}</p>
          <p style="font-size: 14px;"><strong>דוא"ל:</strong> ${payload.customerEmail || 'לא צוין'}</p>
          <p style="font-size: 14px;"><strong>טלפון ליצירת קשר:</strong> ${payload.customerPhone}</p>
          <p style="font-size: 14px; color: #38bdf8;"><strong>יעד SLA לטיפול:</strong> ${sla.formattedDeadlineHebrew}</p>
          <hr style="border: 0; border-top: 1px solid #334155; margin: 20px 0;" />
          <h4 style="color: #f8fafc; margin-bottom: 8px;">פירוט הפרטים שהוזנו:</h4>
          <div style="background-color: #0f172a; border-right: 4px solid #facc15; padding: 15px; font-size: 13px; border-radius: 8px; color: #e2e8f0;">
            ${detailsHtml || '<p style="margin:0;">ללא פירוט נוסף</p>'}
          </div>
          <hr style="border: 0; border-top: 1px solid #334155; margin: 20px 0;" />
          <p style="font-size: 11px; color: #94a3b8; text-align: center;">
            התראה זו נשלחה אוטומטית למנהל המערכת
          </p>
        </div>
      </div>
    `;

    if (!resendApiKey) {
      console.log(`[EmailSim] Customer email: ${customerSubject}`);
      console.log(`[EmailSim] Admin Alert to ${this.adminEmail()}: ${adminSubject}`);
      return {
        success: true,
        customerMessageId: `sim_cust_${Date.now()}`,
        adminMessageId: `sim_adm_${Date.now()}`,
      };
    }

    try {
      const [custRes, admRes] = await Promise.all([
        fetch(this.RESEND_API_URL, {
          method: 'POST',
          headers: { Authorization: `Bearer ${resendApiKey}`, 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify({
            from: 'על האספלט <noreply@al-haasfalt.com>',
            to: [payload.customerEmail],
            subject: customerSubject,
            html: customerHtml,
          }),
        }),
        fetch(this.RESEND_API_URL, {
          method: 'POST',
          headers: { Authorization: `Bearer ${resendApiKey}`, 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify({
            from: 'על האספלט התראות <alerts@al-haasfalt.com>',
            to: [this.adminEmail()],
            subject: adminSubject,
            html: adminHtml,
          }),
        }),
      ]);

      const custData = custRes.ok ? await custRes.json() : null;
      const admData = admRes.ok ? await admRes.json() : null;

      return {
        success: custRes.ok && admRes.ok,
        customerMessageId: (custData as any)?.id,
        adminMessageId: (admData as any)?.id,
      };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  public static async sendContractGroupNotification(
    payload: {
      contractId: string;
      employeeName: string;
      employeeIdNumber: string;
      employerName: string;
      employerTaxId: string;
      baseSalary: string;
      customerMenuSource: string;
    },
    resendApiKey?: string
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const groupEmail = 'contracts@al-haasfalt.com';
    const subject = `[על האספלט - חוזי העסקה] פנייה חדשה - ${payload.employerName} / ${payload.employeeName} (${payload.contractId})`;
    const sla = calculateSlaDeadline();

    const htmlContent = `
      <div dir="rtl" style="font-family: Arial, sans-serif; background-color: #F4F4F6; padding: 20px; color: #1E1E1E;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; padding: 30px; border-right: 6px solid #FFB800; border: 1px solid #e5e7eb;">
          <h2 style="color: #1E1E1E; margin-top: 0;">התקבלה בקשה חדשה לבניית/בדיקת חוזה העסקה</h2>
          <p><strong>מזהה חוזה:</strong> ${payload.contractId}</p>
          <p><strong>מקור כניסת לקוח בתפריט:</strong> ${payload.customerMenuSource}</p>
          <p><strong>שם העובד:</strong> ${payload.employeeName} (ת.ז. ${payload.employeeIdNumber})</p>
          <p><strong>שם המעסיק:</strong> ${payload.employerName} (ח.פ./ע"מ ${payload.employerTaxId})</p>
          <p><strong>שכר בסיס ברוטו:</strong> ${payload.baseSalary}</p>
          <p style="color: #2b7fff; font-weight: bold;"><strong>יעד SLA למשלוח:</strong> ${sla.formattedDeadlineHebrew}</p>
          <hr style="border: none; border-top: 1px solid #ccc; margin: 20px 0;" />
          <p style="font-size: 12px; color: #666;">הודעה זו נשלחה אוטומטית לקבוצת המייל של שירות החוזים ב"על האספלט".</p>
        </div>
      </div>
    `;

    if (!resendApiKey) {
      console.log(`[EmailSim] Group notification: ${subject}`);
      return { success: true, messageId: `sim_grp_${Date.now()}` };
    }

    try {
      const response = await fetch(this.RESEND_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json; charset=utf-8'
        },
        body: JSON.stringify({
          from: 'על האספלט חוזים <contracts@al-haasfalt.com>',
          to: [groupEmail, this.adminEmail()],
          subject: subject,
          html: htmlContent
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        return { success: false, error: errText };
      }

      const data = await response.json() as any;
      return { success: true, messageId: data.id };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  public static async sendPaymentReceipt(
    payload: {
      customerEmail: string;
      customerName: string;
      itemName: string;
      amountPaid: string;
      paymentId: string;
      paymentMethod: string;
      serviceType?: 'contracts' | 'candidate_screening' | 'right_timing' | 'database' | 'goready';
    },
    resendApiKey?: string
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    let serviceTag = '[על האספלט - מאגר נתונים]';
    if (payload.serviceType === 'contracts') serviceTag = '[על האספלט - חוזי העסקה]';
    if (payload.serviceType === 'candidate_screening') serviceTag = '[על האספלט - סינון מועמדים]';
    if (payload.serviceType === 'right_timing') serviceTag = '[על האספלט - הזמן הנכון]';
    if (payload.serviceType === 'goready') serviceTag = '[על האספלט - GOREADY]';

    const subject = `${serviceTag} קבלה/חשבונית - ${payload.itemName} (מזהה: ${payload.paymentId})`;

    const htmlContent = `
      <div dir="rtl" style="font-family: Arial, sans-serif; background-color: #f4f6f8; padding: 20px; color: #1a2b49;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; padding: 30px; border-top: 6px solid #f4a236; border: 1px solid #e5e7eb;">
          <h2 style="color: #1a2a4a; margin-top: 0; font-size: 22px;">על האספלט - אקדמיה למכירות שטח</h2>
          <p style="font-size: 14px; color: #4a4c50; font-weight: bold;">קבלה על תשלום / אישור הזמנה כחוק</p>
          <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 15px 0;" />

          <p style="font-size: 14px;"><strong>לכבוד:</strong> ${payload.customerName} (${payload.customerEmail})</p>
          <p style="font-size: 14px;"><strong>מזהה תשלום:</strong> ${payload.paymentId}</p>
          <p style="font-size: 14px;"><strong>תיאור השירות/פריט:</strong> ${payload.itemName}</p>
          <p style="font-size: 16px; font-weight: bold; color: #f4a236;"><strong>סכום ששולם (כולל מע"מ כחוק):</strong> ${payload.amountPaid}</p>
          <p style="font-size: 12px; color: #6b7280;">אמצעי תשלום: ${payload.paymentMethod}</p>

          <div style="background-color: #f5f4f0; border-right: 4px solid #f4a236; padding: 15px; margin: 20px 0; font-size: 13px; border-radius: 8px;">
            תודה שרכשתם בשירותי "על האספלט". הבקשה נקלטה במערכת והועברה לעיבוד אוטומטי.
          </div>

          <hr style="border: 0; border-top: 1px solid #eeeeee; margin: 25px 0;" />
          <p style="font-size: 11px; color: #6b7280; text-align: center;">
            על האספלט - אקדמיה למכירות שטח | יצירת קשר: al-haasfalt.com/contact/
          </p>
        </div>
      </div>
    `;

    if (!resendApiKey) {
      console.log(`[EmailSim] Branded receipt: ${subject}`);
      return { success: true, messageId: `sim_receipt_${Date.now()}` };
    }

    try {
      const response = await fetch(this.RESEND_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json; charset=utf-8'
        },
        body: JSON.stringify({
          from: 'על האספלט קבלות <receipts@al-haasfalt.com>',
          to: [payload.customerEmail, this.adminEmail()],
          subject: subject,
          html: htmlContent
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        return { success: false, error: errText };
      }

      const data = await response.json() as any;
      return { success: true, messageId: data.id };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  public static async sendServiceNotification(
    payload: EmailNotificationPayload,
    resendApiKey?: string
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const recipient = payload.adminCopy ? this.adminEmail() : payload.to;
    const sla = calculateSlaDeadline();

    let statusText = '';
    switch (payload.statusStep) {
      case 'received':
        statusText = `הבקשה והמידע התקבלו בהצלחה. זמינות אספקה משוערת: ${sla.formattedDeadlineHebrew} (${SLA_EMAIL_PAREN})`;
        break;
      case 'processing':
        statusText = 'הנתונים והמסמכים נמצאים כעת בעיבוד אוטומטי';
        break;
      case 'admin_review':
        statusText = 'ניתוח AI: הקבצים מעובדים ומוצלבים במערכות ה-AI המתקדמות ביותר, והדוח נשלח למייל עד 2 ימי עסקים (לרוב מהיר יותר)';
        break;
      case 'completed':
        statusText = 'התהליך הושלם והתוצר הסופי מוכן עבורך';
        break;
    }

    const htmlContent = `
      <div dir="rtl" style="font-family: Arial, sans-serif; background-color: #f4f6f8; padding: 20px; color: #1a2b49;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; padding: 30px; border: 1px solid #e5e7eb;">
          <h2 style="color: #cc5500; margin-top: 0;">על האספלט | ${payload.serviceName}</h2>
          <p style="font-size: 16px; font-weight: bold;">שלום ${payload.customerName},</p>
          <p style="font-size: 15px; line-height: 1.6;">
            עדכון סטטוס אוטומטי במערכת: <strong style="color: #1a2b49;">${statusText}</strong>
          </p>
          ${payload.detailsHtml ? `<div style="background-color: #faf7f3; border-right: 4px solid #cc5500; padding: 15px; margin: 20px 0; font-size: 14px; border-radius: 8px;">${payload.detailsHtml}</div>` : ''}
          <hr style="border: 0; border-top: 1px solid #eeeeee; margin: 25px 0;" />
          <p style="font-size: 12px; color: #6b7280; text-align: center;">
            על האספלט - גיוס, ייעוץ ומצוינות לאנשי מכירות שטח | יצירת קשר: al-haasfalt.com/contact/
          </p>
        </div>
      </div>
    `;

    if (!resendApiKey) {
      console.log(`[EmailSim] Simulated email: ${payload.subject}`);
      return { success: true, messageId: `sim_${Date.now()}` };
    }

    try {
      const response = await fetch(this.RESEND_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json; charset=utf-8'
        },
        body: JSON.stringify({
          from: 'על האספלט <noreply@al-haasfalt.com>',
          to: [recipient],
          subject: payload.subject,
          html: htmlContent
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        return { success: false, error: errText };
      }

      const data = await response.json() as any;
      return { success: true, messageId: data.id };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }
}
