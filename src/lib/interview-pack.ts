export interface InterviewPackInput {
  fullName?: string;
  targetRole: string;
  companyName?: string;
  experienceSummary?: string;
  jobHighlights?: string;
}

export interface InterviewQuestionItem {
  q: string;
  whyAsked: string;
  answerAngle: string;
}

export interface WeakSpotItem {
  spot: string;
  confidentAnswer: string;
}

export interface InterviewPackOutput {
  roleLabel: string;
  companyLabel: string;
  questions: InterviewQuestionItem[];
  weakSpots: WeakSpotItem[];
  whatsappMessage: string;
  recruiterEmailSubject: string;
  recruiterEmailBody: string;
}

function clean(s: string | undefined, max = 300): string {
  return String(s || "").trim().replace(/\s+/g, " ").slice(0, max);
}

function escapeHtml(s: string): string {
  return String(s || "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]!);
}

export function buildInterviewPack(raw: InterviewPackInput): InterviewPackOutput {
  const fullName = clean(raw.fullName, 80) || "[השם שלך]";
  const roleLabel = clean(raw.targetRole, 120) || "סוכן מכירות שטח / מנהל תיקי לקוחות";
  const companyLabel = clean(raw.companyName, 100);
  const exp = clean(raw.experienceSummary, 500);
  const job = clean(raw.jobHighlights, 500);

  const isManager = /מנהל|ראש צוות|סמנכ|בכיר|אזור/.test(roleLabel);
  const isField = /שטח|סוכן|מכירות|לקוחות|b2b|הפצה|טריטוריה/i.test(`${roleLabel} ${exp} ${job}`);
  const companyPhrase = companyLabel ? ` ב-${companyLabel}` : "";

  const questions: InterviewQuestionItem[] = [
    {
      q: `ספר/י לי בקצרה על הניסיון שלך — ולמה דווקא תפקיד ${roleLabel}${companyPhrase}?`,
      whyAsked: "בודק חדות, מיקוד והאם קראת את דרישות התפקיד ולא סתם שלחת קו״ח ל-20 מקומות.",
      answerAngle: "תשובה של 90 שניות: 30 שנ׳ רקע רלוונטי, 30 שנ׳ תוצאה אחת מדידה מהעבודה האחרונה, 30 שנ׳ למה דווקא התפקיד והענף הזה.",
    },
    {
      q: isField
        ? "איך אתה מתכנן שבוע עבודה בטריטוריה חדשה שבה אתה עדיין לא מכיר את הלקוחות?"
        : "איך נראה השבוע הראשון והחודש הראשון שלך בכניסה לתפקיד חדש?",
      whyAsked: "מראיין מחפש משמעת עצמית ושיטת עבודה — לא אלתור.",
      answerAngle: isField
        ? "חלק את זה ל-3: מיפוי לקוחות קיימים ולקוחות רדומים, קביעת עוגנים גיאוגרפיים כדי לא לשרוף זמן על הכביש, ויעד יומי קבוע של ביקורים ופולואפ."
        : "תאר סדר פעולות ברור: מיפוי תהליכים וממשקים בשבוע 1, הבנת יעדים ומדדים בשבוע 2, ותוצאה ראשונה מדידה תוך 30 יום.",
    },
    {
      q: "תן דוגמה ללקוח או עסקה שחשבת שכבר איבדת — ואיך בכל זאת סגרת או שימרת?",
      whyAsked: "בודק חוסן מנטלי, הקשבה אמיתית והתמודדות עם התנגדויות בלי לחץ אגרסיבי.",
      answerAngle: "עבוד לפי מבנה קצר: מה הייתה ההתנגדות האמיתית (לרוב לא רק מחיר), איזו שאלה שאלת, ומה סגר את הפער.",
    },
    {
      q: "איך אתה מתמודד עם התנגדות קלאסית כמו 'יש לנו כבר ספק קבוע' או 'אתם יקרים מדי'?",
      whyAsked: "בודק אם אתה נכנס למגננת הנחות או יודע לבנות ערך ודלת כניסה.",
      answerAngle: "אל תתקוף את הספק הקיים. הצע 'מבחן קטן' על מוצר משלים או אספקה דחופה כדי להוכיח שירות ואמינות לפני שמדברים על החלפה מלאה.",
    },
    {
      q: isManager
        ? "איך אתה מנהל סוכן או עובד ותיק שלא עומד ביעדים כבר חודשיים רצוף?"
        : "מה קורה אצלך בחודש שבו אתה רחוק מהיעד באמצע החודש?",
      whyAsked: "בודק לקיחת אחריות, עבודה עם מספרים ולא תירוצים.",
      answerAngle: isManager
        ? "צא איתו לשטח/לשיחה אמיתית לפני שמחליפים אותו — בדוק אם הפער הוא בכמות פעילות, באיכות סגירה או בתמהיל לקוחות, וקבע יעד ביניים לשבועיים."
        : "תאר בדיקה יזומה של המשפך (כמה פגישות, כמה הצעות פתוחות), סגירת עסקאות 'על הגדר' ותגבור פולואפ במקום לחכות לשבוע האחרון.",
    },
    {
      q: "ספר על טעות מקצועית שעשית מול לקוח או מנהל — ומה שינית בעקבותיה?",
      whyAsked: "בודק יושרה, בגרות מקצועית ויכולת למידה.",
      answerAngle: "בחר טעות אמיתית אך לא הרסנית (למשל תיאום ציפיות לא מדויק על מועד אספקה), ספר איך לקחת אחריות מיד ומה הנוהל ששינית מאז.",
    },
    {
      q: "איך אתה עובד עם CRM, דוחות ופולואפ שוטף בין פגישות?",
      whyAsked: "ארגונים חוששים מאנשים טובים ש'הכול אצלם בראש' ושוכחים לחזור ללקוח.",
      answerAngle: "הראה הרגל קבוע: תיעוד של 2 דקות מיד אחרי פגישה/שיחה ותזכורת פולואפ לכל הצעת מחיר תוך 48 שעות.",
    },
    {
      q: "מה חשוב לך במנהל הישיר ובסביבת העבודה — ומה גרם לך לחפש שינוי עכשיו?",
      whyAsked: "בודק התאמה תרבותית והאם אתה 'בורח' מכעס או מתקדם ליעד ברור.",
      answerAngle: "שמור על ניסוח מכבד כלפי מקום העבודה הקודם, ודבר קדימה: צמיחה, מוצר איכותי, ויעדים ברורים.",
    },
    {
      q: "אילו שאלות יש לך אלינו על התפקיד והיעדים?",
      whyAsked: "מועמד חזק שואל שאלות של שותף עסקי — לא רק על רכב ותנאים.",
      answerAngle: "שאל 2 שאלות חדות: 'איך נראה מועמד מצטיין אצלכם אחרי 90 יום?' ו-'מה האתגר הכי גדול של הצוות/הטריטוריה ברבעון הקרוב?'.",
    },
  ];

  const weakSpots: WeakSpotItem[] = [
    {
      spot: exp && /\d/.test(exp)
        ? "אימות מספרים ותוצאות שכתבת בקורות החיים"
        : "חוסר במספרים או אחוזי עמידה ביעדים בקורות החיים",
      confidentAnswer: exp && /\d/.test(exp)
        ? "הכן מראש את ההקשר של כל מספר שמופיע בקו״ח (גודל טריטוריה, נקודת פתיחה, תקופת זמן) כדי שתענה בשלוף ובביטחון."
        : "הכן 2 דוגמאות אמיתיות עם סדרי גודל (מספר לקוחות פעילים, היקף הזמנה ממוצע, או כמות פגישות שבועית) כדי להמחיש את התרומה שלך בראיון.",
    },
    {
      spot: "מעבר בין ענפים או מוצרים שונים מהענף של המשרה",
      confidentAnswer: "הדגש את מה שעובר איתך מהיום הראשון: שיטת עבודה, פתיחת דלתות, ניהול מו״מ ושימור לקוחות — מוצר לומדים בשבועיים, אופי שטח לא.",
    },
    {
      spot: "פערי זמנים או שהייה קצרה יחסית באחד התפקידים הקודמים",
      confidentAnswer: "תן תשובה קצרה, עניינית ובלי התגוננות (משפט אחד על ההקשר העסקי + משפט על מה שלמדת ומה אתה מחפש לטווח ארוך).",
    },
  ];

  const whatsappMessage = [
    `היי [שם המגייס/ת], כאן ${fullName}.`,
    `שלחתי עכשיו קורות חיים למשרת ${roleLabel}${companyPhrase}.`,
    exp
      ? `בקצרה עליי: ${exp.slice(0, 140)}${exp.length > 140 ? "..." : ""}`
      : `אני מביא איתי ניסיון מעשי, משמעת עבודה גבוהה ומיקוד בתוצאות בשטח.`,
    `אשמח מאוד לשיחה קצרה של 3 דקות אם התפקיד עדיין רלוונטי. תודה!`,
  ].join("\n");

  const recruiterEmailSubject = `מועמדות למשרת ${roleLabel}${companyPhrase} — ${fullName}`;
  const recruiterEmailBody = [
    `שלום [שם המגייס/ת או מנהל/ת הגיוס],`,
    ``,
    `שמי ${fullName}, והגשתי כעת מועמדות למשרת ${roleLabel}${companyPhrase}.`,
    exp
      ? `לרקע קצר: ${exp.slice(0, 220)}${exp.length > 220 ? "..." : ""}`
      : `אני מגיע עם ניסיון מעשי מוכח, עבודה מסודרת מול יעדים ויכולת כניסה מהירה לתפקיד.`,
    ``,
    `מצורפים קורות החיים שלי המעודכנים למשרה. אשמח לשיחת היכרות קצרה בזמנכם הנוח.`,
    ``,
    `בברכה,`,
    `${fullName}`,
    `[טלפון נייד]`,
  ].join("\n");

  return {
    roleLabel,
    companyLabel,
    questions,
    weakSpots,
    whatsappMessage,
    recruiterEmailSubject,
    recruiterEmailBody,
  };
}

export function renderInterviewPackEmailHtml(args: {
  contactName: string;
  pack: InterviewPackOutput;
}): { subject: string; html: string } {
  const { pack } = args;
  const subject = `ערכת ההכנה לראיון והפנייה למגייס שלך מוכנה (${pack.roleLabel}) | על האספלט`;
  const qHtml = pack.questions
    .map(
      (item, idx) => `<div style="margin:0 0 14px;padding:12px 14px;background:#ffffff;border:1px solid #D7DDC8;border-radius:10px;">
        <p style="margin:0 0 6px;font-weight:800;color:#222120;font-size:15px;">${idx + 1}. ${escapeHtml(item.q)}</p>
        <p style="margin:0 0 4px;font-size:13px;color:#4B4F57;"><strong>מה המראיין בודק:</strong> ${escapeHtml(item.whyAsked)}</p>
        <p style="margin:0;font-size:13.5px;color:#2B331B;"><strong>כיוון לתשובה חזקה:</strong> ${escapeHtml(item.answerAngle)}</p>
      </div>`,
    )
    .join("");

  const wHtml = pack.weakSpots
    .map(
      (w, idx) => `<div style="margin:0 0 12px;padding:12px 14px;background:#FFFBF4;border:1px solid #E2C6C0;border-radius:10px;">
        <p style="margin:0 0 4px;font-weight:800;color:#7A271A;font-size:14px;">${idx + 1}. ${escapeHtml(w.spot)}</p>
        <p style="margin:0;font-size:13.5px;color:#222120;"><strong>איך עונים בביטחון:</strong> ${escapeHtml(w.confidentAnswer)}</p>
      </div>`,
    )
    .join("");

  const html = `<div dir="rtl" style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;color:#222120;background:#FAF6F0;padding:22px;border-radius:12px;line-height:1.65;">
    <h1 style="margin:0 0 8px;font-size:22px;color:#222120;">ערכת ההכנה לראיון שלך מוכנה</h1>
    <p style="margin:0 0 18px;font-size:14px;color:#3F3832;">שלום ${escapeHtml(args.contactName || "")}, הנה הערכה המלאה עבור <strong>${escapeHtml(pack.roleLabel)}</strong>${pack.companyLabel ? ` (${escapeHtml(pack.companyLabel)})` : ""} — מבוססת אך ורק על הנתונים שמסרת.</p>

    <h2 style="margin:20px 0 10px;font-size:17px;color:#3F4A28;border-bottom:2px solid #D7DDC8;padding-bottom:6px;">1. 9 שאלות ראיון ממוקדות + כיווני תשובה מהשטח</h2>
    ${qHtml}

    <h2 style="margin:22px 0 10px;font-size:17px;color:#3F4A28;border-bottom:2px solid #D7DDC8;padding-bottom:6px;">2. 3 נקודות תורפה אפשריות בקו״ח ואיך לענות עליהן</h2>
    ${wHtml}

    <h2 style="margin:22px 0 10px;font-size:17px;color:#3F4A28;border-bottom:2px solid #D7DDC8;padding-bottom:6px;">3. תבנית מוכנה לפנייה ישירה למגייס</h2>
    <div style="margin:0 0 14px;padding:14px;background:#EEF0E6;border:1px solid #C5CEB0;border-radius:10px;">
      <p style="margin:0 0 6px;font-weight:800;font-size:14px;color:#2B331B;">הודעת וואטסאפ קצרה (להעתקה והדבקה):</p>
      <pre style="margin:0;white-space:pre-wrap;font-family:inherit;font-size:13.5px;color:#222120;">${escapeHtml(pack.whatsappMessage)}</pre>
    </div>
    <div style="margin:0 0 18px;padding:14px;background:#ffffff;border:1px solid #D7DDC8;border-radius:10px;">
      <p style="margin:0 0 6px;font-weight:800;font-size:14px;color:#2B331B;">מייל קצר למגייס / מנהל גיוס:</p>
      <p style="margin:0 0 8px;font-size:13px;color:#4B4F57;"><strong>נושא:</strong> ${escapeHtml(pack.recruiterEmailSubject)}</p>
      <pre style="margin:0;white-space:pre-wrap;font-family:inherit;font-size:13.5px;color:#222120;">${escapeHtml(pack.recruiterEmailBody)}</pre>
    </div>

    <p style="margin:18px 0 0;font-size:13px;color:#4B4F57;">בהצלחה בראיון!<br/><strong>עודד פרץ · על האספלט</strong></p>
  </div>`;

  return { subject, html };
}
