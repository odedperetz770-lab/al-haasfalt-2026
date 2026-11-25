/**
 * Every document kind of "כל מסמך ומסמך" in one place, for the worker: module A
 * (documents-agreements.ts), module B (documents-letters.ts), module C
 * (documents-proofread.ts) and module D (documents-articles.ts). All of them are one
 * service type (doc_document); the kind is stored in the request's payload.
 */
import { AGREEMENTS, documentPageHtml, isAgreementKind, renderAgreement, sanitizeAgreementValues, type AgreementKind } from "./documents-agreements";
import { LETTERS, isLetterKind, renderLetter, riskAlerts, sanitizeLetterValues, type LetterKind } from "./documents-letters";
import { proofreadPageHtml, type ProofreadResult } from "./documents-proofread";
import { articlePageHtml, type ArticleResult } from "./documents-articles";
import { SIGNATURE_CSS, photoAnnexHtml, signatureBoxHtml, type SignerInfo } from "./documents-signature";
import { upsellHtml } from "./documents-upsells";
import type { Values } from "../data/document-formats";

/** Kinds whose content is written by the AI at intake (stored in the payload, not rebuilt from fields). */
export type GeneratedKind = "proofread" | "article";
export type DocKind = AgreementKind | LetterKind | GeneratedKind;

const GENERATED_LABELS: Record<GeneratedKind, string> = {
  proofread: "הגהה וליטוש ניסוחים",
  article: "מאמר לבלוג לפי נישה",
};

/** An image stored with the order (see storeDocImage in the worker). */
export interface StoredDocImage { key: string; mime: string; role: "article" | "selfie" | "signature" | "annex"; caption?: string }

export function isGeneratedKind(v: unknown): v is GeneratedKind {
  return typeof v === "string" && v in GENERATED_LABELS;
}

export function isDocKind(v: unknown): v is DocKind {
  return isAgreementKind(v) || isLetterKind(v) || isGeneratedKind(v);
}

export function docLabel(kind: DocKind): string {
  if (isAgreementKind(kind)) return AGREEMENTS[kind].label;
  if (isLetterKind(kind)) return LETTERS[kind].label;
  return GENERATED_LABELS[kind];
}

/** Form-built kinds only: generated kinds have their own intake endpoint. */
export function sanitizeDocValues(kind: AgreementKind | LetterKind, raw: unknown): { values: Values; missing: string[] } {
  return isAgreementKind(kind) ? sanitizeAgreementValues(kind, raw) : sanitizeLetterValues(kind, raw);
}

/**
 * Full HTML page for the secure delivery link. Generated kinds read their stored
 * result from the payload; stored images are addressed as `${imageBase}${n}`.
 * `screenPanelHtml` (the free-revision counter) is screen-only, like the upsell block.
 */
export function docDocumentHtml(kind: DocKind, values: Values, payload: Record<string, unknown> = {}, imageBase = "", screenPanelHtml = ""): string {
  // Every delivered page ends with the related documents (left out of the Word / PDF files).
  const page = pageHtml(kind, values, payload, imageBase);
  const i = page.lastIndexOf("</main>");
  return i < 0 ? page : page.slice(0, i) + screenPanelHtml + upsellHtml(kind) + page.slice(i);
}

function pageHtml(kind: DocKind, values: Values, payload: Record<string, unknown>, imageBase: string): string {
  const images = (Array.isArray(payload.docImages) ? payload.docImages : []) as StoredDocImage[];
  const imageAt = (role: StoredDocImage["role"]) => {
    const n = images.findIndex((i) => i.role === role);
    return n < 0 || !imageBase ? undefined : `${imageBase}${n}`;
  };
  if (isAgreementKind(kind)) {
    // Module A: the optional verification box and the numbered photo annex follow the contract.
    const signer = payload.signer as SignerInfo | undefined;
    const at = (n: number) => (imageBase ? `${imageBase}${n}` : "");
    const annex = images.map((img, n) => (img.role === "annex" ? at(n) : "")).filter(Boolean);
    const html = [
      signer ? signatureBoxHtml(signer, { selfie: imageAt("selfie"), drawing: imageAt("signature") }) : "",
      photoAnnexHtml(annex),
    ].join("");
    return documentPageHtml(renderAgreement(kind, values), html ? { html, css: SIGNATURE_CSS } : {});
  }
  if (isLetterKind(kind)) return documentPageHtml(renderLetter(kind, values));
  if (kind === "article") {
    const src = imageAt("article");
    return articlePageHtml(payload.article as ArticleResult, { imageSrc: src, imageHref: src });
  }
  return proofreadPageHtml(payload.proofread as ProofreadResult);
}

/** What the risk alert reported, kept with the order so Oded sees it when he reviews. */
export function docRiskFlags(kind: DocKind, values: Values): string[] {
  return isLetterKind(kind) ? riskAlerts(kind, values).map((a) => a.message) : [];
}
