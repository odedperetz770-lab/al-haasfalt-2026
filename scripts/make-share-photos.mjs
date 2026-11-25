// Makes the photo for each share card's circle with FLUX (prompts: scripts/share-photo-prompts.json),
// rejects images with fake lettering (Llama 3.2 vision, up to 5 tries) and saves scripts/share-photos/<slug>.jpg (600px; not served).
// 1. node node_modules/wrangler/bin/wrangler.js dev --config scripts/flux-worker/wrangler.jsonc --port 8799
// 2. node scripts/make-share-photos.mjs [http://127.0.0.1:8799]   (ONLY=slug,slug to redo some; existing files are kept)
import fs from "node:fs";
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const base = process.argv[2] ?? "http://127.0.0.1:8799";
const prompts = JSON.parse(fs.readFileSync(new URL("./share-photo-prompts.json", import.meta.url), "utf8"));
const outDir = new URL("./share-photos/", import.meta.url);
fs.mkdirSync(outDir, { recursive: true });
const only = process.env.ONLY ? process.env.ONLY.split(",") : null;
const suffix = ", plain empty walls, no televisions, no monitors or phone screens facing the camera, no posters, no signs, no packaging labels, no text, no letters, no logos";

for (const [slug, prompt] of Object.entries(prompts)) {
  if (slug.startsWith("_") || (only && !only.includes(slug))) continue;
  const file = new URL(`${slug}.jpg`, outDir);
  if (!only && fs.existsSync(file)) continue;
  let saved = false;
  for (let attempt = 1; attempt <= 5 && !saved; attempt++) {
    const img = new Uint8Array(await (await fetch(`${base}/?p=${encodeURIComponent(prompt + suffix)}`)).arrayBuffer());
    const check = await (await fetch(base, { method: "POST", body: img })).json();
    const hasText = /^\W*yes\b/i.test(String(check.response ?? ""));
    if (!hasText || attempt === 5) {
      await sharp(img).resize(600, 600).jpeg({ quality: 84, mozjpeg: true }).toFile(fileURLToPath(file));
      saved = true;
      console.log(`${slug}: saved (try ${attempt}${hasText ? ", text flagged - check by eye" : ""})`);
    }
  }
}
