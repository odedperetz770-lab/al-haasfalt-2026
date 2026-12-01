/**
 * Claim-strength check: four button questions -> how well documented the case
 * is and which route fits. Deliberately not a "chance of winning" percentage:
 * that would be a prediction the site cannot back. Rule-based, no AI cost.
 */

export type Evidence = "written" | "recording" | "witness" | "oral";
export type Contact = "refused" | "ignored" | "partial" | "none";
export type Timing = "under1y" | "1to3y" | "3to7y" | "over7y";
export type Subject = "consumer" | "deposit" | "services" | "salary" | "damage";

export interface StrengthInput {
  subject: Subject;
  evidence: Evidence[];
  contact: Contact;
  timing: Timing;
}

export interface StrengthResult {
  /** 0–100, how well documented and ready the case is. */
  score: number;
  level: "strong" | "medium" | "weak";
  route: { label: string; href: string };
  tips: string[];
  /** Hard stop, e.g. past the limitation period. */
  warning?: string;
}

const EVIDENCE_POINTS: Record<Evidence, number> = { written: 35, recording: 20, witness: 12, oral: 5 };
const CONTACT_POINTS: Record<Contact, number> = { refused: 20, ignored: 18, partial: 10, none: 0 };
const TIMING_POINTS: Record<Timing, number> = { under1y: 20, "1to3y": 15, "3to7y": 8, over7y: 0 };

export function assessClaim(input: StrengthInput): StrengthResult {
  const evidence = Math.min(55, input.evidence.reduce((n, e) => n + EVIDENCE_POINTS[e], 0));
  const score = Math.min(100, evidence + CONTACT_POINTS[input.contact] + TIMING_POINTS[input.timing] + (input.subject === "salary" ? 0 : 5));
  const level = score >= 70 ? "strong" : score >= 45 ? "medium" : "weak";

  const tips: string[] = [];
  if (!input.evidence.includes("written")) tips.push("אספו כל מסמך בכתב: חשבונית, קבלה, הודעות וואטסאפ או מייל, צילומי מסך. תיעוד בכתב עוזר לסדר את העובדות בצורה ברורה.");
  if (input.evidence.length === 1 && input.evidence[0] === "oral") tips.push("כשיש רק עדות בעל פה, רשמו עכשיו תאריכים, שמות ומה נאמר — בזמן שהזיכרון טרי.");
  if (input.contact === "none") tips.push("עוד לא פניתם לצד השני? מכתב התראה מסודר הוא צעד ראשון מקובל, ולעיתים פותר את העניין בלי בית משפט.");
  if (input.timing === "3to7y") tips.push("עבר זמן רב מהאירוע. תביעה אזרחית מתיישנת בדרך כלל אחרי 7 שנים — אל תדחו.");

  const warning = input.timing === "over7y"
    ? "עברו יותר מ-7 שנים: ברוב התביעות האזרחיות חלה התיישנות (חוק ההתיישנות, סעיף 5). כדאי לברר לפני שממשיכים."
    : undefined;

  const route =
    input.subject === "salary"
      ? { label: "תביעה נגד המעסיק / הכנה לדיון בשירות מגיעים מוכנים", href: "/services/employer-claim/" }
      : input.contact === "none"
        ? { label: input.subject === "deposit" ? "מכתב דרישה להשבת פיקדון" : "מכתב התראה לפני תביעה", href: input.subject === "deposit" ? "/services/deposit-recovery/" : "/services/deal-cancellation/" }
        : { label: "הגשת תביעה קטנה", href: "/services/small-claim-filing/" };

  return { score, level, route, tips, warning };
}
