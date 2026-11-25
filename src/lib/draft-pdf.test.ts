import { sanitizeDraftHtml, safeStylesheets, draftPdfDocument, DRAFT_WATERMARK_TEXT } from "./draft-pdf.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const dirty = `<div class="a" onclick="x()" style="color:red"><h4 dir="rtl">כתב תביעה</h4><script>alert(1)</script>
<img src="https://evil.test/x.png"><a href="https://evil.test">קישור</a><iframe src="https://evil.test"></iframe>
<span lang="ar" class="b">نص</span><svg><text>x</text></svg><!-- c --><p class="javascript:alert(1)">ת</p><br></div>`;
const clean = sanitizeDraftHtml(dirty);
assert(!/script|onclick|style=|<img|<a |<iframe|<svg|evil|<!--/.test(clean), `no active content: ${clean}`);
assert(clean.includes('<div class="a">') && clean.includes('<h4 dir="rtl">כתב תביעה</h4>'), "allowed tags and attributes kept");
assert(clean.includes("קישור") && clean.includes('<span lang="ar" class="b">نص</span>'), "text inside removed tags stays");
assert(clean.includes("<p>ת</p>") && clean.includes("<br />"), "unsafe attribute values dropped");

const css = safeStylesheets(["/_astro/index.Ab12.css", "https://evil.test/x.css", "/_astro/../x.css", 5], "https://al-haasfalt.com");
assert(css.length === 1 && css[0] === "https://al-haasfalt.com/_astro/index.Ab12.css", "only the site's own stylesheets");

const doc = draftPdfDocument({ bodyHtml: "<p>א</p>", title: "טיוטה <x>", lang: "ar", stylesheets: css, fontCss: "/*f*/" });
assert(doc.includes('<html lang="ar" dir="rtl">') && doc.includes("<title>טיוטה x</title>") && doc.includes("/*f*/"), "A4 page wrapper");

assert(!doc.includes("draft-watermark"), "no watermark unless asked");
const marked = draftPdfDocument({ bodyHtml: "<p>א</p>", title: "ט", lang: "he", stylesheets: [], fontCss: "", watermark: DRAFT_WATERMARK_TEXT });
assert(marked.includes('class="draft-watermark"') && marked.split(DRAFT_WATERMARK_TEXT).length === 2, "watermark text once, with its class");
assert(marked.indexOf("draft-watermark\" aria-hidden") < marked.indexOf("<main"), "watermark sits before main");
const injected = draftPdfDocument({ bodyHtml: "", title: "ט", lang: "he", stylesheets: [], fontCss: "", watermark: "<b>x</b>" });
assert(!injected.includes("<b>"), "watermark text is escaped");
assert(!draftPdfDocument({ bodyHtml: "", title: "ט", lang: "he", stylesheets: [], fontCss: "", watermark: "   " }).includes("draft-watermark"), "blank watermark is ignored");

console.log("draft-pdf tests ok");
