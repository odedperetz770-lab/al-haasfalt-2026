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
