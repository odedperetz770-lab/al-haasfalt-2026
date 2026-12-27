/**
 * Upsells of "כל מסמך ומסמך": after a document, the related document, at its own price. Same
 * shape as the site's cross-sell offers (CrossSellOffer). Shown on the delivery
 * page (inside a <form> block, which the Word / PDF engine leaves out of the files)
 * and on each form page once the details were sent.
 */
import { priceLabel, type PriceId } from "../config/prices";
import type { CrossSellOffer } from "./cross-sell-types";
import { AGREEMENTS, isAgreementKind } from "./documents-agreements";
import { LETTERS, isLetterKind } from "./documents-letters";
import type { DocKind } from "./documents-registry";

const NEXT: Record<DocKind, DocKind[]> = {
  lease: ["nda", "mou"],
  mou: ["lease", "nda"],
  nda: ["conditions", "mou"],
  "power-of-attorney": ["undertaking", "guarantee"],
  undertaking: ["guarantee", "demand"],
  "independent-contractor": ["nda", "mou"],
  "vaad-bayit-committee": ["vaad-bayit-bank", "undertaking"],
  "vaad-bayit-bank": ["vaad-bayit-committee", "power-of-attorney"],
  guarantee: ["undertaking", "lease"],
  demand: ["proofread"],
  hearing: ["termination"],
  termination: ["conditions"],
  conditions: ["nda", "hearing"],
  proofread: ["article"],
  article: ["proofread"],
};

const GENERATED: Record<"proofread" | "article", { label: string; href: string; short: string }> = {
  proofread: { label: "הגהה וליטוש ניסוחים", href: "/documents/proofreading/", short: "טקסט מתוקן, עם פירוט של כל תיקון." },
  article: { label: "מחולל מאמרים לבלוג לפי נישה", href: "/documents/articles/", short: "מאמר לבלוג לפי מה שהלקוחות מחפשים בגוגל." },
};

function info(kind: DocKind): { label: string; href: string; short: string } {
  if (isAgreementKind(kind)) return { label: AGREEMENTS[kind].label, href: `/documents/agreements/${AGREEMENTS[kind].slug}/`, short: "" };
  if (isLetterKind(kind)) return { label: LETTERS[kind].label, href: `/documents/letters/${LETTERS[kind].slug}/`, short: LETTERS[kind].short };
  return GENERATED[kind];
}

/** Catalog price id of a document kind: agreements (35), articles (from 35), letters (25), proofreading (25). */
function priceIdFor(kind: DocKind): PriceId {
  if (isAgreementKind(kind)) return "doc_agreement";
  if (kind === "article") return "doc_article_short";
  if (kind === "proofread") return "doc_proofread";
  return "doc_document";
}

/** The related documents to offer after `kind`. */
export function upsellOffers(kind: DocKind): CrossSellOffer[] {
  return NEXT[kind].map((k) => {
    const i = info(k);
    const id = priceIdFor(k);
    return { title: i.label, description: i.short, ctaLabel: `להזמנה ב-${priceLabel(id)}`, ctaHref: i.href, priceNote: priceLabel(id), priceServiceId: id };
  });
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** For the delivery page. A <form> block: the Word / PDF engine and print leave it out. */
export function upsellHtml(kind: DocKind, origin = ""): string {
  const offers = upsellOffers(kind);
  if (!offers.length) return "";
  return `<form class="ah-upsell" onsubmit="return false" style="margin:2rem 0 0;padding:1rem 1.1rem;border-radius:.9rem;background:#F3EBDD;border:1px solid #E8DFD2;font-family:Heebo,Arial,sans-serif">
  <p style="margin:0 0 .6rem;font-weight:900;color:#2E2118">עוד מסמך שכדאי להכין עכשיו</p>
  ${offers.map((o) => `<a href="${esc(origin + o.ctaHref)}" style="display:flex;justify-content:space-between;gap:.75rem;align-items:center;margin:.35rem 0;padding:.6rem .8rem;border-radius:.7rem;background:#fff;border:1px solid #E8DFD2;color:#2E2118;text-decoration:none;font-weight:800"><span>${esc(o.title)}${o.description ? `<small style="display:block;font-weight:500;color:#6B5A4C">${esc(o.description)}</small>` : ""}</span><span style="flex:none;color:#1F5FBF">${esc(o.ctaLabel)} ←</span></a>`).join("")}
</form><style>@media print{.ah-upsell{display:none!important}}</style>`;
}
