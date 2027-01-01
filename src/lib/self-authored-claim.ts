/**
 * Small claims under the "the customer writes, the system organizes" model
 * (approved by Oded, 2.10.2026).
 *
 * Why: section 20 of the Bar Association Law, 1961 reserves for lawyers, among
 * others, "drafting documents of a legal nature for another person" and "legal
 * advice and opinions" when done for payment. So the AI here is an editor, not a
 * lawyer. It may fix language, order events, number paragraphs, list amounts and
 * exhibits, and point out what is missing. It may not add a claim, a legal
 * argument, a section of law, a formal denial, or a remedy the customer did not
 * write. Every paragraph keeps a quote of the customer's words it came from, and
 * checkAuthorship() removes any paragraph that brings in legal wording the
 * customer did not use. The customer reads, edits (Word), and files on their own.
 */
import type { SmallClaimsCaseFacts, SmallClaimsRole } from "./small-claims-ai-draft";
import type { GoReadyAnalysisFile } from "./goready-ai-analysis";
import { generateText, type GenerateEnv } from "./ai-generate";
import { verifiedFactValue } from "./legal-facts";
import { getKnowledgeBrief } from "./knowledge-bases/packs";

export interface AuthoredParagraph {
  text: string;
  /** Short quote of the customer's own words this paragraph is based on. */
  from: string;
  /** Defense only: which paragraph of the claim this answers, in the customer's terms ("סעיף 3"). */
  respondsTo?: string;
}

export interface SelfAuthoredDraft {
  kind: "self-authored";
  role: SmallClaimsRole;
  paragraphs: AuthoredParagraph[];
  timeline: Array<{ date: string; event: string }>;
  amounts: Array<{ item: string; amount: string; from: string }>;
  exhibits: Array<{ label: string; file: string; about: string }>;
  /** What the form still needs from the customer (a date, an amount breakdown...). Not legal advice. */
  missing: string[];
  /** Paragraphs the check removed, shown to the customer so nothing disappears silently. */
  removed: Array<{ text: string; reason: string }>;
  source: "claude" | "rule-based";
}

const RULES = `את/ה עורך/ת לשון ומסדר/ת מסמכים. לא עורך דין ולא יועץ משפטי.
STRICT FORM-FILLING BOUNDARIES (NO AI STRATEGY):
1. Inject user-provided factual fields strictly into pre-approved, static document templates.
2. DO NOT generate independent legal threats, tactical litigation strategies, or unauthorized legal claims.
3. Ensure all generated claim forms/letters retain the hardcoded Self-Help footer defined in MASTERPIECE 1.

מה מותר:
- לתקן שפה ולנסח בבהירות את מה שהלקוח כתב, בגוף ראשון, בשמו.
- לסדר את האירועים לפי סדר הזמנים ולמספר סעיפים.
- לרשום סכומים ותאריכים שהלקוח עצמו ציין (בטקסט או בקבצים שלו).
- לרשום את הקבצים שצירף כנספחים, ולציין לאיזה סעיף כל אחד שייך.
- לציין מה חסר כדי להשלים את הטופס: תאריך, פירוט סכום, נספח שלא הוזכר.
מה אסור:
- להוסיף טענה, עילה, טיעון משפטי, הפניה לחוק, לתקנה או לפסיקה.
- להוסיף הכחשה כללית ("מוכחש מכל וכל") או בקשה מבית המשפט (הוצאות, עוגמת נפש, דחייה על הסף) שהלקוח לא כתב.
- להעריך סיכויים, חוזקות או סיכונים, או להמליץ מה לטעון.
- להמציא עובדה, סכום או תאריך.
בכל סעיף, בשדה "from", ציטוט קצר ומדויק מדברי הלקוח שעליו הסעיף מבוסס.`;

export function selfAuthoredPrompt(role: SmallClaimsRole, freeText: string, facts: SmallClaimsCaseFacts): string {
  const files = (facts.fileCategories ?? []).map((f, i) => `קובץ ${i + 1}: "${f.name}" (${f.label})`).join("\n");
  const factsLines = [
    facts.myCity ? `העיר שלי: ${facts.myCity}` : "",
    facts.opposingPartyName ? `הצד השני: ${facts.opposingPartyName}` : "",
    facts.opposingPartyCity ? `העיר של הצד השני: ${facts.opposingPartyCity}` : "",
    typeof facts.claimAmount === "number" ? `הסכום שהלקוח ציין: ${facts.claimAmount} ₪` : "",
    role === "plaintiff" && facts.eventDate ? `תאריך האירוע: ${facts.eventDate}` : "",
    role === "plaintiff" && facts.partyDetailsGiven ? "מספרי הזהות, הכתובות והטלפונים של הצדדים נמסרו בטופס ומופיעים במסמך. אין לרשום אותם ב-missing." : "",
    role === "defendant" && facts.serviceDate ? `התאריך שבו קיבל את כתב התביעה: ${facts.serviceDate}` : "",
  ].filter(Boolean).join("\n");
  const task = role === "plaintiff"
    ? "סדר/י את דברי הלקוח כסעיפים של כתב תביעה קטנה: מה קרה, מתי, כמה כסף ולמה, לפי מה שהוא כתב בלבד."
    : "סדר/י את דברי הלקוח (הנתבע) כסעיפים של כתב הגנה. אם צירף את כתב התביעה, לכל סעיף שלו שהלקוח התייחס אליו כתוב/י את תשובת הלקוח במילים שלו, ובשדה respondsTo ציין/י לאיזה סעיף היא עונה. לסעיף שהלקוח לא התייחס אליו — אל תכתוב/י דבר, רק הוסף/י ל-missing.";
  const procedureBackground = getKnowledgeBrief(role === "plaintiff" ? "small-claim-filing" : "statement-of-defense").slice(0, 6000);
  return `${RULES}

רקע על סדר הדין ומבנה המסמך, להבנת המסגרת בלבד. אסור להוסיף ממנו טענה, עילה, סעיף חוק או ניסוח משפטי שהלקוח לא כתב:
<<<
${procedureBackground}
>>>

המשימה: ${task}

פרטים מהטופס:
${factsLines || "(אין)"}

${files ? `קבצים שהלקוח צירף:\n${files}\n` : ""}
מה שהלקוח כתב:
<<<
${freeText.slice(0, 12000) || "(לא נכתב טקסט)"}
>>>

החזר/י JSON בלבד:
{"paragraphs":[{"text":"","from":""${role === "defendant" ? ',"respondsTo":""' : ""}}],
"timeline":[{"date":"","event":""}],
"amounts":[{"item":"","amount":"","from":""}],
"exhibits":[{"label":"נספח 1","file":"","about":""}],
"missing":[""]}`;
}

/** Legal wording the editor must not bring in unless the customer used it first. */
const LEGAL_TERMS: RegExp[] = [
  /עיל(ה|ת|ות)/, /רשלנות/, /הפר(ת|ה של) (ה)?חוזה/, /עשיית עושר/, /מוכחש/, /מכל וכל/, /בעלמא/, /עוגמת נפש/,
  /הוצאות משפט/, /שכר טרחה/, /על הסף/, /לדחות את התביעה|דחיית התביעה/, /פסק(י)? דין/, /פסיקה/,
  /סעיף \d+ ל(חוק|פקודה|תקנות)/, /תקנה \d+/, /\bע"א\b|\bרע"א\b|\bת"ק\b/, /בית המשפט הנכבד/, /אשר על כן/,
  /מתבקש בית המשפט/, /הנתבע(ת)? (אחראי|חב)/, /חובת זהירות/, /הטעיה/, /תום לב/,
];

const norm = (s: string) => s.replace(/[֑-ׇ]/g, "").replace(/\s+/g, " ").trim();

/** Removes paragraphs that bring in legal wording the customer never wrote. */
export function checkAuthorship(customerText: string, draft: Omit<SelfAuthoredDraft, "removed">): SelfAuthoredDraft {
  const own = norm(customerText);
  const removed: SelfAuthoredDraft["removed"] = [];
  const foreignTerm = (text: string) => LEGAL_TERMS.find((re) => re.test(norm(text)) && !re.test(own));
  const paragraphs = draft.paragraphs.filter((p) => {
    const term = foreignTerm(p.text);
    if (term) removed.push({ text: p.text, reason: "ניסוח משפטי שלא הופיע בדברים שלכם" });
    return !term;
  });
  const missing = draft.missing.filter((m) => !foreignTerm(m));
  return { ...draft, paragraphs, missing, removed };
}

/** Line by line: drops lines that bring in legal wording the customer never used (for free-text drafts). */
export function stripForeignLegalLines(customerText: string, text: string): { text: string; removed: string[] } {
  const own = norm(customerText);
  const removed: string[] = [];
  const kept = text.split("\n").filter((line) => {
    const bad = LEGAL_TERMS.some((re) => re.test(norm(line)) && !re.test(own));
    if (bad && line.trim()) removed.push(line.trim());
    return !bad;
  });
  return { text: kept.join("\n"), removed };
}

/** The editor-only rules, shared with other self-service document tools. */
export const SELF_AUTHORED_RULES = RULES;

const str = (v: unknown, max = 1200) => (typeof v === "string" ? v.replace(/[\u0000-\u001f]+/g, " ").replace(/ {2,}/g, " ").trim().slice(0, max) : "");
const list = <T>(v: unknown, max: number, map: (x: Record<string, unknown>) => T | null): T[] =>
  (Array.isArray(v) ? v : []).slice(0, max).map((x) => (x && typeof x === "object" ? map(x as Record<string, unknown>) : null)).filter((x): x is T => x !== null);

/** Model reply → clean draft (before checkAuthorship). */
export function toSelfAuthoredDraft(raw: unknown, role: SmallClaimsRole): Omit<SelfAuthoredDraft, "removed"> | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const paragraphs = list(r.paragraphs, 40, (p) => {
    const text = str(p.text);
    return text ? { text, from: str(p.from, 300), ...(role === "defendant" && str(p.respondsTo, 60) ? { respondsTo: str(p.respondsTo, 60) } : {}) } : null;
  });
  if (!paragraphs.length) return null;
  return {
    kind: "self-authored",
    role,
    paragraphs,
    timeline: list(r.timeline, 40, (t) => (str(t.event) ? { date: str(t.date, 40), event: str(t.event, 300) } : null)),
    amounts: list(r.amounts, 20, (a) => (str(a.amount, 40) ? { item: str(a.item, 120), amount: str(a.amount, 40), from: str(a.from, 200) } : null)),
    exhibits: list(r.exhibits, 30, (e) => (str(e.file, 200) ? { label: str(e.label, 30), file: str(e.file, 200), about: str(e.about, 200) } : null)),
    missing: (Array.isArray(r.missing) ? r.missing : []).map((m) => str(m, 300)).filter(Boolean).slice(0, 12),
    source: "claude",
  };
}

/** Without AI: the customer's own text split into numbered paragraphs, nothing added. */
export function ruleBasedSelfAuthoredDraft(role: SmallClaimsRole, freeText: string, facts: SmallClaimsCaseFacts): SelfAuthoredDraft {
  const parts = freeText.split(/\n{2,}|(?<=[.!?])\s+(?=\S)/).map((s) => s.trim()).filter((s) => s.length > 3).slice(0, 40);
  return {
    kind: "self-authored",
    role,
    paragraphs: parts.map((t) => ({ text: t, from: t.slice(0, 120) })),
    timeline: [],
    amounts: typeof facts.claimAmount === "number" ? [{ item: "הסכום שציינתם", amount: `${facts.claimAmount} ₪`, from: "מהטופס" }] : [],
    exhibits: (facts.fileCategories ?? []).map((f, i) => ({ label: `נספח ${i + 1}`, file: f.name, about: f.label })),
    missing: parts.length ? [] : ["לא נכתב תיאור של מה שקרה. בלי זה אין ממה לבנות את המסמך."],
    removed: [],
    source: "rule-based",
  };
}

const INLINE_BYTE_BUDGET = 12 * 1024 * 1024;
function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(bin);
}

/** Runs after payment only (deferred job). Falls back to the customer's own text, split, when AI is not available. */
export async function generateSelfAuthoredDraft(
  ai: GenerateEnv,
  role: SmallClaimsRole,
  files: GoReadyAnalysisFile[],
  freeText: string,
  facts: SmallClaimsCaseFacts,
): Promise<SelfAuthoredDraft> {
  const included: GoReadyAnalysisFile[] = [];
  let used = 0;
  for (const f of files) {
    if (used + f.buffer.byteLength > INLINE_BYTE_BUDGET) continue;
    included.push(f);
    used += f.buffer.byteLength;
  }
  try {
    const res = await generateText(ai, "small_claims_draft", {
      prompt: selfAuthoredPrompt(role, freeText, facts),
      json: true,
      attachments: included.map((f) => ({ mimeType: f.mimeType, data: toBase64(f.buffer), filename: f.filename })),
    });
    const draft = toSelfAuthoredDraft(JSON.parse(res.text.replace(/```json|```/g, "").trim()), role);
    if (draft) return checkAuthorship(freeText, draft);
  } catch (e) {
    console.warn("[self-authored] AI step failed, using the customer's own text", e);
  }
  return ruleBasedSelfAuthoredDraft(role, freeText, facts);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Body HTML of the customer's page: their document, organized, with what to check and complete. */
/** What the customer typed in the wizard, for the official-form page. Nothing here is written by the system. */
export interface OfficialFormInfo {
  plaintiffName?: string;
  plaintiffCity?: string;
  plaintiffPhone?: string;
  plaintiffEmail?: string;
  defendantName?: string;
  defendantCity?: string;
  claimAmount?: number;
  plaintiffId?: string;
  plaintiffAddress?: string;
  defendantId?: string;
  defendantAddress?: string;
  defendantPhone?: string;
  defendantEmail?: string;
  eventDate?: string;
}

/**
 * The layout of the official claim form (טופס 1, תקנה 3), filled only with the customer's own details
 * and paragraphs, with blanks where a detail is missing. The five-claims declaration is printed with
 * both options, for the customer to strike one, as on the printed form. Plaintiff only; gated on the
 * verified fact.
 */
export function officialFormHtml(d: SelfAuthoredDraft, f: OfficialFormInfo): string {
  if (d.role !== "plaintiff") return "";
  const form = verifiedFactValue<{ maxClaimsPerYearPerCourt: number }>("small-claims-form1-declaration");
  if (!form) return "";
  const blank = (v?: string) => (v && v.trim() ? esc(v.trim()) : "<span class=\"sa-blank\">__________</span>");
  // Phone, email and amounts are left-to-right runs inside Hebrew text: isolate them and never break them,
  // or "052-3456781" wraps as "052-" / "3456781" in the wrong order.
  const ltr = (v?: string) => (v && v.trim() ? `<bdi dir="ltr" class="sa-ltr">${esc(v.trim())}</bdi>` : "<span class=\"sa-blank\">__________</span>");
  // A full address replaces the city; with only a city, the street stays a blank to complete.
  const address = (full?: string, city?: string) => (full && full.trim() ? esc(full.trim()) : `${blank(city)} <span class="sa-blank">(רחוב ומספר)</span>`);
  const amount = f.claimAmount && f.claimAmount > 0 ? `${f.claimAmount.toLocaleString("he-IL")} ₪` : "";
  const dates = d.timeline.map((t) => t.date).filter(Boolean);
  return `<section class="sa-sec sa-form">
      <h2>להעתקה לטופס הרשמי (טופס 1)</h2>
      <p class="sa-note">זה מבנה טופס כתב התביעה של בתי המשפט לתביעות קטנות, עם הפרטים שמסרתם. מה שמסומן בקו ריק, משלימים בעצמכם. בהגשה בנט המשפט, ממלאים את אותם פרטים בשדות של הטופס המקוון.</p>
      <p class="sa-form-court">בבית המשפט לתביעות קטנות ב${blank(f.defendantCity)} &nbsp;·&nbsp; תיק מס׳ <span class="sa-blank">__________</span></p>
      <h3>1. פרטי התובע/ת</h3>
      <p>שם: ${blank(f.plaintiffName)} &nbsp;·&nbsp; מספר זהות: ${ltr(f.plaintiffId)}<br>מען: ${address(f.plaintiffAddress, f.plaintiffCity)} &nbsp;·&nbsp; טלפון: ${ltr(f.plaintiffPhone)} &nbsp;·&nbsp; דוא״ל: ${ltr(f.plaintiffEmail)}</p>
      <h3>2. פרטי הנתבע/ת</h3>
      <p>שם: ${blank(f.defendantName)} &nbsp;·&nbsp; מספר זהות / ח.פ.: ${ltr(f.defendantId)}<br>מען: ${address(f.defendantAddress, f.defendantCity)}${f.defendantPhone?.trim() ? ` &nbsp;·&nbsp; טלפון: ${ltr(f.defendantPhone)}` : ""}${f.defendantEmail?.trim() ? ` &nbsp;·&nbsp; דוא״ל: ${ltr(f.defendantEmail)}` : ""}</p>
      <h3>3. תיאור התביעה</h3>
      <p>א. המקום והתאריך: ${f.eventDate?.trim() ? `<span class="sa-blank">(מקום)</span>, ${ltr(f.eventDate)}` : "<span class=\"sa-blank\">__________</span>"}${dates.length ? ` &nbsp;(תאריכים מהסעיפים: ${dates.slice(0, 4).map(esc).join(", ")})` : ""}</p>
      <p>ב. סכום הכסף הנתבע: ${amount ? `<span class="sa-ltr">${esc(amount)}</span>` : "<span class=\"sa-blank\">__________</span>"}</p>
      <p>ג. נימוקי התביעה: הסעיפים הממוספרים שלמעלה, כפי שכתבתם אותם.</p>
      <p>ד. העדים שבכוונתי להעיד: <span class="sa-blank">__________</span></p>
      <h3>4. הצהרה</h3>
      <p>אני מצהיר/ה כי בשנה האחרונה <strong>הגשתי / לא הגשתי</strong> (מחקו את המיותר) בבית משפט זה יותר מ${form.maxClaimsPerYearPerCourt === 5 ? "חמש" : String(form.maxClaimsPerYearPerCourt)} תביעות.</p>
      <p class="sa-sign">תאריך: <span class="sa-blank">__________</span> &nbsp;&nbsp; חתימת התובע/ת: <span class="sa-blank">__________</span></p>
    </section>`;
}

export function renderSelfAuthoredBody(d: SelfAuthoredDraft, args: { customerName: string; generalInfoHtml?: string; legalNoticeHtml: string; form?: OfficialFormInfo }): string {
  const title = d.role === "plaintiff" ? "כתב התביעה שלכם, מסודר" : "כתב ההגנה שלכם, מסודר";
  const paras = d.paragraphs
    .map((p, i) => `<li><p>${p.respondsTo ? `<span class="sa-ref">תשובה ל${esc(p.respondsTo)}:</span> ` : ""}${esc(p.text)}</p>${p.from ? `<p class="sa-from">מבוסס על מה שכתבתם: „${esc(p.from)}"</p>` : ""}</li>`)
    .join("");
  const section = (h: string, body: string) => (body ? `<section class="sa-sec"><h2>${h}</h2>${body}</section>` : "");
  return `
  <div class="sa" dir="rtl">
    <p class="sa-kicker">כלי טכנולוגי לשירות עצמי · אתם הכותבים</p>
    <h1>${title}</h1>
    <div class="sa-box">
      <p><strong>מה זה:</strong> הדברים שכתבתם, מסודרים לפי סדר הזמנים וממוספרים, בשפה ברורה. המערכת לא הוסיפה טענות, סעיפי חוק או בקשות משלה.</p>
      <p><strong>מה עושים עכשיו:</strong> קוראים כל סעיף, מתקנים ומשלימים (בקובץ ה-Word), ומעתיקים לטופס בנט המשפט. ההחלטה מה לכתוב ומה להגיש היא שלכם.</p>
    </div>
    ${section("הסעיפים", `<ol class="sa-paras">${paras}</ol>`)}
    ${section("מה עוד חסר כדי להשלים את הטופס", d.missing.length ? `<ul>${d.missing.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>` : "")}
    ${section("ציר זמן", d.timeline.length ? `<ul>${d.timeline.map((t) => `<li><strong>${esc(t.date || "ללא תאריך")}:</strong> ${esc(t.event)}</li>`).join("")}</ul>` : "")}
    ${section("סכומים שציינתם", d.amounts.length ? `<table><thead><tr><th>מה</th><th>סכום</th><th>מאיפה</th></tr></thead><tbody>${d.amounts.map((a) => `<tr><td>${esc(a.item)}</td><td>${esc(a.amount)}</td><td>${esc(a.from)}</td></tr>`).join("")}</tbody></table><p class="sa-note">בדקו שכל סכום נכון ותואם לקבלות.</p>` : "")}
    ${args.form ? officialFormHtml(d, args.form) : ""}
    ${section("נספחים", d.exhibits.length ? `<ul>${d.exhibits.map((e) => `<li><strong>${esc(e.label)}:</strong> ${esc(e.file)}${e.about ? ` (${esc(e.about)})` : ""}</li>`).join("")}</ul>` : "")}
    ${d.removed.length ? section("מה המערכת הורידה", `<p class="sa-note">הסעיפים האלה הוסרו כי הופיע בהם ניסוח משפטי שלא כתבתם. אם הם משקפים את מה שאתם רוצים לומר, כתבו אותם במילים שלכם.</p><ul>${d.removed.map((r) => `<li>${esc(r.text)}</li>`).join("")}</ul>`) : ""}
    ${args.generalInfoHtml ? section("מידע כללי ומקורות לקריאה", `<p class="sa-note">מידע כללי בלבד, לא המלצה לגבי המקרה שלכם.</p>${args.generalInfoHtml}`) : ""}
    <section class="sa-sec sa-legal">${args.legalNoticeHtml}<p>הכותב/ת: ${esc(args.customerName)}. התוכן נכתב ונבחר על ידי, ואני מחליט/ה אם ואיך להגיש.</p></section>
  </div>`;
}

export const SELF_AUTHORED_CSS = `
@font-face{font-family:Heebo;font-weight:300 900;font-display:swap;src:url(/fonts/heebo/heebo-hebrew.woff2) format("woff2");unicode-range:U+0590-05FF,U+200C-2010,U+20AA,U+FB1D-FB4F}
@font-face{font-family:Heebo;font-weight:300 900;font-display:swap;src:url(/fonts/heebo/heebo-latin.woff2) format("woff2");unicode-range:U+0000-00FF,U+2000-206F,U+20AC}
.sa{max-width:760px;margin:0 auto;padding:24px 16px;font-family:Heebo,Arial,sans-serif;color:#0f172a;line-height:1.75}
.sa h1{font-size:1.7rem;margin:.2rem 0 1rem}
.sa h2{font-size:1.15rem;color:#18181B;margin:0 0 .5rem}
.sa-kicker{color:#1A52A6;font-weight:800;font-size:.9rem;margin:0}
.sa-box{background:#F7EFEA;border:2px solid #D9B8AE;border-radius:14px;padding:12px 16px;margin-bottom:16px}
.sa-box p{margin:.3rem 0}
.sa-sec{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:14px 16px;margin-bottom:14px}
.sa-paras li{margin-bottom:.7rem}
.sa-paras p{margin:0}
.sa-from,.sa-note{color:#64748b;font-size:.88rem}
.sa-ref{font-weight:800;color:#1A52A6}
.sa table{width:100%;border-collapse:collapse;font-size:.95rem}
.sa th,.sa td{border-bottom:1px solid #e2e8f0;padding:6px;text-align:right}
.sa-legal{background:#f8fafc;font-size:.9rem;color:#334155}
.sa-form h3{font-size:1rem;margin:.9rem 0 .25rem}
.sa-form p{margin:.25rem 0}
.sa-form-court{font-weight:800}
.sa-blank{color:#64748b;letter-spacing:.02em}
.sa-ltr{white-space:nowrap;unicode-bidi:isolate}
.sa-sign{margin-top:.8rem!important}
@media print{.sa-sec{break-inside:avoid}.sa-form{break-before:page}}
`;
