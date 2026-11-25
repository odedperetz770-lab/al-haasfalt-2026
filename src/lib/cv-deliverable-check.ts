/**
 * Last check before a CV is delivered (22.11.2026). Pure: no D1, R2, AI or network.
 *
 * It strengthens what the delivery already does (verifyCvLanguageIntegrity, stripInventions):
 * - restoreCvOmissions: a job, an education line or the languages the customer gave and the tailoring dropped
 *   come back from the customer's own data (nothing is generated; same language only).
 * - checkCvContent: the CV that will be rendered still has the customer's name and contact details, no
 *   placeholders, no duplicates and no impossible dates.
 * - checkCvPdf / checkCvDocx: the files themselves (not the text before them): a real PDF with pages, a real Word
 *   file whose text has the name, employers and roles.
 * A failure throws in the caller, which uses the existing handling (deferred-job retries and the ops alert for
 * cv_polish; the "production failed, try again" answer and the ops alert for cv_custom). Nothing is delivered quietly.
 */
import type { CvData, CvWork } from "./cv-model";

export interface CvCheckIssue {
  code: "no_name" | "contact_mismatch" | "placeholder" | "duplicate" | "date_order" | "pdf_invalid" | "pdf_pages" | "docx_invalid" | "docx_missing_text";
  detail: string;
}

const PLACEHOLDER = /\[__\]|\{\{|\}\}|\bTODO\b|lorem ipsum|\bundefined\b|\bnull\b|\bNaN\b|\bX{3,}\b|<\/?[a-z][^>]*>/i;
const norm = (s: string | undefined) => (s ?? "").normalize("NFKC").toLowerCase().replace(/[‎‏‪-‮⁦-⁩]/g, "").replace(/\s+/g, " ").trim();
const digits = (s: string | undefined) => (s ?? "").replace(/\D/g, "").replace(/^972/, "0");
const ym = (d: string | undefined) => {
  const m = /^(\d{4})(?:-(\d{1,2}))?$/.exec((d ?? "").trim());
  return m ? Number(m[1]) * 12 + (m[2] ? Number(m[2]) - 1 : 0) : null;
};

/** Every string a customer could see, with where it came from (the photo data URL is skipped). */
function texts(cv: CvData): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  const add = (where: string, v: unknown) => { if (typeof v === "string" && v.trim()) out.push([where, v]); };
  const b = cv.basics;
  for (const k of ["name", "label", "email", "phone", "location", "url", "summary"] as const) add(`basics.${k}`, b[k]);
  cv.work.forEach((w, i) => {
    for (const k of ["name", "position", "location", "startDate", "endDate", "summary"] as const) add(`work[${i}].${k}`, w[k]);
    w.highlights.forEach((h, j) => add(`work[${i}].highlights[${j}]`, h));
  });
  cv.education.forEach((e, i) => { for (const k of ["institution", "studyType", "area", "startDate", "endDate"] as const) add(`education[${i}].${k}`, e[k]); });
  cv.skills.forEach((s, i) => add(`skills[${i}]`, s));
  cv.tools?.forEach((s, i) => add(`tools[${i}]`, s));
  cv.languages?.forEach((l, i) => { add(`languages[${i}].language`, l.language); add(`languages[${i}].fluency`, l.fluency); });
  add("service", cv.service);
  cv.extras?.forEach((s, i) => add(`extras[${i}]`, s));
  cv.achievements?.forEach((s, i) => add(`achievements[${i}]`, s));
  cv.keyAchievements?.forEach((k, i) => { add(`keyAchievements[${i}].value`, k.value); add(`keyAchievements[${i}].label`, k.label); });
  return out;
}

const sameJob = (a: CvWork, b: CvWork) => a.startDate.slice(0, 4) === b.startDate.slice(0, 4) && norm(a.name) === norm(b.name);

/**
 * Puts back what the customer gave and the tailored / structured CV lost (same language only; a translation is
 * checked by verifyCvLanguageIntegrity). Jobs are matched like stripInventions does (start year), plus the employer.
 */
export function restoreCvOmissions(original: CvData, cv: CvData): { cv: CvData; restored: string[] } {
  const out: CvData = structuredClone(cv);
  const restored: string[] = [];
  if (original.lang !== cv.lang) return { cv: out, restored };
  for (const o of original.work) {
    const present = out.work.some((w) => sameJob(w, o) || (w.startDate.slice(0, 4) === o.startDate.slice(0, 4) && norm(w.position) === norm(o.position)));
    if (!present) { out.work.push(structuredClone(o)); restored.push(`work: ${o.position} · ${o.name}`); }
  }
  // Newest first, as the templates expect (a current role, without an end date, first).
  out.work.sort((a, b) => (ym(b.endDate) ?? 1e9) - (ym(a.endDate) ?? 1e9) || (ym(b.startDate) ?? 0) - (ym(a.startDate) ?? 0));
  for (const e of original.education) {
    if (!out.education.some((x) => norm(x.institution) === norm(e.institution))) { out.education.push(structuredClone(e)); restored.push(`education: ${e.institution}`); }
  }
  if (original.languages?.length && !out.languages?.length) { out.languages = structuredClone(original.languages); restored.push("languages"); }
  if (original.service && !out.service) { out.service = original.service; restored.push("service"); }
  return { cv: out, restored };
}

/** The CV object about to be rendered. `contact` is what the customer typed in the order form. */
export function checkCvContent(cv: CvData, contact: { name?: string | null; email?: string | null; phone?: string | null } = {}, now = new Date()): CvCheckIssue[] {
  const issues: CvCheckIssue[] = [];
  const pages = [cv, ...(cv.bilingualPartner ? [cv.bilingualPartner] : [])];
  for (const page of pages) {
    const tag = page === cv ? "" : `[${page.lang}] `;
    if (!page.basics.name?.trim()) issues.push({ code: "no_name", detail: `${tag}no name` });
    if (contact.email && norm(page.basics.email) !== norm(contact.email)) issues.push({ code: "contact_mismatch", detail: `${tag}email differs from the order` });
    if (contact.phone && digits(page.basics.phone) !== digits(contact.phone)) issues.push({ code: "contact_mismatch", detail: `${tag}phone differs from the order` });
    for (const [where, v] of texts(page)) if (PLACEHOLDER.test(v)) issues.push({ code: "placeholder", detail: `${tag}${where}: ${v.slice(0, 60)}` });
    // Duplicates: the same job twice, the same line twice in a job, the same skill twice.
    page.work.forEach((w, i) => {
      if (page.work.findIndex((x) => sameJob(x, w) && norm(x.position) === norm(w.position)) !== i) issues.push({ code: "duplicate", detail: `${tag}job twice: ${w.position} · ${w.name}` });
      const seen = new Set<string>();
      for (const h of w.highlights) { const k = norm(h); if (k && seen.has(k)) issues.push({ code: "duplicate", detail: `${tag}line twice in ${w.name}: ${h.slice(0, 50)}` }); seen.add(k); }
    });
    const skills = page.skills.map(norm).filter(Boolean);
    if (new Set(skills).size !== skills.length) issues.push({ code: "duplicate", detail: `${tag}a skill appears twice` });
    // Dates: end before start, or a start after next month.
    const nowYm = now.getUTCFullYear() * 12 + now.getUTCMonth() + 1;
    for (const w of page.work) {
      const s = ym(w.startDate), e = ym(w.endDate);
      if (s !== null && e !== null && e < s) issues.push({ code: "date_order", detail: `${tag}${w.name}: ends before it starts` });
      if (s !== null && s > nowYm) issues.push({ code: "date_order", detail: `${tag}${w.name}: starts in the future` });
    }
    for (const ed of page.education) {
      const s = ym(ed.startDate), e = ym(ed.endDate);
      if (s !== null && e !== null && e < s) issues.push({ code: "date_order", detail: `${tag}${ed.institution}: ends before it starts` });
    }
  }
  return issues;
}

/** A real PDF: header, end marker, sane size, 1..maxPages pages. */
export function checkCvPdf(bytes: Uint8Array | null | undefined, maxPages: number): CvCheckIssue[] {
  if (!bytes || bytes.byteLength < 2000) return [{ code: "pdf_invalid", detail: `PDF missing or too small (${bytes?.byteLength ?? 0} bytes)` }];
  const head = String.fromCharCode(...bytes.subarray(0, 5));
  const tail = String.fromCharCode(...bytes.subarray(Math.max(0, bytes.byteLength - 1024)));
  if (head !== "%PDF-" || !tail.includes("%%EOF")) return [{ code: "pdf_invalid", detail: "not a complete PDF file" }];
  let latin = "";
  for (let i = 0; i < bytes.byteLength; i += 0x8000) latin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const pages = (latin.match(/\/Type\s*\/Page(?!s)/g) || []).length;
  if (pages < 1 || pages > maxPages) return [{ code: "pdf_pages", detail: `${pages} pages (expected 1-${maxPages})` }];
  return [];
}

/** Text of word/document.xml, decoded. `unzip` is injected (JSZip in the worker and in tests). */
export async function docxText(bytes: Uint8Array, unzip: (b: Uint8Array) => Promise<{ file(name: string): { async(t: "string"): Promise<string> } | null }>): Promise<string | null> {
  try {
    const zip = await unzip(bytes);
    const xml = await zip.file("word/document.xml")?.async("string");
    if (!xml) return null;
    return [...xml.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)]
      .map((m) => m[1].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&"))
      .join(" ");
  } catch {
    return null;
  }
}

/** The Word file opens and carries the name, every employer and every role (main CV and bilingual partner). */
export async function checkCvDocx(bytes: Uint8Array | null | undefined, cv: CvData, unzip: Parameters<typeof docxText>[1]): Promise<CvCheckIssue[]> {
  if (!bytes || bytes.byteLength < 1000 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) return [{ code: "docx_invalid", detail: "Word file missing or not a zip" }];
  const text = await docxText(bytes, unzip);
  if (text === null) return [{ code: "docx_invalid", detail: "Word file has no readable document" }];
  const all = norm(text);
  const missing: string[] = [];
  for (const page of [cv, ...(cv.bilingualPartner ? [cv.bilingualPartner] : [])]) {
    for (const v of [page.basics.name, ...page.work.flatMap((w) => [w.name, w.position])]) if (v?.trim() && !all.includes(norm(v))) missing.push(v.slice(0, 40));
  }
  return missing.length ? [{ code: "docx_missing_text", detail: `not in the Word file: ${missing.join(" | ")}` }] : [];
}

export const describeIssues = (issues: CvCheckIssue[]) => issues.map((i) => `${i.code}: ${i.detail}`).join("; ").slice(0, 600);
