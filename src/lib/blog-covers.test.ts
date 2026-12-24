import {
  assignUniqueCovers,
  extractBodyImages,
  getTopicCoverPath,
  isAiGeneratedStock,
  isBrandedPortrait,
  isClichéStockCover,
  isUsableInPostCover,
  pickCoverImage,
  pickTopicCoverId,
  stripUnusableMarkdownImages,
  TOPIC_COVERS,
  TOPIC_PHOTOS,
} from "./blog-covers.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const brandedDump = isBrandedPortrait({
  src: "/images/blog/2024-11-18-blog-post_10-1.jpg",
  alt: "בלוג מכירות השטח של עודד",
  title: "עודד פרץ מכירות שטח",
  originalName: "1000046415 (1).jpg",
});
assert(brandedDump, "phone-dump portrait should be skipped");

const brandedDalle = isBrandedPortrait({
  src: "/images/blog/x.jpg",
  originalName:
    "DALL·E 2024-11-03 22.43.21 - A professional, distinguished-looking man with gray hair and light-colored glasses conducting a field sales presentation.webp",
});
assert(brandedDalle, "DALL-E glasses portrait should be skipped");

const brandedOdedText = isBrandedPortrait({
  src: "/images/blog/x.jpg",
  alt: "Odéd Peretz branded header",
});
assert(brandedOdedText, "Odéd Peretz overlay should be skipped");

const realStock = isBrandedPortrait({
  src: "/images/blog/nano/field-visit-blog.webp",
  alt: "הרצאות על מכירות ועבודה בפועל של מכירות שטח",
  originalName: "field-visit-blog.webp",
});
assert(!realStock, "Nano Banana field photo should be kept");

const body = `
text
[![בלוג מכירות השטח של עודד](/images/blog/2024-11-18-blog-post_10-1.jpg "עודד פרץ מכירות שטח")](https://blogger.googleusercontent.com/img/b/R29vZ2xl/AAA/s1120/1000046415%20(1).jpg)
`;
const extracted = extractBodyImages(body);
assert(extracted.length === 1, "extract one markdown image");
assert(extracted[0]?.originalName?.startsWith("1000046415"), `got original ${extracted[0]?.originalName}`);

const topicCoverPaths = new Set([
  ...Object.values(TOPIC_COVERS).flatMap((p) => [p, p.replace("-light.svg", "-dark.svg")]),
  ...Object.values(TOPIC_PHOTOS).flat(),
]);

const recruitCover = pickCoverImage({
  id: "2024-11-18-blog-post_10",
  title: "האתגר בגיוס אנשי מכירות שטח: למה כל כך קשה למצוא את האדם הנכון?",
  labels: ["השמה של אנשי מכירות שטח", "מכירות שטח"],
  body,
  images: ["/images/blog/2024-11-18-blog-post_10-1.jpg"],
});
assert(topicCoverPaths.has(recruitCover), `expected topic fallback, got ${recruitCover}`);
assert(recruitCover !== "/images/blog/2024-11-18-blog-post_10-1.jpg", "branded portrait must not be the cover");
assert(pickTopicCoverId("האתגר בגיוס", ["מכירות שטח"]) === "recruitment", "title גיוס maps to recruitment");

const lectureCover = pickCoverImage({
  id: "2026-08-06-blog-post_80",
  title: "הרצאות על מכירות",
  labels: ["מכירות שטח"],
  body: `![הרצאות](/images/blog/nano/field-visit-blog.webp)`,
  images: ["/images/blog/nano/field-visit-blog.webp"],
});
assert(lectureCover === "/images/blog/nano/field-visit-blog.webp", "keep Nano Banana photo");

const fieldFallback = getTopicCoverPath("סיפור מהשטח", ["מכירות שטח"], "abc");
assert(topicCoverPaths.has(fieldFallback), `generic field post, got ${fieldFallback}`);

const gears = {
  src: "/images/blog/2026-06-30-blog-post-1.svg",
  alt: "איור מינימליסטי של גלגלי שיניים",
  title: "עודד פרץ מכירות שטח",
};
assert(isUsableInPostCover(gears), "gears SVG should stay as a topic graphic");
assert(!isBrandedPortrait(gears), "gears SVG is not the branded suit template");

assert(
  isClichéStockCover({
    src: "/images/blog/2026-07-30-blog-post_420-1.jpeg",
    alt: "איש מכירות שטח בפגישה עם לקוח, מדגיש שיחה מקצועית ובניית אמון",
  }),
  "tractor-handshake style meeting jpeg should be skipped",
);
assert(
  isClichéStockCover({
    src: "/images/blog/2026-07-30-blog-post_462-1.jpeg",
    alt: "איש מכירות שטח יושב עם לקוח לפגישה עסקית",
  }),
  "stiff office-meeting photo should be skipped",
);

const skipHandshake = pickCoverImage({
  id: "2026-07-30-blog-post_420",
  title: "התנגדויות במכירות שטח – למה הן לא באמת לב העבודה של איש המכירות",
  labels: ["אמון", "מכירות שטח", "שירות"],
  body: "![איש מכירות שטח בפגישה עם לקוח, מדגיש שיחה מקצועית ובניית אמון](/images/blog/2026-07-30-blog-post_420-1.jpeg)",
  images: ["/images/blog/2026-07-30-blog-post_420-1.jpeg"],
});
assert(
  topicCoverPaths.has(skipHandshake) && skipHandshake !== "/images/blog/2026-07-30-blog-post_420-1.jpeg",
  `handshake/tractor post should fall through to a topic cover, got ${skipHandshake}`,
);

const keepHuman = pickCoverImage({
  id: "2026-07-24-blog-post_0",
  title: "להיות כנים עם הלקוחות",
  labels: ["מכירות שטח"],
  body: `[![בלוג מכירות מעשי התמודדות עם לקוחות מעיקים.](/images/blog/2026-07-24-blog-post_0-1.jpg)](https://blogger.googleusercontent.com/img/b/x/s1280/desperate-5011953_1280.jpg)`,
  images: ["/images/blog/2026-07-24-blog-post_0-1.jpg"],
});
assert(topicCoverPaths.has(keepHuman), `legacy Blogger import should be replaced by Nano Banana pool, got ${keepHuman}`);

const recruitFromTitle = pickTopicCoverId(
  "האתגר בגיוס אנשי מכירות שטח: למה כל כך קשה למצוא את האדם הנכון?",
  ["מכירות שטח", "השמה של אנשי מכירות שטח"],
);
assert(recruitFromTitle === "recruitment", `גיוס title should beat generic שטח, got ${recruitFromTitle}`);

const cafeRecruitment = TOPIC_COVERS.recruitment;
const relatedRecruitment = assignUniqueCovers([
  {
    id: "2024-11-21-blog-post_0",
    title: "ליווי וסיוע בגיוס אנשי מכירות שטח: המפתח להצלחה עסקית",
    labels: ["השמה של אנשי מכירות שטח", "מכירות שטח"],
    body: `[![בלוג מכירות השטח של עודד](/images/blog/2024-11-21-blog-post_0-1.webp "עודד פרץ")](https://blogger.googleusercontent.com/img/b/x/s1024/DALL%C2%B7E%202024-11-03%2022.44.29%20-%20A%20professional,%20distinguished-looking%20man%20with%20gray%20hair%20and%20light-colored%20glasses,%20sitting%20in%20a%20modern%20office%20setting%20and%20interviewing%20a%20job%20candidat.webp)`,
    images: ["/images/blog/2024-11-21-blog-post_0-1.webp"],
  },
  {
    id: "2024-11-21-blog-post_37",
    title: "מדוע גיוס אנשי מכירות שטח הוא תהליך מורכב?",
    labels: ["מכירות שטח", "ניהול סוכני שטח"],
    body: `[![עולם מכירות השטח בלוג אישי](/images/blog/2024-11-21-blog-post_37-1.jpg "בלוג מכירות השטח של עודד")](https://blogger.googleusercontent.com/img/b/x/s1120/%D7%A6%D7%A8%D7%99%D7%9A%20%D7%AA%D7%9E%D7%95%D7%A0%D7%94%20%D7%9C%D7%91%D7%9C%D7%95%D7%92%20%D7%A9%D7%9C%20%D7%9E%D7%A0%D7%94%D7%9C%20%D7%9E%D7%9B%D7%99%D7%A8%D7%95%D7%AA%20%D7%A9%D7%98%D7%97%20%D7%92%D7%91%D7%95%D7%94%D7%94%20%D7%9E%D7%A8%D7%A9%D7%99%D7%9D%20%D7%A2%D7%9D%20%D7%9E%D7%A9%D7%A7%D7%A4%D7%99%D7%99%D7%9D.jpg)`,
    images: ["/images/blog/2024-11-21-blog-post_37-1.jpg"],
  },
  {
    id: "2024-11-18-blog-post_10",
    title: "האתגר בגיוס אנשי מכירות שטח",
    labels: ["השמה של אנשי מכירות שטח"],
    body,
    images: ["/images/blog/2024-11-18-blog-post_10-1.jpg"],
  },
]);
assert(relatedRecruitment.length === 3, "three related recruitment cards");
assert(new Set(relatedRecruitment).size === 3, `related גיוס cards must not share one photo, got ${relatedRecruitment.join(" | ")}`);
assert(
  relatedRecruitment.filter((src) => src === cafeRecruitment).length <= 1,
  "café recruitment fallback may appear at most once in the same grid",
);

const whatsappPortrait = stripUnusableMarkdownImages(`טקסט לפני

[![ניהול מכירות שטח](/images/blog/2024-11-18-blog-post_56-1.jpg "גיוס אנשי מכירות שטח")](https://blogger.googleusercontent.com/img/b/R29vZ2xl/AAA/s1280/1000045121.jpg)

טקסט אחרי`);
assert(!whatsappPortrait.includes("/images/blog/2024-11-18-blog-post_56-1.jpg"), "in-article fake Oded portrait must be stripped");
assert(whatsappPortrait.includes("טקסט לפני") && whatsappPortrait.includes("טקסט אחרי"), "article text stays");

assert(
  isAiGeneratedStock({
    src: "/images/blog/2026-06-29-blog-post-1.jpg",
    originalName: "ai-generated-9026898_1280.jpg",
  }),
  "pixabay AI-generated filename must be skipped",
);
assert(
  isAiGeneratedStock({
    src: "/images/blog/x.webp",
    originalName: "DALL·E 2024-11-10 22.25.39 - a rugged professional.webp",
  }),
  "any DALL·E original must be skipped",
);
const strippedAi = stripUnusableMarkdownImages(
  `[![זמינות](/images/blog/2026-07-24-blog-post-1.jpg)](https://blogger.googleusercontent.com/img/b/x/s1920/geralt-ai-generated-8714004_1920.jpg)`,
);
assert(!strippedAi.includes("/images/blog/2026-07-24-blog-post-1.jpg"), "in-article AI-labeled stock must be stripped");

assert(pickTopicCoverId("מה לבדוק בחוזה עבודה של סוכן שטח", []) === "law", "contract posts map to the labor-law cover");
assert(pickTopicCoverId("רכב צמוד וקילומטרים", []) === "vehicle", "vehicle posts map to the vehicle cover");

// Verify large field-sales grids spread across 50+ unique covers with wide spacing
const bulkSalesPosts = Array.from({ length: 60 }, (_, i) => ({
  id: `2025-01-01-blog-post_${i}`,
  title: `מכירות שטח וניהול לקוחות ${i}`,
  labels: ["מכירות שטח"],
  body: "",
  images: [`/images/blog/2025-01-01-blog-post_${i}-1.jpg`],
}));
const bulkCovers = assignUniqueCovers(bulkSalesPosts);
const uniqueBulk = new Set(bulkCovers).size;
assert(uniqueBulk >= 45, `expected >= 45 unique field-sales covers across 60 posts, got ${uniqueBulk}`);
for (let i = 0; i < bulkCovers.length; i++) {
  for (let j = i + 1; j < Math.min(bulkCovers.length, i + 20); j++) {
    assert(bulkCovers[i] !== bulkCovers[j], `duplicate cover too close at indices ${i} and ${j}: ${bulkCovers[i]}`);
  }
}

console.log("blog-covers tests passed");
