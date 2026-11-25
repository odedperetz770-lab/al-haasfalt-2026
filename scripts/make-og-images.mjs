// Facebook/WhatsApp share images: every page photo gets a 1200x630 JPG twin under
// public/og/img/<name>.jpg (cover crop, ~50-100 KB). BaseLayout uses the twin when it exists,
// so a share never pulls a multi-megabyte original. Re-run after adding blog images:
//   node scripts/make-og-images.mjs
import { readdirSync, mkdirSync, statSync, existsSync } from "node:fs";
import { join, parse } from "node:path";
import sharp from "sharp";

const roots = ["public/images/blog", "public/images/hero", "public/images/about", "public/images/trainings", "public/images/illustrations"];
const out = "public/og/img";
mkdirSync(out, { recursive: true });
let made = 0;
for (const root of roots) {
  if (!existsSync(root)) continue;
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) { walk(p); continue; }
      const { name: base, ext } = parse(name);
      if (![".jpg", ".jpeg", ".png", ".webp"].includes(ext.toLowerCase())) continue;
      const dest = join(out, `${base}.jpg`);
      if (existsSync(dest)) continue;
      sharp(p).resize(1200, 630, { fit: "cover", position: "attention" }).flatten({ background: "#0A192F" })
        .jpeg({ quality: 78, mozjpeg: true, progressive: true }).toFile(dest).catch((e) => console.error(p, e.message));
      made++;
    }
  };
  walk(root);
}
console.log(`og twins queued: ${made}`);
