/**
 * Knowledge matching against customer intake — deterministic first, Gemini
 * only when grounded in uploaded text. No invented municipal-bylaw rows.
 */

import { askQuestionAboutDocuments } from "./before-sign-ai-qa";
import { aiConfigured, type GenerateEnv } from "./ai-generate";

const CONTRACT_FLAGS: Array<{ id: string; re: RegExp; label: string }> = [
  { id: "non_compete", re: /אי[\s-]*תחרות|איסור\s+תחרות|איסור\s+עיסוק|non[\s-]*compete/i, label: "תניית אי-תחרות / הגבלת עיסוק (הלכת סער — לבדיקת עודד, לא פסק דין אוטומטי)" },
  { id: "solicitation", re: /איסור\s+פני[יה]\s+ללקוח|איסור\s+שיווק\s+ללקוחות/i, label: "איסור פנייה ללקוחות לאחר סיום" },
  { id: "clawback", re: /קיזוז|חוב\s+אבוד|עמלה.*לא\s+שילם|clawback/i, label: "קיזוז עמלות / חוב לקוח (חוק הגנת השכר)" },
  { id: "notice_employee", re: /הודעה\s+לעובד|תנאי\s+עבודה/i, label: "התייחסות להודעה על תנאי עבודה" },
  { id: "hours", re: /שעות\s+נוספות|שעות\s+עבודה\s+ומנוחה|גמישות\s+שעות/i, label: "שעות עבודה / נוספות" },
  { id: "severance_14", re: /סעיף\s*14|פיצויי\s+פיטורים/i, label: "פיצויים / סעיף 14" },
  { id: "study_fund", re: /קרן\s+השתלמות/i, label: "קרן השתלמות" },
  { id: "pension_commission", re: /פנסיה.*עמל|הפרש.*עמל/i, label: "הפרשות על רכיב עמלות" },
  { id: "vehicle", re: /רכב\s+צמוד|שווי\s+שימוש|דלקן|הגבלת\s+קילומטר/i, label: "סעיף רכב / דלקן / שווי שימוש" },
];

export function matchTrafficPoints(pointsOnTicket: number): {
  band: "none" | "watch" | "course" | "suspension_risk";
  note: string;
} {
  const p = Math.max(0, Math.round(pointsOnTicket) || 0);
  if (p <= 0) {
    return { band: "none", note: "בדוח לא זוהו נקודות, או 0. אין התראת רף אוטומטית." };
  }
  if (p >= 36) {
    return {
      band: "suspension_risk",
      note: `בדוח ${p} נקודות. רף 36 בשיטת הניקוד עלול להוביל לפסילה מנהלית — לבדיקה אנושית מול הנהג (לא חישוב מצטבר היסטורי; אין מאגר נקודות קודמות).`,
    };
  }
  if (p >= 24) {
    return {
      band: "course",
      note: `בדוח ${p} נקודות. רף 24 עשוי לחייב קורס נהיגה מונעת — לבדיקה מול משרד התחבורה.`,
    };
  }
  if (p >= 12) {
    return {
      band: "watch",
      note: `בדוח ${p} נקודות. רף 12 הוא סף מעקב בשיטת הניקוד — לא פסילה אוטומטית.`,
    };
  }
  return { band: "watch", note: `בדוח ${p} נקודות (מתחת לרף 12).` };
}

export function scanContractKeywords(text: string): string[] {
  const hay = text || "";
  if (hay.trim().length < 40) return ["לא נמצא טקסט מספיק לסריקת מילות מפתח — ייתכן סריקה בלי OCR."];
  const hits = CONTRACT_FLAGS.filter((f) => f.re.test(hay)).map((f) => f.label);
  if (hits.length === 0) {
    return ["לא זוהו מילות מפתח של אי-תחרות / קיזוז / קרן השתלמות בטקסט שחולץ — לבדיקת עודד במסמך המקור."];
  }
  return hits;
}

/** Empirical field-sales season notes for Israel — calendar month only, not a scraped index. */
export function israeliB2BSeasonNote(when: Date = new Date()): string {
  const m = when.getUTCMonth() + 1;
  if (m === 3 || m === 4) {
    return "עונתיות שטח (לוח גרגוריאני): סביב פסח — שיא הצטיידות בצבע, סניטריה וחומרי בניין אצל טמבוריות ומחסנים.";
  }
  if (m === 8) {
    return "עונתיות שטח: אוגוסט / בין הזמנים — האטה יחסית בקווי חלוקה; ערבי חג ושישי מקצרים יום מכירות.";
  }
  if (m === 9 || m === 10) {
    return "עונתיות שטח: לקראת ראש השנה וסוכות — גל הזמנות שני בענפי הבית והבניין; קווים חרדיים נסגרים מוקדם בערבי חג.";
  }
  if (m === 11 || m === 12) {
    return "עונתיות שטח: נובמבר–דצמבר — סגירות תקציב שנתיות אצל יבואנים ומפעלים.";
  }
  return "עונתיות שטח: חודש רגיל יחסית; שישי וערבי חג עדיין מקצרים קווי חלוקה.";
}

export type FieldTimingVerdict = {
  verdict: "favorable" | "neutral" | "challenging";
  verdictLabel: string;
  explanationHebrew: string;
  nextWindowHint: string;
  seasonNote: string;
};

/** Same calendar-month map as israeliB2BSeasonNote — no natal chart. */
export function fieldTimingVerdict(when: Date = new Date()): FieldTimingVerdict {
  const seasonNote = israeliB2BSeasonNote(when);
  const m = when.getUTCMonth() + 1;
  const nextWindowHint = "לתאם ביקורים בימי חול מלאים; שישי וערבי חג מקצרים קווי חלוקה.";
  if (m === 3 || m === 4 || m === 9 || m === 10) {
    return {
      verdict: "favorable",
      verdictLabel: "חלון שטח פעיל",
      explanationHebrew: seasonNote,
      nextWindowHint,
      seasonNote,
    };
  }
  if (m === 11 || m === 12) {
    return {
      verdict: "favorable",
      verdictLabel: "חלון סגירת תקציב",
      explanationHebrew: seasonNote,
      nextWindowHint,
      seasonNote,
    };
  }
  if (m === 8) {
    return {
      verdict: "challenging",
      verdictLabel: "האטה עונתית",
      explanationHebrew: seasonNote,
      nextWindowHint,
      seasonNote,
    };
  }
  return {
    verdict: "neutral",
    verdictLabel: "חודש רגיל יחסית",
    explanationHebrew: seasonNote,
    nextWindowHint,
    seasonNote,
  };
}

export async function matchBeforeSignDocuments(args: {
  combinedText: string;
  documents: Array<{ filename: string; text: string }>;
  ai?: GenerateEnv;
}): Promise<{ keywordHits: string[]; geminiAnswer?: string }> {
  const keywordHits = scanContractKeywords(args.combinedText);
  let geminiAnswer: string | undefined;
  if (args.ai && aiConfigured(args.ai) && args.documents.some((d) => d.text.trim().length > 80)) {
    try {
      const q =
        "סרוק את המסמכים וציין מה כתוב במפורש לגבי: אי-תחרות, קיזוז עמלות/חוב לקוח, הודעה לעובד, שעות נוספות, סעיף 14, קרן השתלמות, פנסיה על עמלות, רכב/דלקן. אם חסר — כתוב שחסר. אל תפסוק בטלות משפטית.";
      const grounded = await askQuestionAboutDocuments(args.ai, args.documents, q);
      geminiAnswer = grounded.answer.slice(0, 4000);
    } catch (e) {
      console.warn("[knowledge-match] before-sign Gemini failed", e);
    }
  }
  return { keywordHits, geminiAnswer };
}
