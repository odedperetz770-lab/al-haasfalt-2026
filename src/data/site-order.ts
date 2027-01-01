/**
 * "אתר תדמית לעסק", stage 2 (28.12.2026): the questions, the recommendation and the project stages.
 * Shared by the questionnaire, the client's project page and the Worker, so the rules exist once.
 */
import { DEMOS, isDemoId, type DemoId } from "./business-website.ts";

/* ---------- where customers meet the business: decides what the site leads with ---------- */
export const REACH = [
  { id: "visit", title: "הלקוחות מגיעים אליי", example: "מספרה, קליניקה, חנות", lead: "כתובת, מפה, ניווט ושעות בראש האתר, ושם העיר בכותרת", ask: "באיזו כתובת?", hint: "רחוב, מספר ועיר" },
  { id: "area", title: "אני מגיע ללקוחות באזור", example: "חשמלאי, קייטרינג, מורה פרטי", lead: "רשימת היישובים וכפתור חיוג בולט, בלי מפה לכתובת שלך", ask: "לאילו יישובים?", hint: "למשל: חדרה, נתניה, כפר יונה" },
  { id: "national", title: "אני עובד בכל הארץ", example: "יועץ, יצרן, שירות מרחוק", lead: "ההתמחות בכותרת במקום שם עיר, והסבר איך עובדים מרחוק", ask: "איך השירות מגיע ללקוח?", hint: "למשל: בזום, במשלוח, בפגישה אצל הלקוח" },
  { id: "both", title: "גם וגם", example: "אולם תצוגה ששולח לכל הארץ", lead: "דף מקום אחד עם כתובת ומפה, ולצידו הסבר על השירות הארצי", ask: "באיזו כתובת, ולאן מגיעים?", hint: "הכתובת, ומה עושים מחוץ לאזור" },
] as const;
export type ReachId = (typeof REACH)[number]["id"];

export const GOALS = [
  { id: "call", title: "להתקשר" },
  { id: "message", title: "לשלוח הודעה" },
  { id: "come", title: "להגיע לעסק" },
  { id: "form", title: "להשאיר פרטים" },
] as const;

export const FEELS = [
  { id: "clinic", title: "נקי ורגוע" },
  { id: "fitness", title: "חזק ונועז" },
  { id: "catering", title: "חם וביתי" },
  { id: "advisor", title: "שקט ומכובד" },
  { id: "contractor", title: "מעשי וישיר" },
  { id: "renovation", title: "ישיר ומסודר" },
  { id: "flowers", title: "בהיר וצבעוני" },
  { id: "wood", title: "טבעי ושורשי" },
  { id: "barber", title: "נקי ומודרני" },
  { id: "stage", title: "דרמטי ומרשים" },
  { id: "tiles", title: "מדויק ויוקרתי" },
] as const satisfies readonly { id: DemoId; title: string }[];

export const PHOTOS = [
  { id: "yes", title: "יש לי תמונות טובות" },
  { id: "some", title: "יש חלק" },
  { id: "no", title: "אין לי, תבחרו תמונות מורשות" },
] as const;

/** Asked only when customers come to the business (Oded, 28.12.2026). The site says exactly what was ticked, nothing more. */
export const ACCESS = [
  { id: "entrance", title: "כניסה בלי מדרגות, או עם רמפה" },
  { id: "toilet", title: "שירותים נגישים" },
  { id: "parking", title: "חניית נכים ליד הכניסה" },
  { id: "lift", title: "מעלית, או שהכול בקומת הכניסה" },
  { id: "help", title: "אפשר להתקשר מראש ונצא לעזור" },
  { id: "none", title: "עדיין אין, או שאני לא בטוח" },
] as const;
export const comesToBusiness = (reach: string) => reach === "visit" || reach === "both";

export interface SiteAnswers {
  what: string;
  bizName: string;
  reach: ReachId;
  place: string;
  goal: string;
  special: string;
  /** The site they want, in their own words (Oded, 28.12.2026). */
  wish: string;
  /** Words he wants to be found by in Google. */
  search: string;
  /** Where the site form sends to; "" = the email of the order. */
  inbox: string;
  whatsapp: "yes" | "no" | "";
  access: string[];
  /** "" = not asked yet (orders from before 28.12.2026). */
  logo: "yes" | "no" | "";
  feel: string;
  /** Colours in his own words, with the ones he tapped first. Never asked as a must. */
  colors: string;
  /** Title of one of LETTERS; "" = choose for me. */
  letters: string;
  photos: string;
  reviews: boolean;
  domain: string;
  ownDomain: boolean;
  bizEmail: boolean;
}

const oneOf = <T extends { id: string }>(list: readonly T[], v: unknown, fallback: T["id"]): T["id"] => (list.some((x) => x.id === v) ? (v as T["id"]) : fallback);
const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, max) : "");

/** Everything that comes from the browser goes through here before it is stored. */
export function cleanAnswers(raw: Record<string, unknown> | null | undefined): SiteAnswers {
  const r = raw ?? {};
  return {
    what: text(r.what, 300),
    bizName: text(r.bizName, 60),
    reach: oneOf(REACH, r.reach, "visit"),
    place: text(r.place, 300),
    goal: oneOf(GOALS, r.goal, "call"),
    special: text(r.special, 1200),
    wish: text(r.wish, 2000),
    search: text(r.search, 400),
    inbox: typeof r.inbox === "string" && r.inbox.length <= 120 && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(r.inbox.trim()) ? r.inbox.trim() : "",
    whatsapp: r.whatsapp === "yes" || r.whatsapp === "no" ? r.whatsapp : "",
    access: Array.isArray(r.access) && comesToBusiness(String(r.reach)) ? ACCESS.map((a) => a.id as string).filter((id) => (r.access as unknown[]).includes(id)) : [],
    logo: r.logo === "yes" || r.logo === "no" ? r.logo : "",
    feel: r.feel === "" || r.feel == null ? "" : oneOf(FEELS, r.feel, "contractor"),
    colors: text(r.colors, 300),
    letters: LETTERS.find((l) => l.title === r.letters)?.title ?? "",
    photos: oneOf(PHOTOS, r.photos, "some"),
    reviews: r.reviews === true,
    domain: cleanDomain(r.domain) ?? "",
    ownDomain: r.ownDomain === true,
    bizEmail: r.bizEmail === true,
  };
}

/** Only .com, only a real label. Returns null for anything else. */
export function cleanDomain(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const d = v.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
  const label = d.endsWith(".com") ? d.slice(0, -4) : d;
  return /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/.test(label) && !label.includes("--") ? `${label}.com` : null;
}

/** Up to six .com ideas from the English name, the trade and the place. Availability is checked on the server. */
export function domainIdeas(name: string, extra: string[] = []): string[] {
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const base = slug(name);
  if (!base) return [];
  const joined = base.replace(/ /g, "");
  const dashed = base.replace(/ /g, "-");
  const more = extra.map(slug).filter(Boolean).map((e) => `${joined}-${e.replace(/ /g, "")}`);
  return [...new Set([joined, dashed, ...more, `${joined}-il`, `${joined}israel`])].map(cleanDomain).filter((d): d is string => !!d).slice(0, 6);
}

/* ---------- which style to recommend ---------- */
const TRADE_WORDS: Record<DemoId, string[]> = {
  tiles: ["קרמיק", "אריח", "שיש", "סניטר", "ריצוף", "חיפוי", "אולם תצוגה", "ברזים", "אמבטי", "אבן", "سيراميك", "رخام", "بلاط", "صحية"],
  renovation: ["שיפוצ", "קבלן", "איטום", "בנייה", "בניה", "גבס", "טייח", "ترميم", "مقاول", "بناء"],
  contractor: ["חשמל", "מיזוג", "מזגנ", "אינסטל", "מסגר", "גינ", "אלומיניום", "מנעול", "הובל", "ניקיון", "רכב", "מוסך", "צבע", "كهرب", "تكييف", "مكيف", "سباك", "تنظيف", "سيارات", "كراج"],
  clinic: ["קליניק", "פיזיו", "טיפול", "מטפל", "רופא", "שיניים", "קוסמט", "פסיכו", "דיאט", "תזונ", "מניקור", "יופי", "עיסוי", "רפלקס", "גן ילדים", "וטרינר", "عيادة", "علاج", "معالج", "طبيب", "أسنان", "تجميل", "فيزيو", "تدليك"],
  advisor: ["משכנת", "יועץ", "ייעוץ", "יעוץ", "עורך דין", "עורכת דין", "רואה חשבון", "ביטוח", "פיננס", "נדלן", "נדל", "תיווך", "אדריכל", "הנהלת חשבונות", "גיוס", "מצבות", "مستشار", "استشار", "محام", "محاسب", "تأمين", "عقار", "مهندس"],
  fitness: ["כושר", "אימון", "מאמן", "ספורט", "ריקוד", "לחימה", "יוגה", "פילאטיס", "די ג'יי", "מוזיק", "צילום", "אירוע", "رياض", "تدريب", "مدرب", "يوغا", "لياقة"],
  catering: ["קייטרינג", "מסעד", "אוכל", "אפי", "עוג", "קפה", "בית קפה", "מאפ", "שף", "יין", "צימר", "אירוח", "طعام", "مطعم", "حلويات", "قهوة", "مخبز", "ضيافة", "شيف"],
  flowers: ["פרח", "זר", "משתל", "עציצ", "מתנות", "בלונ", "עיצוב אירועים", "חתונ", "בגדי ילדים", "סטודיו ליצירה", "زهور", "ورد", "هدايا", "أعراس"],
  wood: ["נגר", "רהיט", "עץ", "מטבחים", "פרקט", "ריפוד", "עבודת יד", "קדר", "نجار", "أثاث", "خشب", "مطابخ"],
  barber: ["ספר ", "מספר", "ברבר", "תספור", "זקן", "קעקוע", "אופנה", "אופטיק", "حلاق", "صالون", "شعر", "أزياء"],
  stage: ["מרצה", "הרצא", "זמר", "שחקן", "שחקנית", "סופר ", "סופרת", "אומן", "אמנית", "מנחה", "סטנדאפ", "קוסם", "איש ציבור", "אנשי ציבור", "משפיע", "פודקאסט", "ידוענ", "מוזיקא", "דוגמנ", "محاضر", "فنان", "مغن", "كاتب", "شخصية", "ممثل", "مؤثر"],
};

/** The sample closest to what he typed, or null when nothing fits. */
export const tradeOf = (what: string): DemoId | null => DEMOS.find((d) => what.trim().length > 1 && TRADE_WORDS[d.id].some((w) => `${what} `.includes(w)))?.id ?? null;

export const COLORS = [
  { id: "white", title: "לבן", hex: "#ffffff" }, { id: "cream", title: "שמנת", hex: "#efe3cc" }, { id: "black", title: "שחור", hex: "#1b1a18" }, { id: "gray", title: "אפור", hex: "#8b8c88" }, { id: "brown", title: "חום", hex: "#6d4426" },
  { id: "green", title: "ירוק", hex: "#3d6b45" }, { id: "blue", title: "כחול", hex: "#2c5f94" }, { id: "red", title: "אדום", hex: "#b5272f" }, { id: "yellow", title: "צהוב", hex: "#e9b51f" }, { id: "pink", title: "ורוד", hex: "#e6a0ae" },
] as const;

/** Heading lettering, moved here from the bar of the sample sites (Oded, 29.12.2026). */
export const LETTERS = [
  { id: "clean", title: "נקי", sample: "השם שלך", weight: 700 }, { id: "bold", title: "נועז", sample: "השם שלך", weight: 700 }, { id: "classic", title: "קלאסי", sample: "השם שלך", weight: 700 }, { id: "warm", title: "חם", sample: "השם שלך", weight: 400 },
] as const;

export interface StyleAdvice {
  id: DemoId;
  why: string;
}

/** Two styles, best first. Rules only: it works with no AI, and the AI's guess is one more vote. */
export function recommendStyles(a: Pick<SiteAnswers, "what" | "special" | "feel" | "photos"> & { wish?: string }, aiGuess?: string | null): [StyleAdvice, StyleAdvice] {
  const said = `${a.what} ${a.special} ${a.wish ?? ""}`;
  const scored = DEMOS.map((d) => {
    const trade = TRADE_WORDS[d.id].some((w) => a.what.includes(w)) ? 3 : TRADE_WORDS[d.id].some((w) => said.includes(w)) ? 1 : 0;
    const feel = a.feel === d.id ? 4 : 0;
    const ai = aiGuess === d.id ? 2 : 0;
    return { d, trade, feel, ai, score: trade + feel + ai };
  }).sort((x, y) => y.score - x.score);
  const why = (s: (typeof scored)[number]) => {
    const feel = FEELS.find((f) => f.id === s.d.id)!.title;
    if (s.feel && s.trade) return `בחרת "${feel}", וזה גם מתאים לתחום שלך.`;
    if (s.feel) return `בחרת "${feel}".`;
    if (s.trade || s.ai) return `מתאים לתחום שלך: ${s.d.mood}.`;
    return `כיוון אחר לגמרי, להשוואה: ${s.d.mood}.`;
  };
  return [scored[0], scored[1]].map((s) => ({ id: s.d.id, why: why(s) })) as [StyleAdvice, StyleAdvice];
}

/* ---------- what makes the business different (Oded, 1.1.2027): facts, never the words everybody writes ---------- */
const CLICHES = ["שירות אישי", "יחס אישי", "שירות מקצועי", "שירות מעולה", "שירות אדיב", "מקצועיות", "מקצועי ואמין", "אמינות", "איכות ללא פשרות", "מחירים הוגנים", "מחירים נוחים", "מחיר הוגן", "ניסיון רב", "הכי טוב", "הטובים ביותר", "ללא פשרות", "שביעות רצון", "זמינות מלאה"];
/** The worn phrase to ask about, or "" when he already tells something of his own (a number or a longer story). */
export function clicheIn(v: string): string {
  const found = CLICHES.find((c) => v.includes(c));
  return found && !/\d/.test(v) && v.trim().length < 90 ? found : "";
}

/* ---------- the project's stages ---------- */
export const STAGES = {
  pay1: { step: 1, title: "ממתין לתשלום הראשון", client: "pay" },
  materials: { step: 2, title: "ממתינים לחומרים שלך", client: "materials" },
  sketch_work: { step: 3, title: "אנחנו מכינים את הסקיצה", client: "wait" },
  sketch_review: { step: 3, title: "הסקיצה מוכנה", client: "review" },
  sketch_fix: { step: 3, title: "אנחנו מתקנים לפי ההערות", client: "wait" },
  pay2: { step: 4, title: "הסקיצה אושרה", client: "pay" },
  full_work: { step: 5, title: "אנחנו בונים את האתר המלא", client: "wait" },
  full_review: { step: 5, title: "האתר המלא מוכן לבדיקה שלך", client: "review" },
  full_fix: { step: 5, title: "אנחנו מתקנים לפי ההערות", client: "wait" },
  pay3: { step: 6, title: "האתר אושר", client: "pay" },
  launch: { step: 6, title: "אנחנו מעלים את האתר לאוויר", client: "wait" },
  live: { step: 7, title: "האתר באוויר", client: "done" },
  stopped: { step: 0, title: "הפרויקט נעצר", client: "done" },
} as const;
export type Stage = keyof typeof STAGES;
export type StageEvent = "paid" | "materials_sent" | "show" | "notes" | "approve" | "live" | "stop";

const MOVES: Partial<Record<Stage, Partial<Record<StageEvent, Stage>>>> = {
  pay1: { paid: "materials", stop: "stopped" },
  materials: { materials_sent: "sketch_work", stop: "stopped" },
  sketch_work: { show: "sketch_review", stop: "stopped" },
  sketch_review: { notes: "sketch_fix", approve: "pay2", stop: "stopped" },
  sketch_fix: { show: "sketch_review", stop: "stopped" },
  pay2: { paid: "full_work", stop: "stopped" },
  full_work: { show: "full_review", stop: "stopped" },
  full_review: { notes: "full_fix", approve: "pay3", stop: "stopped" },
  full_fix: { show: "full_review", stop: "stopped" },
  pay3: { paid: "launch", stop: "stopped" },
  launch: { live: "live", stop: "stopped" },
};

/** The one place that says what may follow what. Null = not allowed from here. */
export const nextStage = (from: Stage, event: StageEvent): Stage | null => MOVES[from]?.[event] ?? null;

/**
 * Stopping (Oded, 28.12.2026): the client may stop after any stage and never owes the next payment.
 * A payment whose work has not begun goes back in full; one whose work has begun does not.
 * Work begins: payment 1 when the materials are sent, payment 2 when Oded marks the build as started,
 * payment 3 when the site goes live.
 */
export const refundablePulse = (stage: Stage, buildStarted: boolean): 0 | 1 | 2 | null =>
  stage === "materials" ? 0 : stage === "full_work" && !buildStarted ? 1 : stage === "launch" ? 2 : null;

/** What each payment buys. Shown beside the button and stored with the client's approval. */
export const PAYMENT_FOR = [
  { title: "הסקיצה", buys: "סקיצה מעוצבת של האתר שלך עד שבועיים מקבלת החומרים, וסבב תיקונים אחד." },
  { title: "האתר המלא", buys: "רישום הדומיין על שמך, בניית האתר המלא וסבב תיקונים אחד." },
  { title: "העלאה לאוויר", buys: "העלאת האתר המאושר לכתובת שלך, ודומיין ואחסון לשנתיים." },
] as const;

/** Which of the three payments a stage is waiting for. */
export const pulseOf = (stage: Stage): 0 | 1 | 2 | null => (stage === "pay1" ? 0 : stage === "pay2" ? 1 : stage === "pay3" ? 2 : null);

export const waitsForClient = (stage: Stage) => ["pay", "materials", "review"].includes(STAGES[stage].client);

/** Once a week, three at most (Oded, 1.1.2027): 7 and 14 days a reminder, 21 days the last one, and the project is on hold (the link still works). */
export function dueNudge(waitingSinceIso: string, sent: number, nowMs: number): "remind" | "hold" | null {
  const days = (nowMs - Date.parse(waitingSinceIso)) / 86_400_000;
  if (!Number.isFinite(days)) return null;
  if (sent === 0 && days >= 7) return "remind";
  if (sent === 1 && days >= 14) return "remind";
  if (sent === 2 && days >= 21) return "hold";
  return null;
}

/* ---------- files ---------- */
export const PART_BYTES = 8 * 1024 * 1024;
export const FILE_RULES = {
  image: { max: 25 * 1024 * 1024, count: 40, types: ["image/jpeg", "image/png", "image/webp", "image/heic"], label: "תמונות" },
  video: { max: 300 * 1024 * 1024, count: 1, types: ["video/mp4", "video/quicktime"], label: "סרטון" },
  doc: { max: 25 * 1024 * 1024, count: 5, types: ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"], label: "מסמכים" },
} as const;
export type FileKind = keyof typeof FILE_RULES;

export function fileKind(type: string): FileKind | null {
  return (Object.keys(FILE_RULES) as FileKind[]).find((k) => (FILE_RULES[k].types as readonly string[]).includes(type)) ?? null;
}

/** Hebrew reason, or null when the file is welcome. */
export function fileProblem(f: { type: string; size: number }, already: Record<FileKind, number>): string | null {
  const kind = fileKind(f.type);
  if (!kind) return "סוג הקובץ לא נתמך. אפשר תמונות, סרטון MP4 או MOV, ומסמכי PDF או Word.";
  const rule = FILE_RULES[kind];
  if (!(f.size > 0)) return "הקובץ ריק.";
  if (f.size > rule.max) return `הקובץ גדול מדי להעלאה ישירה, עד ${Math.round(rule.max / 1048576)}MB. מעלים אותו לגוגל דרייב או ל-WeTransfer, ומדביקים את הקישור בשדה "קובץ גדול".`;
  if (already[kind] >= rule.count) return kind === "video" ? "כבר הועלה סרטון. אפשר למחוק אותו ולהעלות אחר." : `הגעת למספר המרבי: ${rule.count} ${rule.label}.`;
  return null;
}

export const partCount = (size: number) => Math.max(1, Math.ceil(size / PART_BYTES));

/** What the client agrees to before the first payment. The version is stored with the order. */
export const CONSENT_VERSION = "2027-01-01";
export const isStyle = isDemoId;
