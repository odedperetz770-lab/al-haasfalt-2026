# תבנית טפסים אחידה — על האספלט

מטרה: כל טופס באתר ברור, ידידותי ומוכן למובייל, בלי לשכתב 37 טפסים אחד אחד.
הכל נטען פעם אחת מ-`BaseLayout.astro` ומשפר כל `<form>` שקיים וגם כאלה שנוצרים בהמשך (שלבים, מודאלים).

## מה התבנית עושה (`src/components/FormExperience.astro`)

| צורך | מה קורה |
|---|---|
| ברור מה חובה | כוכבית אדומה בתווית של כל שדה חובה (אם אין שם כבר), ושורת הסבר אחת בראש טופס עם 3 שדות ומעלה: "השדות המסומנים ב-* הם שדות חובה". |
| שגיאות ברורות | במקום בועת הדפדפן: הודעה מתחת לשדה בעברית ("חסר: שם מלא", "צריך לבחור: קטגוריה", "כתובת המייל נראית לא שלמה"). השדה מסומן באדום וההודעה נעלמת ברגע שמתקנים. |
| מה להשלים עכשיו | אחרי לחיצה על שליחה עם שדות חסרים: גלילה ופוקוס לשדה הראשון הנראה, וסיכום קצר בראש הטופס ("חסרים 3 שדות. סימנו אותם באדום."). |
| כפתור שליחה | כפתור שמושבת עד שהטופס מלא משאיר את הלקוח בלי מושג מה חסר. עכשיו הכפתור תמיד לחיץ; כשהטופס חסר הוא רק מעומעם ולחיצה מראה מה למלא (`bindValidityToggle` ב-`src/lib/form-ux.ts`, ו-`InquiryForm`). |
| מקלדת נכונה במובייל | `autocomplete`, `inputmode`, `enterkeyhint` נקבעים לפי שם השדה (טלפון, מייל, שם, סכום) כשהעמוד לא קבע. בנייד: טקסט 16px (ה-iPhone לא מקפיץ זום) ויעד לחיצה 44px. |
| טקסט עזר | אלמנט עם `data-hint-for="<id של השדה>"` מקבל עיצוב אחיד ומחובר לשדה ב-`aria-describedby`. |

בדיקות ת"ז, טלפון ומייל נשארות ב-`FieldValidation.astro` (הודעות ספציפיות יותר; התבנית לא דורסת אותן).

## איך מצטרפים / יוצאים

- טופס חדש: פשוט `<label for>` + `required`. אין צורך בקוד נוסף.
- יציאה מטופס: `data-fx="off"` על ה-`<form>` (למשל צ'אט).
- יציאה משדה: `data-fx-skip`.
- עטיפה לשגיאה: אם הקונטיינר של השדה מכיל `data-fx-field`, ההודעה תיכנס אליו; אחרת להורה הישיר.

## כללי ניסוח לטפסים חדשים (לשימוש מי שכותב תווית)

1. תווית קצרה בשפה של הלקוח ("שם מלא", לא "פרטי משתמש").
2. מה לכתוב בשדה: טקסט עזר מתחת, לא ב-placeholder בלבד.
3. אחרי כל שדה חובה: למה צריך אותו (טלפון: "כדי לחזור אליך").
4. שגיאה: מה חסר ומה לעשות, בלי אשמה.
5. לא ממציאים נוסח שיווקי בלי אישור עודד (ראו CLAUDE.md).

## מלאי הטפסים (כולם מקבלים את התבנית)

טפסי רכיבים: AppealForm, AppealTracker, BeforeSignIntakeForm, ContactForm, CustomerAccountGate, CvPolishForm, DebtDemandTool, DigitalFieldCardWizard, GoReadyAnalyzer, InquiryForm, InterviewPrepForm, JoinDatabaseModal, LegalConciergeWidget (פטור: צ'אט), NewClientFieldForm, ResumeUploadForm, ServicesPortalContent, SmallClaimWizard, SmartClauseAnalyzer, WhatsAppFieldAssistantCard.

טפסי עמודים: account, appeal/tracker, goready/secure-upload, index, match/portal, refund-request, services/{contract-construction, cv-custom, driver-shield, employer-claim, field-agent-calculator, index, lectures, legal-tech, match-candidate, match-employer, right-timing}, templates/[id].

## מה נשאר לשיפור ידני (תלוי תוכן שעודד צריך לאשר)

- טקסטי עזר ייעודיים לכל שדה בטפסים הארוכים (קורות חיים, כתב תביעה): דורש ניסוח מאושר.
- בדיקת טפסים מרובי שלבים מול משתמש אמיתי בנייד.
