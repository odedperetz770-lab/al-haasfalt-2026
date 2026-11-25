// Screenshots every #card-<slug> in the gallery from make-share-cards.mjs to <outDir>/<slug>.jpg (1200x630).
// Usage: node scripts/shoot-share-cards.mjs <cards.html> [outDir=public/og]
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const [html, outDir = "public/og"] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const page = await browser.newPage({ viewport: { width: 1240, height: 800 } });
await page.goto(pathToFileURL(html).href);
await page.evaluate(() => document.fonts.ready);
for (const card of await page.$$(".card")) {
  const slug = (await card.getAttribute("id")).replace("card-", "");
  await sharp(await card.screenshot()).jpeg({ quality: 86, mozjpeg: true }).toFile(`${outDir}/${slug}.jpg`);
}
await browser.close();
