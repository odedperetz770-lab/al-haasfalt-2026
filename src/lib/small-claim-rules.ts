import { verifiedFactValue } from "./legal-facts.ts";

/**
 * Small-claims rules the free "can I file / when is my defense due" check uses. One place, so a change
 * in the law is a one-line edit. Ceiling, fee, yearly limit and defense days come from src/content/legal-facts.json
 * (verified entries only); an unverified entry gives no number.
 * Primary sources: ceiling 39,900 ₪ from 1.1.2026 - Director of Courts notice of 22.12.2025 under s. 2(ג)
 * of the Courts Order (change of the small-claims amount), 2008. Fee - Small Claims Regulations (Procedure),
 * 1976, reg. 6(א): 1% of the claim, at least 50 ₪, rounded up to a multiple of 5 ₪.

 * The page tells people to confirm on the Judiciary site before filing.
 */
const ceilingFact = verifiedFactValue<number>("small-claims-ceiling-2026");
const feeFact = verifiedFactValue<{ percent: number; min: number; roundTo: number }>("small-claims-fee-formula");
const form1Fact = verifiedFactValue<{ maxClaimsPerYearPerCourt?: number }>("small-claims-form1-declaration");
const defenseFact = verifiedFactValue<{ days: number }>("small-claims-defense-days");

/**
 * No literal fallbacks: a value whose fact is not verified is 0 here and the matching *Verified flag is false.
 * Callers show "בבדיקה" (see smallClaimsCeilingText in small-claims-ceiling.ts) instead of a number.
 */
export const SMALL_CLAIM_RULES = {
  ceilingIls: ceilingFact ?? 0,
  ceilingVerified: ceilingFact != null,
  feePercent: feeFact?.percent ?? 0,
  feeMinIls: feeFact?.min ?? 0,
  feeRoundTo: feeFact?.roundTo ?? 1,
  feeVerified: feeFact != null,
  maxPerYear: form1Fact?.maxClaimsPerYearPerCourt ?? 0,
  maxPerYearVerified: form1Fact?.maxClaimsPerYearPerCourt != null,
  defenseDays: defenseFact?.days ?? 0,
  defenseDaysVerified: defenseFact != null,
  asOf: "2026-01-01",
  lastChecked: "2026-12-01",
  officialUrl: "https://www.gov.il/he/service/filing_a_small_claim",
};

export type ClaimPlaintiff = "person" | "company";
export type ClaimEvidence = "written" | "partial" | "verbal";

export interface ClaimInput {
  amountIls: number;
  plaintiff: ClaimPlaintiff;
  claimsThisYear: number;
  moneyOnly: boolean;
  /** Optional: the evidence-strength check on the page covers this. */
  evidence?: ClaimEvidence;
}

export interface ClaimNote {
  tone: "ok" | "warn" | "stop";
  text: string;
}

/** Court fee: percentage of the amount (capped at the ceiling), rounded up to a multiple of feeRoundTo, with a minimum. */
export function smallClaimFee(amountIls: number): number {
  if (!Number.isFinite(amountIls) || amountIls <= 0 || !feeFact) return 0;
  const capped = ceilingFact != null ? Math.min(amountIls, ceilingFact) : amountIls;
  const R = SMALL_CLAIM_RULES;
  // Reg. 6(א)(3): rounded up to a multiple of feeRoundTo; the epsilon absorbs float noise.
  const raw = (capped * R.feePercent) / 100;
  return Math.max(R.feeMinIls, Math.ceil(raw / R.feeRoundTo - 1e-9) * R.feeRoundTo);
}

/** Plain-words assessment of a planned claim. Advice only: never a legal opinion. */
export function assessClaim(i: ClaimInput): { notes: ClaimNote[]; canProceed: boolean; fee: number } {
  const R = SMALL_CLAIM_RULES;
  const notes: ClaimNote[] = [];
  let canProceed = true;

  if (!i.moneyOnly) {
    canProceed = false;
    notes.push({ tone: "stop", text: "תביעה קטנה היא רק על כסף בסכום מסוים. בקשה שמישהו יעשה משהו (למסור, לתקן, להפסיק) לא מתאימה למסלול הזה." });
  }
  if (i.plaintiff === "company") {
    canProceed = false;
    notes.push({ tone: "stop", text: "בדרך כלל תאגיד לא יכול להגיש תביעה קטנה (אפשר לתבוע תאגיד, לא להיפך). אם אתם עצמאים בלי חברה, הגישו כיחידים. בדקו מול בית המשפט." });
  }
  if (!Number.isFinite(i.amountIls) || i.amountIls <= 0) {
    notes.push({ tone: "warn", text: "כתבו את סכום התביעה כדי לחשב אגרה." });
  } else if (!R.ceilingVerified) {
    notes.push({ tone: "warn", text: "תקרת הסכום לתביעה קטנה בבדיקה. בדקו באתר הרשות השופטת לפני ההגשה." });
  } else if (i.amountIls > R.ceilingIls) {
    notes.push({ tone: "warn", text: `הסכום גבוה מהתקרה (${R.ceilingIls.toLocaleString("he-IL")} ₪). אפשר לוותר על היתרה ולתבוע עד התקרה, או לפנות לבית משפט השלום, שם בדרך כלל צריך עורך דין.` });
  } else {
    notes.push({ tone: "ok", text: `הסכום בתוך התקרה (${R.ceilingIls.toLocaleString("he-IL")} ₪).` });
  }
  if (!R.maxPerYearVerified) {
    notes.push({ tone: "warn", text: "מגבלת מספר התביעות בשנה בבדיקה. בדקו באתר הרשות השופטת." });
  } else if (i.claimsThisYear >= R.maxPerYear) {
    canProceed = false;
    notes.push({ tone: "stop", text: `מוגבל ל-${R.maxPerYear} תביעות קטנות בשנה. אם כבר הגשתם ${R.maxPerYear} השנה, הבאה תצטרך לחכות לשנה הבאה.` });
  } else if (i.claimsThisYear === R.maxPerYear - 1) {
    notes.push({ tone: "warn", text: "זו התביעה האחרונה שמותר לכם להגיש השנה." });
  }
  if (i.evidence === undefined) {
    // evidence is judged in the next step of the page
  } else if (i.evidence === "verbal") {
    notes.push({ tone: "warn", text: "בלי ראיות בכתב קשה להוכיח. לפני שמגישים: חפשו הודעות, מיילים, קבלות, חשבוניות, או עדים." });
  } else if (i.evidence === "partial") {
    notes.push({ tone: "warn", text: "יש חלק בכתב. נסו להשלים לפני ההגשה: הודעות, מיילים, קבלות והוכחת תשלום." });
  } else {
    notes.push({ tone: "ok", text: "יש ראיות בכתב. זה הדבר החשוב ביותר בדיון." });
  }
  return { notes, canProceed, fee: smallClaimFee(i.amountIls) };
}

/** Last day for a statement of defense: defenseDays after the day the claim was received (local date, no time zones). */
export function defenseDeadline(receivedIso: string, todayIso: string): { deadlineIso: string; daysLeft: number } | null {
  if (!SMALL_CLAIM_RULES.defenseDaysVerified) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(receivedIso);
  const t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(todayIso);
  if (!m || !t) return null;
  const day = 86_400_000;
  const recv = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const today = Date.UTC(Number(t[1]), Number(t[2]) - 1, Number(t[3]));
  const due = recv + SMALL_CLAIM_RULES.defenseDays * day;
  return { deadlineIso: new Date(due).toISOString().slice(0, 10), daysLeft: Math.round((due - today) / day) };
}

/**
 * One unambiguous sentence about the fee, built from the verified fact only. The raw fact text puts
 * "50 ₪" (minimum) and "5 ₪" (rounding step) side by side, and an AI answer once reported the minimum as 5 ₪.
 * Returns null when the fact is not verified (callers then fall back to the generic fact text).
 */
export function smallClaimFeeFactLine(): string | null {
  if (!feeFact) return null;
  const R = SMALL_CLAIM_RULES;
  return `אגרת תביעה קטנה: ${R.feePercent}% משווי התביעה. אגרת המינימום היא ${R.feeMinIls} ₪ (לא פחות מ-${R.feeMinIls} ₪). אחרי החישוב הסכום מעוגל כלפי מעלה לכפולה של ${R.feeRoundTo} ₪. האגרה משולמת לבית המשפט, והיא נפרדת לגמרי מהמחיר של שירות הכנת המסמך באתר.`;
}

/**
 * Repairs a wrong fee minimum in AI text ("לא פחות מ-5 ₪" in a sentence about the fee, אגרה, becomes 50 ₪).
 * Only a number below the real minimum is touched, and only when the fee word (אגרה / אגרת, with an optional
 * prefix, never "מאגר") is earlier in the same sentence with no "כפולה / כפולות" in between.
 * Does nothing when the fee fact is not verified.
 */
export function fixFeeMinimum(text: string): string {
  if (!feeFact) return text;
  const re = /(לא פחות מ|מינימום של|מינימום|רצפה של|לפחות)([\s\-‑־–]*)(\d+)(\s*)(₪|ש"ח|שקלים)/g;
  const feeWord = /(?:^|[^א-ת])[הובלש]{0,2}אגר[הת](?![א-ת])/g;
  return text.replace(re, (m: string, lead: string, sep: string, num: string, sp: string, unit: string, offset: number) => {
    if (Number(num) >= SMALL_CLAIM_RULES.feeMinIls) return m;
    const before = text.slice(0, offset);
    const sentence = before.slice(Math.max(before.lastIndexOf("."), before.lastIndexOf("!"), before.lastIndexOf("?"), before.lastIndexOf(":"), before.lastIndexOf(";"), before.lastIndexOf("\n")) + 1);
    let end = -1;
    for (const w of sentence.matchAll(feeWord)) end = (w.index ?? 0) + w[0].length;
    if (end < 0) return m;
    if (/כפול(?:ה|ות)/.test(sentence.slice(end))) return m;
    return `${lead}${sep}${SMALL_CLAIM_RULES.feeMinIls}${sp}${unit}`;
  });
}
