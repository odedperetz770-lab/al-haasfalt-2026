// Generates the PWA icons and public/favicon.svg from the site's own mark (src/components/BrandMark.astro:
// two road/peak lines). Light lines on the brand blue. Run: node scripts/make-pwa-icons.mjs
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const BG = "#1F5FBF"; // brand blue, direction A (Oded 14.11)
const FG = "#F3EBDD"; // the cream the header uses for BrandMark
// Take the two <path> elements from BrandMark and recolour their strokes.
const mark = readFileSync(join(root, "src/components/BrandMark.astro"), "utf8");
const paths = (mark.match(/<path[\s\S]*?\/>/g) || [])
  .map((p) => p.replace(/\sclass="[^"]*"/, "").replace(/stroke="[^"]*"/, `stroke="${FG}"`))
  .join("");
if (!paths) throw new Error("BrandMark paths not found");

// The mark lives in a 32x32 box with the lines between y=6 and y=24; shift it down 1 unit to centre it.
const markSvg = (size) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="${size}" height="${size}" fill="none"><g transform="translate(0 1)">${paths}</g></svg>`;

// favicon.svg: rounded brown square with the mark.
writeFileSync(
  join(root, "public/favicon.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="${BG}"/><g transform="translate(0 1)">${paths}</g></svg>\n`,
);
console.log("wrote favicon.svg");

// [file, canvas size, mark share of the canvas]. Maskable keeps the mark inside the 80% safe zone.
const targets = [
  ["icon-192.png", 192, 0.7],
  ["icon-512.png", 512, 0.7],
  ["icon-512-maskable.png", 512, 0.55],
  ["apple-touch-icon.png", 180, 0.7],
];

mkdirSync(join(root, "public/icons"), { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
for (const [file, size, share] of targets) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(
    `<body style="margin:0;background:${BG};display:grid;place-items:center;width:${size}px;height:${size}px">${markSvg(Math.round(size * share))}</body>`,
  );
  await page.screenshot({ path: join(root, "public/icons", file) });
  await page.close();
  console.log("wrote", file);
}
await browser.close();
