// Makes a WebP copy (max 1600px wide, q80) next to every PNG/JPG over 50KB in public/.
// Originals stay: og:image keeps using them. Usage: node scripts/images-to-webp.cjs
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const files = [];
(function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p);
    else if (/\.(png|jpe?g)$/i.test(name) && st.size > 50_000) files.push(p);
  }
})("public");

(async () => {
  let made = 0;
  let skipped = 0;
  for (const p of files) {
    const out = p.replace(/\.(png|jpe?g)$/i, ".webp");
    if (fs.existsSync(out)) continue;
    try {
      await sharp(p, { failOn: "none" }).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toFile(out);
      made++;
    } catch (err) {
      skipped++;
      if (fs.existsSync(out)) fs.unlinkSync(out);
    }
  }
  console.log(`${made} new WebP files (${files.length} images checked, ${skipped} skipped)`);
})();
