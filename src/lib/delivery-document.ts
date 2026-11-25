import { formatLegalDisclaimerHtml } from "./legal-disclaimer";
import type { DocumentLanguage } from "./doc-language";
import { renderNextStepBannerHtml } from "../data/serviceRecommendations";

/** Secure customer document pages (token links) that get the document toolbar. */
export const DELIVERY_DOC_PATH =
  /^\/(?:small-claim-filing\/report|statement-of-defense\/report|driver-shield\/letter|before-you-sign\/report|goready\/report|legal-demand\/letter|right-timing\/view|contract-generation\/view|documents\/view)\/[a-f0-9]{64}$/;
export const RAW_DOC_PARAM = "__raw";

/**
 * Only finished documents (HTTP 200 HTML) are touched; "still in review" pages
 * (202) and errors pass through. Word export is the same HTML served as a .doc
 * that Word opens with RTL intact, so the customer can edit before filing.
 */
export interface DeliveryLanguageOptions {
  /** The language this copy of the document is in. */
  lang?: DocumentLanguage;
  /** The customer ordered Arabic or bilingual: offer the three versions in the bar. */
  offerLanguages?: boolean;
}

export async function decorateDeliveryDocument(res: Response, asWord: boolean, path: string, opts: DeliveryLanguageOptions = {}): Promise<Response> {
  const type = res.headers.get("Content-Type") ?? "";
  if (res.status !== 200 || !type.includes("text/html")) return res;
  let html = await res.text();
  html = withLegalNotice(html, path);
  if (asWord) {
    html = html
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<html([^>]*)>/i, '<html$1 xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">');
    const name = path.split("/").filter(Boolean)[0] ?? "document";
    return new Response("\ufeff" + html, {
      headers: {
        "Content-Type": "application/msword; charset=utf-8",
        "Content-Disposition": `attachment; filename="al-haasfalt-${name}.doc"`,
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  }
  // The files follow the language of the copy on screen.
  const langQ = opts.offerLanguages && opts.lang ? `&lang=${opts.lang}` : "";
  const ar = opts.lang === "ar";
  const langLinks = opts.offerLanguages
    ? `<span style="display:inline-flex;gap:4px;align-items:center">${([["he", "עברית"], ["ar", "العربية"], ["bi", "עברית + العربية"]] as const)
        .map(([l, label]) => `<a href="?lang=${l}" style="border-radius:999px;padding:8px 12px;font-weight:800;text-decoration:none;${opts.lang === l ? "background:#1A52A6;color:#fff" : "background:transparent;color:#e2e8f0;border:1px solid #54453A"}">${label}</a>`)
        .join("")}</span>`
    : "";
  const bar = `<div class="ah-doc-bar" dir="rtl" style="position:sticky;top:0;z-index:50;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:10px;background:#2E2118;font-family:Heebo,'Noto Sans Arabic',Arial,sans-serif">
  ${langLinks}
  <a href="?format=pdf${langQ}" style="border-radius:999px;padding:8px 18px;font-weight:800;background:#1A52A6;color:#fff;text-decoration:none">📄 ${ar ? "تنزيل PDF" : "הורדה כ-PDF"}</a>
  <a href="?format=docx${langQ}" style="border-radius:999px;padding:8px 18px;font-weight:800;background:#fff;color:#2E2118;text-decoration:none">📝 ${ar ? "تنزيل Word (للتحرير)" : "הורדה ב-Word (לעריכה)"}</a>
  <button type="button" onclick="window.print()" style="cursor:pointer;border:1px solid #54453A;border-radius:999px;padding:8px 14px;font-weight:700;background:transparent;color:#e2e8f0">🖨️ ${ar ? "طباعة" : "הדפסה"}</button>${
    /^\/(small-claim-filing|statement-of-defense)\//.test(path)
      ? `<a href="${path}/exhibits" style="border-radius:999px;padding:8px 18px;font-weight:800;background:#1F5FBF;color:#fff;text-decoration:none">📎 ${ar ? "ملف الملاحق المرقّم (PDF)" : "ספר נספחים ממוספר (PDF)"}</a>`
      : ""
  }
</div><style>@media print{.ah-doc-bar,.no-print{display:none!important}}</style>`;
  html = /<body[^>]*>/i.test(html) ? html.replace(/<body([^>]*)>/i, `<body$1>${bar}`) : bar + html;
  const nextStepHtml = renderNextStepBannerHtml(path, { markCompleted: true });
  if (nextStepHtml) {
    const wrappedNextStep = `<div class="no-print" style="max-width:820px;margin:16px auto 32px;padding:0 16px;">${nextStepHtml}</div>`;
    html = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `${wrappedNextStep}</body>`) : html + wrappedNextStep;
  }
  const headers = new Headers(res.headers);
  headers.delete("Content-Length");
  return new Response(html, { status: 200, headers });
}

const NON_LEGAL_DOC = /^\/(right-timing)\//;
const escapeText = (v: string) => v.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

/** Legal deliveries carry the fixed file footer notice (X4 lock 2); non-legal ones (right-timing) do not. */
export function isLegalDeliveryPath(path: string): boolean {
  return !NON_LEGAL_DOC.test(path);
}

/**
 * Print footer for a document printed by the browser renderer: an @page margin box, so it sits
 * in the reserved bottom margin of every page and never covers the document's last lines
 * (a position:fixed footer is painted inside the page area, over the text).
 */
export function printFooterCss(notice: string): string {
  // A CSS string: escape backslashes and quotes, and "<" so the text cannot close the <style>.
  const text = notice.replace(/[\\"]/g, (c) => `\\${c}`).replace(/</g, "\\3C ").replace(/[\r\n]+/g, " ");
  return `@page{margin-bottom:22mm;@bottom-center{content:"${text}";font-family:Heebo,Arial,sans-serif;font-size:8pt;line-height:1.35;color:#64748B;direction:rtl;text-align:center;vertical-align:middle}}`;
}

/** Adds printFooterCss to a page before </head> (or at the start). */
export function withPrintFooter(html: string, notice: string): string {
  const style = `<style class="ah-file-footer">${printFooterCss(notice)}</style>`;
  return /<\/head>/i.test(html) ? html.replace(/<\/head>/i, () => `${style}</head>`) : style + html;
}

/**
 * Every delivered legal document states it is not legal advice (Bar Association
 * Law, s. 20). Added once, at the end, unless the document already says so.
 */
export function withLegalNotice(html: string, path: string): string {
  // The block itself counts too: once translated, its Hebrew wording is gone but it is still there.
  if (NON_LEGAL_DOC.test(path) || html.includes("ah-legal-notice") || html.includes("אינו ייעוץ משפטי") || html.includes("אינם מהווים ייעוץ משפטי")) return html;
  const notice = `<div class="ah-legal-notice" dir="rtl" style="margin:28px auto 12px;max-width:820px;padding:12px 16px;border-top:1px solid #cbd5e1;font-size:12px;color:#475569;font-family:Arial,sans-serif">${formatLegalDisclaimerHtml(escapeText)}</div>`;
  return /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `${notice}</body>`) : html + notice;
}

/** "pdf" / "docx" when the customer asked for a file; old "?format=word" links get the real Word file. */
export function requestedFileFormat(format: string | null): "pdf" | "docx" | null {
  if (format === "pdf") return "pdf";
  if (format === "docx" || format === "word") return "docx";
  return null;
}

export function documentTitle(html: string, fallback = "מסמך"): string {
  const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/<[^>]+>/g, "").trim();
  return t || fallback;
}
