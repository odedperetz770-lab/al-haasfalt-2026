/**
 * "Before you sign" as an automatic comparison (approved by Oded, 2.10.2026),
 * replacing a hand-written opinion on the contract (section 20(4) of the Bar
 * Association Law, 1961 reserves legal advice and opinions for lawyers).
 *
 * The system only:
 *   1. finds, per topic, what the contract itself says — as exact quotes;
 *   2. puts next to it what the customer wrote was agreed;
 *   3. marks factual gaps ("contract: 5%, you wrote: 6%") and topics the
 *      contract does not mention.
 * No opinion, no recommendation, no "risk". Every quote is checked to appear
 * in the contract text; a quote that does not is dropped.
 */
import { generateText, type GenerateEnv } from "./ai-generate";
import { getKnowledgeBrief } from "./knowledge-bases/packs";

export const CONTRACT_TOPICS = [
  "שכר בסיס",
  "עמלות ובונוסים",
  "יעדים",
  "טריטוריה ולקוחות",
  "רכב",
  "הוצאות והחזרים",
  "שעות עבודה",
  "תקופת ניסיון",
  "סיום העסקה והודעה מוקדמת",
  "אי-תחרות",
  "סודיות",
  "קיזוז או החזר עמלות",
] as const;

export type CompareStatus = "same" | "different" | "not_in_contract" | "you_did_not_say" | "not_checked";

export interface CompareRow {
  topic: string;
  /** Exact quotes from the contract (verified against the text). */
  quotes: string[];
  youWrote: string;
  status: CompareStatus;
  /** One factual sentence about the gap, when status is "different". */
  gap?: string;
}

export interface ContractComparison {
  kind: "contract-compare";
  rows: CompareRow[];
  source: "claude" | "none";
}

const norm = (s: string) => s.replace(/[֑-ׇ"'״׳`]/g, "").replace(/\s+/g, " ").trim();

export function comparePrompt(contractText: string, customerSaid: Record<string, string>): string {
  const said = Object.entries(customerSaid).filter(([, v]) => v.trim()).map(([k, v]) => `- ${k}: ${v}`).join("\n");
  return `את/ה משווה טקסט. לא עורך דין ולא יועץ משפטי.
STRICT FACTUAL COMPARISON BOUNDARIES (INPUT VS INPUT):
1. Perform ONLY objective factual comparison between agreed terms (User Input A) and written contract text (User Input B).
2. Highlight factual discrepancies ONLY (e.g., "Agreed bonus: 10%, Contract text: 5%").
3. DO NOT evaluate whether clauses are "legally valid", "unreasonable", "unfair", or "illegal".
4. DO NOT provide legal recommendations on whether the user should sign or negotiate.

STRICT OPERATIONAL BOUNDARIES (SELF-HELP ONLY):
1. You operate strictly as a factual formatting tool (Input -> Structured Output) for Self-Help purposes.
2. DO NOT calculate or output legal success odds, win probabilities, or case strength assessments (e.g., NEVER say "You have an 80% chance of winning").
3. DO NOT offer strategic legal advice, tactical recommendations, cause of action selection, or claim amount recommendations.
4. DO NOT conduct independent fault analysis not directly provided by user input.
5. In GoReady simulation: limit all questions to factual and chronological clarification based strictly on user-submitted data.

רקע על מבנה ומונחים בהסכמי העסקה, להבנת הטקסט בלבד (לא להעריך, לא לחוות דעת ולא להסתמך עליו כדי לקבוע פער):
<<<
${getKnowledgeBrief("before-you-sign").slice(0, 4000)}
>>>

לכל נושא ברשימה:
1. העתק/י מהחוזה, מילה במילה, את המשפטים שעוסקים בנושא (quotes). אם אין — רשימה ריקה.
2. כתוב/י בשדה youWrote את מה שהלקוח כתב שסוכם על הנושא (מהרשימה למטה), או ריק.
3. status: "same" אם החוזה ומה שהלקוח כתב אומרים אותו דבר; "different" אם יש פער עובדתי (מספר, אחוז, תנאי); "not_in_contract" אם הנושא לא מופיע בחוזה; "you_did_not_say" אם מופיע בחוזה והלקוח לא כתב עליו.
4. gap: רק כש-status הוא "different" — משפט עובדתי אחד: מה כתוב בחוזה ומה הלקוח כתב. בלי הערכה ובלי המלצה.
אסור: חוות דעת, "סעיף בעייתי", "סיכון", המלצה מה לעשות, הפניה לחוק או לפסיקה.

נושאים: ${CONTRACT_TOPICS.join(" | ")}

מה הלקוח כתב שסוכם:
${said || "(הלקוח לא כתב פרטים)"}

טקסט החוזה:
<<<
${contractText.slice(0, 60000)}
>>>

הקפד על שדות קצרים ותמציתיים: עד 3 ציטוטים קצרים לנושא (עד 25 מילים כל אחד), ובשדה gap משפט אחד קצר בלבד.

החזר/י JSON בלבד: {"rows":[{"topic":"","quotes":[""],"youWrote":"","status":"","gap":""}]}`;
}

const STATUSES: CompareStatus[] = ["same", "different", "not_in_contract", "you_did_not_say"];

/** Keeps only quotes that really appear in the contract, and only known topics/statuses. */
export function toComparison(raw: unknown, contractText: string): ContractComparison {
  const text = norm(contractText);
  const rows: CompareRow[] = [];
  const list = raw && typeof raw === "object" && Array.isArray((raw as { rows?: unknown }).rows) ? (raw as { rows: unknown[] }).rows : [];
  for (const topic of CONTRACT_TOPICS) {
    const r = list.find((x) => x && typeof x === "object" && (x as { topic?: unknown }).topic === topic) as Record<string, unknown> | undefined;
    const quotes = (Array.isArray(r?.quotes) ? r!.quotes : [])
      .filter((q): q is string => typeof q === "string" && q.trim().length > 3)
      .map((q) => q.trim().slice(0, 600))
      .filter((q) => text.includes(norm(q)))
      .slice(0, 4);
    const youWrote = typeof r?.youWrote === "string" ? r.youWrote.trim().slice(0, 400) : "";
    let status = STATUSES.includes(r?.status as CompareStatus) ? (r!.status as CompareStatus) : quotes.length ? "you_did_not_say" : "not_in_contract";
    // Status must agree with what is actually there after verification.
    if (!quotes.length && status !== "not_in_contract") status = "not_in_contract";
    if (quotes.length && status === "not_in_contract") status = youWrote ? "different" : "you_did_not_say";
    if (!youWrote && (status === "same" || status === "different")) status = "you_did_not_say";
    const gap = status === "different" && typeof r?.gap === "string" ? r.gap.trim().slice(0, 300) : undefined;
    rows.push({ topic, quotes, youWrote, status, ...(gap ? { gap } : {}) });
  }
  return { kind: "contract-compare", rows, source: "claude" };
}

/** Runs after payment only. Without contract text: every topic "not_checked" (never "not_in_contract", we did not read a contract), nothing invented. */
export async function compareContract(ai: GenerateEnv, contractText: string, customerSaid: Record<string, string>): Promise<ContractComparison> {
  if (contractText.trim().length < 50) {
    return { kind: "contract-compare", rows: CONTRACT_TOPICS.map((topic) => ({ topic, quotes: [], youWrote: customerSaid[topic] ?? "", status: "not_checked" as CompareStatus })), source: "none" };
  }
  const res = await generateText(ai, "contract_analysis", { prompt: comparePrompt(contractText, customerSaid), json: true, maxTokens: 16000 });
  return toComparison(JSON.parse(res.text.replace(/```json|```/g, "").trim()), contractText);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const STATUS_HE: Record<CompareStatus, string> = {
  same: "תואם למה שכתבתם",
  different: "יש פער בין החוזה למה שכתבתם",
  not_in_contract: "לא מופיע בחוזה",
  you_did_not_say: "מופיע בחוזה (לא כתבתם עליו)",
  not_checked: "לא נבדק",
};

export function renderComparisonBody(c: ContractComparison, args: { title: string; generalInfoHtml?: string; legalNoticeHtml: string }): string {
  const gaps = c.rows.filter((r) => r.status === "different");
  const missing = c.rows.filter((r) => r.status === "not_in_contract");
  const notChecked = c.rows.filter((r) => r.status === "not_checked");
  const row = (r: CompareRow) => `
    <section class="cc-row cc-${r.status}">
      <h3>${esc(r.topic)} <span class="cc-badge">${STATUS_HE[r.status]}</span></h3>
      ${r.quotes.length ? `<p class="cc-label">מה כתוב בחוזה:</p>${r.quotes.map((q) => `<blockquote>„${esc(q)}"</blockquote>`).join("")}` : ""}
      ${r.youWrote ? `<p class="cc-label">מה כתבתם שסוכם:</p><p>${esc(r.youWrote)}</p>` : ""}
      ${r.gap ? `<p class="cc-gap">${esc(r.gap)}</p>` : ""}
    </section>`;
  return `
  <div class="cc" dir="rtl">
    <p class="cc-kicker">השוואה אוטומטית · לא חוות דעת</p>
    <h1>${esc(args.title)}</h1>
    <div class="cc-box">
      <p>המערכת הוציאה מהחוזה, מילה במילה, מה שכתוב בכל נושא, והעמידה את זה מול מה שכתבתם שסוכם איתכם. היא לא מעריכה אם סעיף טוב או רע ולא ממליצה מה לעשות.</p>
      <p><strong>בתקציר:</strong> ${notChecked.length === c.rows.length ? "לא נבדק: לא התקבל טקסט חוזה להשוואה." : `${gaps.length} נושאים עם פער, ${missing.length} נושאים שלא מופיעים בחוזה${notChecked.length ? `, ${notChecked.length} נושאים לא נבדקו` : ""}.`}</p>
    </div>
    ${gaps.length ? `<h2>נושאים עם פער</h2>${gaps.map(row).join("")}` : ""}
    <h2>כל הנושאים</h2>
    ${c.rows.filter((r) => r.status !== "different").map(row).join("")}
    ${missing.length ? `<section class="cc-sec"><h2>נושאים שלא מצאנו בחוזה</h2><p>${missing.map((r) => esc(r.topic)).join(" · ")}</p><p class="cc-note">אם סוכם משהו בנושאים האלה בעל פה, אפשר לבקש שייכתב בחוזה.</p></section>` : ""}
    ${args.generalInfoHtml ? `<section class="cc-sec"><h2>מידע כללי ומקורות לקריאה</h2><p class="cc-note">מידע כללי בלבד, לא המלצה לגבי החוזה שלכם.</p>${args.generalInfoHtml}</section>` : ""}
    <section class="cc-sec cc-legal">${args.legalNoticeHtml}</section>
  </div>`;
}

export const CONTRACT_COMPARE_CSS = `
.cc{max-width:780px;margin:0 auto;padding:24px 16px;font-family:Heebo,Arial,sans-serif;color:#0f172a;line-height:1.75}
.cc h1{font-size:1.6rem;margin:.2rem 0 1rem}.cc h2{font-size:1.2rem;color:#1e3a8a;margin:1.2rem 0 .5rem}.cc h3{font-size:1.05rem;margin:0 0 .4rem}
.cc-kicker{color:#b45309;font-weight:800;font-size:.9rem;margin:0}
.cc-box{background:#fffbeb;border:2px solid #fcd34d;border-radius:14px;padding:12px 16px}
.cc-row,.cc-sec{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:12px 16px;margin-bottom:12px}
.cc-different{border-color:#f59e0b;border-width:2px}
.cc-badge{font-size:.8rem;font-weight:700;background:#f1f5f9;border-radius:999px;padding:.1rem .6rem;margin-right:.4rem}
.cc-not_checked .cc-badge{background:#f1f5f9;color:#475569}
.cc-different .cc-badge{background:#fef3c7;color:#92400e}
.cc-label{font-weight:700;color:#475569;margin:.4rem 0 .2rem}
.cc blockquote{margin:.2rem 0;padding:.4rem .8rem;border-right:3px solid #cbd5e1;background:#f8fafc}
.cc-gap{font-weight:700;color:#92400e}
.cc-note{color:#64748b;font-size:.9rem}
.cc-legal{background:#f8fafc;font-size:.9rem}
`;
