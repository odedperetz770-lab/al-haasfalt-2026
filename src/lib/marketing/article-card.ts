/**
 * Facebook image for an article post: a 1200x630 brand card in the same layout as the service
 * share cards (scripts/make-share-cards.mjs): the article title, a topic illustration from
 * scripts/share-art.mjs and the small launch label. No stock photos, no generated images.
 * Rendered to PNG by the Worker's browser screenshot (see renderFbPostImage).
 */
// @ts-ignore - plain .mjs module shared with the build scripts
import { svg } from "../../../scripts/share-art.mjs";
import { LAUNCH_LABEL } from "./fb-pool.ts";

export type ArticleArt = "cv" | "contract" | "court" | "interview" | "calc" | "map" | "checklist" | "tiles" | "road";

const TOPICS: Array<[RegExp, ArticleArt]> = [
  [/ראיון|מראיין/, "interview"],
  [/קורות חיים|קו"ח|קו״ח|cv/i, "cv"],
  [/חוזה|הסכם|סעיף|חתימה/, "contract"],
  [/שכר|עמל|בונוס|מחשבון|תגמול|₪|ש"ח/, "calc"],
  [/טריטורי|אזור|מסלול|מפה|לקוחות חדשים/, "map"],
  [/תביע|משפט|בית הדין|פיטור|זכויות/, "court"],
  [/ניהול|מנהל|צוות|תכנית|תוכנית|קליטה|הדרכה/, "checklist"],
];

/** Illustration for an article: tiles for ceramics, else by the title's topic, else the road. */
export function pickArticleArt(kind: "field" | "ceramics", title: string): ArticleArt {
  if (kind === "ceramics") return "tiles";
  return TOPICS.find(([re]) => re.test(title))?.[1] ?? "road";
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Font sources: live URLs by default; the Worker passes data: URIs read from ASSETS so the render needs no network. */
export interface CardFonts {
  hebrew: string;
  latin: string;
}
const LIVE_FONTS: CardFonts = {
  hebrew: "https://al-haasfalt.com/fonts/cv/Heebo-hebrew.woff2",
  latin: "https://al-haasfalt.com/fonts/cv/Heebo-latin.woff2",
};

export function articleCardHtml(title: string, kind: "field" | "ceramics", art: ArticleArt, fonts: CardFonts = LIVE_FONTS): string {
  const sub = kind === "ceramics" ? "מאמר · קרמיקה ואריחי פורצלן" : "מאמר · מכירות שטח";
  // Long titles step down so they stay within four lines.
  const size = title.length > 60 ? 46 : title.length > 40 ? 52 : 62;
  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><style>
@font-face{font-family:H;src:url(${fonts.hebrew}) format("woff2");font-weight:100 900;unicode-range:U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F}
@font-face{font-family:H;src:url(${fonts.latin}) format("woff2");font-weight:100 900}
html,body{margin:0;width:1200px;height:630px;overflow:hidden}
.card{width:1200px;height:630px;position:relative;overflow:hidden;background:#0A192F;color:#FFFFFF;font-family:H,sans-serif}
.card::before{content:"";position:absolute;top:0;right:0;width:8px;height:510px;background:#D4AF37}
.road{position:absolute;left:0;right:0;bottom:0;height:120px;background:#2C3E50}
.road::after{content:"";position:absolute;left:40px;right:340px;top:56px;height:6px;background:repeating-linear-gradient(90deg,#D4AF37 0 60px,transparent 60px 100px);border-radius:3px;opacity:.85}
.brand{position:absolute;top:48px;right:64px;display:flex;align-items:center;gap:14px;font-weight:900;font-size:34px;color:#FFFFFF}
.brand svg{width:44px;height:44px}
.art{position:absolute;top:58px;left:70px;width:400px;height:400px;border-radius:50%;background:#FFFFFF;border:6px solid #2C3E50;box-sizing:border-box;overflow:hidden;display:flex;align-items:center;justify-content:center}.art svg{width:320px;height:320px}
.text{position:absolute;top:118px;right:64px;width:640px}
h1{margin:0;font-size:${size}px;line-height:1.14;font-weight:900;letter-spacing:-1px;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.sub{margin-top:20px;font-size:28px;font-weight:700;color:#cbd5e1}
.pill{display:inline-block;margin-top:24px;padding:10px 26px;border-radius:999px;border:2px solid #D4AF37;color:#D4AF37;font-weight:900;font-size:26px}
.url{position:absolute;bottom:42px;right:64px;color:#FFFFFF;font-weight:700;font-size:26px;direction:ltr}
.tag{position:absolute;bottom:38px;left:40px;padding:6px 16px;border-radius:999px;background:#0A192F;border:1px solid #D4AF37;color:#D4AF37;font-weight:700;font-size:22px}
</style></head><body><div class="card">
<div class="brand"><svg viewBox="0 0 40 40"><path d="M6 32 L20 8 L34 32" fill="none" stroke="#D4AF37" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></svg>על האספלט</div>
<div class="text"><h1>${esc(title)}</h1><div class="sub">${sub}</div><div class="pill">לקריאת המאמר ←</div></div>
<div class="art">${svg(art)}</div>
<div class="road"></div><div class="url">al-haasfalt.com</div><div class="tag">${LAUNCH_LABEL}</div>
</div></body></html>`;
}
