import type { Business } from "./models";
import { normalizeBusinessName, normalizeDomain, normalizeIsraeliPhone, normalizeLocation } from "./normalization";

export type DuplicateOutcome = "definite_duplicate" | "probable_duplicate" | "possible_duplicate" | "separate" | "manual_review";
export interface DuplicatePolicy { definiteScore: number; probableScore: number; possibleScore: number; conflictPenalty: number }
export const DEFAULT_DUPLICATE_POLICY: DuplicatePolicy = { definiteScore: 85, probableScore: 60, possibleScore: 35, conflictPenalty: 25 };

export interface DuplicateAssessment {
  outcome: DuplicateOutcome;
  matchedBusinessId?: string;
  score: number;
  matchedSignals: string[];
  conflictingSignals: string[];
  explanation: string;
  requiresManualReview: boolean;
}

export type MatchableBusiness = Pick<Business, "id" | "canonicalName" | "tradingName" | "phone" | "mobile" | "whatsapp" | "website" | "address" | "locality" | "companyIdentifier">;

function phoneSets(business: MatchableBusiness): { mobile: Set<string>; landline: Set<string> } {
  const result = { mobile: new Set<string>(), landline: new Set<string>() };
  for (const raw of [business.phone, business.mobile, business.whatsapp].filter((v): v is string => !!v)) {
    const phone = normalizeIsraeliPhone(raw);
    if (phone.kind === "mobile") result.mobile.add(phone.canonical);
    if (phone.kind === "landline") result.landline.add(phone.canonical);
  }
  return result;
}

function overlaps(a: Set<string>, b: Set<string>): boolean { return [...a].some((value) => b.has(value)); }
function nameSimilarity(a: string, b: string): number {
  const left = new Set(normalizeBusinessName(a).split(" ").filter(Boolean));
  const right = new Set(normalizeBusinessName(b).split(" ").filter(Boolean));
  if (!left.size || !right.size) return 0;
  return [...left].filter((token) => right.has(token)).length / new Set([...left, ...right]).size;
}

export function assessDuplicate(candidate: MatchableBusiness, existing: MatchableBusiness, policy: DuplicatePolicy = DEFAULT_DUPLICATE_POLICY): DuplicateAssessment {
  const matchedSignals: string[] = [];
  const conflictingSignals: string[] = [];
  let score = 0;
  const candidatePhones = phoneSets(candidate);
  const existingPhones = phoneSets(existing);
  const mobileMatch = overlaps(candidatePhones.mobile, existingPhones.mobile);
  const landlineMatch = overlaps(candidatePhones.landline, existingPhones.landline);
  const candidateDomain = candidate.website ? normalizeDomain(candidate.website) : "";
  const existingDomain = existing.website ? normalizeDomain(existing.website) : "";
  const domainMatch = !!candidateDomain && candidateDomain === existingDomain;
  const candidateIdentifier = candidate.companyIdentifier?.replace(/\D/g, "");
  const existingIdentifier = existing.companyIdentifier?.replace(/\D/g, "");
  const identifierMatch = !!candidateIdentifier && candidateIdentifier === existingIdentifier;
  const similarity = Math.max(nameSimilarity(candidate.canonicalName, existing.canonicalName), nameSimilarity(candidate.tradingName ?? "", existing.tradingName ?? ""));
  const localityMatch = !!candidate.locality && !!existing.locality && normalizeLocation(candidate.locality) === normalizeLocation(existing.locality);
  const addressMatch = !!candidate.address && !!existing.address && normalizeLocation(candidate.address) === normalizeLocation(existing.address);

  if (identifierMatch) { score += 100; matchedSignals.push("identical public business identifier"); }
  if (mobileMatch) { score += 75; matchedSignals.push("identical normalized mobile"); }
  if (domainMatch) { score += 70; matchedSignals.push("identical canonical domain"); }
  if (landlineMatch) { score += 40; matchedSignals.push("identical normalized landline"); }
  if (similarity === 1) { score += 35; matchedSignals.push("identical normalized business name"); }
  else if (similarity >= 0.6) { score += 20; matchedSignals.push("similar normalized business name"); }
  if (localityMatch) { score += 15; matchedSignals.push("same locality"); }
  if (addressMatch) { score += 25; matchedSignals.push("same normalized address"); }
  if (candidateIdentifier && existingIdentifier && !identifierMatch) conflictingSignals.push("different public business identifiers");
  if (candidate.locality && existing.locality && !localityMatch) conflictingSignals.push("different localities");
  if (candidateDomain && existingDomain && !domainMatch) conflictingSignals.push("different canonical domains");
  score = Math.max(0, Math.min(100, score - conflictingSignals.length * policy.conflictPenalty));

  let outcome: DuplicateOutcome;
  if (conflictingSignals.includes("different public business identifiers") && matchedSignals.length) outcome = "manual_review";
  else if (score >= policy.definiteScore && (identifierMatch || mobileMatch || domainMatch)) outcome = "definite_duplicate";
  else if (score >= policy.probableScore) outcome = "probable_duplicate";
  else if (score >= policy.possibleScore) outcome = "possible_duplicate";
  else outcome = "separate";
  const requiresManualReview = ["probable_duplicate", "possible_duplicate", "manual_review"].includes(outcome);
  return { outcome, matchedBusinessId: outcome === "separate" ? undefined : existing.id, score, matchedSignals, conflictingSignals, explanation: matchedSignals.length ? matchedSignals.join("; ") : "No meaningful duplicate signals", requiresManualReview };
}

export function findDuplicateCandidates(candidate: MatchableBusiness, existing: readonly MatchableBusiness[], policy: DuplicatePolicy = DEFAULT_DUPLICATE_POLICY): DuplicateAssessment[] {
  return existing.map((business) => assessDuplicate(candidate, business, policy)).filter((result) => result.outcome !== "separate").sort((a, b) => b.score - a.score);
}

export function findBestDuplicate(candidate: MatchableBusiness, existing: readonly MatchableBusiness[], policy: DuplicatePolicy = DEFAULT_DUPLICATE_POLICY): DuplicateAssessment {
  return findDuplicateCandidates(candidate, existing, policy)[0] ?? { outcome: "separate", score: 0, matchedSignals: [], conflictingSignals: [], explanation: "No duplicate candidate found", requiresManualReview: false };
}

/** Jaro-Winkler similarity in [0, 1]. Plain JS - runs in the Worker, no SQLite extension needed. */
export function jaroWinkler(a: string, b: string): number {
  if (a === b) return a.length ? 1 : 0;
  if (!a.length || !b.length) return 0;
  const window = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
  const aMatched = new Array<boolean>(a.length).fill(false);
  const bMatched = new Array<boolean>(b.length).fill(false);
  let matches = 0;
  for (let i = 0; i < a.length; i++) {
    const lo = Math.max(0, i - window);
    const hi = Math.min(b.length - 1, i + window);
    for (let j = lo; j <= hi; j++) {
      if (bMatched[j] || a[i] !== b[j]) continue;
      aMatched[i] = bMatched[j] = true;
      matches++;
      break;
    }
  }
  if (!matches) return 0;
  let transpositions = 0;
  for (let i = 0, j = 0; i < a.length; i++) {
    if (!aMatched[i]) continue;
    while (!bMatched[j]) j++;
    if (a[i] !== b[j]) transpositions++;
    j++;
  }
  const m = matches;
  const jaro = (m / a.length + m / b.length + (m - transpositions / 2) / m) / 3;
  let prefix = 0;
  while (prefix < 4 && prefix < a.length && prefix < b.length && a[prefix] === b[prefix]) prefix++;
  return jaro + prefix * 0.1 * (1 - jaro);
}

export const FUZZY_DUPLICATE_THRESHOLD = 0.85;

/**
 * Fuzzy name+address similarity for rows with no shared identifier. Name
 * weighs 70%, address 30%; with no address on either side, name alone.
 */
export function fuzzyBusinessSimilarity(
  a: { name: string; address?: string | null },
  b: { name: string; address?: string | null },
): number {
  const name = jaroWinkler(normalizeBusinessName(a.name), normalizeBusinessName(b.name));
  const addrA = a.address ? normalizeLocation(a.address) : "";
  const addrB = b.address ? normalizeLocation(b.address) : "";
  if (!addrA || !addrB) return name;
  return name * 0.7 + jaroWinkler(addrA, addrB) * 0.3;
}
