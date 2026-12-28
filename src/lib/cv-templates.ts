/**
 * CV templates (our own designs): HTML/CSS for one A4 page, rendered to PDF by
 * Chromium. Three designed looks plus an ATS version (one column, plain text,
 * no icons or tables) for automatic screening systems. Logical CSS properties
 * (inline-start/end) make the same layout read right-to-left in Hebrew and
 * left-to-right in English.
 */
import { formatCvPhone, formatCvRange, isRtlLang, type CvData, type CvKeyAchievement, type CvLang } from "./cv-model";

export type CvTemplate = "classic" | "clean" | "executive" | "asphalt" | "sidebar" | "timeline" | "compact" | "monochrome" | "corporate" | "field" | "boardroom" | "summit" | "ledger" | "atlas" | "vertex" | "junior" | "hybrid" | "agency" | "scorecard" | "atelier" | "care" | "route" | "rail";
export type CvVariant = "designed" | "ats";

/** The 5 supported executive templates for the CV1 Key Achievements strip. */
export const EXECUTIVE_TEMPLATE_IDS = ["executive", "boardroom", "summit", "ledger", "atlas"] as const;
export type ExecutiveCvTemplate = (typeof EXECUTIVE_TEMPLATE_IDS)[number];
const EXECUTIVE_TEMPLATES = new Set<CvTemplate>(EXECUTIVE_TEMPLATE_IDS);

export const CV_ACCENTS = [
  { id: "cobalt", label: "כחול מקצועי", hex: "#1A52A6" },
  { id: "emerald", label: "ירוק־טורקיז עסקי", hex: "#0F766E" },
  { id: "burgundy", label: "בורדו סמכותי", hex: "#881337" },
  { id: "slate", label: "אפור־פחם נקי", hex: "#334155" },
  { id: "amber", label: "ברונזה חם", hex: "#92400E" },
] as const;

export type CvAccentId = (typeof CV_ACCENTS)[number]["id"];

export function resolveCvAccentHex(accent?: string): string | undefined {
  if (!accent) return undefined;
  const trimmed = accent.trim().toLowerCase();
  const byId = CV_ACCENTS.find((a) => a.id === trimmed);
  if (byId) return byId.hex;
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed;
  return undefined;
}

export interface CvRenderOptions {
  template: CvTemplate;
  variant?: CvVariant;
  accent?: string;
  /** @font-face rules for Heebo / Frank Ruhl Libre (OFL); a system fallback is always declared. */
  fontCss?: string;
  /** Text density / font size the customer picked in the full preview; the delivered file uses the same (cvFitCss). */
  fit?: CvFit;
}

const T: Record<CvLang, Record<string, string>> = {
  he: { profile: "תקציר מקצועי", work: "ניסיון תעסוקתי", skills: "כישורים", tools: "כלים ומערכות", education: "השכלה", languages: "שפות", achievements: "הישגים בולטים", service: "שירות צבאי / לאומי", extras: "פרטים נוספים", contact: "פרטי קשר" },
  en: { profile: "Profile", work: "Experience", skills: "Skills", tools: "Tools", education: "Education", languages: "Languages", achievements: "Key achievements", service: "Military / national service", extras: "Additional details", contact: "Contact" },
  ar: { profile: "الملخص المهني", work: "الخبرة العملية", skills: "المهارات", tools: "الأدوات والأنظمة", education: "التعليم", languages: "اللغات", achievements: "أبرز الإنجازات", service: "الخدمة العسكرية / الوطنية", extras: "معلومات إضافية", contact: "التواصل" },
};

const IN: Record<CvLang, string> = { he: " ב", en: " in ", ar: " في " };

const esc = (s: string | undefined) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const ICON: Record<string, string> = {
  phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  pin: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
};
const icon = (k: string) =>
  `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;

function contactItems(cv: CvData): Array<[string, string]> {
  const b = cv.basics;
  const items: Array<[string, string]> = [];
  if (b.phone) items.push(["phone", formatCvPhone(b.phone, cv.lang)]);
  if (b.email) items.push(["mail", b.email]);
  if (b.location) items.push(["pin", b.location]);
  if (b.url) items.push(["link", b.url.replace(/^https?:\/\//, "")]);
  return items;
}

/** Latin-only fragments (emails, phones, URLs) keep their own direction inside Hebrew text. */
const ltr = (s: string) => (/[֐-׿؀-ۿݐ-ݿ]/.test(s) ? esc(s) : `<bdi dir="ltr">${esc(s)}</bdi>`);

/**
 * Automatic Directionality Switching for Key Achievement metric values (e.g. "50M ₪", "115%", "35 עובדים").
 * Prevents symbol reversal (such as "₪ 50M") when mixing numbers, Latin abbreviations, and currency/percent symbols.
 */
export function formatMetricValueBidi(raw: string): { dir: "ltr" | "rtl"; html: string } {
  const trimmed = String(raw ?? "").trim();
  const hasRtlLetters = /[֐-׿؀-ۿݐ-ݿ]/.test(trimmed);
  const dir: "ltr" | "rtl" = hasRtlLetters ? "rtl" : "ltr";
  return { dir, html: `<bdi dir="${dir}">${esc(trimmed)}</bdi>` };
}

/**
 * A4 Boundary Computation (1123px height at 96 DPI).
 * Steps font-size scale from 100% -> 94% -> 88% when content height exceeds 1 A4 page,
 * and flags overflowWarning if content still exceeds the page at 88%.
 */
export function computeA4FitScale(
  scrollHeightPx: number,
  maxHeightPx = 1123,
): { scale: 1 | 0.94 | 0.88; scalePct: 100 | 94 | 88; overflowWarning: boolean } {
  if (scrollHeightPx <= maxHeightPx) {
    return { scale: 1, scalePct: 100, overflowWarning: false };
  }
  if (Math.round(scrollHeightPx * 0.94) <= maxHeightPx) {
    return { scale: 0.94, scalePct: 94, overflowWarning: false };
  }
  if (Math.round(scrollHeightPx * 0.88) <= maxHeightPx) {
    return { scale: 0.88, scalePct: 88, overflowWarning: false };
  }
  return { scale: 0.88, scalePct: 88, overflowWarning: true };
}

function workBlock(cv: CvData): string {
  return cv.work
    .map(
      (w) => `<article class="job">
  <header class="job-head"><h3><span class="pos">${esc(w.position)}</span><span class="sep"> · </span><span class="org">${esc(w.name)}${w.location ? ` · ${esc(w.location)}` : ""}</span></h3>
  <span class="when">${ltr(formatCvRange(w.startDate, w.endDate, cv.lang))}</span></header>
  ${w.summary ? `<p class="job-sum">${esc(w.summary)}</p>` : ""}
  ${w.highlights.length ? `<ul>${w.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
</article>`,
    )
    .join("");
}

/**
 * The side sections. keyed (the newer designs only) adds a class per section so a
 * theme can reorder or restyle one; skipExtras leaves out the extras when the
 * design shows them elsewhere (the Route facts strip).
 */
function sideBlocks(cv: CvData, opts: { tags: boolean; keyed?: boolean; skipExtras?: boolean }): string {
  const t = T[cv.lang];
  const sec = (k: string) => (opts.keyed ? `<section class="s-${k}">` : "<section>");
  const list = (items: string[]) =>
    opts.tags ? `<div class="tags">${items.map((s) => `<span>${esc(s)}</span>`).join("")}</div>` : `<ul class="plain">${items.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`;
  const out: string[] = [];
  if (cv.skills.length) out.push(`${sec("skills")}<h2>${t.skills}</h2>${list(cv.skills)}</section>`);
  if (cv.tools?.length) out.push(`${sec("tools")}<h2>${t.tools}</h2>${list(cv.tools)}</section>`);
  if (cv.education.length)
    out.push(
      `${sec("education")}<h2>${t.education}</h2>${cv.education
        .map((e) => {
          const what = [e.studyType, e.area].filter(Boolean).join(IN[cv.lang]);
          const inst = e.institution?.trim() ?? "";
          const when = e.startDate || e.endDate ? `<span class="when">${ltr(formatCvRange(e.startDate, e.endDate, cv.lang))}</span>` : "";
          return `<div class="edu">${what ? `<b>${esc(what)}</b>` : ""}${inst ? `<span>${esc(inst)}</span>` : ""}${when}</div>`;
        })
        .join("")}</section>`,
    );
  if (cv.service) out.push(`${sec("service")}<h2>${t.service}</h2><p>${esc(cv.service)}</p></section>`);
  if (cv.extras?.length && !opts.skipExtras) out.push(`${sec("extras")}<h2>${t.extras}</h2><ul class="plain">${cv.extras.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>`);
  if (cv.languages?.length)
    out.push(`${sec("languages")}<h2>${t.languages}</h2><ul class="plain">${cv.languages.map((l) => `<li><b>${esc(l.language)}</b>${l.fluency ? ` · ${esc(l.fluency)}` : ""}</li>`).join("")}</ul></section>`);
  return out.join("");
}

const BASE_CSS = `
@page { size: A4; margin: 0 }
* { box-sizing: border-box }
html, body { margin: 0; padding: 0 }
body { font-family: "Heebo", "Noto Sans Arabic", "Arial", "Liberation Sans", sans-serif; color: var(--ink); background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact }
.page { width: 210mm; height: 297mm; overflow: hidden; position: relative; font-size: calc(10.2pt * var(--fit, 1)); line-height: 1.5 }
h1, h2, h3, p, ul { margin: 0 }
.ic { width: 1em; height: 1em; flex: none; vertical-align: -0.12em }
ul { padding-inline-start: 1.1em }
li { margin-block: 0.12em }
.when { color: var(--muted); font-size: 0.86em; white-space: nowrap; font-variant-numeric: tabular-nums }
.job { break-inside: avoid; display: grid; gap: 0.25em }
.job + .job { margin-top: 1.1em }
.job-head { display: flex; justify-content: space-between; align-items: baseline; gap: 1em }
.job-head h3 { font-size: 1em; font-weight: 400 }
.sep { color: var(--muted) }
.pos { font-weight: 700 }
.org { color: var(--accent); font-weight: 600 }
.job-sum { color: var(--muted) }
.tags { display: flex; flex-wrap: wrap; gap: 0.3em }
.tags span { padding: 0.12em 0.6em; border-radius: 1em; background: var(--chip); font-size: 0.9em }
.plain { list-style: none; padding: 0 }
.edu { display: grid; gap: 0.05em }
.edu + .edu { margin-top: 0.5em }
.contact { display: flex; flex-wrap: wrap; gap: 0.35em 1.1em }
.contact span { display: inline-flex; align-items: center; gap: 0.35em }
.csep { font-style: normal; opacity: 0.35 }
.photo { border-radius: 50%; object-fit: cover; flex: none }
.key-achievements-container { display: flex; flex-direction: row; justify-content: space-between; align-items: stretch; gap: 12px; margin-top: 14px; margin-bottom: 18px; width: 100% }
.achievement-card { flex: 1 1 0px; min-width: 0; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 10px 8px; background-color: var(--card-bg, var(--soft, #FAFAFA)); border: 1px solid var(--amber-gold, var(--gold, var(--accent))); border-radius: 4px; text-align: center; gap: 2px }
.achievement-card .metric-value { font-size: 16.5pt; font-weight: 800; line-height: 1.1; color: var(--metric-value-color, var(--amber-gold, var(--gold, var(--accent)))); font-variant-numeric: tabular-nums; unicode-bidi: isolate }
.achievement-card .metric-label { font-size: 9.2pt; font-weight: 500; line-height: 1.25; color: var(--metric-label-color, var(--muted)) }
@media screen and (max-width: 600px) {
  .key-achievements-container { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px }
}
@media print {
  .key-achievements-container { display: flex !important; flex-direction: row !important; gap: 12px !important }
}
`;

const THEMES: Record<CvTemplate, string> = {
  /* Dark header band, amber role, sidebar tinted. */
  classic: `
:root { --ink:#18181B; --muted:#5b6476; --accent:#2563EB; --band:#18181B; --bandInk:#F8FAFC; --side:#f3f5f8; --chip:#e4e8ef; --rule:#E2E8F0 }
.hero { background: var(--band); color: var(--bandInk); padding: 11mm 13mm 9mm; display: flex; gap: 8mm; align-items: center }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 1.6mm }
.hero h1 { font-size: 25pt; font-weight: 800; letter-spacing: -0.01em; line-height: 1.05; color: var(--bandInk) }
.hero .label { color: #2563EB; font-weight: 700; font-size: 12pt }
.hero .contact { color: #F8FAFC; font-size: 0.92em }
.hero .photo { width: 30mm; height: 30mm; border: 1mm solid #2563EB }
.summary { padding: 6mm 13mm 0; color: var(--ink) }
.body { display: grid; grid-template-columns: 1fr 58mm; gap: 8mm; padding: 6mm 13mm 10mm }
.body .side { background: var(--side); border-radius: 3mm; padding: 5mm; display: grid; gap: 5mm; align-content: start }
h2 { font-size: 10.5pt; font-weight: 800; color: var(--band); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 2mm; padding-bottom: 1mm; border-bottom: 0.4mm solid var(--accent) }
.side h2 { border-bottom-color: var(--rule) }
`,
  /* White, teal accent, thin rules, photo beside the name. */
  clean: `
:root { --ink:#18222b; --muted:#5f6b74; --accent:#0f7c7a; --chip:#e6f2f1; --rule:#d5e0e0 }
.hero { padding: 13mm 14mm 6mm; display: flex; gap: 7mm; align-items: center; border-bottom: 0.5mm solid var(--accent) }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 1.4mm }
.hero h1 { font-size: 24pt; font-weight: 800; color: var(--ink); line-height: 1.05 }
.hero .label { color: var(--accent); font-weight: 700; font-size: 11.5pt }
.hero .contact { color: var(--muted); font-size: 0.92em }
.hero .contact .ic { color: var(--accent) }
.hero .photo { width: 27mm; height: 27mm }
.summary { padding: 5mm 14mm 0 }
.body { display: grid; grid-template-columns: 1fr 55mm; gap: 9mm; padding: 6mm 14mm 10mm }
.body .side { display: grid; gap: 5mm; align-content: start; border-inline-start: 0.3mm solid var(--rule); padding-inline-start: 6mm }
h2 { font-size: 10pt; font-weight: 800; color: var(--accent); letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 2mm }
`,
  /* Serif name, burgundy accent, achievement strip first. */
  executive: `
:root { --ink:#221c1e; --muted:#62585b; --accent:#7d2338; --amber-gold:#7d2338; --card-bg:#faf6f6; --chip:#f2e8ea; --rule:#e2d6d9; --soft:#faf6f6 }
.hero { padding: 13mm 14mm 5mm; display: flex; gap: 7mm; align-items: flex-end }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 1.6mm }
.hero h1 { font-family: "Frank Ruhl Libre", "Noto Sans Arabic", "David", Georgia, serif; font-weight: 700; font-size: 27pt; line-height: 1.05; color: var(--ink) }
.hero .label { color: var(--accent); font-weight: 700; font-size: 11.5pt; letter-spacing: 0.02em }
.hero .contact { color: var(--muted); font-size: 0.92em; border-top: 0.3mm solid var(--rule); padding-top: 2mm }
.hero .photo { width: 28mm; height: 28mm; filter: grayscale(0.15) }
.summary { padding: 3mm 14mm 0; font-size: 1.02em }
.achv { margin: 4mm 14mm 0; background: var(--soft); border-inline-start: 1mm solid var(--accent); padding: 3.5mm 5mm; display: grid; gap: 1.5mm }
.achv.key-achievements-section { background: transparent; border: 0; padding: 0 }
.achv.key-achievements-section .achievement-card { background-color: var(--card-bg); border: 1px solid var(--accent); font-family: "Frank Ruhl Libre", "Noto Sans Arabic", "David", Georgia, serif }
.achv ul { columns: 2; column-gap: 7mm }
.body { display: grid; grid-template-columns: 1fr 52mm; gap: 9mm; padding: 5mm 14mm 10mm }
.body .side { display: grid; gap: 5mm; align-content: start }
h2 { font-family: "Frank Ruhl Libre", "Noto Sans Arabic", "David", Georgia, serif; font-size: 12pt; font-weight: 700; color: var(--accent); margin-bottom: 2mm; padding-bottom: 1mm; border-bottom: 0.3mm solid var(--rule) }
.tags span { background: transparent; border: 0.25mm solid var(--rule) }
`,
  /* Brand signature: dark warm band, terracotta line under it, terracotta rule on headings. */
  asphalt: `
:root { --ink:#18181B; --muted:#56627a; --accent:#2563EB; --band:#18181B; --gold:#2563EB; --side:#f4f6fa; --chip:#e7ebf2; --rule:#E2E8F0 }
.hero { position: relative; background: var(--band); color: #F8FAFC; padding: 11mm 13mm 12mm; display: flex; gap: 8mm; align-items: center }
.hero::after { content: ""; position: absolute; inset-inline: 13mm; bottom: 4.5mm; height: 0.9mm; background: repeating-linear-gradient(to left, var(--gold) 0 7mm, transparent 7mm 12mm) }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 1.6mm }
.hero h1 { font-size: 25pt; font-weight: 900; line-height: 1.05; letter-spacing: -0.01em; color: #F8FAFC }
.hero .label { color: var(--gold); font-weight: 700; font-size: 12pt }
.hero .contact { color: #F8FAFC; font-size: 0.92em }
.hero .photo { width: 29mm; height: 29mm; border: 0.8mm solid #F8FAFC }
.summary { padding: 6mm 13mm 0 }
.body { display: grid; grid-template-columns: 1fr 57mm; gap: 8mm; padding: 6mm 13mm 10mm }
.body .side { background: var(--side); border-radius: 2.5mm; padding: 5mm; display: grid; gap: 5mm; align-content: start }
h2 { display: flex; align-items: center; gap: 2mm; font-size: 10.5pt; font-weight: 900; color: var(--band); margin-bottom: 2.2mm }
h2::before { content: ""; width: 6mm; height: 0.9mm; background: var(--gold); border-radius: 1mm; flex: none }
.org { color: var(--accent) }

`,
  /* Full-height deep-blue column on the end side, white text in it. */
  sidebar: `
:root { --ink:#1c2533; --muted:#5a6578; --accent:#2c5c99; --chip:rgba(255,255,255,0.14); --rule:#dfe5ee; --col:#22344f }
/* The column is painted on the page itself, so it always runs top to bottom (end side in RTL and LTR). */
.page { display: flex; flex-direction: column; background: linear-gradient(to right, var(--col) 64mm, #fff 64mm) }
html[dir="ltr"] .page { background: linear-gradient(to left, var(--col) 64mm, #fff 64mm) }
.hero { padding: 12mm 13mm 5mm; padding-inline-end: calc(64mm + 13mm); display: flex; gap: 6mm; align-items: center; position: relative }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 1.4mm }
.hero h1 { font-size: 24pt; font-weight: 800; line-height: 1.05 }
.hero .label { color: var(--accent); font-weight: 700; font-size: 11.5pt }
.hero .contact { color: var(--muted); font-size: 0.9em; display: grid; gap: 0.6mm }
.hero .contact .csep { display: none }
.hero .contact .ic { color: var(--accent) }
.hero .photo { position: absolute; inset-inline-end: 17mm; top: 11mm; width: 30mm; height: 30mm; border: 1mm solid rgba(255,255,255,0.85); z-index: 2 }
.summary { padding: 3mm 13mm 0; padding-inline-end: calc(64mm + 13mm) }
.body { flex: 1; display: grid; grid-template-columns: 1fr 64mm; gap: 9mm; padding-inline-start: 13mm; padding-top: 5mm }
.body main { padding-bottom: 10mm }
.body .side { color: #eef2f8; padding: 0 7mm 10mm; display: grid; gap: 5mm; align-content: start }
.body .side h2 { color: #fff; border-bottom: 0.3mm solid rgba(255,255,255,0.25); padding-bottom: 1mm }
.body .side .when { color: #b9c4d6 }
.body .side .tags span { color: #fff }
h2 { font-size: 10.5pt; font-weight: 800; color: var(--accent); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 2mm }
`,
  /* Experience as a vertical timeline with dots; deep green accent. */
  timeline: `
:root { --ink:#17231f; --muted:#56655f; --accent:#1f6f5c; --chip:#e4f1ec; --rule:#d6e3de }
.hero { padding: 13mm 14mm 6mm; display: flex; gap: 7mm; align-items: center }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 1.4mm }
.hero h1 { font-size: 25pt; font-weight: 800; line-height: 1.05 }
.hero .label { display: inline-block; justify-self: start; background: var(--accent); color: #fff; font-weight: 700; font-size: 11pt; padding: 0.6mm 3mm; border-radius: 1mm }
.hero .contact { color: var(--muted); font-size: 0.92em }
.hero .contact .ic { color: var(--accent) }
.hero .photo { width: 28mm; height: 28mm; border: 0.8mm solid var(--accent) }
.summary { margin: 0 14mm; padding: 4mm 0 0; border-top: 0.3mm solid var(--rule) }
.body { display: grid; grid-template-columns: 1fr 54mm; gap: 9mm; padding: 6mm 14mm 10mm }
.body main { position: relative }
.body main .job { position: relative; padding-inline-start: 6mm }
.body main .job::before { content: ""; position: absolute; inset-inline-start: 0; top: 1.6mm; width: 2.4mm; height: 2.4mm; border-radius: 50%; background: #fff; border: 0.6mm solid var(--accent) }
.body main .job::after { content: ""; position: absolute; inset-inline-start: 1.2mm; top: 4.6mm; bottom: -1.1em; width: 0.4mm; background: var(--rule) }
.body main .job:last-child::after { display: none }
.body .side { display: grid; gap: 5mm; align-content: start }
h2 { font-size: 10.5pt; font-weight: 800; color: var(--accent); margin-bottom: 2.5mm }
`,
  /* Dense one page for long careers: small margins, no photo, graphite + navy. */
  compact: `
:root { --ink:#1f2328; --muted:#5c636c; --accent:#1a2a4a; --chip:#eceff3; --rule:#d9dde3 }
.page { font-size: calc(9.6pt * var(--fit, 1)); line-height: 1.42 }
.hero { padding: 10mm 12mm 3mm; display: flex; flex-wrap: wrap; align-items: baseline; gap: 1mm 5mm; border-bottom: 0.6mm solid var(--accent) }
.hero .who { display: contents }
.hero h1 { font-size: 21pt; font-weight: 800; color: var(--accent) }
.hero .label { font-weight: 700; color: var(--muted); font-size: 11pt }
.hero .contact { flex-basis: 100%; color: var(--muted); font-size: 0.9em; padding-bottom: 1.5mm }
.hero .photo { display: none }
.summary { padding: 3.5mm 12mm 0 }
.body { display: grid; grid-template-columns: 1fr 50mm; gap: 7mm; padding: 4mm 12mm 8mm }
.body .side { display: grid; gap: 4mm; align-content: start; border-inline-start: 0.3mm solid var(--rule); padding-inline-start: 5mm }
.job + .job { margin-top: 0.8em }
h2 { font-size: 9.5pt; font-weight: 800; color: var(--accent); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 1.5mm; padding-bottom: 0.8mm; border-bottom: 0.3mm solid var(--rule) }
`,  /* Black and white only, centered name, hairline rules. Prints well on any office printer. */
  monochrome: `
:root { --ink:#111; --muted:#555; --accent:#111; --chip:#f1f1f1; --rule:#cfcfcf }
.hero { padding: 13mm 14mm 5mm; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 2mm; border-bottom: 0.3mm solid var(--ink) }
.hero .who { display: grid; gap: 1.4mm; justify-items: center }
.hero h1 { font-size: 26pt; font-weight: 300; letter-spacing: 0.04em }
.hero .label { font-weight: 600; font-size: 11pt; letter-spacing: 0.08em }
.hero .contact { justify-content: center; color: var(--muted); font-size: 0.9em }
.hero .photo { width: 24mm; height: 24mm; filter: grayscale(1); order: -1 }
.summary { padding: 5mm 14mm 0; text-align: center; color: var(--muted) }
.body { display: grid; grid-template-columns: 1fr 52mm; gap: 9mm; padding: 6mm 14mm 10mm }
.body .side { display: grid; gap: 5mm; align-content: start }
h2 { font-size: 9.5pt; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; margin-bottom: 2mm; padding-bottom: 1mm; border-bottom: 0.3mm solid var(--rule) }
.org { color: var(--ink) }
.tags span { background: transparent; border: 0.25mm solid var(--rule) }
`,
  /* Light grey band, navy bar on the start edge, steel-blue headings. Safe for banks and large companies. */
  corporate: `
:root { --ink:#1b2430; --muted:#596476; --accent:#1f3a5f; --band:#eef1f5; --chip:#e3e8ef; --rule:#d5dbe4 }
.hero { background: var(--band); border-inline-start: 2.5mm solid var(--accent); padding: 11mm 13mm 9mm; display: flex; gap: 7mm; align-items: center }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 1.5mm }
.hero h1 { font-size: 24pt; font-weight: 800; color: var(--accent); line-height: 1.05 }
.hero .label { font-weight: 700; font-size: 11.5pt; color: var(--ink) }
.hero .contact { color: var(--muted); font-size: 0.92em }
.hero .contact .ic { color: var(--accent) }
.hero .photo { width: 27mm; height: 27mm; border-radius: 2mm }
.summary { padding: 6mm 13mm 0 }
.body { display: grid; grid-template-columns: 1fr 55mm; gap: 8mm; padding: 6mm 13mm 10mm }
.body .side { display: grid; gap: 5mm; align-content: start; background: var(--band); border-radius: 2mm; padding: 5mm }
h2 { font-size: 10.5pt; font-weight: 800; color: var(--accent); margin-bottom: 2mm; padding-bottom: 1mm; border-bottom: 0.4mm solid var(--accent) }
`,
  /* Field sales: results strip right under the name, asphalt grey + amber label. */
  field: `
:root { --ink:#1e2226; --muted:#5a6168; --accent:#a35f0b; --band:#2b3036; --chip:#eceef0; --rule:#d9dcdf; --soft:#f6f4f0 }
.hero { padding: 12mm 13mm 5mm; display: flex; gap: 7mm; align-items: center; border-bottom: 1.2mm solid var(--band) }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 1.6mm }
.hero h1 { font-size: 25pt; font-weight: 900; line-height: 1.05; color: var(--band) }
.hero .label { justify-self: start; background: var(--band); color: #f6c26b; font-weight: 700; font-size: 11pt; padding: 0.6mm 3mm; border-radius: 1mm }
.hero .contact { color: var(--muted); font-size: 0.92em }
.hero .contact .ic { color: var(--accent) }
.hero .photo { width: 28mm; height: 28mm; border: 0.8mm solid var(--band) }
.summary { padding: 4mm 13mm 0 }
.achv { margin: 4mm 13mm 0; background: var(--soft); border-inline-start: 1.2mm solid var(--accent); padding: 3.5mm 5mm; display: grid; gap: 1.5mm }
.achv ul { columns: 2; column-gap: 7mm }
.body { display: grid; grid-template-columns: 1fr 55mm; gap: 8mm; padding: 5mm 13mm 10mm }
.body .side { display: grid; gap: 5mm; align-content: start; border-inline-start: 0.3mm solid var(--rule); padding-inline-start: 5mm }
h2 { font-size: 10.5pt; font-weight: 900; color: var(--band); margin-bottom: 2mm; padding-bottom: 1mm; border-bottom: 0.4mm solid var(--accent) }
`,
  /* Senior track: full warm dark band with the name, gold/amber rule, key numbers in a 2px gold-framed dark box before experience. */
  boardroom: `
:root { --ink:#2E2118; --muted:#55617a; --accent:#B5533C; --band:#2E2118; --gold:#B5533C; --amber-gold:#B5533C; --card-bg:#2E2118; --chip:#eef1f6; --rule:#E2D6C2; --soft:#faf7ee }
.hero { background: var(--band); color: #F3EBDD; padding: 12mm 14mm 9mm; display: flex; gap: 7mm; align-items: center; border-bottom: 1.4mm solid var(--gold) }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 1.8mm }
.hero h1 { font-size: 26pt; font-weight: 900; line-height: 1.05; letter-spacing: -0.01em; color: #F3EBDD }
.hero .label { color: var(--gold); font-weight: 700; font-size: 12pt }
.hero .contact { color: #F3EBDD; font-size: 0.9em }
.hero .contact .ic { color: var(--gold) }
.hero .photo { width: 27mm; height: 27mm; border: 0.8mm solid var(--gold) }
.summary { padding: 5mm 14mm 0; font-size: 1.03em }
.achv { margin: 4mm 14mm 0; border: 2px solid var(--amber-gold); background: var(--band); color: #F3EBDD; border-radius: 4px; padding: 3.5mm 5mm; display: grid; gap: 1.5mm }
.achv.key-achievements-section { padding: 8px 10px }
.achv.key-achievements-section .key-achievements-container { margin: 0 }
.achv.key-achievements-section .achievement-card { background-color: var(--band); border: 2px solid var(--amber-gold); --metric-value-color: var(--amber-gold); --metric-label-color: #F3EBDD }
.achv ul { display: grid; grid-template-columns: 1fr 1fr; gap: 1.2mm 7mm; list-style: none; padding: 0 }
.achv li { font-weight: 600; padding-inline-start: 3.5mm; position: relative }
.achv li::before { content: ""; position: absolute; inset-inline-start: 0; top: 1.9mm; width: 1.6mm; height: 1.6mm; background: var(--gold); border-radius: 0.3mm }
.body { display: grid; grid-template-columns: 1fr 52mm; gap: 9mm; padding: 5mm 14mm 10mm }
.body .side { display: grid; gap: 5mm; align-content: start; border-inline-start: 0.3mm solid var(--rule); padding-inline-start: 5mm }
h2 { font-size: 10.5pt; font-weight: 900; color: var(--band); margin-bottom: 2mm; padding-bottom: 1mm; border-bottom: 0.4mm solid var(--gold) }
`,
  /* Senior, single column (ATS-friendly order): warm name, gold/amber rule, full-width dark strip with gold figures. */
  summit: `
:root { --ink:#2E2118; --muted:#55617a; --accent:#B5533C; --navy:#2E2118; --gold:#B5533C; --amber-gold:#B5533C; --card-bg:#2E2118; --chip:#eef1f6; --rule:#E2D6C2; --soft:#faf7ee }
.hero { padding: 13mm 14mm 4mm; display: flex; gap: 7mm; align-items: center; border-bottom: 0.9mm solid var(--gold) }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 1.6mm }
.hero h1 { font-size: 26pt; font-weight: 900; line-height: 1.05; color: var(--navy) }
.hero .label { color: var(--accent); font-weight: 800; font-size: 11.5pt; letter-spacing: 0.02em }
.hero .contact { color: var(--muted); font-size: 0.92em }
.hero .contact .ic { color: var(--gold) }
.hero .photo { width: 25mm; height: 25mm; border-radius: 50%; border: 0.7mm solid var(--gold) }
.summary { padding: 4mm 14mm 0; font-size: 1.03em }
.achv { margin: 4mm 14mm 0; background: var(--navy); color: #F3EBDD; border-radius: 4px; padding: 3mm 5mm; display: grid; gap: 1.2mm }
.achv.key-achievements-section { padding: 8px 10px }
.achv.key-achievements-section .key-achievements-container { margin: 0 }
.achv.key-achievements-section .achievement-card { background-color: var(--navy); border: 1px solid var(--amber-gold); --metric-value-color: var(--amber-gold); --metric-label-color: #F3EBDD }
.achv h2 { color: var(--gold) !important }
.achv ul { display: flex; flex-wrap: wrap; gap: 1mm 6mm; list-style: none; padding: 0 }
.achv li { font-weight: 700 }
.achv li + li::before { content: "◆"; color: var(--gold); margin-inline-end: 3mm; font-size: 0.7em; vertical-align: 0.15em }
.body { display: block; padding: 4mm 14mm 10mm }
.body .side { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4mm 8mm; margin-top: 5mm; padding-top: 4mm; border-top: 0.3mm solid var(--rule) }
.tags { display: block }
.tags span { display: inline; background: none; padding: 0; border-radius: 0; font-size: 1em }
.tags span + span::before { content: " · "; color: var(--accent) }
h2 { font-size: 10.5pt; font-weight: 900; color: var(--navy); margin-bottom: 2mm; padding-bottom: 1mm; border-bottom: 0.4mm solid var(--gold) }
`,
  /* Senior, single column, serif headings: dark band on the start edge, transparent cards with thin top/bottom gold rules only. */
  ledger: `
:root { --ink:#2E2118; --muted:#596476; --accent:#8F3F2C; --navy:#2E2118; --gold:#B5533C; --amber-gold:#B5533C; --card-bg:transparent; --chip:#f1f3f7; --rule:#E2D6C2; --soft:#fbf9f3 }
.page { border-inline-start: 4mm solid var(--navy) }
.hero { padding: 14mm 13mm 5mm; display: flex; gap: 7mm; align-items: flex-end }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 1.8mm }
.hero h1 { font-family: "Frank Ruhl Libre", "Noto Sans Arabic", "David", Georgia, serif; font-weight: 700; font-size: 28pt; line-height: 1.05; color: var(--navy) }
.hero .label { color: var(--accent); font-weight: 700; font-size: 11.5pt }
.hero .contact { color: var(--muted); font-size: 0.92em; border-top: 0.3mm solid var(--gold); padding-top: 2mm }
.hero .contact .ic { color: var(--accent) }
.hero .photo { width: 26mm; height: 26mm; filter: grayscale(0.2) }
.summary { padding: 3mm 13mm 0; font-size: 1.03em }
.achv { margin: 4mm 13mm 0; background: transparent; border-top: 1px solid var(--amber-gold); border-bottom: 1px solid var(--amber-gold); padding: 3mm 0; display: grid; gap: 1.2mm }
.achv.key-achievements-section { border: 0; padding: 0 }
.achv.key-achievements-section .achievement-card { background: transparent; border-top: 1px solid var(--amber-gold); border-bottom: 1px solid var(--amber-gold); border-inline: 0; border-radius: 0; --metric-value-color: var(--navy); --metric-label-color: var(--muted) }
.achv ul { columns: 2; column-gap: 8mm }
.body { display: block; padding: 4mm 14mm 10mm }
.body .side { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4mm 8mm; margin-top: 5mm; padding-top: 4mm; border-top: 0.3mm solid var(--rule) }
.tags { display: block }
.tags span { display: inline; background: none; padding: 0; border-radius: 0; font-size: 1em }
.tags span + span::before { content: " · "; color: var(--accent) }
h2 { font-family: "Frank Ruhl Libre", "Noto Sans Arabic", "David", Georgia, serif; font-size: 12pt; font-weight: 700; color: var(--navy); margin-bottom: 2mm; padding-bottom: 1mm; border-bottom: 0.3mm solid var(--gold) }
`,
  /* Executive, centred: serif name, double rule, centered big-number strip. One column that parsers read in order. */
  atlas: `
:root { --ink:#2E2118; --muted:#58637a; --accent:#8F3F2C; --navy:#2E2118; --gold:#B5533C; --amber-gold:#B5533C; --card-bg:#faf8f1; --chip:#f1f3f7; --rule:#E2D6C2; --soft:#faf8f1 }
.hero { padding: 13mm 14mm 4mm; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 3mm }
.hero .who { display: grid; gap: 1.8mm; justify-items: center }
.hero h1 { font-family: "Frank Ruhl Libre", "Noto Sans Arabic", "David", Georgia, serif; font-weight: 700; font-size: 29pt; line-height: 1.05; color: var(--navy); letter-spacing: 0.01em }
.hero .label { color: var(--accent); font-weight: 700; font-size: 11.5pt; letter-spacing: 0.06em }
.hero .contact { justify-content: center; color: var(--muted); font-size: 0.92em; border-top: 0.3mm solid var(--gold); border-bottom: 0.3mm solid var(--gold); padding: 2mm 6mm }
.hero .contact .ic { color: var(--accent) }
.hero .photo { order: -1; width: 27mm; height: 27mm; border: 0.7mm solid var(--gold) }
.summary { padding: 4mm 18mm 0; font-size: 1.03em; text-align: center }
.achv { margin: 5mm 14mm 0; padding: 3mm 0; border-top: 0.3mm solid var(--rule); border-bottom: 0.3mm solid var(--rule); display: grid; gap: 2mm; text-align: center }
.achv.key-achievements-section { padding: 2mm 0 }
.achv.key-achievements-section .key-achievements-container { justify-content: center; text-align: center; margin: 6px 0 }
.achv.key-achievements-section .achievement-card { background-color: var(--card-bg); border: 1px solid var(--amber-gold); text-align: center; --metric-value-color: var(--navy); --metric-label-color: var(--muted) }
.achv h2 { text-align: center; color: var(--accent) !important; font-size: 9.5pt !important; letter-spacing: 0.12em }
.achv ul { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1.2mm 8mm; list-style: none; padding: 0 }
.achv li { font-weight: 700; color: var(--navy); text-align: center }
.body { display: block; padding: 4mm 14mm 10mm }
.body .side { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4mm 8mm; margin-top: 5mm; padding-top: 4mm; border-top: 0.3mm solid var(--rule) }
.tags { display: block }
.tags span { display: inline; background: none; padding: 0; border-radius: 0; font-size: 1em }
.tags span + span::before { content: " · "; color: var(--accent) }
h2 { font-family: "Frank Ruhl Libre", "Noto Sans Arabic", "David", Georgia, serif; font-size: 12pt; font-weight: 700; color: var(--navy); margin-bottom: 2mm; padding-bottom: 1mm; border-bottom: 0.3mm solid var(--rule) }
`,
  /* Modern B2B: heavy rule under the name, tinted side column, outlined chips, terracotta square bullets. */
  vertex: `
:root { --ink:#2E2118; --muted:#5a6579; --accent:#B5533C; --navy:#2E2118; --gold:#B5533C; --side:#F3EBDD; --chip:#fff; --rule:#E2D6C2 }
.hero { padding: 12mm 13mm 5mm; display: flex; gap: 7mm; align-items: center; border-bottom: 1.6mm solid var(--navy) }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 1.8mm }
.hero h1 { font-size: 27pt; font-weight: 900; line-height: 1.05; color: var(--navy) }
.hero .label { color: var(--accent); font-weight: 800; font-size: 12pt }
.hero .contact { color: var(--muted); font-size: 0.92em }
.hero .contact .ic { color: var(--navy) }
.hero .photo { width: 28mm; height: 28mm; border-radius: 3mm; border: 0.8mm solid var(--navy) }
.summary { padding: 5mm 13mm 0; color: var(--ink) }
.body { display: grid; grid-template-columns: 1fr 56mm; gap: 8mm; padding: 6mm 13mm 10mm }
.body .side { background: var(--side); border-inline-start: 1.2mm solid var(--gold); padding: 5mm; display: grid; gap: 5mm; align-content: start }
.tags span { border: 0.3mm solid var(--rule); background: #fff }
.job li { list-style: none; position: relative; padding-inline-start: 0.2em }
.job li::before { content: ""; display: inline-block; width: 0.45em; height: 0.45em; background: var(--gold); margin-inline-end: 0.55em; vertical-align: 0.05em }
.job ul { padding-inline-start: 0 }
h2 { font-size: 10.5pt; font-weight: 900; color: var(--navy); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 2mm; padding-bottom: 1mm; border-bottom: 0.6mm solid var(--navy) }
.side h2 { border-bottom-color: var(--gold) }
`,
  /* Junior: one column, compact header, education and skills (the side blocks) before the experience. Warm palette only. */
  junior: `
:root { --ink:#2E2118; --muted:#6B5A4C; --accent:#B5533C; --band:#2E2118; --chip:#F3EBDD; --rule:#E2D6C2; --side:#FFFBF4 }
.hero { padding: 10mm 14mm 5mm; display: flex; gap: 6mm; align-items: center; border-bottom: 0.8mm solid var(--accent) }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 1.2mm }
.hero h1 { font-size: 22pt; font-weight: 800; line-height: 1.05; color: var(--band) }
.hero .label { color: var(--accent); font-weight: 700; font-size: 11pt }
.hero .contact { color: var(--muted); font-size: 0.9em }
.hero .contact .ic { color: var(--accent) }
.hero .photo { width: 24mm; height: 24mm }
.summary { padding: 4mm 14mm 0; color: var(--ink) }
.body { display: flex; flex-direction: column; gap: 5mm; padding: 5mm 14mm 10mm }
.body .side { order: -1; display: grid; grid-template-columns: repeat(2, 1fr); gap: 4mm 8mm; align-content: start; background: var(--side); border: 0.3mm solid var(--rule); border-radius: 3mm; padding: 4mm 5mm }
.body main { order: 0 }
h2 { font-size: 10.5pt; font-weight: 800; color: var(--band); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 2mm; padding-bottom: 1mm; border-bottom: 0.4mm solid var(--accent) }
.side h2 { border-bottom-color: var(--rule) }
`,
  /* Hybrid: two columns; each heading shows a small English mirror line when the CV is Hebrew. */
  hybrid: `
:root { --ink:#2E2118; --muted:#6B5A4C; --accent:#5B6B3A; --band:#2E2118; --bandInk:#F3EBDD; --side:#F3EBDD; --chip:#FFFBF4; --rule:#E2D6C2 }
.hero { background: var(--band); color: var(--bandInk); padding: 10mm 13mm 8mm; display: flex; gap: 7mm; align-items: center }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 1.4mm }
.hero h1 { font-size: 24pt; font-weight: 800; line-height: 1.05; color: var(--bandInk) }
.hero .label { color: #F3EBDD; font-weight: 700; font-size: 11.5pt; opacity: 0.9 }
.hero .contact { color: #F3EBDD; font-size: 0.92em }
.hero .photo { width: 28mm; height: 28mm; border: 0.8mm solid #B5533C }
.summary { padding: 5mm 13mm 0; color: var(--ink) }
.body { display: grid; grid-template-columns: 1fr 58mm; gap: 8mm; padding: 6mm 13mm 10mm }
.body .side { background: var(--side); border-radius: 3mm; padding: 5mm; display: grid; gap: 5mm; align-content: start }
h2 { font-size: 10.5pt; font-weight: 800; color: var(--band); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 2mm; padding-bottom: 1mm; border-bottom: 0.4mm solid #B5533C }
h2 .mir { display: block; font-size: 0.72em; font-weight: 600; letter-spacing: 0.08em; color: var(--muted); direction: ltr; text-align: right; margin-top: 0.3mm }
.side h2 { border-bottom-color: var(--rule) }
`,
  /* Agency: one column for recruiters and parsers; every section is a row with its heading in the start margin. Olive hairlines, no fills. */
  agency: `
:root { --ink:#2E2118; --muted:#6B5A4C; --accent:#5B6B3A; --deep:#4A5730; --chip:#F3EBDD; --rule:#E2D6C2; --gut:31mm }
.hero { padding: 12mm 14mm 5mm; display: flex; gap: 6mm; align-items: center; border-bottom: 0.8mm solid var(--accent) }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 1.3mm }
.hero h1 { font-size: 25pt; font-weight: 800; line-height: 1.05; color: var(--ink) }
.hero .label { color: var(--deep); font-weight: 700; font-size: 11.5pt }
.hero .contact { color: var(--muted); font-size: 0.92em }
.hero .contact .ic { color: var(--accent) }
.hero .photo { width: 22mm; height: 22mm; border-radius: 2mm }
.summary, .achv { margin: 0 14mm }
.body { display: block; padding: 0 14mm 10mm }
.summary, .achv, .body main, .body .side section { display: flow-root; padding-block: 3.6mm; border-bottom: 0.25mm solid var(--rule) }
.body .side section:last-child { border-bottom: 0 }
h2 { float: inline-start; width: var(--gut); margin: 0 !important; padding: 0 !important; border: 0 !important; font-size: 9.2pt; font-weight: 800; color: var(--deep); letter-spacing: 0.03em; line-height: 1.65 }
.summary > :not(h2), .achv > :not(h2), .body main > :not(h2), .body .side section > :not(h2) { margin-inline-start: calc(var(--gut) + 5mm) }
.achv ul { columns: 2; column-gap: 7mm }
.achv li { font-weight: 600 }
.tags { display: block }
.tags span { display: inline; background: none; padding: 0; border-radius: 0; font-size: 1em }
.tags span + span::before { content: " · "; color: var(--accent) }
.edu { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 2mm }
.org { color: var(--deep) }
`,
  /* Scorecard: the achievements as a dark scoreboard of big figures right under the name; narrow side column. */
  scorecard: `
:root { --ink:#2E2118; --muted:#6B5A4C; --accent:#B5533C; --deep:#8F3F2C; --band:#2E2118; --cream:#FFFBF4; --chip:#F3EBDD; --rule:#E2D6C2 }
.hero { padding: 12mm 13mm 6mm; display: flex; gap: 7mm; align-items: center }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 1.5mm }
.hero h1 { font-size: 27pt; font-weight: 900; line-height: 1.02; letter-spacing: -0.01em; color: var(--band) }
.hero .label { color: var(--deep); font-weight: 800; font-size: 12pt }
.hero .contact { color: var(--muted); font-size: 0.92em }
.hero .contact .ic { color: var(--accent) }
.hero .photo { width: 27mm; height: 27mm; border: 0.8mm solid var(--accent) }
.achv { background: var(--band); color: var(--cream); padding: 4.5mm 13mm 5mm; display: grid; gap: 2.6mm }
.achv > h2 { color: var(--rule); font-size: 8.5pt; font-weight: 700; letter-spacing: 0.14em }
.achv > h2::after { display: none }
.achv ul { display: grid; grid-template-columns: repeat(auto-fit, minmax(36mm, 1fr)); gap: 3mm 5mm; list-style: none; padding: 0 }
.achv li { margin: 0; display: grid; gap: 0.8mm; align-content: start; border-inline-start: 0.9mm solid var(--accent); padding-inline-start: 3mm }
.achv .n { unicode-bidi: plaintext; text-align: start; font-size: 17pt; font-weight: 900; line-height: 1.05; color: var(--cream); font-variant-numeric: tabular-nums }
.achv .d { font-size: 0.86em; line-height: 1.3; color: var(--rule) }
.achv li.t .d { font-size: 1.02em; font-weight: 700; color: var(--cream); line-height: 1.25 }
.summary { padding: 5mm 13mm 0 }
.body { display: grid; grid-template-columns: 1fr 50mm; gap: 8mm; padding: 5mm 13mm 10mm }
.body .side { display: grid; gap: 5mm; align-content: start; border-inline-start: 0.3mm solid var(--rule); padding-inline-start: 5mm }
h2 { display: flex; align-items: center; gap: 2.5mm; font-size: 10.5pt; font-weight: 900; color: var(--band); margin-bottom: 2.2mm }
h2::after { content: ""; flex: 1; height: 0.3mm; background: var(--rule) }
.job-head .when { background: var(--chip); color: var(--ink); padding: 0.2mm 2mm; border-radius: 1mm }
.org { color: var(--deep) }
`,
  /* Atelier: cream paper, large serif name, letter-spaced label, photo with an offset terracotta frame, white side card. */
  atelier: `
:root { --ink:#2E2118; --muted:#6B5A4C; --accent:#B5533C; --deep:#8F3F2C; --paper:#FFFBF4; --chip:#FFFBF4; --rule:#E2D6C2 }
.page { background: var(--paper) !important }
.hero { margin: 0 14mm; padding: 15mm 0 6mm; display: flex; gap: 9mm; align-items: center; border-bottom: 0.3mm solid var(--rule) }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 2.4mm }
.hero h1 { font-family: "Frank Ruhl Libre", "Noto Sans Arabic", "David", Georgia, serif; font-weight: 700; font-size: 33pt; line-height: 1; color: var(--ink) }
.hero .label { color: var(--deep); font-weight: 600; font-size: 10pt; letter-spacing: 0.12em; text-transform: uppercase }
html[lang="he"] .hero .label { letter-spacing: 0.05em }
.hero .contact { color: var(--muted); font-size: 0.9em }
.hero .contact .ic { color: var(--accent) }
.hero .photo { order: -1; width: 29mm; height: 35mm; border-radius: 0; box-shadow: 2.2mm 2.2mm 0 var(--accent) }
html[dir="rtl"] .hero .photo { box-shadow: -2.2mm 2.2mm 0 var(--accent) }
.summary { margin: 0 14mm; padding: 5mm 0 0; font-size: 1.05em }
.body { display: grid; grid-template-columns: 1fr 56mm; gap: 9mm; padding: 6mm 14mm 10mm }
.body .side { background: #fff; border: 0.3mm solid var(--rule); padding: 4.5mm 5mm; display: grid; gap: 4mm; align-content: start }
.side h2 { font-size: 11pt !important; margin-bottom: 1.8mm !important }
h2 { font-family: "Frank Ruhl Libre", "Noto Sans Arabic", "David", Georgia, serif; font-size: 13pt; font-weight: 700; color: var(--ink); margin-bottom: 2.4mm; padding-bottom: 1.6mm; background: linear-gradient(var(--accent), var(--accent)) no-repeat right bottom / 9mm 0.6mm }
html[dir="ltr"] h2 { background-position: left bottom }
.tags span { background: var(--paper); border: 0.25mm solid var(--rule) }
.org { color: var(--deep) }
`,
  /* Care: rounded olive-tinted header card, soft chips, languages first in the side column - for service and call-centre roles. */
  care: `
:root { --ink:#2E2118; --muted:#6B5A4C; --accent:#5B6B3A; --deep:#4A5730; --tint:#EEF0E4; --chip:#EEF0E4; --rule:#E2D6C2; --cream:#FFFBF4 }
.hero { margin: 10mm 12mm 0; background: var(--tint); border-radius: 5mm; padding: 7mm 8mm; display: flex; gap: 6mm; align-items: center }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 1.8mm }
.hero h1 { font-size: 24pt; font-weight: 800; line-height: 1.05; color: var(--ink) }
.hero .label { justify-self: start; background: var(--accent); color: #fff; font-weight: 700; font-size: 10.5pt; padding: 0.6mm 3.5mm; border-radius: 5mm }
.hero .contact { color: var(--ink); font-size: 0.92em }
.hero .contact .ic { color: var(--deep) }
.hero .photo { width: 27mm; height: 27mm; border: 1.2mm solid #fff }
.summary { padding: 5mm 14mm 0 }
.body { display: grid; grid-template-columns: 1fr 56mm; gap: 8mm; padding: 6mm 14mm 10mm }
.body .side { display: flex; flex-direction: column; gap: 3.5mm }
.body .side section { background: var(--cream); border: 0.3mm solid var(--rule); border-radius: 3mm; padding: 3.5mm 4mm }
.body .side .s-languages { order: -2; background: var(--tint); border-color: var(--tint) }
.body .side .s-skills { order: -1 }
h2 { display: flex; align-items: center; gap: 1.8mm; font-size: 10.5pt; font-weight: 800; color: var(--deep); margin-bottom: 2mm }
h2::before { content: ""; width: 2.2mm; height: 2.2mm; border-radius: 50%; background: var(--accent); flex: none }
.tags span { background: var(--tint); color: var(--deep); font-weight: 600; border-radius: 2mm }
.org { color: var(--deep) }
`,
  /* Route: logistics and driving - a facts strip (licences, availability, area) under the name, numbered headings, straight rules. */
  route: `
:root { --ink:#2E2118; --muted:#6B5A4C; --accent:#B5533C; --deep:#8F3F2C; --olive:#5B6B3A; --band:#2E2118; --sand:#F3EBDD; --chip:#FFFBF4; --rule:#E2D6C2 }
.page { counter-reset: sec }
.hero { border-top: 3mm solid var(--band); padding: 10mm 13mm 5mm; display: flex; gap: 7mm; align-items: center }
.hero .who { flex: 1; min-width: 0; display: grid; gap: 1.5mm }
.hero h1 { font-size: 26pt; font-weight: 900; line-height: 1.02; color: var(--band) }
.hero .label { color: var(--olive); font-weight: 800; font-size: 12pt }
.hero .contact { color: var(--muted); font-size: 0.92em }
.hero .contact .ic { color: var(--olive) }
.hero .photo { width: 26mm; height: 26mm; border-radius: 2mm; border: 0.8mm solid var(--band) }
.facts { margin: 0 13mm; background: var(--olive); color: #fff; border-radius: 1.5mm; padding: 2.6mm 5mm; display: flex; flex-wrap: wrap; align-items: baseline; gap: 1mm 5mm }
.facts h2 { font-size: 8.5pt; font-weight: 800; letter-spacing: 0.08em; color: var(--sand); margin: 0; padding: 0; border: 0; counter-increment: none }
.facts h2::before { content: none }
.facts ul { display: flex; flex-wrap: wrap; gap: 1mm 5mm; list-style: none; padding: 0 }
.facts li { margin: 0; font-weight: 700 }
.facts li + li::before { content: ""; display: inline-block; width: 1.5mm; height: 1.5mm; background: var(--sand); transform: rotate(45deg); margin-inline-end: 5mm; vertical-align: 0.15em }
.summary { padding: 5mm 13mm 0 }
.body { display: grid; grid-template-columns: 1fr 55mm; gap: 8mm; padding: 5mm 13mm 10mm }
.body .side { background: var(--sand); border-top: 1.2mm solid var(--band); padding: 5mm; display: grid; gap: 5mm; align-content: start }
h2 { counter-increment: sec; display: flex; align-items: baseline; gap: 2mm; font-size: 10.5pt; font-weight: 900; color: var(--band); margin-bottom: 2mm; padding-bottom: 1mm; border-bottom: 0.5mm solid var(--band) }
h2::before { content: counter(sec, decimal-leading-zero); color: var(--deep); font-size: 0.9em; font-variant-numeric: tabular-nums }
.side h2 { border-bottom: 0.3mm solid var(--rule) }
.job-head .when { color: var(--olive); font-weight: 700 }
.tags span { background: #fff }
`,
  /* Rail: a narrow cream rail on the start side for the whole page (photo and side sections), a wide main column. */
  rail: `
:root { --ink:#2E2118; --muted:#6B5A4C; --accent:#B5533C; --deep:#8F3F2C; --rail:#F3EBDD; --chip:#FFFBF4; --rule:#E2D6C2; --w:56mm }
.page { display: grid; grid-template-columns: var(--w) 1fr; grid-template-rows: auto auto 1fr; align-content: start; background: linear-gradient(to left, var(--rail) var(--w), var(--accent) var(--w), var(--accent) calc(var(--w) + 0.6mm), #fff calc(var(--w) + 0.6mm)) }
html[dir="ltr"] .page { background: linear-gradient(to right, var(--rail) var(--w), var(--accent) var(--w), var(--accent) calc(var(--w) + 0.6mm), #fff calc(var(--w) + 0.6mm)) }
.hero, .body { display: contents }
.hero .photo { grid-column: 1; grid-row: 1; justify-self: center; align-self: end; width: 32mm; height: 32mm; margin-top: 12mm; border: 1mm solid #fff; box-shadow: 0 0 0 0.4mm var(--accent) }
.hero .who { grid-column: 2; grid-row: 1; align-self: end; display: grid; gap: 1.6mm; padding-block: 13mm 4mm; padding-inline: 10mm 13mm }
.hero h1 { font-size: 27pt; font-weight: 900; line-height: 1.02; color: var(--ink) }
.hero .label { color: var(--deep); font-weight: 800; font-size: 12pt }
.hero .contact { color: var(--muted); font-size: 0.92em; margin-top: 1mm }
.hero .contact .ic { color: var(--accent) }
.summary { grid-column: 2; grid-row: 2; padding-inline: 10mm 13mm; padding-top: 1mm }
.body main { grid-column: 2; grid-row: 3; padding-block: 6mm 10mm; padding-inline: 10mm 13mm }
.body .side { grid-column: 1; grid-row: 2 / 4; padding: 7mm 6mm 10mm; display: grid; gap: 5mm; align-content: start }
.page:not(:has(.photo)) .side { grid-row: 1 / 4; padding-top: 14mm }
h2 { font-size: 10pt; font-weight: 900; color: var(--deep); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 2mm }
main h2 { font-size: 11pt; color: var(--ink); padding-bottom: 1mm; border-bottom: 0.4mm solid var(--accent) }
.tags span { background: #fff; border: 0.25mm solid var(--rule) }
.org { color: var(--deep) }
`,
};

/** Template ids with a real theme above - the whitelist for anything a client submits. */
export const CV_TEMPLATE_IDS = Object.keys(THEMES) as CvTemplate[];

/**
 * Normalize the template picked in CvTemplatePicker.astro (classic | clean |
 * executive | ats). "ats" is not a theme but the plain one-column variant, so
 * (like the cv-custom flow, whose whitelist has no "ats") it falls back to the
 * classic theme, keeping the ATS preference as the variant. Anything unknown
 * falls back to classic / designed.
 */
export function normalizeCvTemplateChoice(raw: unknown): { cvTemplate: CvTemplate; cvVariant: CvVariant } {
  const value = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (value === "ats") return { cvTemplate: "classic", cvVariant: "ats" };
  if ((CV_TEMPLATE_IDS as string[]).includes(value)) return { cvTemplate: value as CvTemplate, cvVariant: "designed" };
  return { cvTemplate: "classic", cvVariant: "designed" };
}

/**
 * Layout options of the full preview (CvFullPreview.astro: "auto-fit to one page", text density, font size).
 * 22.11.2026: they used to change only the preview (CSS injected into the frame); now the preview and the
 * delivered PDF both get cvFitCss(fit) from renderCvHtml, so what the customer saw is what they receive.
 * Default (normal density, 100%) adds nothing: the template's own spacing.
 */
export type CvFitDensity = "normal" | "compact" | "spacious";
export type CvFitFontSize = "100%" | "94%" | "88%";
export interface CvFit {
  density?: CvFitDensity;
  fontSize?: CvFitFontSize;
}
const FIT_DENSITIES: readonly string[] = ["normal", "compact", "spacious"];
const FIT_FONT_SIZES: readonly string[] = ["100%", "94%", "88%"];

/** Whitelist; anything unknown or the default (normal / 100%) returns undefined (no extra CSS). */
export function normalizeCvFit(raw: unknown): CvFit | undefined {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const density = FIT_DENSITIES.includes(String(o.density)) ? (String(o.density) as CvFitDensity) : "normal";
  const fontSize = FIT_FONT_SIZES.includes(String(o.fontSize)) ? (String(o.fontSize) as CvFitFontSize) : "100%";
  return density === "normal" && fontSize === "100%" ? undefined : { density, fontSize };
}

/** The CSS of a non-default fit (same rules the preview used to inject); "" for the default. */
export function cvFitCss(fit: CvFit | undefined): string {
  const f = normalizeCvFit(fit);
  if (!f) return "";
  const density = f.density ?? "normal";
  const margin = density === "compact" ? "0.35rem" : density === "spacious" ? "1.2rem" : "0.75rem";
  const lineHeight = density === "compact" ? "1.3" : density === "spacious" ? "1.6" : "1.45";
  return `
html, body { font-size: ${f.fontSize ?? "100%"} !important; }
section { margin-bottom: ${margin} !important; }
p, li { line-height: ${lineHeight} !important; }
h1 { margin-bottom: 0.2rem !important; }
h2, h3 { margin-top: 0.2rem !important; margin-bottom: 0.2rem !important; }
`;
}

const ATS_CSS = `
@page { size: A4; margin: 14mm 16mm }
.page { width: auto; height: auto; overflow: visible; padding: 0 !important }
:root { --ink:#111; --muted:#444; --accent:#111; --chip:#fff }
.page { font-size: 10.5pt; line-height: 1.45 }
h1 { font-size: 18pt; font-weight: 700 }
.label { font-weight: 700; margin-top: 1mm }
.contact-line { margin-top: 1mm; color: var(--muted) }
h2 { font-size: 11pt; font-weight: 700; margin: 5mm 0 1.5mm; text-transform: uppercase }
.job + .job { margin-top: 3mm }
.org { color: var(--ink); font-weight: 400 }
`;

/**
 * Stepped A4 fit script: checks every page (a bilingual CV has two) against the A4 height (1123px / clientHeight)
 * and steps down 100% -> 94% -> 88%. If it still does not fit, the page grows to a second A4 page at full size
 * (data-fit="flow", PAGE_FLOW_CSS) instead of cutting the end off.
 * 22.11.2026: before, it flagged data-fit="over" and the PDF lost whatever was below the first page
 * (summit / ledger / atlas / junior with a long CV lost education, skills, languages and service).
 */
const FIT_SCRIPT = `(function(){var ps=[].slice.call(document.querySelectorAll('.page'));var d=document.documentElement;var steps=[1,0.94,0.88];var i=0;
function over(){return ps.some(function(p){return p.scrollHeight>Math.max(p.clientHeight,1123)+1})}function set(v){ps.forEach(function(p){p.style.setProperty('--fit',v)})}
document.fonts.ready.then(function(){while(over()&&i<steps.length-1){i++;set(steps[i])}if(over()){set(1);d.dataset.fit='flow'}else d.dataset.fit=String(steps[i])})})();`;

/** Every designed template: when the fit script switches to flow, the page grows (no cut), with a top margin on page 2 in print. */
const PAGE_FLOW_CSS = `
html[data-fit="flow"] .page { height: auto; min-height: 297mm; overflow: visible }
@media print { html[data-fit="flow"] .page { padding-block: 12mm 10mm; margin-top: -12mm; -webkit-box-decoration-break: clone; box-decoration-break: clone } }
`;

/** The six designs added after stage 3: keyed side sections, and two pages instead of a cut when the content is long. */
const FLOW_TEMPLATES = new Set<CvTemplate>(["agency", "scorecard", "atelier", "care", "route", "rail"]);

/**
 * Same shrink as FIT_SCRIPT (down to 88%); if it still does not fit, the page
 * grows to a second A4 page at full size (data-fit="flow") instead of cutting.
 */
const FLOW_SCRIPT = `(function(){var ps=[].slice.call(document.querySelectorAll('.page'));var d=document.documentElement;var f=1;function over(){return ps.some(function(p){return p.scrollHeight>p.clientHeight+1})}function set(v){ps.forEach(function(p){p.style.setProperty('--fit',v)})}
document.fonts.ready.then(function(){while(over()&&f>0.88){f=Math.round((f-0.03)*100)/100;set(f)}if(over()){set(1);d.dataset.fit='flow'}else d.dataset.fit=String(f)})})();`;

/** Flow mode, and in print a top margin on the second page (the first page keeps its own top). Arabic letters never get letter-spacing. */
const FLOW_CSS = `
html[lang="ar"] .page * { letter-spacing: 0 !important }
.job li::marker { color: var(--accent) }
h2 { break-after: avoid }
`;

/** Scorecard tiles: a leading figure ("9.4 מיליון ₪", "140", "+31%") becomes the big number and the rest its caption. */
const KPI_RE = /^([+\-−]?[₪$€]?\d[\d.,]*\s?(?:%|[KkMm]\b)?(?:\s?(?:מיליון|מליון|אלף|מיליארד|million|thousand|مليون|ألف))?(?:\s?(?:₪|ILS|NIS|ש״ח|ש"ח|شيكل))?)\s+(\S.*)$/u;
function kpiItem(a: string): string {
  const m = KPI_RE.exec(a.trim());
  return m && !/^(19|20)\d\d$/.test(m[1]) ? `<li><b class="n">${esc(m[1])}</b> <span class="d">${esc(m[2])}</span></li>` : `<li class="t"><span class="d">${esc(a)}</span></li>`;
}

const PREFIXED_METRIC_RE = /^(היקף כספי|מחזור שנתי מנוהל|צוות|צוות מנוהל|עמידה ביעד|עמידה ביעדי מכירות|הסכמי סחר|ניהול הסכמי סחר)\s*:\s*(.+)$/u;
const PREFIX_TO_LABEL: Record<string, string> = {
  "היקף כספי": "מחזור שנתי מנוהל",
  "מחזור שנתי מנוהל": "מחזור שנתי מנוהל",
  "צוות": "צוות מנוהל",
  "צוות מנוהל": "צוות מנוהל",
  "עמידה ביעד": "עמידה ביעדי מכירות",
  "עמידה ביעדי מכירות": "עמידה ביעדי מכירות",
  "הסכמי סחר": "ניהול הסכמי סחר",
  "ניהול הסכמי סחר": "ניהול הסכמי סחר",
};

/**
 * Resolves the structured Key Achievements cards for the 5 executive templates.
 * Enforces the strict >= 2 metric threshold: if fewer than 2 measurable metrics exist,
 * returns [] so the strip collapses completely (Zero Whitespace Layout, Zero Hallucination).
 */
export function resolveExecutiveKeyAchievements(cv: CvData): CvKeyAchievement[] {
  if (Array.isArray(cv.keyAchievements)) {
    const valid = cv.keyAchievements.filter((m) => m && String(m.value ?? "").trim() && String(m.label ?? "").trim());
    return valid.length >= 2 ? valid.slice(0, 4) : [];
  }
  if (!cv.achievements?.length) return [];
  const parsed: CvKeyAchievement[] = [];
  for (const raw of cv.achievements) {
    const s = String(raw ?? "").trim();
    if (!s) continue;
    const pm = PREFIXED_METRIC_RE.exec(s);
    if (pm) {
      parsed.push({ value: pm[2].trim(), label: PREFIX_TO_LABEL[pm[1]] ?? pm[1] });
      continue;
    }
    const km = KPI_RE.exec(s);
    if (km && !/^(19|20)\d\d$/.test(km[1])) {
      parsed.push({ value: km[1].trim(), label: km[2].trim() });
    }
  }
  return parsed.length >= 2 ? parsed.slice(0, 4) : [];
}

function renderKeyAchievementsStrip(cv: CvData, headingText: string): string {
  const cards = resolveExecutiveKeyAchievements(cv);
  if (cards.length < 2) return "";
  const cardsHtml = cards
    .map((c, idx) => {
      const bidi = formatMetricValueBidi(c.value);
      return `<div class="achievement-card" data-metric-id="${esc(c.id ?? String(idx))}"><strong class="metric-value" dir="${bidi.dir}">${bidi.html}</strong><span class="metric-label">${esc(c.label)}</span></div>`;
    })
    .join("");
  return `<section class="achv key-achievements-section" aria-label="${esc(headingText)}"><div class="key-achievements-container">${cardsHtml}</div></section>`;
}

/** One A4 page of HTML for the given CV, template and variant. */
export function renderCvHtml(cv: CvData, opts: CvRenderOptions): string {
  const t = T[cv.lang];
  const dir = isRtlLang(cv.lang) ? "rtl" : "ltr";
  const variant = opts.variant ?? "designed";
  const head = `<!doctype html><html lang="${cv.lang}" dir="${dir}"><head><meta charset="utf-8"><title>${esc(cv.basics.name)}</title>`;

  if (variant === "ats") {
    // One column, no icons, no tables, no photo: reads in the same order for people and parsers.
    // 22.11.2026: a bilingual CV gets its second language here too (it was dropped from the ATS file).
    const atsPage = (item: CvData, attrs: string): string => {
      const it = T[item.lang];
      const contacts = contactItems(item).map(([, v]) => ltr(v)).join(" | ");
      const extra = [
        item.skills.length ? `<h2>${it.skills}</h2><p>${item.skills.map(esc).join(", ")}</p>` : "",
        item.tools?.length ? `<h2>${it.tools}</h2><p>${item.tools.map(esc).join(", ")}</p>` : "",
        item.education.length
          ? `<h2>${it.education}</h2>${item.education.map((e) => {
              const parts = [[e.studyType, e.area].filter(Boolean).join(IN[item.lang]), e.institution?.trim()].filter(Boolean).map(esc);
              const when = e.startDate || e.endDate ? `, ${ltr(formatCvRange(e.startDate, e.endDate, item.lang))}` : "";
              return `<p>${parts.join(", ")}${when}</p>`;
            }).join("")}`
          : "",
        item.service ? `<h2>${it.service}</h2><p>${esc(item.service)}</p>` : "",
        item.languages?.length ? `<h2>${it.languages}</h2><p>${item.languages.map((l) => (l.fluency ? `${esc(l.language)} (${esc(l.fluency)})` : esc(l.language))).join(", ")}</p>` : "",
        item.extras?.length ? `<h2>${it.extras}</h2><p>${item.extras.map(esc).join(", ")}</p>` : "",
      ].join("");
      return `<div class="page"${attrs}>
<p class="cv-name">${esc(item.basics.name)}</p><p class="label">${esc(item.basics.label)}</p><p class="contact-line">${contacts}</p>
<h2>${it.profile}</h2><p>${esc(item.basics.summary)}</p>
${item.achievements?.length ? `<h2>${it.achievements}</h2><ul>${item.achievements.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>` : ""}
<h2>${it.work}</h2>${workBlock(item)}${extra}
</div>`;
    };
    const partner = cv.bilingualPartner
      ? `<div style="page-break-before:always;break-before:page"></div>${atsPage(cv.bilingualPartner, ` lang="${cv.bilingualPartner.lang}" dir="${isRtlLang(cv.bilingualPartner.lang) ? "rtl" : "ltr"}"`)}`
      : "";
    const atsCss = `${opts.fontCss ?? ""}${BASE_CSS}${ATS_CSS}${cvFitCss(opts.fit)}`.replace(/\bh1\b/g, ".cv-name");
    return `${head}<style>${atsCss}</style></head><body>${atsPage(cv, "")}${partner}</body></html>`;
  }

  const renderDesignedPage = (item: CvData) => {
    const it = T[item.lang];
    const iDir = isRtlLang(item.lang) ? "rtl" : "ltr";
    const iContacts = contactItems(item).map(([k, v]) => `<span>${icon(k)}${ltr(v)}</span>`).join('<i class="csep"> | </i>');
    const iPhoto = item.photo && item.lang !== "en" ? `<img class="photo" src="${esc(item.photo)}" alt="">` : "";
    let iAchv = "";
    if (EXECUTIVE_TEMPLATES.has(opts.template)) {
      iAchv = renderKeyAchievementsStrip(item, it.achievements);
    } else if (["field", "agency", "scorecard"].includes(opts.template) && item.achievements?.length) {
      iAchv = `<section class="achv"><h2 style="border:0;margin:0;padding:0">${it.achievements}</h2><ul>${item.achievements.map((a) => (opts.template === "scorecard" ? kpiItem(a) : `<li>${esc(a)}</li>`)).join("")}</ul></section>`;
    }
    const iSummary =
      opts.template === "agency" ? `<section class="summary"><h2>${it.profile}</h2><p>${esc(item.basics.summary)}</p></section>` : `<p class="summary">${esc(item.basics.summary)}</p>`;
    const iFacts =
      opts.template === "route" && item.extras?.length
        ? `<section class="facts"><h2>${it.extras}</h2><ul>${item.extras.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>`
        : "";
    const iIntro = opts.template === "scorecard" ? `${iAchv}${iSummary}` : `${iFacts}${iSummary}${iAchv}`;
    return `<div class="page" lang="${item.lang}" dir="${iDir}">
<header class="hero"><div class="who"><p class="cv-name">${esc(item.basics.name)}</p><p class="label">${esc(item.basics.label)}</p><div class="contact">${iContacts}</div></div>${iPhoto}</header>
${iIntro}
<div class="body"><main><h2>${it.work}</h2>${workBlock(item)}</main><aside class="side">${sideBlocks(item, { tags: true, keyed: flow, skipExtras: opts.template === "route" })}</aside></div>
</div>`;
  };

  const flow = FLOW_TEMPLATES.has(opts.template);
  const themeCss = THEMES[opts.template] ?? ((opts.template as string) === "modern" ? THEMES.clean : THEMES.classic);
  const accentHex = resolveCvAccentHex(opts.accent);
  const accentCss = accentHex ? `:root, .page { --accent: ${accentHex}; }\n` : "";

  const partnerHtml = cv.bilingualPartner
    ? `<div style="page-break-before:always;break-before:page"></div>${renderDesignedPage(cv.bilingualPartner)}`
    : "";
  const fullCss = `${opts.fontCss ?? ""}${BASE_CSS}${themeCss}${accentCss}${PAGE_FLOW_CSS}${flow ? FLOW_CSS : ""}${cvFitCss(opts.fit)}`.replace(/\bh1\b/g, ".cv-name");
  const designed = `${head}<style>${fullCss}</style></head><body>${renderDesignedPage(cv)}${partnerHtml}<script>${flow ? FLOW_SCRIPT : FIT_SCRIPT}</script></body></html>`;
  if (opts.template !== "hybrid" || cv.lang !== "he") return designed;
  // Hybrid mirror: the Hebrew heading plus the English one (T.en) as a small subtitle.
  let mirrored = designed;
  for (const key of Object.keys(T.he)) {
    mirrored = mirrored.split(`<h2>${T.he[key]}</h2>`).join(`<h2>${T.he[key]}<span class="mir">${T.en[key]}</span></h2>`);
  }
  return mirrored;
}
