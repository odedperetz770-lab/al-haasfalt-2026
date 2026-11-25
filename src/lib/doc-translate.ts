/**
 * Delivered documents in the language the customer chose (Hebrew, Arabic, or Hebrew then Arabic).
 *
 * Every service still writes its document in Hebrew, with its own checks. The Arabic version is a
 * translation of that finished document, text node by text node, so the layout, the numbering and
 * the facts stay exactly the same and nothing is added. Translations are cached per request, so a
 * document is translated once, not on every view.
 */
import type { DocumentLanguage } from "./doc-language";

const HEBREW = /\p{Script=Hebrew}/u;
const SKIP_BLOCK = /^<(script|style|noscript|svg)\b/i;

/** Text nodes of the body that carry Hebrew, in document order, without duplicates. */
export function extractSegments(html: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  forEachTextNode(bodyOf(html), (text) => {
    const t = decodeEntities(text).replace(/\s+/g, " ").trim();
    if (t && HEBREW.test(t) && !seen.has(t)) {
      seen.add(t);
      out.push(t);
    }
    return text;
  });
  return out;
}

/** Replaces each translated text node, keeping the whitespace around it. */
export function applyTranslations(html: string, map: Map<string, string>): string {
  const { before, body, after } = splitBody(html);
  const translated = forEachTextNode(body, (text) => {
    const key = decodeEntities(text).replace(/\s+/g, " ").trim();
    const ar = key ? map.get(key) : undefined;
    if (!ar) return text;
    const lead = text.match(/^\s*/)?.[0] ?? "";
    const trail = text.match(/\s*$/)?.[0] ?? "";
    return lead + escapeText(ar) + trail;
  });
  return before + translated + after;
}

/**
 * The document in the chosen language. Arabic: the translated page. Bilingual: the Hebrew page,
 * then the Arabic one from a new printed page. `fontCss` adds an Arabic font (the PDF printer has none).
 */
export function localizeDocumentHtml(heHtml: string, lang: DocumentLanguage, map: Map<string, string>, fontCss: string): string {
  if (lang === "he") return heHtml;
  const arHtml = applyTranslations(heHtml, map);
  const style = `<style>${fontCss}\n[lang="ar"],[lang="ar"] *{font-family:"Noto Sans Arabic","Heebo",Arial,sans-serif}.doc-lang-break{break-before:page;page-break-before:always;margin-top:32px;border-top:2px dashed #cbd5e1}</style>`;
  if (lang === "ar") {
    const withLang = setHtmlLang(arHtml, "ar");
    return injectHead(withLang.replace(/<body([^>]*)>/i, '<body$1 lang="ar">'), style);
  }
  const he = splitBody(heHtml);
  const ar = splitBody(arHtml);
  const both = `${he.body}<section class="doc-lang-break" lang="ar" dir="rtl">${ar.body}</section>`;
  return injectHead(he.before + both + he.after, style);
}

/** Splits the segments into requests of a manageable size for one translation call each. */
export function batchSegments(segments: string[], maxChars = 9000, maxItems = 80): string[][] {
  const batches: string[][] = [];
  let cur: string[] = [];
  let size = 0;
  for (const s of segments) {
    if (cur.length && (size + s.length > maxChars || cur.length >= maxItems)) {
      batches.push(cur);
      cur = [];
      size = 0;
    }
    cur.push(s);
    size += s.length;
  }
  if (cur.length) batches.push(cur);
  return batches;
}

export const TRANSLATION_SYSTEM = [
  "You translate finished Israeli legal and employment documents from Hebrew into formal Modern Standard Arabic, as used in Israeli courts and by Arab citizens of Israel.",
  "Translate only. Do not add, remove, soften, strengthen or explain anything; do not add facts, claims, amounts, dates or legal arguments.",
  "Keep exactly as written: names of people and companies, numbers, amounts, ₪, dates, ID and case numbers, phone numbers, e-mail addresses, URLs and Latin text.",
  "Use the standard Arabic legal terms: כתב תביעה = لائحة دعوى, כתב הגנה = لائحة دفاع, התובע = المدعي, הנתבע = المدعى عليه, בית משפט לתביעות קטנות = محكمة المطالبات الصغيرة, בית הדין לעבודה = محكمة العمل.",
  "The brand name \"על האספלט\" stays in Hebrew.",
  "Each input item is one fragment of a page; a fragment may be part of a sentence. Translate each fragment on its own, keep its meaning and leave leading or trailing punctuation in place.",
  "Reply with JSON only: {\"items\": [...]} with exactly one translation per input item, in the same order.",
].join("\n");

export function translationPrompt(batch: string[]): string {
  return `Translate these ${batch.length} fragments:\n${JSON.stringify({ items: batch })}`;
}

/** Reads the model's reply; null when it does not have one translation per fragment. */
export function parseTranslationReply(text: string, batch: string[]): string[] | null {
  try {
    const items = (JSON.parse(text) as { items?: unknown }).items;
    if (!Array.isArray(items) || items.length !== batch.length) return null;
    const out = items.map((x) => (typeof x === "string" ? x.trim() : ""));
    return out.every(Boolean) ? out : null;
  } catch {
    return null;
  }
}

/* ------------------------------- helpers -------------------------------- */

function splitBody(html: string): { before: string; body: string; after: string } {
  const open = html.match(/<body[^>]*>/i);
  const closeAt = html.search(/<\/body>/i);
  if (!open || open.index === undefined || closeAt < 0) return { before: "", body: html, after: "" };
  const start = open.index + open[0].length;
  return { before: html.slice(0, start), body: html.slice(start, closeAt), after: html.slice(closeAt) };
}

function bodyOf(html: string): string {
  return splitBody(html).body;
}

/** Walks text between tags, skipping script/style/svg contents; `fn` returns the replacement text. */
function forEachTextNode(fragment: string, fn: (text: string) => string): string {
  const parts = fragment.split(/(<[^>]+>)/);
  let skip: string | null = null;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p.startsWith("<")) {
      if (skip) {
        if (new RegExp(`^</${skip}\\b`, "i").test(p)) skip = null;
      } else {
        const m = p.match(SKIP_BLOCK);
        if (m && !p.endsWith("/>")) skip = m[1].toLowerCase();
      }
      continue;
    }
    if (!skip && p) parts[i] = fn(p);
  }
  return parts.join("");
}

function setHtmlLang(html: string, lang: string): string {
  return /<html\b[^>]*\blang=/i.test(html)
    ? html.replace(/(<html\b[^>]*\blang=")[^"]*(")/i, `$1${lang}$2`)
    : html.replace(/<html\b/i, `<html lang="${lang}"`);
}

function injectHead(html: string, css: string): string {
  return /<\/head>/i.test(html) ? html.replace(/<\/head>/i, `${css}</head>`) : css + html;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&amp;/g, "&");
}

/** Escapes for HTML text, leaving entities the source already had (e.g. &larr;) as they are. */
function escapeText(s: string): string {
  return s.replace(/&(?![a-z][a-z0-9]*;|#\d+;|#x[0-9a-f]+;)/gi, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
