import type { Product } from "../product-platform/models";
import type { ExposurePolicy, ProductHubFilter, ProductSearchDocument, ProductSearchOptions } from "./models";

const ALIASES: Record<string, string[]> = {
  "cv-polish": ["קורות חיים", "cv", "מועמדים"],
  "interview-prep": ["ראיון", "ראיון עבודה", "מועמדים"],
  "before-you-sign": ["חוזה", "הסכם", "הצעת עבודה"],
  "candidate-final-assessment": ["אבחון מועמד", "מועמדים", "מעסיק"],
  "organizational-consulting": ["מעסיק", "ארגון מכירות"],
  "business-database-packs": ["מאגר עסקים", "לידים", "נתונים", "דאטה", "קרמיקה", "צפון"],
  "blog-articles": ["בלוג", "מאמרים", "תוכן מקצועי"],
};
const normalize = (value: string) => value.normalize("NFKD").toLocaleLowerCase("he").replace(/[\u0591-\u05C7]/g, "").replace(/[\p{P}\p{S}]/gu, " ").replace(/\s+/g, " ").trim();

export function buildProductSearchIndex(products: readonly Product[]): ProductSearchDocument[] {
  return products.filter((p) => p.featureFlags.visible && !p.featureFlags.internalOnly).map((p) => {
    const aliases = ALIASES[p.code] ?? [];
    const keywords = [p.groupId, p.type, ...p.audienceIds];
    return { productCode: p.code, title: p.title, description: p.shortDescription, aliases, keywords, audienceIds: [...p.audienceIds], groupId: p.groupId, type: p.type, normalizedText: normalize([p.title, p.shortDescription, ...aliases, ...keywords].join(" ")) };
  });
}

export function filterProducts(products: readonly Product[], filter: ProductHubFilter = {}, exposure: readonly ExposurePolicy[] = []): Product[] {
  return products.filter((p) => {
    if (filter.audienceIds?.length && !filter.audienceIds.some((id) => p.audienceIds.includes(id))) return false;
    if (filter.groupIds?.length && !filter.groupIds.includes(p.groupId)) return false;
    if (filter.types?.length && !filter.types.includes(p.type)) return false;
    if (filter.availability?.length && !filter.availability.includes(p.availability)) return false;
    if (filter.pricingModels?.length && !filter.pricingModels.includes(p.pricing.model)) return false;
    if (filter.payment === "free" && p.pricing.model !== "free") return false;
    if (filter.payment === "paid" && ["free", "not-defined"].includes(p.pricing.model)) return false;
    if (filter.format && ({ service: !["human-service", "employer-service", "digital-service"].includes(p.type), tool: p.type !== "interactive-tool", data: p.type !== "database-pack", content: !["content", "knowledge-product"].includes(p.type) }[filter.format])) return false;
    if (filter.exposureTiers?.length && !filter.exposureTiers.includes(exposure.find((e) => e.productCode === p.code)?.tier ?? "standard")) return false;
    return true;
  });
}

export function searchProducts(query: string, products: readonly Product[], options: ProductSearchOptions = {}, exposure: readonly ExposurePolicy[] = []): Product[] {
  const terms = normalize(query).split(" ").filter(Boolean);
  if (!terms.length) return filterProducts(products, options.filters, exposure).slice(0, options.limit ?? 20);
  const index = buildProductSearchIndex(products);
  const scores = new Map(index.map((doc) => [doc.productCode, terms.reduce((score, term) => score + (normalize(doc.title).includes(term) ? 5 : doc.aliases.some((a) => normalize(a).includes(term)) ? 4 : doc.normalizedText.includes(term) ? 1 : 0), 0)]));
  return filterProducts(products, options.filters, exposure).filter((p) => (scores.get(p.code) ?? 0) > 0).sort((a, b) => (scores.get(b.code) ?? 0) - (scores.get(a.code) ?? 0)).slice(0, options.limit ?? 20);
}
