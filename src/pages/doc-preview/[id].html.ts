/**
 * Static previews of the documents each legal/document service produces,
 * rendered at build time by the real generators with the fictional inputs in
 * src/data/doc-samples.ts. Marked as a sample, watermarked, noindex.
 * Every sample id is also a service page at /services/<id>/, so the page ends
 * with a way back to create the real document.
 */
import type { APIRoute } from "astro";
import { DOC_SAMPLES } from "../../data/doc-samples";

export function getStaticPaths() {
  return Object.keys(DOC_SAMPLES).map((id) => ({ params: { id } }));
}

const FRAME = `<meta name="robots" content="noindex"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body.doc-sample { margin: 0; background: #F3EBDD; font-family: Heebo, Arial, sans-serif; color: #2E2118; }
.doc-sample-note { position: sticky; top: 0; z-index: 9; background: #2E2118; color: #FFFBF4; font: 600 14px/1.4 Heebo, Arial, sans-serif; text-align: center; padding: 10px 12px; }
.doc-sample-sheet { position: relative; max-width: 820px; margin: 20px auto 24px; background: #fff; padding: 32px clamp(16px, 5vw, 48px); box-shadow: 0 10px 30px -14px rgba(46, 33, 24, 0.35); overflow: hidden; }
.doc-sample-sheet::after { content: "דוגמה"; position: absolute; inset: 0; display: grid; place-items: center; font: 900 clamp(64px, 16vw, 140px)/1 Heebo, Arial, sans-serif; color: rgba(46, 33, 24, 0.06); transform: rotate(-24deg); pointer-events: none; }
.doc-sample-cta { position: sticky; bottom: 0; z-index: 9; display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px)); background: rgba(255, 251, 244, 0.96); border-top: 1px solid #E8DFD2; }
.doc-sample-cta a { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 0 20px; border-radius: 12px; font: 800 15px/1 Heebo, Arial, sans-serif; text-decoration: none; }
.doc-sample-cta .main { background: #1A52A6; color: #fff; }
.doc-sample-cta .main:hover { background: #1F5FBF; }
.doc-sample-cta .back { color: #2E2118; border: 1px solid #D4C7B5; background: #fff; }
.doc-sample-cta a:focus-visible { outline: 3px solid #1A52A6; outline-offset: 2px; }
.in-frame .doc-sample-cta { display: none; }
/* The build turns emoji into SVG glyphs (src/lib/mono-emoji.ts); this page has no global.css to size them. */
.emo-icon { display: inline-block; width: 1.1em; height: 1.1em; vertical-align: -0.18em; }
</style>`;

export const GET: APIRoute = ({ params }) => {
  const id = String(params.id);
  const sample = DOC_SAMPLES[id];
  const inner = sample.render();
  const body = /<body[\s>]/i.test(inner) ? inner.replace(/^[\s\S]*?<body[^>]*>/i, "").replace(/<\/body>[\s\S]*$/i, "") : inner;
  const headExtras = /<head[\s>]/i.test(inner) ? (inner.match(/<head[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? "").replace(/<title>[\s\S]*?<\/title>/i, "") : "";
  const html = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>דוגמה: ${sample.label}</title>${headExtras}${FRAME}</head>
<body class="doc-sample"><script>if (window.self !== window.top) document.body.classList.add("in-frame");</script><div class="doc-sample-note">דוגמה בלבד: כל הפרטים בדויים. כך ייראה המסמך שתקבלו, עם הפרטים שלכם.</div>
<div class="doc-sample-sheet">${body}</div>
<nav class="doc-sample-cta" aria-label="המשך"><a class="main" href="/services/${id}/" target="_top">ליצירת המסמך עם הפרטים שלי</a><a class="back" href="/templates/" target="_top">לכל התבניות</a></nav></body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
};
