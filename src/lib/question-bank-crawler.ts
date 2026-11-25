import type { D1Database } from '@cloudflare/workers-types';
import { QUESTION_BANK, type QuestionItem } from '../data/question-bank';

export interface QuestionBankCrawlerResult {
  runId: string;
  timestamp: string;
  totalProcessed: number;
  inserted: number;
  updated: number;
  statusMessage: string;
}

// Framework templates for winning answers in Israeli field sales interviews
const WINNING_FRAMEWORKS: Record<string, string> = {
  field_sales: "שיטת P-A-R-S (Problem, Action, Result, Scale): הצגת ניהול זמן עצמאי, תיעוד מלא ב-CRM בנייד, ותעדוף לקוחות לפי עדיפויות מסחריות.",
  dilemma: "שיטת היושרה והשקיפות: העמדת ערכי החברה והציות מעל יעד נקודתי, שיקוף תמונת מצב מדויקת למנהל, והצעת חלופה חוקית ומסחרית הוגנת.",
  negotiation: "שיטת Quid Pro Quo: עיצוב הצעת הערך מבלי לרדת במחיר הבסיס, מתן ויתור מותנה בלבד, וסגירה ממוקדת על בסיס היתרון התחרותי בשטח.",
  objections: "שיטת L-A-E-R (Listen, Acknowledge, Explore, Respond): הקשבה פעילה להתנגדות (מחיר, מתחרים, זמן), מתן תוקף ללקוח, והסטת השיחה ל-ROI ולשירות בשטח.",
  resilience: "שיטת החוסן והמשמעת: קבלת 'לא' כחלק משגרת העבודה בשטח, ניתוח למידה קצר, ומעבר מיידי ליעד הבא על פי תוכנית העבודה.",
  management: "שיטת המנהיגות הדואגת (Servant Leadership): הובלה אישית בדוגמה אישית בשטח, ניהול מבוקר של יעדים, ומתן גב וליווי לעובדים.",
  strategy: "שיטת ניתוח השוק ההיברידי: מיפוי אזורי לפי פוטנציאל, חלוקת לקוחות לפי עדיפויות, ושילוב טכנולוגיה ומבצעים עונתיים.",
  relationship: "שיטת השותפות לטווח ארוך: יצירת אמון בלתי אמצעי מול מקבלי ההחלטות והצוות בשטח, ביקורים עקביים, ופתרון תקלות מהיר."
};

export async function runQuestionBankEnrichment(d1: D1Database): Promise<QuestionBankCrawlerResult> {
  const runId = `QBCRAWL-${Date.now()}`;
  const timestamp = new Date().toISOString();
  let totalProcessed = 0;
  let inserted = 0;
  let updated = 0;

  try {
    for (const q of QUESTION_BANK) {
      totalProcessed++;
      const framework = WINNING_FRAMEWORKS[q.category] || "שיטת התשובה המנצחת: הצגת דוגמה מעשית מהשטח, ממוקדת תוצאות ומדידה.";
      const difficulty = q.category === "dilemma" || q.category === "negotiation" ? "high" : "medium";

      const existing = await d1.prepare(
        `SELECT id FROM interview_questions WHERE id = ?`
      ).bind(q.id).first<{ id: string }>();

      if (existing) {
        await d1.prepare(`
          UPDATE interview_questions SET
            category = ?,
            category_label = ?,
            question = ?,
            purpose = ?,
            winning_framework = ?,
            difficulty = ?,
            last_updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).bind(q.category, q.categoryLabel, q.question, q.purpose, framework, difficulty, q.id).run();
        updated++;
      } else {
        await d1.prepare(`
          INSERT INTO interview_questions (
            id, category, category_label, question, purpose, winning_framework, difficulty, source_type, last_updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 'FieldCrawler', CURRENT_TIMESTAMP)
        `).bind(q.id, q.category, q.categoryLabel, q.question, q.purpose, framework, difficulty).run();
        inserted++;
      }
    }

    const statusMessage = `סריקת בנק שאלות הושלמה בהצלחה: ${inserted} שאלות חדשות הוכנסו, ${updated} עודכנו (סה"כ ${totalProcessed}).`;

    try {
      await d1.prepare(`
        INSERT INTO notifications_log (
          id, recipient_email, notification_type, status, error_details, created_at
        ) VALUES (?, 'admin@al-haasfalt.com', 'QUESTION_BANK_CRAWL', 'COMPLETED', ?, CURRENT_TIMESTAMP)
      `).bind(runId, statusMessage).run();
    } catch (e) {
      console.warn('[QuestionBankCrawler] Audit log skipped:', e);
    }

    return {
      runId,
      timestamp,
      totalProcessed,
      inserted,
      updated,
      statusMessage
    };
  } catch (error: any) {
    const errorMsg = `שגיאה בסריקת בנק השאלות: ${error.message || String(error)}`;
    console.error('[QuestionBankCrawler Error]', error);
    return {
      runId,
      timestamp,
      totalProcessed,
      inserted,
      updated,
      statusMessage: errorMsg
    };
  }
}
