/**
 * @font-face rules for the CV templates. Heebo (variable, 100–900), Frank Ruhl
 * Libre 700 and Noto Sans Arabic (variable), all SIL Open Font License 1.1 (licence files next to the fonts in
 * /public/fonts/cv). Served from our own site so the PDF browser can load them.
 */
export function cvFontCss(base: string): string {
  const b = base.replace(/\/$/, "");
  return [
    `@font-face{font-family:"Frank Ruhl Libre";font-weight:700;font-style:normal;font-display:block;src:url(${b}/FrankRuhlLibre-hebrew.woff2) format("woff2");unicode-range:U+0307-0308, U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F}`,
    `@font-face{font-family:"Frank Ruhl Libre";font-weight:700;font-style:normal;font-display:block;src:url(${b}/FrankRuhlLibre-latin.woff2) format("woff2");unicode-range:U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD}`,
    `@font-face{font-family:"Heebo";font-weight:100 900;font-style:normal;font-display:block;src:url(${b}/Heebo-hebrew.woff2) format("woff2");unicode-range:U+0307-0308, U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F}`,
    `@font-face{font-family:"Heebo";font-weight:100 900;font-style:normal;font-display:block;src:url(${b}/Heebo-latin.woff2) format("woff2");unicode-range:U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD}`,
    `@font-face{font-family:"Noto Sans Arabic";font-weight:100 900;font-style:normal;font-display:block;src:url(${b}/NotoSansArabic-arabic.woff2) format("woff2");unicode-range:U+0600-06FF, U+0750-077F, U+0870-08FF, U+200C-200E, U+FB50-FDFF, U+FE70-FEFC}`,
  ].join("\n");
}
