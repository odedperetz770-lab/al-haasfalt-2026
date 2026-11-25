// TODO: תוכן ממתין לאישור עודד - נושאים וניסוח רמזי הראיות. מוסתר עד אישור (SMALL_CLAIM_TOPICS_LIVE).
// בלי ציטוט חוקים או סכומים.
export const SMALL_CLAIM_TOPICS_LIVE = false;

export interface SmallClaimTopic {
  id: "spam" | "aviation" | "consumer" | "rental";
  label: string;
  evidenceHints: string[];
}

export const SMALL_CLAIM_TOPICS: readonly SmallClaimTopic[] = [
  {
    id: "spam",
    label: "הודעות פרסומת (ספאם)",
    evidenceHints: ["צילום מסך של כל הודעה עם התאריך והשעה", "הוכחה שביקשתם להסיר אתכם מרשימת התפוצה, אם ביקשתם"],
  },
  {
    id: "aviation",
    label: "טיסה שבוטלה או התעכבה",
    evidenceHints: ["כרטיס הטיסה ואישור ההזמנה", "הודעת הביטול או העיכוב מחברת התעופה", "קבלות על הוצאות שנגרמו בגלל הביטול או העיכוב"],
  },
  {
    id: "consumer",
    label: "מוצר או שירות שלא סופק כראוי",
    evidenceHints: ["חשבונית או קבלה", "התכתבות עם העסק", "תמונות של המוצר או של התקלה"],
  },
  {
    id: "rental",
    label: "שכירות (פיקדון / תיקונים)",
    evidenceHints: ["חוזה השכירות", "הוכחת תשלום הפיקדון", "תמונות מצב הדירה בכניסה וביציאה"],
  },
];
