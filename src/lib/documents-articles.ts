/**
 * Module D of "כל מסמך ומסמך": a blog article by niche, written for the
 * customer's own search phrases, with 2 meta descriptions, a short LinkedIn /
 * Facebook post and, when chosen, an AI image.
 *
 * The text is written at intake (task article_writing) so the customer sees the
 * opening before paying; the image is made only after payment, when Oded releases
 * the order. Facts, numbers and quotes are never invented (system prompt).
 */
import { AGREEMENT_DOC_CSS } from "./documents-agreements";
import { PROOFREAD_TONES, revisionRequestsBlock } from "./documents-proofread";

export const ARTICLE_NICHES = [
  { value: "field_sales", label: "מכירות שטח וסוכנים" },
  { value: "real_estate", label: "נדל״ן" },
  { value: "construction", label: "בנייה ושיפוצים" },
  { value: "retail", label: "חנויות וקמעונאות" },
  { value: "professional", label: "שירותים מקצועיים (ייעוץ, ראיית חשבון, ביטוח)" },
  { value: "food", label: "מזון ומסעדות" },
  { value: "health_beauty", label: "בריאות, טיפוח ויופי" },
  { value: "tech", label: "טכנולוגיה ודיגיטל" },
  { value: "industry", label: "תעשייה, ציוד ולוגיסטיקה" },
  { value: "other", label: "אחר" },
] as const;
export type ArticleNiche = (typeof ARTICLE_NICHES)[number]["value"];

export const ARTICLE_LENGTHS = [
  { value: "short", label: "בסיסי (כ-400 מילים) — 35 ₪ כולל מע״מ", words: 400 },
  { value: "medium", label: "ארוך יותר (כ-700 מילים) — 40 ₪ כולל מע״מ", words: 700 },
  { value: "long", label: "הכי ארוך (כ-1,100 מילים) — 45 ₪ כולל מע״מ", words: 1100 },
] as const;
export type ArticleLength = (typeof ARTICLE_LENGTHS)[number]["value"];

/** The proofreading tones, without "as the original" (there is no original here). */
export const ARTICLE_TONES = PROOFREAD_TONES.filter((t) => t.value !== "keep");

export const ARTICLE_IMAGE_OPTIONS = [
  { value: "none", label: "מאמר בלבד (ללא תוספת)" },
  { value: "image", label: "מאמר + תמונה שנוצרת ב-AI (+5 ₪ כולל מע״מ)" },
] as const;

export interface ArticleInput {
  niche: ArticleNiche;
  otherNiche: string;
  business: string;
  topic: string;
  audience: string;
  seoQuery: string;
  length: ArticleLength;
  tone: string;
  withImage: "none" | "image";
}

export interface ArticleSection {
  heading: string;
  paragraphs: string[];
}

export interface ArticleResult {
  title: string;
  intro: string;
  sections: ArticleSection[];
  metaDescriptions: [string, string];
  socialPost: string;
  imagePrompt: string;
  keywords: string[];
}

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\u0000/g, "").trim().slice(0, n) : "");

/** Validates the form. Returns the input, or the labels of what is missing. */
export function sanitizeArticleInput(raw: Record<string, unknown>): { input: ArticleInput; missing: string[] } {
  const niche = (ARTICLE_NICHES.some((n) => n.value === raw.niche) ? raw.niche : "") as ArticleNiche;
  const length = (ARTICLE_LENGTHS.some((n) => n.value === raw.length) ? raw.length : "short") as ArticleLength;
  const tone = ARTICLE_TONES.some((t) => t.value === raw.tone) ? String(raw.tone) : "business";
  const input: ArticleInput = {
    niche,
    otherNiche: clip(raw.otherNiche, 80),
    business: clip(raw.business, 300),
    topic: clip(raw.topic, 300),
    audience: clip(raw.audience, 200),
    seoQuery: clip(raw.seoQuery, 300),
    length,
    tone,
    withImage: raw.withImage === "image" ? "image" : "none",
  };
  const missing = [
    !input.niche ? "תחום העסק" : "",
    input.niche === "other" && !input.otherNiche ? "איזה תחום" : "",
    !input.topic ? "על מה המאמר" : "",
    !input.seoQuery ? "איך היית רוצה שלקוחות ימצאו אותך בגוגל?" : "",
  ].filter(Boolean);
  return { input, missing };
}

export interface ArticleContradiction {
  code: "items_exceed_total_words" | "conflicting_word_limits" | "examples_zero_and_positive";
  message: string;
  messageEn: string;
  messageAr: string;
}

const HE_NUM_WORDS: Record<string, number> = {
  אחת: 1, אחד: 1, שתי: 2, שתיים: 2, שני: 2, שניים: 2,
  שלוש: 3, שלושה: 3, ארבע: 4, ארבעה: 4, חמש: 5, חמישה: 5,
  שש: 6, שישה: 6, שבע: 7, שבעה: 7, שמונה: 8, תשע: 9, תשעה: 9, עשר: 10, עשרה: 10,
};
const EN_NUM_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
};
const AR_NUM_WORDS: Record<string, number> = {
  واحد: 1, واحدة: 1, اثنان: 2, اثنتان: 2, ثلاث: 3, ثلاثة: 3, أربع: 4, أربعة: 4,
  خمس: 5, خمسة: 5, ست: 6, ستة: 6, سبع: 7, سبعة: 7, ثماني: 8, ثمانية: 8, تسع: 9, تسعة: 9, عشر: 10, عشرة: 10,
};

function parseCountToken(raw: string): number {
  const clean = raw.trim().toLowerCase();
  if (/^\d+$/.test(clean)) return parseInt(clean, 10);
  return HE_NUM_WORDS[clean] ?? EN_NUM_WORDS[clean] ?? AR_NUM_WORDS[clean] ?? 0;
}

/**
 * Detects contradictory length/structure requirements in the customer's article request
 * (e.g. "מאמר של 80 מילים בדיוק עם חמש דוגמאות של 30 מילים כל אחת").
 * Returns null when requirements are consistent; otherwise returns a clear explanation
 * asking the customer to pick one constraint instead of generating partial output.
 */
export function detectArticleContradiction(input: Pick<ArticleInput, "topic" | "business" | "audience" | "seoQuery">): ArticleContradiction | null {
  const combined = [input.topic, input.business, input.audience, input.seoQuery].filter(Boolean).join(" ").trim();
  if (!combined) return null;

  // 1. Sub-items with per-item word requirements (e.g. "חמש דוגמאות של 30 מילים כל אחת", "5 examples of 30 words each", "5 أمثلة من 30 كلمة")
  const itemCountTokens = [
    "\\d+",
    ...Object.keys(HE_NUM_WORDS),
    ...Object.keys(EN_NUM_WORDS),
    ...Object.keys(AR_NUM_WORDS),
  ].join("|");
  const itemNoun = "(?:דוגמאות|דוגמה|דוגמא|סעיפים|סעיף|חלקים|חלק|פרקים|פרק|פסקאות|פסקה|טיפים|טיפ|מקרים|מקרה|examples?|sections?|paragraphs?|parts?|tips?|cases?|أمثلة|مثال|فقرات|فقرة|أقسام|قسم)";
  const perItemRe = new RegExp(
    `(${itemCountTokens})\\s+(${itemNoun})\\s+(?:של|באורך|בנות|בני|עם|מ-?|من|of|each\\s+of|with)?\\s*(?:לפחות\\s+|כ-?\\s*|at\\s+least\\s+|أو\\s+)?(\\d+)\\s*(?:מילים|מילה|words?|كلمة|كلمات)`,
    "gi",
  );

  const perItemMatches: Array<{ count: number; noun: string; perItemWords: number; start: number; end: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = perItemRe.exec(combined)) !== null) {
    const count = parseCountToken(m[1]);
    const perItemWords = parseInt(m[3], 10);
    if (count > 0 && perItemWords > 0) {
      perItemMatches.push({ count, noun: m[2], perItemWords, start: m.index, end: m.index + m[0].length });
    }
  }

  // Strip matched per-item phrases before scanning total article word limits so "30 מילים" isn't mistaken for the article total.
  let withoutPerItem = combined;
  for (let idx = perItemMatches.length - 1; idx >= 0; idx--) {
    const seg = perItemMatches[idx];
    withoutPerItem = `${withoutPerItem.slice(0, seg.start)} ${withoutPerItem.slice(seg.end)}`;
  }

  // 2. Total article word limits (max / exact / min)
  const exactOrMaxRe = /(?:עד|בדיוק|לכל\s*היותר|מקסימום|מאמר\s+של|טקסט\s+של|אורך\s+של|של|up\s+to|max(?:imum)?|exactly|article\s+of|post\s+of|حتى|بحد\s+أقصى|بالضبط|مقال\s+من)\s*(\d+)\s*(?:מילים|מילה|words?|كلمة|كلمات)(?:\s*(?:בדיוק|בלבד|לכל\s*היותר|מקסימום|exactly|only|max|total|بالضبط|فقط))?/gi;
  const minRe = /(?:לפחות|מינימום|מעל|at\s+least|min(?:imum)?|more\s+than|على\s+الأقل|لا\s+يقل\s+عن)\s*(\d+)\s*(?:מילים|מילה|words?|كلمة|كلمات)/gi;

  const maxLimits: number[] = [];
  const exactLimits: number[] = [];
  const minLimits: number[] = [];

  while ((m = exactOrMaxRe.exec(withoutPerItem)) !== null) {
    const n = parseInt(m[1], 10);
    if (!Number.isFinite(n) || n <= 0) continue;
    const full = m[0].toLowerCase();
    // Skip if followed closely by "כל אחת/אחד/each"
    const tail = withoutPerItem.slice(m.index + m[0].length, m.index + m[0].length + 20);
    if (/^\s*(?:כל\s*(?:אחת|אחד)|לכל|each|per|لكل)/i.test(tail)) continue;
    maxLimits.push(n);
    if (/בדיוק|exactly|بالضبط/.test(full)) exactLimits.push(n);
  }
  while ((m = minRe.exec(withoutPerItem)) !== null) {
    const n = parseInt(m[1], 10);
    if (Number.isFinite(n) && n > 0) minLimits.push(n);
  }

  // Check conflicting total word limits (e.g. "עד 80 מילים" + "לפחות 200 מילים", or two different exact counts)
  const uniqueExact = [...new Set(exactLimits)];
  if (uniqueExact.length >= 2) {
    const a = uniqueExact[0];
    const b = uniqueExact[1];
    return {
      code: "conflicting_word_limits",
      message: `זוהו דרישות סותרות באורך המאמר (${a} מילים בדיוק מול ${b} מילים בדיוק). כדי שלא ייווצר תוצר חלקי, נא לבחור מגבלה אחת בלבד ולשלוח שוב.`,
      messageEn: `Conflicting article length requirements were detected (${a} words exactly vs. ${b} words exactly). Please choose only one limit and submit again.`,
      messageAr: `تم رصد متطلبات متعارضة لطول المقال (${a} كلمة بالضبط مقابل ${b} كلمة بالضبط). يرجى اختيار قيد واحد فقط وإعادة الإرسال.`,
    };
  }
  if (maxLimits.length && minLimits.length) {
    const minMax = Math.min(...maxLimits);
    const maxMin = Math.max(...minLimits);
    if (maxMin > minMax) {
      return {
        code: "conflicting_word_limits",
        message: `זוהו דרישות סותרות: ביקשת עד ${minMax} מילים וגם לפחות ${maxMin} מילים. כדי שלא ייווצר תוצר חלקי, נא לבחור מגבלה אחת בלבד ולשלוח שוב.`,
        messageEn: `Conflicting requirements detected: maximum ${minMax} words and minimum ${maxMin} words. Please choose only one limit and submit again.`,
        messageAr: `تم رصد متطلبات متعارضة: حد أقصى ${minMax} كلمة وحد أدنى ${maxMin} كلمة. يرجى اختيار قيد واحد فقط وإعادة الإرسال.`,
      };
    }
  }

  // Check totalMax vs sum of required per-item words
  if (maxLimits.length && perItemMatches.length) {
    const totalMax = Math.min(...maxLimits);
    const totalRequiredFromItems = perItemMatches.reduce((sum, item) => sum + item.count * item.perItemWords, 0);
    if (totalRequiredFromItems > totalMax) {
      const first = perItemMatches[0];
      return {
        code: "items_exceed_total_words",
        message: `זוהו דרישות סותרות: ביקשת מאמר באורך ${totalMax} מילים, אך ${first.count} ${first.noun} של ${first.perItemWords} מילים כל אחת דורשות לפחות ${totalRequiredFromItems} מילים (עוד לפני פתיחה וסיכום). לא נוצר תוצר חלקי — נא לבחור מגבלה אחת בלבד (להגדיל את אורך המאמר הכולל או לצמצם את מספר/אורך הדוגמאות) ולשלוח שוב.`,
        messageEn: `Conflicting requirements detected: you requested a ${totalMax}-word article, but ${first.count} items of ${first.perItemWords} words each require at least ${totalRequiredFromItems} words. No partial draft was created — please choose one constraint and submit again.`,
        messageAr: `تم رصد متطلبات متعارضة: طلبت مقالاً من ${totalMax} كلمة، لكن ${first.count} عناصر من ${first.perItemWords} كلمة لكل منها تتطلب ${totalRequiredFromItems} كلمة على الأقل. لم يتم إنشاء مسودة جزئية — يرجى اختيار قيد واحد فقط وإعادة الإرسال.`,
      };
    }
  }

  // 3. Explicit "without examples" combined with positive examples count
  const wantsNoExamples = /(?:בלי|ללא)\s*דוגמאות|(?:no|without)\s+examples|بدون\s+أمثلة/i.test(combined);
  const wantsPositiveExamples = perItemMatches.some((p) => /דוגמ|example|مثال|أمثلة/i.test(p.noun));
  if (wantsNoExamples && wantsPositiveExamples) {
    return {
      code: "examples_zero_and_positive",
      message: "זוהו דרישות סותרות: ביקשת גם 'בלי דוגמאות' וגם דוגמאות מפורטות. לא נוצר תוצר חלקי — נא לבחור מגבלה אחת בלבד ולשלוח שוב.",
      messageEn: "Conflicting requirements detected: you requested both 'no examples' and specific examples. Please choose one constraint and submit again.",
      messageAr: "تم رصد متطلبات متعارضة: طلبت 'بدون أمثلة' وطلبت أمثلة محددة في الوقت نفسه. يرجى اختيار قيد واحد فقط وإعادة الإرسال.",
    };
  }

  return null;
}

export function articleContradictionMessage(c: ArticleContradiction, lang?: string): string {
  if (lang === "en") return c.messageEn;
  if (lang === "ar") return c.messageAr;
  return c.message;
}

/** The customer's search phrases, one per comma / line. */
export function articleKeywords(seoQuery: string): string[] {
  return [...new Set(seoQuery.split(/[,\n،;]+/).map((k) => k.trim()).filter((k) => k.length > 1))].slice(0, 8);
}

export const ARTICLE_SYSTEM = `You are an experienced Hebrew content writer for small Israeli businesses' blogs, writing for search (SEO) and for real readers.
Rules:
- Write in natural, correct Hebrew. Use the given search phrases naturally in the title, the first paragraph and a few headings; never stuff them.
- Never invent facts, statistics, prices, dates, quotes, awards, customer names or legal claims. Give practical, general guidance instead.
- No contact details, no phone numbers, no links.
- Return JSON only: {"title": string, "intro": string, "sections": [{"heading": string, "paragraphs": [string]}], "metaDescriptions": [string, string], "socialPost": string, "imagePrompt": string}
- metaDescriptions: two different Hebrew meta descriptions, each at most 155 characters, each containing the main search phrase.
- socialPost: a short Hebrew LinkedIn / Facebook post (up to 450 characters) inviting people to read the article, with 2-3 hashtags.
- imagePrompt: an English prompt for a photographic, realistic image that fits the article, with no text, letters or logos in the image.`;

export function articlePrompt(i: ArticleInput, revisionNotes?: string[]): string {
  const niche = i.niche === "other" ? i.otherNiche : ARTICLE_NICHES.find((n) => n.value === i.niche)?.label ?? "";
  const words = ARTICLE_LENGTHS.find((l) => l.value === i.length)?.words ?? 700;
  const tone = ARTICLE_TONES.find((t) => t.value === i.tone)?.label ?? "עסקי";
  return [
    `Business field (niche): ${niche}`,
    i.business ? `About the business: ${i.business}` : "",
    `Article topic: ${i.topic}`,
    i.audience ? `Target readers: ${i.audience}` : "",
    `Search phrases the business wants to be found by: ${articleKeywords(i.seoQuery).join(" | ")}`,
    `Tone (Hebrew name): ${tone}`,
    `Length: about ${words} words in the article body, 3-5 sections.`,
    revisionRequestsBlock(revisionNotes),
  ].filter(Boolean).join("\n");
}

/** Reads the model's JSON reply (tolerates markdown fences or leading/trailing prose). */
export function parseArticleReply(raw: string, input: ArticleInput): ArticleResult {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  const jsonText = start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned;
  const d = JSON.parse(jsonText) as Record<string, unknown>;
  const sections = (Array.isArray(d.sections) ? d.sections : [])
    .map((s) => s as Record<string, unknown>)
    .map((s) => ({ heading: clip(s.heading, 200), paragraphs: (Array.isArray(s.paragraphs) ? s.paragraphs : []).map((p) => clip(p, 3000)).filter(Boolean) }))
    .filter((s) => s.heading || s.paragraphs.length)
    .slice(0, 12);
  const metas = (Array.isArray(d.metaDescriptions) ? d.metaDescriptions : []).map((m) => clip(m, 170)).filter(Boolean);
  const title = clip(d.title, 200);
  if (!title || !sections.length) throw new Error("article reply is missing the title or the body");
  return {
    title,
    intro: clip(d.intro, 3000),
    sections,
    metaDescriptions: [metas[0] ?? "", metas[1] ?? metas[0] ?? ""],
    socialPost: clip(d.socialPost, 700),
    imagePrompt: clip(d.imagePrompt, 600),
    keywords: articleKeywords(input.seoQuery),
  };
}

/** Local QA only (DOC_AI_FIXTURE): a reply in Claude's format built from the form, so the views and files can be checked without a key. */
export function articleFixture(i: ArticleInput): string {
  const k = articleKeywords(i.seoQuery);
  const main = k[0] ?? i.topic;
  return JSON.stringify({
    title: `${i.topic}: מה חשוב לדעת (${main})`,
    intro: `(בדיקה מקומית) פתיח לדוגמה על ${i.topic}. מי שמחפש ${main} ימצא כאן הסבר מסודר.`,
    sections: [
      { heading: `למה ${main} חשוב`, paragraphs: [`(בדיקה מקומית) פסקה לדוגמה שמסבירה את הנושא ומזכירה ${k.join(", ")}.`] },
      { heading: "איך מתחילים", paragraphs: ["(בדיקה מקומית) צעד ראשון, צעד שני וצעד שלישי, בלי מספרים מומצאים."] },
      { heading: "לסיכום", paragraphs: [`(בדיקה מקומית) סיכום קצר על ${i.topic}.`] },
    ],
    metaDescriptions: [`(בדיקה) ${main}: מדריך קצר על ${i.topic}.`, `(בדיקה) כל מה שצריך לדעת על ${main}.`],
    socialPost: `(בדיקה מקומית) מאמר חדש על ${i.topic} #${main.replace(/\s+/g, "_")}`,
    imagePrompt: "A realistic photo of a small business owner at work, warm natural light, no text",
  });
}

/* ───────────── HTML ───────────── */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Escapes the text and marks every occurrence of the customer's search phrases. */
export function highlightKeywords(text: string, keywords: string[]): string {
  const safe = esc(text);
  const ks = keywords.map(esc).filter(Boolean).sort((a, b) => b.length - a.length);
  if (!ks.length) return safe;
  const re = new RegExp(ks.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
  return safe.replace(re, (m) => `<mark class="ar-kw">${m}</mark>`);
}

export const ARTICLE_CSS = `
.ar-kw{background:#F3E3B5;color:inherit;border-radius:3px;padding:0 .1rem}
.ar-img{width:100%;height:auto;border-radius:10px;margin:.5rem 0 1.25rem;border:1px solid #E8DFD2}
.ar-box{margin-top:1.5rem;padding:1rem 1.1rem;border-radius:.8rem;background:#F3EBDD;border:1px solid #E8DFD2}
.ar-box h2{font-size:1rem;font-weight:900;margin:0 0 .5rem}
.ar-box p{margin:.35rem 0}
.ar-kws{display:flex;flex-wrap:wrap;gap:.35rem;margin:0 0 1rem}
.ar-kws span{background:#F3E3B5;border-radius:999px;padding:.05rem .6rem;font-size:.85rem;font-weight:700}
.ar-doc h2{font-size:1.1rem;font-weight:900;margin:1.4rem 0 .4rem}
`;

/** The article body: keyword chips, optional image, title, intro, sections (keywords marked). */
export function articleBodyHtml(a: ArticleResult, opts: { imageSrc?: string; sectionsLimit?: number } = {}): string {
  const sections = a.sections.slice(0, opts.sectionsLimit ?? a.sections.length);
  return `<div class="ag-doc ar-doc">
  <h1>${highlightKeywords(a.title, a.keywords)}</h1>
  <div class="ar-kws" aria-label="ביטויי החיפוש">${a.keywords.map((k) => `<span>${esc(k)}</span>`).join("")}</div>
  ${opts.imageSrc ? `<img class="ar-img" data-doc-image src="${esc(opts.imageSrc)}" alt="${esc(a.title)}">` : ""}
  ${a.intro ? `<p>${highlightKeywords(a.intro, a.keywords)}</p>` : ""}
  ${sections.map((s) => `${s.heading ? `<h2>${highlightKeywords(s.heading, a.keywords)}</h2>` : ""}${s.paragraphs.map((p) => `<p>${highlightKeywords(p, a.keywords)}</p>`).join("")}`).join("")}
</div>`;
}

/** The extras delivered with every article. */
export function articleExtrasHtml(a: ArticleResult): string {
  return `<div class="ar-box"><h2>2 תיאורי מטא (Meta Description)</h2>${a.metaDescriptions.map((m, i) => `<p><strong>${i + 1}.</strong> ${esc(m)} <small>(${m.length} תווים)</small></p>`).join("")}</div>
<div class="ar-box"><h2>פוסט קצר ללינקדאין / פייסבוק</h2><p>${esc(a.socialPost).replace(/\n/g, "<br>")}</p></div>`;
}

/** Full page for the secure delivery link. */
export function articlePageHtml(a: ArticleResult, opts: { imageSrc?: string; imageHref?: string } = {}): string {
  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(a.title)}</title>
<style>body{margin:0;background:#F3EBDD}main{max-width:820px;margin:24px auto;background:#fff;border:1px solid #E8DFD2;border-radius:12px;padding:2.2rem 2rem}${AGREEMENT_DOC_CSS}${ARTICLE_CSS}@media print{body{background:#fff}main{border:0;margin:0;padding:1.5cm}.ar-kw{background:none}}</style></head>
<body><main>${opts.imageHref ? `<p style="text-align:center;margin:0 0 1rem"><a href="${esc(opts.imageHref)}" download style="display:inline-block;border-radius:999px;padding:8px 18px;font-weight:800;background:#1A52A6;color:#fff;text-decoration:none">🖼️ הורדת התמונה</a></p>` : ""}
${articleBodyHtml(a, { imageSrc: opts.imageSrc })}
${articleExtrasHtml(a)}
</main></body></html>`;
}

/** Local QA only: a placeholder image (SVG in the palette) standing in for the AI image. */
export function articleFixtureImageSvg(title: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="576" viewBox="0 0 1024 576"><rect width="1024" height="576" fill="#F3EBDD"/><rect x="48" y="48" width="928" height="480" rx="28" fill="#fff" stroke="#E8DFD2" stroke-width="4"/><circle cx="512" cy="250" r="90" fill="#1A52A6" opacity=".85"/><text x="512" y="430" font-family="Arial" font-size="34" text-anchor="middle" fill="#2E2118">(בדיקה מקומית) ${esc(title).slice(0, 60)}</text></svg>`;
}
