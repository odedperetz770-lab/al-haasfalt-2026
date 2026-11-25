/**
 * Form-label translation for the document-language selector (he | ar | bi).
 *
 * The key is the Hebrew text itself (one DOM text node, whitespace collapsed), so there is no
 * he.json / bilingual.json: Hebrew is the page, Arabic comes from ar.json (plus the agreement
 * and letter labels that already exist), and the bilingual form is composed from both, which
 * means a key can never be missing in one language only.
 *
 * Everything here is DOM-independent so it can be tested on fake nodes. doc-ui.ts does the DOM.
 * Arabic wording is machine-drafted and listed in docs/x3/stage-1-machine-translations.md.
 */
import arJson from "./ar.json";
import { withEmojiFreeKeys } from "../lib/ar-dict.ts";

export type DocLang = "he" | "ar" | "bi";

const has = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

/** One Hebrew text node, whitespace collapsed: the form of every key. */
export const norm = (s: string): string => s.replace(/\s+/g, " ").trim();

/** Page-level language value -> one of the three; anything else (en, empty) is Hebrew. */
export function asDocLang(v: unknown): DocLang {
  return v === "ar" || v === "bi" ? v : "he";
}

/**
 * The dictionary: `extras` (e.g. the agreement / letter field labels, already mapped to their Hebrew
 * label) first, then ar.json on top, so ar.json wins. Keys that start or end with an emoji also get an
 * emoji-free twin, because the build turns emoji into icons.
 */
export function buildAr(extras: Array<Record<string, string>> = []): Record<string, string> {
  const out: Record<string, string> = {};
  for (const e of extras) for (const [k, v] of Object.entries(e)) out[norm(k)] = v;
  for (const [k, v] of Object.entries(arJson as Record<string, string>)) out[norm(k)] = v;
  return withEmojiFreeKeys(out);
}

export const AR: Record<string, string> = buildAr();

/** Arabic for one Hebrew text; a trailing required-mark " *" is kept. null when there is none. */
export function lookup(text: string, dict: Record<string, string> = AR): string | null {
  const k = norm(text);
  if (!k) return null;
  if (has(dict, k)) return dict[k];
  const m = k.match(/^(.*\S)\s*\*$/);
  if (m && has(dict, m[1])) return `${dict[m[1]]} *`;
  return null;
}

/**
 * he: the Hebrew; ar: the Arabic (the Hebrew when there is none); bi: "<he> / <ar>".
 * Always the plain-text form (placeholders, aria-label, title).
 */
export function t(he: string, lang: DocLang, dict: Record<string, string> = AR): string {
  if (lang === "he") return he;
  const ar = lookup(he, dict);
  if (ar === null) return he;
  return lang === "ar" ? ar : composeBi(norm(he), ar).flat;
}

const MARK = /\s*\*$/;

/** "שם מלא *" + "الاسم الكامل *" -> "שם מלא / الاسم الكامل *": the required mark once, at the end. */
export function composeBi(he: string, ar: string): { heBase: string; arBase: string; mark: string; flat: string } {
  const mark = MARK.test(he) && MARK.test(ar) ? " *" : "";
  const heBase = mark ? he.replace(MARK, "") : he;
  const arBase = mark ? ar.replace(MARK, "") : ar;
  return { heBase, arBase, mark, flat: `${heBase} / ${arBase}${mark}` };
}

export interface Segment {
  text: string;
  /** Digits, Latin terms, ₪ and dates: rendered inside <bdi> so they keep their own direction. */
  iso: boolean;
}

// 12,400 ₪ | 3.11.2026 | 39,900 | A4 | B2B | P&L | (₪) -> one run each. Trailing punctuation is left out.
const ISO = /\d[\d.,/]*\s?₪|[A-Za-z0-9₪$€%](?:[A-Za-z0-9₪$€%.,:/&+\-@#_]*[A-Za-z0-9₪$€%])?/g;

/** Splits a text into plain runs and runs to isolate (digits / Latin / ₪ / dates). */
export function isolateSegments(text: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(ISO)) {
    const i = m.index ?? 0;
    if (i > last) out.push({ text: text.slice(last, i), iso: false });
    out.push({ text: m[0], iso: true });
    last = i + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), iso: false });
  return out;
}

/** The same isolation for plain-text attributes: Unicode first-strong isolates around each run. */
export function isolateFlat(text: string): string {
  return isolateSegments(text).map((s) => (s.iso ? `⁨${s.text}⁩` : s.text)).join("");
}

/** What to do with one text node. */
export interface Plan {
  lang: "ar" | "bi";
  /** Whitespace kept around the text. */
  lead: string;
  trail: string;
  /** The Hebrew, collapsed. */
  he: string;
  ar: string;
  /** Bilingual parts: the required mark " *" is shown once, after the Arabic. */
  heBase: string;
  arBase: string;
  mark: string;
  /** The plain-text result (also what the fake nodes get in tests). */
  flat: string;
}

/** null when the node is not translated (no Hebrew entry, language he, or nothing changes). */
export function planText(raw: string, lang: DocLang, dict: Record<string, string> = AR): Plan | null {
  if (lang === "he") return null;
  const ar = lookup(raw, dict);
  if (ar === null) return null;
  const he = norm(raw);
  if (ar === he) return null;
  const lead = raw.match(/^\s*/)?.[0] ?? "";
  const trail = raw.match(/\s*$/)?.[0] ?? "";
  const bi = composeBi(he, ar);
  const flat = lang === "ar" ? ar : bi.flat;
  return { lang, lead, trail, he, ar, heBase: bi.heBase, arBase: bi.arBase, mark: bi.mark, flat };
}

/** A node that has been swapped, with what is needed to put it back. */
export interface Swapped<N> {
  node: N;
  /** The original nodeValue, whitespace included. */
  orig: string;
  /** Whatever replace() returned (the DOM layer puts its span here). */
  handle: unknown;
}

export interface TextLike {
  nodeValue: string | null;
}

/** Default swap for fake nodes: write the flat text into the node itself. */
export function flatReplace<N extends TextLike>(node: N, plan: Plan): unknown {
  node.nodeValue = plan.lead + plan.flat + plan.trail;
  return node;
}

export function flatUndo<N extends TextLike>(rec: Swapped<N>): void {
  rec.node.nodeValue = rec.orig;
}

/**
 * Swaps every node that has an entry. Call restoreNodes() first when changing language, so the
 * Hebrew is always read from the original text. Nodes whose text is already the result are skipped.
 */
export function applyNodes<N extends TextLike>(
  nodes: N[],
  lang: DocLang,
  store: Swapped<N>[],
  dict: Record<string, string> = AR,
  replace: (node: N, plan: Plan) => unknown = flatReplace,
): number {
  let n = 0;
  for (const node of nodes) {
    const raw = node.nodeValue ?? "";
    const plan = planText(raw, lang, dict);
    if (!plan) continue;
    store.push({ node, orig: raw, handle: replace(node, plan) });
    n++;
  }
  return n;
}

/** Puts everything back, newest first, and empties the store. */
export function restoreNodes<N extends TextLike>(store: Swapped<N>[], undo: (rec: Swapped<N>) => void = flatUndo): number {
  const n = store.length;
  for (let i = store.length - 1; i >= 0; i--) undo(store[i]);
  store.length = 0;
  return n;
}

/** Attributes that carry visible text. */
export const TEXT_ATTRS = ["placeholder", "aria-label", "title"] as const;
