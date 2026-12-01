import fs from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";

const ROOT = path.resolve(import.meta.dirname, "..");
const BASE = path.join(ROOT, "tests/e2e/artifacts/mobile-buttons");
const BEFORE_DIR = path.join(BASE, "before");
const AFTER_DIR = path.join(BASE, "after");
const DIFF_DIR = path.join(BASE, "diff");
fs.mkdirSync(DIFF_DIR, { recursive: true });

const files = fs.existsSync(AFTER_DIR) ? fs.readdirSync(AFTER_DIR).filter((f) => f.endsWith(".png")) : [];
const summary = [];

for (const file of files) {
  const bPath = path.join(BEFORE_DIR, file);
  const aPath = path.join(AFTER_DIR, file);
  if (!fs.existsSync(bPath)) continue;

  const img1 = PNG.sync.read(fs.readFileSync(bPath));
  const img2 = PNG.sync.read(fs.readFileSync(aPath));
  if (img1.width !== img2.width || img1.height !== img2.height) {
    summary.push({ file, status: "size_mismatch" });
    continue;
  }

  const diff = new PNG({ width: img1.width, height: img1.height });
  const diffPixels = pixelmatch(img1.data, img2.data, diff.data, img1.width, img1.height, { threshold: 0.1 });
  const pct = +((diffPixels / (img1.width * img1.height)) * 100).toFixed(2);
  fs.writeFileSync(path.join(DIFF_DIR, file), PNG.sync.write(diff));
  summary.push({ file, diffPixels, pct });
}

console.log(`Visual diff completed for ${summary.length} screenshots:`);
for (const s of summary.filter((x) => x.diffPixels > 0 || x.status)) {
  console.log(`  ${s.file}: ${s.diffPixels ?? s.status} px (${s.pct ?? 0}%)`);
}
