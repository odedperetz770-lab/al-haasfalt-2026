/**
 * Wording guard for the self-help legal and data tools (debt letter, evidence index,
 * hearing prep, registry lookup). The site is not a law firm: the tools organise what the
 * user writes. These rules catch copy that promises outcomes, presents the site as a lawyer,
 * or offers legal advice. Checked by src/lib/wording-guard.test.ts on every tool file.
 */

export interface WordingIssue {
  rule: string;
  match: string;
}

const BANNED: Array<{ rule: string; re: RegExp }> = [
  { rule: "promise of outcome", re: /(?:מבטיח(?:ים|ה|ות)?|נבטיח|מובטח(?:ת|ים)?)\s+(?:לך\s+|לכם\s+)?(?:זכייה|ניצחון|הצלחה|תוצאה|לזכות|לנצח|החזר)|זכייה\s+מובטחת|הצלחה\s+מובטחת|100%\s*הצלחה|תנצחו\s+בטוח/ },
  { rule: "presents the site as a lawyer", re: /(?:אנו|אנחנו|כ)עורכי\s+דין|(?:אנו|אנחנו)\s+עורכי\s+דין|משרד\s+עורכי\s+הדין\s+שלנו|ייצוג\s+משפטי\s+מלא|נייצג\s+אותך/ },
  { rule: "offers legal advice", re: /(?<!(?:לא|אינו|אינה|אין|איננו|ללא|במקום)\s+)(?:נותנים|מעניקים|מקבלים|קבלו|תקבלו)\s+ייעוץ\s+משפטי/ },
  { rule: "pitches replacing a lawyer", re: /(?:ללא|בלי)\s+עורך\s+דין/ },
  { rule: "claims a reasoned legal draft", re: /כתב\s+(?:תביעה|הגנה)\s+מנומק|הגנה\s+משפטית/ },
  { rule: "court-filing claim", re: /מוכן\s+להגשה\s+לבית\s+המשפט|מאושר\s+על\s+ידי\s+בית\s+המשפט/ },
];

/** A tool page must say plainly that it is not legal advice. */
export const DISCLAIMER_RE = /(?:אינו|אינה|לא|איננו)\s+(?:מהווה\s+|מהווים\s+)?ייעוץ\s+משפטי/;

/**
 * Exact factual sentences and Oded-approved UI labels that would otherwise trip a rule.
 * Kept to whole phrases/sentences so the rule still catches every other use of the phrase.
 * - /ask/ "when to see a lawyer" (14.11.2026): rests on the verified fact small-claims-representation-s63
 *   (s.63(a) Courts Law: a lawyer represents in small claims only with the court's permission).
 * - Homepage gate & legal track label (11.12.2026, Items 25 & 29): approved by Oded alongside explicit
 *   "אנחנו לא עורכי דין / מידע כללי, לא ייעוץ משפטי" disclaimers.
 */
const APPROVED_FACTUAL_SENTENCES = [
  "בתביעה קטנה אפשר להתנהל בלי עורך דין.",
  "עזרה משפטית בלי עורך דין",
  "כותבים קורות חיים שעוברים סינון, ומטפלים בדוח, בתביעה קטנה או במכתב דרישה בלי עורך דין.",
];

export function checkWording(text: string): WordingIssue[] {
  const issues: WordingIssue[] = [];
  for (const sentence of APPROVED_FACTUAL_SENTENCES) text = text.split(sentence).join(" ");
  for (const { rule, re } of BANNED) {
    const m = re.exec(text);
    if (m) issues.push({ rule, match: m[0] });
  }
  return issues;
}

export function hasDisclaimer(text: string): boolean {
  return DISCLAIMER_RE.test(text);
}
