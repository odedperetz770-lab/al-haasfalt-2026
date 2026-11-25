export type MatchRole = "candidate" | "employer";
export type ProductComplexity = "LOW" | "MEDIUM" | "HIGH_TECHNICAL";
export type MatchTerritory = "north" | "center" | "south" | "jerusalem" | "national";

export const PRODUCT_COMPLEXITY: ProductComplexity[] = ["LOW", "MEDIUM", "HIGH_TECHNICAL"];
export const MATCH_TERRITORIES: MatchTerritory[] = ["north", "center", "south", "jerusalem", "national"];

export type FourVectors = {
  territory: MatchTerritory;
  industry_category: string;
  b2b_years_experience: number;
  product_complexity: ProductComplexity;
};

/** Never used in matching. Listed so tests fail if someone adds them to payloads. */
export const FORBIDDEN_DEMOGRAPHIC_KEYS = ["age", "gender", "sex", "גיל", "מגדר"] as const;

export function assertNoDemographics(payload: Record<string, unknown>): void {
  const keys = Object.keys(payload).map((k) => k.toLowerCase());
  for (const banned of FORBIDDEN_DEMOGRAPHIC_KEYS) {
    if (keys.includes(banned.toLowerCase())) {
      throw new Error("demographic_field_forbidden");
    }
  }
}

export function scoreFourVectors(candidate: FourVectors, job: FourVectors): number {
  let score = 0;
  if (candidate.territory === "national" || job.territory === "national" || candidate.territory === job.territory) {
    score += 25;
  } else {
    score += 5;
  }
  if (candidate.industry_category && candidate.industry_category === job.industry_category) {
    score += 25;
  } else if (candidate.industry_category && job.industry_category) {
    score += 8;
  }
  if (candidate.b2b_years_experience >= job.b2b_years_experience) {
    score += 25;
  } else if (candidate.b2b_years_experience > 0) {
    score += 10;
  }
  if (candidate.product_complexity === job.product_complexity) {
    score += 25;
  } else if (
    (candidate.product_complexity === "HIGH_TECHNICAL" && job.product_complexity === "MEDIUM") ||
    (candidate.product_complexity === "MEDIUM" && job.product_complexity === "LOW")
  ) {
    score += 12;
  }
  return score;
}

export type BlindFeedCard = {
  candidateId: string;
  territory: MatchTerritory;
  industry_category: string;
  b2b_years_experience: number;
  product_complexity: ProductComplexity;
  score: number;
};

export function toBlindCard(
  candidateId: string,
  vectors: FourVectors,
  score: number,
): BlindFeedCard {
  return {
    candidateId,
    territory: vectors.territory,
    industry_category: vectors.industry_category,
    b2b_years_experience: vectors.b2b_years_experience,
    product_complexity: vectors.product_complexity,
    score,
  };
}

export function cardHasContactLeak(card: unknown): boolean {
  if (!card || typeof card !== "object") return false;
  return ["phone", "email", "full_name", "fullName", "current_employer"].some((k) => k in (card as object));
}
