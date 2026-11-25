import assert from "node:assert/strict";
import { wrapEmojiInHtml } from "./mono-emoji.ts";

const VS16 = String.fromCharCode(0xfe0f);
const wrapped = (e: string) => `<span class="emo" aria-hidden="true">${e}</span>`;

// Known emoji become line icons, with or without VS16.
assert.match(wrapEmojiInHtml(`<p>🛡${VS16} מגן נהג</p>`), /^<p><svg class="emo-icon"[^>]*><path d="M12 3l7 3/);
assert.equal(wrapEmojiInHtml("<p>⚖ x</p>"), wrapEmojiInHtml(`<p>⚖${VS16} x</p>`));

// Emoji without a line icon are wrapped for the one-colour CSS, ZWJ sequences whole.
assert.equal(wrapEmojiInHtml("<i>🦄</i>"), `<i>${wrapped("🦄")}</i>`);
const family = "👨‍👩‍👧";
assert.equal(wrapEmojiInHtml(`<b>${family}</b>`), `<b>${wrapped(family)}</b>`);

// Attributes, scripts, styles, titles and options are left alone.
const untouched = [
  '<img alt="📄 קורות חיים">',
  '<a aria-label="⚖ תביעה">x</a>',
  '<script>const a = "📊";</script>',
  "<style>.x::before{content:'📍'}</style>",
  "<head><title>📄 כותרת</title></head>",
  "<select><option>🚗 רכב</option></select>",
  "<!-- 🎯 -->",
];
for (const html of untouched) assert.equal(wrapEmojiInHtml(html), html, html);

// Typographic symbols and arrows stay text.
assert.equal(wrapEmojiInHtml("<p>✓ ✕ ★ © ← ↔</p>"), "<p>✓ ✕ ★ © ← ↔</p>");

// Idempotent.
const once = wrapEmojiInHtml("<li>📁 תיק 🦄</li>");
assert.equal(wrapEmojiInHtml(once), once);

console.log("mono-emoji.test.ts ok");
