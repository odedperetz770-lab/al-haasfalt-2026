/**
 * Electional-astrology rules for the timing report. Every recommendation in a
 * report names the rule id that produced it; docs/timing/rules.md explains
 * each rule in plain Hebrew. To change the behaviour, change a rule here.
 *
 * This is a tradition-based perspective, not a forecast and not professional
 * advice. Legal and statutory deadlines always win; this module is never used
 * inside the legal-document services or Driver Shield (enforced by a test).
 */
import {
  ELEMENT_HE, ELEMENT_OF_SIGN, PLANET_HE, longitude, moonPhaseAngle, moonPhases, retrogradePeriods, signOf, voidOfCourse,
  type Element, type RetrogradePeriod, type VoidOfCourse,
} from "./timing-ephemeris";

/**
 * Where the slow sky events come from. Live = computed now (≈0.3s for two
 * months); the site uses a table computed ahead of time (timing-sky-table.ts)
 * with the very same functions, so a report costs the Worker almost no CPU.
 */
export interface Sky {
  retrogradePeriods(body: "Mercury" | "Venus" | "Mars", from: Date, to: Date): RetrogradePeriod[];
  voidOfCourse(from: Date, to: Date): Array<Pick<VoidOfCourse, "start" | "end">>;
  newMoons(from: Date, to: Date): Date[];
  /** Moon phase angle (0 new … 180 full) and sign index at an instant (the middle of a slot). */
  moonAt(at: Date): { phase: number; signIndex: number };
}

export const liveSky: Sky = {
  retrogradePeriods,
  voidOfCourse,
  newMoons: (from, to) => moonPhases(from, to).filter((m) => m.quarter === 0).map((m) => m.at),
  moonAt: (at) => ({ phase: moonPhaseAngle(at), signIndex: signOf(longitude("Moon", at)).index }),
};

export type DecisionType = "contract" | "business" | "job" | "launch" | "travel" | "purchase" | "other";

export const DECISION_HE: Record<DecisionType, string> = {
  contract: "חתימה על חוזה",
  business: "פתיחת עסק",
  job: "מעבר עבודה",
  launch: "השקה של מוצר או שירות",
  travel: "נסיעה",
  purchase: "רכישה גדולה",
  other: "החלטה אחרת",
};

export interface Rule {
  id: string;
  nameHe: string;
  /** Hard rules exclude a time slot completely; soft rules add or subtract points. */
  hard: boolean;
  appliesTo: DecisionType[] | "all";
}

const ALL: DecisionType[] = ["contract", "business", "job", "launch", "travel", "purchase", "other"];

export const RULES: Record<string, Rule> = {
  "MERC-RX": { id: "MERC-RX", nameHe: "מרקורי בנסיגה", hard: true, appliesTo: ["contract", "launch", "purchase", "travel", "business"] },
  "MERC-SHADOW": { id: "MERC-SHADOW", nameHe: "מרקורי בתקופת הצל", hard: false, appliesTo: ["contract", "launch", "purchase", "travel", "business"] },
  "VENUS-RX": { id: "VENUS-RX", nameHe: "ונוס בנסיגה", hard: false, appliesTo: ["contract", "business", "purchase"] },
  "MARS-RX": { id: "MARS-RX", nameHe: "מאדים בנסיגה", hard: false, appliesTo: ["business", "launch", "job"] },
  "MOON-VOC": { id: "MOON-VOC", nameHe: "ירח ריק ממהלך", hard: true, appliesTo: "all" },
  "MOON-WAXING": { id: "MOON-WAXING", nameHe: "ירח מתמלא", hard: false, appliesTo: ["business", "launch", "contract", "purchase", "job"] },
  "MOON-DARK": { id: "MOON-DARK", nameHe: "סביב המולד", hard: false, appliesTo: ["business", "launch", "contract"] },
  "MOON-ELEMENT": { id: "MOON-ELEMENT", nameHe: "הירח ביסוד מתאים", hard: false, appliesTo: "all" },
  "NATAL-SUN-ELEMENT": { id: "NATAL-SUN-ELEMENT", nameHe: "התאמה ליסוד המזל שלך", hard: false, appliesTo: "all" },
  "USER-EXCLUDED": { id: "USER-EXCLUDED", nameHe: "יום שסימנת שאי אפשר", hard: true, appliesTo: "all" },
  "SHABBAT": { id: "SHABBAT", nameHe: "שבת וערב שבת", hard: true, appliesTo: "all" },
};

/** Which Moon elements suit each decision (documented in rules.md). */
export const PREFERRED_MOON_ELEMENTS: Record<DecisionType, Element[]> = {
  contract: ["earth", "air"],
  business: ["earth", "fire"],
  job: ["fire", "air"],
  launch: ["fire", "air"],
  travel: ["air", "fire"],
  purchase: ["earth", "water"],
  other: ["earth", "fire", "air", "water"],
};

/** Elements that work together: same element, or fire–air / earth–water. */
const COMPATIBLE: Record<Element, Element[]> = { fire: ["fire", "air"], air: ["air", "fire"], earth: ["earth", "water"], water: ["water", "earth"] };

const applies = (r: Rule, d: DecisionType) => r.appliesTo === "all" || r.appliesTo.includes(d);

export interface TimingRequest {
  decision: DecisionType;
  question: string;
  from: Date;
  to: Date;
  /** 0 = Sunday … 6 = Saturday (Israel time). */
  excludedWeekdays?: number[];
  /** Specific dates "YYYY-MM-DD" that are impossible. */
  excludedDates?: string[];
  /** Sun longitude at birth, when the customer gave a birth date. */
  natalSunLongitude?: number;
}

export interface Reason { rule: string; text: string; points: number }
export interface TimingWindow { start: Date; end: Date; score: number; reasons: Reason[] }
export interface AvoidPeriod { start: Date; end: Date; rule: string; text: string }

export interface TimingReport {
  question: string;
  /** Short "void of course" stretches are many and short: listed as one summary line, already left out of the windows. */
  vocSummary: string;
  decisionHe: string;
  personal: boolean;
  windows: TimingWindow[];
  avoid: AvoidPeriod[];
  glossary: Array<[string, string]>;
  disclaimer: string;
}

export const DISCLAIMER =
  "הדוח מבוסס על עקרונות אסטרולוגיים מסורתיים ונועד כנקודת מבט נוספת. אין לראות בו תחליף לשיקול דעת, ייעוץ מקצועי או בדיקה עניינית.";

export const GLOSSARY: Array<[string, string]> = [
  ["נסיגה", "תקופה שבה כוכב לכת נראה מכדור הארץ כאילו הוא נע אחורה בשמיים. במסורת: זמן לבדוק ולתקן, פחות להתחיל דברים חדשים."],
  ["תקופת הצל", "השבועות שלפני הנסיגה ואחריה, שבהם הכוכב עובר באותן מעלות. במסורת: השפעה חלשה יותר של הנסיגה."],
  ["ירח ריק ממהלך", "השעות שבין ההיבט האחרון של הירח לכוכב לכת לבין כניסתו למזל הבא. במסורת: מה שמתחילים אז לא מתקדם כמתוכנן."],
  ["ירח מתמלא", "מהמולד ועד הירח המלא. במסורת: זמן טוב להתחלות ולצמיחה."],
  ["יסוד", "כל מזל שייך לאחד מארבעה יסודות: אש, אדמה, אוויר, מים."],
];

const SIGN_NAMES = ["טלה", "שור", "תאומים", "סרטן", "אריה", "בתולה", "מאזניים", "עקרב", "קשת", "גדי", "דלי", "דגים"];

export const SLOT = 2 * 3600_000;
export const SLOT_HOURS = [8, 10, 12, 14, 16, 18]; // Israel time, start of each 2-hour slot

let israelFmt: Intl.DateTimeFormat | null = null;
function israelParts(d: Date): { ymd: string; weekday: number; hour: number } {
  israelFmt ??= new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23", weekday: "short" });
  const p = israelFmt.formatToParts(d);
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return { ymd: `${g("year")}-${g("month")}-${g("day")}`, weekday: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(g("weekday")), hour: Number(g("hour")) };
}

/** Israel wall-clock hour on a given Israel date → UTC instant. */
export function israelSlot(ymd: string, hour: number): Date {
  const guess = new Date(`${ymd}T${String(hour).padStart(2, "0")}:00:00Z`);
  const shown = israelParts(guess).hour;
  return new Date(guess.getTime() - ((shown - hour + 24) % 24) * 3600_000);
}

const overlaps = (a0: number, a1: number, b0: number, b1: number) => a0 < b1 && b0 < a1;

export function buildTimingReport(req: TimingRequest, sky: Sky = liveSky): TimingReport {
  const d = req.decision;
  const from = req.from, to = req.to;
  const retro: Array<[string, RetrogradePeriod]> = [
    ...sky.retrogradePeriods("Mercury", from, to).map((p) => ["Mercury", p] as [string, RetrogradePeriod]),
    ...sky.retrogradePeriods("Venus", from, to).map((p) => ["Venus", p] as [string, RetrogradePeriod]),
    ...sky.retrogradePeriods("Mars", from, to).map((p) => ["Mars", p] as [string, RetrogradePeriod]),
  ];
  const voc = sky.voidOfCourse(from, to);
  const newMoons = sky.newMoons(new Date(from.getTime() - 2 * 86400_000), to).map((at) => ({ at }));
  const natalElement = req.natalSunLongitude !== undefined ? ELEMENT_OF_SIGN[signOf(req.natalSunLongitude).index] : null;
  const excludedDays = new Set(req.excludedDates ?? []);
  const excludedWeekdays = new Set(req.excludedWeekdays ?? []);

  // Score every 2-hour daytime slot in the range.
  const slots: TimingWindow[] = [];
  for (let day = new Date(from); day <= to; day = new Date(day.getTime() + 86400_000)) {
    const { ymd, weekday } = israelParts(day);
    for (const h of SLOT_HOURS) {
      const start = israelSlot(ymd, h);
      const end = new Date(start.getTime() + SLOT);
      if (start < from || end > new Date(to.getTime() + 86400_000)) continue;
      const mid = new Date(start.getTime() + SLOT / 2);
      const reasons: Reason[] = [];
      let blocked = false;
      const add = (rule: string, text: string, points: number) => {
        if (!applies(RULES[rule], d)) return;
        if (RULES[rule].hard && points < 0) blocked = true;
        reasons.push({ rule, text, points });
      };
      if (excludedWeekdays.has(weekday) || excludedDays.has(ymd)) add("USER-EXCLUDED", "סימנת שהיום הזה לא מתאים לך.", -100);
      // Not a sky rule: no recommendations on Shabbat, nor on Friday from 14:00 (candle lighting is as early as ~16:00 in winter).
      if (weekday === 6 || (weekday === 5 && h >= 14)) add("SHABBAT", "שבת או ערב שבת.", -100);
      for (const [body, p] of retro) {
        const s = p.stationRetrograde.getTime(), e = p.stationDirect.getTime();
        if (mid.getTime() >= s && mid.getTime() <= e) {
          const rule = body === "Mercury" ? "MERC-RX" : body === "Venus" ? "VENUS-RX" : "MARS-RX";
          add(rule, `${PLANET_HE[body]} בנסיגה.`, body === "Mercury" ? -100 : -3);
        } else if (body === "Mercury") {
          const ps = p.preShadowStart?.getTime() ?? s, pe = p.postShadowEnd?.getTime() ?? e;
          if (mid.getTime() >= ps && mid.getTime() <= pe) add("MERC-SHADOW", "מרקורי בתקופת הצל, לפני או אחרי נסיגה.", -1);
        }
      }
      const v = voc.find((x) => overlaps(start.getTime(), end.getTime(), x.start.getTime(), x.end.getTime()));
      if (v) add("MOON-VOC", "הירח ריק ממהלך בשעות האלה.", -100);
      const moon = sky.moonAt(mid);
      const phase = moon.phase;
      if (phase > 10 && phase < 170) add("MOON-WAXING", `הירח מתמלא, ומואר בכ-${Math.round((1 - Math.cos((phase * Math.PI) / 180)) * 50)}%.`, 2);
      if (newMoons.some((m) => Math.abs(m.at.getTime() - mid.getTime()) < 18 * 3600_000)) add("MOON-DARK", "סמוך למולד, כשהירח עוד לא נראה.", -2);
      const moonEl = ELEMENT_OF_SIGN[moon.signIndex];
      if (PREFERRED_MOON_ELEMENTS[d].includes(moonEl)) add("MOON-ELEMENT", `הירח במזל ${SIGN_NAMES[moon.signIndex]}, מיסוד ה${ELEMENT_HE[moonEl]}, שמתאים ל${DECISION_HE[d]}.`, 1);
      if (natalElement && COMPATIBLE[natalElement].includes(moonEl)) add("NATAL-SUN-ELEMENT", `הירח ביסוד שמשתלב עם המזל שלך (${ELEMENT_HE[natalElement]}).`, 1);
      if (blocked) continue;
      slots.push({ start, end, score: reasons.reduce((s, r) => s + r.points, 0), reasons });
    }
  }

  // Merge adjacent slots with the same score into windows; best three on different days.
  const merged: TimingWindow[] = [];
  for (const s of slots) {
    const last = merged[merged.length - 1];
    if (last && last.end.getTime() === s.start.getTime() && last.score === s.score) last.end = s.end;
    else merged.push({ ...s, reasons: [...s.reasons] });
  }
  const windows: TimingWindow[] = [];
  const usedDays = new Set<string>();
  for (const w of [...merged].sort((a, b) => b.score - a.score || (b.end.getTime() - b.start.getTime()) - (a.end.getTime() - a.start.getTime()) || a.start.getTime() - b.start.getTime())) {
    const day = israelParts(w.start).ymd;
    if (usedDays.has(day) || w.score <= 0) continue;
    usedDays.add(day);
    windows.push(w);
    if (windows.length === 3) break;
  }
  windows.sort((a, b) => a.start.getTime() - b.start.getTime());

  const avoid: AvoidPeriod[] = [];
  for (const [body, p] of retro) {
    const rule = body === "Mercury" ? "MERC-RX" : body === "Venus" ? "VENUS-RX" : "MARS-RX";
    if (!applies(RULES[rule], d)) continue;
    avoid.push({ start: p.stationRetrograde, end: p.stationDirect, rule, text: `${PLANET_HE[body]} בנסיגה (מ-${p.fromDegree} עד ${p.toDegree}).` });
  }
  for (const [body, p] of retro) {
    if (body !== "Mercury" || !applies(RULES["MERC-SHADOW"], d)) continue;
    if (p.preShadowStart) avoid.push({ start: p.preShadowStart, end: p.stationRetrograde, rule: "MERC-SHADOW", text: "תקופת הצל שלפני נסיגת מרקורי (פחות חמור, עדיף לא לסגור דברים חשובים)." });
    if (p.postShadowEnd) avoid.push({ start: p.stationDirect, end: p.postShadowEnd, rule: "MERC-SHADOW", text: "תקופת הצל שאחרי נסיגת מרקורי (פחות חמור)." });
  }
  avoid.sort((a, b) => a.start.getTime() - b.start.getTime());

  const vocSummary = `בטווח שבחרת יש ${voc.length} פרקי זמן קצרים (שעות עד יום) שבהם הירח ריק ממהלך. הם כבר הוצאו מהחלונות המומלצים.`;
  return { question: req.question, vocSummary, decisionHe: DECISION_HE[d], personal: natalElement !== null, windows, avoid, glossary: GLOSSARY, disclaimer: DISCLAIMER };
}
