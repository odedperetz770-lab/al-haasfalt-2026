/**
 * Help-tip texts ("?" next to a form field), in one place so the wording can be reviewed together.
 *
 * Rules for every entry:
 *  - plain functional explanation of WHAT to fill and an example. No marketing copy, no legal advice.
 *  - no amounts, deadlines or sections of law here (those live only in src/content/legal-facts.json).
 *  - he / ar / en are all required (guarded by help-tip.test.ts).
 *
 * `ids` are the DOM ids of the inputs that get the tip (the runtime in src/lib/help-tip-runtime.ts
 * finds them by id and adds the "?" next to their label). Inputs without a stable id carry
 * `data-help="<key>"` instead. Entries with no ids are rendered explicitly with <HelpTip />.
 */

export type HelpLang = "he" | "ar" | "en";

export interface FieldHelpEntry {
  /** DOM ids of the inputs that receive this tip automatically. */
  ids: string[];
  he: string;
  ar: string;
  en: string;
}

export const FIELD_HELP = {
  "annex-number": {
    ids: [],
    he: "זה שדה לכתיבת מספר בלבד, לא העלאת קובץ. כתוב את המספר שמופיע על המסמך שצירפת לתיק, למשל נספח 3. אם אין, השאר ריק.",
    ar: "هذا حقل لكتابة رقم فقط، وليس لرفع ملف. اكتب الرقم الظاهر على المستند الذي أرفقته بالملف، مثلاً ملحق 3. إذا لم يكن هناك رقم، اترك الحقل فارغاً.",
    en: "This field is for a number only, not a file upload. Write the number shown on the document you attached to the case, for example Annex 3. If there is none, leave it empty.",
  },
  "key-document": {
    ids: [],
    he: "כתבו את שם המסמך שהכי מוכיח את הטענה שלכם, ולידו את מספר הנספח אם יש. למשל: נספח 1, החשבונית.",
    ar: "اكتبوا اسم المستند الذي يثبت ادعاءكم أكثر من غيره، وبجانبه رقم الملحق إن وُجد. مثلاً: ملحق 1، الفاتورة.",
    en: "Write the name of the document that best supports your claim, and next to it its annex number if there is one. For example: Annex 1, the invoice.",
  },
  "case-number": {
    ids: ["def-case-num", "sd-case-number"],
    he: "מספר התיק מופיע בראש כתב התביעה או בהזמנה לדיון שקיבלתם, בצורה כמו ⁦12345-01-26⁩. העתיקו אותו כפי שהוא.",
    ar: "يظهر رقم الملف في أعلى صحيفة الدعوى أو في استدعاء الجلسة الذي تلقيتموه، بصيغة مثل ⁦12345-01-26⁩. انسخوه كما هو.",
    en: "The case number is at the top of the statement of claim or the hearing summons you received, in a form like 12345-01-26. Copy it exactly as it appears.",
  },
  "company-id": {
    ids: ["sc-d-id"],
    he: "אם הצד השני הוא חברה, כתבו את מספר החברה (ח.פ) שמופיע בחשבונית או בחוזה. אם זה אדם פרטי, כתבו את מספר הזהות שלו, אם ידוע.",
    ar: "إذا كان الطرف الآخر شركة، اكتبوا رقم الشركة (ح.ف) الظاهر في الفاتورة أو العقد. وإذا كان شخصاً، اكتبوا رقم هويته إن كان معروفاً.",
    en: "If the other side is a company, write its company number (H.P.) shown on the invoice or contract. If it is a private person, write their ID number if you know it.",
  },
  "employer-tax-id": {
    ids: ["emp_employerTaxId", "agent_employerTaxId", "employerRegNumber"],
    he: "ח.פ הוא מספר חברה, ע.מ הוא מספר עוסק מורשה. המספר מופיע בתלוש, בחוזה או בחשבונית. למעסיק פרטי, כתבו את מספר הזהות שלו.",
    ar: "ح.ف هو رقم الشركة، وع.م هو رقم المرخّص. يظهر الرقم في قسيمة الراتب أو العقد أو الفاتورة. لصاحب عمل فرد، اكتبوا رقم هويته.",
    en: "H.P. is a company number and A.M. is a licensed-dealer number. It appears on the payslip, contract or invoice. For a private employer, write their ID number.",
  },
  "damages-breakdown": {
    ids: ["sc-damages-breakdown"],
    he: "פרטו כל סכום שאתם דורשים בנפרד ולמה, למשל: מחיר המוצר, עלות תיקון, ימי עבודה שהפסדתם. הסכומים צריכים להסתכם לסכום התביעה.",
    ar: "فصّلوا كل مبلغ تطالبون به على حدة ولماذا، مثلاً: سعر المنتج، تكلفة الإصلاح، أيام العمل التي خسرتموها. يجب أن يساوي المجموع مبلغ الدعوى.",
    en: "List each amount you claim separately and why, for example: the product price, repair cost, workdays you lost. The amounts should add up to the claim amount.",
  },
  "account-ref": {
    ids: ["def-account-num"],
    he: "מספר הלקוח או מספר הדרישה מופיע בראש המכתב או החשבון של הגוף שדורש כסף. למשל: 4821057.",
    ar: "يظهر رقم الزبون أو رقم المطالبة في أعلى الرسالة أو الفاتورة من الجهة التي تطالب بالمال. مثلاً: 4821057.",
    en: "The customer number or demand number is at the top of the letter or bill from the body asking for money. For example: 4821057.",
  },
  "fine-number": {
    ids: ["doh_number", "docketNumber", "ticketNumberHint"],
    he: "המספר מודפס על הדוח או על הודעת התשלום שקיבלתם. העתיקו אותו כפי שהוא מופיע.",
    ar: "الرقم مطبوع على المخالفة أو على إشعار الدفع الذي تلقيتموه. انسخوه كما هو.",
    en: "The number is printed on the ticket or the payment notice you received. Copy it exactly as it appears.",
  },
  "issuing-authority": {
    ids: ["city_select"],
    he: "הרשות שהוציאה את הדוח, למשל עיריית חיפה. השם מופיע בראש הדוח או בהודעת התשלום.",
    ar: "الجهة التي أصدرت المخالفة، مثلاً بلدية حيفا. يظهر الاسم في أعلى المخالفة أو في إشعار الدفع.",
    en: "The authority that issued the ticket, for example Haifa Municipality. The name is at the top of the ticket or the payment notice.",
  },
  "appeal-ref": {
    ids: ["lookupInput", "tracker-query"],
    he: "מספר הסימוכין התקבל בסיום ההגשה והוא מתחיל ב-⁦APP⁩. כתבו אותו כפי שקיבלתם.",
    ar: "حصلتم على الرقم المرجعي عند انتهاء التقديم، وهو يبدأ بـ ⁦APP⁩. اكتبوه كما استلمتموه.",
    en: "You received the reference number when you finished submitting, and it starts with APP. Type it as you received it.",
  },
  "order-number": {
    ids: ["refund_order_number", "orderNo"],
    he: "מספר ההזמנה מופיע בקבלה או בהודעת האישור שקיבלתם אחרי התשלום, בצורה כמו ⁦AS-123456⁩.",
    ar: "يظهر رقم الطلب في الإيصال أو في رسالة التأكيد التي وصلتكم بعد الدفع، بصيغة مثل ⁦AS-123456⁩.",
    en: "The order number is on the receipt or the confirmation you received after paying, in a form like AS-123456.",
  },
  clawback: {
    ids: ["bs-clawback"],
    he: "קיזוז עמלות הוא מצב שבו המעסיק מחזיר לעצמו עמלה ששילם, למשל כשלקוח ביטל או לא שילם. בחרו אם החוזה מזכיר זאת.",
    ar: "خصم العمولات هو أن يستعيد صاحب العمل عمولة دفعها، مثلاً عندما يلغي الزبون أو لا يدفع. اختاروا ما إذا كان العقد يذكر ذلك.",
    en: "Commission clawback means the employer takes back a commission it paid, for example when a customer cancels or does not pay. Choose whether the contract mentions it.",
  },
  "non-compete": {
    ids: ["bs-non-compete"],
    he: "תניית אי-תחרות היא סעיף שאוסר עליכם לעבוד אצל מתחרה או לפתוח עסק דומה אחרי שהעבודה מסתיימת. בחרו אם יש סעיף כזה בחוזה.",
    ar: "بند عدم المنافسة هو بند يمنعكم من العمل لدى منافس أو فتح عمل مشابه بعد انتهاء العمل. اختاروا ما إذا كان هذا البند موجوداً في العقد.",
    en: "A non-compete clause stops you from working for a competitor or opening a similar business after the job ends. Choose whether the contract has one.",
  },
  solicitation: {
    ids: ["bs-solicitation"],
    he: "איסור פנייה ללקוחות הוא סעיף שאוסר עליכם לפנות ללקוחות של המעסיק אחרי שהעבודה הסתיימה. בחרו אם יש סעיף כזה.",
    ar: "منع التواصل مع الزبائن هو بند يمنعكم من الاتصال بزبائن صاحب العمل بعد انتهاء العمل. اختاروا ما إذا كان هذا البند موجوداً.",
    en: "A customer non-solicitation clause stops you from approaching the employer's customers after the job ends. Choose whether there is one.",
  },
  "non-compete-draft": {
    ids: ["cc-nonCompete"],
    he: "כתבו מה סוכם על עבודה אצל מתחרה או פנייה ללקוחות אחרי סיום העבודה. אם לא סוכם דבר, השאירו ריק.",
    ar: "اكتبوا ما تم الاتفاق عليه بشأن العمل لدى منافس أو التواصل مع الزبائن بعد انتهاء العمل. إذا لم يُتفق على شيء، اتركوا الحقل فارغاً.",
    en: "Write what was agreed about working for a competitor or contacting customers after the job ends. If nothing was agreed, leave it empty.",
  },
  "debt-obligo": {
    ids: ["cvp-debt"],
    he: "אובליגו הוא היקף החוב או האשראי הפתוח של לקוח מולכם. בחרו אם טיפלתם בגבייה או במעקב אחרי חובות כאלה.",
    ar: "الأوبليغو هو حجم الدين أو الائتمان المفتوح لزبون لديكم. اختاروا ما إذا كنتم قد تعاملتم مع تحصيل أو متابعة ديون كهذه.",
    en: "Obligo is the size of a customer's open debt or credit with you. Choose whether you handled collecting or tracking such debts.",
  },
  "job-ad-keywords": {
    ids: ["cv-job-ad"],
    he: "הדביקו את מודעת הדרושים של המשרה שאליה אתם מגישים. מילים חוזרות בה (למשל מכירות שטח, ⁦CRM⁩) עוזרות להתאים את קורות החיים לסינון האוטומטי של מגייסים (⁦ATS⁩).",
    ar: "الصقوا إعلان الوظيفة التي تقدمون إليها. الكلمات المتكررة فيه (مثلاً مبيعات ميدانية، ⁦CRM⁩) تساعد على ملاءمة السيرة الذاتية للفرز الآلي لدى المُشغّلين (⁦ATS⁩).",
    en: "Paste the job ad for the position you are applying to. Words that repeat in it (for example field sales, CRM) help match your CV to recruiters' automatic screening (ATS).",
  },
  territory: {
    ids: ["wiz-field-area", "in-territory"],
    he: "טריטוריה היא האזור שבו מכרתם או ביקרתם לקוחות, או רוצים לעבוד. בחרו את האזור המרכזי ביותר.",
    ar: "المنطقة الميدانية هي المنطقة التي بعتم أو زرتم فيها زبائن، أو تريدون العمل فيها. اختاروا المنطقة الأهم.",
    en: "Territory is the area where you sold or visited customers, or want to work. Choose the main one.",
  },
  pnr: {
    ids: ["bookingReference"],
    he: "קוד ההזמנה (⁦PNR⁩) הוא קוד של 6 אותיות וספרות באישור ההזמנה מחברת התעופה או מהסוכן, למשל ⁦ABC123⁩. אפשר להשאיר ריק.",
    ar: "رمز الحجز (⁦PNR⁩) هو رمز من 6 أحرف وأرقام في تأكيد الحجز من شركة الطيران أو الوكيل، مثلاً ⁦ABC123⁩. يمكن ترك الحقل فارغاً.",
    en: "The booking code (PNR) is a 6-character code of letters and digits in the booking confirmation from the airline or agent, for example ABC123. You can leave it empty.",
  },
  "car-benefit": {
    ids: ["car-value-tax"],
    he: "שווי שימוש הוא סכום שמוסיפים לשכר לצורך מס בגלל רכב שקיבלתם מהמעסיק. אפשר למצוא אותו בתלוש השכר.",
    ar: "قيمة الاستخدام هي مبلغ يُضاف إلى الراتب لأغراض الضريبة بسبب سيارة حصلتم عليها من صاحب العمل. يمكن إيجادها في قسيمة الراتب.",
    en: "Vehicle benefit value is an amount added to your pay for tax because of a car you got from the employer. You can find it on your payslip.",
  },
  "demerit-points": {
    ids: ["demeritPointsHint"],
    he: "נקודות הן ניקוד שנרשם על הדוח בגין עבירת תנועה, אם יש. בחרו את מה שמופיע בדוח, או השאירו ״לא ידוע״.",
    ar: "النقاط هي تسجيل نقاط على المخالفة بسبب مخالفة سير، إن وُجدت. اختاروا ما هو مكتوب في المخالفة، أو اتركوا «غير معروف».",
    en: "Points are penalty points recorded on a traffic ticket, if any. Choose what the ticket shows, or leave it as 'Unknown'.",
  },
  "wage-deduction": {
    ids: ["wd-deduct-reason"],
    he: "הסיבה שהמעסיק נתן לניכוי מהשכר, בלשון שלו, למשל ״נזק לציוד״. אם לא נמסרה סיבה, השאירו ריק.",
    ar: "السبب الذي ذكره صاحب العمل للخصم من الراتب، بكلماته، مثلاً «ضرر بالمعدات». إذا لم يُذكر سبب، اتركوا الحقل فارغاً.",
    en: "The reason the employer gave for the deduction from pay, in their words, for example 'equipment damage'. If no reason was given, leave it empty.",
  },
  "tenure-months": {
    ids: ["tenure-months"],
    he: "כמה חודשים שלמים עבדתם אצל המעסיק, מהיום הראשון ועד היום האחרון. למשל שנה וחצי הן 18.",
    ar: "كم شهراً كاملاً عملتم لدى صاحب العمل، من اليوم الأول حتى اليوم الأخير. مثلاً سنة ونصف تساوي 18.",
    en: "How many full months you worked for the employer, from the first day to the last day. For example, a year and a half is 18.",
  },
  "response-days": {
    ids: ["ld-days"],
    he: "כמה ימים אתם נותנים לצד השני להגיב למכתב לפני שתמשיכו. כתבו מספר ימים בלבד.",
    ar: "كم يوماً تمنحون الطرف الآخر للرد على الرسالة قبل أن تتابعوا. اكتبوا عدد الأيام فقط.",
    en: "How many days you give the other side to answer the letter before you go further. Write a number of days only.",
  },
  "claim-total": {
    ids: ["claim-amount"],
    he: "הסכום הכולל שאתם דורשים, בשקלים וכמספר בלבד. אם יש כמה רכיבים, חברו אותם לסכום אחד.",
    ar: "المبلغ الإجمالي الذي تطالبون به، بالشواكل وكرقم فقط. إذا كانت هناك عدة بنود، اجمعوها في مبلغ واحد.",
    en: "The total amount you are claiming, in shekels and as a number only. If there are several items, add them into one amount.",
  },
  "sales-vertical": {
    ids: ["primaryVertical", "in-industry"],
    he: "ענף המכירות שבו יש לכם הכי הרבה ניסיון, למשל מזון, בנייה או אלקטרוניקה.",
    ar: "قطاع المبيعات الذي لديكم فيه أكبر خبرة، مثلاً الأغذية أو البناء أو الإلكترونيات.",
    en: "The sales sector where you have the most experience, for example food, construction or electronics.",
  },
} as const satisfies Record<string, FieldHelpEntry>;

export type FieldHelpKey = keyof typeof FIELD_HELP;

export function isHelpKey(key: string): key is FieldHelpKey {
  return Object.prototype.hasOwnProperty.call(FIELD_HELP, key);
}

export function helpText(key: FieldHelpKey, lang: HelpLang): string {
  return (FIELD_HELP[key] as FieldHelpEntry)[lang];
}

/** Maps an input id to its help key (used by the runtime to find fields on the page). */
export const HELP_ID_TO_KEY: Record<string, FieldHelpKey> = Object.fromEntries(
  (Object.entries(FIELD_HELP) as [FieldHelpKey, FieldHelpEntry][]).flatMap(([key, e]) =>
    e.ids.map((id) => [id, key] as const),
  ),
);
