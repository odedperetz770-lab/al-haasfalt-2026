import type { Audience, CrossSellOffer } from "./cross-sell-types";
import { offersFor } from "./conversion-architecture";

export type { Audience, CrossSellOffer };

/** GoReady stays legal-only — never routed into MATCH from this table. */
export function getCrossSells(serviceSlug: string, audience: Audience): CrossSellOffer[] {
  return offersFor(serviceSlug, audience);
}
