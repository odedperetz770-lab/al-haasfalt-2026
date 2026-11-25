/**
 * Archive of the exact consent / disclosure wording per version.
 *
 * Each SELF_HELP_ACK row in audit_logs records `ackVersion` and `termsVersion`; this file
 * keeps the words each version showed, so an old acceptance can always be matched to the
 * text the customer saw. The isolated working tree has no git history, so the archive is
 * the record.
 *
 * To change the wording: add a NEW version entry with the new text, switch
 * data-ack-version in SelfHelpAck.astro (and AI_PRIVACY_DISCLOSURE) to it, and never
 * edit or delete an existing entry. consent-archive.test.ts fails if the live text
 * drifts from the archived text of the live version.
 */
export interface ConsentVersion {
  /** The AI / retention note shown under the self-help checkbox (SelfHelpAck.astro). */
  aiNote: string;
  /** AI_PRIVACY_DISCLOSURE in content/disclaimers.ts. */
  aiPrivacyDisclosure: string;
}

export const LIVE_ACK_VERSION = "2026-11-21";

export const CONSENT_ARCHIVE: Readonly<Record<string, ConsentVersion>> = {
  "2026-11-05": {
    aiNote:
      "הטקסט שהזנתם נשלח לשירות בינה מלאכותית חיצוני (API) רק לצורך הפקת המסמך, ואינו משמש לאימון מודלים. הפרטים והקבצים נשמרים רק לצורך השירות ונמחקים לפי מדיניות הפרטיות.",
    aiPrivacyDisclosure:
      "הטקסט שהזנתם נשלח לשירות בינה מלאכותית חיצוני (API) רק לצורך הפקת המסמך, ואינו משמש לאימון מודלים. הפרטים והקבצים נשמרים רק לצורך השירות ונמחקים לפי מדיניות הפרטיות: 90 יום אחרי המסירה, או 30 יום אם ההזמנה לא שולמה.",
  },
  // 21.11.2026, approved by Oded (local, not deployed yet): qualified no-training wording and the real deletion
  // mechanism instead of the 90 / 30 day promise. Acceptances recorded as ackVersion=2026-11-05 keep the text above.
  "2026-11-21": {
    aiNote:
      "הטקסט שהזנתם והקבצים שצירפתם נשלחים לשירות בינה מלאכותית חיצוני (API) רק לצורך הפקת המסמך. אנחנו לא משתמשים במידע הזה לאימון מודלים, ולפי הצהרות הספקים שאנחנו עובדים איתם, הם לא עושים זאת במסלול השימוש שלנו. המחיקה אצלנו נעשית באופן תקופתי ובהיקף מוגבל, בלי מועד מובטח. חלק מהמידע לא נמחק אוטומטית, ועותקים עשויים להישאר לזמן מוגבל אצל ספקי התשתית. הפירוט במדיניות הפרטיות, סעיף 6.",
    aiPrivacyDisclosure:
      "הטקסט שהזנתם והקבצים שצירפתם נשלחים לשירות בינה מלאכותית חיצוני (API) רק לצורך הפקת המסמך. אנחנו לא משתמשים במידע הזה לאימון מודלים, ולפי הצהרות הספקים שאנחנו עובדים איתם, הם לא עושים זאת במסלול השימוש שלנו. המחיקה אצלנו נעשית באופן תקופתי ובהיקף מוגבל, בלי מועד מובטח. חלק מהמידע לא נמחק אוטומטית, ועותקים עשויים להישאר לזמן מוגבל אצל ספקי התשתית. הפירוט במדיניות הפרטיות, סעיף 6.",
  },
};

/**
 * The photo-consent line of the tailored CV form (CvServicePage.astro, I18N photo_consent, Hebrew).
 * The order stores only photoConsent=true, not a version, so the text in force is matched by the order date:
 * "until-2026-11-21" was live until the deploy of the 2026-11-21 wording.
 */
export const PHOTO_CONSENT_ARCHIVE: Readonly<Record<string, string>> = {
  "until-2026-11-21": "אני מאשר/ת שימוש בתמונה לקורות החיים (נמחקת תוך 30 יום לאחר המסירה).",
  "2026-11-21": "אני מאשר/ת שימוש בתמונה לקורות החיים. היא נכנסת למחיקה התקופתית החל מ-30 יום אחרי המסירה, בלי מועד מובטח.",
};
export const LIVE_PHOTO_CONSENT_VERSION = "2026-11-21";
