/**
 * Centralized Konus field tips (0.4 + א9).
 * One source of truth for every form field helper on the site.
 * Fields without a dedicated tip (and without their own explicit page hint) do NOT show Konus.
 */

export type FieldTipKind =
  | "name"
  | "phone"
  | "email"
  | "role"
  | "summary"
  | "achievements"
  | "year"
  | "plate"
  | "idnum"
  | "amount"
  | "date"
  | "tip";

export interface FieldTipEntry {
  id: string;
  label: string;
  kind: FieldTipKind;
  hint: string;
  example: string;
  /** Optional matcher against `${id} ${name}` (lowercased) or path context. */
  match: RegExp;
  modes?: Array<"cv" | "legal">;
  /** Skip on numeric inputs if true. */
  nonNumericOnly?: boolean;
}

export const FIELD_TIPS: FieldTipEntry[] = [
  {
    id: "email",
    label: "דוא״ל / אימייל",
    kind: "email",
    hint: "כתבו כתובת מייל פעילה — לשם נשלח הקובץ המוכן.",
    example: "למשל: name@gmail.com (בדקו שאין טעות הקלדה בסיומת).",
    match: /(^|[^a-z])e-?mail/,
  },
  {
    id: "phone",
    label: "טלפון נייד",
    kind: "phone",
    hint: "מספר נייד של 10 ספרות שמתחיל ב-05.",
    example: "למשל: 050-1234567 — בלי רווחים או תווים מיוחדים.",
    match: /phone|mobile|tel/,
  },
  {
    id: "vehicle-plate",
    label: "מספר רישוי",
    kind: "plate",
    hint: "7 או 8 ספרות בלבד, כפי שמופיע על הדוח או ברישיון הרכב.",
    example: "למשל: 12345678 (ללא מקפים).",
    match: /vehicleplate|plate|carnumber/,
  },
  {
    id: "ticket-number",
    label: "מספר דוח / תיק",
    kind: "tip",
    hint: "המספר הסידורי המופיע בחלק העליון של הדוח או המכתב.",
    example: "למשל: 804123456 (ספרות בלבד כפי שמופיע בדוח).",
    match: /ticketnumber|doh_number|reportnumber|case[-_]?number|file[-_]?number/,
  },
  {
    id: "commission-bonus",
    label: "עמלות ובונוסים",
    kind: "tip",
    hint: "כתבו אחוז, ממה הוא מחושב ומתי משולם.",
    example: "למשל: 3% מהמכירות מעל 50,000 ₪, כל רבעון.",
    match: /commission|bonus|bs-commission|cc-commission/,
  },
  {
    id: "defendant-name",
    label: "שם הנתבע / הצד השני",
    kind: "tip",
    hint: "שם העסק כפי שרשום בחשבונית או ברשם החברות, לא שם המותג.",
    example: "למשל: אלפא שיווק ומסחר בע״מ (לא רק 'אלפא').",
    match: /defendant|sc-d-name|opponent|debtor|resp-sender|company[-_]?name|employer[-_]?name|bs-employer/,
    modes: ["legal"],
  },
  {
    id: "id-number",
    label: "תעודת זהות / ח.פ.",
    kind: "idnum",
    hint: "מספר תעודת זהות (9 ספרות) או ח.פ. כפי שמופיע במסמכים.",
    example: "למשל: 012345678 — 9 ספרות בלבד, בלי מקפים.",
    match: /(^|[-_])(p-id|d-id|idnumber|id_number|user_id|tz|tax[-_]?id|actualdriverid|employeeidnumber|employertaxid|employerregnumber)($|[-_])/,
    modes: ["legal"],
  },
  {
    id: "amount",
    label: "סכום",
    kind: "amount",
    hint: "סכום בש״ח בספרות בלבד, כפי שמופיע בחשבונית, בתלוש או בדוח.",
    example: "למשל: 4200 (ספרות בלבד, בלי סימן ₪).",
    match: /amount|demanded-sum|(^|[-_])sum($|[-_])|salary|wage|deposit|fine|gross|base[-_]?pay|deduct|commission[-_]?amount|turnover|volume/,
  },
  {
    id: "incident-date",
    label: "תאריך האירוע / הדוח",
    kind: "date",
    hint: "התאריך שכתוב על הדוח או האסמכתא. ממנו נספרים הימים להגשה.",
    example: "בחרו יום, חודש ושנה כפי שמופיע בראש הדוח או המכתב.",
    match: /date|doh_date|incident|event[-_]?date|letter[-_]?date|service[-_]?date|deadline/,
    modes: ["legal"],
  },
  {
    id: "full-name",
    label: "שם מלא",
    kind: "name",
    hint: "שם פרטי ושם משפחה המלאים כפי שמופיעים בתעודת הזהות.",
    example: "למשל: ישראל ישראלי.",
    match: /fullname|^name$|f-driver-shield-1|p-name|user-name|contactname|sc-p-name|bs-name|actualdrivername|employee[-_]?name|passenger[-_]?name/,
  },
  {
    id: "address",
    label: "כתובת מלאה",
    kind: "tip",
    hint: "רחוב, מספר בית ועיר — כפי שמופיע ברישום או בחשבונית.",
    example: "למשל: הרצל 18, תל אביב-יפו.",
    match: /address|city|street|court[-_]?city/,
  },
  {
    id: "claim-story",
    label: "תיאור המקרה / נימוקים",
    kind: "tip",
    hint: "תארו מה קרה לפי סדר התאריכים, מי הבטיח מה ומה יש לכם ביד (חשבונית, הודעה, הקלטה).",
    example: "למשל: ב-10.09 שילמתי 1,800 ₪ על תיקון; התקלה חזרה למחרת והעסק סירב לתקן.",
    match: /story|reason|grounds|appeal-reasons|facts|summary[-_]?text|description|additionalcontext|verbal|bs-questions/,
    modes: ["legal"],
    nonNumericOnly: true,
  },
  {
    id: "notice-period",
    label: "הודעה מוקדמת ותנאי סיום",
    kind: "tip",
    hint: "ציינו כמה ימים מראש צריך להודיע על סיום עבודה ואיך מחשבים עמלות בתקופה הזו.",
    example: "למשל: 30 יום מראש; עמלות על עסקאות שנסגרו לפני העזיבה משולמות במלואן.",
    match: /notice/,
    modes: ["legal"],
  },
  {
    id: "vehicle-terms",
    label: "תנאי רכב והוצאות",
    kind: "tip",
    hint: "פרטו אם יש רכב צמוד או החזר הוצאות, מה תקרת הדלק ומי משלם דוחות וכבישי אגרה.",
    example: "למשל: רכב צמוד עם דלקן עד 2,500 ₪ לחודש; שווי שימוש לפי חוק.",
    match: /bs-vehicle|vehicle[-_]?terms|fuel/,
    modes: ["legal"],
    nonNumericOnly: true,
  },
  {
    id: "year",
    label: "שנה",
    kind: "year",
    hint: "כתבו שנה ב-4 ספרות.",
    example: "למשל: 2022.",
    match: /year/,
  },
  {
    id: "cv-summary",
    label: "תקציר מקצועי",
    kind: "summary",
    hint: "2–3 משפטים קצרים על הניסיון והכיוון שלכם (60–600 תווים).",
    example: "למשל: איש מכירות שטח עם 5 שנות ניסיון בענף המזון, ניהול 80 לקוחות וגיוס קווים חדשים.",
    match: /about|summary/,
    modes: ["cv"],
  },
  {
    id: "cv-role",
    label: "תפקיד מבוקש",
    kind: "role",
    hint: "כתבו תפקיד ממוקד ולא 'כל עבודה'.",
    example: "למשל: סוכן מכירות שטח / מנהל תיקי לקוחות / טכנאי שירות.",
    match: /role|title/,
    modes: ["cv"],
  },
  {
    id: "cv-achievements",
    label: "הישגים וניסיון",
    kind: "achievements",
    hint: "הוסיפו לפחות מספר אחד (לקוחות, אחוזי גידול או שנות ניסיון).",
    example: "למשל: הגדלת מכירות ב-20% תוך שנה וגיוס 15 לקוחות חדשים.",
    match: /achiev|desc|bullet|done/,
    modes: ["cv"],
  },
  // ── Expanded CV & Executive Resume tips (25.12.2026) ────────────────────────
  {
    id: "cv-workplace",
    label: "מקום עבודה / מעסיק",
    kind: "tip",
    hint: "כתבו את שם החברה המלא והמוכר בענף — זה מה שמגייסים ומערכות ATS מחפשים.",
    example: "למשל: טמבור בע״מ / אסם סחר / חברת הפצה ארצית.",
    match: /whworkplace|whcompany/,
    modes: ["cv"],
  },
  {
    id: "cv-industry",
    label: "ענף פעילות / תחום מכירות",
    kind: "tip",
    hint: "ציינו את הענף המדויק שבו עבדתם — זה מכניס מילות מפתח חזקות לקורות החיים.",
    example: "למשל: חומרי בניין וקרמיקה / ציוד רפואי / כלי עבודה ותעשייה.",
    match: /whindustry|salesdomain|cvp-domain|cvp-gen-field/,
    modes: ["cv"],
  },
  {
    id: "cv-work-area",
    label: "אזור עבודה מועדף",
    kind: "tip",
    hint: "בחרו את הטריטוריה שבה אתם זמינים לעבודה — מגייסים מסננים לפי אזור גיאוגרפי.",
    example: "למשל: צפון / מרכז ושרון / דרום / ארצי.",
    match: /workarea|cvp-area/,
    modes: ["cv"],
  },
  {
    id: "cv-experience",
    label: "שנות ניסיון / דרגת ניהול",
    kind: "tip",
    hint: "בחרו את רמת הניסיון האמיתית שלכם כדי שנתאים את הטון, המבנה והבכירות של המסמך.",
    example: "למשל: 5–10 שנות ניסיון בשטח או מנהל אזור / סמנכ״ל.",
    match: /experience|cvp-experience|cvp-gen-exp|cvp-exec-exp/,
    modes: ["cv"],
  },
  {
    id: "cv-portfolio",
    label: "תיק לקוחות פעילים",
    kind: "achievements",
    hint: "כתבו כמה לקוחות פעילים ניהלתם ומה אופי הלקוחות (קמעונאיים, מוסדיים, קבלנים, רשתות).",
    example: "למשל: 110 לקוחות B2B פעילים בטריטוריית צפון.",
    match: /portfoliosize|cvp-portfolio/,
    modes: ["cv"],
  },
  {
    id: "cv-new-accounts",
    label: "פתיחת נקודות ולקוחות חדשים",
    kind: "achievements",
    hint: "ציינו ממוצע גיוס לקוחות חדשים בחודש או ברבעון — זה המדד הכי חזק לסוכן שטח.",
    example: "למשל: 5–7 לקוחות חדשים בחודש בממוצע.",
    match: /newaccounts|cvp-new-accounts/,
    modes: ["cv"],
  },
  {
    id: "cv-target-pct",
    label: "עמידה ביעדים וגידול",
    kind: "achievements",
    hint: "כתבו אחוז עמידה ביעד או אחוז צמיחה שנתי — רק נתון אמיתי שתוכלו לעמוד מאחוריו בראיון.",
    example: "למשל: 112% עמידה ביעד שנתי או גידול של 18% במחזור.",
    match: /targetachievement|cvp-target|cvp-exec-target/,
    modes: ["cv"],
  },
  {
    id: "cv-debt",
    label: "ניסיון בגבייה ואובליגו",
    kind: "tip",
    hint: "מנהלי מכירות מעריכים מאוד סוכנים שיודעים לסגור גם גבייה ומסגרות אשראי בלי לאבד את הלקוח.",
    example: "בחרו את רמת המעורבות שלכם בגבייה וניהול אובליגו.",
    match: /debtcollection|cvp-debt/,
    modes: ["cv"],
  },
  {
    id: "cv-revenue",
    label: "מחזור שנתי / P&L מנוהל",
    kind: "achievements",
    hint: "לבכירים: ציינו היקף מחזור מכירות שנתי או תקציב שניהלתם באחריות ישירה.",
    example: "למשל: ניהול מחזור שנתי של 25M ₪ ואחריות מלאה לרווחיות.",
    match: /annualrevenue|cvp-revenue/,
    modes: ["cv"],
  },
  {
    id: "cv-team-size",
    label: "גודל צוות מנוהל",
    kind: "achievements",
    hint: "כתבו כמה עובדים או סוכנים ניהלתם ישירות ובעקיפין (כולל מנהלי משנה אם היו).",
    example: "למשל: ניהול ישיר של 8 סוכני שטח ו-2 רכזי בק אופיס.",
    match: /teamsizemanaged|cvp-team/,
    modes: ["cv"],
  },
  {
    id: "cv-trade-agreements",
    label: "הסכמי סחר ורשתות",
    kind: "tip",
    hint: "ציינו ניסיון במשא ומתן על הסכמי סחר שנתיים, בונוסים, רשתות שיווק או לקוחות אסטרטגיים.",
    example: "למשל: ניהול הסכמי סחר מול 6 רשתות ארציות וקבוצות רכישה.",
    match: /tradeagreements|cvp-trade/,
    modes: ["cv"],
  },
  {
    id: "cv-incentive",
    label: "תוכניות תמרוץ ו-KPIs",
    kind: "tip",
    hint: "תארו איך בניתם יעדים, מדדי ביצוע או מודלי עמלות שדחפו את הצוות קדימה.",
    example: "למשל: בניית מודל תמרוץ מדורג לפי רווחיות ופתיחת לקוחות חדשים.",
    match: /incentivemodels|cvp-incentive/,
    modes: ["cv"],
  },
  {
    id: "cv-board",
    label: "ממשק הנהלה / דירקטוריון",
    kind: "tip",
    hint: "בחרו אם עבדתם ישירות מול מנכ״ל, הנהלה בכירה או דירקטוריון — משדרג משמעותית פרופיל בכיר.",
    example: "למשל: הצגת דוחות רבעוניים ותוכניות עבודה להנהלה.",
    match: /boardinterface|cvp-board/,
    modes: ["cv"],
  },
  {
    id: "cv-education",
    label: "השכלה והכשרות",
    kind: "tip",
    hint: "ציינו תואר, הנדסאי או קורסים מקצועיים רלוונטיים (מכירות, ניהול, ERP/CRM) ושם המוסד.",
    example: "למשל: תואר ראשון במנהל עסקים / קורס ניהול מכירות מתקדם.",
    match: /educationdegree|educationinstitution|cvp-edu/,
    modes: ["cv"],
  },
  {
    id: "cv-languages",
    label: "שפות ורמת שליטה",
    kind: "tip",
    hint: "ציינו את רמת השליטה האמיתית בשפות — במיוחד אנגלית עסקית, ערבית או רוסית שנותנות יתרון בשטח.",
    example: "למשל: עברית שפת אם, אנגלית טובה מאוד, ערבית שיחתית.",
    match: /lang(hebrew|english|arabic|russian)level|languagesother|cvp-lang/,
    modes: ["cv"],
  },
  {
    id: "cv-military",
    label: "שירות צבאי / לאומי",
    kind: "tip",
    hint: "אופציונלי — כדאי לציין במיוחד אם יש רקע פיקודי, לוגיסטי, הדרכתי או ניהולי.",
    example: "למשל: קצין לוגיסטיקה / מ״פ / שירות מלא.",
    match: /militarydetail|cvp-mil/,
    modes: ["cv"],
  },
  {
    id: "cv-standout",
    label: "הדגשים מיוחדים לתפקיד הבא",
    kind: "summary",
    hint: "כתבו 2–3 דברים שהכי חשוב לכם שיקפצו לעין של המגייס כבר ב-10 השניות הראשונות.",
    example: "למשל: כניסה מהירה לטריטוריה קרה, שמירה על לקוחות לאורך שנים, שליטה ב-Priority ו-CRM.",
    match: /standoutqualities|cvp-standout/,
    modes: ["cv"],
  },
  {
    id: "cv-free-text",
    label: "הערות נוספות לצוות / מכתב מקדים",
    kind: "tip",
    hint: "הוסיפו כאן הקשר מיוחד — מעבר ענף, הפסקה תעסוקתית, או דגש ספציפי שחשוב שנשלב בניסוח.",
    example: "למשל: עובר ממכירות קמעונאיות למכירות B2B בשטח ורוצה להבליט יכולת פתיחת לקוחות.",
    match: /freetext|cvp-free-text|coverletternotes|cvp-cover-notes/,
    modes: ["cv"],
  },
  // ── Expanded Legal, Small Claims & Defense tips (25.12.2026) ───────────────
  {
    id: "legal-damages-breakdown",
    label: "פירוט סכום התביעה",
    kind: "tip",
    hint: "פרקו את הסכום לסעיפים ברורים (נזק ישיר, החזר תשלום, עוגמת נפש) עד תקרת 39,900 ₪.",
    example: "למשל: 4,500 ₪ עלות תיקון לפי קבלה + 800 ₪ אובדן יום עבודה + 1,000 ₪ עוגמת נפש.",
    match: /sc-damages-breakdown|damages[-_]?breakdown/,
    modes: ["legal"],
  },
  {
    id: "legal-case-account",
    label: "מספר תיק / לקוח / דרישה",
    kind: "tip",
    hint: "העתיקו את המספר בדיוק כפי שמופיע בראש כתב התביעה או מכתב ההתראה.",
    example: "למשל: ת״ק 12345-01-26 או מספר לקוח 987654321.",
    match: /def-case-num|def-account-num/,
    modes: ["legal"],
  },
  {
    id: "legal-sender-collector",
    label: "שם עורך הדין או הגוף הדורש",
    kind: "tip",
    hint: "כתבו את שם המשרד, עורך הדין או החברה ששלחו את המכתב — כפי שמופיע בכותרת המכתב.",
    example: "למשל: משרד עו״ד כהן ושות׳ / חברת תקשורת בע״מ.",
    match: /def-lawyer-name|def-collector-name/,
    modes: ["legal"],
  },
  {
    id: "legal-defense-narrative",
    label: "גרסת ההגנה / תוכן המכתב",
    kind: "tip",
    hint: "פרטו עובדתית למה אינכם חייבים את הסכום, מה כבר שולם או סוכם, ואילו הוכחות יש לכם ביד.",
    example: "למשל: השירות בוטל בכתב ב-14.03.2026 ויש אישור מייל, ולמרות זאת המשיכו לחייב.",
    match: /def-threat-text|def-narrative/,
    modes: ["legal"],
  },
  // ── Expanded Driver Shield tips (25.12.2026) ───────────────────────────────
  {
    id: "driver-ticket-type",
    label: "סוג העבירה בדוח",
    kind: "tip",
    hint: "בחרו או כתבו את סעיף העבירה בדיוק כפי שרשום בדוח — זה קובע אילו טענות ביטול חזקות במיוחד.",
    example: "למשל: מהירות / טלפון נייד / חניה בכחול-לבן / אי-ציות לתמרור.",
    match: /tickettypehint|tickettypeother/,
    modes: ["legal"],
  },
  {
    id: "driver-points",
    label: "נקודות בדוח",
    kind: "tip",
    hint: "בחרו את מספר הנקודות המופיע בדוח — בדוחות עם 6–10 נקודות חשוב במיוחד לבדוק כשלים טכניים וראייתיים.",
    example: "למשל: 0 נקודות (קנס בלבד) או 8 נקודות.",
    match: /demeritpointshint/,
    modes: ["legal"],
  },
  {
    id: "driver-authority",
    label: "הרשות שהנפיקה את הדוח",
    kind: "tip",
    hint: "הקלידו את שם העירייה או המועצה שהנפיקה את הדוח כדי שנכין מכתב ממוען בדיוק לגורם הנכון.",
    example: "למשל: תל אביב-יפו / חיפה / ראשון לציון.",
    match: /authorityhint/,
    modes: ["legal"],
  },
  // ── Expanded Right Timing tips (25.12.2026) ────────────────────────────────
  {
    id: "right-timing-dilemma",
    label: "ההחלטה והמטרה בצומת הדרכים",
    kind: "tip",
    hint: "תארו בקצרה בין אילו אפשרויות אתם מתלבטים, מה הדדליין שלכם, ומה התוצאה שהכי חשוב לכם להשיג.",
    example: "למשל: שוקל לעבור מתפקיד סוכן שטח למנהל אזור בחברה מתחרה תוך חודש ומתלבט על עיתוי החתימה.",
    match: /dilemmacontext/,
  },
  {
    id: "right-timing-birth",
    label: "תאריך, שעה ועיר לידה",
    kind: "tip",
    hint: "תאריך ועיר לידה מדויקים נדרשים לחישוב מפת הלידה והלוח העברי. אם שעת הלידה לא ידועה — אפשר להשאיר ריק.",
    example: "למשל: 14 במאי 1986, תל אביב, שעה 08:30 (אם ידועה).",
    match: /gregoriandob|birthday|birthmonth|birthtime|birthcity/,
  },
  {
    id: "account-password",
    label: "סיסמה לאזור האישי",
    kind: "tip",
    hint: "בחרו סיסמה קצרה שתיזכרו — איתה תוכלו להיכנס בכל רגע לאזור האישי ולצפות במסמכים שהופקו.",
    example: "לפחות 6 תווים (אותיות או ספרות).",
    match: /cag-password|^password$/,
  },
];

export interface ResolvedFieldTip {
  kind: FieldTipKind;
  hint: string;
  example: string;
}

export function isCompanyPlaintiffContext(el: Element): boolean {
  const form = el.closest("form, [data-svc-flow], .svc-flow, [data-wizard]");
  if (!form) return false;
  const idKey = `${el.id || ""} ${(el as HTMLInputElement).name || ""}`.toLowerCase();
  if (!/sc-p-name|plaintiff|claimant/.test(idKey)) return false;
  const radios = form.querySelectorAll('input[type="radio"]:checked');
  for (const r of Array.from(radios)) {
    const ri = r as HTMLInputElement;
    if (/company|business|corp|חברה|עסק/.test(`${ri.name} ${ri.value}`.toLowerCase())) return true;
  }
  const selects = form.querySelectorAll("select");
  for (const s of Array.from(selects)) {
    const sel = s as HTMLSelectElement;
    if (/plaintiff|claimant|entity|party/.test(`${sel.id} ${sel.name}`.toLowerCase()) && /company|business|corp|חברה|עסק/.test(sel.value.toLowerCase())) {
      return true;
    }
  }
  return false;
}

export function lookupFieldTip(
  el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  mode: "cv" | "legal",
): ResolvedFieldTip | null {
  const id = (el.id || "").toLowerCase();
  const name = (el.name || "").toLowerCase();
  const type = (el.getAttribute("type") || "").toLowerCase();
  const key = `${id} ${name}`.trim();

  if (el instanceof HTMLInputElement && (type === "email" || /e-?mail/.test(key))) {
    const t = FIELD_TIPS.find((x) => x.id === "email")!;
    return { kind: t.kind, hint: t.hint, example: t.example };
  }
  if (el instanceof HTMLInputElement && (type === "tel" || /phone|mobile/.test(key))) {
    const t = FIELD_TIPS.find((x) => x.id === "phone")!;
    return { kind: t.kind, hint: t.hint, example: t.example };
  }

  if (isCompanyPlaintiffContext(el as unknown as Element)) {
    return {
      kind: "tip",
      hint: "שם החברה המלא כפי שרשום ברשם החברות (כולל בע״מ), לא שם פרטי.",
      example: "למשל: דלתא שיווק בע״מ.",
    };
  }

  const isNumeric = type === "number" || el.getAttribute("inputmode") === "numeric" || el.getAttribute("inputmode") === "decimal";

  for (const entry of FIELD_TIPS) {
    if (entry.modes && !entry.modes.includes(mode)) continue;
    if (entry.nonNumericOnly && isNumeric) continue;
    // id and name are also tested alone: anchored patterns like ^name$ never matched the combined "name name" key (QA 20.12.2026).
    if (entry.match.test(key) || (id && entry.match.test(id)) || (name && entry.match.test(name))) {
      return { kind: entry.kind, hint: entry.hint, example: entry.example };
    }
  }

  if (mode === "legal" && type === "date") {
    const t = FIELD_TIPS.find((x) => x.id === "incident-date")!;
    return { kind: t.kind, hint: t.hint, example: t.example };
  }

  return null;
}
