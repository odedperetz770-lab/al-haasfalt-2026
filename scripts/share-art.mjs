// Brand illustrations in the site palette (dark brown, burgundy, cream) for share cards and empty page areas.
// viewBox 0 0 320 320, no text inside the art.
const N = "#2E2118", G = "#6E3226", L = "#F3EBDD", M = "#D4C7B5", W = "#ffffff";

const stars = (pts) => pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${G}"/>`).join("");

export const ART = {
  cv: `<rect x="70" y="30" width="180" height="250" rx="16" fill="${W}" stroke="${M}" stroke-width="4"/>
    <circle cx="120" cy="88" r="28" fill="${L}"/><circle cx="120" cy="80" r="11" fill="${N}"/><path d="M98 108 q22 -26 44 0" fill="${N}"/>
    <rect x="160" y="70" width="70" height="10" rx="5" fill="${N}"/><rect x="160" y="90" width="50" height="8" rx="4" fill="${M}"/>
    ${[140, 164, 188, 212, 236].map((y, i) => `<rect x="94" y="${y}" width="${i % 2 ? 110 : 132}" height="8" rx="4" fill="${M}"/>`).join("")}
    <circle cx="238" cy="244" r="34" fill="${G}"/><path d="M222 244 l11 12 l22 -24" fill="none" stroke="${N}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`,

  contract: `<rect x="60" y="34" width="170" height="240" rx="14" fill="${W}" stroke="${M}" stroke-width="4"/>
    ${[66, 88, 110, 132, 154, 176].map((y, i) => `<rect x="84" y="${y}" width="${i % 3 === 2 ? 80 : 122}" height="8" rx="4" fill="${M}"/>`).join("")}
    <path d="M86 228 c14 -18 22 6 34 -6 s16 -12 26 4" fill="none" stroke="${N}" stroke-width="4" stroke-linecap="round"/>
    <rect x="84" y="240" width="110" height="3" fill="${N}"/>
    <circle cx="232" cy="200" r="46" fill="none" stroke="${N}" stroke-width="12"/><circle cx="232" cy="200" r="38" fill="${L}" opacity="0.7"/>
    <path d="M264 234 l34 34" stroke="${N}" stroke-width="16" stroke-linecap="round"/><circle cx="218" cy="186" r="9" fill="${W}"/>`,

  court: `<rect x="40" y="262" width="240" height="18" rx="6" fill="${N}"/><rect x="60" y="246" width="200" height="16" rx="5" fill="${M}"/>
    <rect x="152" y="70" width="16" height="178" fill="${N}"/><circle cx="160" cy="62" r="14" fill="${G}"/>
    <rect x="70" y="92" width="180" height="10" rx="5" fill="${N}"/>
    <path d="M90 102 l-34 76 h68 z" fill="none" stroke="${N}" stroke-width="4"/><path d="M230 102 l-34 76 h68 z" fill="none" stroke="${N}" stroke-width="4"/>
    <path d="M52 178 q38 34 76 0 z" fill="${G}"/><path d="M192 178 q38 34 76 0 z" fill="${G}"/>`,

  letter: `<rect x="40" y="110" width="240" height="160" rx="14" fill="${N}"/>
    <rect x="72" y="40" width="176" height="170" rx="10" fill="${W}" stroke="${M}" stroke-width="4"/>
    ${[70, 92, 114, 136].map((y, i) => `<rect x="96" y="${y}" width="${i === 3 ? 70 : 128}" height="8" rx="4" fill="${M}"/>`).join("")}
    <path d="M40 124 l120 86 l120 -86 v132 a14 14 0 0 1 -14 14 h-212 a14 14 0 0 1 -14 -14 z" fill="#54453A"/>
    <circle cx="232" cy="236" r="30" fill="${G}"/><circle cx="232" cy="236" r="18" fill="none" stroke="${N}" stroke-width="5"/>`,

  driver: `<path d="M0 250 L320 230 L320 320 L0 320 Z" fill="${N}"/><path d="M20 282 L300 264" stroke="${G}" stroke-width="6" stroke-dasharray="30 20" stroke-linecap="round"/>
    <rect x="70" y="120" width="180" height="90" rx="22" fill="${W}" stroke="${N}" stroke-width="6"/><path d="M100 120 l20 -40 h80 l20 40" fill="${L}" stroke="${N}" stroke-width="6" stroke-linejoin="round"/>
    <circle cx="110" cy="214" r="20" fill="${N}"/><circle cx="210" cy="214" r="20" fill="${N}"/>
    <rect x="86" y="146" width="30" height="14" rx="7" fill="${G}"/><rect x="204" y="146" width="30" height="14" rx="7" fill="${G}"/>
    <g transform="rotate(10 250 70)"><rect x="200" y="30" width="96" height="70" rx="8" fill="${W}" stroke="${M}" stroke-width="4"/><rect x="214" y="48" width="64" height="7" rx="3" fill="${M}"/><rect x="214" y="64" width="44" height="7" rx="3" fill="${M}"/><circle cx="276" cy="84" r="9" fill="#9B3A2C"/></g>`,

  timing: `<path d="M160 320 L160 200 Q160 170 110 150 L40 124" fill="none" stroke="${N}" stroke-width="44" stroke-linecap="round"/>
    <path d="M160 200 Q160 170 210 150 L280 124" fill="none" stroke="${N}" stroke-width="44" stroke-linecap="round"/>
    <path d="M160 316 L160 210" stroke="${G}" stroke-width="5" stroke-dasharray="16 12"/>
    <path d="M150 188 Q120 160 60 138" fill="none" stroke="${G}" stroke-width="5" stroke-dasharray="14 12"/><path d="M170 188 Q200 160 260 138" fill="none" stroke="${G}" stroke-width="5" stroke-dasharray="14 12"/>
    <path d="M60 60 L110 34 L160 70 L214 40 L262 74" fill="none" stroke="${M}" stroke-width="2.5"/>
    ${stars([[60, 60, 7], [110, 34, 5], [160, 70, 8], [214, 40, 5], [262, 74, 7], [34, 100, 3], [292, 30, 3], [190, 96, 3]])}
    <path d="M272 108 a20 20 0 1 1 -10 -36 a16 16 0 1 0 10 36 z" fill="${G}" transform="translate(-6 -50)"/>`,

  match: `<circle cx="96" cy="120" r="34" fill="${N}"/><path d="M40 250 q56 -110 112 0 z" fill="${N}"/>
    <circle cx="224" cy="120" r="34" fill="${M}"/><path d="M168 250 q56 -110 112 0 z" fill="${M}"/>
    <path d="M96 70 Q160 10 224 70" fill="none" stroke="${G}" stroke-width="6" stroke-dasharray="14 10" stroke-linecap="round"/>
    <circle cx="160" cy="34" r="18" fill="${G}"/><path d="M152 34 l6 6 l10 -12" fill="none" stroke="${N}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,

  interview: `<rect x="30" y="50" width="170" height="110" rx="24" fill="${N}"/><path d="M70 160 l-10 36 l40 -36 z" fill="${N}"/>
    ${[80, 104, 128].map((y, i) => `<rect x="56" y="${y}" width="${i === 2 ? 70 : 118}" height="9" rx="4" fill="${W}" opacity="0.85"/>`).join("")}
    <rect x="120" y="170" width="170" height="100" rx="24" fill="${G}"/><path d="M250 270 l10 32 l-40 -32 z" fill="${G}"/>
    ${[196, 220].map((y, i) => `<rect x="146" y="${y}" width="${i ? 80 : 118}" height="9" rx="4" fill="${N}" opacity="0.8"/>`).join("")}`,

  calc: `<rect x="80" y="30" width="160" height="250" rx="22" fill="${N}"/><rect x="100" y="52" width="120" height="50" rx="10" fill="${L}"/>
    <rect x="150" y="70" width="56" height="14" rx="5" fill="${N}"/>
    ${[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => `<rect x="${102 + c * 40}" y="${120 + r * 46}" width="32" height="34" rx="8" fill="${r === 2 && c === 2 ? G : "#6B5B4D"}"/>`)).join("")}
    <circle cx="250" cy="250" r="36" fill="${G}"/><text x="250" y="266" text-anchor="middle" font-family="H, sans-serif" font-weight="900" font-size="46" fill="${N}">₪</text>`,
  map: `<path d="M30 90 L110 60 L210 90 L290 60 V250 L210 280 L110 250 L30 280 Z" fill="${W}" stroke="${M}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M110 60 V250 M210 90 V280" stroke="${M}" stroke-width="4"/>
    <path d="M40 200 Q120 150 170 190 T290 150" fill="none" stroke="${G}" stroke-width="6" stroke-dasharray="16 12" stroke-linecap="round"/>
    ${[[70, 230], [150, 120], [250, 210], [235, 120]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${N}"/>`).join("")}
    <path d="M160 40 a40 40 0 0 1 40 40 c0 34 -40 74 -40 74 s-40 -40 -40 -74 a40 40 0 0 1 40 -40 z" fill="${N}"/><circle cx="160" cy="80" r="15" fill="${G}"/>`,

  checklist: `<rect x="70" y="36" width="180" height="250" rx="16" fill="${W}" stroke="${M}" stroke-width="4"/>
    <rect x="120" y="22" width="80" height="30" rx="10" fill="${N}"/>
    ${[80, 130, 180, 230].map((y, i) => `<rect x="94" y="${y}" width="26" height="26" rx="7" fill="${i < 3 ? G : L}" stroke="${N}" stroke-width="3"/>${i < 3 ? `<path d="M100 ${y + 13} l6 7 l11 -13" fill="none" stroke="${N}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` : ""}<rect x="134" y="${y + 8}" width="${i % 2 ? 70 : 92}" height="10" rx="5" fill="${M}"/>`).join("")}`,
  // Ceramics articles: a tiled floor in perspective with a spirit level.
  tiles: `<path d="M20 300 L120 120 H200 L300 300 Z" fill="${W}" stroke="${M}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M120 120 L70 300 M160 120 V300 M200 120 L250 300 M98 180 H222 M70 240 H250" stroke="${M}" stroke-width="4"/>
    <path d="M160 120 L200 120 L222 180 L160 180 Z" fill="${L}"/><path d="M98 180 L160 180 V240 L70 240 Z" fill="${L}"/><path d="M160 240 H250 L270 300 H160 Z" fill="${L}"/>
    <rect x="60" y="56" width="200" height="34" rx="10" fill="${N}"/><rect x="140" y="64" width="40" height="18" rx="9" fill="${G}"/><circle cx="160" cy="73" r="5" fill="${N}"/>`,

  // General field-sales articles: the site's road motif, receding to the horizon.
  road: `<path d="M0 320 L130 140 H190 L320 320 Z" fill="${N}"/>
    <path d="M160 150 V170 M160 190 V218 M160 240 V276 M160 298 V320" stroke="${G}" stroke-width="7" stroke-linecap="round"/>
    <path d="M0 140 H320" stroke="${M}" stroke-width="3"/><circle cx="236" cy="96" r="30" fill="${G}"/>
    <path d="M40 140 L80 100 L120 140 M180 140 L210 116 L240 140" fill="none" stroke="${M}" stroke-width="4" stroke-linejoin="round"/>`,
  // 2026-11-05: flight delay, unwanted ads, late technician (consumer letters).
  plane: `<circle cx="160" cy="160" r="128" fill="${L}"/>
    <path d="M36 236 q60 -30 124 -18 t124 -16" fill="none" stroke="${M}" stroke-width="6" stroke-dasharray="18 14" stroke-linecap="round"/>
    <g transform="rotate(-18 160 150)"><path d="M70 150 h170 q24 0 24 14 q0 14 -24 14 h-170 z" fill="${N}"/>
    <path d="M150 150 l-38 -62 h26 l58 62 z" fill="${G}"/><path d="M150 178 l-30 48 h24 l46 -48 z" fill="${G}"/>
    <path d="M78 150 l-22 -32 h18 l30 32 z" fill="${G}"/>
    ${[176, 196, 216].map((x) => `<circle cx="${x}" cy="162" r="5" fill="${W}"/>`).join("")}</g>
    <circle cx="246" cy="84" r="40" fill="${W}" stroke="${N}" stroke-width="7"/><path d="M246 62 v24 l16 10" fill="none" stroke="${N}" stroke-width="7" stroke-linecap="round"/>`,

  phone: `<rect x="96" y="28" width="128" height="264" rx="24" fill="${N}"/><rect x="108" y="54" width="104" height="206" rx="8" fill="${W}"/>
    <rect x="144" y="38" width="32" height="6" rx="3" fill="${M}"/>
    ${[[70, 72], [112, 56], [154, 72]].map(([y, w]) => `<rect x="118" y="${y}" width="${w}" height="30" rx="12" fill="${L}" stroke="${M}" stroke-width="3"/><rect x="128" y="${y + 12}" width="${w - 22}" height="6" rx="3" fill="${M}"/>`).join("")}
    <circle cx="236" cy="226" r="48" fill="${G}"/><path d="M212 202 l48 48 M260 202 l-48 48" stroke="${W}" stroke-width="12" stroke-linecap="round"/>`,

  tools: `<path d="M40 160 L160 60 L280 160" fill="none" stroke="${N}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="70" y="150" width="180" height="130" rx="10" fill="${W}" stroke="${M}" stroke-width="4"/><rect x="142" y="210" width="36" height="70" rx="4" fill="${L}" stroke="${M}" stroke-width="4"/>
    <g transform="rotate(-45 116 222)"><rect x="106" y="214" width="20" height="78" rx="10" fill="${N}"/><circle cx="116" cy="206" r="26" fill="${N}"/><rect x="106" y="176" width="20" height="30" fill="${W}"/></g>
    <circle cx="244" cy="96" r="44" fill="${G}"/><circle cx="244" cy="96" r="32" fill="${W}"/><path d="M244 76 v22 l14 10" fill="none" stroke="${N}" stroke-width="7" stroke-linecap="round"/>`,
};

export const svg =(key, size = 320) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" width="${size}" height="${size}" aria-hidden="true">${ART[key]}</svg>`;
