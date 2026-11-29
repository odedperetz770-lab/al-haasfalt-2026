import { existsSync } from "node:fs";
import { join } from "node:path";

/**
 * Displayed images use the WebP copy when one sits next to the original in public/
 * (made by scripts/images-to-webp). og:image keeps the original: some share previews
 * (older WhatsApp clients) do not render WebP. Runs at build time only.
 */
export function displayImage(src: string | undefined): string | undefined {
  if (!src || (!src.startsWith("/images/") && !src.startsWith("/cv-entry/")) || !/\.(png|jpe?g)$/i.test(src)) return src;
  const webp = src.replace(/\.(png|jpe?g)$/i, ".webp");
  return existsSync(join(process.cwd(), "public", webp)) ? webp : src;
}
