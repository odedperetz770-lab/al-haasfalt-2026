/**
 * Carry-over from the small-claim wizard (step 1) into the paid form (#upload-section).
 * One implementation for /services/small-claim-filing/ and /ar/services/small-claim-filing/,
 * so people fill each fact once. Carried values stay editable; a user edit stops overwriting.
 */
import { ISRAEL_CITIES_GEO } from "./israel-cities-geo";
import { SMALL_CLAIMS_COURT_LOCATIONS } from "./court-venues";

export type CarryKind = "text" | "choice";
export type CarryDerive = "city" | "court" | "story";

export interface CarryPair {
  /** Wizard element id (the primary source). */
  from: string;
  /** Paid form element id (a hidden input for SearchableChoice fields). */
  to: string;
  label: string;
  kind: CarryKind;
  derive?: CarryDerive;
}

export const DAMAGES_BREAKDOWN_ID = "sc-damages-breakdown";
export const DAMAGES_PREFIX = "פירוט הנזק: ";

export const CARRY_PAIRS: CarryPair[] = [
  { from: "sc-p-name", to: "sc-name", label: "שם", kind: "text" },
  { from: "sc-p-phone", to: "sc-phone", label: "טלפון", kind: "text" },
  { from: "sc-p-email", to: "sc-email", label: "מייל", kind: "text" },
  { from: "sc-amount", to: "sc-amount-final", label: "סכום", kind: "text" },
  { from: "sc-d-name", to: "sc-opp-name", label: "נתבע", kind: "text" },
  { from: "sc-p-address", to: "sc-my-city", label: "עיר", kind: "choice", derive: "city" },
  { from: "sc-d-address", to: "sc-opp-city", label: "עיר הנתבע", kind: "choice", derive: "city" },
  { from: "sc-court-city", to: "sc-court-location", label: "שלוחה", kind: "choice", derive: "court" },
  { from: "sc-story", to: "sc-free-text", label: "תיאור המקרה", kind: "text", derive: "story" },
];

/** Details that are typed once in the wizard and go to the document as they are (src/lib/small-claim-details.ts). Listed here so the customer sees they were taken. */
export const CLAIM_DETAIL_FIELDS = [
  { from: "sc-p-id", label: "תעודת זהות" },
  { from: "sc-p-address", label: "כתובת" },
  { from: "sc-d-id", label: "ת.ז / ח.פ של הנתבע" },
  { from: "sc-d-address", label: "כתובת הנתבע" },
  { from: "sc-d-phone", label: "טלפון הנתבע" },
  { from: "sc-d-email", label: "מייל הנתבע" },
  { from: "sc-incident-date", label: "תאריך האירוע" },
] as const;

const HEB = "א-ת";
const norm = (s: string) => s.replace(/[-־–—]/g, " ").replace(/["'׳״]/g, "").replace(/\s+/g, " ").trim();

const CITY_CANDIDATES = ISRAEL_CITIES_GEO.flatMap((c) => {
  const names = new Set<string>([norm(c.name)]);
  if (c.name.includes("-")) names.add(norm(c.name.split("-")[0]));
  return [...names].filter((n) => n.length >= 2).map((n) => ({ name: c.name, key: n }));
}).sort((a, b) => b.key.length - a.key.length);

/** The city named in a free-text address, or "" when none of the known cities appears. */
export function findCityInAddress(address: string): string {
  const segments = address.split(/[,\n،;]/).map(norm).filter(Boolean).reverse();
  for (const seg of segments) {
    for (const { name, key } of CITY_CANDIDATES) {
      const at = seg.indexOf(key);
      if (at === -1) continue;
      const before = at === 0 ? "" : seg[at - 1];
      const after = seg[at + key.length] ?? "";
      const re = new RegExp(`[${HEB}]`);
      if (!re.test(before) && !re.test(after)) return name;
    }
  }
  return "";
}

/** The small-claims branch label matching the wizard's free-text court city, or "" if none or ambiguous. */
export function findCourtLocationLabel(text: string): string {
  const t = norm(text);
  if (t.length < 2) return "";
  const venues = SMALL_CLAIMS_COURT_LOCATIONS.filter((l) => !l.label.includes("ללא דיונים"));
  const exact = venues.filter((l) => norm(l.label) === t);
  if (exact.length === 1) return exact[0].label;
  const hits = venues.filter((l) => norm(l.label).includes(t) || t.includes(norm(l.label)));
  return hits.length === 1 ? hits[0].label : "";
}

/** Free text for the paid form: the story, plus the damages breakdown when there is one. */
export function composeFreeText(story: string, breakdown: string): string {
  const s = story.trim();
  const b = breakdown.trim();
  if (!s) return "";
  return b ? `${s}\n\n${DAMAGES_PREFIX}${b}` : s;
}

type Field = HTMLInputElement | HTMLTextAreaElement;
const byId = (id: string) => document.getElementById(id) as Field | null;

function sourceValue(pair: CarryPair): string {
  const raw = byId(pair.from)?.value ?? "";
  if (pair.derive === "city") return findCityInAddress(raw);
  if (pair.derive === "court") return findCourtLocationLabel(raw);
  if (pair.derive === "story") return composeFreeText(raw, byId(DAMAGES_BREAKDOWN_ID)?.value ?? "");
  return raw.trim();
}

/** Set a SearchableChoice the way the component expects: visible query text, then its own sync. */
function setChoice(hidden: Field, label: string) {
  const root = hidden.closest("[data-searchable-choice]") as HTMLElement | null;
  const query = root?.querySelector("input[type='search']") as HTMLInputElement | null;
  const sync = (window as unknown as { __syncSearchableChoice?: (r: HTMLElement) => void }).__syncSearchableChoice;
  if (root && query && sync) {
    query.value = label;
    sync(root);
    return;
  }
  hidden.value = label;
  hidden.dispatchEvent(new Event("input", { bubbles: true }));
  hidden.dispatchEvent(new Event("change", { bubbles: true }));
}

export function initSmallClaimCarryOver() {
  const box = document.getElementById("sc-carried");
  const list = document.getElementById("sc-carried-list");
  let editing = false;

  const sync = () => {
    const carried: string[] = [];
    for (const pair of CARRY_PAIRS) {
      const to = byId(pair.to);
      if (!to || !document.getElementById(pair.from)) continue;
      // A value the user changed after we wrote it is theirs: stop overwriting.
      if (to.dataset.carried === "1" && to.value !== (to.dataset.carriedVal ?? to.value)) to.dataset.carried = "0";
      const v = sourceValue(pair);
      // dataset.carried === "0" means the user edited (or cleared) it: never refill.
      if (v && to.dataset.carried !== "0" && (!to.value.trim() || to.dataset.carried === "1")) {
        if (pair.kind === "choice") setChoice(to, v);
        else to.value = v;
        to.dataset.carried = "1";
        to.dataset.carriedVal = to.value;
      }
      if (pair.kind === "text") {
        const wrap = to.closest("div");
        const folded = !editing && to.dataset.carried === "1" && !!to.value.trim();
        if (wrap) wrap.hidden = folded;
        if (folded) carried.push(pair.label);
      }
    }
    for (const f of CLAIM_DETAIL_FIELDS) if (byId(f.from)?.value.trim()) carried.push(f.label);
    if (box && list) {
      box.hidden = carried.length === 0;
      list.textContent = carried.join(" · ");
    }
  };

  const form = document.getElementById("sc-wizard-form");
  form?.addEventListener("input", sync);
  form?.addEventListener("change", sync);
  document.getElementById("sc-carried-edit")?.addEventListener("click", () => {
    editing = true;
    sync();
  });
  for (const pair of CARRY_PAIRS) {
    if (pair.kind !== "text") continue;
    byId(pair.to)?.addEventListener("input", (e) => {
      (e.target as HTMLElement).dataset.carried = "0";
    });
  }
  window.addEventListener("load", sync);
  sync();
}
