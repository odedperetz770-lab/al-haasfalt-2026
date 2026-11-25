import type { Product, ProductType } from "./models";
import type { DatabasePackSellabilityResult } from "./database-bridge";

export type ReadinessStatus = "ready" | "ready-with-warning" | "not-ready";

export interface ReadinessReason {
  code: string;
  severity: "warning" | "blocking";
  message: string;
}

export interface ProductReadinessContext {
  databasePackSellability?: DatabasePackSellabilityResult;
  fulfillmentConfigured?: boolean;
  destinationAvailable?: boolean;
  paymentConfigured?: boolean;
}

const TYPE_REQUIREMENTS: Record<ProductType, { needsDestination: boolean; needsPaymentWhenPurchasable: boolean }> = {
  "human-service": { needsDestination: true, needsPaymentWhenPurchasable: true },
  "digital-service": { needsDestination: true, needsPaymentWhenPurchasable: true },
  "database-pack": { needsDestination: false, needsPaymentWhenPurchasable: true },
  "interactive-tool": { needsDestination: true, needsPaymentWhenPurchasable: true },
  "employer-service": { needsDestination: true, needsPaymentWhenPurchasable: true },
  "knowledge-product": { needsDestination: true, needsPaymentWhenPurchasable: true },
  content: { needsDestination: true, needsPaymentWhenPurchasable: false },
  bundle: { needsDestination: true, needsPaymentWhenPurchasable: true },
};

export function evaluateProductReadiness(product: Product, context: ProductReadinessContext = {}): { status: ReadinessStatus; reasons: ReadinessReason[] } {
  const reasons: ReadinessReason[] = [];
  const blocking = (code: string, message: string) => reasons.push({ code, severity: "blocking" as const, message });
  const warning = (code: string, message: string) => reasons.push({ code, severity: "warning" as const, message });
  const requirements = TYPE_REQUIREMENTS[product.type];
  if (!product.featureFlags.enabled) blocking("product-disabled", "The product is disabled.");
  if (!product.title || !product.shortDescription) blocking("content-incomplete", "Core product content is incomplete.");
  if (product.fulfillment.modes.length === 0 || context.fulfillmentConfigured === false) blocking("fulfillment-unconfigured", "Fulfillment is not configured.");
  if (product.availability === "active" && requirements.needsDestination && !(product.route || product.primaryCta.destination) && context.destinationAvailable !== true) blocking("destination-missing", "An active product needs a usable destination.");
  if (product.featureFlags.purchasable && requirements.needsPaymentWhenPurchasable && context.paymentConfigured === false) blocking("payment-unconfigured", "Payment is not configured for a purchasable product.");
  if (product.pricing.model === "not-defined" && product.availability === "active") warning("pricing-not-defined", "Pricing has not been defined.");
  if (product.availability === "coming-soon") warning("coming-soon", "The product is intentionally not live yet.");
  if (product.type === "database-pack" && context.databasePackSellability) {
    for (const reason of context.databasePackSellability.reasons) reasons.push({ code: `database-${reason.code}`, severity: reason.severity, message: reason.message });
  }
  return { status: reasons.some((reason) => reason.severity === "blocking") ? "not-ready" : reasons.length ? "ready-with-warning" : "ready", reasons };
}
