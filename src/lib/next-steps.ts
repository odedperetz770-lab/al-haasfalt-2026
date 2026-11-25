/**
 * "מה עושים עכשיו" — the 2–3 next actions shown after every answer in
 * "יש לי שאלה" (/ask/) and in the concierge widget, so an answer never ends
 * without a next step.
 *
 * Rules (Oded, 16.10.2026): only live self-service tools, free formats and the
 * contact form. Candidate screening, agent circles, consulting and interview
 * prep are paused until launch and are never offered here (PAUSED_ROUTES).
 */

export interface NextStep {
  label: string;
  href: string;
}

export const CONTACT_STEP: NextStep = { label: "פנייה ישירה בטופס יצירת קשר", href: "/contact/" };

/** Services Oded paused until launch. Same topics as PAUSED_TOPICS in marketing/fb-pool.ts. */
const PAUSED_ROUTES: RegExp[] = [
  /\/services\/(circle|circles|employer-circles)\//,
  /\/services\/consulting\//,
  /\/services\/interview-prep\//,
  /\/tools\/interview-questions\//,
  /\/services\/(candidate-screening|candidate-assessment|screening)\//,
];

export function isPausedRoute(href: string): boolean {
  return PAUSED_ROUTES.some((re) => re.test(href));
}

/** A second, related action for each primary tool (existing pages only). */
const RELATED: Array<[RegExp, NextStep]> = [
  [/\/services\/driver-shield\//, { label: "איך ולאן מגישים — מדריך שלב אחר שלב", href: "/submission-guides/" }],
  [/\/services\/small-claim-filing\//, { label: "מחשבון מועדים להגשה", href: "/tools/deadlines/" }],
  [/\/services\/statement-of-defense\//, { label: "מחשבון מועדים להגשה", href: "/tools/deadlines/" }],
  [/\/services\/(before-you-sign|contract-check)\/|\/services\/legal-tech\/contract-check\//, { label: "מחשבון שכר ותנאי שטח", href: "/services/field-agent-calculator/" }],
  [/\/services\/employer-claim\//, { label: "בדיקת חוזה עבודה", href: "/services/before-you-sign/" }],
  [/\/services\/(deposit-recovery|deal-cancellation|worsened-terms|demand-letters)\//, { label: "הגשת תביעה קטנה", href: "/services/small-claim-filing/" }],
  [/\/goready\/|\/services\/goready\//, { label: "אינדקס ראיות ומסמכים", href: "/tools/evidence-index/" }],
  [/\/services\/(cv-polish|executive-resume|cv-custom|cv-senior|cv)\//, { label: "בדיקת ATS חינמית לקורות חיים", href: "/tools/ats-check/" }],
  [/\/templates\//, { label: "כל הפורמטים החינמיים", href: "/templates/" }],
];

const FALLBACK: NextStep = { label: "כל הכלים לשירות עצמי", href: "/services/legal-tech/" };

const pathOf = (href: string) => href.split(/[?#]/)[0];

/**
 * Up to `max` actions: the given steps first (in order), then a related tool,
 * and always the contact form last. Paused services and duplicates are dropped.
 */
export function nextSteps(primary: NextStep[], max = 3): NextStep[] {
  const out: NextStep[] = [];
  const seen = new Set<string>();
  const add = (s: NextStep | undefined) => {
    if (!s || isPausedRoute(s.href)) return;
    const key = pathOf(s.href);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(s);
  };
  for (const s of primary) if (out.length < max - 1) add(s);
  if (out.length < max - 1) {
    const first = out[0]?.href ?? "";
    add(RELATED.find(([re]) => re.test(first))?.[1] ?? FALLBACK);
  }
  if (out.length < max - 1) add(FALLBACK);
  add(CONTACT_STEP);
  return out.slice(0, max);
}
