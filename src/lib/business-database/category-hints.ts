import { normalizeBusinessName } from "./normalization";

export interface CategoryHintRule {
  keywords: readonly string[];
  categoryIds: readonly string[];
  requiresReview?: boolean;
  confidence?: number;
}

export const CATEGORY_HINT_RULES: readonly CategoryHintRule[] = [
  { keywords: ["קרמיקה וכלים סניטריים", "קרמיקה", "פורצלן", "ceramics", "porcelain tiles", "سيراميك", "بورسلان"], categoryIds: ["ceramics-porcelain-tiles"], confidence: 0.9 },
  { keywords: ["קרמיקה וכלים סניטריים", "כלים סניטריים", "sanitaryware", "sanitary ware", "أدوات صحية", "ادوات صحية"], categoryIds: ["sanitaryware"], confidence: 0.9 },
  { keywords: ["טמבוריה", "חנות חומרי בניין וצבע", "hardware and paint store"], categoryIds: ["hardware-paint-stores", "paints-coatings"], confidence: 0.85 },
  { keywords: ["טמבוריה"], categoryIds: ["building-materials"], requiresReview: true, confidence: 0.55 },
  { keywords: ["אספקה טכנית", "technical supply", "توريدات تقنية"], categoryIds: ["technical-supply"], confidence: 0.9 },
  { keywords: ["אספקה טכנית", "technical supply"], categoryIds: ["tools"], requiresReview: true, confidence: 0.55 },
  { keywords: ["חומרי בניין", "building materials", "مواد بناء"], categoryIds: ["building-materials"], confidence: 0.9 },
  { keywords: ["ריתוך", "welding", "لحام"], categoryIds: ["welding-supplies"], confidence: 0.85 },
  { keywords: ["אינסטלציה", "plumbing", "سباكة"], categoryIds: ["plumbing"], confidence: 0.85 },
];

export interface CategoryHintMatch {
  categoryId: string;
  matchedHints: string[];
  requiresReview: boolean;
  confidence: number;
}

export function mapCategoryHints(hints: readonly string[], rules: readonly CategoryHintRule[] = CATEGORY_HINT_RULES): CategoryHintMatch[] {
  const matches = new Map<string, CategoryHintMatch>();
  for (const hint of hints) {
    const normalizedHint = normalizeBusinessName(hint);
    for (const rule of rules) {
      if (!rule.keywords.some((keyword) => normalizedHint.includes(normalizeBusinessName(keyword)))) continue;
      for (const categoryId of rule.categoryIds) {
        const match = matches.get(categoryId) ?? { categoryId, matchedHints: [], requiresReview: false, confidence: 0 };
        match.matchedHints.push(hint);
        match.requiresReview ||= rule.requiresReview ?? false;
        match.confidence = Math.max(match.confidence, rule.confidence ?? 0.7);
        matches.set(categoryId, match);
      }
    }
  }
  return [...matches.values()];
}
