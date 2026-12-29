/**
 * Every service the assistant may send someone to, read from the same data the
 * site itself shows: services.ts (cards), consts.ts NAV_LINKS (menu) and
 * documents-hub.ts (documents menu). Server-side only: the browser gets a
 * small JSON copy of the finished catalog, never these modules.
 */
import { allServices } from "../../data/services.ts";
import { NAV_LINKS } from "../../consts.ts";
import { DOC_MODULES, DOCS_HUB_HREF, DOCS_SECTION_NAME } from "../documents-hub.ts";
import { EVIDENCE_TRANSCRIPT_LIVE } from "../evidence-transcript.ts";
import { BW_LISTED, BW_PATH } from "../../data/business-website.ts";
import { isPausedRoute } from "../next-steps.ts";
import { MATCH_ENABLED, isMatchHref } from "../match-visibility.ts";

export interface ServiceSource {
  /** Normalised link: no hash, trailing slash before any query. */
  href: string;
  title: string;
  /** The source's own one-line text (purpose / description). */
  text: string;
}

/** Real pages that stay out of every list until their flag is switched on. */
export const HIDDEN_BY_FLAG: Record<string, boolean> = {
  "/services/evidence-transcript/": !EVIDENCE_TRANSCRIPT_LIVE,
  [BW_PATH]: !BW_LISTED,
};

export function normalizeHref(href: string): string {
  const noHash = href.split("#")[0];
  const [path, query] = noHash.split("?");
  const withSlash = path.endsWith("/") ? path : `${path}/`;
  return query ? `${withSlash}?${query}` : withSlash;
}

/** True for a route that must never be offered (paused, MATCH, or hidden by a flag). */
export function isHiddenRoute(href: string): boolean {
  const n = normalizeHref(href);
  const path = n.split("?")[0];
  return isPausedRoute(n) || (!MATCH_ENABLED && isMatchHref(n)) || HIDDEN_BY_FLAG[path] === true;
}

/** Visible sources, deduped by href (first source wins: services, menu, documents). */
export function visibleSources(): ServiceSource[] {
  const raw: ServiceSource[] = [];
  for (const s of allServices) raw.push({ href: s.href, title: s.title, text: s.purpose });
  for (const link of NAV_LINKS) {
    for (const c of link.children ?? []) raw.push({ href: c.href, title: c.label, text: c.description ?? "" });
  }
  raw.push({ href: DOCS_HUB_HREF, title: DOCS_SECTION_NAME, text: "" });
  for (const m of DOC_MODULES) {
    for (const it of m.items) {
      if (it.href) raw.push({ href: it.href, title: it.label, text: m.description });
    }
  }
  const seen = new Set<string>();
  const out: ServiceSource[] = [];
  for (const r of raw) {
    const href = normalizeHref(r.href);
    if (seen.has(href) || isHiddenRoute(href)) continue;
    seen.add(href);
    out.push({ ...r, href });
  }
  return out;
}
