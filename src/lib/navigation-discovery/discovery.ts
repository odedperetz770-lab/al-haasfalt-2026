import type { Product } from "../product-platform/models";
import { DISCOVERY_QUESTIONS, DISCOVERY_RULES } from "./config";
import type { DiscoveryAnswers, DiscoveryRecommendation, DiscoveryRule, DiscoverySession } from "./models";

const matches = (answers: DiscoveryAnswers, when: Partial<DiscoveryAnswers>) => Object.entries(when).every(([key, value]) => answers[key as keyof DiscoveryAnswers] === value);

export function getDiscoveryResults(answers: DiscoveryAnswers, products: readonly Product[], rules: readonly DiscoveryRule[] = DISCOVERY_RULES): DiscoveryRecommendation[] {
  const candidates = rules.filter((rule) => matches(answers, rule.when)).flatMap((rule) => rule.productCodes.map((code, index) => ({ code, rule, score: rule.weight - index * 5 })));
  const best = new Map<string, (typeof candidates)[number]>();
  for (const candidate of candidates) if (!best.has(candidate.code) || best.get(candidate.code)!.score < candidate.score) best.set(candidate.code, candidate);
  return [...best.values()].map(({ code, rule, score }) => {
    const product = products.find((item) => item.code === code);
    return product ? { productCode: code, title: product.title, relevanceScore: score, rank: 0, reason: rule.reason, cta: product.primaryCta, fallbackGroupId: rule.fallbackGroupId, availability: product.availability } : undefined;
  }).filter((item): item is DiscoveryRecommendation => Boolean(item)).sort((a, b) => b.relevanceScore - a.relevanceScore).map((item, index) => ({ ...item, rank: index + 1 }));
}

export function startDiscovery(id: string): DiscoverySession { return { id, questions: [...DISCOVERY_QUESTIONS], answers: {}, recommendations: [] }; }
export function answerDiscovery(session: DiscoverySession, answer: Partial<DiscoveryAnswers>, products: readonly Product[]): DiscoverySession {
  const answers = { ...session.answers, ...answer };
  const recommendations = getDiscoveryResults(answers, products);
  return { ...session, answers, recommendations, fallbackGroupId: recommendations[0]?.fallbackGroupId };
}
