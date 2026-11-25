import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const sw = readFileSync("public/sw.js", "utf8");
const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8"));

test("service worker excludes sensitive paths", () => {
  for (const p of ["/api/", "/admin", "/checkout", "/documents/", "/services/", "/cv-preview", "/doc-preview"]) {
    assert.ok(sw.includes(`"${p}"`), `sw.js must list ${p} as never-handled`);
  }
});

test("service worker handles only same-origin GET", () => {
  assert.match(sw, /req\.method !== "GET"\) return/);
  assert.match(sw, /url\.origin !== self\.location\.origin\) return/);
});

test("manifest is valid and icons exist", () => {
  assert.equal(manifest.lang, "he");
  assert.equal(manifest.dir, "rtl");
  assert.ok(manifest.icons.some((i: { purpose?: string }) => i.purpose === "maskable"));
  for (const i of manifest.icons) assert.ok(existsSync("public" + i.src), i.src);
  assert.ok(existsSync("public/icons/apple-touch-icon.png"));
});
