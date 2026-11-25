/**
 * Colour emoji (blue shield, purple sparkles, yellow folders) break the brand palette
 * (CLAUDE.md fixed rule 3). Rather than hunt hundreds of them page by page, the build
 * swaps every emoji in visible text for a line icon in the surrounding text colour
 * (EMOJI_ICON), or, for the rare ones without one, wraps it in <span class="emo">,
 * which global.css draws as a one-colour glyph.
 *
 * Only text between tags is touched: never attributes (alt, aria-label, title), and
 * never inside script, style, title, textarea, option or head.
 */

const VS16 = String.fromCharCode(0xfe0f);
const ZWJ = String.fromCharCode(0x200d);

/** One emoji: a pictograph, optional VS16, optional ZWJ joins (family emoji). */
const EMOJI = new RegExp(`\\p{Extended_Pictographic}${VS16}?(?:${ZWJ}\\p{Extended_Pictographic}${VS16}?)*`, "gu");

/** Plain typographic symbols that are pictographic in Unicode but read as text: leave them. */
const KEEP = new Set(["©", "®", "™", "✓", "✔", "✕", "✖", "✗", "✘", "★", "☆", "‼", "⁉", "〰"]);

const bare = (m: string) => m.split(VS16).join("");

const isKept = (match: string) => {
  const cp = match.codePointAt(0) ?? 0;
  // Arrows (← → ↔ ↺ …) are text in this site's copy.
  if (cp >= 0x2190 && cp <= 0x21ff) return true;
  return KEEP.has(bare(match));
};

/** Line icons (24x24, stroke = text colour) for the emoji this site actually uses. */
const LINE_ICONS: Record<string, string> = {
  doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M10 12h5M10 15.5h5M10 8.5h2"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  scale: '<path d="M12 4v16M8 20h8M5 8h14"/><path d="M5 8l-2.5 6a2.5 2.5 0 0 0 5 0zM19 8l-2.5 6a2.5 2.5 0 0 0 5 0z"/>',
  court: '<path d="M3 9.5L12 4l9 5.5"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20.5h18"/>',
  shield: '<path d="M12 3l7 3v5.5c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6z"/><path d="M9 12l2 2 4-4"/>',
  car: '<path d="M5 16v-4l2-4.5h10L19 12v4"/><path d="M3.5 16h17v2.5h-17z"/><circle cx="7.5" cy="18.5" r="1.5"/><circle cx="16.5" cy="18.5" r="1.5"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  chart: '<path d="M4 20h16"/><path d="M7 16v-5M12 16V7M17 16v-8"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16v4M17 18h4"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4M8.5 20h7M10 17h4v3h-4z"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 12.5h18"/>',
  tie: '<path d="M10 3h4l-1 3 2.5 10L12 20.5 8.5 16 11 6z"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>',
  bolt: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>',
  coins: '<ellipse cx="9" cy="7" rx="5" ry="2.5"/><path d="M4 7v4c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5V7"/><path d="M10 15.5c.9 1.3 2.8 2 5 2 2.8 0 5-1.1 5-2.5v-4c0-1.2-1.6-2.2-3.8-2.4"/>',
  money: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.8"/><path d="M6 9.5h.01M18 14.5h.01"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
  handshake: '<path d="M3 12l4-4 4 2 3-2 7 4"/><path d="M7 8l-4 4 6 6 2-1 2 1 6-6"/><path d="M11 13l2 2"/>',
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  phone: '<path d="M5 4h4l1.5 4.5-2.3 1.5a11 11 0 0 0 5.8 5.8l1.5-2.3L20 15v4a1.5 1.5 0 0 1-1.6 1.5A16 16 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  key: '<circle cx="8" cy="15" r="4.5"/><path d="M11.2 11.8L20 3M16.5 6.5l2.5 2.5M14 9l2 2"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  clipboard: '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3h6v1.5M9 11h6M9 15h4"/>',
  clip: '<path d="M20 11.5l-8 8a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.3 8.3a1.7 1.7 0 0 1-2.4-2.4L15 7"/>',
  map: '<path d="M3 6l6-2.5 6 2.5 6-2.5v14.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 3.5v14.5M15 6v14.5"/>',
  hourglass: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
  city: '<path d="M3 21h18M5 21V9l5-3v15M10 21V4l7 3v14M14 10h.01M14 13h.01M14 16h.01M7 12h.01M7 15h.01"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  wrench: '<path d="M14.5 6.5a4.5 4.5 0 0 0 5.9 5.9L13 19.8a2.1 2.1 0 0 1-3-3l7.4-7.4a4.5 4.5 0 0 0-5.9-5.9l3 3-2.1 2.1z"/>',
  bricks: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2a5 5 0 0 1 5.5 5"/>',
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10M10 20v-6h4v6"/>',
  repeat: '<path d="M17 2.5l3 3-3 3"/><path d="M4 11v-1.5a4 4 0 0 1 4-4h12M7 21.5l-3-3 3-3"/><path d="M20 13v1.5a4 4 0 0 1-4 4H4"/>',
  checkcircle: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.5L16 9.5"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>',
  megaphone: '<path d="M3 10v4h3l7 4V6L6 10z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
  printer: '<path d="M7 8V3h10v5"/><rect x="3" y="8" width="18" height="9" rx="2"/><path d="M7 14h10v7H7z"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9.5 9.5h5v5h-5zM9 2.5V6M15 2.5V6M9 18v3.5M15 18v3.5M2.5 9H6M2.5 15H6M18 9h3.5M18 15h3.5"/>',
  cart: '<path d="M3 4h2.5l2.2 11h10.6L20.5 8H6.6"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
  bandage: '<path d="M8.5 3.5l12 12a3.5 3.5 0 0 1-5 5l-12-12a3.5 3.5 0 0 1 5-5z"/><path d="M10.5 10.5h.01M13.5 13.5h.01M10.5 13.5h.01M13.5 10.5h.01"/>',
  camera: '<path d="M3 8.5a2 2 0 0 1 2-2h2.5L9 4.5h6l1.5 2H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  rocket: '<path d="M12 3c3.5 2 5 5.5 5 9.5l-2.5 3h-5L7 12.5C7 8.5 8.5 5 12 3z"/><circle cx="12" cy="10" r="1.6"/><path d="M9.5 15.5L7 19.5M14.5 15.5l2.5 4M12 16v4.5"/>',
  books: '<path d="M4 19.5V5a1.5 1.5 0 0 1 1.5-1.5H19v14H5.5A1.5 1.5 0 0 0 4 19a1.5 1.5 0 0 0 1.5 1.5H19"/><path d="M8 7.5h7"/>',
  warning: '<path d="M12 3.5L2.5 20h19z"/><path d="M12 10v4.5M12 17.5h.01"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  box: '<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/>',
  inbox: '<path d="M3 13l2.5-8h13L21 13v6a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19z"/><path d="M3 13h5l1.5 2.5h5L16 13h5"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  graduation: '<path d="M2 9l10-4.5L22 9l-10 4.5z"/><path d="M6 11v4.5c0 1.5 2.7 3 6 3s6-1.5 6-3V11M22 9v5"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
};

/** Emoji (without VS16) -> line icon name. */
const EMOJI_ICON: Record<string, string> = {
  "📄": "doc", "📃": "doc", "📜": "doc", "📑": "doc", "🧾": "doc",
  "📝": "pen", "✍": "pen", "🖊": "pen", "🖋": "pen",
  "⚖": "scale", "🏛": "court", "🛡": "shield", "🚗": "car", "🚙": "car", "🚘": "car",
  "📁": "folder", "📂": "folder", "🗂": "folder", "🗃": "folder",
  "📊": "chart", "📈": "chart", "📉": "chart", "✨": "sparkle", "🏆": "trophy", "🥇": "trophy", "🏅": "trophy",
  "🧭": "compass", "🎯": "target", "💼": "briefcase", "👔": "tie", "🎤": "mic", "🎙": "mic",
  "❓": "question", "❔": "question", "⚡": "bolt", "💸": "coins", "💰": "coins", "🪙": "coins", "💵": "money", "💲": "money",
  "🧮": "calc", "🤝": "handshake", "📍": "pin", "📌": "pin", "📞": "phone", "☎": "phone", "📱": "phone",
  "🔒": "lock", "🔐": "lock", "🔑": "key", "🔍": "search", "🔎": "search", "🌐": "globe", "🌍": "globe",
  "📧": "mail", "✉": "mail", "📩": "mail", "📨": "mail", "👁": "eye", "👀": "eye", "💡": "bulb",
  "📋": "clipboard", "📎": "clip", "🗺": "map", "⏳": "hourglass", "⌛": "hourglass", "⏱": "hourglass", "⏰": "hourglass",
  "🏙": "city", "🏢": "city", "🏭": "city", "⚙": "gear", "🛠": "wrench", "🔧": "wrench", "🧱": "bricks",
  "👤": "user", "👥": "people", "👪": "people", "🏠": "home", "🏡": "home", "🔁": "repeat", "🔄": "repeat",
  "✅": "checkcircle", "☑": "checkcircle", "💳": "card", "📢": "megaphone", "📣": "megaphone", "🖨": "printer",
  "🤖": "chip", "🛒": "cart", "🩹": "bandage", "📸": "camera", "📷": "camera",
  "📅": "calendar", "🗓": "calendar", "📆": "calendar", "🚀": "rocket", "📚": "books", "📖": "books",
  "⚠": "warning", "🚫": "ban", "⛔": "ban", "🔗": "link", "📦": "box", "📥": "inbox", "📤": "inbox",
  "💬": "chat", "🗨": "chat", "🎓": "graduation", "⭐": "star", "🌟": "star",
};

const lineIcon = (name: string) =>
  `<svg class="emo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LINE_ICONS[name]}</svg>`;

const SKIP_BLOCK = /<(script|style|title|textarea|option|head)\b[^>]*>[\s\S]*?<\/\1\s*>|<!--[\s\S]*?-->/gi;

function wrapText(text: string): string {
  return text.replace(EMOJI, (m) => {
    if (isKept(m)) return m;
    const icon = EMOJI_ICON[bare(m)];
    return icon ? lineIcon(icon) : `<span class="emo" aria-hidden="true">${m}</span>`;
  });
}

/** Text between tags only; tags pass through untouched. Already-wrapped emoji are left alone. */
function wrapSegment(segment: string): string {
  return segment
    .split(/(<[^>]*>)/)
    .map((part, i, parts) => {
      if (part.startsWith("<")) return part;
      if (/<span class="emo"[^>]*>$/.test(parts[i - 1] ?? "")) return part;
      return wrapText(part);
    })
    .join("");
}

/** Replace or wrap emoji in the text nodes of an HTML document. Idempotent. */
export function wrapEmojiInHtml(html: string): string {
  let out = "";
  let last = 0;
  for (const block of html.matchAll(SKIP_BLOCK)) {
    out += wrapSegment(html.slice(last, block.index));
    out += block[0];
    last = (block.index ?? 0) + block[0].length;
  }
  return out + wrapSegment(html.slice(last));
}
