/**
 * Blog card / OG cover selection.
 *
 * Prefer a human/expressive in-article photo or a simple topic graphic.
 * Skip repeating branded Oded-in-a-suit templates, plus handshake / tractor /
 * boardroom stock. Fallbacks are real per-topic photos from the site's own
 * library; the line-art covers are only a last resort.
 */

export type CoverImageRef = {
  src: string;
  alt?: string;
  title?: string;
  originalName?: string;
};

export type CoverPostInput = {
  id: string;
  title: string;
  labels: string[];
  body?: string;
  images: string[];
};

/**
 * Category covers — one dedicated line-art pair (light/dark) per content
 * category, instead of a handful of generic stock stills reused everywhere.
 */
const COVER_DIR = "/images/blog/covers/topics";

export const TOPIC_COVERS = {
  management: `${COVER_DIR}/b2b-management-light.svg`,
  recruitment: `${COVER_DIR}/recruitment-light.svg`,
  vehicle: `${COVER_DIR}/vehicle-field-light.svg`,
  law: `${COVER_DIR}/labor-law-light.svg`,
  tactics: `${COVER_DIR}/sales-tactics-light.svg`,
  ceramics: `${COVER_DIR}/b2b-management-light.svg`,
} as const;

export type TopicCoverId = keyof typeof TOPIC_COVERS;

export const TOPIC_COVER_LABELS: Record<TopicCoverId, string> = {
  management: "ניהול מכירות B2B",
  recruitment: "איתור וגיוס סוכנים",
  vehicle: "רכב ושטח",
  law: "דיני עבודה וחוזים",
  tactics: "טקטיקות מכירה",
  ceramics: "אריחי פורצלן וקרמיקה",
};

/** Both tones of one category — same topic, never another category's image. */
function categoryVariants(id: TopicCoverId): string[] {
  const light = TOPIC_COVERS[id];
  return [light, light.replace("-light.svg", "-dark.svg")];
}

/** Real photos per topic (site library), preferred over the line-art covers. */
const B = "/images/blog";
export const TOPIC_PHOTOS: Record<TopicCoverId, string[]> = {
  vehicle: [
    `${B}/nano/field-car-morning-blog.webp`,
    `${B}/nano/highway-morning-drive-blog.webp`,
    `${B}/nano/field-route-blog.webp`,
    `${B}/nano/field-rep-traits-blog.webp`,
    `${B}/nano/new-territory-blog.webp`,
    `${B}/nano/b2b-delivery-loading-blog.webp`,
    `${B}/nano/coffee-break-field-day-blog.webp`,
    `${B}/nano/end-of-day-crm-notes-blog.webp`,
    `${B}/nano/traffic-violations-law-blog.webp`,
    `${B}/nano/winter-headlights-blog.webp`,
    `${B}/nano/road-industrial-park-entrance-blog.webp`,
    `${B}/nano/car-trunk-product-samples-blog.webp`,
    `${B}/nano/gas-station-coffee-morning-blog.webp`,
    `/images/lecture/asphalt-1280.webp`,
    `/images/lecture/carDusk-1280.webp`,
    `/images/lecture/carmiel180-1280.webp`,
    `/images/lecture/golan-1280.webp`,
    `/images/services/field-car-960.webp`,
  ],
  recruitment: [
    `${B}/nano/cv-read-between-lines-blog.webp`,
    `${B}/nano/hr-sales-team-guide-blog.webp`,
    `${B}/nano/interview-prep-blog.webp`,
    `${B}/nano/cv-career-blog.webp`,
    `${B}/nano/job-ad-red-flags-blog.webp`,
    `${B}/nano/managers-coaching-blog.webp`,
    `${B}/nano/sales-motivation-team-blog.webp`,
    `${B}/nano/quiet-cafe-interview-chat-blog.webp`,
    `${B}/nano/candidate-reviewing-notes-bench-blog.webp`,
    `${B}/nano/mentor-junior-rep-walk-blog.webp`,
    `/images/services/cv-field-agent-960.webp`,
    `/images/services/interview-960.webp`,
    `/images/services/crossroads-960.webp`,
  ],
  management: [
    `${B}/nano/hr-sales-team-guide-blog.webp`,
    `${B}/nano/managers-coaching-blog.webp`,
    `${B}/nano/sales-management-blog.webp`,
    `${B}/nano/sales-process-workflow-blog.webp`,
    `${B}/nano/sales-motivation-team-blog.webp`,
    `${B}/nano/commission-structure-blog.webp`,
    `${B}/nano/warehouse-stock-visit-blog.webp`,
    `${B}/nano/bavaria-film-tech-blog.webp`,
    `${B}/nano/warehouse-forklift-aisle-blog.webp`,
    `${B}/nano/loading-dock-morning-dispatch-blog.webp`,
    `${B}/nano/sales-manager-whiteboard-small-blog.webp`,
    `${B}/nano/factory-floor-quality-check-blog.webp`,
    `/images/lecture/officeField-1280.webp`,
    `/images/lecture/nagano-1280.webp`,
    `/images/lecture/india-1280.webp`,
    `/images/services/database-960.webp`,
    `/images/services/calendar-960.webp`,
  ],
  law: [
    `${B}/nano/contract-review-blog.webp`,
    `${B}/nano/spam-lawsuit-blog.webp`,
    `${B}/nano/traffic-violations-law-blog.webp`,
    `${B}/nano/winter-headlights-blog.webp`,
    `/images/services/small-claim-960.webp`,
    `/images/services/defense-960.webp`,
    `/images/services/letter-960.webp`,
    `/images/services/deposit-960.webp`,
    `/images/services/contract-960.webp`,
    `/images/services/before-you-sign-pen-960.webp`,
    `/images/services/binder-960.webp`,
  ],
  tactics: [
    `${B}/nano/client-trust-handshake-blog.webp`,
    `${B}/nano/showroom-counter-talk-blog.webp`,
    `${B}/nano/negotiation-table-blog.webp`,
    `${B}/nano/competitors-field-blog.webp`,
    `${B}/nano/field-visit-blog.webp`,
    `${B}/nano/arraba-listening-blog.webp`,
    `${B}/nano/believing-product-blog.webp`,
    `${B}/nano/warehouse-stock-visit-blog.webp`,
    `${B}/nano/field-rep-traits-blog.webp`,
    `${B}/nano/coffee-break-field-day-blog.webp`,
    `${B}/nano/hardware-store-aisle-talk-blog.webp`,
    `${B}/nano/tile-showroom-sample-table-blog.webp`,
    `${B}/nano/plumbing-supply-counter-blog.webp`,
    `/images/services/before-you-sign-field-960.webp`,
  ],
  ceramics: [
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh5RLZ5R_ocxC8pzjjSGpkwGc43CTui0wrXS_RnIBSpcYa0De3QFwaoDXjj3OUWVrrI-OhZSKMDD6rP1CnULlLYwtr34MfrXyaPCVoBM_erLPJ3XxqUvZKCo4v_Vsjg229JZPLfz8E-ugjc90iultIGB26YT-Z93UstIWSgLk7ToL641Vly7phetbXOBaJv/w1200-h630-p-k-no-nu/oded_baldicer_Split_image_comparison_of_two_porcelain_tile_fl_dac2f14d-c0be-4229-a137-e8672554cc82_0.png",
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhSJBTVBQhNAWv7heiJOISwtslsCYXwvWuWzBiXRAteGiqbhhaeFEgDWU3JiabNpbElvEJk9zncrh7Fv0wDhzVFffLFpgra72QfdLeq2ktTbVkKtbP07ImlU3o0C5QNUb_4Zjg82iLuC1Ky2zkr2RnlY05IpsAUhbzj0PdMm0RAj3xY43855AzJmLBImNJ6/w1200-h630-p-k-no-nu/A_high-resolution_photograph_showcases_a_spacious__ONE_BRAND.png",
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgh9Cea-eHDvfN42oG-AkLMmCsqwh8fCnboWe442rNLX2BCu-y25Uyyx6gRlePuKa5Er_m_yIiBExl_qFwG4SM7qrTN7zTUOkJsKyhPly2sGIWnpsVptCXWcTI1edlFo41KKCS_g5n3SeODWmdBa3udMbw2nCSA3IQBW2iqihU6wDhQsnNj_Vwx4HdOdu1a/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Nov%204,%202025,%2010_01_16%20PM.png",
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjiuljHyNsqTpRTVva8myVpq0mkYlOGiq-a7DpHOg03s0_QVdA9HmZZA9eb0jyQL6GK4aNLms4SUiqlJLNQkMuBtUXiMD6ycxxKhYI4NuMJicabl2dtf8tCxqKX0mUdcp24NjiNpHcGnNuPZeA1rVYDOjVBQN62HAZbMRpxxHDKPHu5Whd5iJy8O0C4cd73/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Oct%2030,%202025,%2004_23_08%20PM.png",
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjO625zuLV4Koie5OibdJId5X7j66-wwRijVnLUwxmfE7g526Q0mv4l-LbWRnyNd_wtg89qP5_n7AfRivvogcsopMpJ6AAUmItXLYNACNeJxMZbYtBlrDGONoPnIHtL8RWFkVc6pXLFKTl86vRUUi_Kg1Sf8B7QFbltJu9r0vIlSH7DWlLsS5yAMZNDPOJq/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Nov%2012,%202025,%2009_40_09%20PM.png",
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgU9g_fCkoq1eB3ehXWT1MCrfiXnseW6FICTet22ECYmn2X-2VZm1QK75T9SlaY7ukvoYdg0xtAz28dkplk5kXdcF3WWlTguJT1ms5Oeyk-KyR8UXYR83jl99_FQ0Rh7MdB8EDK0mi0MAPrIglqVh89sVi4wefov1IvYP3ReNTC4ep0HuQhtLSnBXDDutFW/w1200-h630-p-k-no-nu/Gemini_Generated_Image_agy0d5agy0d5agy0.png",
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhZixvD7RPxpKOOlunHUgMHF-ROWQV6k3LEOwCmCw7yeNAdRRKH5JOW1SMaY_qBf6dVAKHZAdd5AV9zHL1_0Ku9ZsEt9LfvM_21u1tJcEOvUlsbZ5F3gjQlutSKJHbHoChAbCRiZJYrYHhyXF3sV44nTS731sZtwj4u-tA1ggJbNnl89IiiFiedirqbFwTR/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Nov%2012,%202025,%2008_36_54%20PM.png",
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgdMUKpbNo-ETroNCqTQ0VCaFyoxZJtjHkLQWFIUHbyl77-S_2pHMq8hlyDGFL9ixDalDvn4NISMpHDaWdSjO95MHnFmClmV-q7lOX-RQdsX329GzpwKovEOmB_z2-c7o0YZUYRjvPZzmfcA6FTWyI2k7kyFt-I8e8ExsD1znQybtjNm6mF04GNUtpho4oA/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Nov%2013,%202025,%2011_47_22%20PM.png",
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjs8Pvn7XRf7jPwCh1q2OoACJps1DuT1Xz-tHYwwW1VndTlk9cNTezAbW_jXszSLInGS7bAE4Hi0vq_8-y7OJ-a2tdW_7wDwBMzQbO20IOFd4nrIZeg3_hyphenhyphenterV-Fi5PvZBjqHG0T8hHvC1hIQp58oFCL8L4CG_3egv3nr3JhZ9Yozr0-flru5Vlpw5_Xbd/w1200-h630-p-k-no-nu/BALDOCER_world_01.png",
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjNlOwE3Za7gAkZnMLw2Xdoq-6A-6w3a8Ko050qKu3gKf2BgAaPZQTgnxKt_ON0yLA-xqg4_dJNutDn02eqVQHtaqXXucNzuVJmwnAYK_MYO3zjgeZCXfcNDvIbmY3kTzO54807KRWEHhz6glnzgfD6uYg8YJxxULZxO8iBrw6G2f2mqeHgigLkjFAaiKBz/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Nov%2012,%202025,%2009_40_22%20PM.png",
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiHweuLVaM7W01AJNgkKjac97EIEbsgSPSRjSuIeXX9Q8zVcSG9jRCRvTq-XqEhrcYlz3JgybD_aF4Aa5PoUK3q1WhtXINx8g8axILB6xSmTKilI4XZIFxxu8Gj9hjiPWlOBDGX3M1LmElPbvsrbeMPbXEjoSHaL31srnIh_zXFAIhLTPcyglHpoV971Ndp/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Nov%2011,%202025,%2012_26_33%20AM.png",
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgnJLbghJ_YHQu9Nk2mcZfOeg36O8Q66NT3QbA2cuWAjgLvICy9rTJQNn4ANim-VNakGiV0zZzSfyIg5iXxor_dRcmvPr4oMpXnVN5Csrlo7YaghFwKhgtKPzHZxP0igfmrxkZ6cgVPOf_t9cYawNweloxLfMj-0o43KROLhuSaTyU-6PK98hSsnZpZ0Sru/w1200-h630-p-k-no-nu/A_high-resolution_advertisement_showcases_Baldocer_base_4x5.jpg",
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg9HZEA_NzoESsbMx5bNKDTIYYNHPp0qQYN51PWbzUDKb1eFp-Vusg5FzxfIDyV_gus0TvgL_aZTaR4MNxwSQ04wec7ZS00VPJy_ouINQ_4v_JASqg4AhchENwm8naypsBASUoOx9r-tjj72_cOSg5HDhAH_ro_N_uDRRZpIcyyCEGxsnT66WTnvFS65AlE/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Nov%203,%202025,%2009_03_44%20PM.png",
    "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjm_ivE5vLvkShesxe5uMjcibGiBA1meNU4RSK43ZTqVu1cTBloX5Y-mlex8LPxHKYiqG7jUx2x2w-_NobBTmPxE2_BdaBk8Oz034jA69z900IX321iYiERbOcE80_YstEaCtKeJlvqD6IJpMOQpiAlWXsaTSyAfA4ZWZ8jmk3UcfXCwtVWz9JVP6Bizjk3/w1200-h630-p-k-no-nu/ChatGPT%20Image%20Nov%2011,%202025,%2010_02_18%20PM.png",
  ],
};

const ALL_NON_CERAMICS_PHOTOS = uniquePaths(
  (["vehicle", "tactics", "management", "recruitment", "law"] as TopicCoverId[]).flatMap(
    (id) => TOPIC_PHOTOS[id],
  ),
);

const ALL_TOPIC_PHOTOS = uniquePaths(
  (Object.keys(TOPIC_PHOTOS) as TopicCoverId[]).flatMap((id) => TOPIC_PHOTOS[id]),
);

const ALL_TOPIC_COVER_PATHS = (Object.keys(TOPIC_COVERS) as TopicCoverId[]).flatMap(categoryVariants);

function hashSeed(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h;
}

function uniquePaths(paths: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const src of paths) {
    if (!src || seen.has(src)) continue;
    seen.add(src);
    out.push(src);
  }
  return out;
}

function rotatePool<T>(items: T[], seed: string): T[] {
  if (items.length === 0) return [];
  const offset = hashSeed(seed) % items.length;
  return [...items.slice(offset), ...items.slice(0, offset)];
}

const TOPIC_RULES: Array<{ id: TopicCoverId; needles: string[] }> = [
  { id: "ceramics", needles: ["פורצלן", "קרמיקה", "בלדוסר", "אריח", "ריצוף", "גרניט", "חיפוי", "קליבר", "גוון", "סניטרי", "אבן טבעית", "שונות", "טאו"] },
  { id: "law", needles: ["חוזה", "חוזים", "משפט", "זכויות", "פיטור", "תביע", "שכר", "עמלות", "דיני עבודה"] },
  { id: "recruitment", needles: ["גיוס", "השמה", "מועמד", "ראיון", "קורות חיים"] },
  { id: "vehicle", needles: ["רכב", "נסיע", "כביש", "דרך", "אספלט", "קילומטר", "מסלול"] },
  { id: "management", needles: ["ניהול", "מנהל", "B2B", "ארגונ", "ייעוץ", "מערך", "צוות", "מעגל"] },
  { id: "tactics", needles: ["התנגדו", "אסטרטגי", "טקטיק", "סגירת", "לקוח", "שיחה", "מכירה"] },
];

/** Linked markdown image: ![alt](src "title") optionally wrapped as [...](bloggerUrl). */
const MARKDOWN_IMAGE =
  /!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"([^"]*)")?\s*\)(?:\]\((https?:\/\/[^)]+)\))?/g;

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value.replace(/\+/g, " "));
  } catch {
    return value;
  }
}

function originalNameFromUrl(url: string): string | undefined {
  const trimmed = url.split("?")[0] ?? url;
  const last = trimmed.split("/").pop();
  return last ? safeDecode(last) : undefined;
}

export function extractBodyImages(body: string): CoverImageRef[] {
  const found: CoverImageRef[] = [];
  const seen = new Set<string>();
  const pattern = new RegExp(MARKDOWN_IMAGE.source, "g");
  for (const match of body.matchAll(pattern)) {
    const src = match[2]?.trim();
    if (!src || src.startsWith("https://blogger.googleusercontent.com")) continue;
    if (seen.has(src)) continue;
    seen.add(src);
    const linked = match[4] ?? "";
    const bloggerTail = linked.match(/blogger\.googleusercontent\.com\/.+/i)
      ? originalNameFromUrl(linked.replace(/[).]+$/, ""))
      : undefined;
    found.push({
      src,
      alt: match[1],
      title: match[3],
      originalName: bloggerTail ?? originalNameFromUrl(src),
    });
  }
  return found;
}

function coverText(image: CoverImageRef): string {
  return [image.alt, image.title, image.originalName, image.src].filter(Boolean).join(" ");
}

export function isSimpleTopicGraphic(image: CoverImageRef): boolean {
  const src = image.src.toLowerCase();
  const text = coverText(image);
  return /\.svg(\?|$)/i.test(src) || /איור|illustration|line[-_ ]?art|גלגלי שיניים/.test(text);
}

export function isClichéStockCover(image: CoverImageRef): boolean {
  const orig = (image.originalName ?? "").toLowerCase();
  const blob = coverText(image).toLowerCase();
  const hebrew = coverText(image);

  if (/handshake|hand[-_ ]?shake|shaking[-_ ]hands/.test(blob)) return true;
  if (/לחיצ(ת)?\s*יד|לוחצים ידיים/.test(hebrew)) return true;
  if (/tractor|agriculture|harvester|farm[-_ ]?(machine|equipment)|טרקטור|חקלא/.test(blob)) return true;
  if (/boardroom|conference[-_ ]room|meeting[-_ ]room|office[-_ ]meeting/.test(blob)) return true;
  if (/(^|\/)meeting-\d+/.test(orig) || /meeting-\d+_/.test(orig)) return true;
  if (/חדר ישיבות|ישיבת הנהלה|פגישה עסקית/.test(hebrew)) return true;
  if (/בפגישה עם לקוח/.test(hebrew) && /\.jpe?g(\?|$)/i.test(image.src)) return true;
  if (/ישיבה/.test(hebrew) && /משרד/.test(hebrew)) return true;
  return false;
}

export function isAiGeneratedStock(image: CoverImageRef): boolean {
  const blob = coverText(image).toLowerCase();
  const orig = (image.originalName ?? "").toLowerCase();
  if (orig.startsWith("dall") || /dall[·.]?e/.test(blob)) return true;
  if (/ai[-_ ]?generated/.test(blob)) return true;
  return false;
}

export function isUsableInPostCover(image: CoverImageRef): boolean {
  if (isSimpleTopicGraphic(image)) return true;
  if (isBrandedPortrait(image) || isClichéStockCover(image)) return false;
  const src = (image.src || "").toLowerCase();
  if (src.includes("baldocer") || src.includes("tile") || src.includes("ceramic") || src.includes("porcelain") || src.includes("blogger.googleusercontent.com")) {
    return true;
  }
  if (isAiGeneratedStock(image)) return false;
  return true;
}

/** Fake «Oded» stock portraits and DALL·E / labeled AI stock — drop from the article body too. */
export function shouldOmitInArticlePhoto(image: CoverImageRef): boolean {
  return isBrandedPortrait(image) || isAiGeneratedStock(image);
}

export function stripUnusableMarkdownImages(body: string): string {
  const wrapped = /\[?!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"([^"]*)")?\s*\)(?:\]\((https?:\/\/[^)]+)\))?/g;
  return body.replace(wrapped, (full, alt: string, src: string, title?: string, linked?: string) => {
    const image: CoverImageRef = {
      src: src?.trim() ?? "",
      alt,
      title,
      originalName: originalNameFromUrl((linked ?? src ?? "").replace(/[).]+$/, "")),
    };
    return shouldOmitInArticlePhoto(image) ? "" : full;
  });
}

type MdNode = {
  type: string;
  url?: string;
  alt?: string;
  title?: string | null;
  value?: string;
  children?: MdNode[];
};

function mdImageRef(image: MdNode, linkUrl?: string): CoverImageRef {
  const linked = linkUrl ?? "";
  return {
    src: image.url ?? "",
    alt: image.alt,
    title: image.title ?? undefined,
    originalName: originalNameFromUrl(linked || image.url || ""),
  };
}

function filterBrandedMdast(nodes: MdNode[] | undefined): MdNode[] {
  if (!nodes?.length) return [];
  const out: MdNode[] = [];
  for (const node of nodes) {
    const next: MdNode = node.children ? { ...node, children: filterBrandedMdast(node.children) } : node;
    if (next.type === "image" && shouldOmitInArticlePhoto(mdImageRef(next))) continue;
    if (
      next.type === "link" &&
      next.children?.length === 1 &&
      next.children[0]?.type === "image" &&
      shouldOmitInArticlePhoto(mdImageRef(next.children[0], next.url))
    ) {
      continue;
    }
    if (next.type === "paragraph") {
      const meaningful = (next.children ?? []).filter(
        (child) => !(child.type === "text" && !String(child.value ?? "").trim()),
      );
      if (meaningful.length === 0) continue;
    }
    out.push(next);
  }
  return out;
}

/** Shared with Astro markdown so article pages do not render the branded stock portraits. */
export function remarkOmitBrandedBlogPortraits() {
  return (tree: { children?: MdNode[] }) => {
    if (tree.children) tree.children = filterBrandedMdast(tree.children);
  };
}

export function isBrandedPortrait(image: CoverImageRef): boolean {
  // Simple graphics (gears SVG, etc.) are not the branded suit template.
  if (isSimpleTopicGraphic(image)) return false;

  const orig = (image.originalName ?? "").replace(/\s+/g, " ").trim();
  const origLower = orig.toLowerCase();
  const text = [image.alt, image.title, orig].filter(Boolean).join(" ");
  const textLower = text.toLowerCase();

  if (/od[eé]d\s*peretz|\bo\s*peretz\b|by oded peretz/.test(textLower)) return true;

  const captions = [image.alt ?? "", image.title ?? "", `${image.alt ?? ""} ${image.title ?? ""}`];
  if (
    captions.some((caption) =>
      /^(בלוג מכירות( השטח)? של עודד|עודד פרץ( בלוג)?( מכירות שטח)?)$/.test(caption.replace(/\s+/g, " ").trim()),
    )
  ) {
    return true;
  }

  // Legacy Blogger imports (non-ceramics blog-post_* files) contain fake glossy AI portraits,
  // "By Oded Pérétz" watermarks, unrelated vans/Jenga/gears clipart: replace all with Nano Banana 3 pool.
  if (/\/images\/blog\/202[456]-\d\d-\d\d-(?:blog-post|5-1|crm)/i.test(image.src ?? "") && !(image.src ?? "").includes("ceramics")) {
    return true;
  }

  // Phone-camera dumps used as the repeated branded headshot templates.
  const origBase = origLower.replace(/\.(jpe?g|png|webp)$/i, "").trim();
  if (/^\d{8,}(\s*\(\d+\)?)?$/.test(origBase)) return true;

  if (
    origLower.startsWith("dall") &&
    /man|glasses|professional|distinguished|gray hair|grey hair/.test(origLower)
  ) {
    return true;
  }

  // Canva/Blogger template filenames describing the gray-haired glasses portrait.
  if (
    /משקפיים/.test(orig) &&
    (/שיער/.test(orig) || /אפור/.test(orig) || /גבוה/.test(orig) || /עודד פרץ/.test(orig))
  ) {
    return true;
  }
  if (/צריך תמונה לבלוג/.test(orig)) return true;
  if (/איש מכירות שטח גבוהה/.test(orig) || /מנהל מכירות שטח גבוהה/.test(orig)) return true;

  return false;
}

export function pickTopicCoverId(title: string, labels: string[], seed = ""): TopicCoverId {
  let best: { id: TopicCoverId; score: number } | null = null;
  for (const rule of TOPIC_RULES) {
    let score = 0;
    for (const needle of rule.needles) {
      if (title.includes(needle)) score += 6;
      if (labels.some((label) => label.includes(needle))) score += 3;
    }
    if (score > 0 && (!best || score > best.score)) best = { id: rule.id, score };
  }
  if (best) return best.id;

  // "שטח" / "סוכן" appear in almost every title — no signal; field posts default to the road cover.
  return hashSeed(seed) % 2 === 0 ? "vehicle" : "tactics";
}

function topicFallbackPaths(title: string, labels: string[], seed: string): string[] {
  const topic = pickTopicCoverId(title, labels, seed);
  const crossPool = topic === "ceramics" ? TOPIC_PHOTOS.ceramics : ALL_NON_CERAMICS_PHOTOS;
  return uniquePaths([
    ...rotatePool(TOPIC_PHOTOS[topic], seed || title),
    ...rotatePool(crossPool, seed || title),
    ...ALL_TOPIC_COVER_PATHS,
  ]);
}

export function getTopicCoverPath(title: string, labels: string[], seed = ""): string {
  return topicFallbackPaths(title, labels, seed)[0] ?? TOPIC_COVERS.vehicle;
}

/**
 * In-article usable photos first, then a topic-rotated pool of distinct
 * fallbacks. Callers that show several cards together should use
 * `assignUniqueCovers` so two גיוס posts are not the same café still.
 */
export function pickCoverCandidates(post: CoverPostInput): string[] {
  const inBody = post.body ?? "";
  const inArticleRefs = extractBodyImages(inBody);
  const inArticleUsable = inArticleRefs
    .filter((image) => isUsableInPostCover(image))
    .map((image) => image.src);
  const inArticleUnusableSrcs = new Set(
    inArticleRefs.filter((image) => !isUsableInPostCover(image)).map((image) => image.src)
  );

  const declared = (post.images || []).filter(
    (src) => !inArticleUnusableSrcs.has(src) && isUsableInPostCover({ src })
  );

  return uniquePaths([...declared, ...inArticleUsable, ...topicFallbackPaths(post.title, post.labels, post.id)]);
}

export function pickCoverImage(post: CoverPostInput): string {
  return pickCoverCandidates(post)[0] ?? TOPIC_COVERS.vehicle;
}

/**
 * Balanced unique assignment for a visible set of cards (related grid, homepage,
 * paginated listing, and search index). Guarantees every photo in the pool is used
 * once before any repeats, and enforces a minimum distance gap between repeated covers.
 */
export function assignUniqueCovers(posts: CoverPostInput[]): string[] {
  const counts = new Map<string, number>();
  const lastIndex = new Map<string, number>();
  const minGap = Math.min(40, Math.max(12, ALL_NON_CERAMICS_PHOTOS.length - 4));

  return posts.map((post, idx) => {
    const candidates = pickCoverCandidates(post);
    const pool = candidates.filter((src) => !src.endsWith(".svg"));
    const effective = pool.length > 0 ? pool : candidates;

    // 1. Prefer an unused photo from the post's own candidates (topic-first).
    let chosen = effective.find((src) => (counts.get(src) ?? 0) === 0);

    // 2. Once all candidates have been used, pick the least-used photo outside the cooldown window.
    if (!chosen) {
      let bestScore = Number.POSITIVE_INFINITY;
      for (const src of effective) {
        const usedCount = counts.get(src) ?? 0;
        const prevIdx = lastIndex.get(src);
        const dist = prevIdx === undefined ? 9999 : idx - prevIdx;
        const recencyPenalty = dist < minGap ? (minGap - dist) * 100 : 0;
        const score = usedCount * 1000 + recencyPenalty;
        if (score < bestScore) {
          bestScore = score;
          chosen = src;
        }
      }
    }

    const finalSrc = chosen ?? candidates[0] ?? TOPIC_COVERS.vehicle;
    counts.set(finalSrc, (counts.get(finalSrc) ?? 0) + 1);
    lastIndex.set(finalSrc, idx);
    return finalSrc;
  });
}
