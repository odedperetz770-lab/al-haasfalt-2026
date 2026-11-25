export interface QuestionItem {
  id: string;
  category: "field_sales" | "dilemma" | "negotiation" | "objections" | "resilience" | "management" | "strategy" | "relationship";
  categoryLabel: string;
  question: string;
  purpose: string;
}

export const QUESTION_BANK: QuestionItem[] = [
  // 1. field_sales - מכירות שטח ויוזמה (20 שאלות)
  { id: "fs-01", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "14:00 בצהריים, סיימת את קו החלוקה. מה הלו\"ז שלך עד 18:00?", purpose: "בחינת מוסר עבודה, יוזמה עצמית וניצול שעות אחר-הצהריים בשטח." },
  { id: "fs-02", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "איך אתה נוהג לפתוח שיחה בפנייה 'קרה' כשאתה נכנס לבית עסק ללא תיאום מראש?", purpose: "בדיקת יכולת 'שבירת קרח' ופתיחה אפקטיבית בפגישה קרה." },
  { id: "fs-03", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "מהי הטכניקה שלך לאיתור מקבל ההחלטות האמיתי בעסק משפחתי או בחברה בינונית?", purpose: "בחינת יכולת ניווט בארגון הלקוח והגעה לדרג קובע." },
  { id: "fs-04", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "כיצד אתה מכין את עצמך לפגישת מכירה קריטית מול לקוח אסטרטגי גדול?", purpose: "הערכת עומק המחקר וההכנה המוקדמת לפגישה." },
  { id: "fs-05", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "מהו אחוז הזמן המוקדש אצלך לשימור לקוחות קיימים לעומת גיוס לקוחות חדשים (Door-to-Door / B2B)?", purpose: "הבנת איזון בין ציד (Hunting) לבין טיפוח (Farming)." },
  { id: "fs-06", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "כיצד אתה פועל בטריטוריה גיאוגרפית חדשה שבה אין לחברה שום היכרות קודמת?", purpose: "בדיקת יכולת חרישת שטח מאפס והקמת תשתית מכירות." },
  { id: "fs-07", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "מהו הדבר הראשון שאתה מביט בו כשאתה נכנס למחסן או לאולם תצוגה של לקוח פוטנציאלי?", purpose: "אינדיקציה לרגישות מסחרית וזיהוי הזדמנויות בשטח." },
  { id: "fs-08", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "כיצד אתה מגיב כאשר פגישה מתוכננת מראש מתבטלת ברגע האחרון כשהנך כבר מחוץ למשרדו של הלקוח?", purpose: "בחינת סתגלנות וניצול זמן אופטימלי בשטח." },
  { id: "fs-09", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "תאר עסקה שהתחילה כמכירה קטנה והצלחת להגדיל אותה לפי 5 בהיקפה.", purpose: "בחינת יכולת Upselling ו-Cross-selling בשטח." },
  { id: "fs-10", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "כיצד אתה עושה שימוש במערכת CRM ישירות מהנייד במהלך יום עבודה בשטח?", purpose: "בחינת משמעת דיווח ושימוש בכלים טכנולוגיים." },
  { id: "fs-11", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "מהם 3 הפרמטרים שעל פיהם אתה מחליט אם לפסול ליד ולא להשקיע בו זמן פגישה?", purpose: "סינון איכותי וסינון לידים ללא בזבוז משאבים." },
  { id: "fs-12", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "כיצד אתה מטפל בלקוח שמבקש דוגמאות או פיילוט בחינם לפני חתימה?", purpose: "הגנה על ערך המוצר והימנעות ממתן מתנות ללא תמורה." },
  { id: "fs-13", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "מהו היתרון התחרותי הבולט ביותר שלך כאיש מכירות שטח בהשוואה למתחרים?", purpose: "מודעות עצמית ומיצוב אישי." },
  { id: "fs-14", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "איך אתה מתמודד עם נהיגה ממושכת ועומסי תנועה בדרך לפגישה חשובה?", purpose: "ניהול לחצים וסבלנות בשגרה יומית בשטח." },
  { id: "fs-15", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "איזה כלי עזר או מצגת אתה מעדיף להציג ללקוח בשיחת שטח קצרה?", purpose: "עזרי מכירה יעילים וממוקדים." },
  { id: "fs-16", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "כיצד אתה רותם את עובדי המחסן או הלוגיסטיקה של הלקוח כדי לקבל מידע פנימי?", purpose: "בניית קשרים בלתי פורמליים בשטח." },
  { id: "fs-17", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "מהי השיטה שלך למעקב (Follow-up) אחר פגישות ששטח מבלי להישמע נודניק?", purpose: "נחישות מול נימוס מסחרי." },
  { id: "fs-18", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "כיצד אתה מנהל תיק לקוחות B2B בפריסה ארצית רחבה?", purpose: "תכנון לוגיסטי ואזורי." },
  { id: "fs-19", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "מהו המאפיין החשוב ביותר של איש מכירות שטח מצליח בתחום התעשייה והתשתיות?", purpose: "זיהוי תכונות ליבה להצלחה." },
  { id: "fs-20", category: "field_sales", categoryLabel: "מכירות שטח ויוזמה", question: "תמכור לי עכשיו את המוצר הכי חלש בקטלוג שלך.", purpose: "יכולת סגירה בשטח מול מוצר קשה, בלי לברוח למחיר." },

  // 2. dilemma - דילמות מורכבות ואתיקה (15 שאלות)
  { id: "dl-01", category: "dilemma", categoryLabel: "דילמות ואתיקה מקצועית", question: "תאר סיטואציה שבה נדרשת לבחור בין עמידה ביעד המכירות החודשי לבין שמירה על אתיקה מקצועית.", purpose: "בחינת יושרה מקצועית וערכים תחת לחץ יעדים." },
  { id: "dl-02", category: "dilemma", categoryLabel: "דילמות ואתיקה מקצועית", question: "מה תעשה אם תגלה שאיש מכירות מקביל בצוות נותן הנחות חריגות שלא באישור כדי לחטוף עסקאות?", purpose: "קולגיאליות, הוגנות צוותית והתמודדות מול עבירות משמעת." },
  { id: "dl-03", category: "dilemma", categoryLabel: "דילמות ואתיקה מקצועית", question: "לקוח חשוב מבקש לקבל חשבונית מפוצלת או תנאי תשלום בניגוד למדיניות החברה. כיצד תגיב?", purpose: "שמירה על גבולות ארגוניים ללא אובדן הלקוח." },
  { id: "dl-04", category: "dilemma", categoryLabel: "דילמות ואתיקה מקצועית", question: "גילית שמוצר שסיפקת ללקוח מכיל תקלה סדרתית אך הלקוח טרם הבחין בכך. מה צעדך הבא?", purpose: "בחינת אחריות מקצועית ואמינות לטווח ארוך." },
  { id: "dl-05", category: "dilemma", categoryLabel: "דילמות ואתיקה מקצועית", question: "מנהל המכירות שלך מורה לך להבטיח ללקוח לוח זמנים לא ריאלי כדי לסגור חוזה. כיצד תפעל?", purpose: "ניהול מבוקר מול דרג ניהולי ושמירה על אמון הלקוח." },
  { id: "dl-06", category: "dilemma", categoryLabel: "דילמות ואתיקה מקצועית", question: "מנהל המכירות סירב לאשר אובליגו ללקוח חבר שלך. איך תפעל?", purpose: "אמינות מול לחץ חברתי ושמירה על מדיניות אשראי." },
  { id: "dl-07", category: "dilemma", categoryLabel: "דילמות ואתיקה מקצועית", question: "האם יש מקרה שבו תמליץ ללקוח לא לקנות את המוצר שלך אלא לפנות למתחרה?", purpose: "בדיקת מידת האמינות וראייה לטווח ארוך." },
  { id: "dl-08", category: "dilemma", categoryLabel: "דילמות ואתיקה מקצועית", question: "תאר מקרה שבו טעית בהצעת מחיר לרעת החברה. כיצד תיקנת את המצב?", purpose: "לקיחת אחריות על טעויות ויכולת תיקון." },
  { id: "dl-09", category: "dilemma", categoryLabel: "דילמות ואתיקה מקצועית", question: "כיצד תנהג אם לקוח דורש שתעביר לו מידע סודי על מחירים שנתת למתחרה שלו?", purpose: "שמירה על סודיות מסחרית ודיסקרטיות." },
  { id: "dl-10", category: "dilemma", categoryLabel: "דילמות ואתיקה מקצועית", question: "מה תעשה במידה והבטחת ללקוח מענה תוך שעתיים, אך התעוררה בעיה אישית דחופה?", purpose: "עמידה ב-SLA וניהול ציפיות בשגרה ובחירום." },
  { id: "dl-11", category: "dilemma", categoryLabel: "דילמות ואתיקה מקצועית", question: "איך תנהג אם ספק משנה של החברה מציע לך עמלה אישית על הפניית לקוחות?", purpose: "מניעת ניגוד עניינים וטוהר מידות." },
  { id: "dl-12", category: "dilemma", categoryLabel: "דילמות ואתיקה מקצועית", question: "כיצד תגיב אם לקוח מבקש לא לרשום הסכם בכתב אלא להסתפק בלחיצת יד?", purpose: "ניהול סיכונים משפטי ומסחרי." },
  { id: "dl-13", category: "dilemma", categoryLabel: "דילמות ואתיקה מקצועית", question: "כיצד תתמודד עם לקוח שמפיץ שמועות שקריות על החברה שלך בשוק?", purpose: "הגנה על מוניטין החברה בצורה עניינית." },
  { id: "dl-14", category: "dilemma", categoryLabel: "דילמות ואתיקה מקצועית", question: "מהי מדיניותך כאשר לקוח מנסה לגייס אותך לחברה שלו במהלך פגישת מכירה?", purpose: "אתיקה ונאמנות למעסיק." },
  { id: "dl-15", category: "dilemma", categoryLabel: "דילמות ואתיקה מקצועית", question: "איך תנהג אם גילית כי נציג מכירות קודם הבטיח ללקוח תנאים בלתי חוקיים?", purpose: "סדר וארגון מחדש של יחסי מסחר." },

  // 3. negotiation - משא ומתן וסגירה (15 שאלות)
  { id: "ng-01", category: "negotiation", categoryLabel: "משא ומתן וטקטיקת סגירה", question: "לקוח קבוע מודיע לך שהמתחרה הציע 15% הנחה. איך אתה מגיב במקום?", purpose: "תגובה מקצועית לתחרות בלי לשבור מחיר אוטומטית." },
  { id: "ng-02", category: "negotiation", categoryLabel: "משא ומתן וטקטיקת סגירה", question: "כיצד אתה מנהל משא ומתן מול קנין מקצועי שמשתמש בטקטיקות שחיקה והשהיה?", purpose: "חוסן במו\"מ מול דרגים מקצועיים חזקים." },
  { id: "ng-03", category: "negotiation", categoryLabel: "משא ומתן וטקטיקת סגירה", question: "מהם 3 ויתורים שאתה מוכן לתת במשא ומתן רק בתמורה לויתור מקביל מהלקוח?", purpose: "שימוש בעקרון התמורה ההדדית במו\"מ (Quid Pro Quo)." },
  { id: "ng-04", category: "negotiation", categoryLabel: "משא ומתן וטקטיקת סגירה", question: "תאר משא ומתן מורכב שהגיע למבוי סתום וכיצד הצלחת לחלץ אותו ולסגור עסקה.", purpose: "יצירתיות ופתרון בעיות במבוי סתום." },
  { id: "ng-05", category: "negotiation", categoryLabel: "משא ומתן וטקטיקת סגירה", question: "כיצד אתה מזהה את מועד הסגירה (Closing Signal) הנכון במהלך השיחה?", purpose: "זיהוי אותות קנייה ותזמון טקטי של הסגירה." },
  { id: "ng-06", category: "negotiation", categoryLabel: "משא ומתן וטקטיקת סגירה", question: "מהי טקטיקת הסגירה האהובה עליך ביותר ומתי תשתמש בה?", purpose: "שליטה במתודולוגיות סגירה שונות." },
  { id: "ng-07", category: "negotiation", categoryLabel: "משא ומתן וטקטיקת סגירה", question: "כיצד אתה נמנע ממתן הנחה נוספת ברגע האחרון לפני חתימת החוזה?", purpose: "שמירה על רווחיות העסקה ולא לתת 'מתנות' ברגע האחרון." },
  { id: "ng-08", category: "negotiation", categoryLabel: "משא ומתן וטקטיקת סגירה", question: "כיצד תנהג אם הלקוח מנסה לפתוח מחדש תנאים מוסכמים שכבר נסגרו בפגישה הקודמת?", purpose: "עקביות ועמידה איתנה מול פתיחת הסכמים." },
  { id: "ng-09", category: "negotiation", categoryLabel: "משא ומתן וטקטיקת סגירה", question: "כיצד אתה משלב תנאי תשלום כחלק מהמיקוח על המחיר?", purpose: "ראייה פיננסית כוללת מעבר למחיר הבסיס." },
  { id: "ng-10", category: "negotiation", categoryLabel: "משא ומתן וטקטיקת סגירה", question: "תאר מקרה שבו פוצצת משא ומתן בכוונה. מה הייתה התוצאה?", purpose: "יכולת הליכה מאזור העסקה (Walk-away Power) במידת הצורך." },
  { id: "ng-11", category: "negotiation", categoryLabel: "משא ומתן וטקטיקת סגירה", question: "כיצד אתה מתמחר חבילות ערך מוסף (Value-Add) כדי להימנע מבונוסים כספיים?", purpose: "בניית הצעות ערך מורכבות." },
  { id: "ng-12", category: "negotiation", categoryLabel: "משא ומתן וטקטיקת סגירה", question: "איך תתנהל מול צוות קניינים שכולל גם מנהל רכש וגם מנהל טכני המתווכחים ביניהם?", purpose: "ניהול דינמיקה קבוצתית במו\"מ." },
  { id: "ng-13", category: "negotiation", categoryLabel: "משא ומתן וטקטיקת סגירה", question: "מהי השיטה שלך להבטיח מקדמה כספית במעמד החתימה?", purpose: "סגירה פיננסית בטוחה." },
  { id: "ng-14", category: "negotiation", categoryLabel: "משא ומתן וטקטיקת סגירה", question: "איך אתה מגיב לטקטיקת 'זה הדיל, קח או עזוב' (Take it or Leave it)?", purpose: "נטרול אולטימטום במכירות." },
  { id: "ng-15", category: "negotiation", categoryLabel: "משא ומתן וטקטיקת סגירה", question: "כיצד אתה שומר על שולי הרווח (Margin) של החברה בעסקאות ארוכות טווח?", purpose: "הגנת רווחיות." },

  // 4. objections - טיפול בהתנגדויות (15 שאלות)
  { id: "ob-01", category: "objections", categoryLabel: "טיפול בהתנגדויות", question: "לקוח אומר לך 'לא משלם את הצ'ק, תעשה מה שאתה רוצה' – מה אתה עושה עכשיו?", purpose: "עמידה בלחץ גבייה, אסרטיביות וגבולות מול לקוח מאיים." },
  { id: "ob-02", category: "objections", categoryLabel: "טיפול בהתנגדויות", question: "מהי הדרך שלך לטפל בהתנגדות 'אני עובד עם המתחרה שלכם 10 שנים ומרוצה מאוד'?", purpose: "עקיפת נאמנות למתחרה ופתיחת סדק ראשוני." },
  { id: "ob-03", category: "objections", categoryLabel: "טיפול בהתנגדויות", question: "כיצד תתמודד עם התנגדות של 'אין לנו תקציב לזה השנה'?", purpose: "זיהוי אם מדובר בתירוץ או במגבלה אמיתית ויצירת פתרון מימון/תקציבי." },
  { id: "ob-04", category: "objections", categoryLabel: "טיפול בהתנגדויות", question: "לקוח אומר: 'אתם חברה קטנה/חדשה מדי בשבילנו'. איך תמצב את היתרון שבקטן?", purpose: "הפיכת חסרון כביכול (גודל) ליתרון של גמישות ושירות אישי." },
  { id: "ob-05", category: "objections", categoryLabel: "טיפול בהתנגדויות", question: "מה ההבדל בין התנגדות אמיתית לבין תלונת סרק, וכיצד אתה מבודד אותה?", purpose: "טכניקת בידוד התנגדויות (Isolating Objections)." },
  { id: "ob-06", category: "objections", categoryLabel: "טיפול בהתנגדויות", question: "כיצד אתה נוהג כשהשותף של מקבל ההחלטות מתנגד לעסקה בדיוק כשהיית קרוב לסגור?", purpose: "ניהול מוקדי כוח והתנגדויות פנימיות בארגון הלקוח." },
  { id: "ob-07", category: "objections", categoryLabel: "טיפול בהתנגדויות", question: "תאר מקרה שבו הפכת התנגדות קשה של לקוח לנימוק המרכזי שגרם לו לקנות.", purpose: "טכניקת הפוך על הפוך (Boomerang Technique)." },
  { id: "ob-08", category: "objections", categoryLabel: "טיפול בהתנגדויות", question: "איך אתה מטפל בהתנגדות 'אני צריך להתייעץ עם אישתי / השותף שלי'?", purpose: "הגעה למקבל ההחלטות האמיתי." },
  { id: "ob-09", category: "objections", categoryLabel: "טיפול בהתנגדויות", question: "כיצד תגיב אם הלקוח טוען ששמע חוות דעת שלילית על השירות שלכם?", purpose: "מענה רגוע ומקצועי לשמועות בשוק." },
  { id: "ob-10", category: "objections", categoryLabel: "טיפול בהתנגדויות", question: "מהי התגובה שלך כשהלקוח אומר 'אנחנו מרוצים מהמצב הקיים ולא רוצים שינויים'?", purpose: "יצירת צורך וזעזוע הסטטוס קוו." },
  { id: "ob-11", category: "objections", categoryLabel: "טיפול בהתנגדויות", question: "איך תתמודד מול לקוח שטוען כי זמן האספקה שלכם ארוך מדי?", purpose: "בניית ערך חלופי מול מהירות." },
  { id: "ob-12", category: "objections", categoryLabel: "טיפול בהתנגדויות", question: "כיצד תנהג אם הלקוח מסרב לחתום על הסכם בלעדיות?", purpose: "מיקוח והגמשת תנאים במכירות B2B." },
  { id: "ob-13", category: "objections", categoryLabel: "טיפול בהתנגדויות", question: "איך תענה כשהלקוח אומר 'אני לא מכיר את המותג שלכם'?", purpose: "בניית סמכות ואמון במותג." },
  { id: "ob-14", category: "objections", categoryLabel: "טיפול בהתנגדויות", question: "מה תעשה אם לקוח טוען שהמוצר שלכם מורכב מדי לתפעול?", purpose: "פישוט הצעת הערך והדרכה." },
  { id: "ob-15", category: "objections", categoryLabel: "טיפול בהתנגדויות", question: "איך תגיב כשהלקוח אומר 'אני אקנה רק אם תבטיח לי בלעדיות באזור'?", purpose: "ניהול טריטוריה ובלעדיות מסחרית." },

  // 5. resilience - חוסן נפשי והתמודדות עם סירוב (10 שאלות)
  { id: "rs-01", category: "resilience", categoryLabel: "חוסן נפשי והתמודדות עם דחייה", question: "כיצד אתה אוסף את עצמך מחדש לאחר שקיבלת 10 תשובות 'לא' רצופות במהלך בוקר בשטח?", purpose: "בדיקת חוסן נפשי (Mental Toughness) ויכולת התאוששות מהירה." },
  { id: "rs-02", category: "resilience", categoryLabel: "חוסן נפשי והתמודדות עם דחייה", question: "ספר על עסקה גדולה שעבדת עליה חצי שנה ובסוף נפלה ברגע האחרון. איך הגיבו מעשיך ביום למחרת?", purpose: "התמודדות עם אכזבות משמעותיות ושמירה על מומנטום." },
  { id: "rs-03", category: "resilience", categoryLabel: "חוסן נפשי והתמודדות עם דחייה", question: "איזה מנגנון אישי יש לך כדי לא לקחת דחייה מלקוח ברמה האישית?", purpose: "הפרדה בין האגו האישי לתפקיד המקצועי בשטח." },
  { id: "rs-04", category: "resilience", categoryLabel: "חוסן נפשי והתמודדות עם דחייה", question: "כיצד אתה שומר על אנרגיה גבוהה ותשוקה לאורך יום שלם בדרכים ובפקקים?", purpose: "ניהול אנרגיה אישית בעבודת שטח שוחקת." },
  { id: "rs-05", category: "resilience", categoryLabel: "חוסן נפשי והתמודדות עם דחייה", question: "תאר סיטואציה שבה לקוח צעק עליך או התנהג בצורה תוקפנית בשטח. איך הגיבות?", purpose: "איפוק ושליטה עצמית תחת תוקפנות." },
  { id: "rs-06", category: "resilience", categoryLabel: "חוסן נפשי והתמודדות עם דחייה", question: "איך אתה מתמודד עם תקופת ירידה במכירות (Dry Spell) שנמשכת מספר שבועות?", purpose: "חוסן מנטלי ועבודה מתודית בעת משבר." },
  { id: "rs-07", category: "resilience", categoryLabel: "חוסן נפשי והתמודדות עם דחייה", question: "מהי הדרך שלך להשתחרר מסטרס בסוף יום מכירות שטח מאתגר?", purpose: "איזון בית-עבודה ובריאות מנטלית." },
  { id: "rs-08", category: "resilience", categoryLabel: "חוסן נפשי והתמודדות עם דחייה", question: "איך תגיב אם מנהל המכירות מעביר עליך ביקורת נוקשת מול שאר חברי הצוות?", purpose: "קבלת משוב ואיפוק." },
  { id: "rs-09", category: "resilience", categoryLabel: "חוסן נפשי והתמודדות עם דחייה", question: "מה הניע אותך להמשיך לעבוד במכירות שטח למרות השחיקה הגבוהה בתחום?", purpose: "מוטיבציה פנימית ודרייב אישי." },
  { id: "rs-10", category: "resilience", categoryLabel: "חוסן נפשי והתמודדות עם דחייה", question: "כיצד אתה שומר על פוקוס כשאתה עובד לבד בשטח ימים שלמים ללא ליווי צמוד?", purpose: "משמעת עצמית והנעה פנימית." },

  // 6. management - ניהול מנהיגות והובלת צוות (10 שאלות)
  { id: "mg-01", category: "management", categoryLabel: "ניהול ומנהיגות מכירות", question: "כיצד אתה בונה תוכנית עבודה חודשית לצוות סוכני שטח עם יעדים אישיים וצוותיים?", purpose: "תרגום אסטרטגיה ליעדים מדידים וכמותיים." },
  { id: "mg-02", category: "management", categoryLabel: "ניהול ומנהיגות מכירות", question: "איך אתה מטפל בסוכן שטח ותיק שנמצא בירידה מתמשכת בביצועים כבר 3 חודשים?", purpose: "שיחת משוב בונה, חניכה (Coaching) והנעת עובדים בשחיקה." },
  { id: "mg-03", category: "management", categoryLabel: "ניהול ומנהיגות מכירות", question: "מהם ה-KPIs (מדדי ביצוע) החשובים ביותר שאתה בודק מדי יום מול אנשי השטח שלך?", purpose: "ניהול לפי נתונים ומדדים ולא לפי תחושות בטן." },
  { id: "mg-04", category: "management", categoryLabel: "ניהול ומנהיגות מכירות", question: "כיצד אתה מבצע יום שטח משותף עם איש מכירות מבלי לפגוע בסמכותו מול הלקוח?", purpose: "מתודולוגיית חניכה בשטח והעצמת סוכנים." },
  { id: "mg-05", category: "management", categoryLabel: "ניהול ומנהיגות מכירות", question: "ספר על מקרה שבו נדרשת לפטר איש מכירות. כיצד ניהלת את התהליך ברמה המקצועית והאנושית?", purpose: "קבלת החלטות קשות ורגישות אנושית." },
  { id: "mg-06", category: "management", categoryLabel: "ניהול ומנהיגות מכירות", question: "איך אתה גורם לסוכני שטח לדווח בזמן אמת ב-CRM בסוף כל פגישה?", purpose: "הטמעת שגרת דיווח ומשמעת ארגונית." },
  { id: "mg-07", category: "management", categoryLabel: "ניהול ומנהיגות מכירות", question: "כיצד אתה מנהל ישיבת מכירות שבועית שאינה נשמעת כמו 'חפירה' אלא מניעה לפעולה?", purpose: "ניהול ישיבות אקטיבי ומעצים." },
  { id: "mg-08", category: "management", categoryLabel: "ניהול ומנהיגות מכירות", question: "איך אתה מתמרץ אנשי מכירות מעבר לעמלות הכספיות?", purpose: "הנעה לא חומרית והערכה." },
  { id: "mg-09", category: "management", categoryLabel: "ניהול ומנהיגות מכירות", question: "מהי הדרך שלך לפתור סכסוך יצרי בין שני סוכני שטח על טריטוריית מכירות חופפת?", purpose: "יישוב סכסוכים פנימיים וחלוקת אזורים." },
  { id: "mg-10", category: "management", categoryLabel: "ניהול ומנהיגות מכירות", question: "איך אתה מזהה פוטנציאל ניהולי אצל איש מכירות שטח צעיר?", purpose: "איתור וטיפוח עתודה ניהולית." },

  // 7. strategy - אסטרטגיה וניהול צנרת (10 שאלות)
  { id: "st-01", category: "strategy", categoryLabel: "אסטרטגיה ופייפליין", question: "כיצד אתה מנהל ומחשב את יחס ההמרה (Conversion Rate) שלך בכל שלב בפאנל המכירות?", purpose: "הבנת הדינמיקה של פאנל מכירות וחיזוי תוצאות." },
  { id: "st-02", category: "strategy", categoryLabel: "אסטרטגיה ופייפליין", question: "מהן הפעולות שאתה נוקט כאשר אתה מזהה שהפייפליין שלך יתייבש בעוד כחודשיים?", purpose: "חשיבה פרואקטיבית ומניעת פערים עתידיים." },
  { id: "st-03", category: "strategy", categoryLabel: "אסטרטגיה ופייפליין", question: "כיצד אתה מנתח את מהלכי המתחרים בשטח ומגיב אליהם ברמת האזור?", purpose: "מודיעין תחרותי ואסטרטגיה טריטוריאלית." },
  { id: "st-04", category: "strategy", categoryLabel: "אסטרטגיה ופייפליין", question: "איך אתה בונה אסטרטגיית חדירה לסקטור חדש לחלוטין (למשל סקטור התשתיות או המוסדי)?", purpose: "חדירה לשווקים חדשים." },
  { id: "st-05", category: "strategy", categoryLabel: "אסטרטגיה ופייפליין", question: "מהי הדרך שלך למקסם את שווי הלקוח לאורך זמן (Customer Lifetime Value - LTV)?", purpose: "הגדלת ערך לקוח ארוך טווח." },
  { id: "st-06", category: "strategy", categoryLabel: "אסטרטגיה ופייפליין", question: "כיצד אתה משלב שיווק דיגיטלי ולידים נכנסים יחד עם עבודת שטח אקטיבית?", purpose: "סנכרון דיגיטל ושטח." },
  { id: "st-07", category: "strategy", categoryLabel: "אסטרטגיה ופייפליין", question: "איך אתה מעריך את פוטנציאל השוק הכללי באזור גיאוגרפי מסוים?", purpose: "ניתוח פוטנציאל שוק." },
  { id: "st-08", category: "strategy", categoryLabel: "אסטרטגיה ופייפליין", question: "מהן הפעולות שאתה עושה כדי לקצר את סייקל המכירה (Sales Cycle) בעסקאות מורכבות?", purpose: "קיצור תהליכי מכירה." },
  { id: "st-09", category: "strategy", categoryLabel: "אסטרטגיה ופייפליין", question: "כיצד אתה מקצה משאבי זמן ודלק בין לקוחות A, B ו-C?", purpose: "תיעוד וחלוקת פארטו (80/20)." },
  { id: "st-10", category: "strategy", categoryLabel: "אסטרטגיה ופייפליין", question: "איך תגיב אם החברה מחליטה להעלות מחירי מחירון ב-15% בבת אחת?", purpose: "ניהול שינוי ומדיניות מחירים." },

  // 8. relationship - בניית מערכות יחסים ו-Retention (5 שאלות)
  { id: "rl-01", category: "relationship", categoryLabel: "בניית מערכות יחסים ואמון", question: "איך אתה מפתח מערכת יחסים אישית וארוכת טווח מול לקוחות מפתח (Key Accounts)?", purpose: "בניית שגרירים ונאמנות לקוחות לטווח ארוך." },
  { id: "rl-02", category: "relationship", categoryLabel: "בניית מערכות יחסים ואמון", question: "ספר על לקוח זועם שהצלת והפכת אותו ללקוח הכי ממליץ של החברה.", purpose: "טיפול במשברים ושיקום אמון." },
  { id: "rl-03", category: "relationship", categoryLabel: "בניית מערכות יחסים ואמון", question: "מהי הדרך שלך לשמור על קשר רציף עם לקוח מבלי לחפור לו?", purpose: "טיפוח קשר דיסקרטי ומכבד." },
  { id: "rl-04", category: "relationship", categoryLabel: "בניית מערכות יחסים ואמון", question: "איך אתה רותם לקוחות מרוצים לשמש כממליצים עבור עסקאות חדשות?", purpose: "ייצור רשת ממליצים אקטיבית." },
  { id: "rl-05", category: "relationship", categoryLabel: "בניית מערכות יחסים ואמון", question: "כיצד אתה מנהל אירועי נטוורקינג וכנסים מקצועיים כדי לייצר קשרים עסקיים בשטח?", purpose: "נטוורקינג ויצירת הזדמנויות." },
];

export function pickScreeningQuestions(count = 5, excludeIds: Iterable<string> = []): QuestionItem[] {
  return getRandomQuestions(count, undefined, new Set(excludeIds));
}

export function getRandomQuestions(count = 3, category?: string, excludeIds: Set<string> = new Set()): QuestionItem[] {
  let pool = QUESTION_BANK.filter((q) => !excludeIds.has(q.id));
  if (category) {
    pool = pool.filter((q) => q.category === category);
  }
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = shuffled[i]!;
    shuffled[i] = shuffled[j]!;
    shuffled[j] = tmp;
  }
  return shuffled.slice(0, count);
}

/** Resolves a fixed list of question ids back to full question objects, in
 * the given order - used to re-render a candidate's assigned questions
 * (chosen once at invite time and stored in screening_candidates.question_ids_json)
 * consistently across page reloads, rather than re-randomizing. */
export function getQuestionsByIds(ids: string[]): QuestionItem[] {
  const byId = new Map(QUESTION_BANK.map((q) => [q.id, q]));
  return ids.map((id) => byId.get(id)).filter((q): q is QuestionItem => Boolean(q));
}
