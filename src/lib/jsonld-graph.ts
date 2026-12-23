/**
 * Unifies all <script type="application/ld+json"> blocks in an HTML page into a single
 * valid Schema.org @graph block with one Organization/ProfessionalService (@id: https://al-haasfalt.com/#organization),
 * WebSite, WebPage, BreadcrumbList, and all page-specific nodes (Service, FAQPage, Article, VideoObject, etc.).
 * Removes any standalone LocalBusiness nodes without a streetAddress.
 */

export const ORG_ID = "https://al-haasfalt.com/#organization";
export const WEBSITE_ID = "https://al-haasfalt.com/#website";

const JSONLD_RE = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

function normalizeNodeType(node: Record<string, unknown>): string[] {
  const t = node["@type"];
  if (Array.isArray(t)) return t.map(String);
  if (typeof t === "string") return [t];
  return [];
}

function isLocalBusinessWithoutAddress(node: Record<string, unknown>): boolean {
  const types = normalizeNodeType(node);
  if (!types.includes("LocalBusiness")) return false;
  const addr = node.address as Record<string, unknown> | undefined;
  return !(addr && typeof addr.streetAddress === "string" && addr.streetAddress.trim().length > 0);
}

function stripContext(node: Record<string, unknown>): Record<string, unknown> {
  const copy = { ...node };
  delete copy["@context"];
  return copy;
}

export function unifyJsonLdInHtml(html: string): string {
  const matches = [...html.matchAll(JSONLD_RE)];
  if (matches.length === 0) return html;

  const nodes: Record<string, unknown>[] = [];
  let hasOrg = false;
  let hasWebSite = false;
  let hasWebPage = false;
  let hasBreadcrumb = false;

  for (const m of matches) {
    const raw = (m[1] || "").trim();
    if (!raw) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      continue;
    }
    const items: Record<string, unknown>[] = [];
    if (Array.isArray(parsed)) {
      for (const el of parsed) if (el && typeof el === "object") items.push(el as Record<string, unknown>);
    } else if (parsed && typeof parsed === "object") {
      const obj = parsed as Record<string, unknown>;
      if (Array.isArray(obj["@graph"])) {
        for (const el of obj["@graph"]) if (el && typeof el === "object") items.push(el as Record<string, unknown>);
      } else {
        items.push(obj);
      }
    }

    for (const rawNode of items) {
      const node = stripContext(rawNode);
      if (isLocalBusinessWithoutAddress(node)) continue;
      const types = normalizeNodeType(node);
      if (types.includes("Organization") || types.includes("ProfessionalService")) {
        if (hasOrg) continue;
        hasOrg = true;
        node["@id"] = ORG_ID;
      } else if (types.includes("WebSite")) {
        if (hasWebSite) continue;
        hasWebSite = true;
        node["@id"] = WEBSITE_ID;
      } else if (types.includes("WebPage")) {
        if (hasWebPage) continue;
        hasWebPage = true;
      } else if (types.includes("BreadcrumbList")) {
        if (hasBreadcrumb) continue;
        hasBreadcrumb = true;
      }
      nodes.push(node);
    }
  }

  if (nodes.length === 0) return html;

  const unified = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": nodes,
  });

  let replacedFirst = false;
  return html.replace(JSONLD_RE, () => {
    if (!replacedFirst) {
      replacedFirst = true;
      return `<script type="application/ld+json">${unified}</script>`;
    }
    return "";
  });
}
