import { FILE_FOOTER_NOTICE, LEGAL_SHIELD_FOOTER_NOTICE } from "../content/disclaimers";
import { printFooterCss } from "./delivery-document";

/**
 * Draft documents (the free small-claim / defense sheet before payment) as a real PDF file.
 * The page sends the sheet it shows; this keeps only text markup (no scripts, links, images,
 * frames or inline styles) and wraps it in an A4 page with the site's own stylesheets and fonts,
 * which the browser renderer then prints. Hebrew and Arabic both come out shaped correctly.
 */

const ALLOWED_TAGS = new Set(["div", "span", "p", "strong", "b", "em", "i", "u", "h1", "h2", "h3", "h4", "h5", "ul", "ol", "li", "bdi", "br", "section", "article", "table", "thead", "tbody", "tr", "td", "th", "small", "hr"]);
const ALLOWED_ATTRS = new Set(["class", "dir", "lang"]);
const DROP_WITH_CONTENT = /<(script|style|iframe|object|embed|svg|math|template|noscript|textarea|select|button)\b[\s\S]*?<\/\1\s*>/gi;

export const DRAFT_PDF_MAX_CHARS = 200_000;

/** Text markup only: unknown tags are removed (their text stays), attributes are limited to class/dir/lang. */
export function sanitizeDraftHtml(html: string): string {
  return html
    .slice(0, DRAFT_PDF_MAX_CHARS)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(DROP_WITH_CONTENT, "")
    .replace(/<\/?([a-zA-Z][a-zA-Z0-9-]*)\b([^>]*)>/g, (tag, rawName: string, rawAttrs: string) => {
      const name = rawName.toLowerCase();
      if (!ALLOWED_TAGS.has(name)) return "";
      if (tag.startsWith("</")) return `</${name}>`;
      const attrs: string[] = [];
      for (const m of rawAttrs.matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)')/g)) {
        const attr = m[1].toLowerCase();
        const value = (m[3] ?? m[4] ?? "").replace(/[<>"]/g, "");
        if (ALLOWED_ATTRS.has(attr) && !/javascript:|url\(|expression\(/i.test(value)) attrs.push(`${attr}="${value}"`);
      }
      return `<${name}${attrs.length ? " " + attrs.join(" ") : ""}${name === "br" || name === "hr" ? " /" : ""}>`;
    });
}

/** Only the site's own built stylesheets (Astro output), as absolute URLs on the site. */
export function safeStylesheets(paths: unknown, origin: string): string[] {
  if (!Array.isArray(paths)) return [];
  return paths
    .filter((p): p is string => typeof p === "string" && /^\/_astro\/[\w.-]+\.css$/.test(p))
    .slice(0, 6)
    .map((p) => `${origin}${p}`);
}

/** Text of the diagonal draft watermark (opt-in: pass it as `watermark` to draftPdfDocument). */
export const DRAFT_WATERMARK_TEXT = "טיוטה לסקירה — על האספלט";

const escapeHtmlText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function draftPdfDocument(args: { bodyHtml: string; title: string; lang: "he" | "ar" | "bi"; stylesheets: string[]; fontCss: string; watermark?: string }): string {
  const title = args.title.replace(/[<>&"]/g, "").slice(0, 120) || "טיוטה";
  const watermark = (args.watermark ?? "").replace(/[<>&"]/g, "").trim().slice(0, 120);
  // position:fixed repeats on every printed page in Chromium.
  const watermarkCss = watermark
    ? `
.draft-watermark{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-30deg);font-size:40pt;font-weight:900;color:rgba(46,33,24,.10);white-space:nowrap;pointer-events:none;z-index:1000}`
    : "";
  const watermarkHtml = watermark ? `<div class="draft-watermark" lang="he" aria-hidden="true">${watermark}</div>` : "";
  const links = args.stylesheets.map((href) => `<link rel="stylesheet" href="${href}">`).join("");
  return `<!doctype html><html lang="${args.lang === "ar" ? "ar" : "he"}" dir="rtl"><head><meta charset="utf-8"><title>${title}</title>${links}
<style>${args.fontCss}
@page{size:A4;margin:14mm}
html,body{background:#fff}
body{margin:0;font-family:Heebo,"Noto Sans Arabic",Arial,sans-serif;color:#1f2937}
[lang="ar"],[lang="ar"] *{font-family:"Noto Sans Arabic",Heebo,Arial,sans-serif}
.draft-pdf{max-width:180mm;margin:0 auto}${watermarkCss}
${printFooterCss(FILE_FOOTER_NOTICE)}
.draft-shield{margin-top:10mm;font-size:8pt;color:#64748B;line-height:1.5;page-break-inside:avoid}
</style></head><body>${watermarkHtml}<main class="draft-pdf">${args.bodyHtml}<p class="draft-shield" lang="he">${escapeHtmlText(LEGAL_SHIELD_FOOTER_NOTICE)}</p></main></body></html>`;
}
