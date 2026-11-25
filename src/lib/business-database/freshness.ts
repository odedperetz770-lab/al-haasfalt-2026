import type { CandidateFieldEvidence } from "./research-record";

export type FreshnessStatus = "fresh" | "aging" | "stale" | "unknown";

export interface FreshnessPolicy {
  freshDays: number;
  staleDays: number;
}

export const DEFAULT_FRESHNESS_POLICY: FreshnessPolicy = { freshDays: 180, staleDays: 365 };

export function evaluateFreshness(
  fact: Pick<CandidateFieldEvidence, "collectedAt" | "lastVerifiedAt">,
  now = new Date(),
  policy: FreshnessPolicy = DEFAULT_FRESHNESS_POLICY,
): FreshnessStatus {
  const timestamp = fact.lastVerifiedAt ?? fact.collectedAt;
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "unknown";
  const ageDays = Math.max(0, (now.getTime() - date.getTime()) / 86_400_000);
  if (ageDays <= policy.freshDays) return "fresh";
  if (ageDays <= policy.staleDays) return "aging";
  return "stale";
}
