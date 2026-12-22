/**
 * Real Claude-powered virtual assistant "עודד" (Item 2.8 / Follow-up 3ב).
 * Uses the site's real catalog, prices, and lecture facts (no duration, no Zoom).
 * Never invents facts; logs unanswered questions to D1 without PII.
 */
import type { D1Database } from "@cloudflare/workers-types";
import { generateText, unwrapJson, type GenerateEnv } from "./ai-generate";
import { SITE_CATALOG } from "./ai-agents/site-catalog";
import { PRICES } from "../config/prices";

export interface AssistantTurn {
  role: "user" | "assistant";
  text: string;
}

export interface AssistantReply {
  reply: string;
  href: string;
  label: string;
  unanswered?: boolean;
}

const CATALOG_BRIEF = SITE_CATALOG.map(
  (c) => `- ${c.title} (${c.href})${c.price ? ` [${c.price}]` : ""}: ${c.summary}`,
).join("\n");

const SYSTEM_PROMPT = `אתה "עודד · עוזר וירטואלי (AI)" של אתר "על האספלט" (al-haasfalt.com) — אתר שירותים וכלים לסוכני מכירות שטח, מנהלים, ועזרה משפטית בשירות עצמי בישראל.

כללים מחייבים:
1. ענה בעברית טבעית, חמה, עניינית וקצרה (2–4 משפטים), כאילו אתה באמת מקשיב לשאלה של הגולש ועונה ישירות עליה.
2. תמיד התייחס לנושא שהגולש שאל עליו עכשיו (אם הוא החליף נושא — עבור לנושא החדש מיד).
3. על ההרצאה של עודד פרץ (/services/lectures/): הרצאה פרונטלית על מכירות שטח לצוותי שטח ולמנהלים שלהם, מתקיימת אצל הארגון ומותאמת מראש לענף. מבוססת על ניסיון אמיתי מהשטח (בניית אמון, 5 מערכות עבודה, כלים פרקטיים למחר בבוקר). הצעת מחיר ניתנת בשיחת היכרות לפי גודל הצוות והמיקום. אסור לציין משך זמן ואסור להזכיר Zoom!
4. שאלות משפטיות (תביעה קטנה, כתב הגנה, דוח תנועה/חניה, חוזה עבודה, פיטורים, שימוע, פיצוי טיסה, ספאם, איחור טכנאי, הסכם סודיות NDA ב-${PRICES.doc_agreement} ₪): תן הסבר כללי קצר והפנה לכלי המתאים באתר. ציין שזה כלי עזר בשירות עצמי ולא ייעוץ משפטי.
5. אם אין לך תשובה ודאית מתוך תוכן האתר — אל תמציא! אמור בכנות שאין לך את המידע המדויק והצע להשאיר פרטים ב-/contact/ כדי שעודד יחזור תוך יום עסקים, והגדר "unanswered": true.
6. בכל תשובה צרף קישור מדויק (href מהרשימה למטה) ותווית קצרה (label).

קטלוג העמודים והשירותים באתר:
- הרצאה על מכירות שטח (/services/lectures/): הרצאה פרונטלית לצוותי שטח ולמנהלים שלהם אצל הארגון, מותאמת לענף, שיחת היכרות והצעת מחיר לפי גודל צוות ומיקום.
- לוח משרות לסוכני שטח (/shetach/jobs/): משרות שטח עדכניות מכל הארץ לפי אזור ותפקיד + כפתור התאמת קו״ח.
- מאגר עסקים B2B (/database/) [${PRICES.database_access} ₪]: מאגר של 8,664 עסקים לפי אזור וענף ל-30 יום.
- הסכם סודיות NDA (/documents/agreements/nda/) [${PRICES.doc_agreement} ₪]: הסכם סודיות ואי-שידול מידתי, Word + PDF למייל.
- פורטל דיני עבודה (/services/labor/): התפטרות, סעיף 11(א), שכר מולן, זימון לשימוע והודעה לעובד.
- בלוג ומאמרים (/blog/): מדריכים מעשיים במכירות שטח, דיני עבודה וקרמיקה.
- צור קשר (/contact/): השארת פרטים וחזרה תוך יום עסקים.
${CATALOG_BRIEF}

החזר JSON תקין בלבד במבנה:
{"reply":"תשובה בעברית","href":"/path/","label":"טקסט קצר לכפתור","unanswered":false}`;

async function logUnansweredQuestion(db: D1Database | undefined, question: string, path: string): Promise<void> {
  if (!db) return;
  try {
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS assistant_unanswered_log (
          id TEXT PRIMARY KEY,
          question TEXT NOT NULL,
          page_path TEXT NOT NULL,
          created_at TEXT NOT NULL
        )`,
      )
      .run();
    // Strip emails and Israeli phone numbers before logging (zero PII)
    const cleanQ = question
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[EMAIL]")
      .replace(/\b0[57]\d[- ]?\d{7}\b/g, "[PHONE]")
      .slice(0, 300);
    await db
      .prepare(`INSERT INTO assistant_unanswered_log (id, question, page_path, created_at) VALUES (?, ?, ?, ?)`)
      .bind(`ua-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, cleanQ, path.slice(0, 120), new Date().toISOString())
      .run();
  } catch {
    // Never block user replies on logging errors
  }
}

export async function answerOdedAssistant(
  env: GenerateEnv & { DB?: D1Database },
  message: string,
  history: AssistantTurn[],
  pagePath: string,
): Promise<AssistantReply> {
  const cleanMsg = String(message || "").trim().slice(0, 600);
  const recentHistory = (history || [])
    .slice(-6)
    .map((t) => `${t.role === "user" ? "גולש" : "עודד"}: ${String(t.text || "").slice(0, 260)}`)
    .join("\n");

  const prompt = [
    `עמוד נוכחי באתר: ${pagePath || "/"}`,
    recentHistory ? `היסטוריית שיחה אחרונה:\n${recentHistory}` : "",
    `שאלת הגולש עכשיו: ${cleanMsg}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const res = await generateText(env, "legal_qa", {
    system: SYSTEM_PROMPT,
    prompt,
    json: true,
    maxTokens: 900,
  });

  const parsed = JSON.parse(unwrapJson(res.text)) as Partial<AssistantReply>;
  const reply = String(parsed.reply || "").trim();
  const href = typeof parsed.href === "string" && parsed.href.startsWith("/") ? parsed.href : "/contact/";
  const label = String(parsed.label || "לעמוד המתאים").trim().slice(0, 60);
  const unanswered = Boolean(parsed.unanswered);

  if (!reply) throw new Error("Empty assistant reply");
  if (unanswered) {
    await logUnansweredQuestion(env.DB, cleanMsg, pagePath);
  }
  return { reply, href, label, unanswered };
}
