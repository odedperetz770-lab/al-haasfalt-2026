/**
 * Advance Notice for Dismissal and Resignation Law, 5761-2001
 * (חוק הודעה מוקדמת לפיטורים ולהתפטרות, התשס"א-2001).
 *
 * NOT the same law as "חוק הודעה לעובד ולמועמד לעבודה" (employment-contract.ts,
 * KOL_ZCHUT_NOTICE_TO_EMPLOYEE) - that one is about disclosing employment
 * TERMS at hiring. This one is about the notice PERIOD required before an
 * employee can actually leave (or an employer dismiss) - the real,
 * practical "how much time do I actually have" question behind any
 * career-timing decision. Verified against the live Wikisource text
 * (2026-09-10): the tenure bands quoted in ADVANCE_NOTICE_BRIEF below are
 * taken directly from the statute, not summarized from memory.
 */

export const WIKISOURCE_ADVANCE_NOTICE_LAW =
  "https://he.wikisource.org/wiki/%D7%97%D7%95%D7%A7_%D7%94%D7%95%D7%93%D7%A2%D7%94_%D7%9E%D7%95%D7%A7%D7%93%D7%9E%D7%AA_%D7%9C%D7%A4%D7%99%D7%98%D7%95%D7%A8%D7%99%D7%9D_%D7%95%D7%9C%D7%94%D7%AA%D7%A4%D7%98%D7%A8%D7%95%D7%AA";

export const KOL_ZCHUT_ADVANCE_NOTICE =
  "https://www.kolzchut.org.il/he/%D7%97%D7%95%D7%A7_%D7%94%D7%95%D7%93%D7%A2%D7%94_%D7%9E%D7%95%D7%A7%D7%93%D7%9E%D7%AA_%D7%9C%D7%A4%D7%99%D7%98%D7%95%D7%A8%D7%99%D7%9D_%D7%95%D7%9C%D7%94%D7%AA%D7%A4%D7%98%D7%A8%D7%95%D7%AA";

/** Injected into right-timing so a career-change verdict can name the real, practical notice period - not just an astrological window. */
export const ADVANCE_NOTICE_BRIEF = `חוק הודעה מוקדמת לפיטורים ולהתפטרות, התשס"א-2001 (תקופת ההודעה המוקדמת חלה זהה על התפטרות ופיטורים):
- עובד במשכורת (חודשי): ב-6 החודשים הראשונים - יום אחד לכל חודש עבודה. בחודשים 7-12 - 6 ימים, ועוד יומיים וחצי לכל חודש נוסף. אחרי שנה - חודש ימים.
- עובד בשכר (יומי/שעתי): בשנה הראשונה - יום אחד לכל חודש. בשנה השנייה - 14 ימים ועוד יום לכל חודשיים נוספים. בשנה השלישית - 21 ימים ועוד יום לכל חודשיים נוספים. אחרי 3 שנים - חודש ימים.
- זו תקופת ברירת מחדל בחוק; חוזה אישי/הסכם קיבוצי יכולים לקבוע תקופה ארוכה יותר (לא קצרה יותר). לבדוק מול החוזה בפועל.
- זה מידע כללי מהחוק, לא ייעוץ משפטי אישי ולא תחליף לבדיקת החוזה הספציפי.`;
